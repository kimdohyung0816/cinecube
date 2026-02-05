/* js/mypage.js */
(() => {
  function won(n) {
    const v = Number(n || 0);
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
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

  function readJsonObject(key) {
    try {
      const raw = localStorage.getItem(key);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function writeJsonObject(key, obj) {
    localStorage.setItem(key, JSON.stringify(obj || {}));
  }

  function getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem("currentUser") || "null");
    } catch (e) {
      return null;
    }
  }

  function normalizePosterSrc(src) {
    const s = String(src || "").trim();
    if (!s) return "";
    if (/^(https?:|data:|blob:)/i.test(s)) return s;
    if (s.startsWith("../")) return s.replace(/^\.\.\//, "");
    if (s.startsWith("/cinecube/")) return s.replace(/^\/cinecube\//, "");
    if (s.startsWith("/")) return s.replace(/^\//, "");
    return s;
  }

  /* showKey 표준/레거시 둘 다 계산해서 좌석락 해제에 사용 */
  function makeStdShowKey(rec) {
    const dateKey = String(rec?.dateKey || "").trim();
    const title = String(rec?.title || "").trim();
    const room = String(rec?.room || "").trim();
    const start = String(rec?.start || "").trim();
    const end = String(rec?.end || "").trim();
    return `${dateKey}|${title}|${room}|${start}|${end}`;
  }

  function makeLegacyShowKey(rec) {
    const dateKey = String(rec?.dateKey || "").trim();
    const title = String(rec?.title || "").trim();
    const room = String(rec?.room || "").trim();
    const start = String(rec?.start || "").trim();
    const end = String(rec?.end || "").trim();
    return `${dateKey}|${room}|${start}|${end}|${title}`;
  }

  function soldKeyFromShowKey(showKey) {
    return `cc_soldSeats::${showKey}`;
  }

  const LS_BOOKED_MAP = "cc_bookedSeatsByShow";

  function removeSeatsFromLocks(rec) {
    const seats = Array.isArray(rec?.seats) ? rec.seats.map(String) : [];
    if (!seats.length) return;

    const stdKey = String(rec?.showKey || "").trim() || makeStdShowKey(rec);
    const legacyKey = makeLegacyShowKey(rec);

    /* 1) sold seats */
    [soldKeyFromShowKey(stdKey), soldKeyFromShowKey(legacyKey)].forEach((k) => {
      const arr = readJsonArray(k);
      const set = new Set(arr.map(String));
      seats.forEach((s) => set.delete(String(s)));
      writeJsonArray(k, Array.from(set));
    });

    /* 2) booked map (booking.js에서 잔여석/선택불가 반영) */
    const map = readJsonObject(LS_BOOKED_MAP);

    [stdKey, legacyKey].forEach((k) => {
      const prev = Array.isArray(map[k]) ? map[k].map(String) : [];
      if (!prev.length) return;

      const set = new Set(prev);
      seats.forEach((s) => set.delete(String(s)));

      if (set.size === 0) delete map[k];
      else map[k] = Array.from(set);
    });

    writeJsonObject(LS_BOOKED_MAP, map);
  }

  /* 예전에 "취소했는데 좌석이 계속 막힘" 데이터가 남아있을 수 있어서,
     페이지 들어올 때 취소건은 좌석락이 없도록 한 번 정리 */
  function reconcileCanceledLocksForUser(userId) {
    const list = readJsonArray("cc_reservations");
    let changed = false;

    list.forEach((r) => {
      if (String(r.userId || "") !== String(userId || "")) return;
      if (!r.canceled) return;

      removeSeatsFromLocks(r);
      changed = true;
    });

    if (changed) {
      /* reservations 자체는 유지하되, 락만 정리 */
      writeJsonArray("cc_reservations", list);
    }
  }

  const user = getCurrentUser();
  const listEl = document.getElementById("recentBookingList");
  const noBox = document.getElementById("noBookingBox");
  const countEl = document.getElementById("rbCount");
  const periodSel = document.getElementById("rbPeriod");

  const modalEl = document.getElementById("rbDetailModal");
  const modalBody = document.getElementById("rbModalBody");

  if (!user || !listEl) return;

  reconcileCanceledLocksForUser(user.id);

  function getUserReservations() {
    const all = readJsonArray("cc_reservations");
    const mode = String(periodSel?.value || "all");

    return all.filter((r) => {
      if (String(r.userId || "") !== String(user.id || "")) return false;

      const canceled = !!r.canceled;

      if (mode === "paid") return !canceled;
      if (mode === "canceled") return canceled;

      return true;
    });
  }

  function renderList() {
    const rows = getUserReservations();
    if (countEl) countEl.textContent = String(rows.length);

    if (!rows.length) {
      listEl.innerHTML = "";
      if (noBox) noBox.style.display = "block";
      return;
    }

    if (noBox) noBox.style.display = "none";

    listEl.innerHTML = rows
      .map((r) => {
        const poster = normalizePosterSrc(r.posterSrc);
        const title = String(r.title || "-");
        const price = won(r.totalPrice || 0);

        const canceled = !!r.canceled;
        const statusText = canceled ? "취소완료" : "예매완료";

        return `
          <li class="rb-item">
            <div class="rb-card" data-booking-id="${String(r.bookingId || "")}">
              <img class="rb-poster" src="${poster}" alt="${title}" onerror="this.style.display='none'">
              <div class="rb-main">
                <p class="rb-title">${title}</p>
                <p class="rb-price">${price}</p>
                <div class="rb-status">${statusText}</div>
              </div>
              <button type="button" class="rb-more" data-action="detail">상세보기</button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function openModal(html) {
    if (!modalEl) return;
    modalBody.innerHTML = html;
    modalEl.classList.add("is-open");
    modalEl.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove("is-open");
    modalEl.setAttribute("aria-hidden", "true");
  }

  function buildDetailHtml(r) {
    const poster = normalizePosterSrc(r.posterSrc);
    const title = String(r.title || "-");

    const seats = Array.isArray(r.seats) ? r.seats.join(", ") : "-";
    const people = `성인 ${Number(r.adult || 0)}명, 청소년 ${Number(r.youth || 0)}명`;

    const paidAt = r.paidAt ? new Date(Number(r.paidAt)).toLocaleString("ko-KR") : "-";
    const canceledAt = r.canceledAt ? new Date(Number(r.canceledAt)).toLocaleString("ko-KR") : "";

    const canceled = !!r.canceled;

    const actionButtons = canceled
      ? `
        <button type="button"
          data-action="delete"
          data-booking-id="${String(r.bookingId || "")}"
          style="border:1px solid rgba(0,0,0,.12); background:#fff; border-radius:10px;
                 padding:10px 12px; font-size:13px; font-weight:800; cursor:pointer;">
          영구 삭제하기
        </button>
      `
      : `
        <button type="button"
          data-action="cancel"
          data-booking-id="${String(r.bookingId || "")}"
          style="border:1px solid rgba(0,0,0,.12); background:#fff; border-radius:10px;
                 padding:10px 12px; font-size:13px; font-weight:800; cursor:pointer;">
          예약 취소하기
        </button>
      `;

    return `
      <div class="rb-detail">
        <div class="rb-detail__top">
          <img class="rb-detail__poster" src="${poster}" alt="${title}" onerror="this.style.display='none'">
          <div>
            <div class="rb-detail__title">${title}</div>
            <div class="rb-detail__meta">
              <div><span class="k">날짜</span> ${String(r.dateKey || "-")}</div>
              <div><span class="k">상영관</span> ${String(r.room || "-")}</div>
              <div><span class="k">시간</span> ${String(r.start || "-")}~${String(r.end || "-")}</div>
              <div><span class="k">인원</span> ${people}</div>
              <div><span class="k">좌석</span> ${seats}</div>
            </div>
          </div>
        </div>

        <div class="rb-detail__line"><span class="k">결제수단</span><span class="v">${String(r.payLabel || "-")}</span></div>
        <div class="rb-detail__line"><span class="k">할인</span><span class="v">${String(r.discountLabel || "-")}</span></div>
        <div class="rb-detail__line"><span class="k">결제일시</span><span class="v">${paidAt}</span></div>

        ${
          canceled
            ? `<div class="rb-detail__line"><span class="k">취소일시</span><span class="v">${canceledAt}</span></div>`
            : ""
        }

        <div class="rb-detail__total">
          <span>총 결제금액</span>
          <strong>${won(r.totalPrice || 0)}</strong>
        </div>

        <div style="margin-top:12px; display:flex; justify-content:flex-end; gap:10px;">
          ${actionButtons}
        </div>
      </div>
    `;
  }

  function cancelReservation(bookingId) {
    const id = String(bookingId || "").trim();
    if (!id) return;

    const list = readJsonArray("cc_reservations");
    const idx = list.findIndex((r) => String(r.bookingId || "") === id);
    if (idx === -1) {
      alert("예약 정보를 찾을 수 없습니다.");
      return;
    }

    const rec = list[idx];
    if (rec.canceled) {
      alert("이미 취소된 예약입니다.");
      return;
    }

    if (!confirm("예약을 취소하시겠습니까?")) return;

    /* 좌석락 해제 (soldKey + bookedMap 모두) */
    removeSeatsFromLocks(rec);

    rec.canceled = true;
    rec.canceledAt = Date.now();
    rec.status = "canceled";
    list[idx] = rec;

    writeJsonArray("cc_reservations", list);

    alert("예약이 취소되었습니다.");
    closeModal();
    renderList();
  }

  function deleteReservation(bookingId) {
    const id = String(bookingId || "").trim();
    if (!id) return;

    const list = readJsonArray("cc_reservations");
    const idx = list.findIndex((r) => String(r.bookingId || "") === id);
    if (idx === -1) {
      alert("예약 정보를 찾을 수 없습니다.");
      return;
    }

    const rec = list[idx];
    if (!rec.canceled) {
      alert("취소된 내역만 삭제할 수 있습니다.");
      return;
    }

    if (!confirm("이 내역을 영구 삭제할까요? 삭제 후 복구할 수 없습니다.")) return;

    /* 안전하게 한 번 더 좌석락 정리(이미 정리됐어도 문제없음) */
    removeSeatsFromLocks(rec);

    list.splice(idx, 1);
    writeJsonArray("cc_reservations", list);

    alert("삭제되었습니다.");
    closeModal();
    renderList();
  }

  listEl.addEventListener("click", (e) => {
    const card = e.target.closest(".rb-card");
    if (!card) return;

    const action = e.target.closest("[data-action]")?.dataset.action;
    if (action !== "detail") return;

    const bookingId = card.dataset.bookingId;
    const rows = getUserReservations();
    const rec = rows.find((r) => String(r.bookingId || "") === String(bookingId || ""));
    if (!rec) return;

    openModal(buildDetailHtml(rec));
  });

  document.addEventListener("click", (e) => {
    if (!modalEl) return;

    if (e.target.closest("#rbDetailModal [data-close]")) {
      closeModal();
      return;
    }

    const cancelBtn = e.target.closest("#rbModalBody [data-action='cancel']");
    if (cancelBtn) {
      cancelReservation(cancelBtn.dataset.bookingId);
      return;
    }

    const delBtn = e.target.closest("#rbModalBody [data-action='delete']");
    if (delBtn) {
      deleteReservation(delBtn.dataset.bookingId);
      return;
    }
  });

  periodSel?.addEventListener("change", renderList);

  renderList();
})();
