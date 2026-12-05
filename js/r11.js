/* 11차: 이 폰 안에서 쓰는 화면과 준비 기록 */
function checkedDate(date) { return `${date.getMonth() + 1}월 ${date.getDate()}일`; }
let partyEvent = null, partyKind = '', partyThemes = [], partyPrice = '';
const PARTY_SYMBOLS = { venue: '⌂', table: '✿', snap: '▣', hanbok: '◇', helper: '✧' };
function partyTier(v) {
  if (v.priceFrom == null) return '문의';
  const tier = PARTY_DATA.tiers[v.kind];
  return v.priceFrom < tier.cheap ? '실속' : v.priceFrom >= tier.premium ? '프리미엄' : '보통';
}
function partyResults() {
  return PARTY_DATA.vendors.filter((v) => v.events.includes(partyEvent) && (!partyKind || v.kind === partyKind) && (!partyThemes.length || partyThemes.some((t) => v.themes.includes(t))) && (!partyPrice || partyTier(v) === partyPrice));
}
function setupR11() {
  $('morningCard').after(Object.assign(document.createElement('div'), { id: 'homeSwitch', className: 'r11-segments' }));
  $('homeDashboard').after(Object.assign(document.createElement('div'), { id: 'homeCare' }));
  $('homeDashboard').prepend($('homeCatSection'));
  $('homeRankSection').after($('homeStoriesSection'));
  $('homeCare').append($('babyHero'), $('dailyCheck'), $('homeSupplyUrgent'), $('homeSupplyDeals'), $('morningTip'));
  $('homeCare').insertAdjacentHTML('beforeend', '<div id="careHomeLink"></div><div id="partyHomeLink"></div>');
  $('homeHeroSection').querySelector('.sec-head').insertAdjacentHTML('beforeend', '<button type="button" class="sec-more" data-tab="agenda">전체 일정 →</button>');
  document.querySelector('main').insertAdjacentHTML('beforeend', '<section class="tab" id="tab-party" hidden><button type="button" class="link-btn back-link" data-tab="tools">← 육아 도우미</button><div id="partyContent"></div></section>');
  const toggle = '<button type="button" class="text-toggle" data-only-lowest>최저가인 공구만</button>';
  $('homeDeals').querySelector('.list-tools').insertAdjacentHTML('beforeend', toggle);
  $('searchHint').insertAdjacentHTML('beforebegin', toggle);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-home-pane],[data-only-lowest],[data-party-event],[data-party-kind],[data-party-theme],[data-party-price],[data-party-reset],[data-party-save]');
    if (!b) return;
    if (b.hasAttribute('data-home-pane')) { state.homeView = b.dataset.homePane; homeView = 'dashboard'; save(); renderHome(); return; }
    if (b.hasAttribute('data-only-lowest')) { state.onlyLowest = !state.onlyLowest; save(); syncLowestButtons(); if (tab === 'search') renderSearch(); else renderHome(); return; }
    if (b.dataset.partyEvent) partyEvent = b.dataset.partyEvent;
    if (b.hasAttribute('data-party-kind')) partyKind = partyKind === b.dataset.partyKind ? '' : b.dataset.partyKind;
    if (b.dataset.partyTheme) { const t = b.dataset.partyTheme; partyThemes = partyThemes.includes(t) ? partyThemes.filter((x) => x !== t) : [...partyThemes, t]; }
    if (b.dataset.partyPrice) partyPrice = partyPrice === b.dataset.partyPrice ? '' : b.dataset.partyPrice;
    if (b.hasAttribute('data-party-reset')) { partyKind = ''; partyThemes = []; partyPrice = ''; }
    if (b.dataset.partySave) { const id = b.dataset.partySave; state.partySaved = (state.partySaved || []).includes(id) ? state.partySaved.filter((x) => x !== id) : [...(state.partySaved || []), id]; if (!save().ok) toast('저장 공간이 부족해요.'); }
    renderParty();
  });
  document.addEventListener('change', (e) => {
    if (!e.target.matches('[data-party-check]')) return;
    state.partyChecks = { ...state.partyChecks, [e.target.dataset.partyCheck]: e.target.checked };
    if (!save().ok) toast('저장 공간이 부족해요.');
  });
  syncLowestButtons();
}
function syncLowestButtons() { document.querySelectorAll('[data-only-lowest]').forEach((b) => b.setAttribute('aria-pressed', String(!!state.onlyLowest))); }
function renderHomeR11(months) {
  const care = state.homeView === 'care';
  $('pickTitle').textContent = '오늘의 공구';
  $('homeSwitch').innerHTML = `<button type="button" data-home-pane="deals" aria-pressed="${!care}">공구</button><button type="button" data-home-pane="care" aria-pressed="${care}">아기 챙기기</button>`;
  $('homeCare').hidden = !care || homeView === 'deals';
  if (care && homeView !== 'deals') $('homeDashboard').hidden = true;
  const { rows, completed } = careDataFor(myBand());
  $('careHomeLink').innerHTML = `${!urgentSupplies().length ? '<button type="button" class="care-entry" data-supply-view><span class="party-entry-art" aria-hidden="true">◇</span><span><b>소모품 떨어질 날 챙기기</b><small>기저귀·분유 사용량을 등록해 보세요</small></span></button>' : ''}<button type="button" class="care-entry" data-tab="care">${TOOL_ICONS.care}<span><b>검진·접종 시기 챙기기</b><small>${completed}/${rows.length} 완료 · 공식 출처로 확인해요</small></span><span aria-hidden="true">→</span></button>`;
  $('partyHomeLink').innerHTML = months >= 0 && months <= 12 ? `<button type="button" class="care-entry" data-tab="party"><span class="party-entry-art" aria-hidden="true">✿</span><span><b>${months >= 2 && months <= 4 ? '백일상 준비' : months >= 8 ? '돌잔치 준비 시작' : '백일·돌잔치 준비'}</b><small>우리 가족에게 맞는 잔치를 찾아요</small></span><span aria-hidden="true">→</span></button>` : '';
  $('homeOverview').hidden = true; syncLowestButtons();
}
function renderParty() {
  if (!partyEvent) partyEvent = JK.ageMonths(birthDate(), now()) < 6 ? 'baek' : 'dol';
  const D = PARTY_DATA, g = D.guide, vendors = partyResults(), saved = state.partySaved || [];
  const chip = (attr, val, label, active) => `<button type="button" class="chip" ${attr}="${esc(val)}" aria-pressed="${active}">${esc(label)}</button>`;
  $('partyContent').innerHTML = `<header class="party-intro"><span class="party-flower" aria-hidden="true">✿</span><p>우리 가족의 첫 기념일</p><h1>백일·돌잔치 준비</h1><p>마음에 드는 분위기부터, 예산까지.</p></header>
  <div class="r11-segments" aria-label="잔치 종류">${chip('data-party-event', 'baek', '백일', partyEvent === 'baek')}${chip('data-party-event', 'dol', '돌잔치', partyEvent === 'dol')}</div>
  <p class="note party-disclosure">지금콕이 공개 정보로 정리한 목록이에요. 제휴·광고 아님</p>
  <section class="party-filters" aria-label="업체 필터"><h2>어떤 준비가 필요하세요?</h2><fieldset><legend>종류</legend><div class="chips">${Object.entries(D.kinds).map(([k, v]) => chip('data-party-kind', k, v, partyKind === k)).join('')}</div></fieldset>
  <details class="party-more-filters"><summary>테마·가격대 고르기</summary><fieldset><legend>테마 <small>여러 개 선택 가능</small></legend><div class="chips">${D.themes.map((t) => chip('data-party-theme', t, t, partyThemes.includes(t))).join('')}</div></fieldset>
  <fieldset><legend>가격대 <small>종류별 시작가 기준</small></legend><div class="chips">${['실속','보통','프리미엄','문의'].map((t) => chip('data-party-price', t, t, partyPrice === t)).join('')}</div></fieldset></details>
  <p class="note">장소는 식대·인원·대관료가 달라요. 1인 가격과 패키지 총액을 함께 확인하세요.</p>
  <div class="party-result"><strong>${vendors.length}곳</strong><button type="button" class="link-btn" data-party-reset>필터 지우기</button><a href="#partyGuide">준비 가이드 ↓</a></div></section>
  <div class="party-vendors">${vendors.length ? vendors.map((v) => `<article class="party-vendor"><div class="party-vendor-head"><span class="party-kind-art" aria-hidden="true">${PARTY_SYMBOLS[v.kind]}</span><div><p>${esc(D.kinds[v.kind])} · ${esc(v.region)}</p><h2>${esc(v.name)}</h2></div><button type="button" class="party-save" data-party-save="${esc(v.id)}" aria-pressed="${saved.includes(v.id)}" aria-label="${esc(v.name)} ${saved.includes(v.id) ? '저장 취소' : '저장'}">${saved.includes(v.id) ? '저장됨' : '저장'}</button></div>
  <div class="party-tags">${v.themes.map((t) => `<span>${esc(t)}</span>`).join('')}</div><p class="party-price">${v.priceFrom == null ? '가격 문의' : v.priceTo ? `${Number(v.priceFrom).toLocaleString('ko-KR')}~${won(v.priceTo)}` : won(v.priceFrom) + '부터'}<small>${esc(v.unit)}</small></p><p>${esc(v.includes)}</p>${v.note ? `<p class="note">${esc(v.note)}</p>` : ''}<a class="party-official" href="${esc(v.url)}" target="_blank" rel="noopener">공식 페이지 보기 ↗</a><footer>${esc(checkedDate(JK.parseDate(v.checkedAt)))} 확인 · 가격은 업체에서 다시 확인하세요<br>출처: ${esc(v.sourceName)}</footer></article>`).join('') : '<div class="empty panel">✿<h2>조건에 맞는 업체가 없어요</h2><p>테마나 가격대를 하나 줄여 보세요.</p><button type="button" class="btn" data-party-reset>필터 지우기</button></div>'}</div>
  <section id="partyGuide" class="party-guide"><h2>${partyEvent === 'baek' ? '백일, 차근차근 준비해요' : '돌잔치 준비 가이드'}</h2>${partyEvent === 'baek' ? `<div class="party-baek-tips">${g.baek.map((t) => `<p>✿ ${esc(t)}</p>`).join('')}</div>` : ''}
  <details ${partyEvent === 'dol' ? 'open' : ''}><summary>예산 먼저 정해요 <small>돌잔치 기준</small></summary><div class="party-budgets">${g.budgets.map((b, i) => `<article><span class="budget-steps" aria-hidden="true">${'▰'.repeat(i+1)}</span><h3>${esc(b.label)}</h3><strong>${esc(b.range)}</strong><p>${esc(b.who)}</p></article>`).join('')}</div></details>
  <details><summary>항목별 시세 살펴보기</summary><dl class="party-market">${g.items.map((i) => `<dt>${esc(i.label)}</dt><dd>${esc(i.range)}</dd>`).join('')}</dl></details>
  <details open><summary>언제 무엇을 준비할까요? <small>돌잔치 기준</small></summary><ol class="party-timeline">${g.timeline.map((t) => `<li><b>${esc(t.when)}</b><p>${esc(t.what)}</p></li>`).join('')}</ol></details>
  <details open><summary>계약 전, 다섯 가지 확인</summary><p class="note">체크는 이 폰에만 저장돼요.</p>${g.checks.map((c, i) => `<label class="party-check"><input type="checkbox" data-party-check="${i}" ${state.partyChecks?.[i] ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</details>
  <p class="note">시세는 행사 구성에 따라 달라져요. <a href="${esc(g.sourceUrl)}" target="_blank" rel="noopener">${esc(g.sourceName)} ↗</a></p></section>`;
}
