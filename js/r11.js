/* 11차: 이 폰 안에서 쓰는 화면과 준비 기록 */
function checkedDate(date) { return `${date.getMonth() + 1}월 ${date.getDate()}일`; }
function setupR11() {
  $('morningCard').after(Object.assign(document.createElement('div'), { id: 'homeSwitch', className: 'r11-segments' }));
  $('homeDashboard').after(Object.assign(document.createElement('div'), { id: 'homeCare' }));
  $('homeDashboard').prepend($('homeCatSection'));
  $('homeRankSection').after($('homeStoriesSection'));
  $('homeCare').append($('babyHero'), $('dailyCheck'), $('homeSupplyUrgent'), $('homeSupplyDeals'), $('morningTip'));
  $('homeCare').insertAdjacentHTML('beforeend', '<div id="careHomeLink"></div><div id="partyHomeLink"></div>');
  $('homeHeroSection').querySelector('.sec-head').insertAdjacentHTML('beforeend', '<button type="button" class="sec-more" data-tab="agenda">전체 일정 →</button>');
  document.querySelector('main').insertAdjacentHTML('beforeend', '<section class="tab" id="tab-party" hidden><div id="partyContent"></div></section>');
  const toggle = '<button type="button" class="text-toggle" data-only-lowest>최저가인 공구만</button>';
  $('homeDeals').querySelector('.list-tools').insertAdjacentHTML('beforeend', toggle);
  $('searchHint').insertAdjacentHTML('beforebegin', toggle);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-home-pane],[data-only-lowest]');
    if (!b) return;
    if (b.hasAttribute('data-home-pane')) { state.homeView = b.dataset.homePane; homeView = 'dashboard'; save(); renderHome(); return; }
    if (b.hasAttribute('data-only-lowest')) { state.onlyLowest = !state.onlyLowest; save(); syncLowestButtons(); if (tab === 'search') renderSearch(); else renderHome(); return; }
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
  $('partyHomeLink').innerHTML = months >= 0 && months <= 12 ? `<button type="button" class="care-entry" data-tab="party">${partyImg("kind-table", "table", "pimg--entry", false)}<span><b>${months >= 2 && months <= 4 ? '백일상 준비' : months >= 8 ? '돌잔치 준비 시작' : '백일·돌잔치 준비'}</b><small>우리 가족에게 맞는 잔치를 찾아요</small></span><span aria-hidden="true">→</span></button>` : '';
  $('homeOverview').hidden = true; syncLowestButtons();
}
