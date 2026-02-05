/* js/payment.js */
(() => {
  function won(n) {
    const v = Number(n || 0);
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
  }

  function getPayloadKeyFromUrl() {
    const qs = new URLSearchParams(location.search);
    return qs.get("payloadKey") || "";
  }

  function findLatestPayloadKey() {
    let bestKey = "";
    let bestTs = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (!k.startsWith("paymentPayload:")) continue;

      const m = k.match(/^paymentPayload:(\d+)_/);
      const ts = m ? Number(m[1]) : 0;
      if (ts > bestTs) {
        bestTs = ts;
        bestKey = k;
      }
    }

    return bestKey;
  }

  function readPayload() {
    try {
      const keyFromUrl = getPayloadKeyFromUrl();

      /* 1) URL key -> localStorage */
      if (keyFromUrl) {
        const raw = localStorage.getItem(keyFromUrl);
        if (raw) return JSON.parse(raw);
      }

      /* 2) sessionStorage 키 -> localStorage */
      try {
        const skey = sessionStorage.getItem("paymentPayloadKey") || "";
        if (skey) {
          const raw2 = localStorage.getItem(skey);
          if (raw2) return JSON.parse(raw2);
        }
      } catch (e) {}

      /* 3) sessionStorage payload 직접 */
      try {
        const sp = sessionStorage.getItem("paymentPayload");
        if (sp) return JSON.parse(sp);
      } catch (e) {}

      /* 4) 마지막 안전장치: 최근 paymentPayload:* */
      const latestKey = findLatestPayloadKey();
      if (latestKey) {
        const raw3 = localStorage.getItem(latestKey);
        if (raw3) return JSON.parse(raw3);
      }

      return null;
    } catch (e) {
      return null;
    }
  }

  function setText(id, v) {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  }

  function normalizePosterSrc(src) {
    const s = String(src || "").trim();
    if (!s) return "";
    if (/^(https?:|data:|blob:)/i.test(s)) return s;
    if (s.startsWith("../")) return s.replace(/^\.\.\//, "");
    if (s.startsWith("imgs/")) return s;
    return s;
  }

  function mapPayLabel(v) {
    if (v === "card_easy") return "카드(간편결제)";
    if (v === "kakaopay") return "카카오페이";
    if (v === "payco") return "페이코";
    return "카드(번호입력)";
  }

  function normalizeAssetPath(src) {
    const s = String(src || "").trim();
    if (!s) return "";

    if (/^(https?:|data:|blob:)/i.test(s)) {
      try {
        const u = new URL(s);
        return u.pathname.replace(/^\//, "").replace(/^cinecube\//, "");
      } catch (e) {
        return s;
      }
    }

    if (s.startsWith("/cinecube/")) return s.replace(/^\/cinecube\//, "");
    if (s.startsWith("/")) return s.replace(/^\//, "");
    if (s.startsWith("cinecube/")) return s.replace(/^cinecube\//, "");
    if (s.startsWith("../")) return s.replace(/^\.\.\//, "");

    return s;
  }

  function readJsonArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeJsonArray(key, arr) {
    localStorage.setItem(key, JSON.stringify(arr));
  }

  const LS_BOOKED_MAP = "cc_bookedSeatsByShow";

  function readBookedMap() {
    try {
      const raw = localStorage.getItem(LS_BOOKED_MAP);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function writeBookedMap(map) {
    localStorage.setItem(LS_BOOKED_MAP, JSON.stringify(map || {}));
  }

  /* 표준 showKey: date|title|room|start|end */
  function makeShowKey(dateKey, show) {
    const d = String(dateKey || "").trim();
    const t = String(show?.title || "").trim();
    const r = String(show?.room || "").trim();
    const s = String(show?.start || "").trim();
    const e = String(show?.end || "").trim();
    return `${d}|${t}|${r}|${s}|${e}`;
  }

  /* 레거시 showKey: date|room|start|end|title */
  function makeLegacyShowKey(dateKey, show) {
    const d = String(dateKey || "").trim();
    const t = String(show?.title || "").trim();
    const r = String(show?.room || "").trim();
    const s = String(show?.start || "").trim();
    const e = String(show?.end || "").trim();
    return `${d}|${r}|${s}|${e}|${t}`;
  }

  function finalizeReservation(p, extra) {
    const userId = String(p?.user?.id || "").trim();
    if (!userId) return { ok: false, reason: "NO_USER" };

    const show = p?.activeShow || {};
    const showKey = makeShowKey(p?.activeDateKey, show);
    const legacyShowKey = makeLegacyShowKey(p?.activeDateKey, show);

    const seats = Array.isArray(p.selectedSeats) ? p.selectedSeats.map(String) : [];
    if (!seats.length) return { ok: false, reason: "NO_SEATS" };

    const bookedMap = readBookedMap();
    const prevBooked = Array.isArray(bookedMap[showKey]) ? bookedMap[showKey] : [];
    const prevBookedLegacy = Array.isArray(bookedMap[legacyShowKey]) ? bookedMap[legacyShowKey] : [];
    const bookedSet = new Set([...prevBooked, ...prevBookedLegacy].map(String));

    const soldKey = `cc_soldSeats::${showKey}`;
    const soldKeyLegacy = `cc_soldSeats::${legacyShowKey}`;
    const soldArr = readJsonArray(soldKey);
    const soldArrLegacy = readJsonArray(soldKeyLegacy);
    const soldSet = new Set([...soldArr, ...soldArrLegacy].map(String));

    const mergedSold = new Set([...bookedSet, ...soldSet]);
    const dup = seats.find((s) => mergedSold.has(s));
    if (dup) return { ok: false, reason: "SEAT_SOLD", seat: dup };

    seats.forEach((s) => mergedSold.add(String(s)));

    bookedMap[showKey] = Array.from(mergedSold);
    writeBookedMap(bookedMap);

    writeJsonArray(soldKey, Array.from(mergedSold));
    writeJsonArray(soldKeyLegacy, Array.from(mergedSold));

    const rec = {
      bookingId: `B${Date.now()}_${Math.random().toString(16).slice(2)}`,
      userId,
      title: String(show?.title || ""),
      posterSrc: normalizeAssetPath(p.posterSrc || show?.posterSrc || ""),
      dateKey: String(p.activeDateKey || ""),
      room: String(show?.room || ""),
      start: String(show?.start || ""),
      end: String(show?.end || ""),
      seats,
      adult: Number(p.adult || 0),
      youth: Number(p.youth || 0),
      total: Number(p.total || 0),
      totalPrice: Number(extra?.totalPrice || 0),
      discountLabel: String(extra?.discountLabel || "선택안함"),
      payLabel: String(extra?.payLabel || "카드(번호입력)"),
      paidAt: Date.now(),
      showKey
    };

    const list = readJsonArray("cc_reservations");
    list.unshift(rec);
    writeJsonArray("cc_reservations", list);

    return { ok: true, showKey };
  }

  const payload = readPayload();

  if (!payload || !payload.user) {
    alert("로그인 후 이용해주세요.");

    const loginUrl = "login.html";

    if (window.opener && !window.opener.closed) {
      try {
        window.opener.location.href = loginUrl;
        window.opener.focus();
      } catch (e) {}
      window.close();
      return;
    }

    window.location.href = loginUrl;
    return;
  }

  if (!payload || !payload.activeShow) {
    alert("결제 정보가 없습니다.");
    window.location.href = "index.html";
    return;
  }

  const show = payload.activeShow;
  const adult = Number(payload.adult || 0);
  const youth = Number(payload.youth || 0);
  const total = Number(payload.total || (adult + youth));

  const PRICE_ADULT = Number(payload.priceAdult || 11000);
  const PRICE_YOUTH = Number(payload.priceYouth || 9000);

  const adultPrice = adult * PRICE_ADULT;
  const youthPrice = youth * PRICE_YOUTH;
  const subtotal = adultPrice + youthPrice;

  const seatsArr = Array.isArray(payload.selectedSeats) ? payload.selectedSeats : [];
  const seatsText = seatsArr.length ? seatsArr.join(", ") : "-";

  const poster = document.getElementById("p-poster");
  if (poster) {
    poster.src = normalizePosterSrc(payload.posterSrc);
    poster.onerror = () => { poster.style.display = "none"; };
  }

  const totalSeats = Number(show.total ?? 0);
  const remainSeats = Number(show.now ?? 0);

  if (totalSeats > 0) {
    const sold = Math.max(0, Math.min(totalSeats, totalSeats - remainSeats));
    const rate = Math.floor((sold / totalSeats) * 100);
    setText("p-rate", `예매율 ${rate}%`);
  } else {
    setText("p-rate", "");
  }

  setText("p-age", String(show.age || "12"));
  setText("p-title", `${show.title || "-"} 2D(자막)`);
  setText("p-theater", "씨네큐브광화문");
  setText("p-date", String(payload.activeDateKey || "-"));
  setText("p-room", String(show.room || "-"));
  setText("p-time", `${show.start || "-"}~${show.end || "-"}`);
  setText("p-people", `성인 ${adult}명, 청소년 ${youth}명`);
  setText("p-seats", seatsText);

  setText("p-count", String(total));
  setText("p-ticket", won(subtotal));
  setText("p-line-detail", `티켓금액`);
  setText("p-line-price", won(subtotal));
  setText("p-total", won(subtotal));

  let discount = "";
  let pay = "card_input";

  function bindGroup(groupId, onChange, opts = { allowNone: false }) {
    const root = document.getElementById(groupId);
    if (!root) return;

    root.addEventListener("click", (e) => {
      const btn = e.target.closest(".pay-card");
      if (!btn) return;

      const isActive = btn.classList.contains("is-active");

      if (opts.allowNone && isActive) {
        root.querySelectorAll(".pay-card").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        onChange("");
        return;
      }

      root.querySelectorAll(".pay-card").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });

      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      onChange(btn.dataset.value || "");
    });
  }

  bindGroup("discount-group", (v) => { discount = v || ""; }, { allowNone: true });
  bindGroup("pay-group", (v) => { pay = v || "card_input"; }, { allowNone: false });

  document.getElementById("pay-reset")?.addEventListener("click", () => {
    try { sessionStorage.removeItem("paymentPayload"); } catch (e) {}
    try { sessionStorage.removeItem("paymentPayloadKey"); } catch (e) {}
    window.close();
  });

  document.getElementById("btn-prev")?.addEventListener("click", () => {
    window.close();
  });

  document.getElementById("btn-pay")?.addEventListener("click", () => {
    const discountLabel =
      discount === "coupon" ? "할인쿠폰" :
      discount === "moviepass" ? "영화관람권" :
      "선택안함";

    const payLabel = mapPayLabel(pay);

    const result = finalizeReservation(payload, {
      discountLabel,
      payLabel,
      totalPrice: subtotal
    });

    if (!result.ok) {
      if (result.reason === "SEAT_SOLD") {
        alert("이미 선택할 수 없는 좌석이 포함되어 있습니다. 좌석을 다시 선택해주세요.");
      } else {
        alert("결제를 완료할 수 없습니다.");
      }
      window.close();
      return;
    }

    alert("예약이 확정되었습니다.");

    try {
      if (window.opener && !window.opener.closed) {
        const mainWin = window.opener.opener;
        if (mainWin && !mainWin.closed) {
          mainWin.location.href = "mypage.html";
          mainWin.focus();
        } else {
          window.opener.location.href = "mypage.html";
          window.opener.focus();
        }

        window.opener.postMessage({ type: "cc:closeBookingWindow" }, "*");
        window.opener.close();
      }
    } catch (e) {}

    window.close();
  });
})();
