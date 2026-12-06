/* 신청 길잡이: 제도를 몰라도 순서대로 따라 하게. 질문 2개(엄마·아빠 회사 다니나요?) → 내게 맞는 할 일만, 묶음(임신 중/태어나면 바로/60일/육아휴직)별 카드.
 * 카드 = 쉬운 한 줄 + 기한 칩 → 펼치면 준비물 체크·순서·어디서·꼭 알아 둘 것·출처. 체크·답은 이 폰(state.guide)에만 */
const GUIDE_WORK = [['yes', '네'], ['no', '아니요'], ['unsure', '잘 모르겠어요']];
const GUIDE_GROUP_ICONS = { preg: 'tt-heart', soon: 'tt-smile', sixty: 'tt-clock', leave: 'tt-bank' };
const GUIDE_TASK_ICONS = { card: 'tt-credit-card', maternity: 'tt-bank', mother: 'tt-home-heart', birthreg: 'tt-file-text', onestop: 'tt-gift', leaveask: 'tt-user-warm', leavepay: 'tt-wallet' };

function guideState() { return { done: {}, docs: {}, ...state.guide }; }
function guideLeaveStart() { // 계산기에 저장한 육아휴직 시작(월급 넣은 사람 중 빠른 쪽)
  const c = state.calc; if (!c?.saved) return null;
  const starts = [c.mom, c.single ? null : c.dad].filter((p) => p && Number(p.wage) > 0 && Number(p.months) > 0).map((p) => Number(p.start) || 0);
  return starts.length ? Math.min(...starts) : null;
}
function guideVisible(task, g) {
  if (!task.work) return true;
  const mom = g.momWork !== 'no', dad = g.dadWork !== 'no';
  return task.work === 'mom' ? mom : mom || dad;
}
function guideChip(task, due) {
  const n = now();
  if (task.when === 'preg') return '<span class="gd-chip">임신 중에</span>';
  if (task.when === 'maternity') return '<span class="gd-chip">휴가 시작 1개월 뒤부터</span>';
  if (!due) return `<span class="gd-chip">${{ birth30: '태어난 날부터 1개월 안', birth60: '태어난 날 포함 60일 안', leave30: '휴직 시작 30일 전까지', leavePay: '휴직 시작 1개월 뒤부터' }[task.when] || ''}</span>`;
  if (due.start && n < due.start) return `<span class="gd-chip">${JK.md(due.start)}부터 · D-${JK.daysBetween(due.start, n)}</span>`;
  if (due.end) {
    const left = JK.daysBetween(due.end, n);
    return left < 0 ? '<span class="gd-chip gd-chip--over">기한이 지났어요</span>' : `<span class="gd-chip gd-chip--now">${left === 0 ? '오늘까지' : `D-${left}`} · ${JK.md(due.end)}까지</span>`;
  }
  return `<span class="gd-chip gd-chip--now">지금 신청할 수 있어요</span>`;
}

function guideCard(task, g, leaveStart) {
  const due = JK.guideDue(task.when, birthDate(), now(), leaveStart);
  const done = !!g.done[task.id];
  const docsDone = task.docs.filter((_, i) => g.docs[task.id + '|' + i]).length;
  const leaveNote = (task.when === 'leave30' || task.when === 'leavePay') && leaveStart == null
    ? '<p class="gd-note">받을 돈 계산기에 육아휴직 시작을 저장하면 날짜를 알려 드려요. <button type="button" class="gd-inline" data-tab="calc">계산기 열기</button></p>'
    : due?.leaveStart ? `<p class="gd-note">계산기에 저장한 대로 ${due.leaveStart.getFullYear()}년 ${due.leaveStart.getMonth() + 1}월 ${due.leaveStart.getDate()}일에 휴직을 시작한다고 보고 계산했어요.</p>` : '';
  const workNote = task.work && (task.work === 'mom' ? g.momWork : (g.momWork === 'unsure' || g.dadWork === 'unsure') ? 'unsure' : '') === 'unsure'
    ? '<p class="gd-note">월급명세서에 "고용보험"이 빠져 나가면 가입돼 있는 거예요.</p>' : '';
  return `<details class="gd-card${done ? ' is-done' : ''}" data-guide-card="${esc(task.id)}">
    <summary><span class="gd-ico" aria-hidden="true">${icon(GUIDE_TASK_ICONS[task.id] || 'tt-file-text')}</span><span class="gd-head"><b>${esc(task.title)}</b><small>${esc(task.easy)}</small>
      <span class="gd-meta">${done ? `<span class="gd-chip gd-chip--done">다 했어요 ${icon('check')}</span>` : guideChip(task, due)}<span class="gd-docs-count">준비물 ${docsDone}/${task.docs.length}</span></span></span></summary>
    <div class="gd-body">${leaveNote}${workNote}
      <h3>${icon('file-done')} 준비물 <small>챙기면 눌러 두세요</small></h3>
      <ul class="gd-docs">${task.docs.map((d, i) => { const k = task.id + '|' + i; return `<li><label><input type="checkbox" data-guide-doc="${esc(k)}" ${g.docs[k] ? 'checked' : ''}><span><b>${esc(d.name)}</b>${d.from ? `<small>${esc(d.from)}</small>` : ''}</span></label></li>`; }).join('')}</ul>
      <h3>${icon('profile')} 이렇게 해요</h3>
      <ol class="gd-steps">${task.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      ${task.where.filter((w) => w.url).length ? `<h3>${icon('location')} 어디서</h3><div class="mn-where">${task.where.map((w) => w.url ? `<a class="mn-where__link" href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.name)} ↗</a>` : `<span class="mn-where__place">${esc(w.name)}</span>`).join('')}</div>` : ''}
      ${task.mistakes.length ? `<h3>${icon('warning')} 꼭 알아 둘 것</h3><ul class="gd-warn">${task.mistakes.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
      <button type="button" class="gd-done" data-guide-done="${esc(task.id)}" aria-pressed="${done}">${done ? `다 했어요 ${icon('check')}` : '이거 다 했어요'}</button>
      <p class="sample-source">출처: ${task.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')}</p>
    </div></details>`;
}

// 태어났으면 "임신 중에" 묶음은 맨 뒤로
function renderGuide() {
  const G = window.GUIDE_DATA, g = guideState(), asked = g.momWork && g.dadWork, leaveStart = guideLeaveStart();
  const open = new Set([...document.querySelectorAll('.gd-card[open]')].map((d) => d.dataset.guideCard));
  const tasks = G.tasks.filter((t) => guideVisible(t, g));
  const doneN = tasks.filter((t) => g.done[t.id]).length;
  const q = (key, label) => `<div class="gd-q"><span>${label}</span><div class="cc-seg" role="group">${GUIDE_WORK.map(([v, l]) => `<button type="button" data-guide-work="${key}" data-v="${v}" aria-pressed="${g[key] === v}">${l}</button>`).join('')}</div></div>`;
  const workLabel = (v) => ({ yes: '회사 다녀요', no: '회사 안 다녀요', unsure: '잘 몰라요' }[v]);
  $('guideContent').innerHTML = `<div class="ph-head"><p>처음이라도 괜찮아요</p><h1 data-icon="tt-compass" data-tone="blue">${iconBadge('tt-compass', 'blue')}신청 길잡이</h1></div>
    <p class="note">출산 전후에 신청할 것을 <b>순서대로</b> 모았어요. 카드를 눌러 준비물을 챙기고, 다 하면 "다 했어요"를 눌러 주세요. 체크는 이 폰에만 저장돼요.</p>
    ${!asked || g.asking ? `<section class="gd-ask"><h2 data-icon="tt-user-warm" data-tone="peach">${iconBadge('tt-user-warm', 'peach')}먼저 두 가지만 알려 주세요</h2>
      <p class="gd-ask__why">회사에 다니면(고용보험) 출산휴가·육아휴직 급여도 챙겨야 해서요.</p>
      ${q('momWork', '엄마는 회사에 다니나요?')}${q('dadWork', '아빠는 회사에 다니나요?')}
      ${asked ? '<button type="button" class="cc-save" data-guide-ok>이대로 보기</button>' : ''}</section>`
    : `<div class="gd-who"><span>엄마 ${workLabel(g.momWork)} · 아빠 ${workLabel(g.dadWork)}</span><button type="button" class="cc-edit" data-guide-ask>바꾸기</button></div>`}
    ${asked && !g.asking ? `<div class="gd-progress"><div><b>할 일 ${tasks.length}개 중 ${doneN}개 끝</b><span>${doneN === tasks.length ? `모두 끝났어요 ${icon('star')}` : '하나씩 해 봐요'}</span></div><progress max="${tasks.length}" value="${doneN}" aria-label="신청 길잡이 ${doneN}/${tasks.length} 완료"></progress></div>
    ${(JK.ageMonths(birthDate(), now()) >= 0 ? [...G.groups.slice(1), G.groups[0]] : G.groups).map((gr) => { const list = tasks.filter((t) => t.group === gr.id); const tone = { preg: 'pink', soon: 'mint', sixty: 'yellow', leave: 'blue' }[gr.id]; const gIco = GUIDE_GROUP_ICONS[gr.id] || 'tt-calendar'; return list.length ? `<section class="gd-group"><h2 data-icon="${gIco}" data-tone="${tone}">${iconBadge(gIco, tone)}${esc(gr.title)}</h2>${list.map((t) => guideCard(t, g, leaveStart)).join('')}</section>` : ''; }).join('')}
    <details class="gd-words"><summary>${icon('book')} 어려운 말 풀이</summary><dl>${G.words.map((w) => `<dt>${esc(w.w)}</dt><dd>${esc(w.d)}</dd>`).join('')}</dl></details>` : ''}
    <div class="gd-calls"><a class="mn-129" href="tel:129"><span aria-hidden="true">${icon('phone')}</span><span><b>지원금은 129</b><small>보건복지상담센터</small></span></a>
      <a class="mn-129" href="tel:1350"><span aria-hidden="true">${icon('phone')}</span><span><b>휴가·휴직 급여는 1350</b><small>고용노동부 고객상담센터</small></span></a></div>
    <p class="disclaimer">공식 안내를 공구콕이 쉬운 말로 줄였어요. 서류는 기관·상황마다 더 달라질 수 있으니 신청 전에 꼭 확인하세요.</p>
    <p class="party-foot">${esc(checkedDate(JK.parseDate(G.checkedAt)))} 확인</p>`;
  open.forEach((id) => { const d = document.querySelector(`.gd-card[data-guide-card="${CSS.escape(id)}"]`); if (d) d.open = true; });
}

document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-guide" class="tab" hidden><button type="button" class="link-btn back-link" data-tab="money">← 받을 돈 달력</button><div id="guideContent"></div></section>');
function guideSave(patch) {
  state.guide = { ...guideState(), ...patch };
  if (!save().ok) toast('저장 공간이 부족해요.');
}
document.addEventListener('change', (e) => {
  const c = e.target.closest('[data-guide-doc]'); if (!c) return;
  guideSave({ docs: { ...guideState().docs, [c.dataset.guideDoc]: c.checked } });
  const y = window.scrollY; renderGuide(); window.scrollTo(0, y);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-guide-work],[data-guide-done],[data-guide-ask],[data-guide-ok]'); if (!b) return;
  const y = window.scrollY;
  if (b.dataset.guideWork) {
    const g = guideState(), next = { ...g, [b.dataset.guideWork]: b.dataset.v };
    guideSave({ [b.dataset.guideWork]: b.dataset.v, asking: g.asking && !!(next.momWork && next.dadWork) });
  } else if (b.dataset.guideDone) {
    const id = b.dataset.guideDone, on = !guideState().done[id];
    guideSave({ done: { ...guideState().done, [id]: on } });
    renderGuide(); window.scrollTo(0, y);
    const again = document.querySelector(`[data-guide-done="${CSS.escape(id)}"]`); if (again && on) react(again, 'is-popping');
    return;
  } else guideSave({ asking: b.hasAttribute('data-guide-ask') });
  renderGuide(); window.scrollTo(0, y);
});
