/* 신청 길잡이 — 출산 전후 신청할 것을 순서대로. 서류·기한은 공식 안내 원문을 공구콕이 쉬운 말로 줄인 것(원문 링크).
 * when(날짜 계산은 JK.guideDue): preg 임신 중 / birth30 출생 후 1개월 안 / birth60 출생일 포함 60일 안 / mother30 예정일 40일 전~출산 후 30일
 *   leave30 육아휴직 시작 30일 전 / leavePay 휴직 시작 1개월 뒤 ~ 끝난 뒤 12개월 / maternity 출산휴가 시작 1개월 뒤 ~ 끝난 뒤 12개월
 * work: 'mom'|'parent' = 그 사람이 직장(고용보험)에 다닐 때만 보임 */
globalThis.GUIDE_DATA = {
  checkedAt: '2026-12-05',
  groups: [
    { id: 'preg', title: '임신 중에', ico: '🤰' },
    { id: 'soon', title: '태어나면 바로 (1개월 안)', ico: '👶' },
    { id: 'sixty', title: '60일 안에 꼭', ico: '⏰' },
    { id: 'leave', title: '육아휴직 할 거라면', ico: '💼' }
  ],
  tasks: [
    {
      id: 'card', group: 'preg', ico: '💳', title: '임신·출산 진료비 신청', when: 'preg',
      easy: '병원비에 쓰는 100만 원(쌍둥이 이상은 더)을 국민행복카드 포인트로 받아요.',
      docs: [
        { name: '건강보험 임신·출산 진료비 지급신청서', from: '다니는 병원에서 받아요 (병원이 임신 확인란을 채워 줘요)' },
        { name: '가족이 대신 신청하면: 관계 서류', from: '주민등록등본 또는 가족관계증명서' }
      ],
      steps: ['병원에서 임신 확인을 받은 신청서를 받아요', '건강보험공단 지사나 국민행복카드 카드사에 내요 (공단 누리집·정부24 "맘편한 임신"에서 온라인도 돼요)', '카드에 포인트가 들어오면 진료비를 낼 때 써요'],
      where: [{ name: '정부24', url: 'https://www.gov.kr/' }, { name: '건강보험공단', url: 'https://www.nhis.or.kr/' }],
      mistakes: ['출산일(또는 예정일)부터 2년이 지나면 남은 포인트를 못 써요'],
      sources: [{ name: '보건복지부 「임신·출산진료비지원사업」(2026.3.31 수정)', url: 'https://www.mohw.go.kr/menu.es?mid=a10705020100' }]
    },
    {
      id: 'maternity', group: 'preg', ico: '🏢', title: '출산휴가 급여 신청', when: 'maternity', work: 'mom',
      easy: '회사에 다니는 엄마가 출산휴가 동안 받는 돈이에요. 고용보험에서 줘요.',
      docs: [
        { name: '출산전후휴가 급여 신청서', from: '고용24에서 쓰거나 고용센터에서 받아요' },
        { name: '출산전후휴가 확인서 (처음 1번만)', from: '회사가 써서 내요 — 회사 인사·총무 담당자에게 부탁하세요' },
        { name: '통상임금을 알 수 있는 자료', from: '임금대장·근로계약서 사본 등 (회사에서 받아요)' },
        { name: '휴가 중 회사에서 돈을 받았다면 그 자료', from: '해당할 때만' },
        { name: '주민등록등본', from: '신청서에서 "행정정보 공동이용"에 동의하면 안 내도 돼요' }
      ],
      steps: ['회사에 출산휴가 날짜를 알리고 확인서를 내 달라고 부탁해요', '휴가 시작 1개월이 지나면 고용24에서 신청해요 (고용센터 방문·우편도 돼요)', '휴가가 끝난 뒤 12개월 안에는 꼭 신청해요'],
      where: [{ name: '고용24', url: 'https://www.work24.go.kr/' }],
      mistakes: ['휴가 끝나고 12개월이 지나면 못 받아요', '회사 확인서가 먼저 들어가야 온라인 신청이 돼요'],
      sources: [{ name: '고용노동부 빠른인터넷상담 「출산휴가 급여 신청」', url: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=202401051016270591000' }]
    },
    {
      id: 'mother', group: 'preg', ico: '🤱', title: '산모·신생아 건강관리 신청', when: 'mother30',
      easy: '출산 뒤 건강관리사가 집으로 와서 산모와 아기를 돌봐 줘요. 소득 기준이 있어요.',
      docs: [
        { name: '신청하는 사람 신분증', from: '대신 신청하면 대리인 신분증' },
        { name: '출산(예정) 증빙', from: '출생증명서 등 — 출산 전이면 예정일 증빙' },
        { name: '산모·배우자 소득 증빙', from: '건강보험증 사본, 직전 달 건강보험료 납부확인서 등' },
        { name: '가구원 수·출산 순위 확인', from: '주민등록서류, 가족관계증명서 등' },
        { name: '휴직 중이면 휴직 확인 자료', from: '재직증명서, 최근 급여명세서 등 (해당할 때만)' }
      ],
      steps: ['예정일 40일 전부터 신청할 수 있어요', '사는 곳 보건소에 가거나 복지로·정부24에서 신청해요', '대상이 되면 서비스 업체를 골라 날짜를 정해요'],
      where: [{ name: '복지로', url: 'https://www.bokjiro.go.kr/' }, { name: '정부24', url: 'https://www.gov.kr/' }, { name: '보건소', url: '' }],
      mistakes: ['출산 후 30일이 지나면 신청을 못 해요 (아기가 입원했다면 퇴원 후 30일)'],
      sources: [{ name: '정부24 「산모·신생아 건강관리 지원」(2026.5.13 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/PTR000050390' }]
    },
    {
      id: 'birthreg', group: 'soon', ico: '📝', title: '출생신고', when: 'birth30',
      easy: '아기를 나라에 등록해요. 이게 돼야 주민등록번호가 생기고 다른 지원금도 신청할 수 있어요.',
      docs: [
        { name: '출생증명서', from: '아기를 낳은 병원에서 받아요' },
        { name: '신고하는 엄마나 아빠 신분증', from: '' }
      ],
      steps: ['병원에서 출생증명서를 받아요', '주민센터에 가거나 대법원 전자가족관계등록시스템에서 온라인으로 신고해요 (2024.7.19 이후 태어난 아기는 병원 상관없이 온라인 가능)', '주민센터에서 한다면 바로 "행복출산 원스톱"도 같이 신청해요 ↓'],
      where: [{ name: '전자가족관계등록시스템', url: 'https://efamily.scourt.go.kr/' }],
      mistakes: ['태어난 날부터 1개월이 지나면 과태료가 나와요'],
      sources: [{ name: '대법원 전자민원센터 「출생 신고」', url: 'https://www.scourt.go.kr/nm/min_17/min_17_3/min_17_3b/index.html' }, { name: '대법원 「인터넷으로 출생신고가 가능하다고요?」', url: 'https://www.scourt.go.kr/portal/gongbo/PeoplePopupView.work?gubun=23&seqNum=2037' }]
    },
    {
      id: 'onestop', group: 'sixty', ico: '🎁', title: '행복출산 원스톱 (부모급여·아동수당·첫만남이용권 한 번에)', when: 'birth60',
      easy: '신청서 한 장으로 부모급여·아동수당·첫만남이용권 등을 한꺼번에 신청해요.',
      docs: [
        { name: '신청하는 사람 신분증', from: '엄마 또는 아빠' },
        { name: '전기·가스 요금 고객번호', from: '공공요금 감면도 같이 받으려면 — 요금 고지서에 있어요' },
        { name: '대신 신청하면: 위임장 + 대리인 신분증 + 보호자 신분증 사본', from: '해당할 때만' }
      ],
      steps: ['출생신고 하면서 주민센터에서 같이 하거나, 정부24 "행복출산"에서 온라인으로 해요', '받을 통장을 적어요', '부모급여·아동수당은 매달 25일에 들어와요'],
      where: [{ name: '정부24 행복출산', url: 'https://www.gov.kr/portal/onestopSvc/happyBirth' }, { name: '복지로', url: 'https://www.bokjiro.go.kr/' }],
      mistakes: ['출생일 포함 60일이 지나면 지난 달 치는 못 받고 신청한 달부터 받아요', '첫만남이용권은 태어난 날부터 2년 안에 쓰지 않으면 사라져요'],
      sources: [{ name: '정부24 「행복출산 원스톱서비스」', url: 'https://www.gov.kr/portal/onestopSvc/happyBirth' }, { name: '정부24 「아동수당」(2026.2.20 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/135200000120' }, { name: '정부24 「첫만남이용권 지원」(2025.11.28 수정)', url: 'https://www.gov.kr/portal/service/serviceInfo/135200005015' }]
    },
    {
      id: 'leaveask', group: 'leave', ico: '🙋', title: '회사에 육아휴직 신청', when: 'leave30', work: 'parent',
      easy: '육아휴직은 시작하기 30일 전까지 회사에 신청서를 내야 해요.',
      docs: [
        { name: '육아휴직 신청서 (회사 양식)', from: '아기 이름·생년월일, 휴직 시작·끝 예정일, 신청한 날짜를 적어요' }
      ],
      steps: ['언제부터 언제까지 쉴지 정해요 (받을 돈 계산기로 먼저 계산해 보면 좋아요)', '시작 30일 전까지 회사에 신청서를 내요', '회사에 "고용센터에 육아휴직 확인서를 내 주세요"라고 부탁해요'],
      where: [],
      mistakes: ['예정일보다 일찍 태어난 경우 등은 7일 전까지 신청해도 돼요', '조건을 갖춘 신청을 회사가 거부하면 법 위반이에요 — 1350에 상담하세요'],
      sources: [{ name: '고용노동부 빠른인터넷상담 「육아휴직 신청 기한」', url: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=202511120918133950872' }]
    },
    {
      id: 'leavepay', group: 'leave', ico: '💰', title: '육아휴직 급여 신청 (매달)', when: 'leavePay', work: 'parent',
      easy: '육아휴직 동안 고용보험에서 받는 돈이에요. 한 달씩 신청해요.',
      docs: [
        { name: '육아휴직 급여 신청서', from: '고용24에서 써요' },
        { name: '육아휴직 확인서 (처음 1번만)', from: '회사가 써서 내요' },
        { name: '통상임금을 알 수 있는 자료', from: '임금대장·근로계약서 등 (회사에서 받아요)' },
        { name: '휴직 중 회사에서 돈을 받았다면 그 자료', from: '해당할 때만' },
        { name: '주민등록등본', from: '"행정정보 공동이용"에 동의하면 안 내도 돼요' }
      ],
      steps: ['휴직 시작 1개월이 지나면 첫 신청을 해요', '그 뒤로 한 달씩, 다음 달 말일까지 신청해요', '휴직이 끝난 뒤 12개월 안에는 남은 것까지 다 신청해요'],
      where: [{ name: '고용24', url: 'https://www.work24.go.kr/' }],
      mistakes: ['고용보험 가입 기간이 휴직 전 180일 이상이어야 해요', '회사 확인서가 먼저 안 들어가면 첫 달은 온라인 신청이 안 될 수 있어요', '휴직이 끝나고 12개월이 지나면 못 받아요'],
      sources: [{ name: '고용노동부 빠른인터넷상담 「육아휴직급여 신청」', url: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=202004211129511351000' }, { name: '고용노동부 고객상담센터 FAQ 「육아휴직급여 신청은 어떻게 하나요?」', url: 'https://1350.moel.go.kr/home/hp/data/faqView.do?faq_idx=1000000769' }]
    }
  ],
  words: [
    { w: '통상임금', d: '매달 정해서 받는 월급(기본급 + 고정 수당). 성과급처럼 그때그때 다른 돈은 빠져요.' },
    { w: '소급', d: '지난 날짜까지 거슬러 올라가서 주는 것. 60일 안에 신청하면 태어난 달 치부터 받아요.' },
    { w: '국민행복카드', d: '임신·출산·아기 지원금을 포인트로 받는 카드. 여러 카드사에서 만들 수 있어요.' },
    { w: '행복출산 원스톱', d: '출산 뒤 받을 지원을 신청서 한 장으로 한 번에 신청하는 정부 서비스.' },
    { w: '고용보험 180일', d: '육아휴직 급여를 받으려면 휴직 전에 고용보험에 가입한 기간이 모두 합쳐 180일 이상이어야 해요.' },
    { w: '위임장', d: '"이 사람이 나 대신 신청해요"라고 적어 주는 종이. 대신 신청할 때 필요해요.' },
    { w: '고용24', d: '고용노동부 누리집. 출산휴가·육아휴직 급여를 여기서 신청해요.' }
  ]
};
