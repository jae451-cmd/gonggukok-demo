/* 받을 돈 달력 — 지원금 목록. 공식 안내를 공구콕이 짧게 요약 + 원문 링크(그대로 옮기지 않음).
 * 금액·기한은 해마다 바뀜 → 고칠 때: 원문 다시 확인 → 문구·checkedAt 갱신 → node web/tests/data.test.js
 * rule(계산은 JK.moneyStatus): apply60 출생일 포함 60일 안 신청 / use2y 생년월일부터 2년 / mother30 예정일 40일 전~출산 후 30일 / card2y 출산 후 2년 사용 / info 날짜 없음
 * 출처끼리 다르면 이른 날짜를 쓰고 note에 적는다(산모·신생아: 정부24 30일 vs 일부 보건소 60일). */
globalThis.MONEY_DATA = {
  checkedAt: '2026-12-05',
  apply: {
    bokjiro: { name: '복지로', url: 'https://www.bokjiro.go.kr/' },
    gov24: { name: '정부24', url: 'https://www.gov.kr/' }
  },
  items: [
    {
      id: 'parent', icon: 'parent', name: '부모급여', rule: 'apply60', untilMonths: 24, // 0~23개월
      amount: '0세 월 100만 원 · 1세 월 50만 원',
      who: '0~23개월 아기. 매달 25일에 들어와요.',
      note: '어린이집에 다니면 보육료를 뺀 차액만 현금으로 받아요(0세 41만 6천 원, 1세는 차액 없음).',
      where: ['bokjiro', 'gov24', '주민센터'],
      sources: [
        { name: '정책브리핑 「2026년 부모급여, 이렇게 지원합니다」(2026.1.14)', url: 'https://www.korea.kr/multi/visualNewsView.do?newsId=148957936' }
      ]
    },
    {
      id: 'child', icon: 'child', name: '아동수당', rule: 'apply60',
      amount: '월 10만~12만 원 (사는 곳에 따라)',
      who: '만 9세 미만 아이 모두. 매달 25일에 들어와요.',
      note: '수도권 10만 원, 비수도권 10.5만 원, 인구감소지역 11만~12만 원(지역사랑상품권으로 받으면 1만 원 더). 우리 동네가 어디에 드는지는 주민센터에 물어보세요.',
      where: ['bokjiro', 'gov24', '주민센터'],
      sources: [
        { name: '보건복지부 「아동수당 지급」(2026.3.31 수정)', url: 'https://www.mohw.go.kr/menu.es?mid=a10711030100' },
        { name: '정부24 「아동수당」 신청기간(2026.2.20 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/135200000120' }
      ]
    },
    {
      id: 'firstmeet', icon: 'firstmeet', name: '첫만남이용권', rule: 'use2y',
      amount: '첫째 200만 원 · 둘째부터 300만 원',
      who: '2024년 이후 태어난 아기. 국민행복카드 포인트로 받아요.',
      note: '생년월일부터 2년 안에 신청하고 써야 해요. 늦게 신청할수록 쓸 기간이 줄어요.',
      where: ['bokjiro', 'gov24', '주민센터'],
      sources: [
        { name: '정부24 「첫만남이용권 지원」(2025.11.28 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/135200005015' },
        { name: '보건복지부 「임신·출산 지원」', url: 'https://www.mohw.go.kr/menu.es?mid=a10711020100' }
      ]
    },
    {
      id: 'mother', icon: 'mother', name: '산모·신생아 건강관리', rule: 'mother30',
      amount: '건강관리사가 집으로 와요 · 5~40일',
      who: '출산한 가정. 대상·본인 부담금은 보건소에 확인하세요.',
      note: '기간은 아기 수·출산 순위·고른 유형에 따라 달라요. 출산 후 30일까지는 정부24 기준이고, 60일까지로 안내하는 보건소도 있어요. 빠른 날짜로 보여 드려요.',
      where: ['보건소', 'bokjiro', 'gov24'],
      sources: [
        { name: '정부24 「산모·신생아 건강관리 지원」(2026.5.13 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/PTR000050390' }
      ]
    },
    {
      id: 'card', icon: 'card', name: '임신·출산 진료비', rule: 'card2y',
      amount: '임신 1회 100만 원 (쌍둥이 이상 140만 원부터)',
      who: '임신부. 국민행복카드로 받아 진료비에 써요.',
      note: '분만 취약지는 20만 원 더. 출산일(출산 전에 신청했다면 예정일)부터 2년까지 쓸 수 있어요.',
      where: ['건강보험공단', '카드사', 'gov24'],
      sources: [
        { name: '보건복지부 「임신·출산진료비지원사업」(2026.3.31 수정)', url: 'https://www.mohw.go.kr/menu.es?mid=a10705020100' }
      ]
    },
    {
      id: 'local', icon: 'local', name: '우리 동네 출산지원금', rule: 'info',
      when: '지역마다 금액·신청 기한이 달라요',
      amount: '시·군·구마다 따로 줘요',
      who: '사는 곳에서 주는 출산지원금·축하금이 있어요.',
      note: '기한을 몰라 놓치는 일이 많아요. 출생신고하러 갈 때 주민센터에서 "우리 동네 출산지원금"도 같이 물어보세요.',
      where: ['주민센터', 'bokjiro'],
      sources: [
        { name: '복지로 (지역 복지서비스 찾기)', url: 'https://www.bokjiro.go.kr/' }
      ]
    }
  ],
  // 출생신고 때 한 번에: 보건복지부 보도자료(2024.1.11) — 출생신고 때 첫만남이용권·아동수당·부모급여 신청서를 같이 낼 수 있음(행복출산 원스톱)
  onestop: {
    steps: [
      { icon: 'paper', title: '출생신고', text: '주민센터에서 출생신고를 하면서' },
      { icon: 'check', title: '"행복출산 원스톱" 같이 신청', text: '부모급여·아동수당·첫만남이용권을 한 번에 신청할 수 있어요.' },
      { icon: 'coin', title: '매달 25일 입금', text: '부모급여·아동수당이 들어와요.' }
    ],
    tip: '온라인 신청은 아기 부모만 할 수 있어요. 조부모 등 다른 보호자는 주민센터에 가요.',
    sources: [
      { name: '보건복지부 보도자료(2024.1.11)', url: 'https://www.mohw.go.kr/board.es?mid=a10503000000&bid=0027&list_no=1479791&act=view' },
      { name: '정부24 「아동수당」', url: 'https://www.gov.kr/portal/service/serviceInfo/135200000120' }
    ]
  },
  // 받을 돈 계산기(원). 바뀌면 여기 숫자 + checkedAt만 고치면 됨
  calc: {
    checkedAt: '2026-12-05',
    parent0: 1000000, parent1: 500000, parent0Daycare: 416000, parent1Daycare: 0, // 부모급여(어린이집이면 보육료 뺀 현금) — 위 parent 출처
    childByRegion: [ { id: 'metro', label: '수도권', amt: 100000 }, { id: 'non', label: '비수도권', amt: 105000 }, { id: 'pop', label: '인구감소지역', amt: 110000 } ], // 아동수당 — 위 child 출처(인구감소지역 11만~12만 중 낮은 값)
    firstmeet: [2000000, 3000000], // 첫째 / 둘째부터 (국민행복카드 포인트)
    leave: { // 육아휴직 급여 — 고용보험법 시행령 제95조·제95조의3 (2026.9.18 시행본)
      cap13: 2500000, cap46: 2000000, rate7: 0.8, cap7: 1600000, floor: 700000, singleCap13: 3000000,
      special: [2500000, 2500000, 3000000, 3500000, 4000000, 4500000], // 출생 후 18개월 안에 부모 모두 휴직: 짧은 쪽 기간(최대 6개월) 통상임금 100%
      maxMonths: 12, extMonths: 18 // 부모 각각 3개월 이상 쓰거나 한부모면 1년 6개월
    },
    jobseek: { // 실업급여(구직급여) — 고용보험법 제45~50조. 2026.1.1 이후 퇴직자 기준(상한 68,100·하한 = 최저임금 10,320×80%×8시간)
      checkedAt: '2026-12-07', rate: 0.6, capDay: 68100, floorDay: 66048,
      days: [[120, 150, 180, 210, 240], [120, 180, 210, 240, 270]], // 소정급여일수: [50세 미만, 50세 이상·장애인] × [1년 미만, 1~3, 3~5, 5~10, 10년 이상]
      bands: ['1년 미만', '1년 이상 3년 미만', '3년 이상 5년 미만', '5년 이상 10년 미만', '10년 이상'],
      source: { name: '고용보험 「구직급여」', url: 'https://www.ei.go.kr' }
    },
    sources: [
      { name: '국가법령정보센터 「고용보험법 시행령」 제95조의3 (2026.9.18 시행)', url: 'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1031433923' },
      { name: '고용노동부 「육아휴직 급여인상 등 시행령 입법예고」(2024.10.8)', url: 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=17133' },
      { name: '정책브리핑 「맞벌이 부부 육아휴직 합산 최대 3년」(2025.2)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148939720' }
    ]
  }
};
