/* 이번 주말 우리 동네 — 운영자가 매주 손으로 고르는 목록 (지역별 무료·저렴한 곳 위주, 최대 3곳이 보이게)
 * 매주: 지난 항목 지우기 → 새 항목 추가 → checkedAt 갱신 → node web/tests/core.test.js
 * 칸: sido(달빛 목록과 같은 정식 이름) gu(비우면 시 전체) title kind price tip url source
 *     minMonths/maxMonths(비우면 제한 없음) from/to(YYYY-MM-DD, 비우면 상시)
 * shortcut: 손으로 쓰는 고정 목록, 지역이 늘면 시트 '주말' 탭으로 옮김 */
(typeof window !== "undefined" ? window : globalThis).WEEKEND_DATA = {
  checkedAt: "2026-12-05",
  items: [
    { sido: "서울특별시", gu: "", title: "서울형 키즈카페", kind: "공공 실내놀이터",
      price: "2시간 2천~5천 원대 (곳마다 달라요)",
      tip: "서울시·자치구가 운영하는 키즈카페예요. 구마다 있고, 우리동네키움포털에서 미리 예약해요. 인기 있는 곳은 일찍 마감돼요.",
      url: "https://umppa.seoul.go.kr/icare/user/kidsCafe/BD_selectKidsCafeList.do", source: "서울시 우리동네키움포털" },
    { sido: "서울특별시", gu: "도봉구", title: "서울형 키즈카페 오르봉내리봉(방학1동점)", kind: "공공 실내놀이터", minMonths: 24,
      price: "아동 2,000원 · 보호자 1,000원",
      tip: "도봉구청사 지하 1층, 방학역 2번 출구 근처. 2~7세(보호자 함께), 주말엔 하루 4번 운영해요. 예약은 우리동네키움포털에서.",
      url: "https://mediahub.seoul.go.kr/archives/2014750", source: "내 손안에 서울 (2025.08 기사 기준)" },
    { sido: "서울특별시", gu: "중구", title: "서울빛초롱축제", kind: "축제", from: "2026-12-11", to: "2027-01-31",
      price: "",
      tip: "청계천 물길 따라 걷는 빛 조형물 축제예요. 밤이라 추워요. 유모차 방풍 커버·담요를 챙겨요.",
      url: "https://search.naver.com/search.naver?query=%EC%84%9C%EC%9A%B8%EB%B9%9B%EC%B4%88%EB%A1%B1%EC%B6%95%EC%A0%9C", source: "행사 일정 2026.12.05 확인" },
    { sido: "서울특별시", gu: "강서구", title: "스위트파크 롯데 어린이 식품체험관", kind: "체험관", from: "2026-12-11",
      price: "",
      tip: "12월 11일 새로 열어요. 먹거리 체험이 많은 어린이 체험관이에요. 운영 시간·예약은 가기 전에 확인해요.",
      url: "https://search.naver.com/search.naver?query=%EC%8A%A4%EC%9C%84%ED%8A%B8%ED%8C%8C%ED%81%AC+%EB%A1%AF%EB%8D%B0+%EC%96%B4%EB%A6%B0%EC%9D%B4+%EC%8B%9D%ED%92%88%EC%B2%B4%ED%97%98%EA%B4%80", source: "오픈 소식 2026.12.05 확인" }
  ]
};
