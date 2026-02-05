const checkAll = document.getElementById('checkAll');
const subChecks = document.querySelectorAll('.sub-check');
const agreeTerms = document.getElementById('agreeTerms');
const btnNextStep = document.getElementById('btnNextStep');

// 전체 동의 동기화 로직
checkAll.addEventListener('change', () => {
    subChecks.forEach(check => {
        check.checked = checkAll.checked;
    });
});

// 개별 체크 시 전체동의 활성화 로직
subChecks.forEach(check => {
    check.addEventListener('change', () => {
        const isAllChecked = Array.from(subChecks).every(c => c.checked);
        checkAll.checked = isAllChecked;
    });
});

// 다음 단계 이동 (필수 체크 확인)
btnNextStep.addEventListener('click', () => {
    if (!agreeTerms.checked) {
        alert("필수 약관에 모두 동의해주세요.");
        return;
    }
    location.href = 'signup_Step3.html';
});