(function () {
    function getMovieInfoFromPage() {
        const title = (document.getElementById("title")?.textContent || "").trim() || "영화";
        const en = (document.getElementById("en-title")?.textContent || "").trim();
        const poster =
            document.querySelector("#posterGallery img")?.getAttribute("src") ||
            document.querySelector(".poster-gallery img")?.getAttribute("src") ||
            "";

        // 서브텍스트는 2번 이미지처럼 영문 타이틀 느낌만(없으면 빈값)
        const subtitle = en || "";

        return { title, subtitle, poster };
    }

    function buildModal() {
        const overlay = document.createElement("div");
        overlay.className = "cc-share-overlay";
        overlay.id = "ccShareOverlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-hidden", "true");

        overlay.innerHTML = `
      <div class="cc-share-card" role="document">
        <div class="cc-share-head">
          <div class="cc-share-title">공유하기</div>
          <button class="cc-share-close" type="button" aria-label="닫기"></button>
        </div>

        <div class="cc-share-body">
          <img class="cc-share-avatar" id="ccShareAvatar" alt="" />
          <h3 class="cc-share-movie" id="ccShareMovieTitle"></h3>
          <p class="cc-share-sub" id="ccShareSub"></p>

          <div class="cc-share-actions">
            <button class="cc-share-action kakao" type="button" id="ccShareKakao">
              <span class="bubble" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.86 5.34 4.66 6.74-.2.74-.72 2.69-.83 3.1-.14.54.2.53.42.38.17-.11 2.73-1.85 3.84-2.61.62.09 1.26.14 1.91.14 5.52 0 10-3.58 10-8s-4.48-8-10-8z"/>
                </svg>
              </span>
            </button>

            <button class="cc-share-action url" type="button" id="ccShareUrl">
              <span class="bubble" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M3.9 12a5 5 0 0 1 5-5h3v2h-3a3 3 0 0 0 0 6h3v2h-3a5 5 0 0 1-5-5zm6.1 1h4v-2h-4v2zm6-6h-3V5h3a5 5 0 0 1 0 10h-3v-2h3a3 3 0 0 0 0-6z"/>
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    `;

        document.body.appendChild(overlay);
        return overlay;
    }

    function setModalContent(overlay) {
        const { title, subtitle, poster } = getMovieInfoFromPage();
        const avatar = overlay.querySelector("#ccShareAvatar");
        const t = overlay.querySelector("#ccShareMovieTitle");
        const sub = overlay.querySelector("#ccShareSub");

        if (avatar) {
            if (poster) avatar.src = poster;
            avatar.alt = title;
        }
        if (t) t.textContent = title;
        if (sub) sub.textContent = subtitle;
    }

    function openModal(overlay) {
        setModalContent(overlay);
        overlay.classList.add("is-open");
        overlay.setAttribute("aria-hidden", "false");
        document.body.classList.add("cc-share-lock");
    }

    function closeModal(overlay) {
        overlay.classList.remove("is-open");
        overlay.setAttribute("aria-hidden", "true");
        document.body.classList.remove("cc-share-lock");
    }

    async function copyCurrentUrl() {
        const url = window.location.href;

        // https 환경이면 clipboard API가 잘 됨
        try {
            await navigator.clipboard.writeText(url);
            alert("URL이 복사되었습니다.");
            return;
        } catch (e) { }

        // fallback (file://, 권한 문제 등)
        try {
            const ta = document.createElement("textarea");
            ta.value = url;
            ta.style.position = "fixed";
            ta.style.left = "-9999px";
            ta.style.top = "0";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            alert("URL이 복사되었습니다.");
        } catch (e) {
            alert("URL 복사에 실패했습니다. 주소창에서 직접 복사해주세요.");
        }
    }

    function shareToKakao() {
        // 카카오 공유는 SDK + 앱키 + (배포 도메인 등록) 필요
        // SDK가 없으면 안내만 띄움
        if (!window.Kakao) {
            alert("카카오 공유를 사용하려면 Kakao JS SDK를 추가하고 앱 키를 설정해야 합니다.");
            return;
        }

        if (!window.Kakao.isInitialized?.()) {
            // window.KAKAO_APP_KEY 를 전역으로 두고 초기화하도록 구성
            const key = window.KAKAO_APP_KEY;
            if (!key) {
                alert("KAKAO_APP_KEY가 설정되지 않았습니다. (share-modal.js 상단 안내 참고)");
                return;
            }
            window.Kakao.init(key);
        }

        const { title, subtitle, poster } = getMovieInfoFromPage();

        // 주의: KakaoLink는 imageUrl이 '웹에서 접근 가능한 URL'이어야 안정적으로 동작합니다.
        // 로컬 파일 경로(file://)나 상대경로는 공유 실패할 수 있음.
        const linkUrl = window.location.href;
        const imageUrl = (() => {
            try {
                return new URL(poster, window.location.href).toString();
            } catch (e) {
                return "";
            }
        })();

        try {
            window.Kakao.Share.sendDefault({
                objectType: "feed",
                content: {
                    title: title,
                    description: subtitle || "",
                    imageUrl: imageUrl || "https://via.placeholder.com/800x800?text=Movie",
                    link: { mobileWebUrl: linkUrl, webUrl: linkUrl },
                },
                buttons: [
                    { title: "영화 정보 보기", link: { mobileWebUrl: linkUrl, webUrl: linkUrl } }
                ]
            });
        } catch (e) {
            alert("카카오 공유에 실패했습니다. 앱 설정/도메인/이미지 URL을 확인해주세요.");
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        const shareBtn = document.getElementById("ccShareBtn");
        if (!shareBtn) return;

        const overlay = document.getElementById("ccShareOverlay") || buildModal();

        shareBtn.addEventListener("click", () => openModal(overlay));

        // 닫기: X, 바깥 클릭, ESC
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) closeModal(overlay);
        });

        overlay.querySelector(".cc-share-close")?.addEventListener("click", () => {
            closeModal(overlay);
        });

        window.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && overlay.classList.contains("is-open")) {
                closeModal(overlay);
            }
        });

        // Kakao / URL 버튼
        overlay.querySelector("#ccShareKakao")?.addEventListener("click", () => {
            shareToKakao();
        });

        overlay.querySelector("#ccShareUrl")?.addEventListener("click", async () => {
            await copyCurrentUrl();
            // 복사 후 자동 닫기 원하면 아래 줄 주석 해제
            // closeModal(overlay);
        });
    });
})();
