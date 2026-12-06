/* 받을 돈 달력 — 부모급여·아동수당 60일, 첫만남이용권 2년 등 신청 기한. 계산은 JK.moneyStatus, 목록은 money-data.js.
 * 태어나기 전(생일 칸 = 예정일)엔 날짜를 세지 않고 "태어나면 60일 안에" + 출생신고 때 한 번에 신청하는 법을 먼저 보여 준다.
 * "신청했어요" 표시는 이 폰에만(state.moneyDone). app.js보다 먼저 불러온다(weekend.js와 같은 방식). */
const MONEY_ICONS = {
  parent: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 17v19a3 3 0 0 0 3 3h26a3 3 0 0 0 3-3V19a3 3 0 0 0-3-3H8" fill="#FF7A59" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 17a4 4 0 0 1 4-4h20v3" fill="none" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><rect x="29" y="23" width="12" height="8" rx="4" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/><circle cx="33.5" cy="27" r="1.6" fill="#2F2A26"/></svg>',
  child: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="23" cy="10" r="5" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/><ellipse cx="23" cy="28" rx="14" ry="10" fill="#F6C9C0" stroke="#2F2A26" stroke-width="2.2"/><path d="M15 36v4M31 36v4" stroke="#2F2A26" stroke-width="2.4" stroke-linecap="round"/><rect x="35" y="24" width="6" height="7" rx="3" fill="#F6C9C0" stroke="#2F2A26" stroke-width="2"/><circle cx="29" cy="25" r="1.5" fill="#2F2A26"/><path d="M19 19.5h8" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/></svg>',
  firstmeet: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="20" width="30" height="19" rx="3" fill="#FF7A59" stroke="#2F2A26" stroke-width="2.2"/><rect x="7" y="14" width="34" height="7" rx="2.5" fill="#FFB59E" stroke="#2F2A26" stroke-width="2.2"/><rect x="21" y="14" width="6" height="25" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/><path d="M24 14c-3-6-10-6-9-2 1 3 6 2 9 2Zm0 0c3-6 10-6 9-2-1 3-6 2-9 2Z" fill="#FFE27A" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/></svg>',
  mother: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 22 24 9l16 13v16a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2Z" fill="#D7E8E3" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 34s-7-4.2-7-8.6a3.8 3.8 0 0 1 7-2.1 3.8 3.8 0 0 1 7 2.1C31 29.8 24 34 24 34Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/></svg>',
  card: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="12" width="36" height="24" rx="4" fill="#DCE6EF" stroke="#2F2A26" stroke-width="2.2"/><path d="M6 19h36" stroke="#2F2A26" stroke-width="2.2"/><rect x="11" y="25" width="10" height="6" rx="1.5" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/><path d="M33 31s-5-3-5-6.2a2.7 2.7 0 0 1 5-1.5 2.7 2.7 0 0 1 5 1.5C38 28 33 31 33 31Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  local: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 6c-6.6 0-12 5-12 11.4C8 26 20 38 20 38s12-12 12-20.6C32 11 26.6 6 20 6Z" fill="#E4DFEE" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><circle cx="20" cy="17" r="4.5" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2"/><circle cx="34" cy="34" r="8" fill="#FFE27A" stroke="#2F2A26" stroke-width="2.2"/><path d="M30.5 31.5l1.7 5 1.8-4 1.8 4 1.7-5" fill="none" stroke="#2F2A26" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  paper: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="8" y="4" width="18" height="26" rx="3" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2"/><path d="M12 11h10M12 16h10M12 21h6" stroke="#2F2A26" stroke-width="1.8" stroke-linecap="round"/><circle cx="25" cy="27" r="5" fill="#FF7A59" stroke="#2F2A26" stroke-width="1.8"/></svg>',
  check: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="6" y="6" width="24" height="24" rx="7" fill="#D7E8E3" stroke="#2F2A26" stroke-width="2"/><path d="m12 18 4 4 8-8" fill="none" stroke="#AB3925" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  coin: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="13" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/><circle cx="18" cy="18" r="9" fill="none" stroke="#2F2A26" stroke-width="1.4" stroke-dasharray="2 2.4"/><text x="18" y="22" text-anchor="middle" font-size="11" font-weight="800" fill="#2F2A26" font-family="system-ui,sans-serif">25</text></svg>'
};
const MONEY_ORDER = { now: 0, before: 1, pre: 2, late: 3, info: 4, over: 5 };

function moneyRows() {
  const M = window.MONEY_DATA, birth = birthDate(), n = now(), done = state.moneyDone || {};
  return M.items.map((it) => ({ it, st: JK.moneyStatus(it, birth, n), done: !!done[it.id] }))
    .sort((a, b) => a.done - b.done || MONEY_ORDER[a.st.phase] - MONEY_ORDER[b.st.phase] || (a.st.left ?? 9999) - (b.st.left ?? 9999));
}
// 날짜가 걸린 급한 것(60일 안, 아직 '신청했어요' 안 누름). 같은 마감일은 하나로 묶는다(부모급여·아동수당)
function moneyUrgent() {
  const list = moneyRows().filter((r) => !r.done && r.st.phase === 'now' && r.st.left != null && r.st.left <= 60);
  const groups = [];
  list.forEach((r) => { const g = groups.find((x) => +x.end === +r.st.end); if (g) g.rows.push(r); else groups.push({ end: r.st.end, left: r.st.left, rows: [r] }); });
  return groups;
}
const moneyNames = (g) => g.rows.map((r) => r.it.name).join(' · ');
const moneyDay = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
function moneyWhy(g) { return g.rows.some((r) => r.it.rule === 'apply60') ? '까지 신청하면 태어난 달부터 받아요' : '까지 신청해야 해요'; }
function moneyEvent(g, key) {
  return { uid: 'money-' + key + '-' + JK.ymd(g.end), title: `[지금콕] ${moneyNames(g)} 신청 마감`, start: g.end, endExclusive: JK.addDays(g.end, 1),
    details: `${moneyDay(g.end)}${moneyWhy(g)}.\n${[...new Set(g.rows.flatMap((r) => r.it.where))].map((k) => window.MONEY_DATA.apply[k]?.name || k).join('·')}에서 신청해요.\n금액·기한은 바뀔 수 있어요. 신청 전에 꼭 확인하세요.` };
}
function moneyWhere(key) {
  const a = window.MONEY_DATA.apply[key];
  return a ? `<a class="mn-where__link" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.name)} ↗</a>` : `<span class="mn-where__place">${esc(key)}</span>`;
}
const moneySources = (list) => list.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ');

function moneyHero(born) {
  const g = moneyUrgent()[0];
  if (g) {
    const first = g.rows[0].it;
    return `<section class="mn-hero"><div class="mn-hero__top"><span class="mn-ico mn-ico--${esc(first.icon)}">${MONEY_ICONS[first.icon]}</span><span class="mn-dday">${g.left === 0 ? '오늘 마감' : 'D-' + g.left}</span></div>
      <b class="mn-hero__name">${esc(moneyNames(g))}</b><p class="mn-hero__why"><strong>${moneyDay(g.end)}</strong>${moneyWhy(g)}</p>
      <div class="mn-hero__acts"><a class="btn" href="${esc(window.MONEY_DATA.apply.bokjiro.url)}" target="_blank" rel="noopener">복지로에서 신청 ↗</a><button type="button" class="btn btn--ghost mn-cal" data-toggle="money-hero">캘린더에 넣기</button></div>${calMenu(moneyEvent(g, 'hero'), 'money-hero')}</section>`;
  }
  if (!born) return `<section class="mn-hero mn-hero--calm"><b class="mn-hero__name">아기가 태어나면 60일이 중요해요</b><p class="mn-hero__why">부모급여·아동수당은 <strong>출생일 포함 60일 안에</strong> 신청해야 태어난 달부터 받아요.</p><p class="note">태어나면 프로필의 날짜를 실제 생일로 바꿔 주세요. 그날부터 마감일을 세어 드려요.</p></section>`;
  // 60일은 지났지만 '신청했어요'를 안 누른 것: 늦을수록 받는 달이 줄어드니 맨 위에서 한 번 더
  const late = moneyRows().filter((r) => r.st.phase === 'late' && !r.done);
  if (late.length) return `<section class="mn-hero mn-hero--calm"><b class="mn-hero__name">${esc(late.map((r) => r.it.name).join(' · '))}, 아직이라면 이번 달 안에</b><p class="mn-hero__why">60일이 지나도 <strong>신청한 달부터</strong> 받아요. 늦을수록 받는 달이 줄어요. 이미 했다면 아래에서 "신청했어요"를 눌러 주세요.</p>
    <div class="mn-hero__acts"><a class="btn" href="${esc(window.MONEY_DATA.apply.bokjiro.url)}" target="_blank" rel="noopener">복지로에서 신청 ↗</a></div></section>`;
  return '<section class="mn-hero mn-hero--calm"><b class="mn-hero__name">지금 급한 마감은 없어요 ✓</b><p class="mn-hero__why">아래에서 받을 수 있는 돈을 한 번 더 확인해 보세요.</p></section>';
}
function moneyOnestop() {
  const O = window.MONEY_DATA.onestop;
  return `<section class="mn-sec"><h2 data-ico="📝" data-tone="mint">출생신고 때 한 번에</h2><ol class="mn-steps">${O.steps.map((s, i) => `<li><span class="mn-steps__ico">${MONEY_ICONS[s.icon]}</span><span class="mn-steps__num">${i + 1}</span><b>${esc(s.title)}</b><small>${esc(s.text)}</small></li>`).join('')}</ol>
    <p class="note">${esc(O.tip)}</p><p class="sample-source">출처: ${moneySources(O.sources)}</p></section>`;
}
function moneyCard({ it, st, done }, i) {
  const key = 'money-' + it.id, g = st.end && st.phase === 'now' && st.left != null ? { end: st.end, rows: [{ it }] } : null;
  return `<article class="mn-card mn-card--${st.phase}${done ? ' is-done' : ''}">
    <div class="mn-card__head"><span class="mn-ico mn-ico--${esc(it.icon)}">${MONEY_ICONS[it.icon]}</span>
      <div><b class="mn-card__name">${esc(it.name)}</b><strong class="mn-card__amount">${esc(it.amount)}</strong></div></div>
    <div class="mn-card__body">
      <span class="mn-when mn-when--${st.phase}">${esc(done ? '신청했어요 ✓' : st.label)}</span>
      <div class="mn-where">${it.where.map(moneyWhere).join('')}</div>
      <details class="mn-more"><summary>자세히</summary><p>${esc(it.who)}</p><p>${esc(it.note)}</p><p class="sample-source">출처: ${moneySources(it.sources)}</p></details>
      <div class="mn-acts">${it.rule !== 'info' ? `<button type="button" class="mn-done" data-money-done="${esc(it.id)}" aria-pressed="${done}">${done ? '신청했어요 ✓' : '신청했어요'}</button>` : ''}${g && !done ? `<button type="button" class="mn-cal-link" data-toggle="${key}">캘린더에</button>` : ''}</div>
      ${g && !done ? calMenu(moneyEvent(g, it.id), key) : ''}
    </div></article>`;
}
function renderMoney() {
  const born = JK.ageMonths(birthDate(), now()) >= 0, M = window.MONEY_DATA, rows = moneyRows();
  const young = born && JK.daysBetween(now(), birthDate()) < 60;
  $('moneyContent').innerHTML = `<div class="ph-head"><p>놓치면 손해</p><h1 data-ico="💰" data-tone="yellow">받을 돈 달력</h1></div>
    <button type="button" class="care-entry mn-calc-entry" data-tab="calc"><span class="mn-ico mn-ico--card" aria-hidden="true" style="font-size:30px">🧮</span><span><b>우리 집은 한 달에 얼마?</b><small>육아휴직·부모급여·아동수당 합쳐 계산해 보기</small></span><span aria-hidden="true">→</span></button>
    <button type="button" class="care-entry mn-calc-entry" data-tab="guide"><span class="mn-ico mn-ico--mother" aria-hidden="true" style="font-size:30px">🧭</span><span><b>처음이라 막막하다면</b><small>무슨 서류를 어디에 내는지 순서대로 알려 드려요</small></span><span aria-hidden="true">→</span></button>
    ${moneyHero(born)}${!born || young ? moneyOnestop() : ''}
    <section class="mn-sec"><h2 data-ico="🎁" data-tone="peach">${born ? '우리 아기가 받을 수 있는 돈' : '출산 전후에 받을 수 있는 돈'}</h2><p class="note">"신청했어요"는 이 폰에만 저장돼요.</p>${rows.map(moneyCard).join('')}</section>
    <a class="mn-129" href="tel:129"><span aria-hidden="true">☎</span><span><b>헷갈리면 129</b><small>보건복지상담센터에 물어보세요</small></span></a>
    <p class="disclaimer">금액·기한은 바뀔 수 있어요. 신청 전에 복지로·주민센터에서 꼭 확인하세요. 공식 안내를 지금콕이 짧게 정리했어요.</p>
    <p class="party-foot">${esc(checkedDate(JK.parseDate(M.checkedAt)))} 확인</p>`;
}
// 홈 '○○의 오늘' 칸: 급한 마감이 있을 때(또는 출산 전) 맨 위에 한 줄
function renderMoneyHome() {
  const box = $('moneyHomeLink'); if (!box) return;
  const g = moneyUrgent()[0], born = JK.ageMonths(birthDate(), now()) >= 0;
  box.innerHTML = g ? `<button type="button" class="care-entry mn-entry" data-tab="money"><span class="mn-ico mn-ico--${esc(g.rows[0].it.icon)}">${MONEY_ICONS[g.rows[0].it.icon]}</span><span><b>${esc(moneyNames(g))} 신청 <em class="mn-entry__dday">${g.left === 0 ? '오늘 마감' : 'D-' + g.left}</em></b><small>${moneyDay(g.end)}${moneyWhy(g)}</small></span><span class="ce-go" aria-hidden="true"></span></button>`
    : !born ? `<button type="button" class="care-entry mn-entry" data-tab="money"><span class="mn-ico mn-ico--parent">${MONEY_ICONS.parent}</span><span><b>태어나면 받을 돈 미리 보기</b><small>부모급여·아동수당은 출생일 포함 60일 안에</small></span><span class="ce-go" aria-hidden="true"></span></button>` : '';
}

document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-money" class="tab" hidden><button type="button" class="link-btn back-link" data-tab="tools">← 육아 도우미</button><div id="moneyContent"></div></section>');
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-money-done]'); if (!b) return;
  const id = b.dataset.moneyDone, on = !(state.moneyDone || {})[id];
  state.moneyDone = { ...state.moneyDone, [id]: on };
  if (!save().ok) toast('저장 공간이 부족해요.');
  const y = window.scrollY; renderMoney(); window.scrollTo(0, y);
  const again = document.querySelector(`[data-money-done="${CSS.escape(id)}"]`);
  if (again) { again.focus(); if (on) react(again, 'is-popping'); }
});
