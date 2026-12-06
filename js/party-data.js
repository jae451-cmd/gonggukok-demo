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
      // 지역별 장소(2026-12-06 aside 조사: 공식 홈페이지·네이버 플레이스 메뉴 가격만)
      v({"id": "v01-r1", "kind": "venue", "sido": "서울특별시", "name": "호텔 나루 서울 엠갤러리", "region": "서울 마포", "events": ["dol"], "themes": ["호텔", "모던", "올인원"], "priceFrom": 3900000, "priceTo": 7000000, "unit": "패키지(15~30인, 2시간 30분 대관, 30인 초과 시 1인 12만원 추가)", "includes": "연회장 대관 · 양식 코스 · 기본 돌상 · 성장영상 상영(빔프로젝터) · 무료 발렛 · 상위 패키지는 돌스냅·사회자 또는 스위트 1박 포함", "note": "390만 원은 15인 기본형, 550만 원은 30인 기본형입니다. 700만 원(30인)은 돌상·스냅·사회자를 모두 포함한 올인원입니다. 630만 원 패키지는 스위트 1박이 들어가고 사회자는 빠집니다. 추가 인원은 1인당 12만 원입니다. 세금·봉사료 포함 여부는 공식 페이지에 표기가 없어 확인이 필요합니다.", "url": "https://www.hotelnaruseoul.com/meetings-events/%EB%8F%8C%EC%9E%94%EC%B9%98", "sourceName": "호텔 나루 서울 엠갤러리 공식 홈페이지", "checkedAt": "2026-12-06"}),
      v({"id": "v02-r1", "kind": "venue", "sido": "서울특별시", "name": "머큐어 앰배서더 서울 마곡", "region": "서울 강서", "events": ["dol", "baek"], "themes": ["호텔", "모던"], "priceFrom": 1050000, "priceTo": 6600000, "unit": "패키지(식사+대관료, VAT 포함: 모아시스 10명 / 스튜디오 M1·M2 20명 / 제네시스 55명 기준)", "includes": "식사(뷔페 또는 웨스턴 코스) · 연회장 대관 · 음향 장비 · 무선인터넷 · 생수", "note": "돌상과 주류는 가격에 들어 있지 않고, 돌상은 지정 제휴업체 중 택1이 필수입니다. 모아시스는 10명 105만 원에 뷔페이고 인원 추가는 1인 10만 5천 원입니다. 스튜디오 M1·M2는 20명 260만 원(최대 45명), 제네시스는 55명 660만 원(최대 82명)이며 둘 다 코스 기준 추가는 1인 11만 원입니다. 이 가격표는 2026.12.01~2027.12.31 돌잔치에 적용되는 돌페어 계약 특전용입니다. 백일은 공식 안내에 따로 적혀 있지 않아 문의가 필요합니다.", "url": "https://www.homehmc.com/ko/mercure-seoul-magok/special-offers/event-promotions/347", "sourceName": "머큐어 서울 마곡 공식 홈페이지(2026 돌페어 안내)", "checkedAt": "2026-12-06"}),
      v({"id": "v03-r1", "kind": "venue", "sido": "서울특별시", "name": "오크우드 프리미어 코엑스 센터", "region": "서울 강남", "events": ["dol"], "themes": ["호텔", "모던", "올인원"], "priceFrom": 3100000, "priceTo": 8800000, "unit": "패키지(20·50·80인, 세금·봉사료 포함, 코스는 20인부터·뷔페는 50인부터)", "includes": "프라이빗 단독룸 · 식사(코스 또는 뷔페) · 기본 돌상과 포토테이블 · 케이크와 와인 · 노트북·빔프로젝터 · 돌잡이 사회자 · 5층 놀이방 · 발렛 1대 5시간 무료", "note": "20인 패키지는 코스만 310만 원이고 뷔페는 50인 이상부터입니다. 50인은 코스 555만 원, 뷔페 585만 원이며, 80인은 코스 840만 원, 뷔페 880만 원입니다. 한식 코스는 20인 패키지에서만 가능합니다. 공식 안내문 기간은 2026.01.01~12.31이라 2027년 돌잔치는 가격 재확인이 필요합니다. 홀은 인원에 따라 정해집니다.", "url": "https://www.homehmc.com/ko/special-offers/event-promotions/234", "sourceName": "오크우드 프리미어 코엑스 센터 공식 홈페이지(2026 돌잔치 패키지)", "checkedAt": "2026-12-06"}),
      v({"id": "v04-r1", "kind": "venue", "sido": "서울특별시", "name": "동화고옥 서울역점", "region": "서울 중구", "events": ["dol", "baek"], "themes": ["전통·한옥", "모던"], "priceFrom": 79000, "priceTo": 159000, "unit": "1인 식대(갈비 코스, 코스별 가격)", "includes": "궁중식 한우 갈비 코스 · 단독룸 이용 · 한우 생일상 서비스(무료) · 단체 코스지 제작(무료)", "note": "공식 안내상 돌잔치 룸은 단독룸 A(보증 8명, 수용 12명)와 단독룸 B(보증 20명, 수용 30명)입니다. 향연 코스 79,000원은 점심 한정입니다. 돌상과 스냅은 포함돼 있지 않아 따로 준비해야 합니다. 대관료는 공식 사이트·플레이스에 표기가 없어 확인이 필요합니다.", "url": "https://m.place.naver.com/restaurant/1181024348/menu", "sourceName": "네이버 플레이스 메뉴(동화고옥 서울역점) + 오픈(openine.com) 공식 돌잔치 룸 안내", "checkedAt": "2026-12-06"}),
      v({"id": "v05-r1", "kind": "venue", "sido": "울산광역시", "name": "롯데호텔 울산 페닌슐라(별실)", "region": "울산 남구", "events": ["dol", "baek"], "themes": ["호텔"], "priceFrom": 45000, "priceTo": 99000, "unit": "1인 뷔페 식대(성인, 봉사료·세금 포함)", "includes": "호텔 뷔페 레스토랑 · 8인~48인 규모 별실 7개 · 한식·중식·일식·양식 즉석요리와 디저트 · 와인 컬렉션", "note": "45,000원은 주중 점심, 99,000원은 주말·공휴일·금요일 저녁입니다. 어린이(4~12세)는 26,000~49,000원입니다. 돌잔치 전용 패키지와 별실 이용 조건은 공식 페이지에 없어 전화로 확인해야 합니다.", "url": "https://www.lottehotel.com/ulsan-hotel/ko/dining/restaurant-peninsula", "sourceName": "롯데호텔 울산 공식 홈페이지(페닌슐라 요금 안내)", "checkedAt": "2026-12-06"}),
      v({"id": "v06-r1", "kind": "venue", "sido": "울산광역시", "name": "호텔현대 바이 라한 울산 더플레이트(별실)", "region": "울산 동구", "events": ["dol", "baek"], "themes": ["호텔"], "priceFrom": 90000, "priceTo": null, "unit": "1인 석식 뷔페(성인)", "includes": "뷔페와 단품 반상차림 레스토랑 · 소규모 가족행사용 별실 3개 · 총 164석", "note": "석식은 금~일요일 17:30~21:20만 운영하고, 소인(48개월~초등학생)은 45,000원입니다. 석식 뷔페는 운영 형태가 바뀔 수 있습니다. 별실 대관료, 보증인원, 돌잔치 전용 구성은 공개돼 있지 않아 전화(052-250-6047~8) 확인이 필요합니다.", "url": "https://www.lahanhotels.com/ulsan/ko/dining/thePlate.do", "sourceName": "호텔현대 바이 라한 울산 공식 홈페이지(더플레이트)", "checkedAt": "2026-12-06"}),
      v({"id": "v07-r1", "kind": "venue", "sido": "울산광역시", "name": "해든쿠킹", "region": "울산 중구", "events": ["dol", "baek"], "themes": ["모던"], "priceFrom": 50000, "priceTo": null, "unit": "돌잔치 코스요리(플레이스 메뉴 표기, 인원 기준 미표기)", "includes": "돌잔치 코스요리 · 박스 케이터링 메뉴(35,000원)", "note": "플레이스에 인원 단위, 보증인원, 대관료, 돌상 구성이 없습니다. 50,000원이 1인 기준인지 확인해야 합니다. 최신 조건은 업체에 직접 문의하세요.", "url": "https://m.place.naver.com/restaurant/1824660587/menu/list", "sourceName": "네이버 플레이스 메뉴(해든쿠킹)", "checkedAt": "2026-12-06"}),
      v({"id": "v08-r1", "kind": "venue", "sido": "울산광역시", "name": "더파티 울산신선도원점", "region": "울산 북구", "events": ["dol", "baek"], "themes": ["가성비"], "priceFrom": 39000, "priceTo": 56000, "unit": "1인 뷔페 식대(성인)", "includes": "뷔페 식사 · 성인·초등·미취학(36개월 이상) 요금 구분", "note": "주중 점심 39,000원, 주중 저녁 46,000원, 주말·공휴일은 56,000원입니다. 초등학생은 30,000원, 36개월 이상 미취학은 20,000원입니다. 돌상 패키지, 가족룸 보증인원, 대관 조건은 플레이스에서 확인하지 못했습니다. 메뉴 업데이트는 26.11.16입니다.", "url": "https://m.place.naver.com/restaurant/1617550549/menu/list", "sourceName": "네이버 플레이스 메뉴(더파티 울산신선도원점)", "checkedAt": "2026-12-06"}),
      v({"id": "v09-r1", "kind": "venue", "sido": "울산광역시", "name": "도동산방", "region": "울산 울주군", "events": ["dol", "baek"], "themes": ["전통·한옥"], "priceFrom": 33000, "priceTo": 110000, "unit": "1인 한정식 식대(대인)", "includes": "한정식 코스(평일 수라 33,000원 · 주말 단오 55,000원 · 방자 77,000원 · 궁중 110,000원, 궁중은 사전예약) · 어린이 메뉴 15,000원 · 돌상차림 250,000원", "note": "플레이스 메뉴에서 돌상차림 250,000원은 별도 항목으로 확인했습니다. 룸별 보증인원, 대관료, 스냅·한복 연계 조건은 공개돼 있지 않아 확인이 필요합니다. 메뉴 업데이트는 26.05.09입니다.", "url": "https://m.place.naver.com/restaurant/12867896/menu/list", "sourceName": "네이버 플레이스 메뉴(도동산방)", "checkedAt": "2026-12-06"}),
      v({"id": "v10-r1", "kind": "venue", "sido": "울산광역시", "name": "일월의정원", "region": "울산 울주군", "events": ["dol"], "themes": ["자연광", "가성비"], "priceFrom": 44000, "priceTo": null, "unit": "1인 일월한정식(토·일 12~20:30 예약제)", "includes": "한정식 코스 · 단독룸 공간", "note": "플레이스 메뉴에는 일월한정식 44,000원만 있습니다. 룸별 보증인원, 대관료, 돌상 조건은 공개돼 있지 않습니다. 메뉴 업데이트는 26.01.04이며 주말 예약제입니다.", "url": "https://m.place.naver.com/restaurant/1391329941/menu/list", "sourceName": "네이버 플레이스 메뉴(일월의정원)", "checkedAt": "2026-12-06"}),
      v({"id": "v11-r1", "kind": "venue", "sido": "경상북도", "name": "디어파티스튜디오 포항본점", "region": "경북 포항", "events": ["dol"], "themes": ["올인원", "모던"], "priceFrom": 490000, "priceTo": null, "unit": "소규모 돌잔치 기본 이용료(플레이스 가격표 기준)", "includes": "소규모 돌잔치 진행용 파티룸 대여 · 돌잔치 전용 가격표 항목", "note": "가격표에는 총액만 있고 세부 구성이 없습니다. 식사 코스와 케이크·의상 같은 옵션이 별도인지 확인하세요. 같은 가격표의 상견례는 무료, 일반 파티 대여는 1시간 50,000원입니다. 이 업체는 오천읍에 있습니다.", "url": "https://m.place.naver.com/place/1242896363/home", "sourceName": "네이버 플레이스(가격표)", "checkedAt": "2026-12-06"}),
      v({"id": "v12-r1", "kind": "venue", "sido": "경상북도", "name": "힐튼 경주", "region": "경북 경주", "events": ["dol"], "themes": ["호텔"], "priceFrom": 4000000, "priceTo": null, "unit": "돌잔치 패키지 1건(50명부터, 초과 1인당 65,000원 추가)", "includes": "호텔 뷔페 식사 · 테이블당 맥주 2병·음료 4잔 · 돌상·돌잡이·소품 · 사회자 · 포토테이블 · 3단 케이크(생케이크 1단+모형 2단) · 현수막", "note": "최소 50명 기준이라 소규모에는 맞지 않습니다. 프로모션 기간이 2026.12.31까지로 표기돼 있어 내년 이후 가격은 다시 확인해야 합니다. 예약 문의 전화는 공식 페이지에 있습니다.", "url": "https://www.hiltongyeongju.co.kr/html/07_specialoffer/02.php?category_idx=7&idx=549&keyword&mode=read&pagenum=0&search_select", "sourceName": "힐튼 경주 공식 홈페이지(스페셜오퍼)", "checkedAt": "2026-12-06"}),
      v({"id": "v13-r1", "kind": "venue", "sido": "경상북도", "name": "더펠리즈", "region": "경북 구미", "events": ["dol", "baek"], "themes": [], "priceFrom": 42000, "priceTo": 45000, "unit": "상설 뷔페 1인 식대(평일 저녁 42,000원, 주말·공휴일 45,000원)", "includes": "프리미엄 뷔페 식사(상설 뷔페는 공용 룸에서 이용)", "note": "플레이스에는 식사 요금만 나와 있어 돌잔치 행사 구성(돌상·MC 등)과 연회장별 보증인원, 대인·소인 요금은 직접 확인해야 합니다. 평일 저녁 요금은 단체 행사 진행 때만 유동적으로 운영된다고 적혀 있습니다.", "url": "https://m.place.naver.com/restaurant/1879452732/menu/list", "sourceName": "네이버 플레이스(메뉴)", "checkedAt": "2026-12-06"}),
      v({"id": "v14-r1", "kind": "venue", "sido": "경상북도", "name": "청담명가", "region": "경북 안동", "events": ["dol", "baek"], "themes": [], "priceFrom": 58000, "priceTo": 104000, "unit": "1인 코스(점심 정식 58,000원부터, 저녁 코스는 한우 구성에 따라 88,000~104,000원)", "includes": "한정식 코스(편백나무찜·약선구절판전골·스키야키 중 선택) · 점심 정식/저녁 코스 구분 · 단독 룸 식사", "note": "플레이스 메뉴에 돌잔치 전문 업체 상차림 대행(돌상 대여) 연결 항목이 있습니다. 룸 대관료와 보증인원은 메뉴에 없습니다. 돌상은 별도 업체 비용으로 보입니다.", "url": "https://m.place.naver.com/restaurant/1508608502/menu/list", "sourceName": "네이버 플레이스(메뉴)", "checkedAt": "2026-12-06"}),
      v({"id": "v15-r1", "kind": "venue", "sido": "경상북도", "name": "더반", "region": "경북 경산", "events": ["dol", "baek"], "themes": ["가성비"], "priceFrom": 22000, "priceTo": 50000, "unit": "1인 한정식 코스(대추한정식 22,000원, 행복상 39,000원, 명품상 50,000원)", "includes": "경산 로컬푸드 한정식 · 생일잔치용 행복상(소불고기+활전복 해물전골) · 코스별 구성 선택", "note": "메뉴에 돌잔치 전용 패키지는 없고, 행복상은 생일잔치용으로 안내돼 있습니다. 돌상 세팅, 룸 사용, 인원 조건은 직접 확인이 필요합니다.", "url": "https://m.place.naver.com/restaurant/15167715/menu/list", "sourceName": "네이버 플레이스(메뉴)", "checkedAt": "2026-12-06"}),
      v({"id": "v16-r1", "kind": "venue", "sido": "경상북도", "name": "모두의 별장, 밑줄", "region": "경북 영주", "events": ["dol", "baek"], "themes": [], "priceFrom": 80000, "priceTo": 100000, "unit": "공간 대관(평일 80,000원, 주말·공휴일 100,000원, 1시간 추가 10,000원)", "includes": "실내 13평 감성 파티룸 · 마당 50평 · 주차 가능 · 소규모 파티·백일 촬영·돌잔치 이용 안내", "note": "기본 이용시간이 표기돼 있지 않습니다. 예약 상품 가격이 시간당 20,000~25,000원이라 4시간 기준으로 보이지만, 이는 추정이니 확인하세요. 음식과 돌상은 포함되지 않아 별도 준비가 필요합니다. 12개월 이하 아기는 무료입장입니다.", "url": "https://m.place.naver.com/place/1180905885/home", "sourceName": "네이버 플레이스(가격표·예약 안내)", "checkedAt": "2026-12-06"}),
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
