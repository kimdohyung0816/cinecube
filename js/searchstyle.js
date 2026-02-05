document.addEventListener('DOMContentLoaded', function () {
  /* =========================
     1) 헤더 검색(모든 페이지 공용)
     ========================= */
  const searchWrap = document.getElementById('searchWrap');
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');

  if (searchWrap && searchInput && searchBtn) {
    function attemptSearch() {
      const keyword = searchInput.value.trim();
      if (keyword.length < 1) {
        alert("검색어를 입력해주세요.");
        searchInput.focus();
        return;
      }
      window.location.href = `search.html?q=${encodeURIComponent(keyword)}`;
    }

    searchBtn.addEventListener('click', function (e) {
      e.preventDefault();

      if (!searchWrap.classList.contains('active')) {
        searchWrap.classList.add('active');
        setTimeout(() => searchInput.focus(), 100);
      } else {
        attemptSearch();
      }
    });

    searchInput.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') attemptSearch();
    });

    searchWrap.addEventListener('mouseleave', function () {
      if (searchInput.value === "") searchWrap.classList.remove('active');
    });
  }

  /* =========================
     2) 검색 페이지 전용 로직(search.html)
     - 아래 요소가 없으면 즉시 종료(메인/index에서 에러 방지)
     ========================= */
  const pageSearchInput = document.getElementById('pageSearchInput');
  const pageSearchBtn = document.getElementById('pageSearchBtn');
  const resultGrid = document.getElementById('resultGrid');
  const noResult = document.getElementById('noResult');
  const countSpan = document.getElementById('count');
  const suggestionsBox = document.getElementById('searchSuggestions');

  const isSearchPage =
    pageSearchInput && pageSearchBtn && resultGrid && noResult && countSpan;

  if (!isSearchPage) return;

  /* MOVIES 로드 확인 */
  const moviesObj = window.MOVIES;
  const allMovies = moviesObj ? Object.values(moviesObj) : [];

  function showNoResult(text) {
    resultGrid.innerHTML = "";
    countSpan.innerText = "0";
    noResult.style.display = 'flex';

    const noText = noResult.querySelector('.no-text');
    if (noText) noText.innerText = text;
  }

  function performSearch(keyword) {
    const k = String(keyword || "").trim();
    if (k.length < 1) {
      showNoResult("검색어를 입력해 주세요.");
      return;
    }

    if (!moviesObj) {
      showNoResult("영화 데이터가 없습니다. (movies-data.js 로드 확인)");
      return;
    }

    const cleanQuery = k.replace(/\s/g, '').toLowerCase();
    resultGrid.innerHTML = "";

    const searchResults = allMovies.filter(movie => {
      const cleanTitle = String(movie.title || "").replace(/\s/g, '').toLowerCase();
      return cleanTitle.includes(cleanQuery);
    });

    countSpan.innerText = String(searchResults.length);

    if (searchResults.length === 0) {
      showNoResult("검색 조건에 맞는 영화가 없습니다.");
      return;
    }

    noResult.style.display = 'none';

    searchResults.forEach(movie => {
      const item = document.createElement('a');
      item.className = 'movie-item';
      item.href = `movie-detail.html?id=${encodeURIComponent(movie.id)}`;

      let ageClass = 'age-all';
      const rating = String(movie.info && movie.info.rating ? movie.info.rating : "");
      if (rating.includes('12')) ageClass = 'age-12';
      else if (rating.includes('15')) ageClass = 'age-15';
      else if (rating.includes('19') || rating.includes('18')) ageClass = 'age-19';

      const ageText = rating.includes("전체") ? "ALL" : (rating.match(/\d+/) ? rating.match(/\d+/)[0] : "");

      const stringHash = String(movie.title || "").split("").reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0);
        return a & a;
      }, 0);

      const pastelColors = ["#ffebee", "#e3f2fd", "#f3e5f5", "#e8f5e9", "#fff8e1", "#fbe9e7"];
      const bg = pastelColors[Math.abs(stringHash) % pastelColors.length];

      const poster = (movie.poster && movie.poster[0]) ? movie.poster[0].replace('../', '') : "";

      item.innerHTML = `
        <div class="poster-wrap" style="background:${bg}">
          <img src="${poster}" alt="${movie.title || ''}"
            style="width:100%; height:100%; object-fit:cover; display:block;"
            onload="this.nextElementSibling.style.display='none'"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
          <div class="poster-placeholder-text" style="display:none;">${movie.title || ""}</div>
          <div class="age-badge ${ageClass}">${ageText}</div>
        </div>

        <div class="movie-info">
          <div class="m-title">${movie.title || ""}</div>
          <div class="m-badge-text">${String(movie.info && movie.info.genre ? movie.info.genre : "").split(',')[0]}</div>
          <button class="btn-book" type="button">예매하기</button>
        </div>
      `;

      resultGrid.appendChild(item);
    });
  }

  /* 초기 실행: URL의 ?q=로 검색 */
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q');
  if (query) {
    pageSearchInput.value = query;
    performSearch(query);
  } else {
    showNoResult("검색어를 입력해 주세요.");
  }

  /* 검색 버튼/엔터 */
  pageSearchBtn.addEventListener('click', () => performSearch(pageSearchInput.value));
  pageSearchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch(pageSearchInput.value);
  });

  /* 연관검색어(검색페이지에 요소가 있을 때만) */
  if (suggestionsBox && moviesObj) {
    pageSearchInput.addEventListener('input', function () {
      const keyword = this.value.trim().toLowerCase();

      if (!keyword) {
        suggestionsBox.style.display = 'none';
        return;
      }

      const matches = allMovies.filter(m =>
        String(m.title || "").toLowerCase().includes(keyword)
      );

      if (matches.length === 0) {
        suggestionsBox.style.display = 'none';
        return;
      }

      suggestionsBox.innerHTML = '';
      suggestionsBox.style.display = 'block';

      matches.forEach(movie => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';

        const regex = new RegExp(`(${keyword})`, 'gi');
        const highlightedTitle = String(movie.title || "").replace(regex, '<b>$1</b>');
        div.innerHTML = highlightedTitle;

        div.addEventListener('click', () => {
          pageSearchInput.value = movie.title;
          suggestionsBox.style.display = 'none';
          performSearch(movie.title);
        });

        suggestionsBox.appendChild(div);
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.page-search-area')) {
        suggestionsBox.style.display = 'none';
      }
    });
  }
});
