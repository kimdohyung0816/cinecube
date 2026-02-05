document.addEventListener("DOMContentLoaded", () => {
    const CC_WEEK = window.CC_WEEK;
    if (!CC_WEEK) return;

    const listEl = document.getElementById("movieList");
    const noMovieEl = document.getElementById("noMovie");
    const dateTitleEl = document.getElementById("dateTitle");
    const calEl = document.getElementById("calendar");
    const monthTitleEl = document.getElementById("monthTitle");

    if (!listEl || !dateTitleEl || !calEl || !monthTitleEl) return;

    const weekDaysKor = ["일", "월", "화", "수", "목", "금", "토"];
    const weekKeysEng = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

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

    function pad2(n) {
        return String(n).padStart(2, "0");
    }

    function toISO(date) {
        return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
    }

    function isoToYMD(iso) {
        const [y, m, d] = iso.split("-").map(Number);
        return { y, m, d };
    }

    function weekdayKeyFromISO(iso) {
        const { y, m, d } = isoToYMD(iso);
        const dt = new Date(y, m - 1, d);
        return weekKeysEng[dt.getDay()];
    }

    function setDateTitle(iso) {
        const { y, m, d } = isoToYMD(iso);
        const dt = new Date(y, m - 1, d);
        const kor = weekDaysKor[dt.getDay()];
        dateTitleEl.innerHTML = `${y}.${pad2(m)}.${pad2(d)}. <span>(${kor})</span>`;
    }

    function slugifyKoreanFilename(title) {
        let s = String(title || "").trim();
        s = s.replace(/[\/\\:\*\?"<>\|]/g, "").replace(/\s+/g, " ");
        s = s.replace(/\.+/g, ".");
        if (!s) s = "no-title";
        return s;
    }

    function posterForTitle(title) {
        return `imgs/now/${slugifyKoreanFilename(title)}.png`;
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
        try { win.focus(); } catch (e) { }
    }

    function getMovieIdByTitle(title) {
        try {
            if (typeof MOVIES !== "undefined" && MOVIES) {
                const arr = Object.values(MOVIES);
                const found = arr.find(m => m && String(m.title).trim() === String(title).trim());
                return found ? found.id : "";
            }
        } catch (e) { }
        return "";
    }

    function calcBookingRate(shows) {
        let total = 0;
        let remain = 0;
        shows.forEach(s => {
            total += Number(s.total || 0);
            remain += Number(s.now || 0);
        });
        if (!total) return 0;
        const booked = total - remain;
        return booked / total;
    }

    function renderMovieList(selectedISO) {
        listEl.innerHTML = "";
        if (noMovieEl) noMovieEl.style.display = "none";

        setDateTitle(selectedISO);

        const wk = weekdayKeyFromISO(selectedISO);
        const dayShows = Array.isArray(CC_WEEK[wk]) ? CC_WEEK[wk] : [];

        if (!dayShows.length) {
            if (noMovieEl) noMovieEl.style.display = "block";
            return;
        }

        const map = new Map();
        dayShows.forEach(s => {
            const key = String(s.title || "").trim();
            if (!key) return;
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(s);
        });

        const items = Array.from(map.entries())
            .map(([title, shows]) => ({ title, shows, rate: calcBookingRate(shows) }))
            .sort((a, b) => b.rate - a.rate);

        items.forEach(item => {
            const title = item.title;
            const shows = item.shows.slice().sort((a, b) => String(a.start).localeCompare(String(b.start)));
            const age = shows[0]?.age || "";

            const movieId = getMovieIdByTitle(title);
            const posterSrc = posterForTitle(title);

            const pills = shows.map(s => {
                const remain = Number(s.now || 0);
                const total = Number(s.total || 0);

                return `
    <button
      class="cc-now-pill"
      type="button"
      aria-label="예매 페이지 열기"
      data-title="${title}"
      data-age="${age}"
      data-date="${selectedISO}"
      data-start="${s.start}"
      data-end="${s.end}"
      data-room="${s.room}"
      data-now="${remain}"
      data-total="${total}"
    >
      <span>${s.start}</span>
      <span>-</span>
      <span>${s.end}</span>
      <span class="room">${s.room}</span>
      <span class="seat-now">${remain}</span>
      <span class="seat-total">/ ${total}석</span>
    </button>
  `;
            }).join("");


            const li = document.createElement("li");
            li.className = "tm-item";

            li.innerHTML = `
        <div class="tm-row">
          <div class="tm-info">
            <div class="tm-head">
              <h3 class="tm-title">
                <span class="tm-title-text">${title}</span>
                ${age ? `<span class="tm-age ${ageClass(age)}">${age}</span>` : ""}
              </h3>

              <button class="tm-btn" type="button" data-id="${movieId}">영화정보</button>
            </div>

            <div class="tm-pills">${pills}</div>
          </div>

          <div class="tm-poster">
            <img src="${posterSrc}" alt="${title}" onerror="this.style.display='none';">
          </div>
        </div>
      `;

            li.querySelector(".tm-btn").addEventListener("click", (e) => {
                const id = e.currentTarget.getAttribute("data-id");
                if (id) {
                    location.href = `movie-detail.html?id=${encodeURIComponent(id)}`;
                } else {
                    alert("영화 정보 데이터가 없습니다. (movies-data.js에서 해당 영화의 id가 필요합니다.)");
                }
            });

            li.querySelectorAll(".cc-now-pill").forEach(btn => {
                btn.addEventListener("click", () => {
                    openBookingPage({
                        movie: btn.dataset.title,
                        title: btn.dataset.title,
                        date: btn.dataset.date,
                        start: btn.dataset.start,
                        end: btn.dataset.end,
                        room: btn.dataset.room
                    });
                });
            });

            listEl.appendChild(li);
        });
    }

    function buildAvailableSet() {
        const base = nowKSTDate();
        const set = new Set();
        for (let i = 0; i < 7; i++) {
            const d = new Date(base);
            d.setDate(base.getDate() + i);
            set.add(toISO(d));
        }
        return set;
    }

    const availableSet = buildAvailableSet();
    const availableList = Array.from(availableSet).sort();
    let selectedISO = availableList[0];

    function renderCalendarFor(iso) {
        const { y, m } = isoToYMD(iso);

        const first = new Date(y, m - 1, 1);
        const firstDow = first.getDay();
        const daysInMonth = new Date(y, m, 0).getDate();
        const prevLast = new Date(y, m - 1, 0).getDate();

        monthTitleEl.textContent = `${y}.${pad2(m)}`;
        calEl.innerHTML = "";

        const cells = [];
        for (let i = 0; i < 42; i++) {
            const dayNum = i - firstDow + 1;
            let cellY = y, cellM = m, cellD = dayNum;
            let inMonth = true;

            if (dayNum < 1) {
                inMonth = false;
                const prevM = m - 1;
                if (prevM < 1) { cellY = y - 1; cellM = 12; }
                else { cellY = y; cellM = prevM; }
                cellD = prevLast + dayNum;
            } else if (dayNum > daysInMonth) {
                inMonth = false;
                const nextM = m + 1;
                if (nextM > 12) { cellY = y + 1; cellM = 1; }
                else { cellY = y; cellM = nextM; }
                cellD = dayNum - daysInMonth;
            }

            const isoKey = `${cellY}-${pad2(cellM)}-${pad2(cellD)}`;
            cells.push({ iso: isoKey, d: cellD, inMonth });
        }

        const rangeStart = availableList[0];
        const rangeEnd = availableList[availableList.length - 1];

        cells.forEach(c => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "calendar-day";
            btn.textContent = String(c.d);

            btn.classList.add(c.inMonth ? "in-month" : "out-month");

            const isAvail = availableSet.has(c.iso);
            if (!isAvail) btn.classList.add("disabled");

            if (isAvail) {
                btn.classList.add("range");
                if (c.iso === rangeStart) btn.classList.add("start");
                if (c.iso === rangeEnd) btn.classList.add("end");
                btn.style.cursor = "pointer";

                btn.addEventListener("click", () => {
                    selectedISO = c.iso;
                    renderCalendarFor(selectedISO);
                    renderMovieList(selectedISO);
                });
            }

            if (c.iso === selectedISO) btn.classList.add("selected");

            calEl.appendChild(btn);
        });
    }

    renderCalendarFor(selectedISO);
    renderMovieList(selectedISO);
});
