/* 샘플 데이터: app.js의 DATA_URL이 비어 있을 때만 쓰입니다. 실제 공구·실제 셀러가 아닙니다.
 * 날짜는 오늘 기준으로 계산해서 언제 열어도 "오늘 오픈 / D-3 / 마감 임박"이 보이게 합니다.
 * 칸 이름은 구글 시트와 같습니다 (apps-script/Code.gs의 DEAL_COLUMNS, INFO_COLUMNS). */
(function () {
  function day(offset) {
    const d = new Date(); d.setDate(d.getDate() + offset);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // 여러 곳 가격(예시 값). 실제 공구는 시트 "가격 비교" 칸에 같은 모양으로 적는다
  const PRICES = {
    a: '네이버쇼핑 24500 | 쿠팡 25900 | 인스타 @예시셀러7 22900 | 11번가 26800',
    b: '네이버쇼핑 39000 | 쿠팡 36900 | 인스타 @예시셀러5 34000',
    c: '쿠팡 29500 | 네이버쇼핑 31000 | 인스타 @예시셀러6 28500',
    d: '네이버쇼핑 21000 | 쿠팡 19800 | 이마트 22900 | 홈플러스 21500',
    e: '네이버쇼핑 43000 | 쿠팡 44500 | 인스타 @예시셀러8 41000',
    g: '네이버쇼핑 52000 | 쿠팡 49900 | 이마트 54800 | 인스타 @예시셀러9 44000',
    i: '네이버쇼핑 22000 | 쿠팡 20500 | 마켓컬리 23500',
    l: '쿠팡 28000 | 네이버쇼핑 28900 | 이마트 29800'
  };
  const deal = (id, product, bands, category, o, c, price, lowestPrice, lowestSource, ad, supply = '') => ({
    id, product: '[샘플] ' + product, bands, category, openDate: day(o), closeDate: day(c), price, lowestPrice,
    lowestSource, prices: PRICES[id] || '', lowestCheckedAt: day(-1), link: 'https://example.com/' + id, seller: '@예시셀러' + (id.charCodeAt(0) % 4 + 1), ad,
    createdAt: day(-((id.charCodeAt(0)-97)%7)), supply,
    image: 'assets/sample/' + (category==='수유·이유식' ? 'sample-feed' : 'cat-' + ['feed','sleep','bath','travel','toys','mom'][['수유·이유식','수면','위생·목욕','외출·카시트','발달·장난감','엄마템'].indexOf(category)]) + '.webp'
  });
  const NIP = 'https://nip.kdca.go.kr/irhp/infm/goVcntInfo.do?menuCd=1212&menuLv=1';
  const info = (band, kind, text, sourceName, sourceUrl, windowFrom, windowTo) => ({ band, kind, text, sourceName, sourceUrl, windowFrom: windowFrom || '', windowTo: windowTo || '', status: '확인 필요' });

  window.SAMPLE_DATA = {
    deals: [
      deal('a', '실리콘 이유식 식판 세트', '4~6, 7~12', '수유·이유식', 0, 4, 19900, 24500, '네이버쇼핑', '제휴링크'),
      deal('b', '휴대용 유모차 방풍커버', '4~6, 7~12, 13~24', '외출·카시트', 3, 7, 32000, 39000, '네이버쇼핑', '없음'),
      deal('c', '아기 수면조끼', '0~3, 4~6', '수면', -3, 1, 28900, 29500, '쿠팡', '협찬'),
      deal('d', '기저귀 한 팩', '0~3, 4~6, 7~12', '위생·목욕', 0, 5, 15900, 21000, '네이버쇼핑', '없음', 'diaper'),
      deal('e', '원목 촉감 블록', '7~12, 13~24', '발달·장난감', -1, 6, 45000, 43000, '네이버쇼핑', '없음'),
      deal('f', '아기 욕조 + 등받이', '0~3, 4~6', '위생·목욕', 5, 9, 38000, 46900, '네이버쇼핑', '없음'),
      deal('g', '분유 한 통', '0~3, 4~6, 7~12', '수유·이유식', 0, 1, 42000, 52000, '네이버쇼핑', '제휴링크', 'formula'),
      deal('h', '산모 수유 브라 2종', '임신·출산준비, 0~3, 4~6', '엄마템', 8, 12, 24900, 26000, '네이버쇼핑', '없음'),
      deal('i', '시판 이유식 큐브', '4~6, 7~12', '수유·이유식', 2, 6, 17900, 22000, '네이버쇼핑', '없음', 'babyfood'),
      deal('j', '면 거즈 턱받이 두 장', '0~3, 4~6, 7~12', '수유·이유식', -4, 0, 12000, 16000, '예시 가격비교', '없음'),
      deal('k', '코튼 낮잠 이불', '4~6, 7~12, 13~24', '수면', -2, 3, 39000, 0, '', '없음'),
      deal('l', '물티슈 묶음', '0~3, 4~6, 7~12', '위생·목욕', 1, 4, 23000, 28000, '예시 가격비교', '제휴링크', 'wipes'),
      deal('m', '아기띠 침받이', '4~6, 7~12', '외출·카시트', -2, 2, 14000, 13500, '예시 가격비교', '없음'),
      deal('n', '패브릭 촉감 주사위', '4~6, 7~12', '발달·장난감', 2, 5, 18000, 24000, '예시 가격비교', '없음'),
      deal('o', '보온 텀블러와 파우치', '임신·출산준비, 0~3, 4~6', '엄마템', -1, 0, 27000, 32000, '예시 가격비교', '협찬'),
      deal('p', '원목 쌓기 링', '7~12, 13~24, 25~36', '발달·장난감', 12, 16, 31000, 36000, '예시 가격비교', '없음'),
      deal('q', '유아 외출 가방', '13~24, 25~36', '외출·카시트', 18, 22, 25000, 0, '', '없음'),
      deal('r', '밤 수유 코튼 상의', '임신·출산준비, 0~3, 4~6', '엄마템', -8, -2, 29000, 35000, '예시 가격비교', '없음'),
      // 실제 행사(2026-12-06 공식 페이지 확인, research/10_deal-sources.md). 가격 없음 = 무료 입장
      { id: 'fair-momsholic-2701', product: '맘스홀릭베이비 페어 · 무료 입장 (코엑스)', bands: '임신·출산준비, 0~3, 4~6, 7~12', category: '엄마템', openDate: '2027-01-14', closeDate: '2027-01-17', price: '', prices: '', link: 'https://www.coex.co.kr/exhibitions/2027-%EB%A7%98%EC%8A%A4%ED%99%80%EB%A6%AD%EB%B2%A0%EC%9D%B4%EB%B9%84-%ED%8E%98%EC%96%B4/', seller: '맘스홀릭베이비', ad: '없음', createdAt: '2026-12-06', lowestCheckedAt: '2026-12-06', supply: '', image: 'assets/sample/cat-mom.webp' },
      { id: 'fair-befe-2704', product: '제51회 베페 베이비페어 · 사전 신청 무료 (코엑스)', bands: '임신·출산준비, 0~3, 4~6, 7~12', category: '엄마템', openDate: '2027-04-01', closeDate: '2027-04-04', price: '', prices: '', link: 'https://www.befe.co.kr/exhibition', seller: '베페', ad: '없음', createdAt: '2026-12-06', lowestCheckedAt: '2026-12-06', supply: '', image: 'assets/sample/cat-mom.webp' }
    ],
    info: [
      info('임신·출산준비', '생활', '출산 가방·신생아 용품 목록 점검', '(출처 정리 전)', ''),
      info('0~3', '검진', '영유아 건강검진 1차', '국민건강보험공단', '', '14일', '35일'),
      info('0~3', '접종', '이번 시기 국가예방접종 일정 확인하기', '질병관리청', NIP),
      info('4~6', '검진', '영유아 건강검진 2차', '국민건강보험공단', '', '4개월', '6개월'),
      info('4~6', '접종', '이번 시기 국가예방접종 일정 확인하기', '질병관리청', NIP),
      info('4~6', '생활', '이유식 시작 시기 알아보기', '대한소아청소년과학회', ''),
      info('7~12', '검진', '영유아 건강검진 3차', '국민건강보험공단', '', '9개월', '12개월'),
      info('13~24', '검진', '영유아 건강검진 4차', '국민건강보험공단', '', '18개월', '24개월'),
      info('25~36', '검진', '영유아 건강검진 5차', '국민건강보험공단', '', '30개월', '36개월')
    ]
  };
})();
