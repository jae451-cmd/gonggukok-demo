/* 공구콕 핵심 계산 (화면과 무관한 순수 함수). 브라우저에서는 window.JK, node 테스트에서는 module.exports. */
(function (root) {
  const BANDS = [
    { id: 'pre', label: '임신·출산준비', min: -Infinity, max: -1 },
    { id: '0-3', label: '0~3개월', min: 0, max: 3 },
    { id: '4-6', label: '4~6개월', min: 4, max: 6 },
    { id: '7-12', label: '7~12개월', min: 7, max: 12 },
    { id: '13-24', label: '13~24개월', min: 13, max: 24 },
    { id: '25-36', label: '25~36개월', min: 25, max: 36 }
  ];
  const CATS = ['수유·이유식', '수면', '위생·목욕', '외출·카시트', '발달·장난감', '엄마템'];
  const STRONG_SAVE_PCT = 5; // 이 % 이상 저렴할 때만 빨간 강조

  /* ---- 날짜 ---- */
  function parseDate(s) {
    const m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  // 월말 보정: 1/31 + 1개월 = 2/28(29)
  function addMonths(d, n) {
    const y = d.getFullYear(), m = d.getMonth() + n;
    const last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(d.getDate(), last));
  }
  function daysBetween(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
  function ymd(d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }

  // 만 개월수. 생일이 미래면 -1 (출산 전)
  function ageMonths(birth, now) {
    if (birth > now) return -1;
    let m = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
    if (addMonths(birth, m) > now) m--;
    return m;
  }
  function bandOf(months) {
    return BANDS.find((b) => months >= b.min && months <= b.max) || BANDS[BANDS.length - 1];
  }
  // 시트의 "4~6, 7~12" / "4～6개월" / "임신·출산준비" → ['4-6','7-12'] / ['pre']
  function bandIds(text) {
    return String(text || '').split(/[,/、，]/)
      .map((t) => t.replace(/\s|개월/g, '').replace(/[~～∼〜\-–]/g, '-'))
      .filter(Boolean)
      .map((t) => (/임신|출산/.test(t) ? 'pre' : t));
  }

  /* ---- 공구 상태 ---- */
  // 끝난 공구는 null. tags는 여러 개 가능(오늘 오픈 + 내일 마감).
  function dealStatus(d, now) {
    const open = parseDate(d.openDate), close = parseDate(d.closeDate);
    if (!open || !close || now > close) return null;
    if (now < open) {
      const n = daysBetween(open, now);
      return { phase: 'soon', tags: [{ key: 'soon', label: n === 1 ? '내일 오픈' : `D-${n} 오픈` }], order: 2 + n / 100, calDate: open, calWord: '오픈' };
    }
    const tags = [];
    const left = daysBetween(close, now);
    if (+open === +now) tags.push({ key: 'open', label: '오늘 오픈' });
    if (left <= 1) tags.push({ key: 'closing', label: left === 0 ? '오늘 마감' : '내일 마감' });
    if (!tags.length) tags.push({ key: 'live', label: `진행 중 · ${left}일 남음` });
    const order = left <= 1 ? 0 : +open === +now ? 0.5 : 1 + left / 100;
    return { phase: 'live', tags, order, calDate: close, calWord: '마감' };
  }

  /* ---- 최저가 비교 ---- */
  // 공구가가 최저가보다 쌀 때만 결과를 돌려준다. strong = 크게 저렴(빨간 강조)
  function savings(d) {
    const p = Number(d.price), best = otherPrices(d)[0], low = best ? best.price : 0;
    if (!(p > 0) || !(low > 0) || low <= p) return null;
    const diff = low - p, pct = Math.round((diff / low) * 100);
    return { diff, pct, low, strong: pct >= STRONG_SAVE_PCT, source: best.source, checkedAt: parseDate(d.lowestCheckedAt) };
  }
  // 셀러가 캡션에 적은 정가 대비 할인(최저가 비교와 따로). 정가가 공구가보다 클 때만
  function listOff(d) {
    const p = Number(d.price), l = Number(d.listPrice);
    return p > 0 && l > p ? { list: l, pct: Math.round(((l - p) / l) * 100) } : null;
  }
  // 앱에서 '공구 보러 가기'가 열 주소: 구매 링크(https)가 있으면 그것, 없으면 인스타 글
  function buyLink(d) { return /^https:\/\//.test(String(d.buyUrl || '')) ? d.buyUrl : d.link; }
  // 인스타 게시물·릴스 링크 → 공식 임베드 주소. 시트 링크를 그대로 iframe에 넣지 않으려고 코드만 뽑아 다시 만든다
  function igEmbed(link) {
    const m = /^https:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]+)\/?(?:[?#]\S*)?$/.exec(String(link || '').trim());
    return m ? `https://www.instagram.com/${m[1].startsWith('reel') ? 'reel' : 'p'}/${m[2]}/embed/` : '';
  }
  // 시트 "가격 비교" 칸: "네이버쇼핑 24,500 https://… | 쿠팡 23900원 | 인스타 @셀러 22000" (줄바꿈도 됨)
  function parsePrices(text) {
    return String(text || '').split(/[|\n]/).map((part) => {
      const m = part.trim().match(/^(.+?)\s+([\d,]+)\s*원?\s*(https?:\/\/\S+)?$/);
      const price = m ? Number(m[2].replace(/,/g, '')) : 0;
      return price > 0 ? { source: m[1].trim(), price, url: m[3] || '' } : null;
    }).filter(Boolean);
  }
  // 다른 곳 가격들(싼 순). "가격 비교" 칸이 비었으면 예전 최저가 한 칸을 쓴다
  function otherPrices(d) {
    const list = parsePrices(d.prices);
    if (!list.length && Number(d.lowestPrice) > 0) list.push({ source: d.lowestSource || '인터넷', price: Number(d.lowestPrice), url: '' });
    return list.sort((a, b) => a.price - b.price);
  }
  // 한눈에 비교: 이 공구 포함 전체 순위. isLowest = 이 공구가 제일 싸거나 같음
  function priceCompare(d) {
    const p = Number(d.price), others = otherPrices(d);
    if (!(p > 0) || !others.length) return null;
    const rows = [{ source: '이 공구', price: p, url: d.link || '', self: true }, ...others].sort((a, b) => a.price - b.price || (b.self ? 1 : 0) - (a.self ? 1 : 0));
    const cheapest = others[0], isLowest = p <= cheapest.price;
    return { rows, isLowest, gap: Math.abs(cheapest.price - p), cheapest, rank: rows.findIndex((r) => r.self) + 1, checkedAt: parseDate(d.lowestCheckedAt) };
  }

  /* ---- 검진·접종 시기 (생일 기준) ---- */
  // "14일" / "4개월" → 날짜. 끝(to)은 그 기간의 마지막 날: "6개월" → 7개월 되기 전날
  function parseSpan(s) { const m = String(s || '').match(/(\d+)\s*(일|개월)/); return m ? { n: +m[1], unit: m[2] } : null; }
  function windowOf(info, birth, now) {
    const f = parseSpan(info.windowFrom), t = parseSpan(info.windowTo);
    if (!f || !t || !birth) return null;
    const start = f.unit === '일' ? addDays(birth, f.n) : addMonths(birth, f.n);
    const end = t.unit === '일' ? addDays(birth, t.n) : addDays(addMonths(birth, t.n + 1), -1);
    let phase, label;
    if (now < start) { phase = 'before'; label = `${md(start)}부터 받을 수 있어요 · D-${daysBetween(start, now)}`; }
    else if (now <= end) { const left = daysBetween(end, now); phase = 'now'; label = left === 0 ? '오늘이 마지막 날이에요' : `지금 받을 시기예요 · ${md(end)}까지 (${left}일 남음)`; }
    else { phase = 'after'; label = `기간이 지났어요 (${md(start)}~${md(end)})`; }
    return { start, end, phase, label };
  }

  /* ---- 캘린더 ---- */
  // ev: { uid, title, details, start(Date), endExclusive(Date) }
  function gcalUrl(ev) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=' + encodeURIComponent(ev.title)
      + '&dates=' + ymd(ev.start) + '/' + ymd(ev.endExclusive)
      + '&details=' + encodeURIComponent(ev.details);
  }
  function icsText(ev, now) {
    const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
    const stamp = (now || new Date()).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jigeumkok//KO', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:${e(ev.uid)}@jigeumkok`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(ev.start)}`, `DTEND;VALUE=DATE:${ymd(ev.endExclusive)}`,
      `SUMMARY:${e(ev.title)}`, `DESCRIPTION:${e(ev.details)}`,
      'BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${e(ev.title)}`, 'END:VALARM', // 첫날 아침 9시
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
  }
  function dealEvent(d, st) {
    return {
      uid: `${d.id}-${st.calWord}`,
      title: `[공구콕] ${st.calWord}: ${d.product}`,
      details: `공구 기간 ${d.openDate} ~ ${d.closeDate}\n공구가 ${Number(d.price).toLocaleString('ko-KR')}원\n${d.link || ''}\n\n날짜가 바뀔 수 있어요. 공구콕에서 다시 확인하세요.`,
      start: st.calDate, endExclusive: addDays(st.calDate, 1)
    };
  }

  /* ---- 일정 탭: 날짜별 오픈·마감 ---- */
  function agenda(deals, now, days) {
    const out = [];
    deals.forEach((d) => {
      const open = parseDate(d.openDate), close = parseDate(d.closeDate);
      if (!open || !close || now > close) return;
      [['오픈', open], ['마감', close]].forEach(([kind, date]) => {
        const n = daysBetween(date, now);
        if (n >= 0 && n < days) out.push({ kind, date, d });
      });
    });
    return out.sort((a, b) => a.date - b.date || (a.kind === '마감' ? -1 : 1));
  }

  /* ---- 공구 검색 ---- */
  // 띄어쓰기·대소문자 무시. 여러 단어면 모두 들어간 것만. 상품·카테고리·셀러·개월에서 찾음
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s·.,\-_/]/g, '');
  function searchDeals(deals, query, now) {
    const words = String(query || '').trim().split(/\s+/).map(norm).filter(Boolean);
    if (!words.length) return [];
    return deals
      .map((d) => ({ d, st: dealStatus(d, now) }))
      .filter(({ d, st }) => {
        if (!st) return false;
        const hay = norm([d.product, d.category, d.seller, d.bands, bandIds(d.bands).map((id) => (BANDS.find((b) => b.id === id) || {}).label).join(' ')].join(' '));
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => a.st.order - b.st.order);
  }

  /* ---- 셀러 제보 검사 ---- */
  // 문제가 있으면 { field, msg }, 없으면 null
  function checkReport(r) {
    const need = [['seller', '셀러 인스타 아이디를 적어 주세요.'], ['product', '상품 이름을 적어 주세요.'],
      ['openDate', '오픈일을 골라 주세요.'], ['closeDate', '마감일을 골라 주세요.'], ['link', '공구 게시물 링크를 적어 주세요.']];
    for (const [f, msg] of need) if (!String(r[f] || '').trim()) return { field: f, msg };
    if (!/^https?:\/\/\S+$/i.test(String(r.link).trim())) return { field: 'link', msg: '링크는 https:// 로 시작하는 주소로 적어 주세요.' };
    const o = parseDate(r.openDate), c = parseDate(r.closeDate);
    if (!o || !c) return { field: 'openDate', msg: '날짜를 다시 골라 주세요.' };
    if (c < o) return { field: 'closeDate', msg: '마감일이 오픈일보다 빨라요.' };
    if (r.price && !(Number(String(r.price).replace(/[^\d]/g, '')) > 0)) return { field: 'price', msg: '공구가는 숫자로 적어 주세요.' };
    if (String(r.contact || '').trim() && !r.agree) return { field: 'agree', msg: '연락처를 남기려면 개인정보 수집·이용에 동의해 주세요.' };
    return null;
  }

  // 셀러 라방 직접 등록. Code.gs liveReportError_와 같은 규칙
  function checkLive(r) {
    const need = [['brand', '브랜드·스토어 이름을 적어 주세요.'], ['title', '방송 제목을 적어 주세요.'], ['start', '시작 날짜·시간을 골라 주세요.'], ['url', '방송 페이지 링크를 적어 주세요.']];
    for (const [f, msg] of need) if (!String(r[f] || '').trim()) return { field: f, msg };
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(r.start)) return { field: 'start', msg: '시작 날짜·시간을 다시 골라 주세요.' };
    if (!/^https:\/\/\S+$/i.test(String(r.url).trim())) return { field: 'url', msg: '링크는 https:// 로 시작하는 주소로 적어 주세요.' };
    if (r.price && !(Number(String(r.price).replace(/[^\d]/g, '')) > 0)) return { field: 'price', msg: '방송가는 숫자로 적어 주세요.' };
    if (String(r.contact || '').trim() && !r.agree) return { field: 'agree', msg: '연락처를 남기려면 개인정보 수집·이용에 동의해 주세요.' };
    return null;
  }

  // 소모품·이유식(6차). 숫자 입력: 빈칸·NaN·무한대·음수 거부, 0은 allowZero일 때만
  function inputNumber(value, allowZero = false) {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && (allowZero ? number >= 0 : number > 0) ? number : null;
  }
  // 산 날·양·하루 사용량 → 남은 양·남은 날(내림)·떨어지는 날. 미래 날짜·잘못된 값은 null
  function supplyDaysLeft(record, today) {
    const quantity = inputNumber(record.quantity, true), daily = inputNumber(record.daily), bought = parseDate(record.boughtAt);
    if (quantity === null || daily === null || !bought || bought > today) return null;
    const remaining = Math.max(0, quantity - daily * daysBetween(today, bought));
    const days = Math.floor(remaining / daily);
    if (!Number.isFinite(days) || !Number.isFinite(remaining)) return null;
    const empty = addDays(today, days); if (Number.isNaN(empty.getTime())) return null;
    return { remaining, days, emptyDate: iso(empty),
      ratio: Math.min(1, remaining / (inputNumber(record.purchaseQuantity) || quantity || 1)),
      status: days <= 3 ? 'urgent' : days <= 7 ? 'soon' : 'plenty' };
  }
  // n배죽 = 쌀 1 : 물 n (무게). mode 'total' = 만들 양, 'rice' = 가진 쌀 양
  function porridgeCalc(mode, ratioValue, amountValue) {
    const ratio = inputNumber(ratioValue), amount = inputNumber(amountValue);
    if (!ratio || !amount || !['total', 'rice'].includes(mode)) return null;
    const rice = mode === 'total' ? amount / (1 + ratio) : amount, water = rice * ratio, total = rice + water;
    if (![rice, water, total].every(Number.isFinite)) return null;
    return { rice: Number(rice.toFixed(1)), water: Number(water.toFixed(1)), total: Number(total.toFixed(1)) };
  }

  /* ---- 이번 주말 우리 동네 ---- */
  // 다가오는 토·일. 토·일에 보면 그 주말
  function weekendOf(now) {
    const d = startOfDay(now), day = d.getDay(), sat = addDays(d, day === 0 ? -1 : 6 - day);
    return { sat, sun: addDays(sat, 1) };
  }
  // 시·도는 꼭, 구는 골랐을 때만 맞춤(구 없는 항목 = 시 전체). 개월·기간이 이번 주말과 겹치는 것만. 구 맞춤 먼저
  function weekendPicks(items, region, months, now) {
    if (!region || !region.sido || months < 0) return [];
    const { sat, sun } = weekendOf(now);
    return items.filter((p) => p.sido === region.sido && (!region.gu || !p.gu || p.gu === region.gu)
      && (p.minMonths == null || months >= p.minMonths) && (p.maxMonths == null || months <= p.maxMonths)
      && (!p.from || parseDate(p.from) <= sun) && (!p.to || parseDate(p.to) >= sat))
      .sort((a, b) => !a.gu - !b.gu);
  }

  /* ---- 받을 돈 달력: 지원금 신청·사용 기한 (money-data.js의 rule) ---- */
  // birth = 생일(태어난 뒤) 또는 예정일(태어나기 전). 예정일은 바뀌니 태어나기 전엔 날짜를 세지 않는다(산모·신생아 시작일만 예외).
  // phase: now(지금 할 것, left=남은 날) / pre(태어나면) / before(아직) / late(늦었지만 지금 신청 가능) / over(지남) / info(날짜 없음)
  function moneyStatus(item, birth, now) {
    const dot = (d) => `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    const born = !!birth && birth <= now, rule = item.rule;
    const due = (end, word) => { const left = daysBetween(end, now); return { phase: 'now', end, left, label: left === 0 ? `오늘까지 ${word}` : `${dot(end)}까지 ${word} · D-${left}` }; };
    if (!birth || rule === 'info') return { phase: 'info', label: item.when || '' };
    if (rule === 'apply60') { // 출생일 포함 60일 = 생일 + 59일까지. 넘겨도 신청한 달부터는 받음
      if (!born) return { phase: 'pre', label: '태어나면 60일 안에 신청' };
      const end = addDays(birth, 59);
      if (now <= end) return due(end, '신청');
      if (item.untilMonths && ageMonths(birth, now) >= item.untilMonths) return { phase: 'over', label: `받는 기간(${item.untilMonths}개월 전까지)이 끝났어요` };
      return { phase: 'late', label: '60일이 지났어요 · 지금 신청하면 이번 달부터 받아요' };
    }
    if (rule === 'use2y') { // 생년월일로부터 2년 안에 신청·사용 (2025-03-15생 → 2027-03-14)
      if (!born) return { phase: 'pre', label: '출생신고 때 같이 신청' };
      const end = addDays(addMonths(birth, 24), -1);
      return now <= end ? due(end, '신청·사용') : { phase: 'over', label: '사용 기한(2년)이 지났어요' };
    }
    if (rule === 'mother30') { // 예정일 40일 전 ~ 출산일 + 30일
      if (!born) {
        const start = addDays(birth, -40);
        return now < start ? { phase: 'before', start, label: `${md(start)}부터 신청 가능 · D-${daysBetween(start, now)} (예정일 40일 전)` }
          : { phase: 'now', left: null, label: '지금 신청할 수 있어요 · 출산 후 30일까지' };
      }
      const end = addDays(birth, 30);
      return now <= end ? due(end, '신청') : { phase: 'over', label: '신청 기간(출산 후 30일)이 지났어요' };
    }
    if (rule === 'card2y') { // 출산일(출산 전에 신청했다면 예정일)부터 2년 → 정확한 날은 몰라서 달까지만
      if (!born) return { phase: 'now', left: null, label: '임신 중에 신청 · 출산 후 2년까지 사용' };
      const end = addMonths(birth, 24);
      return now < end ? { phase: 'now', left: null, end, label: `${end.getFullYear()}년 ${end.getMonth() + 1}월쯤까지 사용 (출산 전에 신청했다면 예정일 기준)` }
        : { phase: 'over', label: '사용 기간(2년)이 지났을 수 있어요' };
    }
    return { phase: 'info', label: '' };
  }

  /* ---- 받을 돈 계산기 (money-data.js의 calc) ---- */
  // 육아휴직 급여 k개월째(1부터) 금액. special = 부모 모두 특례(6+6)가 적용되는 개월 수, single = 한부모 특례
  function leavePay(wage, months, special, single, L) {
    const out = [];
    for (let k = 1; k <= months; k++) {
      const [rate, cap] = k <= special ? [1, L.special[k - 1]] : k <= 3 ? [1, single ? L.singleCap13 : L.cap13] : k <= 6 ? [1, L.cap46] : [L.rate7, L.cap7];
      out.push(Math.max(L.floor, Math.min(cap, Math.round((wage || 0) * rate))));
    }
    return out;
  }
  // 생후 개월별(0부터) 받을 돈. p = { order, child(월 아동수당 원), daycareFrom(개월|null), single, mom:{wage,months,start}, dad:{...} }
  function benefitPlan(p, C) {
    const L = C.leave, max = (p.single || (p.mom.months >= 3 && p.dad.months >= 3)) ? L.extMonths : L.maxMonths;
    const mom = { ...p.mom, months: Math.min(max, Math.max(0, p.mom.months | 0)), start: Math.max(0, p.mom.start | 0) };
    const dad = p.single ? { wage: 0, months: 0, start: 0 } : { ...p.dad, months: Math.min(max, Math.max(0, p.dad.months | 0)), start: Math.max(0, p.dad.start | 0) };
    const special = !p.single && mom.months && dad.months && mom.start < 18 && dad.start < 18 ? Math.min(mom.months, dad.months, 6) : 0;
    const momPay = leavePay(mom.wage, mom.months, special, p.single, L), dadPay = leavePay(dad.wage, dad.months, special, false, L);
    const Q = p.quit && p.quit.days ? p.quit : null, qs = Q ? Math.max(0, Q.start | 0) : 0, qm = Q ? Math.ceil(Q.days / 30) : 0; // 실업급여: 퇴사 시점부터 30일씩
    const len = Math.max(24, mom.start + mom.months, dad.start + dad.months, qs + qm);
    const care = (m) => p.daycareFrom != null && p.daycareFrom !== '' && m >= Number(p.daycareFrom);
    const rows = Array.from({ length: len }, (_, m) => ({
      m,
      mom: momPay[m - mom.start] || 0,
      dad: dadPay[m - dad.start] || 0,
      parent: m < 12 ? (care(m) ? C.parent0Daycare : C.parent0) : m < 24 ? (care(m) ? C.parent1Daycare : C.parent1) : 0,
      child: p.child || 0,
      voucher: m === 0 ? C.firstmeet[p.order >= 2 ? 1 : 0] : 0,
      quit: Q && m >= qs && m < qs + qm ? Q.perDay * Math.min(30, Q.days - 30 * (m - qs)) : 0
    }));
    rows.forEach((r) => { r.total = r.mom + r.dad + r.parent + r.child + r.voucher + r.quit; });
    const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    return { rows, special, max, mom, dad, totals: { mom: sum('mom'), dad: sum('dad'), parent: sum('parent'), child: sum('child'), voucher: sum('voucher'), quit: sum('quit'), all: sum('total') } };
  }

  // 실업급여(구직급여): 월급 → 하루 금액(월급÷30×60%, 상·하한) × 소정급여일수. 평균임금은 퇴직 전 3개월 총액 기준이라 월급은 야근·상여 포함 평균으로 받음
  function jobseekPay(wage, band, over50, J) {
    if (!(wage > 0)) return { perDay: 0, days: 0, total: 0 };
    const perDay = Math.round(Math.max(J.floorDay, Math.min(J.capDay, wage / 30 * J.rate)));
    const days = J.days[over50 ? 1 : 0][Math.min(4, Math.max(0, band | 0))];
    return { perDay, days, total: perDay * days };
  }

  /* ---- 신청 길잡이 날짜 (guide-data.js의 when) ---- */
  // 태어나기 전(birth = 예정일)엔 바뀌는 날짜라 세지 않음(산모·신생아 시작일만). leaveStart = 육아휴직 시작 생후 개월(계산기에 저장한 값)
  function guideDue(when, birth, now, leaveStart) {
    if (!birth) return null;
    const born = birth <= now;
    if (when === 'mother30') return born ? { end: addDays(birth, 30) } : { start: addDays(birth, -40), end: addDays(birth, 30) };
    if (!born) return null;
    if (when === 'birth30') return { end: addDays(addMonths(birth, 1), -1) };
    if (when === 'birth60') return { end: addDays(birth, 59) };
    if (leaveStart == null || leaveStart === '') return null;
    const ls = addMonths(birth, Number(leaveStart));
    if (when === 'leave30') return { end: addDays(ls, -30), leaveStart: ls };
    if (when === 'leavePay') return { start: addMonths(ls, 1), leaveStart: ls };
    return null;
  }

  const api = { searchDeals, checkReport, checkLive, BANDS, CATS, STRONG_SAVE_PCT, parseDate, startOfDay, addDays, addMonths, daysBetween, ymd, iso, md,
    igEmbed, listOff, buyLink, ageMonths, bandOf, bandIds, dealStatus, savings, parsePrices, priceCompare, parseSpan, windowOf, gcalUrl, icsText, dealEvent, agenda,
    inputNumber, supplyDaysLeft, porridgeCalc, weekendOf, weekendPicks, moneyStatus, leavePay, benefitPlan, jobseekPay, guideDue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JK = api;
})(typeof window !== 'undefined' ? window : this);
