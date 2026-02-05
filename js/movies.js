const PAGE = {
    tab: "now",      // now | soon
    sort: "release", // release | title
    page: 1
};

const PER_PAGE = 8;

document.addEventListener("DOMContentLoaded", () => {
    bindSortButtons();
    bindPagination();
    syncFromLocation(true);

    window.addEventListener("hashchange", () => {
        syncFromLocation(true);
    });

    window.addEventListener("popstate", () => {
        syncFromLocation(false);
    });
});

function bindSortButtons() {
    document.querySelectorAll(".sort-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            PAGE.sort = btn.dataset.sort;
            PAGE.page = 1;

            document.querySelectorAll(".sort-btn").forEach(b =>
                b.classList.toggle("is-active", b === btn)
            );

            setUrlState({ page: 1 }, true);
            render();
        });
    });
}

function bindPagination() {
    const wrap = document.getElementById("moviePagination");
    if (!wrap) return;

    wrap.addEventListener("click", (e) => {
        const a = e.target.closest("a[data-page]");
        if (!a) return;

        e.preventDefault();

        const nextPage = parseInt(a.dataset.page, 10);
        if (!Number.isFinite(nextPage) || nextPage < 1) return;

        PAGE.page = nextPage;
        setUrlState({ page: PAGE.page }, false);
        render();
    });
}

function syncFromLocation(replaceUrlIfMissing) {
    const hashTab = (location.hash || "#now").replace("#", "");
    PAGE.tab = (hashTab === "soon") ? "soon" : "now";

    const pageFromUrl = getPageFromUrl();
    PAGE.page = pageFromUrl;

    document.querySelectorAll(".movie-tab").forEach(a => {
        a.classList.toggle("is-active", a.dataset.tab === PAGE.tab);
    });

    const crumbTitle = document.getElementById("crumbTitle");
    const titleText = (PAGE.tab === "soon") ? "상영 예정작 - 씨네무비" : "현재 상영작 - 씨네무비";
    if (crumbTitle) crumbTitle.textContent = titleText;

    document.title = titleText;

    if (replaceUrlIfMissing) {
        const sp = new URLSearchParams(location.search);
        if (!sp.get("page")) {
            setUrlState({ page: PAGE.page }, true);
        }
    }

    render();
}

function render() {
  const grid = document.getElementById("movieGrid");
  const empty = document.getElementById("movieEmpty");
  const emptyText = document.getElementById("emptyText");
  const pager = document.getElementById("moviePagination");
  const countEl = document.getElementById("movieCount");

  if (!grid || !empty || !emptyText) {
    return;
  }

  const list = getCurrentList();
  const sorted = sortMovies(list, PAGE.sort);

  const totalCount = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));

  if (PAGE.page > totalPages) PAGE.page = totalPages;
  if (PAGE.page < 1) PAGE.page = 1;

  if (countEl) countEl.textContent = String(totalCount);

  if (totalCount === 0) {
    grid.innerHTML = "";
    if (pager) pager.innerHTML = "";

    empty.hidden = false;
    emptyText.textContent = (PAGE.tab === "soon")
      ? "현재 상영 예정작이 없습니다."
      : "현재 상영작이 없습니다.";
    return;
  }

  empty.hidden = true;

  const start = (PAGE.page - 1) * PER_PAGE;
  const end = start + PER_PAGE;
  const pageItems = sorted.slice(start, end);

  grid.innerHTML = pageItems.map(m => cardHTML(m)).join("");

  renderPagination(totalPages, PAGE.page);
  setUrlState({ page: PAGE.page }, true);
}

function renderPagination(totalPages, currentPage) {
    const pager = document.getElementById("moviePagination");
    if (!pager) return;

    if (totalPages <= 1) {
        pager.innerHTML = "";
        return;
    }

    const windowSize = 5;
    let start = Math.max(1, currentPage - Math.floor(windowSize / 2));
    let end = start + windowSize - 1;
    if (end > totalPages) {
        end = totalPages;
        start = Math.max(1, end - windowSize + 1);
    }

    const prevPage = Math.max(1, currentPage - 1);
    const nextPage = Math.min(totalPages, currentPage + 1);

    const isFirst = (currentPage === 1);
    const isLast = (currentPage === totalPages);

    const firstDisabled = isFirst ? "is-disabled" : "";
    const prevDisabled = isFirst ? "is-disabled" : "";
    const nextDisabled = isLast ? "is-disabled" : "";
    const lastDisabled = isLast ? "is-disabled" : "";

    let html = "";

    html += `<a class="pg-btn ${firstDisabled}" href="${buildHref(1)}" data-page="1">맨 앞으로</a>`;
    html += `<a class="pg-btn ${prevDisabled}" href="${buildHref(prevPage)}" data-page="${prevPage}">이전</a>`;

    for (let p = start; p <= end; p++) {
        const active = (p === currentPage) ? "is-active" : "";
        html += `<a class="pg-num ${active}" href="${buildHref(p)}" data-page="${p}">${p}</a>`;
    }

    html += `<a class="pg-btn ${nextDisabled}" href="${buildHref(nextPage)}" data-page="${nextPage}">다음</a>`;
    html += `<a class="pg-btn ${lastDisabled}" href="${buildHref(totalPages)}" data-page="${totalPages}">맨 뒤로</a>`;

    pager.innerHTML = html;
}

function buildHref(page) {
    const sp = new URLSearchParams(location.search);
    sp.set("page", String(page));
    return `?${sp.toString()}#${PAGE.tab}`;
}

function getPageFromUrl() {
    const sp = new URLSearchParams(location.search);
    const raw = sp.get("page") || "1";
    const n = parseInt(raw, 10);
    return (Number.isFinite(n) && n > 0) ? n : 1;
}

function setUrlState({ page }, replace) {
    const url = new URL(location.href);
    url.searchParams.set("page", String(page));
    url.hash = `#${PAGE.tab}`;

    if (replace) history.replaceState(null, "", url.toString());
    else history.pushState(null, "", url.toString());
}

function getCurrentList() {
    const tab = PAGE.tab;

    // 상영 예정작도 MOVIES 안에서 함께 관리한다.
    // - 각 영화는 status: "now" | "soon" (없으면 now로 간주)
    // - soon은 timetable을 비워두면 목록에서 자동으로 "예매예정"으로 보인다.
    return Object.values(MOVIES)
        .filter(m => ((m?.status || "now") === tab))
        .map(normalizeFromMOVIES);
}

function normalizeFromMOVIES(m) {
    const release = normalizeDate(m?.info?.release || "");
    const rating = m?.info?.rating || "";
    const runningTime = m?.info?.runningTime || "";
    const director = Array.isArray(m?.director) ? m.director.join(", ") : (m?.director || "");
    const actor = Array.isArray(m?.actor) ? m.actor : [];
    const poster = Array.isArray(m?.poster) ? (m.poster[0] || "") : (m?.poster || "");

    return {
        id: m.id,
        title: m.title,
        poster: String(poster),
        rating,
        runningTime,
        releaseKey: release.key,
        releaseText: release.text,
        director,
        actor,
        bookable: !!(m.timetable && m.timetable.length),
    };
}

function sortMovies(arr, sort) {
    const copy = [...arr];

    if (sort === "title") {
        copy.sort((a, b) => (a.title || "").localeCompare(b.title || "", "ko"));
        return copy;
    }

    copy.sort((a, b) => (b.releaseKey || 0) - (a.releaseKey || 0));
    return copy;
}

function normalizeDate(s) {
    const m = String(s).trim().match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    if (!m) return { key: 0, text: String(s) };
    const y = Number(m[1]);
    const mo = String(Number(m[2])).padStart(2, "0");
    const d = String(Number(m[3])).padStart(2, "0");
    const text = `${y}.${mo}.${d}`;
    const key = Number(`${y}${mo}${d}`);
    return { key, text };
}

function cardHTML(m) {
    const ratingIcon = ratingToIcon(m.rating);

    return `
  <article class="movie-card">
    <div class="movie-poster">
      <img src="${escapeAttr(m.poster)}" alt="${escapeAttr(m.title)}">

      <div class="movie-actions">
        <a class="m-btn" href="movie-detail.html?id=${encodeURIComponent(m.id)}">영화정보</a>
        ${m.bookable
            ? `<a class="m-btn primary" href="booking.html?movieTitle=${encodeURIComponent(m.title)}">예매하기</a>`
            : `<span class="m-btn primary disabled">예매예정</span>`
        }
      </div>
    </div>

    <div class="movie-body">
      <h3 class="movie-title">${escapeHTML(m.title)}</h3>

      <div class="movie-meta">
        ${ratingIcon ? `<img class="movie-rating" src="${ratingIcon}" alt="${escapeAttr(m.rating)}">` : ""}
        <span class="meta-runningTime">${escapeHTML(m.runningTime || "")}</span>
        <span class="meta-releaseText">${escapeHTML(m.releaseText ? `${m.releaseText} 개봉` : "")}</span>
      </div>

      <div class="movie-info">
        ${m.director ? `<div class="movie-line"><b>감독</b><span class="movie-line-text">${escapeHTML(m.director)}</span></div>` : ""}
        ${m.actor?.length ? `<div class="movie-line"><b>출연</b><span class="movie-line-text">${escapeHTML(m.actor.join(", "))}</span></div>` : ""}
      </div>
    </div>
  </article>`;
}

function ratingToIcon(r) {
    const map = {
        "전체관람가": "imgs/icon/rating_all.png",
        "12세이상 관람가": "imgs/icon/rating_12.png",
        "15세이상 관람가": "imgs/icon/rating_15.png"
    };
    return map[String(r).trim()] || "";
}

function escapeHTML(s) {
    return String(s ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
function escapeAttr(s) { return escapeHTML(s); }
