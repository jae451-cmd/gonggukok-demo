/* 받을 돈 계산기: 부모급여·아동수당·첫만남이용권 + 육아휴직 급여(엄마·아빠)를 생후 개월별로 합쳐 보여 줌.
 * 계산은 JK.benefitPlan(core.js), 금액은 MONEY_DATA.calc(money-data.js). 입력값(월급 등)은 이 폰(state.calc)에만 저장 */
const CALC_DEFAULT = { order: 1, region: 'metro', daycare: '', single: false, mom: { wage: '', months: 12, start: 3 }, dad: { wage: '', months: 0, start: 3 }, quit: { wage: '', band: 1, over50: false, start: 3, include: false } };
const CALC_PARTS = [
  { k: 'mom', label: '엄마 육아휴직', color: '#FF7A59' },
  { k: 'dad', label: '아빠 육아휴직', color: '#5B8DB8' },
  { k: 'parent', label: '부모급여', color: '#3B9B74' },
  { k: 'child', label: '아동수당', color: '#E0B53A' },
  { k: 'voucher', label: '첫만남이용권', color: '#9B7BC8' },
  { k: 'quit', label: '실업급여', color: '#C75B7A' }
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
    dad: { wage: num(c.dad?.wage) * 10000, months: num(c.dad?.wage) ? num(c.dad?.months) : 0, start: num(c.dad?.start) },
    quit: { wage: num(c.quit?.wage) * 10000, band: Number(c.quit?.band ?? 1), over50: !!c.quit?.over50, start: num(c.quit?.start ?? 3), include: !!c.quit?.include }
  };
}

function calcPersonFields(who, label, v) {
  return `<fieldset class="cc-person cc-person--${who}"><legend><span class="cc-person__ico" aria-hidden="true"><img src="assets/img/kok-${who === 'dad' ? 'dad' : 'mom'}.webp" alt="" width="40" height="40"></span>${label}</legend>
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
    who(c.single ? '부모' : '엄마', c.mom, p.mom), ...(c.single ? [] : [who('아빠', c.dad, p.dad)]),
    ...(p.quit.wage ? [`퇴사 시 실업급여 계산 (월 ${Number(c.quit.wage).toLocaleString('ko-KR')}만)`] : [])];
}
function renderCalc() {
  const C = window.MONEY_DATA.calc, saved = !!state.calc?.saved, editing = !saved || calcEditing;
  if (editing && !calcDraft) calcDraft = JSON.parse(JSON.stringify(calcSaved()));
  const c = calcDraft || calcSaved();
  const seg = (key, opts) => `<div class="cc-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-calc-pick="${key}" data-v="${esc(v)}" aria-pressed="${String(c[key]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
  const foot = `<a class="mn-129" href="tel:1350"><span aria-hidden="true">${icon('phone')}</span><span><b>육아휴직 급여는 1350</b><small>고용노동부 고객상담센터에 물어보세요</small></span></a>
    <p class="disclaimer"><b>참고용이에요.</b> 대략적인 예상 금액이라 실제와 많이 다를 수 있어요. 실제 금액은 고용센터·주민센터 확인 결과를 따라요. 지역 출산지원금은 빠져 있어요.</p>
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
    <p class="note">아래 조건을 넣고 저장하면 생후 24개월까지 매달 받을 돈을 합쳐 보여 줘요. 입력한 월급은 이 폰에만 저장돼요. <b>대략적인 참고용</b>이라 실제 금액과 달라질 수 있어요.</p>
    <section class="cc-form" aria-label="조건 넣기">
      <h2 data-icon="tt-edit" data-tone="peach">${iconBadge('tt-edit', 'peach')}조건 넣기</h2>
      <div class="cc-row"><span class="cc-label">몇째예요?</span>${seg('order', [[1, '첫째'], [2, '둘째 이상']])}</div>
      <div class="cc-row"><span class="cc-label">사는 곳 <small>아동수당</small></span>${seg('region', C.childByRegion.map((r) => [r.id, r.label]))}</div>
      <div class="cc-row"><label class="cc-field"><span>육아휴직 시작 <small>엄마·아빠 칸이 같이 바뀌어요</small></span><span class="cc-unit"><em>생후</em><input type="number" inputmode="numeric" min="0" max="36" data-calc="leaveAll" value="${esc(c.mom?.start)}"><em>개월</em></span></label></div>
      <div class="cc-row"><label class="cc-field"><span>어린이집 시작 <small>안 보내면 비워 두세요</small></span><span class="cc-unit"><em>생후</em><input type="number" inputmode="numeric" min="0" max="23" placeholder="-" data-calc="daycare" value="${esc(c.daycare)}"><em>개월</em></span></label></div>
      <label class="cc-check"><input type="checkbox" data-calc="single" ${c.single ? 'checked' : ''}> 한부모 가정이에요</label>
      ${calcPersonFields('mom', c.single ? '육아휴직하는 부모' : '엄마', c.mom)}
      ${c.single ? '' : calcPersonFields('dad', '아빠', c.dad)}
      <details class="cc-help"><summary>월 통상임금, 뭘 넣어요? (기본급만? 총액?)</summary>
        <p><b>기본급 + 매달 똑같이 나오는 수당</b>을 더한 금액이에요. 기본급만도, 월급 총액도 아니에요.</p>
        <ul><li><b>넣어요</b>: 기본급, 직책·직무·가족수당처럼 매달 정해진 수당</li>
          <li><b>빼요</b>: 야근·연장·휴일수당, 성과급, 달마다 금액이 달라지는 돈</li>
          <li>급여명세서에서 <b>매달 똑같이 찍히는 항목</b>만 더하면 돼요. 정기 상여금·식대는 회사마다 달라서 인사팀에 물어보세요.</li>
          <li>모르면 세전 월급에서 야근수당·성과급만 빼고 넣어 보세요.</li></ul></details>
      <p class="cc-hint">육아휴직을 안 하면 월급 칸을 비워 두세요. 육아휴직 급여는 고용보험에 180일 이상 가입했을 때 받아요. 시작 개월은 엄마·아빠 중 한쪽을 바꾸면 다른 쪽도 같이 바뀌어요.</p>
      ${`<fieldset class="cc-person cc-person--quit"><legend><span class="cc-person__ico" aria-hidden="true">${icon('wallet')}</span><span>그만두고 실업급여를 받는다면 <small>(선택)</small></span></legend>
        <label class="cc-field"><span>퇴사 전 월급 <small>세전 평균 · 야근수당·상여 포함 · 만 원</small></span><input type="number" inputmode="numeric" min="0" step="10" placeholder="예: 300" data-calc="quit.wage" value="${esc(c.quit?.wage)}"></label>
        <label class="cc-field"><span>고용보험 가입한 기간</span><select data-calc="quit.band">${C.jobseek.bands.map((l, i) => `<option value="${i}" ${Number(c.quit?.band ?? 1) === i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="cc-check"><input type="checkbox" data-calc="quit.over50" ${c.quit?.over50 ? 'checked' : ''}> 만 50세 이상이에요</label>
        <label class="cc-check"><input type="checkbox" data-calc="quit.include" ${c.quit?.include ? 'checked' : ''}> 달마다 표·합계에도 같이 넣기</label>
        ${c.quit?.include ? `<label class="cc-field"><span>실업급여 받기 시작 <small>퇴사한 뒤 아기 생후</small></span><span class="cc-unit"><em>생후</em><input type="number" inputmode="numeric" min="0" max="36" data-calc="quit.start" value="${esc(c.quit?.start ?? 3)}"><em>개월</em></span></label>` : ''}</fieldset>`}
      <button type="button" class="cc-save" data-calc-save>저장하고 계산하기</button>
      ${saved ? '<button type="button" class="cc-cancel" data-calc-cancel>바꾸지 않고 돌아가기</button>' : ''}
    </section>${foot}`;
}

function renderCalcResult() {
  const box = $('calcResult'); if (!box) return;
  const p = calcInput(), J = window.MONEY_DATA.calc.jobseek, q = JK.jobseekPay(p.quit.wage, p.quit.band, p.quit.over50, J);
  const r = JK.benefitPlan({ ...p, quit: p.quit.include && q.total ? { perDay: q.perDay, days: q.days, start: p.quit.start } : null }, window.MONEY_DATA.calc), T = r.totals;
  const birth = birthDate(), base = birth && JK.ageMonths(birth, now()) >= -12 ? birth : null;
  const top = Math.max(...r.rows.map((x) => x.total), 1);
  const parts = CALC_PARTS.filter((x) => T[x.k] > 0);
  const row = (x) => `<li><span class="cc-m"><b>${x.m}개월</b>${base ? `<small>${String(JK.addMonths(base, x.m).getFullYear()).slice(2)}.${JK.addMonths(base, x.m).getMonth() + 1}</small>` : ''}</span>
    <span class="cc-bar" aria-hidden="true">${parts.map((pt) => x[pt.k] ? `<i style="width:${x[pt.k] / top * 100}%;background:${pt.color}"></i>` : '').join('')}</span>
    <span class="cc-amt">${ccWon(x.total)}</span></li>`;
  const hint = p.single ? '' : r.special ? `<p class="cc-tip cc-tip--ok"><b>6+6 특례 적용</b> 두 사람 다 첫 ${r.special}개월은 월급 100%(상한 최대 450만 원)로 계산했어요.</p>`
    : p.mom.months && !p.dad.months ? `<p class="cc-tip"><b>${icon('bulb')} 아빠도 같이 쓰면</b> 아기 생후 18개월 안에 둘 다 육아휴직하면 첫 6개월까지 상한이 올라가요(6+6). 각각 3개월 이상 쓰면 휴직도 1년 6개월까지 늘어요.</p>` : '';
  const clipped = (p.mom.months > r.mom.months || (!p.single && p.dad.months > r.dad.months)) ? `<p class="cc-tip">육아휴직은 ${r.max === 18 ? '1년 6개월' : '1년'}까지라 그만큼만 계산했어요.</p>` : '';
  const quit = q.total ? `<section class="cc-quit"><h2 data-icon="tt-calculator" data-tone="peach">${iconBadge('tt-calculator', 'peach')}그만두면 실업급여는?</h2>
      <p class="cc-quit__sum">하루 <b>${q.perDay.toLocaleString('ko-KR')}원</b> × <b>${q.days}일</b> = 최대 <strong>${ccWon(q.total)}</strong> <small>(한 달 약 ${ccWon(q.perDay * 30)})</small></p>
      <ul><li>월급의 60%를 받되 하루 ${J.floorDay.toLocaleString('ko-KR')}~${J.capDay.toLocaleString('ko-KR')}원 안에서 정해져요. 육아휴직 급여와 같이 받을 수는 없어요.</li>
        <li><b>스스로 그만두면 원칙적으로 못 받아요.</b> 육아 때문이면 휴가·휴직을 신청했는데 회사가 안 해 줘서 그만둔 경우처럼 정해진 사유만 인정돼요. 휴직이 가능했는데 그만두면 대상이 아닐 수 있어요.</li>
        <li>퇴사 전 18개월 중 고용보험 가입 180일 이상이어야 해요. 아이 키우느라 바로 구직이 어려우면 퇴사 후 12개월 안에 고용센터에 알려서 최대 4년까지 늘릴 수 있어요.</li>
        <li>정확한 자격은 퇴사 전에 고용센터(1350)에 물어보세요. ${esc(checkedDate(JK.parseDate(J.checkedAt)))} 확인 · <a href="${esc(J.source.url)}" target="_blank" rel="noopener">${esc(J.source.name)}</a></li></ul></section>` : '';
  box.innerHTML = `<section class="cc-sum">
      <span class="cc-sum__ico" aria-hidden="true">${icon('wallet')}</span>
      <small>생후 24개월까지 받을 수 있는 돈 (예상)</small>
      <strong>${ccWon(r.rows.slice(0, 24).reduce((a, x) => a + x.total, 0))}</strong>
      <div class="cc-stack" aria-hidden="true">${parts.map((pt) => `<i style="flex:${T[pt.k]};background:${pt.color}"></i>`).join('')}</div>
      <ul class="cc-legend">${parts.map((pt) => `<li><i style="background:${pt.color}"></i>${pt.label}<b>${ccWon(T[pt.k])}</b></li>`).join('')}</ul>
      ${r.rows.length > 24 ? `<small class="cc-more">24개월 뒤 육아휴직분까지 더하면 ${ccWon(T.all)}</small>` : ''}
      <small class="cc-more">대략적인 참고용이에요. 실제 금액과 다를 수 있어요.</small>
    </section>${hint}${clipped}${T.quit ? '<p class="cc-tip"><b>실업급여도 합쳐서 보여 줘요</b> 퇴사한 사람은 그 기간 육아휴직 급여를 같이 못 받아요. 퇴사하는 쪽 육아휴직 개월은 0으로 바꿔서 보세요.</p>' : ''}${quit}
    <section class="cc-months"><h2 data-icon="tt-calendar" data-tone="blue">${iconBadge('tt-calendar', 'blue')}달마다 얼마?</h2>
      <ul class="cc-keys" aria-label="색깔 설명">${parts.map((pt) => `<li><i style="background:${pt.color}"></i>${pt.label}</li>`).join('')}</ul>
      <ul class="cc-list">${r.rows.slice(0, 12).map(row).join('')}</ul>
      <details class="cc-rest"><summary>${r.rows.length}개월까지 더 보기</summary><ul class="cc-list">${r.rows.slice(12).map(row).join('')}</ul></details>
    </section>`;
}

document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-calc" class="tab" hidden><button type="button" class="link-btn back-link" data-tab="money">← 받을 돈 달력</button><div id="calcContent"></div></section>');
function calcSet(path, value) { // 입력 중엔 초안만 바꿈(저장 버튼 전까지 state에 안 씀)
  if (path === 'leaveAll') { // 맨 위 '육아휴직 시작' → 엄마·아빠 시작 둘 다
    ['mom', 'dad'].forEach((k) => { calcDraft[k] = { ...calcDraft[k], start: value }; const el = document.querySelector(`[data-calc="${k}.start"]`); if (el) el.value = value; });
    return;
  }
  const [a, b] = path.split('.');
  if (b) calcDraft[a] = { ...calcDraft[a], [b]: value }; else calcDraft[a] = value;
  if (path !== 'mom.start' && path !== 'dad.start') return;
  // 한쪽 시작 개월을 바꾸면 다른 쪽도 항상 같이 바뀜(저장돼 있던 값이 달라도 맞춤)
  const other = a === 'mom' ? 'dad' : 'mom';
  calcDraft[other] = { ...calcDraft[other], start: value };
  const el = document.querySelector(`[data-calc="${other}.start"]`); if (el) el.value = value;
  const top = document.querySelector('[data-calc="leaveAll"]'); if (top) top.value = value;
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
