/* 지금콕 웹 앱 — 화면 담당. 계산은 core.js(JK) */
const CONFIG = {
  // 구글 시트 Apps Script 웹앱 주소(…/exec). 비워 두면 샘플 데이터로 동작합니다.
  DATA_URL: '',
  // 카카오톡 채널 주소 (예: https://pf.kakao.com/_xxxxx). 비워 두면 메뉴를 숨깁니다.
  KAKAO_CHANNEL_URL: ''
  // 셀러 제보는 DATA_URL(같은 Apps Script)로 보내져 시트의 '제보' 탭에 쌓입니다.
};

const { BANDS, CATS } = JK;
const LS_KEY = 'jigeumkok.v1';
const DEMO = !CONFIG.DATA_URL;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => Number(n).toLocaleString('ko-KR') + '원';

/* ---------- 저장 (이 브라우저에만) ---------- */
function load() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* 저장 안 돼도 화면은 동작 */ } }
// state: { birth, cats:[], done:{}, likes:[], seen:[] }
let state = load();
let showSwipeHint = !state.swipeSeen;
let data = { deals: [], info: [] };
let tab = 'home', viewBand = null, filterCat = null, agendaScope = 'mine', newIds = new Set();
let homeView = 'dashboard', dealScope = 'all', infoExpanded = false;
let allAges = false, sortOrder = 'closing', sellerFilter = null, agendaMode = 'month', onlyLiked = false;
let monthOffset = 0, selectedDay = null, weekDay = null;
const CAT_KEYS = ['feed','sleep','bath','travel','toys','mom'];
const CAT_PATHS = ['M9 3h6v4l3 4v9H6v-9l3-4ZM9 13h6M9 17h4','M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11Z','M3 12h18l-2 7H5ZM6 12V6a3 3 0 0 1 6 0M7 21v-2m10 2v-2','M5 4h3l3 9h8l2-7H9M11 13l-2 4h10M10 21h.01M18 21h.01','M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M3 10h18M12 10v11','M8 4h8v4l3 3v10H5V11l3-3ZM8 14h8'];
function catIcon(c) { const i = CATS.indexOf(c); return `<span class="cat-circle cat-${CAT_KEYS[i] || 'feed'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CAT_PATHS[i] || CAT_PATHS[0]}"/></svg><i>✓</i></span>`; }
function categoryButtons(selected, attr = 'data-category') { return CATS.map(c => `<button type="button" class="category" ${attr}="${esc(c)}" aria-pressed="${selected === c}">${catIcon(c)}<span>${esc(c)}</span></button>`).join(''); }
function photo(d) { const key = CAT_KEYS[CATS.indexOf(d.category)] || 'feed'; return `<img class="product-photo" src="${esc(d.image || 'assets/sample/cat-' + key + '.webp')}" data-fallback="assets/sample/cat-${key}.webp" alt="${esc(d.category)} 연출 예시" loading="lazy" width="640" height="480">`; }
document.addEventListener('error', e => { const img=e.target; if (img.matches?.('img[data-fallback]')) { if (!img.dataset.failed) { img.dataset.failed='1'; img.src=img.dataset.fallback; } else { img.hidden=true; img.parentElement.classList.add('photo-failed'); } } }, true);

const now = () => JK.startOfDay(new Date());
const birthDate = () => JK.parseDate(state.birth);
const myBand = () => JK.bandOf(JK.ageMonths(birthDate(), now()));
const dealById = (id) => data.deals.find((d) => String(d.id) === String(id));
const liked = (id) => (state.likes || []).includes(String(id));

/* ---------- 작은 도우미 ---------- */
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  react(t, 'is-entering');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, 2200);
}
function react(el, name) {
  if (!el) return;
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
}
function renderChips(box, list, isOn, onToggle) {
  box.innerHTML = list.map((c) => `<button type="button" class="chip" aria-pressed="${isOn(c)}" data-v="${esc(c)}">${esc(c)}</button>`).join('');
  box.onclick = (ev) => { const b = ev.target.closest('.chip'); if (b) onToggle(b.dataset.v); };
}
function icsHref(ev, dealId) {
  // 시트 연결 후에는 Apps Script가 .ics 파일을 직접 내려줌 (아이폰 사파리 호환이 더 좋음)
  if (!DEMO && dealId) return CONFIG.DATA_URL + '?ics=' + encodeURIComponent(dealId);
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(JK.icsText(ev));
}
function calMenu(ev, key, dealId) {
  return `<div class="cal-menu" data-menu="${esc(key)}" hidden>
    <a href="${JK.gcalUrl(ev)}" target="_blank" rel="noopener">구글 캘린더<small>알림은 내 캘린더 기본 설정대로</small></a>
    <a href="${icsHref(ev, dealId)}" download="jigeumkok-${esc(key)}.ics">아이폰·기타 캘린더<small>당일 아침 9시 알림</small></a>
  </div>`;
}

/* ---------- 공구 카드 ---------- */
function detailCard(d, opts = {}) {
  const st = JK.dealStatus(d, now());
  const ad = d.ad && d.ad !== '없음';
  const isNew = newIds.has(String(d.id));
  if (!st) {
    return `<article class="deal deal--ended"><div class="deal__head"><div><span class="tag tag--wait">끝난 공구</span></div>
      ${likeBtn(d)}</div><h3>${esc(d.product)}</h3><div class="meta">${esc(d.openDate)} ~ ${esc(d.closeDate)}</div></article>`;
  }
  const s = JK.parseDate(d.openDate)>now() ? null : JK.savings(d);
  const when = s && s.checkedAt ? JK.md(s.checkedAt) + ' · ' : '';
  const saveHtml = !s ? '' : s.strong
    ? `<div class="save"><b>${s.pct}% 저렴해요 (${won(s.diff)})</b><small>${esc(when)}${esc(s.source)} 최저가 ${won(s.low)} 기준 · 배송비·옵션에 따라 달라질 수 있어요</small></div>`
    : `<div class="save save--soft">${esc(s.source)} 최저가와 비슷해요 (${won(s.diff)} 저렴)<small>${esc(when)}${esc(s.source)} 최저가 ${won(s.low)} 기준</small></div>`;
  const ev = JK.dealEvent(d, st);
  const key = 'd' + d.id;
  return `<article class="deal">
    <div class="deal__head">
      <div>${st.tags.map((t) => `<span class="tag tag--${t.key}">${esc(t.label)}</span>`).join('')}${isNew ? '<span class="tag tag--new">NEW</span>' : ''}<span class="tag">${esc(d.category)}</span>${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}</div>
      ${likeBtn(d)}
    </div>
    <h3>${esc(d.product)}</h3>
    <div class="price">${JK.parseDate(d.openDate) > now() ? '오픈 알림 받기(캘린더)' : won(d.price)}</div>
    ${saveHtml}
    <div class="meta">${esc(JK.md(JK.parseDate(d.openDate)))} ~ ${esc(JK.md(JK.parseDate(d.closeDate)))} · ${esc(d.seller)}</div>
    <div class="actions">
      <button type="button" class="act-cal" data-toggle="${esc(key)}"><span class="cal-label">${st.calWord}일 캘린더에</span></button>
      ${JK.parseDate(d.openDate)>now() ? '' : `<a class="act-go" href="${esc(d.link)}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}">공구 보러 가기</a>`}
      ${calMenu(ev, key, d.id)}
    </div>
    <div class="deal__foot">
      ${ad ? `<span class="ad-note">[광고] ${esc(d.ad)} · 이 링크로 구매하면 지금콕이 수수료를 받을 수 있어요.</span>` : '<span></span>'}
      ${opts.noShare ? '' : `<button type="button" class="share" data-share="${esc(d.id)}">공유</button>`}
    </div>
  </article>`;
}
function dealCard(d, opts = {}) {
  const st = JK.dealStatus(d, now()), s = JK.savings(d), future = JK.parseDate(d.openDate) > now();
  const ad = d.ad && d.ad !== '없음', key = 'd' + d.id;
  return `<article class="deal photo-deal ${opts.row ? 'photo-row' : ''}">
    <div class="photo-wrap"><button class="photo-open" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세">${photo(d)}<span class="photo-status">${esc(st?.tags[0]?.label || '끝난 공구')}</span><span class="photo-caption">연출 예시</span></button>${likeBtn(d)}</div>
    <div class="photo-copy">${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}<button class="product-name" data-open="${esc(d.id)}"><h3>${esc(d.product)}</h3></button>
    ${future ? '<p class="opening-copy">오픈 알림 받기</p>' : `<div class="price">${won(d.price)}</div>`}
    ${!future && s ? s.strong ? `<div class="save"><b>${s.pct}% 저렴해요</b></div>` : '<div class="save save--soft">최저가와 비슷해요</div>' : ''}
    ${s && !future ? `<small class="price-proof">${esc(s.source)} · ${esc(s.checkedAt ? JK.md(s.checkedAt) : '')} · 최저가 ${won(s.low)} 기준${s.strong ? ' · ' + won(s.diff) + ' 차이' : ''}</small>` : ''}
    ${st ? `<div class="actions"><button class="act-cal" data-toggle="${esc(key)}" aria-label="${future ? '오픈일' : st.calWord+'일'} 캘린더에"><span class="cal-label">캘린더</span></button>${!future ? `<a class="act-go" href="${esc(d.link)}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}">공구 보러 가기</a>` : ''}</div>` : ''}
    ${st ? calMenu(JK.dealEvent(d, st), key, d.id) : ''}</div></article>`;
}
function likeBtn(d) {
  const on = liked(d.id);
  return `<button type="button" class="like" data-like="${esc(d.id)}" aria-pressed="${on}" aria-label="찜하기">${on ? '♥' : '♡'}</button>`;
}

/* ---------- 탭: 우리 아기 ---------- */
function renderHome() {
  const n = now(), birth = birthDate();
  const months = JK.ageMonths(birth, n);
  const mine = myBand(), band = viewBand || mine;

  $('ageTitle').innerHTML = band !== mine
    ? `<mark>${esc(band.label)}</mark> 보기`
    : months < 0 ? `출산 <mark>D-${JK.daysBetween(birth, n)}</mark>` : `우리 아기 <mark>${months}개월</mark>`;
  $('bandSelect').innerHTML = BANDS.map((b) => `<option value="${b.id}" ${b === band ? 'selected' : ''}>${esc(b.label)}${b === mine ? ' (우리 아기)' : ''}</option>`).join('');
  $('homeDate').textContent = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(n);
  $('homeDashboard').hidden = homeView !== 'dashboard';
  $('homeDeals').hidden = homeView !== 'deals';
  $('tab-home').classList.toggle('is-deal-list', homeView === 'deals');

  // 챙길 것: 이 구간 항목 + (우리 아기 구간일 때) 지금 시기인 항목
  const done = state.done || {};
  const visible = data.info.filter((i) => DEMO || i.status === '확인');
  const rows = visible.filter((i) => JK.bandIds(i.band).includes(band.id)
    || (band === mine && (JK.windowOf(i, birth, n) || {}).phase === 'now'));
  const windows = rows.map((i) => band === mine ? JK.windowOf(i, birth, n) : null);
  const urgent = rows.map((i, idx) => ({ idx, done: !!done[i.kind + '|' + i.text], w: windows[idx] }))
    .sort((a, b) => (a.w?.phase !== 'now') - (b.w?.phase !== 'now') || a.done - b.done || (a.w?.end || Infinity) - (b.w?.end || Infinity))[0]?.idx;
  $('infoList').innerHTML = rows.length ? rows.map((i, idx) => {
    const key = i.kind + '|' + i.text;
    const w = windows[idx];
    const src = i.sourceUrl ? `<a href="${esc(i.sourceUrl)}" target="_blank" rel="noopener">${esc(i.sourceName)}</a>` : esc(i.sourceName);
    let win = '';
    if (w) {
      const ev = { uid: 'info-' + JK.ymd(w.start) + '-' + idx, title: `[지금콕] ${i.text}`, details: `기간 ${JK.iso(w.start)} ~ ${JK.iso(w.end)}\n출처: ${i.sourceName}\n일반 정보예요. 아이 상태는 소아청소년과 전문의와 상담하세요.`, start: w.start, endExclusive: JK.addDays(w.end, 1) };
      win = `<div class="win win--${w.phase}">${esc(w.label)}</div>
        ${w.phase !== 'after' ? calMenu(ev, 'i' + idx) : ''}`;
    }
    return `<div class="info" ${!infoExpanded && idx !== urgent ? 'hidden' : ''}>
      <label class="care-tick" for="ck${idx}"><input type="checkbox" id="ck${idx}" aria-label="${esc(i.text)}" data-k="${esc(key)}" ${done[key] ? 'checked' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6"/><path class="checkmark" d="m7 12 3 3 7-7"/></svg></label>
      <div class="care-copy"><label for="ck${idx}">${esc(i.text)}</label><div><span class="tag">${esc(i.kind)}</span>${i.status !== '확인' ? '<span class="tag tag--wait">확인 전</span>' : ''}</div></div>
      ${w && w.phase !== 'after' ? `<button type="button" class="link-btn care-calendar" data-toggle="i${idx}">캘린더에</button>` : ''}
      ${win}<small class="care-source">출처: ${src}</small></div>`;
  }).join('') : '<p class="empty">이 개월 정보는 정리 중이에요.</p>';
  $('careExpand').textContent = infoExpanded ? '접기' : '전체 보기';
  $('careExpand').setAttribute('aria-expanded', String(infoExpanded));
  updateHomeProgress();

  // 공구
  const cats = state.cats && state.cats.length ? state.cats : null;
  const matched = data.deals.map((d) => ({ d, st: JK.dealStatus(d, n) })).filter(({ d, st }) => st && JK.bandIds(d.bands).includes(band.id));
  let list = allAges ? data.deals.map(d => ({d, st:JK.dealStatus(d,n)})).filter(x=>x.st) : [...matched];
  $('todayCount').textContent = list.filter(({ st }) => st.tags.some((t) => t.key === 'open')).length;
  $('closingCount').textContent = list.filter(({ st }) => st.tags.some((t) => t.key === 'closing')).length;
  $('savedCount').textContent = (state.likes || []).map(dealById).filter((d) => d && JK.dealStatus(d, n)).length;
  $('allDealsButton').textContent = `전체 공구 보기 (${list.length}개)`;
  const preview = [...matched].sort((a, b) => (JK.daysBetween(JK.parseDate(a.d.closeDate),n)!==0)-(JK.daysBetween(JK.parseDate(b.d.closeDate),n)!==0) || a.st.order - b.st.order).slice(0, 5);
  $('pickTitle').textContent = months<0 ? '출산 준비 픽' : `${months}개월 아기 픽`;
  $('miniDeals').innerHTML = preview.length ? preview.map(({d})=>dealCard(d)).join('') : '<p class="empty">지금 이 개월에 열린 공구가 없어요.</p>';
  $('miniAdNote').hidden = !preview.some(({ d }) => d.ad && d.ad !== '없음');
  if (dealScope !== 'all') list = list.filter(({ st }) => st.tags.some((t) => t.key === (dealScope === 'today' ? 'open' : 'closing')));
  $('dealViewTitle').textContent = dealScope === 'today' ? '오늘 오픈' : dealScope === 'closing' ? '마감 임박' : '지금 열린 공구';
  const chipCats = ['전체', ...CATS];
  if (filterCat && !chipCats.includes(filterCat)) filterCat = null;
  $('filterChips').innerHTML = `<button class="category" data-category="전체" aria-pressed="${!filterCat}"><span class="cat-circle">모두</span><span>전체</span></button>` + categoryButtons(filterCat);
  if (filterCat) list = list.filter(({ d }) => d.category === filterCat);
  list.sort((a, b) => (cats ? cats.includes(b.d.category) - cats.includes(a.d.category) : 0) || a.st.order - b.st.order);
  if (sellerFilter) list = list.filter(({d})=>d.seller===sellerFilter);
  list.sort((a,b)=> sortOrder === 'saving' ? (JK.savings(b.d)?.pct || 0)-(JK.savings(a.d)?.pct || 0) : sortOrder === 'new' ? (JK.parseDate(b.d.createdAt)||0)-(JK.parseDate(a.d.createdAt)||0) : JK.parseDate(a.d.closeDate)-JK.parseDate(b.d.closeDate));
  $('dealCount').textContent = list.length + '개';
  $('dealList').innerHTML = list.length ? list.map(({ d }) => dealCard(d)).join('')
    : '<p class="empty panel">지금 이 개월에 열린 공구가 없어요.</p>';
  renderHomeExtras(matched.map(x=>x.d), months, rows, windows);
}
function updateHomeProgress() {
  const checks = [...$('infoList').querySelectorAll('input[data-k]')];
  const completed = checks.filter((c) => c.checked).length;
  $('careCount').textContent = completed + '/' + checks.length;
  $('careProgress').max = checks.length || 1;
  $('careProgress').value = completed;
  $('careProgress').setAttribute('aria-label', `이번 달 챙길 것 ${completed}/${checks.length} 완료`);
}

/* ---------- 탭: 일정 ---------- */
function renderAgendaList() {
  const n = now(), band = myBand();
  document.querySelectorAll('.seg__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scope === agendaScope)));
  const deals = agendaDeals();
  const items = JK.agenda(deals, n, 14);
  if (!items.length) { $('agendaList').innerHTML = '<p class="empty panel">앞으로 2주 동안 잡힌 일정이 없어요.</p>'; return; }
  const groups = [];
  items.forEach((it) => {
    const k = JK.iso(it.date);
    if (!groups.length || groups[groups.length - 1].k !== k) groups.push({ k, date: it.date, items: [] });
    groups[groups.length - 1].items.push(it);
  });
  const dayName = (d) => { const diff = JK.daysBetween(d, n); return diff === 0 ? '오늘' : diff === 1 ? '내일' : '일월화수목금토'[d.getDay()] + '요일'; };
  $('agendaList').innerHTML = groups.map((g) => `<div class="agenda">
    <h2 class="agenda__day">${JK.md(g.date)} <span>${dayName(g.date)}</span></h2>
    ${g.items.map(({ kind, d }) => `<button type="button" class="agenda__row" data-open="${esc(d.id)}">${photo(d)}
      <span class="tag ${kind === '마감' ? 'tag--closing' : 'tag--open'}">${kind}</span>
      <span class="agenda__name">${esc(d.product)}</span>
      <span class="agenda__price">${won(d.price)}</span>${liked(d.id) ? '<span class="agenda__like">♥</span>' : ''}
    </button>`).join('')}
  </div>`).join('') + '<p class="note">앞으로 2주 일정이에요. 눌러서 자세히 보기. 빠진 공구가 있으면 <button type="button" class="link-btn" data-tab="report">제보해 주세요</button></p>';
}

/* ---------- 탭: 찜 ---------- */
function renderLikes() {
  const ids = state.likes || [];
  const deals = ids.map(dealById).filter(Boolean);
  const n = now();
  deals.sort((a, b) => { const sa = JK.dealStatus(a, n), sb = JK.dealStatus(b, n); return (sa ? sa.order : 99) - (sb ? sb.order : 99); });
  const active = deals.filter(d=>JK.dealStatus(d,n)), ended=deals.filter(d=>!JK.dealStatus(d,n));
  $('likeSummary').textContent = `오늘 마감 ${active.filter(d=>JK.iso(JK.parseDate(d.closeDate))===JK.iso(n)).length} · 내일 오픈 ${active.filter(d=>JK.daysBetween(JK.parseDate(d.openDate),n)===1).length}`;
  $('likeList').innerHTML = deals.length ? active.map((d) => dealCard(d,{row:true})).join('') + (ended.length ? `<details><summary>끝난 공구 ${ended.length}</summary>${ended.map(d=>dealCard(d,{row:true})).join('')}</details>` : '')
    : '<p class="empty panel">아직 찜한 공구가 없어요. 공구 카드의 ♡를 눌러 보세요.</p>';
}

/* ---------- 검색 ---------- */
function renderSearch() {
  const q = $('searchInput').value;
  const band = myBand();
  let found = JK.searchDeals(data.deals, q, now());
  if ($('searchMine').checked) found = found.filter(({ d }) => JK.bandIds(d.bands).includes(band.id));
  if (!q.trim()) {
    $('searchHint').innerHTML = '<p class="note">이런 걸 찾아보세요</p><div class="chips">'
      + CATS.map((c) => `<button type="button" class="chip" data-q="${esc(c)}">${esc(c)}</button>`).join('') + '</div><p class="note">최근·개월 추천 검색어</p><div class="suggestion-row">'+suggestions()+'</div>';
    $('searchList').innerHTML = '';
    return;
  }
  $('searchHint').innerHTML = `<p class="note">'${esc(q.trim())}' 공구 ${found.length}개 (끝난 공구 제외)</p>`;
  $('searchList').innerHTML = found.length ? found.map(({ d }) => dealCard(d,{row:true})).join('')
    : '<p class="empty panel">찾는 공구가 아직 없어요. <button type="button" class="link-btn" data-request>이런 공구 찾아요</button> <button type="button" class="link-btn" data-tab="report">제보해 주세요</button>.</p>';
}
$('searchInput').addEventListener('input', renderSearch);
$('searchForm').onsubmit = (ev) => { ev.preventDefault(); rememberQuery($('searchInput').value); $('searchInput').blur(); };
$('searchMine').onchange = renderSearch;
$('searchHint').onclick = (ev) => { const c = ev.target.closest('[data-q]'); if (c) { $('searchInput').value = c.dataset.q; renderSearch(); } };

/* ---------- 셀러 제보 ---------- */
const reportBands = new Set();
function renderReport() {
  const draw = () => renderChips($('reportBands'), BANDS.map((b) => b.label), (l) => reportBands.has(l), (l) => { reportBands.has(l) ? reportBands.delete(l) : reportBands.add(l); draw(); });
  draw();
  if ($('reportCat').options.length === 1) $('reportCat').insertAdjacentHTML('beforeend', CATS.map((c) => `<option>${esc(c)}</option>`).join(''));
}
$('reportForm').addEventListener('input', (ev) => { ev.target.removeAttribute('aria-invalid'); $('reportErr').hidden = true; });
$('reportForm').onsubmit = async (ev) => {
  ev.preventDefault();
  const f = $('reportForm').elements, btn = $('reportBtn');
  if (btn.disabled || f.website.value) return; // 이중 제출 / 봇
  const r = {
    seller: f.seller.value.trim(), product: f.product.value.trim(), openDate: f.openDate.value, closeDate: f.closeDate.value,
    link: f.link.value.trim(), price: f.price.value.trim(), bands: [...reportBands].join(', '), category: f.category.value,
    memo: f.memo.value.trim(), contact: f.contact.value.trim(), agree: f.agree.checked, page: location.href
  };
  const bad = JK.checkReport(r);
  if (bad) {
    $('reportErr').textContent = bad.msg; $('reportErr').hidden = false;
    const el = f[bad.field]; if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
    return;
  }
  if (!r.contact) r.agree = false;
  btn.disabled = true; const label = btn.textContent; btn.textContent = '보내는 중…';
  try {
    if (!DEMO) {
      // text/plain으로 보내야 CORS 사전 요청 없이 Apps Script로 전달됨
      const res = await fetch(CONFIG.DATA_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type: 'report', ...r }) });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'failed');
    }
    $('reportDoneNote').textContent = DEMO ? '샘플 화면이라 실제로 보내지지는 않았어요.' : '확인 후 지금콕에 올라가면 일정 탭에서 볼 수 있어요.';
    $('reportForm').hidden = true; $('reportDone').hidden = false; $('reportDone').focus();
  } catch {
    $('reportErr').textContent = '보내지 못했어요. 잠시 뒤 다시 시도해 주세요.'; $('reportErr').hidden = false;
  } finally { btn.disabled = false; btn.textContent = label; }
};
$('reportAgain').onclick = () => {
  $('reportForm').reset(); reportBands.clear(); $('reportErr').hidden = true;
  $('reportForm').querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid')); renderReport(); $('reportDone').hidden = true; $('reportForm').hidden = false; };

/* ---------- 탭: 더보기 ---------- */
function renderMore() {
  $('birthNow').textContent = state.birth ? '(' + state.birth.replace(/-/g, '.') + ')' : '';
}

/* ---------- 배지 ---------- */
function updateBadges() {
  const n = now();
  const activeLikes = (state.likes || []).map(dealById).filter((d) => d && JK.dealStatus(d, n));
  $('likeBadge').hidden = !activeLikes.length; $('likeBadge').textContent = activeLikes.length;
  $('newBadge').hidden = !newIds.size; $('newBadge').textContent = newIds.size;
}

/* ---------- 화면 전환 ---------- */
function showTab(name) {
  const entering = tab !== name || !$('start').hidden;
  if (name === 'home' && tab !== name) { homeView = 'dashboard'; dealScope = 'all'; }
  tab = name;
  $('start').hidden = true; $('tabbar').hidden = false;
  document.querySelectorAll('.tab').forEach((s) => { s.hidden = s.id !== 'tab-' + name; });
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === name ? 'page' : 'false'));
  $('searchBtn').hidden = false;
  $('recentBtn').hidden=false; $('alertsBtn').hidden=false;
  ({ home: renderHome, agenda: renderAgenda, likes: renderLikes, more: renderMore, search: renderSearch, report: renderReport })[name]();
  updateBadges();
  if (entering) react($('tab-' + name), 'is-entering');
}
function rerender() { showTab(tab); if (!$('sheet').hidden && openSheet.id) openSheet(openSheet.id); }

function showStart() {
  homeView = 'dashboard'; dealScope = 'all'; infoExpanded = false;
  $('start').hidden = false; $('tabbar').hidden = true; $('searchBtn').hidden = true;
  $('recentBtn').hidden=true; $('alertsBtn').hidden=true;
  document.querySelectorAll('.tab').forEach((s) => { s.hidden = true; });
  react($('start'), 'is-entering');
  if (state.birth) $('birth').value = state.birth;
  const cats = new Set(state.cats || []);
  const draw = () => { $('catChips').innerHTML = CATS.map(c=>`<button type="button" class="category" data-v="${esc(c)}" aria-pressed="${cats.has(c)}">${catIcon(c)}<span>${esc(c)}</span></button>`).join(''); $('catChips').onclick=e=>{const b=e.target.closest('[data-v]');if(b){cats.has(b.dataset.v)?cats.delete(b.dataset.v):cats.add(b.dataset.v);draw();}}; };
  draw();
  $('startForm').onsubmit = (ev) => {
    ev.preventDefault();
    if (!JK.parseDate($('birth').value)) return;
    state = { ...state, birth: $('birth').value, cats: [...cats] };
    save(); viewBand = null; filterCat = null; computeNew(); showTab('home');
    window.scrollTo(0, 0);
  };
}

/* ---------- 공구 하나 보기 (공유 링크 #d=ID) ---------- */
function openSheet(id) {
  const d = dealById(id);
  if (!d) { toast('공구를 찾을 수 없어요. 끝났거나 내려간 공구예요.'); return; }
  openSheet.id = id;
  state.recent = [String(id), ...(state.recent || []).filter(x=>x!==String(id))].slice(0,10); save();
  $('sheetBody').innerHTML = `<div class="detail-photo photo-wrap">${photo(d)}<span class="photo-caption">연출 예시</span></div>` + detailCard(d, { noShare: false }) + `<button class="seller-link" data-seller="${esc(d.seller)}">${esc(d.seller)} 공구 소식 · 이 셀러 공구 모아 보기</button><p class="note">셀러 알림 받기는 앱에서 준비할 예정이에요.</p>`;
  const actions=$('sheetBody').querySelector('.deal > .actions');
  if(actions){
    const content=document.createElement('div');content.className='detail-scroll';
    while($('sheetBody').firstChild)content.append($('sheetBody').firstChild);
    actions.classList.add('detail-dock'); $('sheetBody').append(content,actions);
  }
  $('sheet').hidden = false;
}
function closeSheet() {
  $('sheet').hidden = true; openSheet.id = null;
  if (location.hash.startsWith('#d=')) history.replaceState(null, '', location.pathname + location.search);
}

async function share(id) {
  const d = dealById(id); if (!d) return;
  const url = location.origin + location.pathname + '#d=' + encodeURIComponent(id);
  const s = JK.savings(d);
  const text = `${d.product} 공구 ${won(d.price)}${s && s.strong ? ` (최저가보다 ${s.pct}% 저렴)` : ''} · ${JK.md(JK.parseDate(d.openDate))}~${JK.md(JK.parseDate(d.closeDate))}`;
  try {
    if (navigator.share) { await navigator.share({ title: '지금콕', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    if (!navigator.clipboard) throw new Error('no clipboard');
    // 일부 앱 내 브라우저는 복사 요청에 답이 없음 → 1.5초 넘으면 직접 복사 화면으로
    await Promise.race([navigator.clipboard.writeText(text + '\n' + url), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 1500))]);
    toast('링크를 복사했어요. 카톡에 붙여 넣어 보내세요.'); }
  catch {
    // 복사가 막힌 브라우저: 화면 안에서 직접 복사하게 (팝업창 대신)
    openSheet.id = null;
    $('sheetBody').innerHTML = `<p><b>이 링크를 길게 눌러 복사하세요</b></p>
      <input class="copy-box" readonly value="${esc(url)}" aria-label="공유 링크">`;
    $('sheet').hidden = false;
    const box = $('sheetBody').querySelector('input'); box.focus(); box.select();
  }
}

/* ---------- 새 공구 (지난 방문 이후) ---------- */
function computeNew() {
  const n = now(), band = myBand();
  const seen = new Set(state.seen || []);
  const active = data.deals.filter((d) => JK.dealStatus(d, n) && JK.bandIds(d.bands).includes(band.id)).map((d) => String(d.id));
  // 처음 방문이면 전부 "본 것"으로 (NEW 폭탄 방지)
  newIds = state.seen ? new Set(active.filter((id) => !seen.has(id))) : new Set();
  state.seen = [...new Set([...seen, ...active])].slice(-500);
  save();
}

/* ---------- 이벤트 (한 곳에서) ---------- */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-like],[data-toggle],[data-share],[data-open],[data-tab],[data-home-view],[data-home-scope],[data-care]');
  if (!el) return;
  if (el.hasAttribute('data-care') || el.dataset.homeScope === 'care') {
    infoExpanded = el.dataset.homeScope === 'care' || !infoExpanded;
    renderHome();
    if (el.dataset.homeScope === 'care') $('careSection').scrollIntoView();
    return;
  }
  if (el.dataset.homeScope === 'likes') { showTab('likes'); window.scrollTo(0, 0); return; }
  if (el.dataset.homeView || el.dataset.homeScope) {
    homeView = el.dataset.homeView || 'deals'; dealScope = el.dataset.homeScope || 'all';
    filterCat = null; infoExpanded = false; renderHome();
    react($('tab-home'), 'is-entering'); window.scrollTo(0, 0); return;
  }
  if (el.dataset.like) {
    const id = el.dataset.like, likes = new Set(state.likes || []);
    likes.has(id) ? likes.delete(id) : likes.add(id);
    state.likes = [...likes]; save();
    toast(likes.has(id) ? '찜했어요. 찜 탭에서 모아 볼 수 있어요.' : '찜을 풀었어요.');
    rerender();
    document.querySelectorAll('[data-like]').forEach((b) => { b.setAttribute('aria-pressed',String(liked(b.dataset.like))); if (b.dataset.like === id) react(b, 'is-popping'); });
    react($('likeBadge'), 'is-popping');
  } else if (el.dataset.toggle) {
    const box = el.closest('.deal, .info, .sheet__box') || document;
    const m = box.querySelector(`[data-menu="${CSS.escape(el.dataset.toggle)}"]`);
    if (m) m.hidden = !m.hidden;
  } else if (el.dataset.share) {
    share(el.dataset.share);
  } else if (el.dataset.open) {
    openSheet(el.dataset.open);
  } else if (el.dataset.tab) {
    if (el.dataset.tab === 'home') { viewBand = null; homeView = 'dashboard'; dealScope = 'all'; infoExpanded = false; }
    showTab(el.dataset.tab); window.scrollTo(0, 0);
  }
});
document.addEventListener('change', (ev) => {
  const k = ev.target.dataset && ev.target.dataset.k;
  if (k) { state.done = { ...(state.done || {}), [k]: ev.target.checked }; save(); if (tab === 'home') updateHomeProgress(); }
  if (ev.target.id === 'bandSelect') { const b = BANDS.find((x) => x.id === ev.target.value); viewBand = b === myBand() ? null : b; renderHome(); }
});
document.querySelectorAll('.seg__btn').forEach((b) => { b.onclick = () => { agendaScope = b.dataset.scope; renderAgenda(); }; });
$('sheetClose').onclick = closeSheet;
$('sheet').onclick = (ev) => { if (ev.target === $('sheet')) closeSheet(); };
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('sheet').hidden) closeSheet(); });
$('editBtn').onclick = showStart;
$('resetBtn').onclick = () => {
  if (!confirm('생일, 찜, 체크 기록을 이 폰에서 모두 지울까요?')) return;
  state = {}; try { localStorage.removeItem(LS_KEY); } catch { /* 무시 */ }
  newIds = new Set(); showStart();
};
$('homeLink').onclick = (ev) => { ev.preventDefault(); if (state.birth) { viewBand = null; homeView = 'dashboard'; dealScope = 'all'; infoExpanded = false; showTab('home'); } else showStart(); };
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#d=(.+)$/); if (m) openSheet(decodeURIComponent(m[1])); });

/* ---------- 시작 ---------- */
async function init() {
  if (DEMO) { data = window.SAMPLE_DATA; $('demoBar').hidden = false; }
  else {
    try { const r = await fetch(CONFIG.DATA_URL); if (!r.ok) throw new Error(r.status); data = await r.json(); }
    catch { data = { deals: [], info: [] }; toast('공구 정보를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'); }
  }
  if (CONFIG.KAKAO_CHANNEL_URL) { $('kakaoMenu').href = CONFIG.KAKAO_CHANNEL_URL; $('kakaoMenu').hidden = false; }

  if (state.birth && JK.parseDate(state.birth)) { computeNew(); showTab('home'); } else showStart();
  const m = location.hash.match(/^#d=(.+)$/);
  if (m) openSheet(decodeURIComponent(m[1]));

  // 홈 화면 앱(PWA): http(s)에서만. 파일로 열거나 미리보기 창에서는 건너뜀
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* 없어도 동작 */ });
  }
}
/* ---------- 5차: 사진 탐색과 이 브라우저 안의 편의 기능 ---------- */
function rememberQuery(q) { q=q.trim().slice(0,60); if(!q)return; state.queries=[q,...(state.queries||[]).filter(x=>x!==q)].slice(0,5); save(); }
function suggestions() { return [...new Set([...(state.queries||[]), ...(myBand().id==='4-6' ? ['이유식','수면','목욕'] : ['수유','장난감','외출'])])].map(q=>`<button data-query="${esc(q)}">${esc(q)}</button>`).join(''); }
function agendaDeals() { return data.deals.filter(d=>(agendaScope==='all'||JK.bandIds(d.bands).includes(myBand().id))&&(!onlyLiked||liked(d.id))); }
function dayItems(deals,date) { return JK.agenda(deals,date,1).filter(x=>JK.iso(x.date)===JK.iso(date)); }
function renderHomeExtras(deals, months, rows, windows) {
  $('homeCategories').innerHTML=categoryButtons(null);
  $('homeSuggestions').innerHTML=suggestions();
  $('swipeHint').hidden=!showSwipeHint;
  if(showSwipeHint&&!state.swipeSeen){state.swipeSeen=true;save();}
  const care=rows.findIndex((i,idx)=>windows[idx]?.phase==='now');
  $('quickCare').textContent=care>=0?`이번 달 · ${rows[care].text}`:'이번 달 챙길 것 확인하기';
  document.querySelector('[data-home-scope="care"] span').textContent=care>=0?'검진 시기':'챙길 것';
  const w=windows[care];
  $('monthTimeline').innerHTML=`<div class="timeline-labels"><b>${months<0?'출산 준비':months+'개월'} · 지금</b><span>${Math.max(0,months+1)}개월</span></div><div class="timeline-track"><span></span><i style="left:${w?Math.max(0,Math.min(100,JK.daysBetween(now(),w.start)/Math.max(1,JK.daysBetween(w.end,w.start))*100)):30}%"></i></div><small>${w?esc(w.label):'개월별 챙길 것을 확인하세요'}</small>`;
  const monday=JK.addDays(now(),-((now().getDay()+6)%7));
  const chosen=weekDay?JK.parseDate(weekDay):now();
  $('weekStrip').innerHTML=Array.from({length:7},(_,i)=>{const date=JK.addDays(monday,i),iso=JK.iso(date),items=dayItems(deals,date);return `<button data-week="${iso}" aria-pressed="${iso===JK.iso(chosen)}" class="${iso===JK.iso(now())?'is-today':''}" aria-label="${JK.md(date)} 공구 ${items.length}개"><span>${'월화수목금토일'[i]}</span><b>${date.getDate()}</b><i>${items.length?'●':''}</i></button>`;}).join('');
  $('weekDeals').innerHTML=dayItems(deals,chosen).map(({d})=>dealCard(d,{row:true})).join('')||'<p class="note">이날 오픈·마감하는 공구가 없어요.</p>';
  const upcoming=deals.filter(d=>JK.parseDate(d.openDate)>now()).sort((a,b)=>JK.parseDate(a.openDate)-JK.parseDate(b.openDate));
  $('upcomingDeals').innerHTML=upcoming.map(d=>dealCard(d,{row:true})).join('');
  $('allAges').setAttribute('aria-pressed',String(allAges)); $('dealSort').textContent='정렬 · '+SORT_LABELS[sortOrder];
  $('sellerFilterNote').innerHTML=sellerFilter?`${esc(sellerFilter)} <button data-clear-seller>셀러 필터 지우기</button>`:'';
  const alertDeals=(state.likes||[]).map(dealById).filter(d=>d&&(JK.daysBetween(JK.parseDate(d.openDate),now())===1||JK.iso(JK.parseDate(d.closeDate))===JK.iso(now())));
  $('alertsBtn').classList.toggle('has-alert',!!(alertDeals.length||care>=0||newIds.size));
}
function renderAgenda() {
  $('onlyLiked').setAttribute('aria-pressed',String(onlyLiked));
  document.querySelectorAll('.seg__btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===agendaScope)));
  $('agendaMode').textContent=agendaMode==='month'?'목록으로 보기':'월간으로 보기';
  $('monthly').hidden=agendaMode!=='month';
  if(agendaMode==='list'){renderAgendaList();return;}
  const n=now(), first=new Date(n.getFullYear(),n.getMonth()+monthOffset,1), next=new Date(first.getFullYear(),first.getMonth()+1,1);
  const count=JK.daysBetween(next,first), pad=(first.getDay()+6)%7, deals=agendaDeals();
  if(!selectedDay||JK.parseDate(selectedDay).getMonth()!==first.getMonth()||JK.parseDate(selectedDay).getFullYear()!==first.getFullYear())selectedDay=JK.iso(monthOffset===0?n:first);
  $('monthTitle').textContent=`${first.getFullYear()}년 ${first.getMonth()+1}월`;
  $('monthGrid').innerHTML=Array.from({length:pad},()=>'<span></span>').join('')+Array.from({length:count},(_,i)=>{const date=JK.addDays(first,i),iso=JK.iso(date),items=dayItems(deals,date);return `<button class="month-day ${iso===JK.iso(n)?'is-today':''}" data-date="${iso}" aria-pressed="${iso===selectedDay}" aria-label="${JK.md(date)} 공구 ${items.length}개"><b>${i+1}</b>${items.slice(0,2).map(({d})=>`<span class="cal-bar cat-${CAT_KEYS[CATS.indexOf(d.category)]}" title="${esc(d.product)}">${esc(d.category.split('·')[0])}</span>`).join('')}${items.length>2?'<i aria-hidden="true">●</i>':''}</button>`;}).join('');
  const items=dayItems(deals,JK.parseDate(selectedDay));
  $('agendaList').innerHTML=`<h2 class="day-heading">${JK.md(JK.parseDate(selectedDay))} 오픈·마감 ${items.length}개</h2>`+(items.map(({d})=>dealCard(d,{row:true})).join('')||'<p class="note">이날 일정은 없어요. 다른 날짜를 눌러 보세요.</p>');
}
function openUtility(title,html) { openSheet.id=null; $('sheetBody').innerHTML=`<h2 class="utility-title">${title}</h2>${html}`; $('sheet').hidden=false; }
const SORT_LABELS = {closing:'마감 임박순',saving:'최저가보다 많이 싼 순',new:'새로 올라온 순'};
function alertRow(d) {
  const st=JK.dealStatus(d,now()), key='alert-'+d.id;
  if(!st)return '';
  return `<article class="deal alert-row"><button class="alert-thumb" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세">${photo(d)}<span class="photo-caption">연출 예시</span></button><div class="alert-copy"><span class="tag">${JK.daysBetween(JK.parseDate(d.openDate),now())===1?'내일 오픈':'오늘 마감'}</span>${d.ad&&d.ad!=='없음'?'<span class="tag tag--ad">[광고]</span>':''}<h3>${esc(d.product)}</h3><div class="actions"><button class="link-btn" data-open="${esc(d.id)}">상세 보기</button><button class="act-cal" data-toggle="${esc(key)}" aria-label="${st.calWord}일 캘린더에"><span class="cal-label">캘린더</span></button></div></div>${calMenu(JK.dealEvent(d,st),key,d.id)}</article>`;
}
function showAlerts() {
  const deals=(state.likes||[]).map(dealById).filter(d=>d&&(JK.daysBetween(JK.parseDate(d.openDate),now())===1||JK.iso(JK.parseDate(d.closeDate))===JK.iso(now())));
  const health=data.info.filter(i=>JK.windowOf(i,birthDate(),now())?.phase==='now');
  openUtility('알림함',`<div class="alerts-view"><p class="note">앱 푸시가 아닌, 방문할 때 모아 보는 소식이에요.</p><section><h3>오늘·내일</h3>${deals.map(alertRow).join('')||'<p class="note">내일 오픈·오늘 마감인 찜이 없어요.</p>'}</section><section class="alerts-health"><h3>챙길 것</h3>${health.map(i=>`<p>${esc(i.text)}<span class="alert-window">${esc(JK.windowOf(i,birthDate(),now()).label)}</span><small class="care-source">출처: ${esc(i.sourceName)}</small></p>`).join('')||'<p class="note">현재 시기에 해당하는 챙길 것이 없어요.</p>'}<p class="disclaimer">아이 상태는 소아청소년과 전문의와 상담하세요.</p></section><section><h3>새 공구</h3><p class="note">지난번 이후 새 공구 ${newIds.size}개</p></section></div>`);
}
function batchCalendar() {
  const deals=(state.likes||[]).map(dealById).filter(d=>d&&JK.dealStatus(d,now()));
  if(!deals.length){toast('진행 중인 찜한 공구가 없어요.');return;}
  const events=deals.map(d=>JK.dealEvent(d,JK.dealStatus(d,now())));
  const body=events.map(ev=>JK.icsText(ev).match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/)[0]).join('\r\n');
  const href='data:text/calendar;charset=utf-8,'+encodeURIComponent('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Jigeumkok//KO\r\n'+body+'\r\nEND:VCALENDAR');
  openUtility('찜한 공구 캘린더',`<p class="note">${deals.length}개 일정을 한 파일로 내려받아요. 구글 캘린더는 개별로 추가할 수 있어요.</p><a class="btn" download="jigeumkok-likes.ics" href="${href}">한 번에 캘린더 파일 받기</a>${events.map((ev,i)=>`<a class="utility-link" target="_blank" rel="noopener" href="${JK.gcalUrl(ev)}">${esc(deals[i].product)} · 구글 캘린더</a>`).join('')}`);
}
function showRequest() {
  openUtility('이런 공구 찾아요',`<p class="note">원하는 상품과 개월만 적어 주세요. 샘플 화면이라 실제 요청은 보내지 않아요.</p><form id="requestForm"><label class="field"><span>찾는 상품</span><input name="product" required maxlength="80"></label><label class="field"><span>개월</span><select name="band">${BANDS.map(b=>`<option>${esc(b.label)}</option>`).join('')}</select></label><button class="btn">요청 미리보기</button></form>`);
  $('requestForm').onsubmit=e=>{e.preventDefault(); if(!$('requestForm').reportValidity())return; openUtility('요청 내용을 확인했어요','<p>샘플 화면이에요. 실제 저장·전송은 아직 연결하지 않았어요.</p>');};
}
function setupR5() {
  $('searchBtn').setAttribute('aria-label','공구 검색');
  $('searchBtn').insertAdjacentHTML('beforebegin','<button class="icon-btn" id="recentBtn" aria-label="최근 본 공구"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg></button><button class="icon-btn" id="alertsBtn" aria-label="알림함"><svg class="icon" viewBox="0 0 24 24"><path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 21h4"/></svg></button>');
  $('homeDashboard').before(Object.assign(document.createElement('div'),{className:'persistent-search',innerHTML:'<button data-tab="search"><svg class="icon" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>어떤 공구를 찾으세요?</button><div id="homeSuggestions" class="suggestion-row"></div>'}));
  $('homeDashboard').insertAdjacentHTML('afterbegin','<button class="quick-care" data-home-scope="care" id="quickCare"></button>');
  const upcoming=document.querySelector('.dashboard-upcoming'); $('quickCare').after(upcoming);
  upcoming.querySelector('h2').id='pickTitle';
  upcoming.insertAdjacentHTML('afterend','<p id="swipeHint" class="swipe-hint">사진·카테고리를 옆으로 밀어보세요 <button data-dismiss-swipe aria-label="스와이프 안내 닫기">×</button></p><div id="homeCategories" class="category-rail"></div><section class="week-section"><div class="dashboard-heading"><h2>이번 주 공구</h2><button class="link-btn" data-tab="agenda">이번 달 전체 보기</button></div><div id="weekStrip" class="week-strip"></div><div id="weekDeals"></div></section><section><h2 class="sec">곧 열려요</h2><div id="upcomingDeals" class="upcoming-rail"></div></section>');
  $('careProgress').insertAdjacentHTML('beforebegin','<div id="monthTimeline" class="month-timeline"></div>');
  $('homeDeals').querySelector('.sec').insertAdjacentHTML('afterend','<div class="list-tools"><button class="text-toggle" id="allAges" aria-pressed="false">전체 개월 보기</button><button class="text-toggle" id="dealSort" aria-haspopup="dialog">정렬 · 마감 임박순</button></div><div id="sellerFilterNote"></div>');
  $('tab-agenda').querySelector('.seg').insertAdjacentHTML('afterend','<div class="agenda-tools"><button class="text-toggle" id="onlyLiked" aria-pressed="false">찜만 보기</button><button id="agendaToday">오늘</button><button id="agendaMode">목록으로 보기</button></div><div id="monthly"><div class="month-heading"><button id="prevMonth" aria-label="이전 달">‹</button><h2 id="monthTitle"></h2><button id="nextMonth" aria-label="다음 달">›</button></div><div class="week-labels">'+[...'월화수목금토일'].map(x=>'<span>'+x+'</span>').join('')+'</div><div id="monthGrid" class="month-grid"></div></div>');
  $('likeList').insertAdjacentHTML('beforebegin','<p id="likeSummary" class="like-summary"></p><button class="utility-link" id="batchCalendar">찜한 공구 한 번에 캘린더에</button>');
  $('tab-more').querySelector('.menu').insertAdjacentHTML('afterbegin','<p class="app-interest">앱이 나오면 알려드릴까요?<small>알림 신청은 준비 중이에요.</small></p><button class="menu__item" data-request>이런 공구 찾아요</button>');
  $('searchMine').checked=true;
  $('homeCategories').after($('allDealsButton'),$('homeSuggestions'),$('swipeHint'));
  $('homeDashboard').prepend(document.querySelector('.summary-grid')); $('quickCare').hidden=true;
  $('allAges').onclick=()=>{allAges=!allAges;renderHome();}; $('dealSort').onclick=()=>openUtility('공구 정렬',`<div class="sort-options" role="group" aria-label="공구 정렬">${Object.entries(SORT_LABELS).map(([value,label])=>`<button aria-pressed="${sortOrder===value}" data-sort="${value}">${label}</button>`).join('')}</div>`);
  $('onlyLiked').onclick=()=>{onlyLiked=!onlyLiked;renderAgenda();}; $('agendaToday').onclick=()=>{monthOffset=0;selectedDay=JK.iso(now());renderAgenda();};
  $('prevMonth').onclick=()=>{monthOffset--;selectedDay=null;renderAgenda();}; $('nextMonth').onclick=()=>{monthOffset++;selectedDay=null;renderAgenda();};
  $('agendaMode').onclick=()=>{agendaMode=agendaMode==='month'?'list':'month';renderAgenda();}; $('batchCalendar').onclick=batchCalendar;
  $('recentBtn').onclick=()=>openUtility('최근 본 공구',(state.recent||[]).map(dealById).filter(Boolean).map(d=>dealCard(d,{row:true})).join('')||'<p>아직 본 공구가 없어요.</p>');
  $('alertsBtn').onclick=showAlerts;
  document.addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(b){sortOrder=b.dataset.sort;closeSheet();renderHome();$('dealSort').focus();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-category],[data-week],[data-date],[data-query],[data-seller],[data-clear-seller],[data-request],[data-dismiss-swipe]'); if(!b)return;
    if(b.hasAttribute('data-category')){filterCat=b.dataset.category==='전체'?null:b.dataset.category;sellerFilter=null;homeView='deals';dealScope='all';renderHome();window.scrollTo(0,0);}
    else if(b.dataset.week){weekDay=b.dataset.week;renderHome();}
    else if(b.dataset.date){selectedDay=b.dataset.date;renderAgenda();}
    else if(b.dataset.query){showTab('search');$('searchInput').value=b.dataset.query;rememberQuery(b.dataset.query);renderSearch();}
    else if(b.dataset.seller){sellerFilter=b.dataset.seller;allAges=true;homeView='deals';closeSheet();showTab('home');homeView='deals';renderHome();window.scrollTo(0,0);}
    else if(b.hasAttribute('data-clear-seller')){sellerFilter=null;renderHome();}
    else if(b.hasAttribute('data-request'))showRequest();
    else {showSwipeHint=false;state.swipeSeen=true;save();$('swipeHint').hidden=true;}
  });
}
setupR5();
init();
