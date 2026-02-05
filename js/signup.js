document.addEventListener('DOMContentLoaded', () => {
  // signup.html에서만 실행되도록 가드
  const btnSend = document.getElementById('btnSend');
  if (!btnSend) return;

  // 1. DOM 요소 가져오기
  const idInput = document.getElementById('floatingInput');
  const pwInput = document.getElementById('floatingPassword');
  const nameInput = document.getElementById('floatingName');
  const birthInput = document.getElementById('floatingBirth');
  const phNumInput = document.getElementById('floatingPhNum');
  const agencySelect = document.querySelector('.form-select');

  // 2. 정규식 설정 (영문 소문자 + 숫자 포함, 6~12자)
  const pwConfirmInput = document.getElementById('floatingPasswordConfirm');
  const idPwRule = /^(?=.*[a-z])(?=.*\d)[a-z0-9]{6,12}$/;

  // signup 페이지인데도 필수 요소가 없으면 종료(안전장치)
  if (!idInput || !pwInput || !nameInput || !birthInput || !phNumInput || !pwConfirmInput) return;

  // -------------------------------------------------------------
  // [기능 1] 로컬 스토리지에서 유저 목록 가져오는 함수
  // -------------------------------------------------------------
  function getUsersFromLocal() {
    const users = localStorage.getItem("users");
    return users ? JSON.parse(users) : [];
  }

  // -------------------------------------------------------------
  // [기능 2] 중복 확인 함수
  // -------------------------------------------------------------
  window.test = function () {
    const inputId = idInput.value.trim();

    if (!inputId) {
      alert("아이디를 입력해주세요.");
      idInput.focus();
      return;
    }

    const users = getUsersFromLocal();
    const isDuplicate = users.some(user => user.id === inputId);

    if (isDuplicate) {
      alert("이미 사용 중인 아이디입니다.");
      idInput.value = "";
      idInput.focus();
    } else {
      if (!idPwRule.test(inputId)) {
        alert("아이디 형식이 올바르지 않습니다. (영문 소문자+숫자, 6~12자)");
      } else {
        alert("사용 가능한 아이디입니다.");
      }
    }
  };

  // -------------------------------------------------------------
  // [기능 3] 회원가입 버튼 클릭 이벤트
  // -------------------------------------------------------------
  btnSend.addEventListener('click', () => {
    // 입력값 가져오기
    const userId = idInput.value.trim();
    const userPw = pwInput.value.trim();
    const userName = nameInput.value.trim();
    const userPwConfirm = pwConfirmInput.value.trim();
    const userBirth = birthInput.value.trim();
    const userPhNum = phNumInput.value.trim();

    // --- 유효성 검사 ---
    if (!idPwRule.test(userId)) {
      alert("아이디는 영문 소문자와 숫자를 포함한 6~12자리여야 합니다.");
      idInput.focus();
      return;
    }

    if (!idPwRule.test(userPw)) {
      alert("비밀번호는 영문 소문자와 숫자를 포함한 6~12자리여야 합니다.");
      pwInput.focus();
      return;
    }

    if (userPw !== userPwConfirm) {
      alert("비밀번호가 일치하지 않습니다.");
      pwConfirmInput.focus();
      return;
    }

    if (userName === "") {
      alert("이름을 입력해주세요.");
      nameInput.focus();
      return;
    }

    if (userBirth.length !== 8) {
      alert("생년월일은 8자리로 입력해주세요. (예: 19900101)");
      birthInput.focus();
      return;
    }

    // --- 데이터 저장 로직 ---
    const users = getUsersFromLocal();
    if (users.some(user => user.id === userId)) {
      alert("이미 존재하는 아이디입니다.");
      return;
    }

    const genderInput = document.querySelector('input[name="identityGender"]:checked');
    const foreignerInput = document.querySelector('input[name="foreigner"]:checked');

    const newUser = {
      id: userId,
      password: userPw,
      name: userName,
      birth: userBirth,
      phone: userPhNum,
      gender: genderInput ? genderInput.value : "M",
      foreigner: foreignerInput ? foreignerInput.value : "K"
    };

    users.push(newUser);
    localStorage.setItem("users", JSON.stringify(users));

    alert("회원가입이 완료되었습니다!");
    window.location.href = 'index.html';
  });
});
