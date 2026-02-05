document.addEventListener('DOMContentLoaded', () => {
  // 1. DOM 요소 가져오기 (HTML 클래스 순서에 맞춰 정확히 매칭)
  const inputs = document.querySelectorAll('.custom-input');
  const idInput = inputs[0];       // 아이디
  const pwInput = inputs[1];       // 비밀번호
  const pwCheckInput = inputs[2];  // 비밀번호 확인
  const nameInput = inputs[3];     // 이름
  const birthInput = inputs[4];    // 생년월일
  const phNumInput = inputs[5];    // 휴대폰 번호
  const btnSend = document.getElementById('btnSend');

  // 중복 확인 여부 상태 변수
  let isIdChecked = false;

  // 2. 정규식 설정
  // 아이디: 6~12자 영문/숫자
  const idRule = /^[a-zA-Z0-9]{6,12}$/;
  // 비밀번호: 특수문자 포함 6~12자 영문/숫자/특수문자 조합
  const pwRule = /^(?=.*[a-zA-Z])(?=.*[!@#$%^*+=-])(?=.*[0-9]).{6,12}$/;

  // 공통 처리 함수 (alert -> 스크롤 -> 포커스 애니메이션)
  function validateFocus(target, message) {
    alert(message);
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { target.focus(); }, 500);
  }

  // 로컬 스토리지 유저 목록 가져오기
  function getUsersFromLocal() {
    const users = localStorage.getItem("users");
    return users ? JSON.parse(users) : [];
  }

  // -------------------------------------------------------------
  // [기능 1] 중복 확인 함수 (window.test 로 전역 등록)
  // -------------------------------------------------------------
  window.test = function () {
    const inputId = idInput.value.trim();

    if (!inputId) {
      validateFocus(idInput, "아이디를 입력해주세요.");
      return;
    }

    if (!idRule.test(inputId)) {
      isIdChecked = false;
      validateFocus(idInput, "아이디는 6~12자 사이의 영문 및 숫자 조합이어야 합니다.");
      return;
    }

    const users = getUsersFromLocal();
    const isDuplicate = users.some(user => user.id === inputId);

    if (isDuplicate) {
      isIdChecked = false;
      alert("이미 사용 중인 아이디입니다.");
      idInput.value = "";
      idInput.focus();
    } else {
      alert("사용 가능한 아이디입니다.");
      isIdChecked = true;
    }
  };

  // 아이디 입력값이 바뀌면 중복체크 다시 하도록 설정
  idInput.addEventListener('input', () => { isIdChecked = false; });

  // -------------------------------------------------------------
  // [기능 2] 회원가입 버튼 클릭 이벤트
  // -------------------------------------------------------------
  btnSend.addEventListener('click', () => {
    const userId = idInput.value.trim();
    const userPw = pwInput.value.trim();
    const userPwCheck = pwCheckInput.value.trim();
    const userName = nameInput.value.trim();
    const userBirth = birthInput.value.trim();
    const userPhNum = phNumInput.value.trim();

    const genderInput = document.querySelector('input[name="identityGender"]:checked');
    const foreignerInput = document.querySelector('input[name="foreigner"]:checked');
    const userGender = genderInput ? genderInput.value : "M";
    const userForeigner = foreignerInput ? foreignerInput.value : "K";

    // --- 순차적 유효성 검사 (요청하신 시퀀스 그대로) ---

    // 1. 아이디 입력 및 중복체크 확인
    if (userId === "") {
      validateFocus(idInput, "아이디를 입력해주세요.");
      return;
    }
    if (!isIdChecked) {
      alert("아이디 중복검색을 클릭해주세요.");
      return;
    }

    // 2. 비밀번호 입력 확인
    if (userPw === "") {
      validateFocus(pwInput, "비밀번호를 입력해주세요.");
      return;
    }

    // 3. 비밀번호 확인 입력 체크
    if (userPwCheck === "") {
      validateFocus(pwCheckInput, "비밀번호 확인을 입력해주세요.");
      return;
    }

    // 4. 비밀번호 일치 여부
    if (userPw !== userPwCheck) {
      validateFocus(pwCheckInput, "비밀번호가 일치하지 않습니다.");
      return;
    }

    // 5. 비밀번호 정규식 체크
    if (!pwRule.test(userPw)) {
      validateFocus(pwInput, "특수문자를 포함한 6~12자리 영문,숫자,특수문자 조합으로 비밀번호를 생성해 주세요.");
      return;
    }

    // 6. 이름 체크
    if (userName === "") {
      validateFocus(nameInput, "이름을 입력해주세요.");
      return;
    }

    // 7. 생년월일 체크
    if (userBirth === "" || userBirth.length !== 8) {
      validateFocus(birthInput, "생년월일을 8자리로 입력해주세요. (예: 19990101)");
      return;
    }

    // 8. 휴대폰 번호 체크
    if (userPhNum === "") {
      validateFocus(phNumInput, "휴대폰 번호를 입력해주세요. (-없이, 예: 00012345678)");
      return;
    }

    // --- 최종 저장 로직 ---
    const users = getUsersFromLocal();
    const newUser = {
      id: userId,
      password: userPw,
      name: userName,
      birth: userBirth,
      phone: userPhNum,
      gender: userGender,
      foreigner: userForeigner
    };

    users.push(newUser);
    localStorage.setItem("users", JSON.stringify(users));

    alert("회원가입이 완료되었습니다!");
    window.location.href = 'login.html'; // 가입 성공 후 로그인 페이지 이동
  });
});