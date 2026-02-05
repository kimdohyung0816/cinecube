const params = new URLSearchParams(location.search);
const movie = MOVIES[params.get("id")];
const posterGallery = document.getElementById("posterGallery");

posterGallery.innerHTML = "";

if (movie) {
    document.title = movie.title + " - 씨네큐브";
}

if (movie.poster.length === 1) {
    const img = document.createElement("img");
    img.src = movie.poster[0];
    img.className = "poster-img single";
    posterGallery.appendChild(img);
} else {
    movie.poster.forEach(src => {
        const img = document.createElement("img");
        img.src = src;
        img.className = "poster-img";
        posterGallery.appendChild(img);
    });
}

document.getElementById("en-title").textContent = movie.titleEn + ", " + movie.info.release.substr(0, 4);
document.getElementById("title").textContent = movie.title;
document.getElementById("synopsis").textContent = movie.synopsis;

const metaEl = document.getElementById("meta");

function escapeHTML(s) {
    return String(s ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function isEmpty(v) {
    if (v === null || v === undefined) return true;
    if (Array.isArray(v)) return v.length === 0;
    return String(v).trim() === "";
}

function addRow(label, valueHTML) {
    if (!valueHTML || String(valueHTML).trim() === "") return;

    const li = document.createElement("li");

    const key = document.createElement("span");
    key.className = "meta-key";
    key.textContent = label;

    const val = document.createElement("div");
    val.className = "meta-val";
    val.innerHTML = valueHTML;

    li.appendChild(key);
    li.appendChild(val);
    metaEl.appendChild(li);
}

function renderMeta(movie) {
    if (!metaEl) return;
    metaEl.innerHTML = "";

    // 감독
    if (!isEmpty(movie.director)) {
        addRow("감독", escapeHTML(movie.director));
    }

    // 출연
    const actors = Array.isArray(movie.actor)
        ? movie.actor.filter(a => String(a || "").trim() !== "")
        : (String(movie.actor || "").trim() ? [String(movie.actor).trim()] : []);

    if (actors.length) {
        addRow("출연", escapeHTML(actors.join(", ")));
    }

    // 정보(있는 것만 조합 + rating 아이콘은 movies.js의 것 사용)
    const rating = String(movie?.info?.rating || "").trim();
    const runningTime = String(movie?.info?.runningTime || "").trim();
    const genre = String(movie?.info?.genre || "").trim();

    const parts = [];

    if (rating) {
        const icon = window.CC_ratingToIcon ? window.CC_ratingToIcon(rating) : "";
        parts.push(
            `${icon ? `<img class="md-rating-icon" src="${icon}" alt="${escapeHTML(rating)}">` : ""}` +
            `<span class="md-rating-text">${escapeHTML(rating)}</span>`
        );
    }
    if (runningTime) parts.push(`<span class="md-running">${escapeHTML(runningTime)}</span>`);
    if (genre) parts.push(`<span class="md-genre">${escapeHTML(genre)}</span>`);

    if (parts.length) {
        addRow("정보", parts.join(`<span class="md-meta-sep"> | </span>`));
    }

    // 개봉
    const release = String(movie?.info?.release || "").trim();
    if (release) {
        addRow("개봉", escapeHTML(release));
    }
}

renderMeta(movie);

const clips = document.getElementById("clipsList");

// 유튜브 URL/ID를 embed src로 변환
function toYouTubeEmbedSrc(input) {
    const s = String(input || "").trim();

    // ID만 들어온 경우(11자리)
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) {
        return `https://www.youtube-nocookie.com/embed/${s}?rel=0&modestbranding=1`;
    }

    // URL에서 ID 추출 (youtu.be, watch?v=, shorts, embed 등)
    const m =
        s.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
        s.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
        s.match(/\/shorts\/([a-zA-Z0-9_-]{11})/) ||
        s.match(/\/embed\/([a-zA-Z0-9_-]{11})/);

    if (!m) return null;

    const id = m[1];
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

function renderClipItem(original) {
    const embed = toYouTubeEmbedSrc(original);

    // 유튜브가 아니거나 파싱 실패면 링크로만 제공
    if (!embed) {
        return `
      <div class="clip-fallback">
        <a href="${original}" target="_blank" rel="noopener">유튜브에서 보기</a>
      </div>
    `;
    }

    // embed가 되더라도 "삽입 차단"된 영상이면 유튜브 플레이어가 에러 화면을 보여줌
    return `
    <div class="clip-item">
      <iframe
        src="${embed}"
        title="movie clip"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>
    </div>
  `;
}

clips.innerHTML = "";

(movie.movieClips || []).forEach((u) => {
    clips.innerHTML += renderClipItem(u);
});


const stills = document.getElementById("stills-list");
movie.stillCuts.forEach(src => {
    stills.innerHTML += `<img src="${src}">`;
});

/* =========================
   timetable render (card grid)
   - new: timetable = { sun:[], mon:[], ... }
   - legacy: timetable = [ {date,time,hall}, ... ]
   ========================= */

const timetableGridEl = document.getElementById("timetableGrid");
const timetableCountEl = document.getElementById("timetableCount");

function nowKSTDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const y = Number(parts.find(p => p.type === "year").value);
    const m = Number(parts.find(p => p.type === "month").value);
    const d = Number(parts.find(p => p.type === "day").value);

    return new Date(y, m - 1, d);
}

function addDays(date, n) {
    const t = new Date(date);
    t.setDate(t.getDate() + n);
    return t;
}

function pad2(n) {
    return String(n).padStart(2, "0");
}

const KOR_DOW = ["일", "월", "화", "수", "목", "금", "토"];
const ENG3 = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function toISO(dt) {
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function labelFull(dt) {
    const y = dt.getFullYear();
    const mm = pad2(dt.getMonth() + 1);
    const dd = pad2(dt.getDate());
    const dow = KOR_DOW[dt.getDay()];
    return `${y}.${mm}.${dd}. <span class="md-tt-dow">(${dow})</span>`;
}

function openBookingByParams(paramsObj) {
    const qs = new URLSearchParams();
    Object.entries(paramsObj || {}).forEach(([k, v]) => {
        if (v === undefined || v === null) return;
        const s = String(v).trim();
        if (!s) return;
        qs.set(k, s);
    });

    const url = `booking.html${qs.toString() ? "?" + qs.toString() : ""}`;

    // booking-window.js가 있으면 1400x780 새창 (권장) :contentReference[oaicite:3]{index=3}
    if (window.CC_openBookingWindow) {
        window.CC_openBookingWindow(url);
        return;
    }

    // 예외: 그냥 이동
    window.location.href = url;
}

function normalizeLegacyItem(t) {
    // legacy 예: { date:"2026.01.21.(수)", time:"17:20~19:15", hall:"1관" }
    const rawDate = String(t.date || "").trim();
    const rawTime = String(t.time || "").trim();
    const rawHall = String(t.hall || "").trim();

    let dateISO = "";
    let dateLabel = rawDate;

    const mDate = rawDate.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    if (mDate) {
        const y = Number(mDate[1]);
        const mo = Number(mDate[2]);
        const da = Number(mDate[3]);
        const dt = new Date(y, mo - 1, da);
        dateISO = toISO(dt);
        dateLabel = labelFull(dt);
    }

    let start = "";
    let end = "";
    const mTime = rawTime.match(/(\d{2}:\d{2})\s*[~\-–]\s*(\d{2}:\d{2})/);
    if (mTime) {
        start = mTime[1];
        end = mTime[2];
    }

    return {
        dateISO,
        dateLabel,
        start,
        end,
        room: rawHall
    };
}

function renderTimetable(movie) {
    if (!timetableGridEl) return;

    timetableGridEl.innerHTML = "";

    const tt = movie.timetable;
    const shows = [];

    // legacy array
    if (Array.isArray(tt)) {
        tt.forEach((t) => {
            const n = normalizeLegacyItem(t);
            // legacy가 파싱이 안돼도 일단 표시
            shows.push({
                dateISO: n.dateISO || "",
                dateLabel: n.dateLabel || String(t.date || ""),
                start: n.start || "",
                end: n.end || "",
                room: n.room || ""
            });
        });
    }
    // new object: { sun:[{start,end,room},...], mon:... }
    else if (tt && typeof tt === "object") {
        const base = nowKSTDate();
        const days = Array.from({ length: 7 }, (_, i) => addDays(base, i));

        days.forEach((dt) => {
            const dowKey = ENG3[dt.getDay()];
            const list = Array.isArray(tt[dowKey]) ? tt[dowKey] : [];
            if (!list.length) return;

            const dateISO = toISO(dt);
            const dateLabel = labelFull(dt);

            list.forEach((it) => {
                shows.push({
                    dateISO,
                    dateLabel,
                    start: it.start,
                    end: it.end,
                    room: it.room
                });
            });
        });
    }

    if (timetableCountEl) timetableCountEl.textContent = String(shows.length);

    if (!shows.length) {
        timetableGridEl.innerHTML = `<div class="md-tt-empty">상영시간표가 없습니다.</div>`;
        return;
    }

    const frag = document.createDocumentFragment();

    shows.forEach((s) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "md-tt-card";

        // 클릭 시 예매페이지에서 자동 선택되도록 데이터 보관
        btn.dataset.date = s.dateISO || "";
        btn.dataset.start = s.start || "";
        btn.dataset.end = s.end || "";
        btn.dataset.room = s.room || "";

        btn.innerHTML = `
      <div class="md-tt-date">${s.dateLabel}</div>
      <div class="md-tt-row">
        <span class="md-tt-start">${s.start || ""}</span>
        <span class="md-tt-dash">-</span>
        <span class="md-tt-end">${s.end || ""}</span>
        <span class="md-tt-room">${s.room || ""}</span>
      </div>
    `;

        frag.appendChild(btn);
    });

    timetableGridEl.appendChild(frag);
}

// 카드 클릭 -> 해당 회차 예매페이지
if (timetableGridEl) {
    timetableGridEl.addEventListener("click", (e) => {
        const card = e.target.closest(".md-tt-card");
        if (!card) return;

        openBookingByParams({
            movieTitle: movie.title,
            title: movie.title, // 다른 코드 호환용
            date: card.dataset.date,
            start: card.dataset.start,
            end: card.dataset.end,
            room: card.dataset.room
        });
    });
}

renderTimetable(movie);

const nav = document.querySelector(".detail-nav");

function scrollToSectionTop(sectionEl) {
    if (!sectionEl) return;

    // sticky로 붙을 때의 top 값(예: 86px)을 CSS에서 가져옴
    const navTop = nav ? parseFloat(getComputedStyle(nav).top) || 0 : 0;
    const navH = nav ? nav.offsetHeight : 0;

    // nav가 덮는 영역(위에서부터 nav 끝까지) + 약간의 여백
    const offset = navTop + navH + 8;

    const y = window.pageYOffset + sectionEl.getBoundingClientRect().top - offset;
    window.scrollTo({ top: y, behavior: "smooth" });
}

nav.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    nav.querySelectorAll("button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    const target = document.getElementById(btn.dataset.target);
    scrollToSectionTop(target);
});


function openBookingWindow(params) {
    const url = new URL("booking.html", window.location.href);
    Object.entries(params || {}).forEach(([k, v]) => {
        if (v === undefined || v === null || v === "") return;
        url.searchParams.set(k, String(v));
    });

    const w = 1260;
    const h = 760;
    const left = Math.max(0, Math.floor((window.screenX || 0) + (window.outerWidth - w) / 2));
    const top = Math.max(0, Math.floor((window.screenY || 0) + (window.outerHeight - h) / 2));
    const features = `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;

    const win = window.open(url.toString(), "cinecubeBooking", features);
    if (win) {
        win.focus();
        return;
    }

    window.location.href = url.toString();
}

const reserveBtn = document.querySelector(".actions .reserve");
if (reserveBtn && movie?.title) {
    reserveBtn.addEventListener("click", () => {
        const url = `booking.html?movieTitle=${encodeURIComponent(movie.title)}`;

        if (window.CC_openBookingWindow) {
            window.CC_openBookingWindow(url);
        } else {
            location.href = url;
        }
    });
}
