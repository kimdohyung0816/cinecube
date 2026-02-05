\# Cinecube (클론 프로젝트)



영화 목록 → 상영시간표 → 예매 → 결제 → 마이페이지 예매내역까지

하나의 흐름으로 동작하는 영화 예매 웹사이트(클론) 프로젝트입니다.



\- Repository: https://github.com/kimdohyung0816/cinecube

\- 실행: 정적(Static) 웹 프로젝트 (HTML/CSS/JS)



---



\## 실행 방법

\- `index.html`을 브라우저로 열어 실행합니다.

\- (권장) VSCode Live Server로 실행하면 더 안정적입니다.



---



\## 주요 페이지

\- `index.html` : 홈

\- `movies.html` : 현재 상영작/상영 예정작 목록

\- `movie-detail.html` : 영화 상세

\- `timetable.html` : 날짜별 시간표

\- `timetable-by-movie.html` : 영화별 시간표

\- `booking.html` : 예매(좌석/인원 선택)

\- `payment.html` : 결제

\- `mypage.html` : 마이페이지(예매내역/상세/취소)



---



\##  구현한 부분\_김도형



\### 1) 예매 창 팝업(Booking Popup Window)

\- 예매 페이지(`booking.html`)를 \*\*새 창(1400x780) 중앙 정렬\*\*로 열도록 구현

\- 팝업 차단 시 \*\*현재 탭으로 fallback\*\* 처리

\- 관련 파일: `js/booking-window.js`



\### 2) 날짜별 시간표 자동 생성 + 접기/더보기 UX

\- \*\*오늘 기준 +6일까지(총 7일)\*\* 날짜 스트립 자동 생성 (Asia/Seoul 기준)

\- 시간표 데이터(WEEK)를 기반으로 요일별 상영작 렌더링

\- 목록이 길면 \*\*3줄까지만 표시 + 페이드 처리 + 더보기로 부드럽게 확장\*\*

\- 관련 파일: `js/now-timetable.js`, `css/now-timetable.css`, `css/time-order-table.css`



\### 3) 시간표 → 예매 페이지 파라미터 전달

\- 시간표의 회차(시간 pill) 클릭 시

&nbsp; 영화/날짜/시간/상영관 정보를 \*\*URLSearchParams로 전달\*\*해서

&nbsp; 예매 페이지에서 기본값이 자동 선택되도록 연결

\- 관련 파일: `js/now-timetable.js`, `js/booking.js`



\### 4) 결제 완료 처리 + 예매 데이터 저장(좌석 중복 방지 포함)

\- 결제 페이지에서 payload를 안전하게 읽는 로직 구성

&nbsp; (URL key → sessionStorage → localStorage 최신 payload 순으로 복구)

\- 결제 완료 시 예매내역(`cc\_reservations`) 저장

\- 좌석 중복 예매 방지를 위해 showKey 기반으로

&nbsp; `cc\_bookedSeatsByShow` / `cc\_soldSeats::showKey` 저장 및 검증

\- 관련 파일: `js/payment.js`



\### 5) 마이페이지 예매내역 / 상세보기 / 취소 처리 + 좌석 락 해제

\- 사용자별 예매내역 필터(예매완료/취소완료/전체)

\- 상세보기 모달

\- 취소 시 예매 상태 업데이트 + \*\*좌석 락(선택불가 상태) 해제\*\*까지 처리

\- 과거 데이터(레거시 showKey)도 함께 정리하여 “취소했는데 좌석 계속 막힘” 문제 예방

\- 관련 파일: `js/mypage.js`, `css/mypage.css`, `mypage.html`



\### 6) 영화 상세 공유 모달(UI) 구현

\- 영화 정보 페이지에서 공유 버튼 클릭 시

&nbsp; \*\*모달(블러/오버레이) + URL 복사\*\* 기능 구현

\- 카카오 공유는 SDK/앱키/도메인 등록 필요 안내 포함

\- 관련 파일: `js/share-modal.js`, `css/share-modal.css`



---



\## 폴더 구조

\- `css/` : 페이지별 스타일 (timetable, booking, mypage, payment 등)

\- `js/` : 페이지별 기능 스크립트

\- `imgs/` : 포스터/아이콘/배너 이미지



---



\## 참고

\- 본 프로젝트는 학습/과제 목적의 클론 프로젝트입니다.



