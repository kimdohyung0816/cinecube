(function ensureFavicon() {
  const existing = document.querySelector('link[rel="icon"], link[rel="shortcut icon"]');
  if (existing) return;


  const inHtmlFolder = location.pathname.includes("/html/");
  const prefix = inHtmlFolder ? "../" : "";

  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = `${prefix}imgs/icon/logo.png`;
  document.head.appendChild(link);
})();



document.addEventListener("DOMContentLoaded", function () {
  const HEADER_HTML = `
  <header class="site-header" id="top">
    <div class="header-row">
      <a class="brand" href="index.html" aria-label="씨네큐브 홈">
        <span class="brand-text"><img src="imgs/icon/main.png" style="width: 106.13px; height: 17.69px;"></span>
      </a>

      <nav class="main-nav" aria-label="주 메뉴">
        <ul class="main-menu">
          <li class="m-item" data-nav="movies"><a class="m-link" href="movies.html">영화</a></li>
          <li class="m-item" data-nav="timetable"><a class="m-link" href="timetable-by-movie.html">시간표</a></li>
          <li class="m-item" data-nav="booking"><a class="m-link" href="booking.html">예매</a></li>
          <li class="m-item" data-nav="events"><a class="m-link" href="index.html">이벤트</a></li>
          <li class="m-item" data-nav="about"><a class="m-link" href="index.html">씨네큐브</a></li>
          <li class="m-item" data-nav="notice"><a class="m-link" href="index.html">공지·문의</a></li>
        </ul>
      </nav>

      <div class="header-right">
        <a class="pill" href="mypage.html" id="btnMypage">마이페이지</a>
        <a class="pill" href="login.html" id="btnLogin">로그인</a>

        <div class="search-wrap" id="searchWrap">
          <input type="text" class="search-input" id="searchInput" placeholder="영화검색" autocomplete="off">
          <button type="button" class="search-btn" id="searchBtn" aria-label="검색">
            <span class="search-icon"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="mega">
      <div class="mega-inner">
        <div class="mega-content">
          <div class="mega-cols">
            <div class="col">
              <a class="col-link" href="movies.html#now">현재 상영작</a>
              <a class="col-link" href="movies.html#soon">상영 예정작</a>
            </div>

            <div class="col">
              <a class="col-link" href="timetable-by-movie.html">영화별 시간표</a>
              <a class="col-link" href="timetable.html#byDate">날짜별 시간표</a>
            </div>

            <div class="col">
              <a class="col-link" href="booking.html">예매하기</a>
              <a class="col-link" href="booking.html#guest">비회원 예매/취소</a>
            </div>

            <div class="col">
              <a class="col-link" href="index.html#onsite">현장 이벤트</a>
              <a class="col-link" href="index.html#talk">씨네토크</a>
              <a class="col-link" href="index.html#preview">시사회</a>
              <a class="col-link" href="index.html#etc">기타 이벤트</a>
              <a class="col-link" href="index.html#past">지난 이벤트</a>
            </div>

            <div class="col">
              <a class="col-link" href="index.html#intro">씨네큐브 소개</a>
              <a class="col-link" href="index.html#etiquette">에티켓</a>
              <a class="col-link" href="index.html#vip">멤버십/VIP</a>
              <a class="col-link" href="index.html#building">흥국생명빌딩</a>
              <a class="col-link" href="index.html#guide">관람안내</a>
              <a class="col-link" href="index.html#location">오시는길</a>
              <a class="col-link" href="index.html#parking">주차안내</a>
              <a class="col-link" href="index.html#ticketcard">관람권/카드</a>
            </div>

            <div class="col">
              <a class="col-link" href="index.html">공지사항</a>
              <a class="col-link" href="index.html">1:1문의</a>
              <a class="col-link" href="index.html">FAQ</a>
            </div>
          </div>

          <div class="mega-right">
            <a class="quick-book" href="booking.html">빠른예매</a>

            <div class="mega-sns">
              <a href="https://www.instagram.com/cinecube_kr" target="_blank" aria-label="instagram">
                <div class="sns-circle">
                  <img class="sns-circle-img" src="imgs/icon/07071008_1.png" alt="씨네큐브 인스타그램" />
                </div>
              </a>
              <a href="https://www.instagram.com/tcast_movie" target="_blank" aria-label="instagram">
                <div class="sns-circle">
                  <img class="sns-circle-img" src="imgs/icon/07071008_2.png" alt="티캐스트 인스타그램" />
                </div>
              </a>
              <a href="https://www.facebook.com/cinecube" target="_blank" aria-label="instagram">
                <div class="sns-circle">
                  <img class="sns-circle-img" src="imgs/icon/07071008_3.png" alt="씨네큐브 페이스북" />
                </div>
              </a>
              <a href="https://x.com/icinecube" target="_blank" aria-label="instagram">
                <div class="sns-circle">
                  <img class="sns-circle-img" src="imgs/icon/07071008_4.png" alt="씨네큐브 x" />
                </div>
              </a>
            </div>
          </div>

        </div>
      </div>
    </div>
  </header>
  `;

  const FOOTER_HTML = `
  <footer>
    <div class="footer-inner">
      <div class="footer-left">
        <div class="footer-logo-box">
          <img src="imgs/banner/07070930.png" alt="Cinecube Banner Info">
        </div>

        <div class="footer-links">
          <a href="#">개인정보처리방침</a>
          <a href="#">이용약관</a>
        </div>

        <div class="footer-info">
          <p><strong>씨네큐브</strong></p>
          <p>주소 서울특별시 종로구 새문안로 68(신문로 1가, 흥국생명빌딩) 9층</p>
          <p>영화관 씨네큐브광화문(101-85-30008) &nbsp; | &nbsp; 사업자 (주)티캐스트(220-87-71134)</p>
          <p>대표이사 엄재용 &nbsp; | &nbsp; 문의전화 02)2002-7776</p>
          <div class="copyright">COPYRIGHT© T.CAST ALL RIGHTS RESERVED</div>
        </div>
      </div>

      <div class="footer-right">
        <div class="family-sites">
          <select><option>FAMILY SITE</option></select>
          <select><option>태광그룹</option></select>
        </div>
        <div class="footer-sns">
          <img src="imgs/icon/07071008_1.png" alt="Instagram">
          <img src="imgs/icon/07071008_2.png" alt="Tcast">
          <img src="imgs/icon/07071008_3.png" alt="Facebook">
          <img src="imgs/icon/07071008_4.png" alt="X">
        </div>
      </div>
    </div>
  </footer>

  <div class="fixed-btn-wrap">
    <div class="f-icon bg-white" onclick="handleScrollToTop()">
      <img src="imgs/checkBox/07071031.png" alt="TOP">
    </div>
  </div>
  `;

  const headerMount = document.getElementById("layout-header");
  const footerMount = document.getElementById("layout-footer");

  if (headerMount) headerMount.innerHTML = HEADER_HTML;
  if (footerMount) footerMount.innerHTML = FOOTER_HTML;

  initNavActive();
  initAuthButton();
  initHeaderReveal();
});

function handleScrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initNavActive() {
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const map = {
    "movies.html": "movies",
    "movie-detail.html": "movies",
    "timetable.html": "timetable",
    "timetable-by-movie.html": "timetable",
    "booking.html": "booking",
    "events.html": "events",
    "about.html": "about",
    "notice.html": "notice",
    "search.html": "movies",
    "login.html": null,
    "mypage.html": null,
    "index.html": null
  };

  const key = map[file] ?? null;
  const items = document.querySelectorAll(".main-menu .m-item");
  items.forEach(li => li.classList.remove("active"));

  if (!key) return;

  const target = document.querySelector(`.main-menu .m-item[data-nav="${key}"]`);
  if (target) target.classList.add("active");
}

function initAuthButton() {
  const btnLogin = document.getElementById("btnLogin");
  if (!btnLogin) return;

  const currentUser = sessionStorage.getItem("currentUser");

  btnLogin.replaceWith(btnLogin.cloneNode(true));
  const freshBtn = document.getElementById("btnLogin");

  if (currentUser) {
    freshBtn.textContent = "로그아웃";
    freshBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (confirm("로그아웃 하시겠습니까?")) {
        sessionStorage.removeItem("currentUser");
        alert("로그아웃 되었습니다.");
        location.reload();
      }
    });
  } else {
    freshBtn.textContent = "로그인";
    freshBtn.addEventListener("click", function (e) {
      e.preventDefault();
      window.location.href = "login.html";
    });
  }
}
function initHeaderReveal() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let lastY = window.scrollY;
  let hidden = false;

  const SHOW_AT_TOP = 10;      // 맨 위 근처에서는 항상 보이게
  const HIDE_THRESHOLD = 20;   // 조금은 움직여야 숨김/표시 전환

  window.addEventListener("scroll", () => {
    const y = window.scrollY;

    if (y <= SHOW_AT_TOP) {
      if (hidden) {
        header.classList.remove("is-hidden");
        hidden = false;
      }
      lastY = y;
      return;
    }

    const delta = y - lastY;

    // 아래로 스크롤(양수)하면 숨김
    if (delta > HIDE_THRESHOLD && !hidden) {
      header.classList.add("is-hidden");
      hidden = true;
    }

    // 위로 스크롤(음수)하면 표시
    if (delta < -HIDE_THRESHOLD && hidden) {
      header.classList.remove("is-hidden");
      hidden = false;
    }

    lastY = y;
  }, { passive: true });
}

