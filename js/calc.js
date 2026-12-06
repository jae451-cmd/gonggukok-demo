/* 받을 돈 계산기: 부모급여·아동수당·첫만남이용권 + 육아휴직 급여(엄마·아빠)를 생후 개월별로 합쳐 보여 줌.
 * 계산은 JK.benefitPlan(core.js), 금액은 MONEY_DATA.calc(money-data.js). 입력값(월급 등)은 이 폰(state.calc)에만 저장 */
const CALC_DEFAULT = { order: 1, region: 'metro', daycare: '', single: false, mom: { wage: '', months: 12, start: 3 }, dad: { wage: '', months: 0, start: 0 } };
const CALC_PARTS = [
  { k: 'mom', label: '엄마 육아휴직', color: '#FF7A59' },
  { k: 'dad', label: '아빠 육아휴직', color: '#5B8DB8' },
  { k: 'parent', label: '부모급여', color: '#3B9B74' },
  { k: 'child', label: '아동수당', color: '#E0B53A' },
  { k: 'voucher', label: '첫만남이용권', color: '#9B7BC8' }
];
const ccWon = (n) => { const v = Math.round(n / 1000) / 10; return v.toLocaleString('ko-KR') + '만 원'; };

// 저장 흐름: 처음엔 조건 넣기 → [저장하고 계산하기] → 결과(맨 위 "내 조건" + [조건 바꾸기]). 입력 중엔 calcDraft만 바뀌고 저장 버튼을 눌러야 state.calc에 저장
let calcDraft = null, calcEditing = false;
const calcSaved = () => ({ ...CALC_DEFAULT, ...state.calc });
function calcInput(c = calcSaved()) {
  const C = window.MONEY_DATA.calc;
  const num = (v) => Math.max(0, Number(v) || 0);
  return {
    order: Number(c.order) || 1,
    child: (C.childByRegion.find((r) => r.id === c.region) || C.childByRegion[0]).amt,
    daycareFrom: c.daycare === '' ? null : num(c.daycare),
    single: !!c.single,
    // 월급을 안 넣으면 그 사람 육아휴직은 빼고 계산(하한 70만 원이 저절로 붙지 않게)
    mom: { wage: num(c.mom?.wage) * 10000, months: num(c.mom?.wage) ? num(c.mom?.months) : 0, start: num(c.mom?.start) },
    dad: { wage: num(c.dad?.wage) * 10000, months: num(c.dad?.wage) ? num(c.dad?.months) : 0, start: num(c.dad?.start) }
  };
}

function calcPersonFields(who, label, v) {
  return `<fieldset class="cc-person cc-person--${who}"><legend><span class="cc-person__ico" aria-hidden="true">${icon(who === 'dad' ? 'tt-user-sage' : 'tt-user-warm')}</span>${label}</legend>
    <label class="cc-field"><span>월 통상임금 <small>세전 · 만 원</small></span><input type="number" inputmode="numeric" min="0" step="10" placeholder="예: 300" data-calc="${who}.wage" value="${esc(v.wage)}"></label>
    <div class="cc-two">
      <label class="cc-field"><span>육아휴직</span><span class="cc-unit"><input type="number" inputmode="numeric" min="0" max="18" data-calc="${who}.months" value="${esc(v.months)}"><em>개월</em></span></label>
      <label class="cc-field"><span>시작</span><span class="cc-unit"><em>생후</em><input type="number" inputmode="numeric" min="0" max="36" data-calc="${who}.start" value="${esc(v.start)}"><em>개월</em></span></label>
    </div></fieldset>`;
}

function calcSummary(c) {
  const C = window.MONEY_DATA.calc, p = calcInput(c);
  const who = (label, v, x) => x.wage ? `${label} 월 ${Number(v.wage).toLocaleString('ko-KR')}만 · ${x.months}개월(생후 ${x.start}개월부터)` : `${label} 육아휴직 안 함`;
  return [Number(c.order) >= 2 ? '둘째 이상' : '첫째', (C.childByRegion.find((r) => r.id === c.region) || C.childByRegion[0]).label,
    c.daycare === '' ? '어린이집 안 보냄' : `어린이집 생후 ${c.daycare}개월부터`, ...(c.single ? ['한부모'] : []),
    who(c.single ? '부모' : '엄마', c.mom, p.mom), ...(c.single ? [] : [who('아빠', c.dad, p.dad)])];
}
function renderCalc() {
  const C = window.MONEY_DATA.calc, saved = !!state.calc?.saved, editing = !saved || calcEditing;
  if (editing && !calcDraft) calcDraft = JSON.parse(JSON.stringify(calcSaved()));
  const c = calcDraft || calcSaved();
  const seg = (key, opts) => `<div class="cc-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-calc-pick="${key}" data-v="${esc(v)}" aria-pressed="${String(c[key]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
  const foot = `<a class="mn-129" href="tel:1350"><span aria-hidden="true">${icon('phone')}</span><span><b>육아휴직 급여는 1350</b><small>고용노동부 고객상담센터에 물어보세요</small></span></a>
    <p class="disclaimer">예상 금액이에요. 실제 금액은 고용센터·주민센터 확인 결과를 따라요. 지역 출산지원금은 빠져 있어요.</p>
    <p class="sample-source">출처: ${C.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')} · 부모급여·아동수당·첫만남은 받을 돈 달력 출처 · ${esc(checkedDate(JK.parseDate(C.checkedAt)))} 확인</p>`;
  const head = `<div class="ph-head"><p>우리 집은 얼마?</p><h1 data-icon="tt-calculator" data-tone="mint">${iconBadge('tt-calculator', 'mint')}받을 돈 계산기</h1></div>`;
  if (!editing) {
    $('calcContent').innerHTML = `${head}
      <section class="cc-mine"><div class="cc-mine__top"><b>내 조건</b><button type="button" class="cc-edit" data-calc-edit>조건 바꾸기</button></div>
        <ul>${calcSummary(c).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
      <div id="calcResult"></div>
      <button type="button" class="care-entry mn-calc-entry" data-tab="guide"><span class="mn-ico mn-ico--mother" aria-hidden="true">${icon('tt-compass')}</span><span><b>어떻게 신청해요?</b><small>필요 서류와 순서는 신청 길잡이에서</small></span><span aria-hidden="true">→</span></button>${foot}`;
    renderCalcResult();
    return;
  }
  $('calcContent').innerHTML = `${head}
    <ol class="cc-steps" aria-label="순서"><li class="is-on">조건 넣기</li><li>저장</li><li>결과 보기</li></ol>
    <p class="note">아래 조건을 넣고 저장하면 생후 24개월까지 매달 받을 돈을 합쳐 보여 줘요. 입력한 월급은 이 폰에만 저장돼요.</p>
    <section class="cc-form" aria-label="조건 넣기">
      <h2 data-icon="tt-edit" data-tone="peach">${iconBadge('tt-edit', 'peach')}조건 넣기</h2>
      <div class="cc-row"><span class="cc-label">몇째예요?</span>${seg('order', [[1, '첫째'], [2, '둘째 이상']])}</div>
      <div class="cc-row"><span class="cc-label">사는 곳 <small>아동수당</small></span>${seg('region', C.childByRegion.map((r) => [r.id, r.label]))}</div>
      <div class="cc-row"><label class="cc-field"><span>어린이집 시작 <small>안 보내면 비워 두세요</small></span><span class="cc-unit"><em>생후</em><input type="number" inputmode="numeric" min="0" max="23" placeholder="-" data-calc="daycare" value="${esc(c.daycare)}"><em>개월</em></span></label></div>
      <label class="cc-check"><input type="checkbox" data-calc="single" ${c.single ? 'checked' : ''}> 한부모 가정이에요</label>
      ${calcPersonFields('mom', c.single ? '육아휴직하는 부모' : '엄마', c.mom)}
      ${c.single ? '' : calcPersonFields('dad', '아빠', c.dad)}
      <p class="cc-hint">통상임금은 기본급과 매달 고정으로 받는 수당이에요. 모르면 세전 월급으로 넣어 보세요. 육아휴직을 안 하면 월급 칸을 비워 두세요. 육아휴직 급여는 고용보험에 180일 이상 가입했을 때 받아요.</p>
      <button type="button" class="cc-save" data-calc-save>저장하고 계산하기</button>
      ${saved ? '<button type="button" class="cc-cancel" data-calc-cancel>바꾸지 않고 돌아가기</button>' : ''}
    </section>${foot}`;
}

function renderCalcResult() {
  const box = $('calcResult'); if (!box) return;
  const p = calcInput(), r = JK.benefitPlan(p, window.MONEY_DATA.calc), T = r.totals;
  const birth = birthDate(), base = birth && JK.ageMonths(birth, now()) >= -12 ? birth : null;
  const top = Math.max(...r.rows.map((x) => x.total), 1);
  const parts = CALC_PARTS.filter((x) => T[x.k] > 0);
  const row = (x) => `<li><span class="cc-m"><b>${x.m}개월</b>${base ? `<small>${String(JK.addMonths(base, x.m).getFullYear()).slice(2)}.${JK.addMonths(base, x.m).getMonth() + 1}</small>` : ''}</span>
    <span class="cc-bar" aria-hidden="true">${parts.map((pt) => x[pt.k] ? `<i style="width:${x[pt.k] / top * 100}%;background:${pt.color}"></i>` : '').join('')}</span>
    <span class="cc-amt">${ccWon(x.total)}</span></li>`;
  const hint = p.single ? '' : r.special ? `<p class="cc-tip cc-tip--ok"><b>6+6 특례 적용</b> 두 사람 다 첫 ${r.special}개월은 월급 100%(상한 최대 450만 원)로 계산했어요.</p>`
    : p.mom.months && !p.dad.months ? `<p class="cc-tip"><b>${icon('bulb')} 아빠도 같이 쓰면</b> 아기 생후 18개월 안에 둘 다 육아휴직하면 첫 6개월까지 상한이 올라가요(6+6). 각각 3개월 이상 쓰면 휴직도 1년 6개월까지 늘어요.</p>` : '';
  const clipped = (p.mom.months > r.mom.months || (!p.single && p.dad.months > r.dad.months)) ? `<p class="cc-tip">육아휴직은 ${r.max === 18 ? '1년 6개월' : '1년'}까지라 그만큼만 계산했어요.</p>` : '';
  box.innerHTML = `<section class="cc-sum">
      <span class="cc-sum__ico" aria-hidden="true">${icon('wallet')}</span>
      <small>생후 24개월까지 받을 수 있는 돈 (예상)</small>
      <strong>${ccWon(r.rows.slice(0, 24).reduce((a, x) => a + x.total, 0))}</strong>
      <div class="cc-stack" aria-hidden="true">${parts.map((pt) => `<i style="flex:${T[pt.k]};background:${pt.color}"></i>`).join('')}</div>
      <ul class="cc-legend">${parts.map((pt) => `<li><i style="background:${pt.color}"></i>${pt.label}<b>${ccWon(T[pt.k])}</b></li>`).join('')}</ul>
      ${r.rows.length > 24 ? `<small class="cc-more">24개월 뒤 육아휴직분까지 더하면 ${ccWon(T.all)}</small>` : ''}
    </section>${hint}${clipped}
    <section class="cc-months"><h2 data-icon="tt-calendar" data-tone="blue">${iconBadge('tt-calendar', 'blue')}달마다 얼마?</h2>
      <ul class="cc-list">${r.rows.slice(0, 12).map(row).join('')}</ul>
      <details class="cc-rest"><summary>${r.rows.length}개월까지 더 보기</summary><ul class="cc-list">${r.rows.slice(12).map(row).join('')}</ul></details>
    </section>`;
}

document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-calc" class="tab" hidden><button type="button" class="link-btn back-link" data-tab="money">← 받을 돈 달력</button><div id="calcContent"></div></section>');
function calcSet(path, value) { // 입력 중엔 초안만 바꿈(저장 버튼 전까지 state에 안 씀)
  const [a, b] = path.split('.');
  if (b) calcDraft[a] = { ...calcDraft[a], [b]: value }; else calcDraft[a] = value;
}
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-calc]'); if (!el || !calcDraft) return;
  calcSet(el.dataset.calc, el.type === 'checkbox' ? el.checked : el.value);
  if (el.type === 'checkbox') renderCalc();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-calc-pick],[data-calc-save],[data-calc-edit],[data-calc-cancel]'); if (!b) return;
  if (b.dataset.calcPick) {
    calcSet(b.dataset.calcPick, b.dataset.v);
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    return;
  }
  if (b.hasAttribute('data-calc-save')) {
    state.calc = { ...calcDraft, saved: true };
    if (!save().ok) toast('저장 공간이 부족해요.'); else toast('조건을 저장했어요.');
  }
  calcEditing = b.hasAttribute('data-calc-edit');
  calcDraft = null;
  renderCalc(); window.scrollTo(0, 0);
});
