/* booking-window.js
   - 헤더/네비게이션의 booking.html 링크를 새 창(1400x780)으로 연다.
   - 기존 now-timetable, movie-detail 쪽은 그대로 둬도 된다.
*/

(function () {
  function openBookingWindow(url) {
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
      // 팝업 차단이면 그냥 현재 탭 이동
      window.location.href = url;
      return;
    }
    try { win.focus(); } catch (e) { }
  }

  window.CC_openBookingWindow = openBookingWindow;

  // 헤더/네비게이션의 booking 링크들을 새 창으로 강제
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="booking.html"], a[href^="./booking.html"]');
    if (!a) return;

    // 이미 다른 스크립트가 처리하는 버튼이면 중복 방지하고 싶을 때는 여기서 조건 추가 가능
    e.preventDefault();
    openBookingWindow(a.getAttribute("href"));
  });
})();
