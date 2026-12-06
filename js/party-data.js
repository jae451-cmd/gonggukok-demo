/* 백일·돌잔치 업체 모음 (Claude 조사, 2026-12-05, ego-browser).
 * 가격은 업체 공식 페이지·스토어에 적힌 값만 옮김(할인가 기준). 바뀔 수 있으니 화면에 "확인일"과 "업체에서 다시 확인" 문구를 꼭 같이 보여 줄 것.
 * 업체 사진·소개글은 옮기지 않음(저작권). 우리 글로 짧게 요약 + 공식 링크.
 * 섬네일: assets/party/<id>.webp (종류 kind-<kind>.webp, 가이드 guide.webp) = 지금콕이 만든 '분위기 예시' 그림. 업체 실제 사진 아님 → 화면에 라벨 필수.
 * sido: 장소(venue)만 — 지역 고르기용 시·도(지도와 같은 이름). 나머지는 전국 택배·출장이라 지역 안 거름.
 * price: null = 공개 가격 없음(문의). 금액 단위 원. unit = 가격 기준.
 * 조사 근거·시세 출처: research/08_dol-party-vendors.md */
(function () {
  const C = '2026-12-05';
  const v = (o) => Object.assign({ checkedAt: C, events: ['dol'], themes: [], priceFrom: null, priceTo: null, unit: '', note: '' }, o);

  globalThis.PARTY_DATA = {
    checkedAt: C,
    kinds: {
      venue: '장소',
      table: '돌상·백일상',
      snap: '스냅·영상',
      hanbok: '한복',
      helper: '헬퍼·플래너'
    },
    themes: ['전통·한옥', '호텔', '모던', '자연광', '올인원', '가성비', '집에서'],
    // 가격대 나누기(시세 기준, research/08): 아래보다 낮으면 실속, 높으면 프리미엄
    tiers: {
      venue: { cheap: 600000, premium: 2000000, note: '총액 기준(식대 × 보증인원 + 대관)' },
      table: { cheap: 100000, premium: 500000 },
      snap: { cheap: 300000, premium: 700000 },
      hanbok: { cheap: 100000, premium: 400000 },
      helper: { cheap: 200000, premium: 500000 }
    },
    vendors: [
      // ---- 장소 ----
      v({ id: 'atome', kind: 'venue', sido: '서울특별시', name: '아토메', region: '서울 금천', events: ['dol'], themes: ['모던', '올인원'],
        priceFrom: 1600000, unit: '10인 기본 패키지(VAT 별도)', includes: '3시간 단독 공간 · 돌상 · 10인 식사',
        note: '10명 미만도 10인 금액. 성인 추가 1인 6만원', url: 'https://www.atomestudio.co.kr/birthday', sourceName: '아토메 공식 홈페이지' }),
      v({ id: 'partysignal', kind: 'venue', sido: '경기도', name: '파티앳더시그널', region: '경기 수원·고양(일산)', events: ['dol'], themes: ['전통·한옥', '자연광', '올인원'],
        priceFrom: 1590000, priceTo: 3290000, unit: '패키지', includes: '돌상 · 스냅 · 한복/드레스 (프리미엄부터 헤어메이크업)',
        note: '식사는 외부 케이터링. 기준 인원 넘으면 1인 2만원 추가', url: 'https://partysignal.imweb.me/events_doljanchi', sourceName: '파티앳더시그널 공식 홈페이지' }),
      v({ id: 'hanchaedang', kind: 'venue', sido: '경기도', name: '한채당', region: '경기 하남', events: ['dol', 'baek'], themes: ['전통·한옥'],
        priceFrom: 58000, unit: '1인(사대부정식)', includes: '한옥 한정식 · 단체 예약',
        note: '돌상은 따로 준비하거나 문의. 메뉴 가격 기준', url: 'https://map.naver.com/p/entry/place/12039603', sourceName: '네이버 플레이스 메뉴' }),
      v({ id: 'courtyard-myeongdong', kind: 'venue', sido: '서울특별시', name: '코트야드 메리어트 서울 명동', region: '서울 중구', events: ['dol'], themes: ['호텔'],
        unit: '최소 10인', includes: '프라이빗 연회장(한양룸) 단독 대관 · 대관료 포함',
        note: '2026년 12월 31일 행사까지 돌잔치 프로모션. 가격은 호텔 문의', url: 'https://www.marriott.com/ko/offers/celebrate-the-10th-OFF-205033/SELSN-courtyard-seoul-myeongdong', sourceName: '메리어트 공식 프로모션' }),
      v({ id: 'parkcafe', kind: 'venue', sido: '서울특별시', name: '여의도 메리어트 파크카페', region: '서울 영등포', events: ['dol', 'baek'], themes: ['호텔', '자연광'],
        includes: '통유리 공원 전망 · 백일·돌잔치 가족연', note: '돌잔치 패키지 가격은 호텔 문의(02-2090-8000)', url: 'https://www.measeoul-parkcafe.com/groups', sourceName: '파크카페 공식 홈페이지' }),
      v({ id: 'gracelamb', kind: 'venue', sido: '서울특별시', name: '그레이스램 강서점', region: '서울 강서', events: ['dol', 'baek'], themes: ['모던', '가성비'],
        unit: '10인부터', includes: '소규모 단독홀 · 뷔페', note: '가격은 카카오톡 채널 문의', url: 'http://pf.kakao.com/_zxjEUn', sourceName: '그레이스램 카카오톡 채널' }),
      v({ id: 'partyhouse-pangyo', kind: 'venue', sido: '경기도', name: '더파티하우스 인 판교', region: '경기 성남', events: ['dol', 'baek'], themes: ['모던'],
        unit: '10명부터', includes: '프라이빗 돌잔치 · 가족모임', note: '가격은 문의', url: 'https://cafe.naver.com/thefirstpartypangyo', sourceName: '더파티하우스 공식 카페' }),

      // ---- 돌상·백일상 ----
      v({ id: 'blooming', kind: 'table', name: '블루밍', region: '전국 택배', events: ['baek', 'dol'], themes: ['모던', '가성비', '집에서'],
        priceFrom: 34000, priceTo: 58000, unit: '1단 셀프 상차림 대여', includes: '파스텔·화이트·네이비 톤 상차림',
        note: '공식몰 할인가. 배송·반납 조건은 상품마다 확인', url: 'https://blooming-i.com/', sourceName: '블루밍 공식몰' }),
      v({ id: 'the100day', kind: 'table', name: '더백일', region: '전국 택배', events: ['baek', 'dol'], themes: ['전통·한옥', '가성비', '집에서'],
        priceFrom: 39000, priceTo: 79000, unit: '셀프 상차림 대여 + 배송 1.5~2만원', includes: '전통 상차림 · 한복 무료 대여',
        url: 'https://smartstore.naver.com/the100day', sourceName: '더백일 스마트스토어' }),
      v({ id: 'thankstobebe', kind: 'table', name: '땡스투베베', region: '전국 택배', events: ['baek', 'dol'], themes: ['전통·한옥', '모던', '집에서'],
        priceFrom: 49800, unit: '셀프 상차림 대여 + 배송 1.8만원', includes: '전통·북유럽 스타일', note: '모형떡 3종 추가 1.5만원',
        url: 'https://smartstore.naver.com/thankstobebe', sourceName: '땡스투베베 스마트스토어' }),
      v({ id: 'partypapa', kind: 'table', name: '파티파파', region: '전국 택배', events: ['baek', 'dol'], themes: ['전통·한옥', '집에서'],
        priceFrom: 49900, priceTo: 89000, unit: '셀프 상차림 대여', includes: '전통 상차림 · 촬영용 모형떡',
        note: '테이블·범보의자는 별도. 병풍형은 배송 1.8만원', url: 'https://smartstore.naver.com/partisien', sourceName: '파티파파 스마트스토어' }),
      v({ id: 'amourconte', kind: 'table', name: '아모르꽁뜨', region: '출장 세팅', events: ['dol', 'baek'], themes: ['모던'],
        priceFrom: 540000, priceTo: 870000, unit: '출장 세팅(스탠다드·프리미엄)', includes: '직접 차리고 철거 · 포토테이블',
        note: '크리스마스·연말·어린이날·어버이날 10만원 추가(VAT 별도)', url: 'https://amourconte.co.kr/firstbirth', sourceName: '아모르꽁뜨 공식 홈페이지' }),

      // ---- 스냅·영상 ----
      v({ id: 'ymsnap', kind: 'snap', name: '유민스냅', region: '서울·경기 출장', events: ['dol'], themes: ['가성비'],
        priceFrom: 160000, priceTo: 420000, unit: '촬영', includes: '아이폰 스냅 16만 · 영상 추가 22만 · 대표작가 사회 42만',
        url: 'https://smartstore.naver.com/ymsnap', sourceName: '유민스냅 스마트스토어' }),
      v({ id: 'lisian', kind: 'snap', name: '리시안 스냅', region: '출장(지역 문의)', events: ['dol'], themes: ['호텔', '전통·한옥'],
        priceFrom: 650000, priceTo: 850000, unit: '촬영', includes: '1인 대표 촬영 · 원본 전체 + 보정 40장(앨범형 50장·앨범 1권)',
        note: '예약금 20만원, 입금 3일 안에만 환불', url: 'https://www.lisian-photography.com/Baby-2026', sourceName: '리시안 스냅 공식 홈페이지' }),
      v({ id: 'rangchoo', kind: 'snap', name: '랑추시네마', region: '온라인 제작', events: ['dol'], themes: ['가성비'],
        priceFrom: 45000, priceTo: 107000, unit: '성장영상 1편', includes: '사진 보내면 디자이너가 성장영상 제작',
        url: 'https://rangchoo.co.kr/product/list.html?cate_no=59', sourceName: '랑추시네마 공식몰' }),

      // ---- 한복 ----
      v({ id: 'eungabi', kind: 'hanbok', name: '은가비한복', region: '전국 택배', events: ['dol'], themes: ['전통·한옥', '가성비'],
        priceFrom: 59000, unit: '아기 돌복 세트 대여', includes: '여아 돌복 풀세트 택배 대여',
        url: 'https://smartstore.naver.com/eungabihb', sourceName: '은가비한복 스마트스토어' }),
      v({ id: 'chotnal', kind: 'hanbok', name: '첫날한복', region: '대전 · 택배 문의', events: ['dol'], themes: ['전통·한옥'],
        priceFrom: 300000, priceTo: 450000, unit: '3인 가족 한복 대여', includes: '엄마·아빠·아기 한복',
        url: 'https://dolbokhouse.com/product/list.html?cate_no=49', sourceName: '첫날한복 공식몰' }),

      // ---- 헬퍼·플래너 ----
      v({ id: 'ilyeon', kind: 'helper', name: '일연 헬퍼', region: '문의', events: ['dol'], themes: [],
        priceFrom: 250000, unit: '돌잔치 헬퍼', includes: '행사 중 아기·엄마 옷매무새와 진행 도움',
        url: 'https://ilyeon.kr/', sourceName: '일연 공식 홈페이지' })
    ],

    // 준비 가이드: 숫자는 공개 시세를 우리 말로 요약(출처: 스프링클 Q&A 2026-08, research/08)
    guide: {
      sourceName: '스프링클 돌잔치 준비 Q&A',
      sourceUrl: 'https://sprinkle.co.kr/qna',
      budgets: [
        { label: '가족 식사만', who: '10~15명', range: '100만~200만원대' },
        { label: '기본', who: '20~30명 · 돌상·스냅·의상', range: '250만~400만원대' },
        { label: '넉넉하게', who: '30~50명 · 가족 의상·헤어', range: '350만~550만원대' },
        { label: '호텔·프리미엄', who: '생화 돌상·앨범 스냅', range: '500만원대 이상' }
      ],
      items: [
        { kind: 'venue', label: '1인 식대', range: '뷔페·파티룸 5만원 안팎 · 레스토랑 5.5만~8.5만 · 호텔 8만~15만' },
        { kind: 'table', label: '돌상', range: '셀프 배송 3만~12만 · 출장 기본 20만~40만 · 생화 50만~100만+' },
        { kind: 'snap', label: '돌스냅', range: '파일형 25만~40만 · 일반 40만~60만 · 앨범·영상 70만~120만+' },
        { kind: 'hanbok', label: '한복', range: '아기 단독 대여 5만원대부터 · 가족 3인 30만원대부터' },
        { kind: 'favor', label: '답례품', range: '개당 3천~1만원' }
      ],
      timeline: [
        { when: '6개월 전', what: '날짜·예산·인원 정하고 장소 예약 (인기 호텔 주말 점심·1~2월·5월·12월은 7~12개월 전)' },
        { when: '장소 정한 직후', what: '돌스냅·돌상 같은 날짜로 예약' },
        { when: '1~2개월 전', what: '한복·헤어메이크업 예약' },
        { when: '1개월 전', what: '답례품·성장영상·초대장' },
        { when: '2주 전', what: '최종 인원·자리·진행 순서·업체 시간 확인' }
      ],
      checks: [
        '보증인원: 30명만 와도 보증 40명이면 40명 값을 내요. 예상 인원과 가까운 곳으로',
        '단독 여부: 행사 룸만 단독인지, 음식 공간까지 우리만 쓰는지 따로 물어보기',
        '포함 항목: 돌상·사회·영상·케이크가 패키지에 들었는지, 외부 돌상 반입비가 있는지',
        '인스타·카톡 업체: 예약금·환불, 설치·철거 시간, 포함 품목을 채팅으로 남겨 두기',
        '한복 대여: 신발·모자(굴레·복건)·노리개 포함인지 받을 때 대조'
      ],
      baek: [
        '백일은 집에서 셀프 백일상 + 가족 식사가 많아요 (대여 3만~9만원 + 배송비)',
        '테이블·범보의자·먹는 떡은 빠진 상품이 많아요. 주문 전에 구성 확인',
        '행사 1~3일 전 도착, 다음 날 반납 수거가 보통이에요'
      ]
    }
  };
})();
