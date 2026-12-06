/* 11차: 이 폰 안에서 쓰는 화면과 준비 기록 */
function checkedDate(date) { return `${date.getMonth() + 1}월 ${date.getDate()}일`; }
// 홈은 앱을 열 때마다 '○○의 오늘'(프로필·오늘 챙길 것)부터. 사장님 결정 2026-12-05
let homePane = 'care';
function setupR11() {
  $('morningCard').after(Object.assign(document.createElement('div'), { id: 'homeSwitch', className: 'r11-segments' }));
  $('homeDashboard').after(Object.assign(document.createElement('div'), { id: 'homeCare' }));
  $('homeDashboard').prepend($('homeCatSection'));
  $('homeRankSection').after($('homeStoriesSection'));
  $('homeCare').append($('babyHero'), $('dailyCheck'), $('homeSupplyUrgent'), $('homeSupplyDeals'), $('morningTip'));
  $('babyHero').insertAdjacentHTML('afterend', '<div id="moneyHomeLink"></div>');
  $('babyHero').insertAdjacentHTML('afterend', '<div id="dawnCard"></div>'); // 새벽 카드 → 받을 돈 순서로 프로필 바로 아래
  $('homeCare').insertAdjacentHTML('beforeend', '<div id="careHomeLink"></div><div id="partyHomeLink"></div>');
  $('homeHeroSection').querySelector('.sec-head').insertAdjacentHTML('beforeend', '<button type="button" class="sec-more" data-tab="agenda">전체 일정 →</button>');
  document.querySelector('main').insertAdjacentHTML('beforeend', '<section class="tab" id="tab-party" hidden><div id="partyContent"></div></section>');
  const toggle = '<button type="button" class="text-toggle" data-only-lowest>최저가인 공구만</button>';
  $('homeDeals').querySelector('.list-tools').insertAdjacentHTML('beforeend', toggle);
  $('searchHint').insertAdjacentHTML('beforebegin', toggle);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-home-pane],[data-only-lowest]');
    if (!b) return;
    if (b.hasAttribute('data-home-pane')) { homePane = b.dataset.homePane; homeView = 'dashboard'; renderHome(); return; }
    if (b.hasAttribute('data-only-lowest')) { state.onlyLowest = !state.onlyLowest; save(); syncLowestButtons(); if (tab === 'search') renderSearch(); else renderHome(); return; }
  });
  syncLowestButtons();
}
function syncLowestButtons() { document.querySelectorAll('[data-only-lowest]').forEach((b) => b.setAttribute('aria-pressed', String(!!state.onlyLowest))); }
function renderHomeR11(months) {
  const care = homePane === 'care';
  setHeadingText($('pickTitle'), '오늘의 공구');
  $('homeSwitch').innerHTML = `<button type="button" data-home-pane="care" aria-pressed="${care}">${esc(babyName().length <= 5 && state.baby?.name ? babyName() + '의 오늘' : '우리 아기 오늘')}</button><button type="button" data-home-pane="deals" aria-pressed="${!care}">공구</button>`;
  $('homeCare').hidden = !care || homeView === 'deals';
  if (care && homeView !== 'deals') $('homeDashboard').hidden = true;
  const { rows, completed } = careDataFor(myBand());
  $('careHomeLink').innerHTML = `${!urgentSupplies().length ? `<button type="button" class="care-entry" data-supply-view>${TOOL_ICONS.supplies}<span><b>소모품 떨어질 날 챙기기</b><small>기저귀·분유 사용량을 등록해 보세요</small></span><span class="ce-go" aria-hidden="true"></span></button>` : ''}${$('morningTip').hidden ? `<button type="button" class="care-entry" data-tab="care">${TOOL_ICONS.care}<span><b>검진·접종 시기 챙기기</b><small>${completed}/${rows.length} 완료 · 공식 출처로 확인해요</small></span><span class="ce-go" aria-hidden="true"></span></button>` : ''}`;
  $('partyHomeLink').innerHTML = months >= 0 && months <= 12 ? `<button type="button" class="care-entry" data-tab="party">${partyImg("kind-table", "table", "pimg--entry", false)}<span><b>${months >= 2 && months <= 4 ? '백일상 준비' : months >= 8 ? '돌잔치 준비 시작' : '백일·돌잔치 준비'}</b><small>우리 가족에게 맞는 잔치를 찾아요</small></span><span class="ce-go" aria-hidden="true"></span></button>` : '';
  renderMoneyHome();
  renderDawn();
  $('homeOverview').hidden = true; syncLowestButtons();
}
// 홈 "다른 개월" 펼침창: 바깥을 누르거나, 개월을 고르거나, Esc를 누르면 닫는다
function closeBandPopovers(except) { document.querySelectorAll('details.band-control[open]').forEach((d) => { if (d !== except) d.open = false; }); }
document.addEventListener('pointerdown', (e) => closeBandPopovers(e.target.closest('details.band-control')));
document.addEventListener('change', (e) => { if (e.target.id === 'bandSelect') closeBandPopovers(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = document.querySelector('details.band-control[open]'); if (d) { d.open = false; d.querySelector('summary').focus(); } } });

/* 새벽 화면(0~5시): 밤에 깼을 때 급한 것만 큰 버튼으로. 진단·판단 말 없음, 연결만 */
function renderDawn() {
  const h = new Date().getHours();
  $('dawnCard').innerHTML = h < 5 ? `<section class="dawn" aria-label="새벽에 급할 때">
    <p class="dawn__hi"><span aria-hidden="true">${icon('moon')}</span> 새벽이에요. 급할 때 바로 가요</p>
    <div class="dawn__btns">
      <button type="button" data-tab="night"><span aria-hidden="true">${icon('tt-clinic')}</span>밤·휴일 진료 찾기</button>
      <button type="button" data-tab="firstaid"><span aria-hidden="true">${icon('tt-medicine')}</span>응급처치 보기</button>
      <a href="tel:119"><span aria-hidden="true">${icon('phone')}</span>119 전화</a>
    </div></section>` : '';
}
