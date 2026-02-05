/* =========================
   Cinecube NOW Timetable (isolated)

   기능
   - 오늘부터 +6일까지 날짜 자동 생성(Asia/Seoul 기준)
   - 요일 템플릿(WEEK) 기반 상영작 렌더
   - 3줄 접기 + 3번째 줄부터 페이드 + 더보기로 부드럽게 확장
   - 썸네일 파일명: "이름.png" (공백/특수문자 안전처리)

   중요
   - booking.html에서 예매 데이터를 재사용할 수 있도록 window.CC_WEEK는 항상 세팅한다.

   오프라인/별도 페이지 예매
   - 시간 pill 클릭 시 booking.html을 새 창으로 연다.
   - 클릭된 회차 정보를 URL 파라미터로 전달한다.

   수정 포인트
   - index.html에서 cc-now-grid가 기본 opacity 0인 경우가 있어
     첫 렌더 직후에도 강제로 opacity/visibility를 올린다.
   ========================= */

(() => {
  const THUMB_DIR = "imgs/now";
  const MAX_ROWS = 3;

  const KOR_DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const ENG3 = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  const WEEK = {
    tue: [
      { title: "누벨바그", age: "12", start: "18:00", end: "19:46", room: "1관", now: 271, total: 293 },
      { title: "고백하지마", age: "12", start: "18:15", end: "19:23", room: "2관", now: 69, total: 72 },
      { title: "세계의 주인", age: "12", start: "19:40", end: "21:39", room: "2관", now: 50, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "20:00", end: "22:53", room: "1관", now: 242, total: 293 },
    ],
    wed: [
      { title: "파더 마더 시스터 브라더", age: "12", start: "09:20", end: "11:10", room: "1관", now: 276, total: 293 },
      { title: "세계의 주인", age: "12", start: "09:40", end: "11:39", room: "2관", now: 66, total: 72 },
      { title: "송 썽 블루", age: "12", start: "11:25", end: "13:37", room: "1관", now: 282, total: 293 },
      { title: "하나 그리고 둘", age: "12", start: "11:50", end: "14:43", room: "2관", now: 39, total: 72 },
      { title: "여행과 나날", age: "12", start: "13:50", end: "15:19", room: "1관", now: 220, total: 293 },
      { title: "슈퍼 해피 포에버", age: "12", start: "14:55", end: "16:30", room: "2관", now: 55, total: 72 },
      { title: "마이 선샤인", age: "ALL", start: "15:35", end: "17:06", room: "1관", now: 276, total: 293 },
      { title: "어리석은 자는 누구인가", age: "15", start: "16:45", end: "18:56", room: "2관", now: 66, total: 72 },
      { title: "누벨바그", age: "12", start: "17:20", end: "19:06", room: "1관", now: 279, total: 293 },
      { title: "리틀 아멜리", age: "ALL", start: "19:10", end: "20:27", room: "2관", now: 55, total: 72 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "19:30", end: "21:20", room: "1관", now: 112, total: 293 },
      { title: "송 썽 블루", age: "12", start: "20:40", end: "22:52", room: "2관", now: 69, total: 72 },
    ],
    thu: [
      { title: "마이 선샤인", age: "ALL", start: "09:25", end: "10:56", room: "1관", now: 290, total: 293 },
      { title: "누벨바그", age: "12", start: "09:50", end: "11:36", room: "2관", now: 66, total: 72 },
      { title: "리틀 아멜리", age: "ALL", start: "11:10", end: "12:27", room: "1관", now: 281, total: 293 },
      { title: "슈퍼 해피 포에버", age: "12", start: "11:50", end: "13:25", room: "2관", now: 59, total: 72 },
      { title: "국보", age: "15", start: "12:40", end: "15:35", room: "1관", now: 269, total: 293 },
      { title: "송 썽 블루", age: "12", start: "13:40", end: "15:52", room: "2관", now: 53, total: 72 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "15:50", end: "17:40", room: "1관", now: 267, total: 293 },
      { title: "어리석은 자는 누구인가", age: "15", start: "16:15", end: "18:26", room: "2관", now: 69, total: 72 },
      { title: "여행과 나날", age: "12", start: "17:55", end: "19:24", room: "1관", now: 270, total: 293 },
      { title: "광장", age: "12", start: "18:40", end: "19:53", room: "2관", now: 71, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "19:40", end: "22:33", room: "1관", now: 243, total: 293 },
      { title: "송 썽 블루", age: "12", start: "20:10", end: "22:22", room: "2관", now: 71, total: 72 },
    ],
    fri: [
      { title: "마이 선샤인", age: "ALL", start: "09:40", end: "11:11", room: "1관", now: 283, total: 293 },
      { title: "세계의 주인", age: "12", start: "10:00", end: "11:59", room: "2관", now: 53, total: 72 },
      { title: "송 썽 블루", age: "12", start: "11:25", end: "13:37", room: "1관", now: 290, total: 293 },
      { title: "누벨바그", age: "12", start: "12:20", end: "14:06", room: "2관", now: 66, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "14:20", end: "17:13", room: "2관", now: 49, total: 72 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "16:20", end: "18:10", room: "1관", now: 271, total: 293 },
      { title: "국보", age: "15", start: "17:30", end: "20:25", room: "2관", now: 62, total: 72 },
      { title: "여행과 나날", age: "12", start: "18:25", end: "19:54", room: "1관", now: 271, total: 293 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "20:10", end: "22:00", room: "1관", now: 272, total: 293 },
      { title: "리틀 아멜리", age: "ALL", start: "20:40", end: "21:57", room: "2관", now: 71, total: 72 },
    ],
    sat: [
      { title: "광장", age: "12", start: "09:40", end: "10:53", room: "2관", now: 69, total: 72 },
      { title: "송 썽 블루", age: "12", start: "10:00", end: "12:12", room: "1관", now: 288, total: 293 },
      { title: "리틀 아멜리", age: "ALL", start: "11:10", end: "12:27", room: "2관", now: 68, total: 72 },
      { title: "여행과 나날", age: "12", start: "12:25", end: "13:54", room: "1관", now: 262, total: 293 },
      { title: "송 썽 블루", age: "12", start: "12:45", end: "14:57", room: "2관", now: 68, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "14:10", end: "17:03", room: "1관", now: 216, total: 293 },
      { title: "슈퍼 해피 포에버", age: "12", start: "15:10", end: "16:45", room: "2관", now: 67, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "17:00", end: "19:53", room: "2관", now: 52, total: 72 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "17:20", end: "19:10", room: "1관", now: 243, total: 293 },
      { title: "국보", age: "15", start: "19:30", end: "22:25", room: "1관", now: 261, total: 293 },
      { title: "세계의 주인", age: "12", start: "20:10", end: "22:09", room: "2관", now: 59, total: 72 },
    ],
    sun: [
      { title: "리틀 아멜리", age: "ALL", start: "09:40", end: "10:57", room: "2관", now: 71, total: 72 },
      { title: "여행과 나날", age: "12", start: "10:00", end: "11:29", room: "1관", now: 281, total: 293 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "11:10", end: "13:00", room: "2관", now: 60, total: 72 },
      { title: "송 썽 블루", age: "12", start: "11:45", end: "13:57", room: "1관", now: 290, total: 293 },
      { title: "국보", age: "15", start: "13:15", end: "16:10", room: "2관", now: 46, total: 72 },
      { title: "마이 선샤인", age: "ALL", start: "14:30", end: "16:01", room: "1관", now: 198, total: 293 },
      { title: "누벨바그", age: "12", start: "16:25", end: "18:11", room: "2관", now: 53, total: 72 },
      { title: "파더 마더 시스터 브라더", age: "12", start: "17:25", end: "19:15", room: "1관", now: 275, total: 293 },
      { title: "여행과 나날", age: "12", start: "18:25", end: "19:54", room: "2관", now: 69, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "19:30", end: "22:23", room: "1관", now: 278, total: 293 },
      { title: "어리석은 자는 누구인가", age: "15", start: "20:10", end: "22:21", room: "2관", now: 71, total: 72 },
    ],
    mon: [
      { title: "파더 마더 시스터 브라더", age: "12", start: "09:40", end: "11:30", room: "1관", now: 288, total: 293 },
      { title: "세계의 주인", age: "12", start: "10:00", end: "11:59", room: "2관", now: 71, total: 72 },
      { title: "송 썽 블루", age: "12", start: "11:45", end: "13:57", room: "1관", now: 290, total: 293 },
      { title: "광장", age: "12", start: "12:15", end: "13:28", room: "2관", now: 71, total: 72 },
      { title: "세계의 주인", age: "12", start: "13:45", end: "15:44", room: "2관", now: 69, total: 72 },
      { title: "국보", age: "15", start: "14:10", end: "17:05", room: "1관", now: 286, total: 293 },
      { title: "고백하지마", age: "12", start: "16:00", end: "17:08", room: "2관", now: 70, total: 72 },
      { title: "슈퍼 해피 포에버", age: "12", start: "17:20", end: "18:55", room: "1관", now: 289, total: 293 },
      { title: "세계의 주인", age: "12", start: "17:40", end: "19:39", room: "2관", now: 71, total: 72 },
      { title: "하나 그리고 둘", age: "12", start: "19:20", end: "22:13", room: "1관", now: 286, total: 293 },
      { title: "광장", age: "12", start: "19:55", end: "21:08", room: "2관", now: 71, total: 72 },
    ],
  };

  window.CC_WEEK = WEEK;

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

  function pad2(n) {
    return String(n).padStart(2, "0");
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

  function ageClass(age) {
    const a = String(age || "").toUpperCase();
    if (a === "ALL") return "all";
    if (a === "15") return "fifteen";
    return "";
  }

  function openBookingPage(paramsObj) {
    const qs = new URLSearchParams();
    Object.entries(paramsObj || {}).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      const s = String(v).trim();
      if (!s) return;
      qs.set(k, s);
    });

    const url = `booking.html${qs.toString() ? "?" + qs.toString() : ""}`;

    const w = 1400;
    const h = 780;

    // 현재 브라우저가 떠 있는 "모니터" 기준으로 중앙 계산
    const dualScreenLeft = window.screenLeft !== undefined ? window.screenLeft : window.screenX;
    const dualScreenTop = window.screenTop !== undefined ? window.screenTop : window.screenY;

    const viewportW = window.innerWidth || document.documentElement.clientWidth || screen.width;
    const viewportH = window.innerHeight || document.documentElement.clientHeight || screen.height;

    const left = Math.round(dualScreenLeft + (viewportW - w) / 2);
    const top = Math.round(dualScreenTop + (viewportH - h) / 2);

    const features = `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;

    const win = window.open(url, "cinecubeBooking", features);
    if (!win) {
      window.location.href = url;
      return;
    }
    try {
      win.focus();
    } catch (e) { }
  }

  const strip = document.getElementById("cc-date-strip");
  const clip = document.getElementById("cc-now-clip");
  const grid = document.getElementById("cc-now-grid");
  const moreBtn = document.getElementById("cc-now-more");

  if (!strip || !clip || !grid || !moreBtn) return;

  const leftCol = grid.querySelector('[data-col="left"]');
  const rightCol = grid.querySelector('[data-col="right"]');
  if (!leftCol || !rightCol) return;

  let expandTimer = null;
  let currentDateKey = null;

  function rebuildDateStrip() {
    const base = nowKSTDate();
    const keys = Array.from({ length: 7 }, (_, i) => toISODateKey(addDays(base, i)));

    strip.innerHTML = keys
      .map((key, idx) => {
        const label = makeDateLabel(key);
        return `<button class="date${idx === 0 ? " active" : ""}" type="button" data-date="${key}">${label}</button>`;
      })
      .join("");

    return keys[0];
  }

  function buildItem(it, thumbPath, hidden) {
    const div = document.createElement("div");
    div.className = "cc-now-item" + (hidden ? " is-hidden" : "");

    div.innerHTML = `
      <div class="cc-now-thumb">
        <img src="${thumbPath}" alt="" onerror="this.remove();">
      </div>

      <div class="cc-now-title" title="${it.title}">
        ${it.title}
        <span class="cc-now-age ${ageClass(it.age)}">${it.age === "ALL" ? "ALL" : it.age}</span>
      </div>

      <button
        class="cc-now-pill"
        type="button"
        aria-label="예매 페이지 열기"
        data-title="${it.title}"
        data-age="${it.age}"
        data-start="${it.start}"
        data-end="${it.end}"
        data-room="${it.room}"
        data-now="${it.now}"
        data-total="${it.total}"
      >
        <span>${it.start}</span>
        <span>-</span>
        <span>${it.end}</span>
        <span class="room">${it.room}</span>
        <span class="seat-now">${it.now}</span>
        <span class="seat-total">/ ${it.total}석</span>
      </button>
    `;
    return div;
  }

  function setActiveDateBtn(dateKey) {
    strip.querySelectorAll(".date").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.date === dateKey);
    });
  }

  function calcCollapsedHeight() {
    const leftItems = leftCol.querySelectorAll(".cc-now-item");
    const rightItems = rightCol.querySelectorAll(".cc-now-item");
    const sample = leftItems[0] || rightItems[0];
    if (!sample) return 240;

    const rowH = sample.getBoundingClientRect().height;
    return Math.round(rowH * MAX_ROWS + 18);
  }

  function collapseToThreeRows() {
    if (expandTimer) {
      clearTimeout(expandTimer);
      expandTimer = null;
    }

    clip.classList.remove("is-expanded");
    clip.classList.remove("is-animating");
    clip.classList.add("is-collapsed");

    clip.style.height = calcCollapsedHeight() + "px";

    const hiddenExists = !!grid.querySelector(".cc-now-item.is-hidden");
    clip.classList.toggle("has-more", hiddenExists);
    moreBtn.style.display = hiddenExists ? "inline-flex" : "none";
  }

  function expandAll() {
    if (expandTimer) clearTimeout(expandTimer);

    clip.classList.remove("is-collapsed");
    clip.classList.add("is-expanded");
    clip.classList.add("is-animating");

    const hidden = grid.querySelectorAll(".cc-now-item.is-hidden");
    hidden.forEach((el, i) => {
      el.style.animationDelay = i * 40 + "ms";
    });

    const fullH = grid.scrollHeight + 20;
    requestAnimationFrame(() => {
      clip.style.height = fullH + "px";
    });

    expandTimer = window.setTimeout(() => {
      clip.classList.remove("is-animating");
      clip.style.height = "auto";
      expandTimer = null;
    }, 920);
  }

  function ensureGridVisible() {
    grid.style.opacity = "1";
    grid.style.visibility = "visible";
  }

  function render(dateKey) {
    currentDateKey = dateKey;

    const wkey = weekdayKeyFromDate(dateKey);
    const list = WEEK[wkey] || [];

    const left = [];
    const right = [];
    list.forEach((it, idx) => (idx % 2 === 0 ? left : right).push(it));

    leftCol.innerHTML = "";
    rightCol.innerHTML = "";

    left.forEach((it, i) => {
      leftCol.appendChild(buildItem(it, thumbForTitle(it.title), i >= MAX_ROWS));
    });

    right.forEach((it, i) => {
      rightCol.appendChild(buildItem(it, thumbForTitle(it.title), i >= MAX_ROWS));
    });

    collapseToThreeRows();
    setActiveDateBtn(dateKey);

    ensureGridVisible();
  }

  strip.addEventListener("click", (e) => {
    const btn = e.target.closest(".date");
    if (!btn) return;

    const key = btn.dataset.date;
    if (!key) return;

    collapseToThreeRows();

    grid.style.opacity = "0";
    window.setTimeout(() => {
      render(key);
      ensureGridVisible();
    }, 130);
  });

  moreBtn.addEventListener("click", () => {
    expandAll();
  });

  grid.addEventListener("click", (e) => {
    const pill = e.target.closest(".cc-now-pill");
    if (!pill) return;

    openBookingPage({
      movieTitle: pill.dataset.title || "",
      date: currentDateKey || "",
      start: pill.dataset.start || "",
      end: pill.dataset.end || "",
      room: pill.dataset.room || "",
      age: pill.dataset.age || "",
      now: pill.dataset.now || "",
      total: pill.dataset.total || "",
    });
  });

  grid.style.transition = "opacity 160ms ease";

  const todayKey = rebuildDateStrip();

  render(todayKey);
  ensureGridVisible();
})();
