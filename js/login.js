document.addEventListener('DOMContentLoaded', function () {
    // 1. 커스텀 셀렉트박스 클릭 토글 로직 (기존 유지)
    const selects = document.querySelectorAll('.custom-select-container');

    selects.forEach(select => {
        const btn = select.querySelector('.select-button');
        const wrapper = select.querySelector('.options-wrapper');
        const options = select.querySelectorAll('.option-item:not(.fixed-title)'); // 일반 옵션들

        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            selects.forEach(s => {
                if (s !== select) {
                    s.classList.remove('active');
                    s.querySelector('.options-wrapper').classList.remove('hovered');
                }
            });

            if (select.classList.contains('active')) {
                wrapper.classList.remove('hovered');
                // 닫힐 때 옵션 강조색도 초기화하고 싶다면 아래 주석 해제
                // options.forEach(opt => opt.classList.remove('selected-hover'));
            }
            select.classList.toggle('active');
        });

        // 리스트 영역 진입 시 타이틀 색상 변경 로직 (기존 유지)
        wrapper.addEventListener('mouseenter', function () {
            wrapper.classList.add('hovered');
        });

        // [추가된 기능] 마우스가 옵션을 벗어나도 파란색 유지
        options.forEach(opt => {
            opt.addEventListener('mouseenter', function () {
                // 다른 옵션들에 붙어있는 강조색 클래스를 모두 제거
                options.forEach(o => o.classList.remove('selected-hover'));
                // 현재 마우스가 올라간 옵션에 강조색 클래스 추가
                this.classList.add('selected-hover');
            });
        });
    });

    // 2. 외부 영역 클릭 시 닫기 (기존 유지)
    window.addEventListener('click', function (e) {
        selects.forEach(select => {
            if (!select.contains(e.target)) {
                select.classList.remove('active');
                select.querySelector('.options-wrapper').classList.remove('hovered');
                // 영역 밖 클릭 시 강조색 초기화
                select.querySelectorAll('.option-item').forEach(opt => opt.classList.remove('selected-hover'));
            }
        });
    });

    // --- 이하 기존 로그인 폼 제출 및 TOP 버튼 로직 토시 하나 안 바꾸고 그대로 유지 ---
    const form = document.getElementById("loginform");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const inputId = document.getElementById("userId").value.trim();
            const inputPw = document.getElementById("userPw").value.trim();

            if (!inputId) {
                alert("아이디를 입력해주세요.");
                return document.getElementById("userId").focus();
            }
            if (!inputPw) {
                alert("비밀번호를 입력해주세요.");
                return document.getElementById("userPw").focus();
            }

            const users = JSON.parse(localStorage.getItem("users")) || [];
            const validUser = users.find(user => user.id === inputId && user.password === inputPw);

            if (validUser) {
                alert(validUser.name + "님 환영합니다!");
                sessionStorage.setItem("currentUser", JSON.stringify(validUser));
                window.location.href = "index.html";
            } else {
                alert("아이디/비밀번호가 정확하지 않습니다");
            }
        });
    }

    const topBtn = document.getElementById("goTopBtn");
    if (topBtn) {
        topBtn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
});