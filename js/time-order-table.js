document.addEventListener('DOMContentLoaded', () => {
    const calendarGrid = document.getElementById('calendar');
    const dateTitle = document.getElementById('dateTitle');
    const hall1Container = document.getElementById('hall1');
    const hall2Container = document.getElementById('hall2');
    const monthTitle = document.getElementById('monthTitle');

    const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
    const DOW_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

    function fmt2(n) {
        return String(n).padStart(2, '0');
    }

    function getKSTTodayStartUTC() {
        const now = new Date();
        const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
        return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
    }

    function addDaysUTC(d, n) {
        const x = new Date(d.getTime());
        x.setUTCDate(x.getUTCDate() + n);
        return x;
    }

    function formatDateStrFromUTC(dUtc) {
        const y = dUtc.getUTCFullYear();
        const m = fmt2(dUtc.getUTCMonth() + 1);
        const dd = fmt2(dUtc.getUTCDate());
        const dow = weekDays[dUtc.getUTCDay()];
        return `${y}.${m}.${dd}(${dow})`;
    }

    function sameUTCDay(a, b) {
        return a.getUTCFullYear() === b.getUTCFullYear() &&
            a.getUTCMonth() === b.getUTCMonth() &&
            a.getUTCDate() === b.getUTCDate();
    }

    function parseDayKorFromDateStr(dateStr) {
        const m = String(dateStr).match(/\((.)\)/);
        return m ? m[1] : null;
    }

    function korDayToKey(kor) {
        const map = { '일': 'sun', '월': 'mon', '화': 'tue', '수': 'wed', '목': 'thu', '금': 'fri', '토': 'sat' };
        return map[kor] || null;
    }
    function isoFromDateStr(dateStr) {
        // "YYYY.MM.DD(요일)" -> "YYYY-MM-DD"
        const m = String(dateStr || "").match(/^(\d{4})\.(\d{2})\.(\d{2})/);
        if (!m) return "";
        return `${m[1]}-${m[2]}-${m[3]}`;
    }
    window.isoFromDateStr = isoFromDateStr;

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
    window.openBookingPage = openBookingPage;

    function findMovieByTitle(title) {
        const all = Object.values(MOVIES || {});
        return all.find(m => m && m.title === title) || null;
    }

    function normalizeShowItem(show) {
        const room = show.room || show.hall || "";
        let start = show.start || "";
        let end = show.end || "";

        if ((!start || !end) && typeof show.time === "string" && show.time.includes("~")) {
            const parts = show.time.split("~");
            start = parts[0].trim();
            end = parts[1].trim();
        }

        return { title: show.title || "", start, end, room };
    }

    const rangeStart = getKSTTodayStartUTC();
    const rangeEnd = addDaysUTC(rangeStart, 6);

    let selectedUTC = rangeStart;
    let selectedDate = formatDateStrFromUTC(selectedUTC);

    init();

    function init() {
        renderCalendar();
        renderSchedules(selectedDate);
    }

    function renderCalendar() {
        const y = rangeStart.getUTCFullYear();
        const m = rangeStart.getUTCMonth();

        monthTitle.textContent = `${y}.${fmt2(m + 1)}`;
        calendarGrid.innerHTML = "";

        const firstOfMonth = new Date(Date.UTC(y, m, 1));
        const firstDow = firstOfMonth.getUTCDay();
        const gridStart = addDaysUTC(firstOfMonth, -firstDow);

        const cells = [];
        for (let i = 0; i < 42; i++) cells.push(addDaysUTC(gridStart, i));

        cells.forEach((d, idx) => {
            const btn = document.createElement('button');
            btn.type = "button";
            btn.className = "calendar-day";

            const inMonth = (d.getUTCMonth() === m);
            btn.classList.add(inMonth ? "in-month" : "out-month");
            btn.textContent = d.getUTCDate();

            const inRange = (d.getTime() >= rangeStart.getTime() && d.getTime() <= rangeEnd.getTime());
            if (!inRange) btn.classList.add("disabled");

            if (inRange) {
                btn.classList.add("range");

                const col = idx % 7;
                const prevIdx = idx - 1;
                const nextIdx = idx + 1;

                const prevInRange = (col !== 0) && prevIdx >= 0
                    ? (cells[prevIdx].getTime() >= rangeStart.getTime() && cells[prevIdx].getTime() <= rangeEnd.getTime())
                    : false;

                const nextInRange = (col !== 6) && nextIdx < cells.length
                    ? (cells[nextIdx].getTime() >= rangeStart.getTime() && cells[nextIdx].getTime() <= rangeEnd.getTime())
                    : false;

                if (!prevInRange) btn.classList.add("start");
                if (!nextInRange) btn.classList.add("end");

                btn.onclick = () => {
                    selectedUTC = d;
                    selectedDate = formatDateStrFromUTC(selectedUTC);
                    renderCalendar();
                    renderSchedules(selectedDate);
                };
            }

            if (sameUTCDay(d, selectedUTC)) btn.classList.add("selected");
            calendarGrid.appendChild(btn);
        });
    }

    function renderSchedules(dateStr) {
        const dateParts = dateStr.split('(');
        dateTitle.innerHTML = `${dateParts[0]} <span>(${dateParts[1]}</span>`;
        hall1Container.innerHTML = "";
        hall2Container.innerHTML = "";

        const ccWeek = window.CC_WEEK;

        if (ccWeek) {
            const dayKor = parseDayKorFromDateStr(dateStr);
            const key = korDayToKey(dayKor);
            const dayList = (key && Array.isArray(ccWeek[key])) ? ccWeek[key] : [];

            dayList.forEach(rawShow => {
                const show = normalizeShowItem(rawShow);
                if (!show.title) return;

                const movie = findMovieByTitle(show.title);

                const card = document.createElement('div');
                card.className = 'movie-card';

                card.innerHTML = `
          <div class="movie-info-wrap">
            <div class="movie-time">${show.start} <span>~ ${show.end}</span></div>
            <div class="movie-title">${movie.title}</div>
            <div class="movie-meta">${movie.info.rating} | ${movie.info.runningTime} | ${movie.info.genre}</div>

            <div class="movie-buttons">
              <button class="btn-info" onclick="location.href='movie-detail.html?id=${movie.id}'">영화정보</button>
              <button class="btn-book"
                onclick="openBookingPage({
                    title: '${movie.title.replace(/'/g, "\\'")}',
                    date: '${isoFromDateStr(dateStr)}',
                    start: '${show.start}',
                    end: '${show.end}',
                    room: '${show.room}'
                })"
                >예매하기 →</button>
            </div>
          </div>
          <div class="timetable-poster">
            <img src="${movie.poster[0].replace('../', '')}" alt="${movie.title}">
          </div>
        `;

                if (show.room === "1관") hall1Container.appendChild(card);
                else if (show.room === "2관") hall2Container.appendChild(card);
            });
        } else {
            const allMovies = Object.values(MOVIES || {});
            allMovies.forEach(movie => {
                const todaySchedules = (movie.timetable || []).filter(t => t.date === dateStr);

                todaySchedules.forEach(sched => {
                    const card = document.createElement('div');
                    card.className = 'movie-card';

                    const parts = String(sched.time || "").split('~');
                    const startTime = (parts[0] || "").trim();
                    const endTime = (parts[1] || "").trim();

                    card.innerHTML = `
            <div class="movie-info-wrap">
              <div class="movie-time">${startTime} <span>~ ${endTime}</span></div>
              <div class="movie-title">${movie.title}</div>
              <div class="movie-meta">${movie.info.rating} | ${movie.info.runningTime} | ${movie.info.genre}</div>

              <div class="movie-buttons">
                <button class="btn-info" onclick="location.href='movie-detail.html?id=${movie.id}'">영화정보</button>
                <button class="btn-book"
                onclick="openBookingPage({
                    title: '${movie.title.replace(/'/g, "\\'")}',
                    date: '${isoFromDateStr(dateStr)}',
                    start: '${startTime}',
                    end: '${endTime}',
                    room: '${sched.hall}'
                })"
                >예매하기 →</button>
              </div>
            </div>
            <div class="timetable-poster">
              <img src="${movie.poster[0].replace('../', '')}" alt="${movie.title}">
            </div>
          `;

                    if (sched.hall === "1관") hall1Container.appendChild(card);
                    else hall2Container.appendChild(card);
                });
            });
        }

        if (hall1Container.innerHTML === "") hall1Container.innerHTML = "<p class='no-data'>상영 정보가 없습니다.</p>";
        if (hall2Container.innerHTML === "") hall2Container.innerHTML = "<p class='no-data'>상영 정보가 없습니다.</p>";
    }
});
