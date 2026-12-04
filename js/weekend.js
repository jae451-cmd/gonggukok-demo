/* 이번 주말 우리 동네 — 화면. 계산은 JK.weekendPicks, 목록은 weekend-data.js.
 * 지역은 밤·휴일 진료 찾기와 같은 state.night({sido, gu})를 같이 씀: 한 번 고르면 둘 다 바뀜.
 * app.js보다 먼저 불러온다(아래 화면 틀이 app의 첫 그리기 전에 있어야 함). app.js의 $·esc·state는 그릴 때만 씀. */
function weekendMonths() { return JK.ageMonths(birthDate(), now()); }
function weekendPicksNow() { return JK.weekendPicks(window.WEEKEND_DATA.items, state.night, weekendMonths(), now()); }
function weekendRegionName(pick) { return (SIDO_SHORT[pick.sido] || pick.sido) + (pick.gu ? ' ' + pick.gu : ''); }
function weekendWhen() { const { sat, sun } = JK.weekendOf(now()); return `${JK.md(sat)}(토)~${JK.md(sun)}(일)`; }
function weekendRow(p) {
  const f = JK.parseDate(p.from), t = JK.parseDate(p.to);
  const when = f && t ? ` · ${JK.md(f)}~${JK.md(t)}` : f ? ` · ${JK.md(f)}부터` : t ? ` · ${JK.md(t)}까지` : '';
  return `<div class="moon-row"><div><b>${esc(p.title)}</b><span>${esc(p.kind)}${p.gu ? ' · ' + esc(p.gu) : ''}${p.price ? ' · ' + esc(p.price) : ''}${when}</span><span>${esc(p.tip)}</span><span>출처: ${esc(p.source)}</span></div><a class="moon-call" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(p.title)} 자세히 보기">보기</a></div>`;
}
// 시·도는 달빛 목록 전체(어디 살든 고를 수 있게). shortcut: 구는 달빛·주말 목록에 나온 구만, 구가 모자라면 행정구역 목록 추가
function weekendRegionChips(pick) {
  const rows = window.MOONLIGHT_DATA.list.map((r) => r[1].split(' '));
  const sidos = [...new Set(rows.map((r) => r[0]))];
  const gus = [...new Set([...rows.filter((r) => r[0] === pick.sido).map((r) => r[1]),
    ...window.WEEKEND_DATA.items.filter((p) => p.sido === pick.sido).map((p) => p.gu), pick.gu].filter(Boolean))].sort();
  const chip = (attr, v, label, on) => `<button type="button" class="chip" ${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<div class="chips" role="group" aria-label="시·도">${sidos.map((s) => chip('data-moon-sido', s, SIDO_SHORT[s] || s, s === pick.sido)).join('')}</div>`
    + (pick.sido && gus.length ? `<div class="chips moon-gu" role="group" aria-label="시·군·구">${chip('data-moon-gu', '', '전체', !pick.gu)}${gus.map((g) => chip('data-moon-gu', g, g, g === pick.gu)).join('')}</div>` : '');
}
function weekendEmpty(pick) {
  if (weekendMonths() < 0) return '<p class="note">아기가 태어나면 개월에 맞춰 골라 드려요.</p>';
  const hasRegion = window.WEEKEND_DATA.items.some((p) => p.sido === pick.sido);
  return `<p class="empty">이번 주말 ${esc(weekendRegionName(pick))}에는 아직 고른 곳이 없어요.</p>`
    + (hasRegion ? (pick.gu ? '<p class="note">구를 \'전체\'로 바꾸면 더 보여요.</p>' : '') : '<p class="note">지금은 서울부터 골라요. 다른 지역도 늘려 갈게요.</p>');
}
function renderWeekend() {
  const pick = state.night || {}, picks = weekendPicksNow();
  $('weekendContent').innerHTML = `<section class="moonlight"><p class="note">${weekendWhen()} · 무료·저렴한 곳 위주로 운영자가 매주 골라요. 고른 지역은 이 폰에 기억해 두고, 밤·휴일 진료 찾기에도 같이 써요.</p>${weekendRegionChips(pick)}
${!pick.sido ? '<p class="note">위에서 지역을 골라 주세요.</p>' : picks.length ? `<p class="moon-count">${esc(weekendRegionName(pick))} · ${picks.length}곳</p>${picks.map(weekendRow).join('')}` : weekendEmpty(pick)}</section>
<p class="note">운영 시간·요금·예약은 바뀔 수 있어요. 가기 전에 꼭 확인하세요.</p><p class="sample-source">${esc(window.WEEKEND_DATA.checkedAt.replace(/-/g, '.'))} 확인</p>`;
}
// 홈 카드: 한 곳만 미리 보여 주고 나머지는 주말 화면으로
function renderWeekendHome() {
  const box = $('homeWeekend'), pick = state.night || {}, picks = weekendPicksNow();
  box.hidden = weekendMonths() < 0;
  if (box.hidden) return;
  box.innerHTML = `<div class="dashboard-heading"><h2>이번 주말 우리 동네</h2><button type="button" class="link-btn" data-tab="weekend">${pick.sido ? '전체 보기' : '지역 고르기'}</button></div>`
    + (!pick.sido ? '<p class="note">지역을 고르면 아이랑 갈 만한 곳을 매주 골라 드려요.</p>'
      : picks.length ? weekendRow(picks[0]) + (picks.length > 1 ? `<p class="note">${esc(weekendRegionName(pick))}에 ${picks.length - 1}곳 더 있어요.</p>` : '')
        : `<p class="note">이번 주말 ${esc(weekendRegionName(pick))}에는 아직 고른 곳이 없어요.</p>`);
}
document.getElementById('careSection').insertAdjacentHTML('afterend', '<section class="dashboard-weekend" id="homeWeekend" aria-label="이번 주말 우리 동네" hidden></section>');
document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-weekend" class="tab" hidden><button type="button" class="link-btn back-link" data-tab="tools">← 육아 도우미</button><h1 class="page-title">이번 주말 우리 동네</h1><div class="menu" id="weekendContent"></div></section>');
