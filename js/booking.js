(() => {
  /*
    booking.js
    - booking.html(예매 페이지/팝업)의 전체 상호작용을 제어한다.
    - Step1: 영화/날짜/시간 선택
    - 관람등급 안내 모달 확인 후 Step2(인원/좌석)로 이동
    - Step2: 인원 제한, 좌석 선택 제한, 판매완료/선택불가 처리, 금액 계산
    - 결제는 payment.html로 payloadKey 전달(로컬 저장) 후 처리
    - 취소는 mypage에서 cc_bookings_v1 및 cc_soldSeats:: 를 정리해야 한다(아래에 제공)
  */

  /* ===== 상수/유틸 ===== */

  const PRICE_ADULT = 11000;
  const PRICE_YOUTH = 9000;
  const MAX_PEOPLE = 8;

  const KOR_DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const ENG3 = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  const THUMB_DIR = "imgs/now";

  const LS_BOOKINGS = "cc_bookings_v1";
  const LS_SOLD_PREFIX = "cc_soldSeats::";

  const BOOKING_OPEN_SELECTORS = [
    'a.m-link[href="booking.html"]',
    ".quick-book",
    ".ccHeroCard__btn--lime",
    "[data-booking-open]",
    'a[href="booking.html"]',
    'a[href^="booking.html#"]',
  ].join(",");

  const GUEST_EXCLUDE_SELECTORS = [
    "[data-guest-booking]",
    ".guest-booking",
    "[data-guest]",
    "[data-guest-pay]",
  ].join(",");

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function nowKSTDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const y = Number(parts.find((p) => p.type === "year").value);
    const m = Number(parts.find((p) => p.type === "month").value);
    const d = Number(parts.find((p) => p.type === "day").value);

    return new Date(y, m - 1, d);
  }

  function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }

  function toISODateKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function weekdayKeyFromDate(dateKey) {
    const [y, m, d] = dateKey.split("-").map(Number);
    return ENG3[new Date(y, m - 1, d).getDay()];
  }

  function makeDateLabel(dateKey) {
    const [y, m, d] = dateKey.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${pad2(dt.getMonth() + 1)}.${pad2(dt.getDate())}(${KOR_DOW[dt.getDay()]})`;
  }

  function makeMonthLabel(dateKey) {
    const [y, m] = dateKey.split("-").map(Number);
    return `${y}.${m}`;
  }

  function timeToMinutes(hhmm) {
    const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return 9999;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function slugifyKoreanFilename(title) {
    let s = String(title || "").trim();
    s = s.replace(/[\/\\:\*\?"<>\|]/g, "").replace(/\s+/g, " ");
    s = s.replace(/\.+/g, ".");
    if (!s) s = "no-title";
    return s;
  }

  function thumbForTitle(title) {
    return `${THUMB_DIR}/${slugifyKoreanFilename(title)}.png`;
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
    if (s.startsWith("html/")) return s.replace(/^html\//, "");

    return s;
  }

  function page(pathInHtmlFolder, pathFromRoot) {
    const raw = String(pathFromRoot || pathInHtmlFolder || "");
    return raw.replace(/^html\//, "");
  }

  function getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem("currentUser") || "null");
    } catch (e) {
      return null;
    }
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
    localStorage.setItem(key, JSON.stringify(Array.isArray(arr) ? arr : []));
  }

  function makeShowKey(dateKey, show) {
    const d = String(dateKey || "").trim();
    const room = String(show?.room || "").trim();
    const start = String(show?.start || "").trim();
    const end = String(show?.end || "").trim();
    const title = String(show?.title || "").trim();
    return `${d}|${room}|${start}|${end}|${title}`;
  }

  const LS_BOOKED_MAP = "cc_bookedSeatsByShow";

  function makeAltShowKey1(dateKey, show) {
    const d = String(dateKey || "").trim();
    const title = String(show?.title || "").trim();
    const room = String(show?.room || "").trim();
    const start = String(show?.start || "").trim();
    const end = String(show?.end || "").trim();
    return `${d}|${title}|${room}|${start}|${end}`;
  }

  function readBookedMap() {
    try {
      const raw = localStorage.getItem(LS_BOOKED_MAP);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function soldKeyFor(dateKey, show) {
    return `${LS_SOLD_PREFIX}${makeShowKey(dateKey, show)}`;
  }

  function readSoldSeatsSet(dateKey, show) {
    const stdKey = soldKeyFor(dateKey, show);
    const altShowKey = makeAltShowKey1(dateKey, show);
    const altKey = `${LS_SOLD_PREFIX}${altShowKey}`;

    const set = new Set();

    readJsonArray(stdKey).forEach((v) => set.add(String(v)));
    readJsonArray(altKey).forEach((v) => set.add(String(v)));

    const bookedMap = readBookedMap();
    const stdShowKey = makeShowKey(dateKey, show);
    const fromBookedStd = Array.isArray(bookedMap[stdShowKey]) ? bookedMap[stdShowKey] : [];
    const fromBookedAlt = Array.isArray(bookedMap[altShowKey]) ? bookedMap[altShowKey] : [];

    [...fromBookedStd, ...fromBookedAlt].forEach((v) => set.add(String(v)));

    return set;
  }

  function writeSoldSeatsSet(dateKey, show, setOrArr) {
    const stdKey = soldKeyFor(dateKey, show);

    const altShowKey = makeAltShowKey1(dateKey, show);
    const altKey = `${LS_SOLD_PREFIX}${altShowKey}`;

    const arr = Array.isArray(setOrArr) ? setOrArr : Array.from(setOrArr || []);
    const out = arr.map((v) => String(v));

    writeJsonArray(stdKey, out);
    writeJsonArray(altKey, out);
  }

  function getSoldCount(dateKey, showLike) {
    const seatKey = soldKeyFor(dateKey, showLike);
    try {
      const arr = readJsonArray(seatKey);
      return Array.isArray(arr) ? arr.length : 0;
    } catch (e) {
      return 0;
    }
  }

  /* 결정적 랜덤이 필요한 곳이 있다면 유지(현재는 좌석 랜덤 sold를 쓰지 않음) */
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ===== DOM 참조 ===== */

  let overlay, closeBtn, resetBtn, nextBtn;
  let step1, step2;

  let movieListEl, dateListEl, monthEl, timeListEl;
  let posterImg, titleEl, roomEl, ageEl, dateEl, timeEl, seatEl;

  let sortBtns = [];
  let sortMode = "time";

  let searchWrap, searchBtn, searchBox, searchInput, searchClearBtn;
  let searchQuery = "";

  let rgOverlay, rgClose, rgOk;
  let rgMovieLine, rgDatetime, rgBadge, rgGrade, rgDesc;

  let seatBackBtn, seatPayBtn;
  let adultInput, youthInput;
  let peopleTotalEl, selectedListEl, totalPriceEl;
  let seatMapEl, seatMetaEl, seatStageEl;
  let pcBtns = [];

  /* ===== 상태 ===== */

  let dateKeys = [];
  let activeDateKey = null;
  let activeMovieTitle = null;

  /*
    activeShow
    - title, room, start, end, age, now, total
    - now는 잔여좌석으로 사용한다.
  */
  let activeShow = null;

  let selectedSeats = new Set();
  let soldSeats = new Set();
  let blockedSeats = new Set();

  /* ===== 데이터 ===== */

  function getWeekData() {
    return window.CC_WEEK || {};
  }

  function buildNext7DateKeys() {
    const base = nowKSTDate();
    return Array.from({ length: 7 }, (_, i) => toISODateKey(addDays(base, i)));
  }

  function getDayListByDateKey(dateKey) {
    const wkey = weekdayKeyFromDate(dateKey);
    return getWeekData()[wkey] || [];
  }

  function getAllTitlesAcrossDates() {
    const set = new Set();
    dateKeys.forEach((k) => {
      getDayListByDateKey(k).forEach((it) => set.add(it.title));
    });
    return [...set];
  }

  function getAvailableDatesForTitle(title) {
    if (!title) return [];
    return dateKeys.filter((k) => getDayListByDateKey(k).some((it) => it.title === title));
  }

  function getEarliestStartAcrossDates(title) {
    let best = 9999;
    dateKeys.forEach((k) => {
      getDayListByDateKey(k).forEach((it) => {
        if (it.title !== title) return;
        best = Math.min(best, timeToMinutes(it.start));
      });
    });
    return best;
  }

  function setNextEnabled(on) {
    if (!nextBtn) return;
    nextBtn.disabled = !on;
    nextBtn.style.opacity = on ? "1" : "0.5";
    nextBtn.style.cursor = on ? "pointer" : "not-allowed";
  }

  function clearStep1RightPane() {
    activeShow = null;

    titleEl.textContent = activeMovieTitle || "-";
    roomEl.textContent = "-";
    ageEl.textContent = "-";
    dateEl.textContent = "-";
    timeEl.textContent = "-";
    seatEl.textContent = "-";

    if (activeMovieTitle) {
      posterImg.src = thumbForTitle(activeMovieTitle);
      posterImg.style.display = "block";
      posterImg.onerror = () => (posterImg.style.display = "none");
    } else {
      posterImg.style.display = "none";
    }

    setNextEnabled(false);
  }

  /* ===== 모달 열기/닫기 ===== */

  function openModal() {
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    closeSearch(true);
    closeRatingGuide();
    goToStep1();
  }

  /* ===== 단계 전환 ===== */

  function goToStep1() {
    step2.classList.remove("is-open");
    step2.setAttribute("aria-hidden", "true");
    step1.style.display = "flex";
  }

  function goToStep2() {
    step1.style.display = "none";
    step2.classList.add("is-open");
    step2.setAttribute("aria-hidden", "false");

    requestAnimationFrame(() => {
      fitSeatMapToStage();
    });
  }

  /* ===== 검색 ===== */

  function openSearch() {
    searchWrap.classList.add("is-open");
    searchBox.setAttribute("aria-hidden", "false");
    setTimeout(() => searchInput.focus(), 0);
  }

  function closeSearch(clear) {
    if (!searchWrap.classList.contains("is-open")) return;

    searchWrap.classList.remove("is-open");
    searchBox.setAttribute("aria-hidden", "true");

    if (clear) {
      searchQuery = "";
      searchInput.value = "";
      buildMovieList();
      buildTimeList();
    }
  }

  function applySearchQuery(v) {
    searchQuery = String(v || "");
    buildMovieList();
    buildTimeList();
  }

  /* ===== 관람등급 안내 ===== */

  function closeRatingGuide() {
    rgOverlay.classList.remove("is-open");
    rgOverlay.setAttribute("aria-hidden", "true");
  }

  function makeFullDateTime(dateKey, start, end) {
    const [y, m, d] = String(dateKey).split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${y}-${pad2(m)}-${pad2(d)}(${KOR_DOW[dt.getDay()]}) ${start}~${end}`;
  }

  function ratingPayload(age) {
    const a = String(age || "12").toUpperCase();

    if (a === "ALL") {
      return {
        badgeText: "ALL",
        badgeClass: "all",
        grade: "전체 관람가",
        descHtml: "본 영화는 전체 나이 관람 가능한 영화입니다.",
      };
    }

    if (a === "15") {
      return {
        badgeText: "15",
        badgeClass: "fifteen",
        grade: "15세 이상 관람가",
        descHtml:
          "본 영화는 만 15세 이상 관람 가능한 영화입니다.<br>" +
          "만 15세 미만 고객은 부모님 또는 만 19세 이상 보호자 동반 시 관람이 가능합니다.<br><br>" +
          "연령 확인 불가 시 입장이 제한 될 수 있습니다.",
      };
    }

    return {
      badgeText: "12",
      badgeClass: "",
      grade: "12세 이상 관람가",
      descHtml:
        "본 영화는 만 12세 이상 관람 가능한 영화입니다.<br>" +
        "만 12세 미만 고객은 부모님 또는 만 19세 이상 보호자 동반 시 관람이 가능합니다.<br><br>" +
        "연령 확인 불가 시 입장이 제한 될 수 있습니다.",
    };
  }

  function openRatingGuide() {
    if (!activeShow) {
      alert("상영 시간을 선택해주세요.");
      return;
    }

    const fmt = "2D(자막)";
    rgMovieLine.textContent = `씨네큐브광화문 ${activeShow.room || "-"} ${fmt}`;
    rgDatetime.textContent = makeFullDateTime(
      activeDateKey,
      activeShow.start || "-",
      activeShow.end || "-"
    );

    const p = ratingPayload(activeShow.age);
    rgBadge.textContent = p.badgeText;
    rgBadge.classList.remove("all", "fifteen");
    if (p.badgeClass) rgBadge.classList.add(p.badgeClass);

    rgGrade.textContent = p.grade;
    rgDesc.innerHTML = p.descHtml;

    rgOverlay.classList.add("is-open");
    rgOverlay.setAttribute("aria-hidden", "false");
  }

  /* ===== Step1: 목록 빌드 ===== */

  function buildDateList() {
    if (!dateKeys.length) dateKeys = buildNext7DateKeys();

    const availableSet = new Set(
      activeMovieTitle ? getAvailableDatesForTitle(activeMovieTitle) : []
    );

    const monthBase = activeDateKey ? activeDateKey : dateKeys[0];
    monthEl.textContent = monthBase ? makeMonthLabel(monthBase) : "";

    if (!activeMovieTitle) {
      activeDateKey = null;
    } else {
      const firstAvail = dateKeys.find((k) => availableSet.has(k)) || null;
      if (!activeDateKey || (activeDateKey && !availableSet.has(activeDateKey))) {
        activeDateKey = firstAvail;
      }
    }

    dateListEl.innerHTML = dateKeys
      .map((k) => {
        const canSelect = activeMovieTitle ? availableSet.has(k) : false;
        const isActive = activeDateKey && k === activeDateKey;

        const cls = [
          "rp-date-item",
          isActive ? "is-active" : "",
          canSelect ? "" : "is-disabled",
        ]
          .filter(Boolean)
          .join(" ");

        return `<div class="${cls}" data-date="${k}">${makeDateLabel(k)}</div>`;
      })
      .join("");
  }

  function buildMovieList() {
    if (!dateKeys.length) dateKeys = buildNext7DateKeys();

    let titles = getAllTitlesAcrossDates();

    const q = (searchQuery || "").trim();
    if (q) {
      const q2 = q.replace(/\s+/g, "");
      titles = titles.filter((t) => {
        const t1 = String(t || "");
        const t2 = t1.replace(/\s+/g, "");
        return t1.includes(q) || t2.includes(q2);
      });
    }

    if (sortMode === "title") {
      titles.sort((a, b) => a.localeCompare(b, "ko-KR"));
    } else {
      titles.sort((a, b) => {
        const ta = getEarliestStartAcrossDates(a);
        const tb = getEarliestStartAcrossDates(b);
        if (ta !== tb) return ta - tb;
        return a.localeCompare(b, "ko-KR");
      });
    }

    if (activeMovieTitle && !titles.includes(activeMovieTitle)) activeMovieTitle = null;

    movieListEl.innerHTML = titles
      .map((title) => {
        let first = null;
        for (const k of dateKeys) {
          first = getDayListByDateKey(k).find((it) => it.title === title);
          if (first) break;
        }

        const age = first?.age || "12";
        const ageText = String(age).toUpperCase() === "ALL" ? "ALL" : String(age);
        const ageClass =
          String(age).toUpperCase() === "ALL" ? "all" : String(age) === "15" ? "fifteen" : "";

        return `
        <div class="rp-movie-item${title === activeMovieTitle ? " is-active" : ""}" data-title="${title}">
          <div class="rp-age ${ageClass}">${ageText}</div>
          <div class="rp-movie-title" title="${title}">${title}</div>
        </div>
      `;
      })
      .join("");
  }

  function buildTimeList() {
    if (!activeMovieTitle) {
      timeListEl.innerHTML = `<div class="rp-time-empty">영화를 선택하면 상영 날짜와 시간이 표시됩니다.</div>`;
      clearStep1RightPane();
      return;
    }

    const available = getAvailableDatesForTitle(activeMovieTitle);
    if (!available.length) {
      timeListEl.innerHTML = `<div class="rp-time-empty">선택한 영화의 상영 일정이 없습니다.</div>`;
      activeDateKey = null;
      buildDateList();
      clearStep1RightPane();
      return;
    }

    if (!activeDateKey || !available.includes(activeDateKey)) {
      activeDateKey = available[0];
      buildDateList();
    }

    const dayList = getDayListByDateKey(activeDateKey);

    const times = dayList
      .filter((it) => it.title === activeMovieTitle)
      .slice()
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));

    timeListEl.innerHTML = times
      .map((it) => {
        const start = String(it.start || "").trim();
        const end = String(it.end || "").trim();
        const room = String(it.room || "").trim();

        const hall = room.includes("2") ? HALL2 : HALL1;
        const total = Number(String(it.total ?? hall.total).trim()) || hall.total;

        const showLike = { title: it.title, room, start, end };
        const soldSet = readSoldSeatsSet(activeDateKey, showLike);
        const remain = Math.max(0, total - soldSet.size);

        const isSoldOut = remain <= 0;

        return `
        <div class="rp-timebox ${isSoldOut ? "is-soldout" : ""}"
             data-room="${room}" data-start="${start}" data-end="${end}"
             data-age="${it.age}" data-now="${remain}" data-total="${total}"
             ${isSoldOut ? 'aria-disabled="true"' : ""}>
          <div class="rp-time-left">
            <div class="rp-time-clock">
              <span class="rp-time-start">${start}</span>
              <span class="rp-time-tilde">~</span>
              <span class="rp-time-end">${end}</span>
            </div>

            <div class="rp-time-sub">
              <span class="rp-time-room">${room}</span>
              <span class="rp-time-seat">${remain}</span>
              <span class="rp-time-total">/ ${total}석</span>
            </div>
          </div>

          <div class="rp-time-cta">${isSoldOut ? "마감" : "예매"}</div>
        </div>
      `;
      })
      .join("");

    const firstBox = timeListEl.querySelector(".rp-timebox:not(.is-soldout)");
    if (firstBox) {
      firstBox.classList.add("is-active");

      activeShow = {
        title: activeMovieTitle,
        room: firstBox.dataset.room,
        start: firstBox.dataset.start,
        end: firstBox.dataset.end,
        age: firstBox.dataset.age,
        now: Number(firstBox.dataset.now),
        total: Number(firstBox.dataset.total),
      };

      syncRightPane();
      return;
    }

    timeListEl.innerHTML = `<div class="rp-time-empty">선택한 날짜에 상영 시간이 없습니다.</div>`;
    clearStep1RightPane();
  }

  function syncRightPane() {
    if (!activeShow) return;

    buildSoldSeatsForShow();

    titleEl.textContent = activeShow.title || "-";
    roomEl.textContent = activeShow.room || "-";
    ageEl.textContent = activeShow.age || "-";
    dateEl.textContent = activeDateKey || "-";
    timeEl.textContent = `${activeShow.start || "-"}-${activeShow.end || "-"}`;
    seatEl.textContent = `${Number(activeShow.now ?? 0)} / ${Number(activeShow.total ?? 0)}석`;

    posterImg.src = thumbForTitle(activeShow.title);
    posterImg.style.display = "block";
    posterImg.onerror = () => {
      posterImg.style.display = "none";
    };

    setNextEnabled(true);
  }

  function setSortMode(nextMode) {
    sortMode = nextMode;

    sortBtns.forEach((btn) => {
      const on = btn.dataset.sort === sortMode;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    buildMovieList();
    buildTimeList();
  }

  function resetToFirst() {
    closeRatingGuide();
    closeSearch(true);

    activeDateKey = toISODateKey(nowKSTDate());
    activeMovieTitle = null;
    activeShow = null;

    setSortMode("time");
    buildDateList();
    buildMovieList();
    buildTimeList();
    goToStep1();
  }

  /* ===== Step2: 좌석 스펙 ===== */

  const HALL2 = {
    name: "2관",
    total: 72,
    rows: [
      ["A", 8],
      ["B", 8],
      ["C", 8],
      ["D", 8],
      ["E", 8],
      ["F", 8],
      ["G", 8],
      ["H", 8],
      ["I", 8],
    ],
    split: (n) => ({ left: n / 2, right: n / 2 }),
  };

  const HALL1 = {
    name: "1관",
    total: 293,
    rows: [
      ["A", 23],
      ["B", 23],
      ["C", 23],
      ["D", 23],
      ["E", 23],
      ["F", 23],
      ["G", 23],
      ["H", 22],
      ["I", 22],
      ["J", 22],
      ["K", 22],
      ["L", 22],
      ["M", 22],
    ],
    split: (count) => {
      if (count === 23) return { blocks: [8, 7, 8] };
      if (count === 22) return { blocks: [8, 6, 8] };

      const left = Math.floor(count / 2);
      const right = count - left;
      return { blocks: [left, right] };
    },
  };

  function isHall2(roomStr) {
    const r = String(roomStr || "");
    return r.includes("2관") || r.trim() === "2";
  }

  function getHallSpec() {
    return isHall2(activeShow?.room) ? HALL2 : HALL1;
  }

  function buildSeatIds(hall) {
    const ids = [];
    for (const [row, count] of hall.rows) {
      for (let i = 1; i <= count; i++) ids.push(`${row}${i}`);
    }
    return ids;
  }

  function buildSoldSeatsForShow() {
    soldSeats = new Set();
    if (!activeDateKey || !activeShow) return;

    const hall = getHallSpec();
    const total = buildSeatIds(hall).length;

    soldSeats = readSoldSeatsSet(activeDateKey, activeShow);

    activeShow.total = total;
    activeShow.now = Math.max(0, total - soldSeats.size);
  }

  function buildBlockedSeatsForShow() {
    return new Set();
  }

  function isSeatDisabled(seatId) {
    return soldSeats.has(seatId) || blockedSeats.has(seatId);
  }

  /* ===== Step2: 좌석 맵 렌더/리사이즈 ===== */

  function makeSeatBtn(seatId) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "seat";
    b.textContent = seatId.replace(/^[A-Z]/, "");
    b.dataset.seat = seatId;

    if (soldSeats.has(seatId)) b.classList.add("sold");
    if (blockedSeats.has(seatId)) b.classList.add("sold");
    if (selectedSeats.has(seatId)) b.classList.add("selected");

    if (isSeatDisabled(seatId)) {
      b.setAttribute("aria-disabled", "true");
      b.tabIndex = -1;
    }

    b.addEventListener("click", () => onSeatClick(seatId));
    return b;
  }

  function renderSeatMap() {
    const hall = getHallSpec();
    seatMapEl.innerHTML = "";

    seatMetaEl.textContent =
      `${activeShow.title} · ${activeDateKey} · ${activeShow.start}~${activeShow.end} · ${activeShow.room} (총 ${buildSeatIds(hall).length}석)`;

    for (const [rowLabel, count] of hall.rows) {
      if (hall.name === "1관" && rowLabel === "H") {
        const aisleRow = document.createElement("div");
        aisleRow.className = "seat-row-aisle";
        seatMapEl.appendChild(aisleRow);
      }

      const splitRes = hall.split(count);
      const blocks = Array.isArray(splitRes?.blocks)
        ? splitRes.blocks
        : (() => {
          const left = Math.floor(count / 2);
          const right = count - left;
          return [left, right];
        })();

      const rowEl = document.createElement("div");
      rowEl.className = "seat-row";

      const lab = document.createElement("div");
      lab.className = "seat-row-label";
      lab.textContent = rowLabel;

      const block = document.createElement("div");
      block.className = "seat-row-block";

      let seatNum = 1;
      for (const blockCount of blocks) {
        const grid = document.createElement("div");
        grid.className = "seat-grid";

        for (let i = 0; i < blockCount; i++) {
          grid.appendChild(makeSeatBtn(`${rowLabel}${seatNum}`));
          seatNum += 1;
        }

        block.appendChild(grid);
      }

      rowEl.appendChild(lab);
      rowEl.appendChild(block);

      seatMapEl.appendChild(rowEl);
    }

    fitSeatMapToStage();
    syncSeatUI();
  }

  function fitSeatMapToStage() {
    if (!seatStageEl || !seatMapEl) return;

    const legendEl = seatStageEl.querySelector(".seat-legend");
    const screenEl = seatStageEl.querySelector(".seat-screen");

    const stageRect = seatStageEl.getBoundingClientRect();
    if (stageRect.height <= 0 || stageRect.width <= 0) return;

    const hall = getHallSpec();
    const isHall2Now = hall && hall.name === "2관";

    const trySizes = isHall2Now
      ? [48, 46, 44, 42, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22]
      : [28, 26, 24, 22, 20, 19, 18, 17, 16];

    for (const size of trySizes) {
      const gap =
        size >= 48 ? 9 :
          size >= 40 ? 8 :
            size >= 32 ? 7 :
              size >= 22 ? 6 :
                size >= 19 ? 5 : 4;

      const aisle =
        size >= 48 ? 26 :
          size >= 40 ? 24 :
            size >= 32 ? 22 :
              size >= 22 ? 18 :
                size >= 19 ? 16 : 14;

      const font = Math.max(10, Math.round(size * 0.42));

      seatMapEl.style.setProperty("--seat-size", `${size}px`);
      seatMapEl.style.setProperty("--gap", `${gap}px`);
      seatMapEl.style.setProperty("--aisle", `${aisle}px`);
      seatMapEl.style.setProperty("--seat-font", `${font}px`);

      seatStageEl.style.setProperty("--seat-size", `${size}px`);
      seatStageEl.style.setProperty("--gap", `${gap}px`);
      seatStageEl.style.setProperty("--aisle", `${aisle}px`);
      seatStageEl.style.setProperty("--seat-font", `${font}px`);

      void seatMapEl.offsetHeight;

      const legendRect = legendEl?.getBoundingClientRect();
      const mapRect = seatMapEl.getBoundingClientRect();
      const screenRect = screenEl?.getBoundingClientRect();

      const bottomOk = legendRect ? legendRect.bottom <= stageRect.bottom - 2 : true;
      const widthOk = mapRect.left >= stageRect.left - 2 && mapRect.right <= stageRect.right + 2;
      const topOk = screenRect ? mapRect.top >= screenRect.bottom - 2 : true;

      if (bottomOk && widthOk && topOk) break;
    }
  }

  function getPeopleCounts() {
    const adult = clamp(Number(adultInput.value || 0), 0, MAX_PEOPLE);
    const youth = clamp(Number(youthInput.value || 0), 0, MAX_PEOPLE);
    const total = clamp(adult + youth, 0, MAX_PEOPLE);

    if (adult + youth > MAX_PEOPLE) {
      const newYouth = MAX_PEOPLE - adult;
      youthInput.value = String(clamp(newYouth, 0, MAX_PEOPLE));
      return { adult, youth: clamp(newYouth, 0, MAX_PEOPLE), total: MAX_PEOPLE };
    }

    return { adult, youth, total };
  }

  function setPeopleCounts({ adult, youth }) {
    adultInput.value = String(clamp(adult, 0, MAX_PEOPLE));
    youthInput.value = String(clamp(youth, 0, MAX_PEOPLE));
    onPeopleChange();
  }

  function onPeopleChange() {
    const { adult, youth, total } = getPeopleCounts();
    peopleTotalEl.textContent = String(total);

    if (selectedSeats.size > total) {
      const arr = Array.from(selectedSeats);
      while (selectedSeats.size > total) selectedSeats.delete(arr.pop());
    }

    const price = adult * PRICE_ADULT + youth * PRICE_YOUTH;
    totalPriceEl.textContent = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    syncSeatUI();
  }

  function onSeatClick(seatId) {
    if (isSeatDisabled(seatId)) return;

    const { total } = getPeopleCounts();
    if (total <= 0) return;

    if (selectedSeats.has(seatId)) {
      selectedSeats.delete(seatId);
    } else {
      if (selectedSeats.size >= total) return;
      selectedSeats.add(seatId);
    }

    syncSeatUI();
  }

  function syncSeatUI() {
    seatMapEl.querySelectorAll(".seat").forEach((btn) => {
      const id = btn.dataset.seat;

      btn.classList.toggle("selected", selectedSeats.has(id));
      btn.classList.toggle("sold", soldSeats.has(id) || blockedSeats.has(id));

      const disabled = isSeatDisabled(id);
      btn.style.pointerEvents = disabled ? "none" : "";
      btn.style.opacity = disabled ? "0.95" : "";
    });

    selectedListEl.innerHTML = "";

    const sorted = Array.from(selectedSeats).sort((a, b) => {
      const ra = a[0], rb = b[0];
      if (ra !== rb) return ra.localeCompare(rb);
      return Number(a.slice(1)) - Number(b.slice(1));
    });

    for (const id of sorted) {
      const chip = document.createElement("div");
      chip.className = "seat-chip";
      chip.innerHTML = `${id}<span class="x" data-seat="${id}">×</span>`;
      selectedListEl.appendChild(chip);
    }

    selectedListEl.querySelectorAll(".x").forEach((x) => {
      x.addEventListener("click", () => {
        const id = x.dataset.seat;
        selectedSeats.delete(id);
        syncSeatUI();
      });
    });

    const { total } = getPeopleCounts();
    const ok = total > 0 && selectedSeats.size === total;

    seatPayBtn.disabled = !ok;
    seatPayBtn.style.opacity = ok ? "1" : "0.6";
    seatPayBtn.style.cursor = ok ? "pointer" : "not-allowed";
  }

  function prepareSeatStep() {
    selectedSeats = new Set();

    blockedSeats = buildBlockedSeatsForShow();
    buildSoldSeatsForShow();

    setPeopleCounts({ adult: 0, youth: 0 });
    renderSeatMap();
  }

  /* ===== 이벤트 바인딩 ===== */

  function bindEvents() {
    closeBtn.addEventListener("click", closeBookingPage);
    resetBtn.addEventListener("click", resetToFirst);

    nextBtn.addEventListener("click", openRatingGuide);

    rgClose.addEventListener("click", closeRatingGuide);
    rgOverlay.addEventListener("click", (e) => {
      if (e.target === rgOverlay) closeRatingGuide();
    });

    rgOk.addEventListener("click", () => {
      closeRatingGuide();
      if (!activeShow) return;
      prepareSeatStep();
      goToStep2();
    });

    searchBtn.addEventListener("click", openSearch);
    searchClearBtn.addEventListener("click", () => closeSearch(true));
    searchInput.addEventListener("input", (e) => applySearchQuery(e.target.value));
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSearch(true);
    });

    sortBtns.forEach((btn) => {
      btn.addEventListener("click", () => setSortMode(btn.dataset.sort));
    });

    dateListEl.addEventListener("click", (e) => {
      const item = e.target.closest(".rp-date-item");
      if (!item) return;

      if (!activeMovieTitle) return;
      if (item.classList.contains("is-disabled")) return;

      activeDateKey = item.dataset.date;
      buildDateList();
      buildTimeList();
    });

    function openCenteredPopup(url, w = 1260, h = 760) {
      const dualLeft = window.screenLeft ?? window.screenX ?? 0;
      const dualTop = window.screenTop ?? window.screenY ?? 0;

      const width = window.innerWidth || document.documentElement.clientWidth || screen.width;
      const height = window.innerHeight || document.documentElement.clientHeight || screen.height;

      const left = Math.max(0, Math.floor(dualLeft + (width - w) / 2));
      const top = Math.max(0, Math.floor(dualTop + (height - h) / 2));

      const features = `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;
      const win = window.open(url, "cinecubePay", features);

      if (win) win.focus();
      return win;
    }

    function redirectOpenerToLoginAndClose() {
      const loginUrl = "login.html";

      if (window.opener && !window.opener.closed) {
        try { window.opener.location.href = loginUrl; } catch (e) { }
        try { window.close(); return; } catch (e) { }
      }

      window.location.href = loginUrl;
    }

    movieListEl.addEventListener("click", (e) => {
      const item = e.target.closest(".rp-movie-item");
      if (!item) return;

      activeMovieTitle = item.dataset.title;

      movieListEl.querySelectorAll(".rp-movie-item").forEach((el) => el.classList.remove("is-active"));
      item.classList.add("is-active");

      buildDateList();
      buildTimeList();
    });

    timeListEl.addEventListener("click", (e) => {
      const box = e.target.closest(".rp-timebox");
      if (!box) return;

      if (box.classList.contains("is-soldout") || Number(box.dataset.now || 0) <= 0) return;

      timeListEl.querySelectorAll(".rp-timebox").forEach((el) => el.classList.remove("is-active"));
      box.classList.add("is-active");

      activeShow = {
        title: activeMovieTitle,
        room: box.dataset.room,
        start: box.dataset.start,
        end: box.dataset.end,
        age: box.dataset.age,
        now: Number(box.dataset.now),
        total: Number(box.dataset.total),
      };

      syncRightPane();
    });

    seatBackBtn.addEventListener("click", () => {
      goToStep1();
    });

    pcBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.target;
        const d = Number(btn.dataset.delta);

        const adult = Number(adultInput.value || 0);
        const youth = Number(youthInput.value || 0);

        if (t === "adult") setPeopleCounts({ adult: adult + d, youth });
        if (t === "youth") setPeopleCounts({ adult, youth: youth + d });
      });
    });

    const peopleInputHandler = () => onPeopleChange();
    adultInput.addEventListener("input", peopleInputHandler);
    youthInput.addEventListener("input", peopleInputHandler);

    function wheelAdjust(e, el) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -1 : 1;
      el.value = String(clamp(Number(el.value || 0) + delta, 0, MAX_PEOPLE));
      onPeopleChange();
    }

    adultInput.addEventListener("wheel", (e) => wheelAdjust(e, adultInput), { passive: false });
    youthInput.addEventListener("wheel", (e) => wheelAdjust(e, youthInput), { passive: false });

    seatPayBtn.addEventListener("click", () => {
      const { adult, youth, total } = getPeopleCounts();
      if (total <= 0 || selectedSeats.size !== total) return;

      const user = getCurrentUser();
      if (!user) {
        alert("로그인 후 이용해주세요.");
        redirectOpenerToLoginAndClose();
        return;
      }

      const payload = {
        user,
        activeShow,
        activeDateKey,
        adult,
        youth,
        total,
        selectedSeats: Array.from(selectedSeats),
        priceAdult: PRICE_ADULT,
        priceYouth: PRICE_YOUTH,
        posterSrc: normalizeAssetPath(
          posterImg?.getAttribute("src") ||
          posterImg?.src ||
          thumbForTitle(activeShow.title)
        ),
        returnUrl: "index.html",
      };

      const payloadKey = `paymentPayload:${Date.now()}_${Math.random().toString(16).slice(2)}`;

      /* 1) localStorage + 2) sessionStorage 둘 다 저장 (안전장치) */
      try { localStorage.setItem(payloadKey, JSON.stringify(payload)); } catch (e) { }
      try { sessionStorage.setItem("paymentPayload", JSON.stringify(payload)); } catch (e) { }
      try { sessionStorage.setItem("paymentPayloadKey", payloadKey); } catch (e) { }

      const url = `${page("payment.html", "payment.html")}?payloadKey=${encodeURIComponent(payloadKey)}`;
      const win = openCenteredPopup(url, 1400, 780);

      if (!win) window.location.href = url;
    });


    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;

      if (rgOverlay.classList.contains("is-open")) {
        closeRatingGuide();
        return;
      }
      if (searchWrap.classList.contains("is-open")) {
        closeSearch(true);
        return;
      }
      if (overlay.classList.contains("is-open")) closeModal();
    });

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });

    window.addEventListener("resize", () => {
      if (!step2.classList.contains("is-open")) return;
      fitSeatMapToStage();
    });
  }

  /* ===== 트리거: now-timetable pill ===== */

  function bindOpenFromTimetable() {
    document.addEventListener("click", (e) => {
      const pill = e.target.closest(".cc-now-pill");
      if (!pill) return;

      document.querySelectorAll(".cc-now-pill.is-selected").forEach((el) => {
        el.classList.remove("is-selected");
      });
      pill.classList.add("is-selected");

      if (!window.CC_WEEK) {
        return;
      }

      const activeBtn = document.querySelector("#cc-date-strip .date.active");
      activeDateKey = activeBtn?.dataset?.date || toISODateKey(nowKSTDate());

      const item = pill.closest(".cc-now-item");
      const titleWrap = item?.querySelector(".cc-now-title");
      const title = (titleWrap?.childNodes?.[0]?.textContent || titleWrap?.textContent || "").trim();

      const start = pill.querySelector("span:nth-child(1)")?.textContent?.trim() || "";
      const end = pill.querySelector("span:nth-child(3)")?.textContent?.trim() || "";
      const room = pill.querySelector(".room")?.textContent?.trim() || "";

      closeSearch(true);
      buildDateList();
      buildMovieList();

      if (title) {
        activeMovieTitle = title;
        buildMovieList();
      }

      buildTimeList();

      const boxes = [...timeListEl.querySelectorAll(".rp-timebox")];
      const match = boxes.find((b) => b.dataset.start === start && b.dataset.end === end && b.dataset.room === room);

      if (match) {
        boxes.forEach((b) => b.classList.remove("is-active"));
        match.classList.add("is-active");

        activeShow = {
          title: activeMovieTitle,
          room: match.dataset.room,
          start: match.dataset.start,
          end: match.dataset.end,
          age: match.dataset.age,
          now: Number(match.dataset.now),
          total: Number(match.dataset.total),
        };

        syncRightPane();
      }

      goToStep1();
      openModal();
    });
  }

  /* ===== 트리거: 전체 "예매" 클릭(비회원 제외) ===== */

  function isGuestTrigger(targetEl) {
    if (!targetEl) return false;
    if (targetEl.closest(GUEST_EXCLUDE_SELECTORS)) return true;

    const t = (targetEl.innerText || "").replace(/\s+/g, " ").trim();
    if (t.includes("비회원")) return true;

    return false;
  }

  function isBookingWordTrigger(targetEl) {
    if (!targetEl) return false;

    const t = (targetEl.innerText || "").replace(/\s+/g, " ").trim();
    if (!t.includes("예매")) return false;
    if (t.includes("예매내역") || t.includes("예매확인")) return false;

    return true;
  }

  function resolveSignupUrl() {
    const p = window.location.pathname.replace(/\\/g, "/");
    return page("signup.html", "signup.html");
  }

  let __guestOverlayEl = null;

  function openGuestNotSupported() {
    if (!__guestOverlayEl) {
      const wrap = document.createElement("div");
      wrap.className = "cc-guest-overlay";
      wrap.id = "cc-guest-overlay";
      wrap.setAttribute("aria-hidden", "true");

      wrap.innerHTML = `
      <div class="cc-guest-modal" role="dialog" aria-modal="true" aria-labelledby="cc-guest-title">
        <div class="cc-guest-title" id="cc-guest-title">안내</div>
        <div class="cc-guest-msg">
          아직 지원하지 않습니다.<br>
          회원가입 후 이용해주세요.
        </div>
        <button type="button" class="cc-guest-ok" id="cc-guest-ok">회원가입으로 이동</button>
      </div>
    `;

      document.body.appendChild(wrap);
      __guestOverlayEl = wrap;

      const okBtn = wrap.querySelector("#cc-guest-ok");
      okBtn.addEventListener("click", () => {
        window.location.href = resolveSignupUrl();
      });

      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && __guestOverlayEl.classList.contains("is-open")) {
          __guestOverlayEl.classList.remove("is-open");
          __guestOverlayEl.setAttribute("aria-hidden", "true");
        }
      });

      wrap.addEventListener("click", (e) => {
        if (e.target === wrap) {
          wrap.classList.remove("is-open");
          wrap.setAttribute("aria-hidden", "true");
        }
      });
    }

    __guestOverlayEl.classList.add("is-open");
    __guestOverlayEl.setAttribute("aria-hidden", "false");
  }

  function isGuestBookingCancelTrigger(el) {
    if (!el) return false;
    if (el.closest("[data-guest-booking], .guest-booking")) return true;

    const t = (el.innerText || "").replace(/\s+/g, " ").trim();
    return t.includes("비회원 예매/취소") || t.includes("비회원예매/취소");
  }

  function bindOpenFromBookingTriggers() {
    document.addEventListener("click", (e) => {
      const raw = e.target;

      const triggerEl =
        raw.closest(BOOKING_OPEN_SELECTORS) ||
        raw.closest('a, button, [role="button"], .m-link, .ccHeroCard__btn');

      if (!triggerEl) return;

      if (isGuestBookingCancelTrigger(triggerEl)) {
        if (triggerEl.tagName === "A") e.preventDefault();
        openGuestNotSupported();
        return;
      }

      if (isGuestTrigger(triggerEl)) return;

      const matchedSelectorTrigger = Boolean(raw.closest(BOOKING_OPEN_SELECTORS));
      const matchedWordTrigger = isBookingWordTrigger(triggerEl);

      if (!matchedSelectorTrigger && !matchedWordTrigger) return;
      if (!overlay) return;

      if (triggerEl.tagName === "A") e.preventDefault();

      resetToFirst();
      openModal();

      const heroCard = triggerEl.closest(".ccHeroCard");
      const movieTitle =
        heroCard?.querySelector("img")?.alt?.trim() ||
        triggerEl.dataset.movieTitle ||
        triggerEl.dataset.movie ||
        "";

      if (movieTitle) {
        openSearch();
        searchInput.value = movieTitle;
        applySearchQuery(movieTitle);
      }
    });
  }

  /* ===== 로그인/복구 ===== */

  function buildBookingSnapshot() {
    const { adult, youth, total } = getPeopleCounts();

    return {
      version: 1,
      activeDateKey,
      activeMovieTitle,
      activeShow,
      adult,
      youth,
      total,
      selectedSeats: Array.from(selectedSeats),
      step: step2 && step2.classList.contains("is-open") ? 2 : 1,
    };
  }

  function restorePendingBookingIfAny() {
    const raw = sessionStorage.getItem("pendingBooking");
    if (!raw) return;

    let p = null;
    try {
      p = JSON.parse(raw);
    } catch (e) {
      sessionStorage.removeItem("pendingBooking");
      return;
    }

    sessionStorage.removeItem("pendingBooking");

    closeRatingGuide();
    closeSearch(true);

    activeDateKey = p.activeDateKey || toISODateKey(nowKSTDate());
    activeMovieTitle = p.activeMovieTitle || null;

    buildDateList();
    buildMovieList();
    buildTimeList();

    if (p.activeShow) {
      const boxes = [...timeListEl.querySelectorAll(".rp-timebox")];
      const match = boxes.find(
        (b) =>
          b.dataset.start === String(p.activeShow.start || "") &&
          b.dataset.end === String(p.activeShow.end || "") &&
          b.dataset.room === String(p.activeShow.room || "")
      );

      if (match) {
        boxes.forEach((b) => b.classList.remove("is-active"));
        match.classList.add("is-active");

        activeShow = {
          title: activeMovieTitle,
          room: match.dataset.room,
          start: match.dataset.start,
          end: match.dataset.end,
          age: match.dataset.age,
          now: Number(match.dataset.now),
          total: Number(match.dataset.total),
        };
        syncRightPane();
      }
    }

    if (p.step === 2 && p.activeShow) {
      selectedSeats = new Set();
      blockedSeats = new Set();
      buildSoldSeatsForShow();

      renderSeatMap();
      setPeopleCounts({ adult: Number(p.adult || 0), youth: Number(p.youth || 0) });

      selectedSeats = new Set(Array.isArray(p.selectedSeats) ? p.selectedSeats : []);
      syncSeatUI();

      goToStep2();
    } else {
      goToStep1();
    }

    openModal();
  }

  function closeBookingPage() {
    try {
      window.close();
    } catch (e) { }

    setTimeout(() => {
      if (!window.closed) {
        if (history.length > 1) history.back();
        else window.location.href = "index.html";
      }
    }, 50);
  }

  /* ===== 초기화 ===== */

  function initBookingPage() {
    overlay = document.getElementById("rp-overlay");
    if (!overlay) return;

    closeBtn = document.getElementById("rp-close");
    resetBtn = document.getElementById("rp-reset");
    nextBtn = document.getElementById("rp-next");

    step1 = document.getElementById("rp-step-1");
    step2 = document.getElementById("rp-step-2");

    movieListEl = document.getElementById("rp-movie-list");
    dateListEl = document.getElementById("rp-date-list");
    monthEl = document.getElementById("rp-month");
    timeListEl = document.getElementById("rp-time-list");

    posterImg = document.getElementById("rp-poster-img");
    titleEl = document.getElementById("rp-title");
    roomEl = document.getElementById("rp-room");
    ageEl = document.getElementById("rp-age");
    dateEl = document.getElementById("rp-date");
    timeEl = document.getElementById("rp-time");
    seatEl = document.getElementById("rp-seat");

    sortBtns = [...document.querySelectorAll(".rp-sort-btn")];

    searchWrap = document.getElementById("rp-search-wrap");
    searchBtn = document.getElementById("rp-search-btn");
    searchBox = document.getElementById("rp-search-box");
    searchInput = document.getElementById("rp-search");
    searchClearBtn = document.getElementById("rp-search-clear");

    rgOverlay = document.getElementById("rg-overlay");
    rgClose = document.getElementById("rg-close");
    rgOk = document.getElementById("rg-ok");
    rgMovieLine = document.getElementById("rg-movie-line");
    rgDatetime = document.getElementById("rg-datetime");
    rgBadge = document.getElementById("rg-badge");
    rgGrade = document.getElementById("rg-grade");
    rgDesc = document.getElementById("rg-desc");

    seatBackBtn = document.getElementById("seat-back");
    seatPayBtn = document.getElementById("seat-pay");
    adultInput = document.getElementById("people-adult");
    youthInput = document.getElementById("people-youth");
    peopleTotalEl = document.getElementById("people-total");
    selectedListEl = document.getElementById("seat-selected-list");
    totalPriceEl = document.getElementById("seat-total-price");
    seatMapEl = document.getElementById("seat-map");
    seatMetaEl = document.getElementById("seat-meta");
    seatStageEl = document.querySelector(".seat-stage");
    pcBtns = [...document.querySelectorAll(".pc-btn")];

    const qs = new URLSearchParams(location.search);
    const qTitle = String(qs.get("movieTitle") || qs.get("title") || "").trim();
    const qDate = String(qs.get("date") || "").trim();
    const qStart = String(qs.get("start") || "").trim();
    const qEnd = String(qs.get("end") || "").trim();
    const qRoom = String(qs.get("room") || "").trim();

    dateKeys = buildNext7DateKeys();

    activeMovieTitle = qTitle || null;
    activeDateKey = qTitle ? (qDate || null) : null;

    buildMovieList();
    buildDateList();
    buildTimeList();
    goToStep1();

    bindEvents();

    bindOpenFromTimetable();
    bindOpenFromBookingTriggers();

    restorePendingBookingIfAny();

    if (qTitle) {
      activeMovieTitle = qTitle;

      const items = [...movieListEl.querySelectorAll(".rp-movie-item")];
      items.forEach((el) => el.classList.toggle("is-active", el.dataset.title === qTitle));

      buildTimeList();
      syncRightPane();
    }

    if (qStart || qRoom || qEnd) {
      const boxes = [...timeListEl.querySelectorAll(".rp-timebox")];
      const match = boxes.find((b) => {
        if (qStart && b.dataset.start !== qStart) return false;
        if (qEnd && b.dataset.end !== qEnd) return false;
        if (qRoom && b.dataset.room !== qRoom) return false;
        return true;
      });

      if (match) match.click();
    }

    setNextEnabled(Boolean(activeShow));
    openModal();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBookingPage();
  });

})();
