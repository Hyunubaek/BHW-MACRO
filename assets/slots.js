/* 장면별 이미지 슬롯 (2.2.9 실제 창 캡처로 바꿀 자리) — 찍을 목록과 상태는 SLOTS_TODO.md
   값이 비어 있으면 HTML 로 재현한 창을 그대로 쓴다.
   값에 이미지 경로(index.html 기준, 예: "assets/slots/dim.png")를 넣으면 그 창 위에 캡처를 덮는다.
   크기는 화면 배율 100% 에서 찍은 창 바깥 크기(px)이고, 재현 창 크기와 같다.
   캡처를 쓰는 창은 커서·입력 자리를 app.js 의 SLOT_HOT 에 캡처 좌표로 적는다(다시 찍으면 같이 고친다).
   창 안에서 화면이 바뀌는 장면(메뉴 검색·글꼴·그림·템플릿·부품함)은 캡처를 덮으면 바뀌는 것이 안 보여 비워 둔다. */
window.BHW_SLOTS = {
  menu:          "",  // 매크로 메뉴 770×549 (검색 '치수' 입력 뒤)
  alias:         "",                         // 별칭 입력 540×약 300 (글자 입력 뒤)
  dim:           "assets/slots/dim.png",  // 직선에 치수선 붙이기 490×962 (축척 50)
  dimResult:     "assets/slots/dimResult.png",  // 결과 창 '직선에 치수선 붙이기' 400×약 120
  font:          "",  // 글꼴 확인·교체 725×728 (체크 전)
  similar:       "",  // 비슷한 객체 선택 322×548
  similarResult: "",  // 결과 창 '비슷한 객체 선택' 400×약 190
  image:         "",  // 이미지 가져오기 631×548 (파일 1개 추가 뒤)
  imageConfirm:  "assets/slots/imageConfirm.png",  // 그림 교체 확인 640×약 260
  imageDone:     "assets/slots/imageDone.png",  // 'BHW 매크로' 작업 완료 400×약 170
  template:      "",  // 템플릿으로 새 문서 1200×800
  parts:         "",  // 내 부품함 540×약 260 (분류 단계)
  partsResult:   "assets/slots/partsResult.png"   // 결과 창 '내 부품함' 400×약 130
};
