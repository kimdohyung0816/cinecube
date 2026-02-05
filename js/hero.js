document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector("#ccHeroDock");

  const track = root.querySelector("#ccHeroDockTrack");
  const prev = root.querySelector(".ccHeroDock__arrow--left");
  const next = root.querySelector(".ccHeroDock__arrow--right");
  const pauseBtn = root.querySelector(".ccHeroDock__pause");
  const gaugeFill = root.querySelector("#ccHeroDockGaugeFill");
  const tabs = root.querySelectorAll(".ccHeroDock__tab");
  const viewport = root.querySelector("#ccHeroDockViewport");

  let CARD_WIDTH = 360;
  let GAP = 24;
  let STEP = CARD_WIDTH + GAP;

  const VISIBLE = 4;     // 이제 기준은 4(양쪽 반개 포함)
  const PEEK = 7; // 한 방향으로 최소 몇 장까지 "미리" 보이게 할지
  let BUFFER = PEEK; // BUFFER는 무조건 PEEK 이상(그리고 VISIBLE 이상)

  let OFFSET = (CARD_WIDTH / 2) + GAP;

  function computeMetrics() {
    const firstCard = track.querySelector(".ccHeroCard");
    if (firstCard) CARD_WIDTH = firstCard.getBoundingClientRect().width;

    const gapStr = getComputedStyle(track).gap;
    const gapNum = parseFloat(gapStr);
    if (!Number.isNaN(gapNum)) GAP = gapNum;

    STEP = CARD_WIDTH + GAP;

    // “양쪽 반개를 딱 끝에 붙이기” 보정값
    OFFSET = (CARD_WIDTH / 2) + GAP;
  }
  const DURATION = 600;

  let autoTimer = null;
  let isPaused = false;
  let isMoving = false;
  let isDragging = false;

  let index = 0;
  let TOTAL = 0;
  let cardsData = [];
  let isUpcomingMode = false;
  let currentBadgeText = "상영중";

  const imgPath = "imgs/now/";
  const imgUPPath = "imgs/upcoming/"

  function openBookingWindow(params) {
    const url = new URL('booking.html', window.location.href);
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      url.searchParams.set(k, String(v));
    });

    const w = 1260;
    const h = 760;
    const left = Math.max(0, Math.floor((window.screenX || 0) + (window.outerWidth - w) / 2));
    const top = Math.max(0, Math.floor((window.screenY || 0) + (window.outerHeight - h) / 2));
    const features = `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;

    const win = window.open(url.toString(), 'cinecubeBooking', features);
    if (win) {
      win.focus();
      return;
    }

    window.location.href = url.toString();
  }

  /* 카드 데이터 */
  const nowPlayingCards = [
    { id: "nv", title: "누벨바그", image: `${imgPath}누벨바그.png` },
    { id: "la", title: "리틀 아멜리", image: `${imgPath}리틀 아멜리.png` },
    { id: "ms", title: "마이 선샤인", image: `${imgPath}마이 선샤인.png` },
    { id: "ssb", title: "송 썽 블루", image: `${imgPath}송 썽 블루.png` },
    { id: "shf", title: "슈퍼 해피 포에버", image: `${imgPath}슈퍼 해피 포에버.png` },
    { id: "bi", title: "어리석은 자는 누구인가", image: `${imgPath}어리석은 자는 누구인가.png` },
    { id: "fmsb", title: "파더 마더 시스터 브라더", image: `${imgPath}파더 마더 시스터 브라더.png` },
    { id: "aoaat", title: "하나 그리고 둘", image: `${imgPath}하나 그리고 둘.png` },
    { id: "ts", title: "광장", image: `${imgPath}광장.png` },
  ];

  const upcomingCards = [
    { id: "oos", title: "두 번째 계절", image: `${imgUPPath}두 번째 계절.jpg` },
    { id: "p", title: "두 피아노를 위한 콘체르토", image: `${imgUPPath}두 피아노를 위한 콘체르토.jpg` },
    { id: "s", title: "시라트", image: `${imgUPPath}시라트.jpg` },
    { id: "tlotb", title: "퐁네프의 연인들", image: `${imgUPPath}퐁네프의 연인들.png` }
  ];

  function isStaticMode() {
    return TOTAL <= VISIBLE;
  }

  function setStaticMode(on) {
    root.classList.toggle("ccHeroDock--static", on);
  }

  /* 카드 렌더링 */
  function renderCards(data) {
    track.innerHTML = "";

    data.forEach((card) => {
      const el = document.createElement("article");
      el.className = "ccHeroCard";

      const actionBtnHtml = isUpcomingMode
        ? `<button class="ccHeroCard__btn ccHeroCard__btn--lime ccHeroCard__btn--disabled" type="button" disabled>상영 예정</button>`
        : `<button class="ccHeroCard__btn ccHeroCard__btn--lime" type="button">예매하기 <span class="ccHeroCard__arr">›</span></button>`;

      el.innerHTML = `
      <div class="ccHeroCard__posterBox">
        <img src="${card.image}" alt="${card.title}">
        <div class="ccHeroCard__badge">${isUpcomingMode ? "개봉예정" : "상영중"}</div>
      </div>
      <div class="ccHeroCard__actions">
        <button class="ccHeroCard__btn ccHeroCard__btn--ghost" type="button" data-id="${card.id}">영화정보</button>
        ${actionBtnHtml}
      </div>
    `;

      track.appendChild(el);
    });
  }

  /* 캐러셀 초기화 */
  function setupCarousel() {
    const cards = Array.from(track.children);
    TOTAL = cards.length;
    BUFFER = Math.min(BUFFER, TOTAL);

    stopAuto();
    isMoving = false;

    // 카드가 4개 이하라면: 캐러셀/복제/이동 없이 가운데 정렬만
    if (TOTAL <= VISIBLE) {
      setStaticMode(true);
      index = 0;
      track.style.transition = "none";
      track.style.transform = "translateX(0px)";

      // 게이지는 숨겨지지만 안전하게 처리
      if (gaugeFill) gaugeFill.style.width = "100%";
      return;
    }

    // 카드가 5개 이상이면: 기존 캐러셀 동작
    setStaticMode(false);

    const headClones = cards.slice(-BUFFER).map((c) => c.cloneNode(true));
    const tailClones = cards.slice(0, BUFFER).map((c) => c.cloneNode(true));

    // head 클론은 "순서 유지"가 핵심 (기존 insertBefore 반복은 역순이 됨)
    const headFrag = document.createDocumentFragment();
    headClones.forEach((c) => headFrag.appendChild(c));
    track.insertBefore(headFrag, track.firstChild);

    // tail 클론은 뒤에 그대로 추가
    tailClones.forEach((c) => track.appendChild(c));

    index = BUFFER;
    track.style.transition = "none";
    track.style.transform = `translateX(${(-index * STEP) + OFFSET}px)`;

    updateGauge();
  }

  function moveTo(newIndex, animate = true) {
    track.style.transition = animate ? `transform ${DURATION}ms ease` : "none";
    track.style.transform = `translateX(${(-newIndex * STEP) + OFFSET}px)`;
    index = newIndex;
  }

  function nextSlide() {
    if (isStaticMode()) return;
    if (isMoving) return;

    isMoving = true;
    moveTo(index + 1, true);

    clearInterval(autoTimer);
    autoTimer = setInterval(nextSlide, 3500);
  }

  function prevSlide() {
    if (isStaticMode()) return;
    if (isMoving) return;

    isMoving = true;
    moveTo(index - 1, true);

    clearInterval(autoTimer);
    autoTimer = setInterval(nextSlide, 3000);
  }

  track.addEventListener("transitionend", () => {
    if (isDragging) return;

    // 여러 칸 이동해도 항상 정상 구간(BUFFER ~ TOTAL+BUFFER-1)으로 정규화
    const normalized = ((index - BUFFER) % TOTAL + TOTAL) % TOTAL + BUFFER;
    if (normalized !== index) {
      moveTo(normalized, false);
    }

    updateGauge();
    isMoving = false;
  });

  function updateGauge(indexFloat = index) {
    const realFloat = ((indexFloat - BUFFER) % TOTAL + TOTAL) % TOTAL; // 0 ~ TOTAL (fraction)
    const percent = ((realFloat + 1) / TOTAL) * 100;
    gaugeFill.style.width = `${percent}%`;
  }


  /* 자동 슬라이드 */
  function startAuto() {
    if (isStaticMode()) return;
    autoTimer = setInterval(nextSlide, 3000);
  }

  function stopAuto() {
    clearInterval(autoTimer);
    autoTimer = null;
  }

  /* 탭 클릭 */
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("is-active"));
      tab.classList.add("is-active");

      stopAuto();

      isUpcomingMode = (i !== 0);

      currentBadgeText = (i === 0) ? "상영중" : "개봉예정";
      cardsData = i === 0 ? nowPlayingCards : upcomingCards;

      renderCards(cardsData);
      computeMetrics();
      setupCarousel();

      if (!isPaused) startAuto();
    });
  });

  /* 버튼 */
  next.addEventListener("click", nextSlide);
  prev.addEventListener("click", prevSlide);

  pauseBtn.addEventListener("click", () => {
    if (isStaticMode()) return;

    if (isPaused) {
      startAuto();
      pauseBtn.textContent = "II";
    } else {
      stopAuto();
      pauseBtn.textContent = "▶";
    }
    isPaused = !isPaused;
  });

  /* 드래그로 포스터 이동 + 게이지 실시간 반영 + 이동량만큼 넘어가기 (OFFSET 좌표계 반영) */
  function bindDrag() {
    if (!viewport) return;

    const mqMobile = window.matchMedia("(max-width: 980px)");

    let dragging = false;
    let startX = 0;

    // translateX 값(px)
    let startTranslate = 0;
    let lastTranslate = 0;

    let moved = false;
    let wasAuto = false;

    const MOVE_CANCEL = 6; // 이 이상 움직이면 클릭 취소로 간주

    // rAF로 포인터 이벤트를 부드럽게 반영
    let rafId = null;
    let pendingTranslate = null;

    function getTranslateX(el) {
      const tr = getComputedStyle(el).transform;
      if (!tr || tr === "none") return 0;

      const m2 = tr.match(/^matrix\((.+)\)$/);
      if (m2) return parseFloat(m2[1].split(",")[4]);

      const m3 = tr.match(/^matrix3d\((.+)\)$/);
      if (m3) return parseFloat(m3[1].split(",")[12]);

      return 0;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function getTranslateBounds() {
      // setupCarousel 후: 실제 트랙 아이템 수 = TOTAL + 2*BUFFER
      const maxIndex = TOTAL + 2 * BUFFER - 1;
      const minTx = (-maxIndex * STEP) + OFFSET; // 가장 왼쪽 끝
      const maxTx = (0 * STEP) + OFFSET;         // 가장 오른쪽 끝
      return { minTx, maxTx, maxIndex };
    }

    function indexFloatFromTranslate(tx) {
      // tx = (-index * STEP) + OFFSET  =>  index = (OFFSET - tx) / STEP
      return (OFFSET - tx) / STEP;
    }

    function applyTranslate(tx) {
      lastTranslate = tx;
      track.style.transform = `translateX(${tx}px)`;
      updateGauge(indexFloatFromTranslate(tx)); // 드래그 중 연속 게이지
    }

    function requestApply(tx) {
      pendingTranslate = tx;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (pendingTranslate === null) return;
        applyTranslate(pendingTranslate);
        pendingTranslate = null;
      });
    }

    viewport.addEventListener("pointerdown", (e) => {
      if (mqMobile.matches) return;

      // 버튼(영화정보/예매하기) 위에서 누른 건 드래그로 처리하지 않기
      if (e.target.closest(".ccHeroCard__btn")) return;

      isDragging = true;
      dragging = true;
      moved = false;

      // 추가: rAF 잔여 정리
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      pendingTranslate = null;

      root.classList.add("is-dragging");
      startX = e.clientX;

      const currentX = getTranslateX(track);
      track.style.transition = "none";
      track.style.transform = `translateX(${currentX}px)`;

      startTranslate = currentX;
      lastTranslate = currentX;
      isMoving = false;

      wasAuto = !!autoTimer && !isPaused;
      stopAuto();

      viewport.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;

      const dx = e.clientX - startX;
      if (Math.abs(dx) > MOVE_CANCEL) moved = true;

      // 드래그는 startTranslate(OFFSET 포함) 기준으로 자연스럽게 이동
      const { minTx, maxTx } = getTranslateBounds();
      const tx = clamp(startTranslate + dx, minTx, maxTx);
      requestApply(tx);
    });

    function endDrag(e, cancelled = false) {
      if (!dragging) return;

      isDragging = false;
      dragging = false;

      root.classList.remove("is-dragging");

      // pointer capture 해제(이미 해제된 상태여도 에러 안 나게)
      try { viewport.releasePointerCapture?.(e.pointerId); } catch (_) { }

      // rAF 잔여 적용
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (pendingTranslate !== null) {
        applyTranslate(pendingTranslate);
        pendingTranslate = null;
      }

      // 1) 드래그가 너무 멀리 가면(유효 인덱스 밖) release 순간 점프가 생김
      //    => lastTranslate를 트랙 유효 범위로 먼저 클램프
      const maxIndex = TOTAL + 2 * BUFFER - 1;
      const minTx = (-maxIndex * STEP) + OFFSET; // 가장 왼쪽 끝
      const maxTx = OFFSET;                      // 가장 오른쪽 끝(index=0)
      if (lastTranslate < minTx) lastTranslate = minTx;
      if (lastTranslate > maxTx) lastTranslate = maxTx;

      // 클램프가 발생했으면 transform도 그 값으로 맞춰 둠
      track.style.transform = `translateX(${lastTranslate}px)`;

      // 2) 현재 위치를 기준으로 스냅할 목표 인덱스 계산
      const idxFloat = indexFloatFromTranslate(lastTranslate);
      const rounded = Math.round(idxFloat);

      // rounded를 "실제 카드 구간(BUFFER ~ TOTAL+BUFFER-1)"로 랩핑
      const real = ((rounded - BUFFER) % TOTAL + TOTAL) % TOTAL; // 0..TOTAL-1
      const baseTarget = real + BUFFER;

      // 등가 후보 3개(같은 카드를 가리키는 다른 위치들)
      const candidates = [baseTarget, baseTarget + TOTAL, baseTarget - TOTAL];

      // 유효 범위(0..maxIndex) 밖 후보는 버림
      const valid = candidates.filter(v => v >= 0 && v <= maxIndex);

      // 유효 후보 중 idxFloat에 가장 가까운 걸 선택(점프 최소화)
      let target = valid[0];
      let bestDist = Math.abs(valid[0] - idxFloat);
      for (let i = 1; i < valid.length; i++) {
        const d = Math.abs(valid[i] - idxFloat);
        if (d < bestDist) {
          bestDist = d;
          target = valid[i];
        }
      }

      isMoving = true;
      moveTo(target, true);

      if (wasAuto && !isPaused) startAuto();
    }

    window.addEventListener("pointerup", (e) => {
      endDrag(e, false);
    });

    window.addEventListener("pointercancel", (e) => {
      endDrag(e, true);
    });

    // 드래그 후 클릭(영화정보 버튼 등) 오작동 방지
    root.addEventListener(
      "click",
      (ev) => {
        if (!mqMobile.matches && moved) {
          ev.preventDefault();
          ev.stopPropagation();
          moved = false;
        }
      },
      true
    );
  }

  /* 영화정보 클릭 */
  track.addEventListener("click", (e) => {
    // 1) 예매하기 버튼 처리
    const bookBtn = e.target.closest(".ccHeroCard__btn--lime");
    if (bookBtn) {
      const cardEl = bookBtn.closest(".ccHeroCard");
      const title = cardEl?.querySelector("img")?.alt?.trim() || "";

      if (title) {
        openBookingWindow({ movieTitle: title });
      }
      return;
    }

    // 2) 영화정보 버튼 처리(기존 로직)
    const btn = e.target.closest(".ccHeroCard__btn--ghost");
    if (!btn) return;

    const movieId = btn.dataset.id;
    location.href = `movie-detail.html?id=${movieId}`;
  });

  /* 초기 실행 */
  currentBadgeText = "상영중";
  cardsData = nowPlayingCards;
  renderCards(cardsData);
  computeMetrics();
  setupCarousel();
  bindDrag();
  startAuto();
});
