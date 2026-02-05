(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const $main = document.getElementById("ccEvMain");
    const $s1 = document.getElementById("ccEvStack1");
    const $s2 = document.getElementById("ccEvStack2");

    const $prev = document.getElementById("ccEvPrev");
    const $next = document.getElementById("ccEvNext");

    // 필수 요소 없으면 종료
    if (!$main || !$s1 || !$s2) {
      console.warn("[home-event] 이미지 요소를 못 찾음", { $main, $s1, $s2 });
      return;
    }

    // 현재 HTML에 박혀있는 이미지 src 3장을 그대로 덱으로 사용
    // (앞장=main, 그 뒤=s1, 맨 뒤=s2)
    let deck = [$main.src, $s1.src, $s2.src];

    function apply() {
      // 위치는 그대로 두고 src만 회전 -> 겹친 카드가 돌아가는 것처럼 보임
      $main.src = deck[0];
      $s1.src = deck[1];
      $s2.src = deck[2];
    }

    function next() {
      // 앞장을 맨 뒤로 보냄
      deck.push(deck.shift());
      apply();
    }

    function prev() {
      // 맨 뒤장을 맨 앞으로 가져옴
      deck.unshift(deck.pop());
      apply();
    }

    if ($next) $next.addEventListener("click", next);
    if ($prev) $prev.addEventListener("click", prev);

    apply();
  });
})();
