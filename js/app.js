/* 지금콕 웹 앱 — 화면 담당. 계산은 core.js(JK) */
const CONFIG = {
  // 구글 시트 Apps Script 웹앱 주소(…/exec). 비워 두면 샘플 데이터로 동작합니다.
  // 사장님 시트(2026-12-06 만듦·배포 완료): https://script.google.com/macros/s/AKfycbwBzWYYk7yAYUd03vjWEnz7U50RQiNL7aLL2FrbNKPemdn0vuSd0aaVo5FM8nyguKuK/exec
  // 시트에 진짜 공구·라방이 채워지면 아래에 넣는다(넣는 순간 예시 데이터는 꺼짐).
  DATA_URL: '',
  // 공구는 예시인 동안에도 라방만 진짜 일정(시트 '라방' 탭)을 받아 옴. 비우면 라방도 예시
  LIVE_URL: 'https://script.google.com/macros/s/AKfycbwBzWYYk7yAYUd03vjWEnz7U50RQiNL7aLL2FrbNKPemdn0vuSd0aaVo5FM8nyguKuK/exec',
  // 카카오톡 채널 주소 (예: https://pf.kakao.com/_xxxxx). 비워 두면 메뉴를 숨깁니다.
  KAKAO_CHANNEL_URL: ''
  // 셀러 제보는 DATA_URL(같은 Apps Script)로 보내져 시트의 '제보' 탭에 쌓입니다.
};

const { BANDS, CATS } = JK;
const LS_KEY = 'jigeumkok.v1';
const DEMO = !CONFIG.DATA_URL;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// shortcut: 가격 없는 줄은 베이비페어 같은 무료 행사뿐이라 '무료 입장', 유료 행사가 생기면 칸을 따로 둘 것
const won = (n) => Number(n) > 0 ? Number(n).toLocaleString('ko-KR') + '원' : '무료 입장';

/* ---------- 저장 (이 브라우저에만) ---------- */
function load() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; } }
function saveState() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    return { ok: true, photoDropped: false };
  } catch {
    if (state.baby && state.baby.photo) {
      state = { ...state, baby: { ...state.baby, photo: '' } };
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(state));
        return { ok: true, photoDropped: true };
      } catch {
        return { ok: false, photoDropped: true };
      }
    }
    return { ok: false, photoDropped: false };
  }
}
function save() { return saveState(); }

// state: { birth, baby:{ name, photo }, cats:[], night:{ sido, gu }, done:{}, likes:[], seen:[] }
let state = load();
let showSwipeHint = !state.swipeSeen;
let data = { deals: [], info: [] };
let tab = 'home', viewBand = null, filterCat = null, agendaScope = 'mine', newIds = new Set();
let homeView = 'dashboard', dealScope = 'all', infoExpanded = true;
let allAges = false, sortOrder = 'closing', sellerFilter = null, agendaMode = 'month', onlyLiked = false;
let monthOffset = 0, selectedDay = null, weekDay = null;
let selectedFirstAidId = null, selectedFeedingStageIdx = null, lastStampedIngredient = null;
let heroSegment = 'today', heroSegmentPicked = false, countdownTimer = null;

function reducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function vibrateConfirm() {
  if (!reducedMotion() && navigator.vibrate) { try { navigator.vibrate(10); } catch { /* 무시 */ } }
}

const CAT_KEYS = ['feed', 'sleep', 'bath', 'travel', 'toys', 'mom'];
const CAT_PATHS = [
  'M9 3h6v4l3 4v9H6v-9l3-4ZM9 13h6M9 17h4',
  'M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11Z',
  'M3 12h18l-2 7H5ZM6 12V6a3 3 0 0 1 6 0M7 21v-2m10 2v-2',
  'M5 4h3l3 9h8l2-7H9M11 13l-2 4h10M10 21h.01M18 21h.01',
  'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M3 10h18M12 10v11',
  'M8 4h8v4l3 3v10H5V11l3-3ZM8 14h8'
];
function catIcon(c) { const i = CATS.indexOf(c); return `<span class="cat-circle cat-${CAT_KEYS[i] || 'feed'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CAT_PATHS[i] || CAT_PATHS[0]}"/></svg><i>✓</i></span>`; }
function categoryButtons(selected, attr = 'data-category') { return CATS.map((c) => `<button type="button" class="category" ${attr}="${esc(c)}" aria-pressed="${selected === c}">${catIcon(c)}<span>${esc(c)}</span></button>`).join(''); }
function photo(d) { const key = CAT_KEYS[CATS.indexOf(d.category)] || 'feed'; return `<img class="product-photo" src="${esc(d.image || 'assets/sample/cat-' + key + '.webp')}" data-fallback="assets/sample/cat-${key}.webp" alt="${esc(d.category)} 연출 예시" loading="lazy" width="640" height="480">`; }
document.addEventListener('error', (e) => { const img = e.target; if (img.matches?.('img[data-fallback]')) { if (!img.dataset.failed) { img.dataset.failed = '1'; img.src = img.dataset.fallback; } else { img.hidden = true; img.parentElement.classList.add('photo-failed'); } } }, true);

const now = () => JK.startOfDay(new Date());
const birthDate = () => JK.parseDate(state.birth);
const myBand = () => JK.bandOf(JK.ageMonths(birthDate(), now()));
const dealById = (id) => data.deals.find((d) => String(d.id) === String(id));
const liked = (id) => (state.likes || []).includes(String(id));

/* ---------- 7차: 아기 프로필 · 지역 · 사진 줄이기 도우미 ---------- */
const SIDO_SHORT = {
  '서울특별시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천',
  '전남광주통합특별시': '광주·전남', '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종',
  '경기도': '경기', '강원특별자치도': '강원', '충청북도': '충북', '충청남도': '충남',
  '전북특별자치도': '전북', '경상북도': '경북', '경상남도': '경남', '제주특별자치도': '제주'
};

function sanitizeBabyName(raw) {
  return String(raw || '').trim().slice(0, 10);
}
function babyName(babyObj) {
  const b = babyObj !== undefined ? babyObj : state.baby;
  return sanitizeBabyName(b?.name) || '우리 아기';
}
function babyPhoto(babyObj) {
  const b = babyObj !== undefined ? babyObj : state.baby;
  const p = b?.photo;
  return typeof p === 'string' && /^data:image\/(jpeg|png|webp);base64,/i.test(p) ? p : '';
}
function avatarInner(photoUrl, rawName, showCameraWhenEmpty = false) {
  const safePhoto = typeof photoUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,/i.test(photoUrl) ? photoUrl : '';
  if (safePhoto) return `<img src="${esc(safePhoto)}" alt="">`;
  const trimmed = sanitizeBabyName(rawName);
  if (showCameraWhenEmpty && !trimmed) {
    return '<svg class="avatar__cam" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2h6l2 2h3v11H4Z"/><circle cx="12" cy="13.5" r="3.2"/></svg>';
  }
  const initial = (trimmed || '우리 아기').charAt(0);
  return `<span class="avatar__initial">${esc(initial)}</span>`;
}
function daysSinceBirth(birth, today) {
  return Math.max(1, JK.daysBetween(today, birth) + 1);
}
function daysToNextMonth(birth, today, months) {
  const nextMilestone = JK.addMonths(birth, months + 1);
  return Math.max(0, JK.daysBetween(nextMilestone, today));
}
function evaluateBirthInput(isoStr, mode) {
  const d = JK.parseDate(isoStr);
  if (!d) return { ok: false, error: mode === 'expecting' ? '출산 예정일을 골라 주세요.' : '아기 생일을 골라 주세요.' };
  const n = now();
  if (mode === 'born') {
    if (d > n) return { ok: false, error: "미래 날짜예요. 아직 태어나기 전이라면 '아직 뱃속이에요'를 골라 주세요." };
    const m = JK.ageMonths(d, n), band = JK.bandOf(m), days = daysSinceBirth(d, n);
    return { ok: true, preview: `지금 ${m}개월이에요 · 생후 ${days}일 (${band.label} 맞춤)` };
  }
  if (d < n) return { ok: false, error: "지난 날짜예요. 이미 태어났다면 '태어났어요'를 골라 주세요." };
  const dday = JK.daysBetween(d, n);
  return { ok: true, preview: dday === 0 ? '출산 예정일이 오늘이에요 · 임신·출산준비 맞춤' : `출산까지 D-${dday} · 임신·출산준비 맞춤` };
}
function getRegionOptions() {
  const sidos = [], guMap = new Map();
  const add = (sido, gu) => {
    if (!sido) return;
    if (!guMap.has(sido)) { sidos.push(sido); guMap.set(sido, new Set()); }
    if (gu) guMap.get(sido).add(gu);
  };
  (window.MOONLIGHT_DATA?.list || []).forEach((row) => {
    const parts = String(row[1] || '').split(' ');
    add(parts[0], parts[1] || '');
  });
  (window.WEEKEND_DATA?.items || []).forEach((item) => add(item.sido, item.gu || ''));
  const gusBySido = {};
  guMap.forEach((set, sido) => { gusBySido[sido] = [...set].sort((a, b) => a.localeCompare(b, 'ko')); });
  return { sidos, gusBySido };
}
function formatRegionLabel(region) {
  if (!region || !region.sido) return '';
  const shortSido = SIDO_SHORT[region.sido] || region.sido;
  return region.gu ? `${shortSido} ${region.gu}` : `${shortSido} 전체`;
}
function resizePhotoToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//i.test(file.type || '')) { reject(new Error('invalid-type')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode-failed'));
      img.onload = () => {
        try {
          const size = 256;
          const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
          if (!(side > 0)) { reject(new Error('empty-image')); return; }
          const sx = Math.floor(((img.naturalWidth || img.width) - side) / 2);
          const sy = Math.floor(((img.naturalHeight || img.height) - side) / 2);
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FAF7EF';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          const url = canvas.toDataURL('image/jpeg', 0.8);
          if (!url.startsWith('data:image/jpeg')) { reject(new Error('encode-failed')); return; }
          resolve(url);
        } catch (err) { reject(err); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- 작은 도우미 ---------- */
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  react(t, 'is-entering');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, 2400);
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
  if (!DEMO && dealId) return CONFIG.DATA_URL + '?ics=' + encodeURIComponent(dealId);
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(JK.icsText(ev));
}
function calMenu(ev, key, dealId) {
  return `<div class="cal-menu" data-menu="${esc(key)}" hidden>
    <a href="${JK.gcalUrl(ev)}" target="_blank" rel="noopener">구글 캘린더<small>알림은 내 캘린더 기본 설정대로</small></a>
    <a href="${icsHref(ev, dealId)}" download="jigeumkok-${esc(key)}.ics">아이폰·기타 캘린더<small>당일 아침 9시 알림</small></a>
  </div>`;
}

/* ---------- 8차: 콕 찜 SVG · 최저가 비교 블록 · 살아 있는 카운트다운 ---------- */
function kokHeartSvg(cls = 'kok-heart') {
  return `<svg class="${cls}" viewBox="0 0 28 28" aria-hidden="true"><path class="kok-heart__shape" d="M13 22.8C13 22.8 4.2 17.3 4.2 10.9C4.2 7.9 6.6 5.7 9.4 5.7C11.1 5.7 12.4 6.6 13 7.8C13.6 6.6 14.9 5.7 16.6 5.7C19.4 5.7 21.8 7.9 21.8 10.9C21.8 17.3 13 22.8 13 22.8Z"/><circle class="kok-heart__dot" cx="23.2" cy="5.5" r="2.3"/></svg>`;
}
function likeBtn(d) {
  const on = liked(d.id);
  return `<button type="button" class="like kok-like" data-like="${esc(d.id)}" aria-pressed="${on}" aria-label="${on ? '찜 취소' : '찜하기'}">${kokHeartSvg()}<span class="kok-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></button>`;
}

function priceCompareHtml(d, mode = 'full') {
  const c = JK.priceCompare(d);
  if (!c) return mode === 'lg' && Number(d.price) > 0 ? '<p class="note">가격 비교 확인 전이에요.</p>' : '';
  // "에서"는 받침과 상관없이 붙어서(이마트·@셀러) 조사 틀릴 일이 없다
  const label = !c.isLowest ? `${c.cheapest.source}에서 ${won(c.gap)} 더 싸요`
    : c.gap ? `최저가 ✓ · ${won(c.gap)} 더 저렴 · ${c.rows.length}곳 비교` : `최저가와 같아요 · ${c.rows.length}곳 비교`;
  const badge = `<span class="price-verdict ${c.isLowest ? 'is-lowest' : ''}">${esc(label)}</span>`;
  if (mode !== 'lg') return `<div class="price-verdict-wrap">${badge}</div>`;
  const lowest = c.rows[0].price;
  return `<section class="price-ranking"><h3>가격 비교</h3>${badge}<ol>${c.rows.map((r, i) => {
    const body = `<span class="price-place"><small>${i + 1}</small><span class="${r.source.startsWith('인스타') ? 'source-instagram' : ''}">${esc(r.source)}${r.self ? ' <b>지금 보는 공구</b>' : ''}</span></span><span class="price-amount"><strong>${won(r.price)}</strong><small>${r.price === lowest ? '최저가' : '+' + won(r.price - lowest)}</small></span>`;
    return `<li class="${r.self ? 'is-self' : ''}">${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${body}</a>` : `<div>${body}</div>`}</li>`;
  }).join('')}</ol><p class="note">${c.checkedAt ? esc(checkedDate(c.checkedAt)) + ' 확인 · ' : ''}가격은 바뀔 수 있어요</p></section>`;
}

function countdownSpec(d, realNow = new Date()) {
  const open = JK.parseDate(d.openDate);
  const close = JK.parseDate(d.closeDate);
  if (!open || !close) return null;
  const openAt = new Date(open.getFullYear(), open.getMonth(), open.getDate(), 10, 0, 0);
  const closeAt = new Date(close.getFullYear(), close.getMonth(), close.getDate(), 23, 59, 59);
  if (realNow < openAt) return { kind: 'open', target: openAt, dateStr: d.openDate };
  if (realNow <= closeAt) return { kind: 'close', target: closeAt, dateStr: d.closeDate };
  return null;
}
function formatCountdown(kind, dateStr, realNow = new Date(), isReduced = reducedMotion()) {
  const d = JK.parseDate(dateStr);
  if (!d) return '';
  const target = kind === 'open'
    ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10, 0, 0)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
  const diffMs = target.getTime() - realNow.getTime();
  if (diffMs <= 0) return kind === 'open' ? '지금 오픈' : '곧 마감';
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const prefix = kind === 'open' ? '오픈까지' : '마감까지';
  if (isReduced) {
    if (days > 0) return `${prefix} ${days}일 ${hrs}시간`;
    if (hrs > 0) return `${prefix} ${hrs}시간 ${mins}분`;
    return `${prefix} ${Math.max(1, mins)}분`;
  }
  const pad2 = (n) => String(n).padStart(2, '0');
  if (days > 0) return `${prefix} ${days}일 ${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  return `${prefix} ${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
}
function countdownPillHtml(d) {
  const spec = countdownSpec(d);
  if (!spec) return '';
  const text = formatCountdown(spec.kind, spec.dateStr);
  return `<span class="live-countdown live-countdown--${spec.kind}" data-countdown-kind="${spec.kind}" data-countdown-date="${esc(spec.dateStr)}"><i class="live-countdown__dot" aria-hidden="true"></i><span class="live-countdown__text">${esc(text)}</span></span>`;
}
function updateCountdowns() {
  const realNow = new Date();
  const isRed = reducedMotion();
  document.querySelectorAll('[data-countdown-kind]').forEach((el) => {
    const txt = formatCountdown(el.dataset.countdownKind, el.dataset.countdownDate, realNow, isRed);
    const slot = el.querySelector('.live-countdown__text');
    if (slot) slot.textContent = txt;
    else el.textContent = txt;
  });
}
function ensureCountdownTimer() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  const stepMs = reducedMotion() ? 60000 : 1000;
  countdownTimer = setInterval(updateCountdowns, stepMs);
}

/* ---------- 공구 카드 ---------- */
function selectedAgeLabel() {
  const band = viewBand || myBand();
  return band.id === myBand().id
    ? (JK.ageMonths(birthDate(), now()) < 0 ? '출산 준비' : `${JK.ageMonths(birthDate(), now())}개월`)
    : band.label;
}
function ageBadge(d) {
  const ids = JK.bandIds(d.bands), matches = ids.includes((viewBand || myBand()).id);
  const label = matches ? `${selectedAgeLabel()} 맞춤`
    : `${BANDS.filter((b) => ids.includes(b.id)).map((b) => b.label).join(' · ') || '개월 확인 전'}${ids.length ? '용' : ''}`;
  return `<span class="age-badge ${matches ? 'age-badge--match' : ''}">${matches ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3 3 7-7"/></svg>' : ''}${esc(label)}</span>`;
}
function noMatchedDeals() {
  return `<div class="hero-empty"><span class="empty-age-icon" aria-hidden="true">${catIcon(CATS[0])}</span><p>지금 ${esc(selectedAgeLabel())} 맞춤 공구가 없어요</p><div class="hero-empty__actions"><button type="button" class="hero-empty__btn" data-age-scope="all">전체 개월 공구 보기</button><button type="button" class="hero-empty__btn hero-empty__btn--ghost" data-request>이런 공구 찾아요</button></div></div>`;
}
function detailCard(d, opts = {}) {
  const st = JK.dealStatus(d, now());
  const ad = d.ad && d.ad !== '없음';
  const isNew = newIds.has(String(d.id));
  if (!st) {
    return `<article class="deal deal--ended"><div class="deal__head"><div>${ageBadge(d)}<span class="tag tag--wait">끝난 공구</span></div>
      ${likeBtn(d)}</div><h3>${esc(d.product)}</h3><div class="meta">${esc(d.openDate)} ~ ${esc(d.closeDate)}</div></article>`;
  }
  const future = JK.parseDate(d.openDate) > now();
  const ev = JK.dealEvent(d, st);
  const key = 'd' + d.id;
  return `<article class="deal">
    <div class="deal__head">
      <div>${ageBadge(d)}${st.tags.map((t) => `<span class="tag tag--${t.key}">${esc(t.label)}</span>`).join('')}${isNew ? '<span class="tag tag--new">NEW</span>' : ''}<span class="tag">${esc(d.category)}</span>${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}</div>
      ${likeBtn(d)}
    </div>
    <h3>${esc(d.product)}</h3>
    <div class="detail-timer-row">${countdownPillHtml(d)}</div>
    ${future ? `<p class="opening-copy">${esc(JK.md(JK.parseDate(d.openDate)))} 10시 오픈 예정</p>` : ''}
    ${priceCompareHtml(d, 'lg')}
    <div class="meta">${esc(JK.md(JK.parseDate(d.openDate)))} ~ ${esc(JK.md(JK.parseDate(d.closeDate)))} · ${esc(d.seller)}</div>
    <div class="actions">
      <button type="button" class="act-cal" data-toggle="${esc(key)}"><span class="cal-label">${st.calWord}일 캘린더에</span></button>
      ${future ? '' : `<a class="act-go" href="${esc(d.link)}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}">공구 보러 가기</a>`}
      ${calMenu(ev, key, d.id)}
    </div>
    <div class="deal__foot">
      ${ad ? `<span class="ad-note">[광고] ${esc(d.ad)} · 이 링크로 구매하면 지금콕이 수수료를 받을 수 있어요.</span>` : '<span></span>'}
      ${opts.noShare ? '' : `<button type="button" class="share" data-share="${esc(d.id)}">공유</button>`}
    </div>
  </article>`;
}
function dealBadgeInfo(d, st) {
  if (!st) return { text: '끝난 공구', cls: '' };
  const n = now(), open = JK.parseDate(d.openDate), close = JK.parseDate(d.closeDate);
  if (close && JK.iso(close) === JK.iso(n)) return { text: '오늘 밤 마감', cls: 'is-close-today' };
  if (open && JK.iso(open) === JK.iso(n)) return { text: '오늘 10시 오픈', cls: 'is-open-today' };
  return { text: st.tags[0]?.label || '진행 중', cls: '' };
}
/* 공구 탭 "눈 편하게"(사장님 레퍼런스: 공구마켓): 큰 사진 위에 이름·가격, 줄은 사진 왼쪽 + 글 오른쪽, 상자·알약 줄이기 */
const dealDates = (d) => { const p = (x) => x ? `${x.getMonth() + 1}.${String(x.getDate()).padStart(2, '0')}` : '?'; return `${p(JK.parseDate(d.openDate))}~${p(JK.parseDate(d.closeDate))}`; };
function dealPriceLine(d) {
  const open = JK.parseDate(d.openDate), sv = JK.savings(d);
  return open > now() ? `<span class="calm-open">${esc(JK.md(open))} 10시 오픈</span>` : `${sv ? `<em>${sv.pct}%</em> ` : ''}${won(d.price)}`;
}
function dealCompareText(d) {
  const c = JK.priceCompare(d); if (!c) return '';
  return `<span class="calm-cmp ${c.isLowest ? 'is-lowest' : ''}">${esc(!c.isLowest ? `${c.cheapest.source}에서 ${won(c.gap)} 더 싸요` : c.gap ? `최저가 ✓ ${won(c.gap)} 더 저렴` : '최저가와 같아요')}</span>`;
}
const catBg = (d) => `var(--cat-${CAT_KEYS[CATS.indexOf(d.category)] || 'feed'})`;
function heroDealCard(d) {
  const st = JK.dealStatus(d, now()), ad = d.ad && d.ad !== '없음', badge = dealBadgeInfo(d, st);
  return `<article class="deal hero-calm">
    <div class="photo-wrap hero-calm__photo">
      <button type="button" class="photo-open" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세">${photo(d)}<span class="hero-calm__copy"><span class="hero-calm__meta">${esc(dealDates(d))} · ${esc(d.category)}</span><b>${esc(d.product)}</b><span class="hero-calm__price">${dealPriceLine(d)}</span></span></button>
      <span class="photo-status ${badge.cls}">${esc(badge.text)}</span>${ad ? '<span class="hero-calm__ad">[광고]</span>' : ''}${likeBtn(d)}
    </div>
    <div class="hero-calm__foot">${ageBadge(d)}<span class="card-seller">${esc(d.seller)}</span></div>
    <div class="hero-calm__foot">${countdownPillHtml(d)}${dealCompareText(d)}</div>
  </article>`;
}
function calmRow(d, rank) {
  const st = JK.dealStatus(d, now()), ad = d.ad && d.ad !== '없음', badge = dealBadgeInfo(d, st);
  return `<li class="calm-row">
    <button type="button" class="calm-row__main" data-open="${esc(d.id)}" aria-label="${rank ? rank + '위 ' : ''}${esc(d.product)} 상세 보기">
      <span class="calm-row__thumb photo-wrap">${photo(d)}<span class="photo-status ${badge.cls}">${esc(badge.text)}</span>${rank ? `<span class="calm-row__rank" aria-hidden="true">${rank}</span>` : ''}</span>
      <span class="calm-row__copy">
        <span class="calm-row__meta"><span class="calm-chip">${esc(dealDates(d))}</span><span class="calm-chip" style="background:${catBg(d)}">${esc(d.category)}</span>${ad ? '<span class="calm-chip calm-chip--ad">[광고]</span>' : ''}</span>
        <span class="calm-row__seller">${esc(d.seller)}</span>
        <b class="calm-row__name">${esc(d.product)}</b>
        <span class="calm-row__price">${dealPriceLine(d)}</span>
        <span class="calm-row__sub">${ageBadge(d)}${dealCompareText(d)}</span>
      </span>
    </button>
    <div class="calm-row__like">${likeBtn(d)}</div>
  </li>`;
}
function dealCard(d, opts = {}) {
  const st = JK.dealStatus(d, now()), future = JK.parseDate(d.openDate) > now();
  const ad = d.ad && d.ad !== '없음', key = 'd' + d.id;
  const badge = dealBadgeInfo(d, st);
  return `<article class="deal photo-deal ${opts.row ? 'photo-row' : ''}">
    <div class="photo-wrap"><button type="button" class="photo-open" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세">${photo(d)}<span class="photo-status ${badge.cls}">${esc(badge.text)}</span><span class="photo-caption">연출 예시</span></button>${likeBtn(d)}</div>
    <div class="photo-copy">${ageBadge(d)}<div class="photo-meta-row">${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}<span class="card-seller">${esc(d.seller)}</span></div><button type="button" class="product-name" data-open="${esc(d.id)}"><h3>${esc(d.product)}</h3></button>
    ${future ? `<p class="opening-copy">${esc(JK.md(JK.parseDate(d.openDate)))} 10시 오픈 예정</p>` : `<div class="price">${won(d.price)}</div>`}
    ${priceCompareHtml(d, 'compact')}
    ${st ? `<div class="actions">${future ? `<button type="button" class="act-go act-notify" data-toggle="${esc(key)}">오픈 알림 받기</button>` : `<button type="button" class="act-cal" data-toggle="${esc(key)}" aria-label="${st.calWord}일 캘린더에"><span class="cal-label">캘린더</span></button><a class="act-go" href="${esc(d.link)}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}">공구 보러 가기</a>`}</div>` : ''}
    ${st ? calMenu(JK.dealEvent(d, st), key, d.id) : ''}</div></article>`;
}
// 사진으로 보기(인스타 피드처럼 3열 사진 격자): 사진 위에 마감 배지, 아래에 % · 가격 · 이름 한 줄. 누르면 상세(찜·캘린더는 상세에서)
function dealTile(d) {
  const n = now(), open = JK.parseDate(d.openDate), close = JK.parseDate(d.closeDate), future = open > n, left = JK.daysBetween(close, n);
  const badge = future ? { t: `오픈 ${JK.daysBetween(open, n)}일전`, c: 'open' } : left === 0 ? { t: '오늘 마감!', c: 'close' } : { t: `마감 ${left}일전`, c: left <= 1 ? 'close' : '' };
  const sv = JK.savings(d), ad = d.ad && d.ad !== '없음';
  return `<button type="button" class="ig-tile" data-open="${esc(d.id)}" aria-label="${esc(d.product)} · ${badge.t}${liked(d.id) ? ' · 찜함' : ''} · 상세 보기">${photo(d)}<span class="ig-tile__badge ig-tile__badge--${badge.c}">${badge.t}</span>${ad ? '<span class="ig-tile__ad">광고</span>' : ''}${liked(d.id) ? '<span class="ig-tile__liked" aria-hidden="true">♥</span>' : ''}<span class="ig-tile__copy"><b>${future ? esc(JK.md(open)) + ' 10시 오픈' : (sv ? `<em>${sv.pct}%</em> ` : '') + won(d.price)}</b><span>${esc(d.product)}</span></span></button>`;
}
function rankDealRow(d, idx) { return calmRow(d, idx + 1); }

/* ---------- 검진·접종 챙기기 (도우미 하위 #tab-care + 홈 요약 집계) ---------- */
function careDataFor(band) {
  const n = now(), birth = birthDate(), mine = myBand();
  const visible = data.info.filter((i) => DEMO || i.status === '확인');
  const rows = visible.filter((i) => JK.bandIds(i.band).includes(band.id)
    || (band === mine && (JK.windowOf(i, birth, n) || {}).phase === 'now'));
  const windows = rows.map((i) => band === mine ? JK.windowOf(i, birth, n) : null);
  const done = state.done || {};
  const completed = rows.filter((i) => !!done[i.kind + '|' + i.text]).length;
  return { rows, windows, completed };
}
function renderCare() {
  const n = now(), birth = birthDate(), months = JK.ageMonths(birth, n);
  const mine = myBand(), band = viewBand || mine;
  const done = state.done || {};
  const { rows, windows, completed } = careDataFor(band);
  $('careBandTitle').textContent = `${band.label} 챙길 것`;
  const careIdx = rows.findIndex((i, idx) => windows[idx]?.phase === 'now');
  const wNow = windows[careIdx];
  $('monthTimeline').innerHTML = `<div class="timeline-labels"><b>${months < 0 ? '출산 준비' : months + '개월'} · 지금</b><span>${Math.max(0, months + 1)}개월</span></div><div class="timeline-track"><span></span><i style="left:${wNow ? Math.max(0, Math.min(100, JK.daysBetween(n, wNow.start) / Math.max(1, JK.daysBetween(wNow.end, wNow.start)) * 100)) : 30}%"></i></div><small>${wNow ? esc(wNow.label) : '개월별 검진·접종 시기를 확인하세요'}</small>`;
  $('infoList').innerHTML = rows.length ? rows.map((i, idx) => {
    const key = i.kind + '|' + i.text;
    const w = windows[idx];
    const src = i.sourceUrl ? `<a href="${esc(i.sourceUrl)}" target="_blank" rel="noopener">${esc(i.sourceName)}</a>` : esc(i.sourceName);
    let win = '';
    if (w) {
      const ev = { uid: 'info-' + JK.ymd(w.start) + '-' + idx, title: `[지금콕] ${i.text}`, details: `기간 ${JK.iso(w.start)} ~ ${JK.iso(w.end)}\n출처: ${i.sourceName}\n일반 정보예요. 아이 상태는 소아청소년과 전문의와 상담하세요.`, start: w.start, endExclusive: JK.addDays(w.end, 1) };
      win = `<div class="win win--${w.phase}">${esc(w.label)}</div>${w.phase !== 'after' ? calMenu(ev, 'i' + idx) : ''}`;
    }
    return `<div class="info">
      <label class="care-tick" for="ck${idx}"><input type="checkbox" id="ck${idx}" aria-label="${esc(i.text)}" data-k="${esc(key)}" ${done[key] ? 'checked' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6"/><path class="checkmark" d="m7 12 3 3 7-7"/></svg></label>
      <div class="care-copy"><label for="ck${idx}">${esc(i.text)}</label><div><span class="tag">${esc(i.kind)}</span>${i.status !== '확인' ? '<span class="tag tag--wait">확인 전</span>' : ''}</div></div>
      ${w && w.phase !== 'after' ? `<button type="button" class="link-btn care-calendar" data-toggle="i${idx}">캘린더에</button>` : ''}
      ${win}<small class="care-source">출처: ${src}</small></div>`;
  }).join('') : '<p class="empty">이 개월 정보는 정리 중이에요.</p>';
  $('careCount').textContent = `${completed}/${rows.length}`;
  $('careProgress').max = rows.length || 1;
  $('careProgress').value = completed;
  $('careProgress').setAttribute('aria-label', `이번 달 챙길 것 ${completed}/${rows.length} 완료`);
}
function updateHomeProgress() {
  const { rows, completed } = careDataFor(viewBand || myBand());
  $('careCount').textContent = completed + '/' + rows.length;
  $('careProgress').max = rows.length || 1;
  $('careProgress').value = completed;
  $('careProgress').setAttribute('aria-label', `이번 달 챙길 것 ${completed}/${rows.length} 완료`);
}

/* ---------- 탭: 우리 아기 (7차 내 아기 중심 + 공구 집중) ---------- */
function renderHome() {
  if (homeView === 'deals') { homeView = 'dashboard'; showTab('deals'); return; }
  const n = now(), birth = birthDate();
  const months = JK.ageMonths(birth, n);
  const mine = myBand(), band = viewBand || mine;
  const name = babyName();

  $('homeAvatar').innerHTML = avatarInner(babyPhoto(), state.baby?.name, false);
  $('ageTitle').innerHTML = months < 0
    ? `${esc(name)} · 출산 <mark>D-${JK.daysBetween(birth, n)}</mark>`
    : `${esc(name)} · <mark>${months}개월</mark>`;

  const regionText = formatRegionLabel(state.night);
  if (months < 0) {
    $('babyMeta').textContent = `예정일 ${state.birth.replace(/-/g, '.')} · 임신·출산준비${regionText ? ' · ' + regionText : ''}`;
  } else {
    const days = daysSinceBirth(birth, n);
    const dNext = daysToNextMonth(birth, n, months);
    const nextStr = dNext === 0 ? `오늘 ${months + 1}개월` : `${months + 1}개월까지 D-${dNext}`;
    $('babyMeta').textContent = `생후 ${days}일 · ${nextStr}`;
  }

  $('bandBanner').hidden = band === mine;
  if (band !== mine) $('bandBannerText').textContent = `${band.label} 공구 둘러보는 중`;

  $('bandSelect').innerHTML = BANDS.map((b) => `<option value="${b.id}" ${b === band ? 'selected' : ''}>${esc(b.label)}${b === mine ? ' (우리 아기)' : ''}</option>`).join('');
  $('homeDate').textContent = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(n);
  $('homeDashboard').hidden = homeView !== 'dashboard';
  $('homeDeals').hidden = homeView !== 'deals';
  $('tab-home').classList.toggle('is-deal-list', homeView === 'deals');

  const { rows, windows, completed } = careDataFor(band);
  $('careCount').textContent = `${completed}/${rows.length}`;

  // 공구
  const cats = state.cats && state.cats.length ? state.cats : null;
  const matched = data.deals.map((d) => ({ d, st: JK.dealStatus(d, n) })).filter(({ d, st }) => st && JK.bandIds(d.bands).includes(band.id));
  let list = allAges ? data.deals.map((d) => ({ d, st: JK.dealStatus(d, n) })).filter((x) => x.st) : [...matched];
  $('todayCount').textContent = list.filter(({ st }) => st.tags.some((t) => t.key === 'open')).length;
  $('closingCount').textContent = list.filter(({ st }) => st.tags.some((t) => t.key === 'closing')).length;
  $('savedCount').textContent = (state.likes || []).map(dealById).filter((d) => d && JK.dealStatus(d, n)).length;
  if ($('allDealsButton')) $('allDealsButton').textContent = `전체 보기 (${list.length}) →`;

  // 8차 1: 오늘의 공구 대표 가로 넘김 + 세그먼트 (오늘 열림 / 마감 임박 / 곧 열려요)
  const visibleDeals = [...list];
  renderHeroDeals(visibleDeals, band, mine, months, name);
  renderSavingsRanking(visibleDeals);

  if (dealScope !== 'all') list = list.filter(({ st }) => st.tags.some((t) => t.key === (dealScope === 'today' ? 'open' : 'closing')));
  $('dealViewTitle').textContent = dealScope === 'today' ? '오늘 오픈' : dealScope === 'closing' ? '마감 임박' : '지금 열린 공구';
  const chipCats = ['전체', ...CATS];
  if (filterCat && !chipCats.includes(filterCat)) filterCat = null;
  $('filterChips').innerHTML = `<button type="button" class="category" data-category="전체" aria-pressed="${!filterCat}"><span class="cat-circle">모두</span><span>전체</span></button>` + categoryButtons(filterCat);
  if (filterCat) list = list.filter(({ d }) => d.category === filterCat);
  list.sort((a, b) => (cats ? cats.includes(b.d.category) - cats.includes(a.d.category) : 0) || a.st.order - b.st.order);
  if (sellerFilter) list = list.filter(({ d }) => d.seller === sellerFilter);
  list.sort((a, b) => sortOrder === 'saving' ? (JK.savings(b.d)?.pct || 0) - (JK.savings(a.d)?.pct || 0) : sortOrder === 'new' ? (JK.parseDate(b.d.createdAt) || 0) - (JK.parseDate(a.d.createdAt) || 0) : JK.parseDate(a.d.closeDate) - JK.parseDate(b.d.closeDate));
  if (state.onlyLowest) list = list.filter(({ d }) => JK.priceCompare(d)?.isLowest);
  $('dealCount').textContent = list.length + '개';
  const grid = state.dealView === 'grid';
  $('dealList').className = grid ? 'ig-grid' : 'calm-wrap';
  document.querySelectorAll('[data-deal-view]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.dealView === 'grid') === grid)));
  $('igNote').hidden = !grid || !list.length;
  $('dealList').innerHTML = list.length ? (grid ? list.map(({ d }) => dealTile(d)).join('') : `<ul class="calm-list">${list.map(({ d }) => calmRow(d)).join('')}</ul>`)
    : (!allAges && !matched.length ? noMatchedDeals() : '<p class="empty panel">선택한 조건의 공구가 없어요. 다른 카테고리를 골라 보세요.</p>');
  renderHomeExtras(visibleDeals.map((x) => x.d), months, rows, windows, band);
  renderMatchedCategories(matched);
  renderMorningCard(matched, rows, windows);
  renderOverview(matched);
  renderSellerStories(visibleDeals.map((x) => x.d), list.map((x) => x.d));
  updateCountdowns();
  if (typeof renderWeekendHome === 'function') renderWeekendHome();
  renderHomeR11(months);
}

function renderHeroDeals(matched, band, mine, months, name) {
  const n = now();
  const buckets = {
    today: matched.filter(({ st }) => st.tags.some((t) => t.key === 'open'))
      .sort((a, b) => a.st.order - b.st.order || ((JK.savings(b.d)?.pct || 0) - (JK.savings(a.d)?.pct || 0))),
    closing: matched.filter(({ st }) => st.tags.some((t) => t.key === 'closing'))
      .sort((a, b) => JK.parseDate(a.d.closeDate) - JK.parseDate(b.d.closeDate) || ((JK.savings(b.d)?.pct || 0) - (JK.savings(a.d)?.pct || 0))),
    soon: matched.filter(({ st }) => st.phase === 'soon')
      .sort((a, b) => JK.parseDate(a.d.openDate) - JK.parseDate(b.d.openDate))
  };
  if (!heroSegmentPicked && !buckets[heroSegment]?.length) {
    const firstNonEmpty = ['today', 'closing', 'soon'].find((k) => buckets[k].length > 0);
    if (firstNonEmpty) heroSegment = firstNonEmpty;
  }
  const activeList = buckets[heroSegment] || [];
  if ($('segCountToday')) $('segCountToday').textContent = buckets.today.length;
  if ($('segCountClosing')) $('segCountClosing').textContent = buckets.closing.length;
  if ($('segCountSoon')) $('segCountSoon').textContent = buckets.soon.length;
  document.querySelectorAll('#heroSegments [data-hero-seg]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.heroSeg === heroSegment));
  });
  if ($('pickTitle')) {
    $('pickTitle').textContent = (allAges ? '전체 개월 공구' : `${band.id === mine.id ? name + '(' + selectedAgeLabel() + ')' : selectedAgeLabel()} 맞춤 공구`);
  }
  if ($('heroCountBadge')) $('heroCountBadge').textContent = matched.length;
  $('matchedAgeChip').textContent = `${allAges ? '' : '✓ '}${selectedAgeLabel()} 맞춤`;
  document.querySelectorAll('[data-age-scope]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.ageScope === 'all') === allAges)));
  $('heroSegments').hidden = !matched.length;

  const rail = $('miniDeals');
  const prevScroll = rail ? rail.scrollLeft : 0;
  const prevSeg = rail?.dataset?.renderedSeg || '';
  if (activeList.length) {
    rail.innerHTML = activeList.map(({ d }) => heroDealCard(d)).join('');
  } else if (!matched.length && !allAges) {
    rail.innerHTML = noMatchedDeals();
  } else {
    const segLabel = heroSegment === 'today' ? '오늘 열리는' : heroSegment === 'closing' ? '마감 임박' : '곧 열리는';
    const altKey = ['today', 'closing', 'soon'].find((k) => k !== heroSegment && buckets[k].length > 0);
    const altLabel = altKey === 'today' ? '오늘 열림' : altKey === 'closing' ? '마감 임박' : '곧 열려요';
    rail.innerHTML = `<div class="hero-empty">
      <p>이 개월에 ${segLabel} 공구가 아직 없어요.</p>
      <div class="hero-empty__actions">
        ${altKey ? `<button type="button" class="hero-empty__btn" data-hero-seg="${altKey}">${altLabel} 보기 (${buckets[altKey].length})</button>` : ''}
        <button type="button" class="hero-empty__btn hero-empty__btn--ghost" data-home-view="deals">전체 공구 보기</button>
      </div>
    </div>`;
  }
  rail.dataset.renderedSeg = heroSegment;
  rail.scrollLeft = prevSeg === heroSegment ? prevScroll : 0;
  if ($('miniAdNote')) $('miniAdNote').hidden = !activeList.some(({ d }) => d.ad && d.ad !== '없음');
}

function renderSavingsRanking(matched) {
  const sec = $('homeRankSection'), box = $('homeRanking');
  if (!sec || !box) return;
  const n = now();
  const liveCheap = matched
    .filter(({ d, st }) => st && JK.parseDate(d.openDate) <= n && JK.savings(d))
    .map(({ d }) => ({ d, s: JK.savings(d) }))
    .sort((a, b) => b.s.pct - a.s.pct || b.s.diff - a.s.diff);
  let ranked = liveCheap;
  if (ranked.length < 3) {
    const liveIds = new Set(ranked.map((x) => String(x.d.id)));
    const soonCheap = matched
      .filter(({ d, st }) => st && !liveIds.has(String(d.id)) && JK.savings(d))
      .map(({ d }) => ({ d, s: JK.savings(d) }))
      .sort((a, b) => b.s.pct - a.s.pct || b.s.diff - a.s.diff);
    ranked = [...ranked, ...soonCheap];
  }
  const top = ranked.slice(0, 3);
  sec.hidden = !top.length;
  if ($('rankCountBadge')) $('rankCountBadge').textContent = ranked.length;
  box.innerHTML = top.map(({ d }, idx) => rankDealRow(d, idx)).join('');
}

/* ---------- 7차 C2: "오늘의 콕" 아침 카드 + 오늘 체크 3개 ---------- */
const DAILY_ITEMS = [
  { id: 'deals', label: '오늘 열리는 공구 보기' },
  { id: 'feeding', label: '이유식 재료 기록' },
  { id: 'supplies', label: '소모품 확인' }
];
function timeGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '좋은 아침이에요';
  if (h >= 11 && h < 17) return '평안한 오후 보내세요';
  if (h >= 17 && h < 21) return '오늘 하루도 수고 많았어요';
  return '늦은 밤, 잠시 쉬어가세요';
}
function getDailyState() {
  const todayIso = JK.iso(now());
  const d = state.daily || {};
  if (d.date === todayIso) {
    return { date: todayIso, done: Array.isArray(d.done) ? [...d.done] : [], streak: Number(d.streak) || 0 };
  }
  const prevDate = JK.parseDate(d.date);
  const diff = prevDate ? JK.daysBetween(now(), prevDate) : 99;
  const carriedStreak = diff === 1 && (d.done || []).length > 0 ? (Number(d.streak) || 0) : 0;
  return { date: todayIso, done: [], streak: carriedStreak, prevStreak: carriedStreak };
}
function toggleDailyCheck(id) {
  const todayIso = JK.iso(now());
  const cur = getDailyState();
  const prevWasEmpty = cur.done.length === 0;
  const set = new Set(cur.done);
  const checking = !set.has(id);
  checking ? set.add(id) : set.delete(id);
  const nextDone = [...set];
  let nextStreak = cur.streak;
  if (prevWasEmpty && nextDone.length > 0) {
    nextStreak = (cur.prevStreak || 0) + 1;
  } else if (nextDone.length === 0) {
    nextStreak = cur.prevStreak || 0;
  }
  state.daily = { date: todayIso, done: nextDone, streak: nextStreak };
  save();
  if (checking) vibrateConfirm();
  renderDailyCheck();
}
function renderDailyCheck() {
  const daily = getDailyState();
  const streakEl = $('dailyStreak');
  if (daily.streak > 0 && daily.done.length > 0) {
    streakEl.textContent = `${daily.streak}일째 아침 콕`;
    streakEl.hidden = false;
  } else if (daily.done.length > 0) {
    streakEl.textContent = `오늘 ${daily.done.length}/${DAILY_ITEMS.length}`;
    streakEl.hidden = false;
  } else {
    streakEl.hidden = true;
  }
  $('dailyCheckList').innerHTML = DAILY_ITEMS.map((item) => {
    const on = daily.done.includes(item.id);
    return `<button type="button" class="daily-chip" data-daily-check="${item.id}" aria-label="${esc(item.label)}" aria-pressed="${on}"><span class="daily-chip__dot" aria-hidden="true">${on ? '✓' : ''}</span><span>${({ deals: '공구 보기', feeding: '재료 기록', supplies: '소모품' })[item.id]}</span></button>`;
  }).join('');
}
/* 이번 달 가이드: 지금 받을 것 하나를 크게(D-day·기간 막대) + 이번 달 목록(체크 상태) + 바로가기. 문구는 챙길 것 데이터(출처 있음) 그대로 */
// 이모지 대신 앱 아이콘 세트와 같은 그림(Taste Skill: 이모지 아이콘은 AI 티)
const SYRINGE_ICO = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#DCE6EF"/><path d="M15 33l4-4m-2-6l8 8 10-10-8-8Z" fill="#FFFDFA" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M27 13l8 8m-4-12l8 8" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/><path d="M21 25l4 4" stroke="#FF7A59" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const kindIco = (k) => ({ 검진: TOOL_ICONS.care, 접종: SYRINGE_ICO, 생활: TOOL_ICONS.feeding })[k] || TOOL_ICONS.care;
function monthGuide(rows, windows, tip, tipIdx) {
  const n = now(), done = state.done || {}, months = JK.ageMonths(birthDate(), n);
  const w = tipIdx >= 0 ? windows[tipIdx] : null;
  const left = w ? JK.daysBetween(w.end, n) : null;
  const pct = w ? Math.max(4, Math.min(100, JK.daysBetween(n, w.start) / Math.max(1, JK.daysBetween(w.end, w.start)) * 100)) : 0;
  const doneN = rows.filter((i) => done[i.kind + '|' + i.text]).length;
  const list = rows.filter((i) => i !== tip).slice(0, 3).map((i) => { const ok = !!done[i.kind + '|' + i.text]; return `<li class="${ok ? 'is-done' : ''}"><span class="mg-ico" aria-hidden="true">${kindIco(i.kind)}</span><span class="mg-txt">${esc(i.text)}</span><span class="mg-st">${ok ? '완료' : esc(i.kind)}</span></li>`; }).join('');
  return `<div class="mg-head"><span class="mg-month">${months < 0 ? '출산 준비' : months + '개월'}</span><b>이번 달 콕 가이드</b><span class="mg-count">${doneN}/${rows.length} 완료</span></div>
    <div class="mg-main">
      <span class="mg-main__ico" aria-hidden="true">${kindIco(tip.kind)}</span>
      <div class="mg-main__body"><div class="mg-main__top"><small>${w && w.phase === 'now' ? '지금 챙길 때예요' : '이번 달 챙길 것'}</small>${w && w.phase === 'now' ? `<span class="mg-dday">${left === 0 ? '오늘' : 'D-' + left}</span>` : ''}</div><strong>${esc(tip.text)}</strong>
        ${w && w.phase === 'now' ? `<div class="mg-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><span class="mg-when">${JK.md(w.end)}까지</span>` : ''}</div>
    </div>
    ${rows.length > 1 ? `<p class="mg-sub">이번 달 함께 챙길 것</p><ul class="mg-list">${list}</ul>` : ''}
    <button type="button" class="mg-go" data-tab="care">검진·접종 챙기러 가기 <span aria-hidden="true">→</span></button>
    <small class="mg-src">출처: ${esc(tip.sourceName)} · 일반 정보예요</small>`;
}
function renderMorningCard(matched, rows, windows) {
  const n = now(), todayIso = JK.iso(n);
  $('homeGreeting').textContent = timeGreeting();
  if ($('morningPulse')) {
    const openToday = matched.filter(({ d }) => JK.iso(JK.parseDate(d.openDate)) === todayIso).length;
    const closeToday = matched.filter(({ d }) => JK.iso(JK.parseDate(d.closeDate)) === todayIso).length;
    $('morningPulse').innerHTML = `
      <button type="button" class="pulse-pill pulse-pill--open" data-home-scope="today"><b>오늘 10시 오픈</b><span>${openToday}건</span></button>
      <button type="button" class="pulse-pill pulse-pill--close" data-home-scope="closing"><b>오늘 밤 마감</b><span>${closeToday}건</span></button>`;
  }
  const tipIdx = rows.findIndex((i, idx) => windows[idx]?.phase === 'now');
  const tipItem = tipIdx >= 0 ? rows[tipIdx] : rows[0];
  if ($('morningTip')) {
    if (tipItem) {
      $('morningTip').innerHTML = monthGuide(rows, windows, tipItem, tipIdx);
      $('morningTip').hidden = false;
    } else {
      $('morningTip').hidden = true;
    }
  }
  renderDailyCheck();
}

/* 9차: 기존 상태를 모아 보여 주는 홈 요약. 개인정보는 화면 안에서만 쓴다. */
function renderOverview(matched) {
  const months = JK.ageMonths(birthDate(), now()), care = careDataFor(viewBand || myBand());
  const live = matched.filter(({ st }) => st.phase !== 'soon');
  const opens = matched.filter(({ st }) => st.tags.some((t) => t.key === 'open')).length;
  const closing = matched.filter(({ st }) => st.tags.some((t) => t.key === 'closing')).length;
  const likes = (state.likes || []).map(dealById).filter(Boolean);
  const likeAlert = likes.some((d) => JK.daysBetween(JK.parseDate(d.openDate), now()) === 1 || JK.iso(JK.parseDate(d.closeDate)) === JK.iso(now()));
  const supply = urgentSupplies()[0] || Object.entries(state.supplies || {}).filter(([id]) => SUPPLIES[id])
    .map(([id, record]) => ({ id, result: supplyDaysLeft(record, now()) })).filter((x) => x.result).sort((a, b) => a.result.days - b.result.days)[0];
  const fresh = new Set(keywordHits().flatMap((h) => h.deals.filter((d) => newIds.has(String(d.id))).map((d) => String(d.id)))).size;
  const ingredients = Object.keys(state.ingredients || {}).filter((name) => ingredientItems().includes(name)).length;
  const feeding = months >= 4 && months <= 12;
  const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  const dots = (count, total) => `<span class="overview-dots" aria-hidden="true">${Array.from({ length: Math.min(total, 7) }, (_, i) => `<i class="${i < count ? 'is-filled' : ''}"></i>`).join('')}</span>`;
  const tile = (attr, image, value, title, extra) => `<button type="button" class="overview-tile" ${attr}><span class="overview-icon">${image}</span><span class="overview-copy"><strong>${esc(value)}</strong><span>${title}</span></span><span class="overview-extra">${extra}</span></button>`;
  $('homeOverview').innerHTML =
    tile('data-overview-deals', icon('M4 7h16l-2 13H6ZM8 7V5a4 4 0 0 1 8 0v2'), `${matched.length}개`, '맞춤 공구', `<span>진행 ${live.length} · 오늘 오픈 ${opens}</span>${dots(opens, matched.length)}`)
    + tile('data-tab="likes"', icon('M12 20S3 15 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 12-9 12Z'), `${likes.length}개`, '찜', `<span>${likeAlert ? '오늘·내일 소식 있어요' : '마음에 담은 공구'}</span><i class="overview-dot ${likeAlert ? 'is-alert' : ''}" aria-hidden="true"></i>`)
    + tile('data-tab="care"', TOOL_ICONS.care, `${care.completed}/${care.rows.length}`, '챙길 것', `<span>검진·접종</span><svg class="overview-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="${care.rows.length ? care.completed / care.rows.length * 100 : 0} 100"/></svg>`)
    + tile('data-supply-view', TOOL_ICONS.supplies, supply ? `D-${supply.result.days}` : '등록하기', supply ? `소모품 · ${esc(SUPPLIES[supply.id].name)}` : '소모품', `<span>${supply ? '입력한 사용량 기준' : '떨어질 날 챙기기'}</span>`)
    + tile(feeding ? 'data-feeding-view' : 'data-tab="night"', feeding ? TOOL_ICONS.feeding : TOOL_ICONS.night, feeding ? feedingStageFor(months).title : '찾아보기', feeding ? '이유식' : '밤 진료', `<span>${feeding ? `먹어 본 재료 ${ingredients}개` : esc(formatRegionLabel(state.night) || '우리 동네 진료 찾기')}</span>`)
    + tile('data-overview-alerts', bellSvg(), state.keywords?.length ? `새 공구 ${fresh}` : '키워드 등록', '키워드 알림', `<span>${state.keywords?.length ? `등록한 단어 ${state.keywords.length}개` : '찾는 공구 알려 주세요'}</span>`);
}
function renderMatchedCategories(matched) {
  $('matchedCategoryTitle').textContent = `${selectedAgeLabel()} 아기에게 지금 열린 공구`;
  $('homeCategories').innerHTML = CATS.map((cat) => {
    const count = matched.filter(({ d }) => d.category === cat).length;
    return `<button type="button" class="matched-category ${count ? '' : 'is-empty'}" data-matched-category="${esc(cat)}">${catIcon(cat)}<span>${esc(cat)}</span><b>${count}<small>개</small></b></button>`;
  }).join('');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-age-scope],[data-matched-category],[data-overview-deals],[data-overview-alerts]');
  if (!b) return;
  if (b.hasAttribute('data-overview-alerts')) { showAlerts(); return; }
  if (b.hasAttribute('data-overview-deals')) {
    allAges = false; homeView = 'dashboard'; renderHome();
    $('homeHeroSection').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); return;
  }
  if (b.hasAttribute('data-matched-category')) {
    allAges = false; filterCat = b.dataset.matchedCategory; sellerFilter = null; dealScope = 'all'; homeView = 'deals';
    renderHome(); window.scrollTo(0, 0); return;
  }
  allAges = b.dataset.ageScope === 'all'; sellerFilter = null;
  renderHome();
});

/* ---------- 7차 C3: 셀러 스토리 링 + 전체 화면 스토리 카드 ---------- */
let storyState = { groups: [], groupIdx: 0, itemIdx: 0, timer: null };

function buildSellerGroups(deals) {
  const seen = new Set((state.seen || []).map(String));
  const map = new Map();
  const todayIso = JK.iso(now());
  deals.forEach((d) => {
    const st = JK.dealStatus(d, now());
    if (!st) return;
    const seller = d.seller || '@지금콕';
    if (!map.has(seller)) map.set(seller, { seller, deals: [], hasUnseen: false, openToday: false });
    const g = map.get(seller);
    g.deals.push({ d, st });
    if (!seen.has(String(d.id))) g.hasUnseen = true;
    if (JK.iso(JK.parseDate(d.openDate)) === todayIso) g.openToday = true;
  });
  return [...map.values()].sort((a, b) => (b.hasUnseen - a.hasUnseen) || (b.openToday - a.openToday));
}
function storyRailHtml(groups) {
  return groups.map((g) => {
    const first = g.deals[0].d;
    const shortName = g.seller.replace(/^@/, '');
    return `<button type="button" class="story-item ${g.hasUnseen ? 'is-unseen' : 'is-seen'}" data-story-seller="${esc(g.seller)}" role="listitem" aria-label="${esc(g.seller)} 공구 ${g.deals.length}개 보기">
      <span class="story-ring">${photo(first)}${g.openToday ? '<span class="story-ring__tag">10시</span>' : ''}</span>
      <span class="story-name">${esc(shortName)}</span>
    </button>`;
  }).join('');
}
function renderSellerStories(homeDeals, allListDeals) {
  const homeGroups = buildSellerGroups(homeDeals);
  const section = $('homeStoriesSection');
  if (section) {
    section.hidden = !homeGroups.length;
    $('homeStories').innerHTML = storyRailHtml(homeGroups);
    if ($('storyCountBadge')) $('storyCountBadge').textContent = homeGroups.length;
  }
  const listGroups = buildSellerGroups(allListDeals.length ? allListDeals : homeDeals);
  if ($('dealsStories')) {
    $('dealsStories').hidden = !listGroups.length;
    $('dealsStories').innerHTML = storyRailHtml(listGroups);
  }
}
function stopStoryTimer() {
  if (storyState.timer) { clearTimeout(storyState.timer); storyState.timer = null; }
}
function markDealSeen(id) {
  const s = new Set((state.seen || []).map(String));
  if (!s.has(String(id))) {
    s.add(String(id));
    state.seen = [...s].slice(-500);
    save();
  }
}
function renderStoryCard() {
  stopStoryTimer();
  const group = storyState.groups[storyState.groupIdx];
  if (!group) { closeStory(); return; }
  const entry = group.deals[storyState.itemIdx];
  if (!entry) { closeStory(); return; }
  const { d, st } = entry;
  markDealSeen(d.id);
  const s = JK.savings(d), future = JK.parseDate(d.openDate) > now();
  const ad = d.ad && d.ad !== '없음', badge = dealBadgeInfo(d, st);
  const key = 'story-' + d.id;
  const auto = !reducedMotion();

  $('storyFrame').innerHTML = `
    <div class="story-bars" aria-hidden="true">${group.deals.map((_, idx) => `<span class="story-bar ${idx < storyState.itemIdx ? 'is-done' : idx === storyState.itemIdx ? (auto ? 'is-active' : 'is-done') : ''}"><i></i></span>`).join('')}</div>
    <div class="story-head">
      <div class="story-head__seller"><strong>${esc(group.seller)}</strong><span>${storyState.itemIdx + 1} / ${group.deals.length}</span></div>
      <button type="button" class="story-close" id="storyCloseBtn" aria-label="스토리 닫기"><svg class="icon" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </div>
    <div class="story-stage">
      <button type="button" class="story-nav story-nav--prev" data-story-nav="prev" aria-label="이전 공구"></button>
      <button type="button" class="story-nav story-nav--next" data-story-nav="next" aria-label="다음 공구"></button>
      <div class="story-photo-wrap">${photo(d)}<span class="photo-status ${badge.cls}">${esc(badge.text)}</span><span class="photo-caption">연출 예시</span></div>
      <div class="story-body">
        <div class="story-tags">${ageBadge(d)}${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}<span class="story-cat">${esc(d.category)}</span></div>
        <h2 class="story-title">${esc(d.product)}</h2>
        ${future ? `<p class="story-price">${esc(JK.md(JK.parseDate(d.openDate)))} 10시 오픈 예정</p>` : ''}
        ${priceCompareHtml(d, 'full')}
        ${ad ? `<p class="story-ad-note">[광고] ${esc(d.ad)} · 이 링크로 구매하면 지금콕이 수수료를 받을 수 있어요.</p>` : ''}
      </div>
    </div>
    <div class="story-foot">
      <div class="story-foot__row">
        ${future
          ? `<button type="button" class="btn story-cta" data-toggle="${esc(key)}">오픈 알림 받기</button>`
          : `<a class="btn story-cta" href="${esc(d.link)}" target="_blank" rel="noopener${ad ? ' sponsored' : ''}">공구 보러 가기</a>`}
        ${likeBtn(d)}
        <button type="button" class="story-sub-btn" data-share="${esc(d.id)}" aria-label="공유">공유</button>
      </div>
      ${calMenu(JK.dealEvent(d, st), key, d.id)}
      <button type="button" class="story-detail-btn" data-story-detail="${esc(d.id)}">상세 정보 보기</button>
    </div>`;

  if (auto) {
    storyState.timer = setTimeout(() => stepStory(1), 5000);
  }
}
function openStory(seller) {
  const n = now(), band = viewBand || myBand();
  const baseDeals = (allAges || homeView === 'deals')
    ? data.deals.filter((d) => JK.dealStatus(d, n))
    : data.deals.filter((d) => JK.dealStatus(d, n) && JK.bandIds(d.bands).includes(band.id));
  const groups = buildSellerGroups(baseDeals.length ? baseDeals : data.deals);
  const idx = groups.findIndex((g) => g.seller === seller);
  if (idx < 0) return;
  storyState = { groups, groupIdx: idx, itemIdx: 0, timer: null };
  $('storyViewer').hidden = false;
  document.body.classList.add('is-story-open');
  renderStoryCard();
}
function stepStory(dir) {
  const group = storyState.groups[storyState.groupIdx];
  if (!group) { closeStory(); return; }
  const nextItem = storyState.itemIdx + dir;
  if (nextItem >= 0 && nextItem < group.deals.length) {
    storyState.itemIdx = nextItem;
    renderStoryCard();
  } else if (dir > 0 && storyState.groupIdx + 1 < storyState.groups.length) {
    storyState.groupIdx++;
    storyState.itemIdx = 0;
    renderStoryCard();
  } else if (dir < 0 && storyState.groupIdx > 0) {
    storyState.groupIdx--;
    storyState.itemIdx = storyState.groups[storyState.groupIdx].deals.length - 1;
    renderStoryCard();
  } else {
    closeStory();
  }
}
function closeStory() {
  stopStoryTimer();
  $('storyViewer').hidden = true;
  document.body.classList.remove('is-story-open');
  if (tab === 'home') renderHome();
}

/* ---------- 탭: 일정 ---------- */
function renderAgendaList() {
  const n = now();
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
      <span class="agenda__price">${won(d.price)}</span>${liked(d.id) ? `<span class="agenda__like" aria-label="찜한 공구">${kokHeartSvg('kok-heart kok-heart--xs')}</span>` : ''}
    </button>`).join('')}
  </div>`).join('') + '<p class="note">앞으로 2주 일정이에요. 눌러서 자세히 보기. 빠진 공구가 있으면 <button type="button" class="link-btn" data-tab="report">제보해 주세요</button></p>';
}

/* ---------- 탭: 찜 ---------- */
function renderLikes() {
  const ids = state.likes || [];
  const deals = ids.map(dealById).filter(Boolean);
  const n = now();
  deals.sort((a, b) => { const sa = JK.dealStatus(a, n), sb = JK.dealStatus(b, n); return (sa ? sa.order : 99) - (sb ? sb.order : 99); });
  const active = deals.filter((d) => JK.dealStatus(d, n)), ended = deals.filter((d) => !JK.dealStatus(d, n));
  $('likeSummary').textContent = `오늘 마감 ${active.filter((d) => JK.iso(JK.parseDate(d.closeDate)) === JK.iso(n)).length} · 내일 오픈 ${active.filter((d) => JK.daysBetween(JK.parseDate(d.openDate), n) === 1).length}`;
  $('likeList').innerHTML = deals.length ? active.map((d) => dealCard(d, { row: true })).join('') + (ended.length ? `<details><summary>끝난 공구 ${ended.length}</summary>${ended.map((d) => dealCard(d, { row: true })).join('')}</details>` : '')
    : `<div class="empty panel empty--likes"><span class="empty-kok-mark" aria-hidden="true">${kokHeartSvg('kok-heart kok-heart--empty')}</span><p>아직 찜한 공구가 없어요.<br>공구 카드의 <b>콕 찜</b> 하트를 눌러 모아 보세요.</p></div>`;
}

/* ---------- 검색 ---------- */
function renderSearch() {
  const q = $('searchInput').value;
  const band = myBand();
  let found = JK.searchDeals(data.deals, q, now());
  if (state.onlyLowest) found = found.filter(({ d }) => JK.priceCompare(d)?.isLowest);
  if ($('searchMine').checked) found = found.filter(({ d }) => JK.bandIds(d.bands).includes(band.id));
  if (!q.trim()) {
    $('searchHint').innerHTML = '<p class="note">카테고리로 찾기</p><div class="chips">'
      + CATS.map((c) => `<button type="button" class="chip" data-q="${esc(c)}">${esc(c)}</button>`).join('') + '</div><p class="note">개월 맞춤 · 최근 검색어</p><div class="suggestion-row">' + suggestions(band) + '</div>';
    $('searchList').innerHTML = '';
    return;
  }
  const kw = cleanKeyword(q), on = (state.keywords || []).includes(kw);
  $('searchHint').innerHTML = `<div class="kw-hint"><p class="note">'${esc(q.trim())}' 공구 ${found.length}개 (끝난 공구 제외)</p>${kw ? `<button type="button" class="kw-toggle" data-kw-toggle="${esc(kw)}" aria-pressed="${on}">${bellSvg()}${on ? '키워드 알림 받는 중' : '새 공구 오면 알림'}</button>` : ''}</div>`;
  $('searchList').innerHTML = found.length ? found.map(({ d }) => dealCard(d, { row: true })).join('')
    : '<p class="empty panel">찾는 공구가 아직 없어요. <button type="button" class="link-btn" data-request>이런 공구 찾아요</button> <button type="button" class="link-btn" data-tab="report">제보해 주세요</button>.</p>';
}
/* 키워드 알림: 등록한 단어가 들어간 공구를 알림함에 모아 보여 줌 (이 폰에만 저장) */
const MAX_KEYWORDS = 10;
function cleanKeyword(s) { return String(s || '').trim().replace(/\s+/g, ' ').slice(0, 20); }
function bellSvg() { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 21h4"/></svg>'; }
function keywordHits() {
  return (state.keywords || []).map((kw) => {
    const deals = JK.searchDeals(data.deals, kw, now()).map(({ d }) => d);
    return { kw, deals, fresh: deals.filter((d) => newIds.has(String(d.id))).length };
  });
}
function toggleKeyword(kw) {
  kw = cleanKeyword(kw); if (!kw) return;
  const list = state.keywords || [], on = list.includes(kw);
  if (!on && list.length >= MAX_KEYWORDS) { toast(`키워드는 ${MAX_KEYWORDS}개까지예요. 알림함에서 지우고 다시 넣어 주세요.`); return; }
  state.keywords = on ? list.filter((k) => k !== kw) : [...list, kw]; save();
  if (!on) vibrateConfirm();
  toast(on ? `'${kw}' 키워드 알림을 껐어요.` : `'${kw}' 공구가 올라오면 알림함에 보여 드릴게요.`);
}
function keywordSectionHtml() {
  const hits = keywordHits();
  const rows = hits.map(({ kw, deals, fresh }) => `<div class="kw-row"><button type="button" class="kw-chip" data-kw-search="${esc(kw)}">${esc(kw)} <b>${deals.length}</b>${fresh ? `<i class="kw-new">새 ${fresh}</i>` : ''}</button><button type="button" class="kw-del" data-kw-toggle="${esc(kw)}" aria-label="${esc(kw)} 키워드 지우기">×</button></div>`).join('');
  return `<section class="kw-section"><h3>키워드 알림</h3><p class="note">등록한 단어가 들어간 공구가 열리면 여기에 보여요.</p>${rows ? `<div class="kw-list">${rows}</div>` : ''}<form class="kw-form" id="kwForm"><label class="sr-only" for="kwInput">알림 받을 키워드</label><input id="kwInput" maxlength="20" placeholder="예: 기저귀, 아기띠" autocomplete="off"><button class="btn kw-add">추가</button></form></section>`;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-kw-toggle]');
  if (t) { toggleKeyword(t.dataset.kwToggle); if ($('kwForm')) showAlerts(); else renderSearch(); return; }
  const s = e.target.closest('[data-kw-search]');
  if (s) { closeSheet(); showTab('search'); $('searchInput').value = s.dataset.kwSearch; renderSearch(); }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'kwForm') return;
  e.preventDefault(); const kw = cleanKeyword($('kwInput').value);
  if (kw && !(state.keywords || []).includes(kw)) toggleKeyword(kw);
  showAlerts();
});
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
  applyReportMode();
}
$('reportForm').addEventListener('input', (ev) => { ev.target.removeAttribute('aria-invalid'); $('reportErr').hidden = true; });
$('reportForm').onsubmit = async (ev) => {
  ev.preventDefault();
  const f = $('reportForm').elements, btn = $('reportBtn');
  if (btn.disabled || f.website.value) return;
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
  $('reportForm').querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid')); renderReport(); $('reportDone').hidden = true; $('reportForm').hidden = false;
};

/* ---------- 셀러 라방 등록 (같은 화면, 위 스위치로 바꿈) ---------- */
let reportMode = 'deal';
function applyReportMode() {
  const live = reportMode === 'live';
  document.querySelectorAll('[data-report-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.reportMode === reportMode));
  $('reportTitle').textContent = live ? '라방 등록하기' : '공구 제보하기';
  $('reportIntro').textContent = live ? '육아 라이브 방송을 하시는 셀러·브랜드님, 방송 일정을 알려 주세요. 등록은 무료이고, 확인 후 라방 탭에 올라가요.' : '셀러님이나 공구 소식을 아는 분이 알려 주세요. 제보는 무료이고, 확인 후 지금콕에 올릴지는 운영자가 정해요.';
  $('reportForm').hidden = live; $('reportDone').hidden = true; $('liveForm').hidden = !live; $('liveDone').hidden = true;
  if (live && $('liveCat').options.length === 1) $('liveCat').insertAdjacentHTML('beforeend', Object.keys(LIVE_ART15).map((c) => `<option>${esc(c)}</option>`).join(''));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-report-mode],[data-tab="report"]'); // 그냥 '제보' 버튼은 공구 제보로
  if (b) { reportMode = b.dataset.reportMode || 'deal'; applyReportMode(); }
});
$('liveForm').addEventListener('input', (ev) => { ev.target.removeAttribute('aria-invalid'); $('liveErr').hidden = true; });
$('liveForm').onsubmit = async (ev) => {
  ev.preventDefault();
  const f = $('liveForm').elements, btn = $('liveBtn');
  if (btn.disabled || f.website.value) return;
  const r = { brand: f.brand.value.trim(), title: f.title.value.trim(), start: f.start.value, platform: f.platform.value, url: f.url.value.trim(),
    price: f.price.value.trim(), benefit: f.benefit.value.trim(), category: f.category.value, contact: f.contact.value.trim(), agree: f.agree.checked };
  const bad = JK.checkLive(r);
  if (bad) {
    $('liveErr').textContent = bad.msg; $('liveErr').hidden = false;
    const el = f[bad.field]; if (el) { el.setAttribute('aria-invalid', 'true'); el.focus({ preventScroll: false }); }
    return;
  }
  if (!r.contact) r.agree = false;
  btn.disabled = true; const label = btn.textContent; btn.textContent = '보내는 중…';
  try {
    if (CONFIG.LIVE_URL) { // 라방 시트와 같은 Apps Script. 노출이 빈 채로 들어가 운영자가 확인 후 Y
      const res = await fetch(CONFIG.LIVE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type: 'live', ...r }) });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'failed');
    }
    $('liveDoneNote').textContent = CONFIG.LIVE_URL ? '확인 후 라방 탭 일정에 올라가요. 보통 하루 안에 확인해요.' : '샘플 화면이라 실제로 보내지지는 않았어요.';
    $('liveForm').hidden = true; $('liveDone').hidden = false; $('liveDone').focus();
  } catch {
    $('liveErr').textContent = '보내지 못했어요. 잠시 뒤 다시 시도해 주세요.'; $('liveErr').hidden = false;
  } finally { btn.disabled = false; btn.textContent = label; }
};
$('liveAgain').onclick = () => {
  $('liveForm').reset(); $('liveErr').hidden = true;
  $('liveForm').querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid')); $('liveDone').hidden = true; $('liveForm').hidden = false;
};

/* ---------- 탭: 더보기 ---------- */
function renderMore() {
  const b = birthDate(), n = now();
  const months = b ? JK.ageMonths(b, n) : null;
  const ageStr = !b ? '' : months < 0 ? `출산 D-${JK.daysBetween(b, n)}` : `${months}개월`;
  const regionStr = formatRegionLabel(state.night);
  const parts = [babyName(), ageStr, regionStr].filter(Boolean);
  $('birthNow').textContent = parts.join(' · ');
  $('moreAvatar').innerHTML = `<span class="avatar avatar--xs">${avatarInner(babyPhoto(), state.baby?.name, false)}</span>`;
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
  document.body.classList.remove('is-onboarding');
  $('start').hidden = true; $('tabbar').hidden = false;
  document.querySelectorAll('.tab').forEach((s) => { s.hidden = s.id !== 'tab-' + name; });
  const navName = name === 'agenda' ? 'deals' : ['likes', 'liveLikes', 'tools', 'more', 'report', 'supplies', 'feeding', 'night', 'firstaid', 'weekend', 'care', 'party', 'money', 'calc', 'guide'].includes(name) ? 'my' : name;
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === navName ? 'page' : 'false'));
  $('searchBtn').hidden = false;
  $('recentBtn').hidden = false; $('alertsBtn').hidden = false;
  ({
    home: renderHome, deals: renderDeals15, live: renderLive15, my: renderMy15, liveLikes: renderLiveLikes15, agenda: renderAgenda, likes: renderLikes, more: renderMore, koktalk: () => window.renderKoktalk(),
    search: renderSearch, report: renderReport, supplies: renderSupplies, feeding: renderFeeding,
    party: renderParty, money: renderMoney, calc: () => window.renderCalc(), guide: () => window.renderGuide(), tools: renderTools, night: renderNight, firstaid: renderFirstAid, weekend: renderWeekend, care: renderCare
  })[name]();
  updateBadges();
  if (entering) react($('tab-' + name), 'is-entering');
}
function rerender() { showTab(tab); if (!$('sheet').hidden && openSheet.id) openSheet(openSheet.id); }

/* ---------- 7차: 단계형 "아기 프로필 만들기" (0~4단계) ---------- */
let wiz = { step: 0, photo: '', name: '', birthMode: 'born', birth: '', sido: '', gu: '', cats: new Set(), photoDropped: false };

function renderRegionPicker(sidoBox, guWrap, guBox, pickedEl, current, onPick) {
  const { sidos, gusBySido } = getRegionOptions();
  let host = sidoBox.closest('.rmap-list')?.previousElementSibling;
  if (!host) { // 처음 한 번: 지도 자리 만들고 버튼 목록은 접기
    host = Object.assign(document.createElement('div'), { className: 'rmap-host' });
    const list = Object.assign(document.createElement('details'), { className: 'rmap-list', innerHTML: '<summary>목록으로 고르기</summary>' });
    sidoBox.before(host); host.after(list); list.append(sidoBox, guWrap);
  }
  host.innerHTML = regionMapHtml(current, 'data-pick-sido', 'data-pick-gu');
  host.onclick = (e) => {
    const s = e.target.closest('[data-pick-sido]'), g = e.target.closest('[data-pick-gu]');
    if (s) onPick({ sido: s.dataset.pickSido, gu: '' }); else if (g) onPick({ sido: current.sido, gu: g.dataset.pickGu });
  };
  const btn = (attr, val, label, active) => `<button type="button" class="region-chip" ${attr}="${esc(val)}" aria-pressed="${active}">${esc(label)}</button>`;
  sidoBox.innerHTML = sidos.map((s) => btn('data-pick-sido', s, SIDO_SHORT[s] || s, s === current.sido)).join('');
  sidoBox.onclick = (e) => {
    const b = e.target.closest('[data-pick-sido]');
    if (!b) return;
    const nextSido = b.dataset.pickSido === current.sido ? '' : b.dataset.pickSido;
    onPick({ sido: nextSido, gu: '' });
  };
  const gus = current.sido ? (gusBySido[current.sido] || []) : [];
  guWrap.hidden = !current.sido || !gus.length;
  if (!guWrap.hidden) {
    guBox.innerHTML = btn('data-pick-gu', '', '전체', !current.gu)
      + gus.map((g) => btn('data-pick-gu', g, g, g === current.gu)).join('');
    guBox.onclick = (e) => {
      const b = e.target.closest('[data-pick-gu]');
      if (!b) return;
      onPick({ sido: current.sido, gu: b.dataset.pickGu });
    };
  }
  if (pickedEl) {
    pickedEl.textContent = current.sido ? `선택한 동네: ${formatRegionLabel(current)}` : '아직 동네를 고르지 않았어요 (나중에 바꿀 수 있어요)';
  }
}

function updateWizBirthUI(showErr = false) {
  const label = $('birthFieldLabel');
  if (label) label.innerHTML = wiz.birthMode === 'expecting' ? '출산 예정일 <em>*</em>' : '아기 생일 <em>*</em>';
  document.querySelectorAll('#startForm [data-birth-mode]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.birthMode === wiz.birthMode));
  });
  const val = $('birth').value;
  const check = evaluateBirthInput(val, wiz.birthMode);
  if (val && check.ok) {
    $('birthPreview').textContent = check.preview;
    $('birthPreview').hidden = false;
    $('birthError').hidden = true;
    $('birth').removeAttribute('aria-invalid');
  } else if (val && !check.ok) {
    $('birthPreview').hidden = true;
    $('birthError').textContent = check.error;
    $('birthError').hidden = false;
    $('birth').setAttribute('aria-invalid', 'true');
  } else {
    $('birthPreview').hidden = true;
    if (showErr) {
      $('birthError').textContent = check.error;
      $('birthError').hidden = false;
      $('birth').setAttribute('aria-invalid', 'true');
    } else {
      $('birthError').hidden = true;
      $('birth').removeAttribute('aria-invalid');
    }
  }
  return check;
}

function updateWizAvatarUI() {
  $('wizAvatarPreview').innerHTML = avatarInner(wiz.photo, wiz.name, true);
  $('wizPhotoActions').hidden = !wiz.photo;
  $('wizPhotoHint').hidden = !!wiz.photo;
}

function renderWizStep() {
  const s = wiz.step;
  [0, 1, 2, 3, 4].forEach((i) => {
    const el = i === 1 ? $('startForm') : $('wizStep' + i);
    if (el) el.hidden = i !== s;
  });
  const showBar = s >= 1 && s <= 3;
  $('wizBar').hidden = !showBar;
  if (showBar) {
    $('wizStepLabel').textContent = `${s} / 3`;
    $('wizProgressBar').style.width = `${Math.round((s / 3) * 100)}%`;
    $('wizSkip').hidden = s === 1;
  }
  if (s === 1) {
    $('babyName').value = wiz.name;
    $('birth').value = wiz.birth;
    updateWizAvatarUI();
    updateWizBirthUI(false);
  } else if (s === 2) {
    renderRegionPicker($('wizRegionSido'), $('wizRegionGuWrap'), $('wizRegionGu'), $('wizRegionPicked'),
      { sido: wiz.sido, gu: wiz.gu },
      (next) => { wiz.sido = next.sido; wiz.gu = next.gu; renderWizStep(); });
  } else if (s === 3) {
    const drawCats = () => {
      $('catChips').innerHTML = CATS.map((c) => `<button type="button" class="category" data-v="${esc(c)}" aria-pressed="${wiz.cats.has(c)}">${catIcon(c)}<span>${esc(c)}</span></button>`).join('');
      $('wizCatHint').textContent = wiz.cats.size ? `${wiz.cats.size}개 골랐어요.` : '안 골라도 모든 공구를 볼 수 있어요.';
    };
    drawCats();
    $('catChips').onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      wiz.cats.has(b.dataset.v) ? wiz.cats.delete(b.dataset.v) : wiz.cats.add(b.dataset.v);
      drawCats();
    };
  } else if (s === 4) {
    const displayName = babyName({ name: wiz.name });
    const safePhoto = wiz.photoDropped ? '' : wiz.photo;
    $('wizDoneAvatar').innerHTML = avatarInner(safePhoto, wiz.name, false);
    $('wizDoneTitle').innerHTML = `${esc(displayName)} 프로필이<br>만들어졌어요`;
    const b = JK.parseDate(wiz.birth), n = now(), m = b ? JK.ageMonths(b, n) : 0;
    const ageSummary = m < 0
      ? `출산까지 D-${JK.daysBetween(b, n)} (예정일 ${wiz.birth.replace(/-/g, '.')})`
      : `${m}개월 · 생후 ${daysSinceBirth(b, n)}일 (${wiz.birth.replace(/-/g, '.')})`;
    const regionSummary = wiz.sido ? formatRegionLabel({ sido: wiz.sido, gu: wiz.gu }) : '설정 안 함 (나중에 더보기에서 변경)';
    const catSummary = wiz.cats.size ? [...wiz.cats].join(', ') : '전체 보기';
    $('wizDoneSummary').innerHTML = `<div><dt>개월</dt><dd>${esc(ageSummary)}</dd></div>
      <div><dt>우리 동네</dt><dd>${esc(regionSummary)}</dd></div>
      <div><dt>관심 주제</dt><dd>${esc(catSummary)}</dd></div>`;
    $('wizDonePhotoWarn').hidden = !wiz.photoDropped;
    if (wiz.photoDropped) $('wizDonePhotoWarn').textContent = '저장 공간이 부족해 사진은 저장하지 못했어요. 나머지 정보는 저장했어요.';
  }
  const activeEl = s === 1 ? $('startForm') : $('wizStep' + s);
  react(activeEl, 'is-entering');
  window.scrollTo(0, 0);
}

function finishWizard() {
  const cleanName = sanitizeBabyName(wiz.name);
  const nextNight = wiz.sido ? { sido: wiz.sido, gu: wiz.gu || '' } : undefined;
  state = {
    ...state,
    birth: wiz.birth,
    baby: { name: cleanName, photo: wiz.photo || '' },
    cats: [...wiz.cats]
  };
  if (nextNight) state.night = nextNight;
  else delete state.night;
  const res = saveState();
  vibrateConfirm();
  wiz.photoDropped = !!res.photoDropped;
  if (res.photoDropped) {
    wiz.photo = '';
    toast('사진은 저장하지 못했어요.');
  }
  wiz.step = 4;
  renderWizStep();
}

function showStart(initialStep = 0) {
  homeView = 'dashboard'; dealScope = 'all';
  document.body.classList.add('is-onboarding');
  $('start').hidden = false; $('tabbar').hidden = true; $('searchBtn').hidden = true;
  $('recentBtn').hidden = true; $('alertsBtn').hidden = true;
  document.querySelectorAll('.tab').forEach((s) => { s.hidden = true; });
  const existingBirth = JK.parseDate(state.birth);
  wiz = {
    step: initialStep,
    photo: babyPhoto(),
    name: sanitizeBabyName(state.baby?.name),
    birthMode: existingBirth && existingBirth > now() ? 'expecting' : 'born',
    birth: state.birth || '',
    sido: state.night?.sido || '',
    gu: state.night?.gu || '',
    cats: new Set(state.cats || []),
    photoDropped: false
  };
  renderWizStep();
}

function bindWizardEvents() {
  $('wizStartBtn').onclick = () => { wiz.step = 1; renderWizStep(); };
  $('wizBack').onclick = () => { if (wiz.step > 0) { wiz.step--; renderWizStep(); } };
  $('wizSkip').onclick = () => {
    if (wiz.step === 2) { wiz.sido = ''; wiz.gu = ''; wiz.step = 3; renderWizStep(); }
    else if (wiz.step === 3) { wiz.cats.clear(); finishWizard(); }
  };
  $('wizPhotoChange').onclick = () => $('wizPhotoInput').click();
  $('wizPhotoRemove').onclick = () => { wiz.photo = ''; $('wizPhotoInput').value = ''; $('wizPhotoErr').hidden = true; updateWizAvatarUI(); };
  $('wizPhotoInput').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('wizPhotoErr').hidden = true;
    try {
      wiz.photo = await resizePhotoToDataUrl(file);
      updateWizAvatarUI();
    } catch {
      $('wizPhotoErr').textContent = '사진을 불러오지 못했어요. 다른 이미지를 골라 주세요.';
      $('wizPhotoErr').hidden = false;
    } finally { e.target.value = ''; }
  };
  $('babyName').oninput = (e) => { wiz.name = e.target.value.slice(0, 10); updateWizAvatarUI(); };
  document.querySelectorAll('#startForm [data-birth-mode]').forEach((b) => {
    b.onclick = () => { wiz.birthMode = b.dataset.birthMode; updateWizBirthUI(false); };
  });
  $('birth').oninput = () => { wiz.birth = $('birth').value; updateWizBirthUI(false); };
  $('startForm').onsubmit = (ev) => {
    ev.preventDefault();
    wiz.name = sanitizeBabyName($('babyName').value);
    wiz.birth = $('birth').value;
    const check = updateWizBirthUI(true);
    if (!check.ok) { $('birth').focus(); return; }
    wiz.step = 2;
    renderWizStep();
  };
  $('wizNext2').onclick = () => { wiz.step = 3; renderWizStep(); };
  $('wizFinishBtn').onclick = () => finishWizard();
  $('wizGoHomeBtn').onclick = () => {
    viewBand = null; filterCat = null; computeNew(); showTab('home'); window.scrollTo(0, 0);
  };
}

/* ---------- 7차: 프로필 수정 시트 (홈 맨 위 + 더보기에서 열림) ---------- */
function openProfileSheet() {
  const existingBirth = JK.parseDate(state.birth);
  const draft = {
    photo: babyPhoto(),
    name: sanitizeBabyName(state.baby?.name),
    birthMode: existingBirth && existingBirth > now() ? 'expecting' : 'born',
    birth: state.birth || '',
    sido: state.night?.sido || '',
    gu: state.night?.gu || '',
    cats: new Set(state.cats || [])
  };

  openUtility('아기 프로필 바꾸기', `
    <form id="profileEditForm" class="profile-sheet" novalidate>
      <div class="photo-field photo-field--compact">
        <label class="avatar-pick" for="editPhotoInput">
          <span class="avatar avatar--md" id="editAvatarPreview" aria-hidden="true"></span>
          <span class="avatar-pick__badge" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M4 8h3l2-2h6l2 2h3v11H4Z"/><circle cx="12" cy="13.5" r="3.2"/></svg></span>
          <span class="sr-only">아기 사진 바꾸기</span>
        </label>
        <input type="file" id="editPhotoInput" accept="image/*" class="sr-only">
        <div class="photo-field__side">
          <div class="photo-field__actions">
            <button type="button" class="link-btn" id="editPhotoChange">${draft.photo ? '사진 바꾸기' : '사진 고르기'}</button>
            <button type="button" class="link-btn link-btn--danger" id="editPhotoRemove" ${draft.photo ? '' : 'hidden'}>지우기</button>
          </div>
          <p class="lock photo-lock"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 4v3"/></svg><span>사진은 이 폰에만 저장돼요. 지금콕 서버로 보내지 않아요.</span></p>
          <p class="form-err field-error" id="editPhotoErr" role="alert" hidden></p>
        </div>
      </div>

      <label class="field" for="editBabyName">
        <span>아기 이름 또는 애칭 <small>(선택 · 최대 10자)</small></span>
        <input type="text" id="editBabyName" maxlength="10" value="${esc(draft.name)}" placeholder="예: 콕이 (비우면 '우리 아기')" autocomplete="off">
      </label>

      <div class="field">
        <span class="field__label">출산 여부</span>
        <div class="feature-segment" role="group" aria-label="출산 여부">
          <button type="button" data-edit-mode="born" aria-pressed="${draft.birthMode === 'born'}">태어났어요</button>
          <button type="button" data-edit-mode="expecting" aria-pressed="${draft.birthMode === 'expecting'}">아직 뱃속이에요</button>
        </div>
      </div>

      <label class="field" for="editBirth">
        <span id="editBirthLabel">${draft.birthMode === 'expecting' ? '출산 예정일' : '아기 생일'} <em>*</em></span>
        <input type="date" id="editBirth" value="${esc(draft.birth)}" required aria-describedby="editBirthPreview editBirthErr">
        <small class="birth-preview" id="editBirthPreview" aria-live="polite" hidden></small>
        <small class="form-err field-error" id="editBirthErr" role="alert" hidden></small>
      </label>

      <div class="field">
        <span class="field__label">우리 동네 <small>(선택 · 시·도만 골라도 돼요)</small></span>
        <div class="chips region-chips" id="editRegionSido" role="group" aria-label="시·도 선택"></div>
        <div id="editRegionGuWrap" hidden>
          <p class="region-picker__label">시·군·구</p>
          <div class="chips region-chips" id="editRegionGu" role="group" aria-label="시·군·구 선택"></div>
        </div>
        <p class="region-picker__picked" id="editRegionPicked"></p>
      </div>

      <fieldset class="field">
        <legend>관심 있는 것 <small>(선택)</small></legend>
        <div class="chips profile-cats" id="editCatChips"></div>
      </fieldset>

      <button type="submit" class="btn">저장하기</button>
    </form>
  `);

  const syncAvatar = () => {
    $('editAvatarPreview').innerHTML = avatarInner(draft.photo, draft.name, false);
    $('editPhotoChange').textContent = draft.photo ? '사진 바꾸기' : '사진 고르기';
    $('editPhotoRemove').hidden = !draft.photo;
  };
  const syncBirth = (showErr = false) => {
    $('editBirthLabel').innerHTML = draft.birthMode === 'expecting' ? '출산 예정일 <em>*</em>' : '아기 생일 <em>*</em>';
    document.querySelectorAll('[data-edit-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.editMode === draft.birthMode)));
    const check = evaluateBirthInput($('editBirth').value, draft.birthMode);
    if ($('editBirth').value && check.ok) {
      $('editBirthPreview').textContent = check.preview; $('editBirthPreview').hidden = false;
      $('editBirthErr').hidden = true; $('editBirth').removeAttribute('aria-invalid');
    } else if ($('editBirth').value || showErr) {
      $('editBirthPreview').hidden = true;
      $('editBirthErr').textContent = check.error; $('editBirthErr').hidden = false;
      $('editBirth').setAttribute('aria-invalid', 'true');
    } else {
      $('editBirthPreview').hidden = true; $('editBirthErr').hidden = true;
      $('editBirth').removeAttribute('aria-invalid');
    }
    return check;
  };
  const syncRegion = () => {
    renderRegionPicker($('editRegionSido'), $('editRegionGuWrap'), $('editRegionGu'), $('editRegionPicked'),
      { sido: draft.sido, gu: draft.gu },
      (next) => { draft.sido = next.sido; draft.gu = next.gu; syncRegion(); });
  };
  const syncCats = () => {
    $('editCatChips').innerHTML = CATS.map((c) => `<button type="button" class="category" data-edit-cat="${esc(c)}" aria-pressed="${draft.cats.has(c)}">${catIcon(c)}<span>${esc(c)}</span></button>`).join('');
    $('editCatChips').onclick = (e) => {
      const b = e.target.closest('[data-edit-cat]');
      if (!b) return;
      draft.cats.has(b.dataset.editCat) ? draft.cats.delete(b.dataset.editCat) : draft.cats.add(b.dataset.editCat);
      syncCats();
    };
  };

  syncAvatar(); syncBirth(false); syncRegion(); syncCats();

  $('editPhotoChange').onclick = () => $('editPhotoInput').click();
  $('editPhotoRemove').onclick = () => { draft.photo = ''; $('editPhotoInput').value = ''; $('editPhotoErr').hidden = true; syncAvatar(); };
  $('editPhotoInput').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('editPhotoErr').hidden = true;
    try {
      draft.photo = await resizePhotoToDataUrl(file);
      syncAvatar();
    } catch {
      $('editPhotoErr').textContent = '사진을 불러오지 못했어요. 다른 이미지를 골라 주세요.';
      $('editPhotoErr').hidden = false;
    } finally { e.target.value = ''; }
  };
  $('editBabyName').oninput = (e) => { draft.name = e.target.value.slice(0, 10); syncAvatar(); };
  document.querySelectorAll('[data-edit-mode]').forEach((b) => {
    b.onclick = () => { draft.birthMode = b.dataset.editMode; syncBirth(false); };
  });
  $('editBirth').oninput = () => { draft.birth = $('editBirth').value; syncBirth(false); };
  $('profileEditForm').onsubmit = (e) => {
    e.preventDefault();
    draft.name = sanitizeBabyName($('editBabyName').value);
    draft.birth = $('editBirth').value;
    const check = syncBirth(true);
    if (!check.ok) { $('editBirth').focus(); return; }
    state = {
      ...state,
      birth: draft.birth,
      baby: { name: draft.name, photo: draft.photo || '' },
      cats: [...draft.cats]
    };
    if (draft.sido) state.night = { sido: draft.sido, gu: draft.gu || '' };
    else delete state.night;
    const res = saveState();
    vibrateConfirm();
    viewBand = null;
    closeSheet();
    rerender();
    toast(res.photoDropped ? '사진은 저장하지 못했어요. 나머지 프로필은 저장했어요.' : '아기 프로필을 저장했어요.');
  };
}

/* ---------- 공구 하나 보기 (공유 링크 #d=ID) ---------- */
function openSheet(id) {
  delete $('sheet').dataset.liveId;
  const d = dealById(id);
  if (!d) { toast('공구를 찾을 수 없어요. 끝났거나 내려간 공구예요.'); return; }
  openSheet.id = id;
  markDealSeen(id);
  state.recent = [String(id), ...(state.recent || []).filter((x) => x !== String(id))].slice(0, 10); save();
  $('sheetBody').innerHTML = `<div class="detail-photo photo-wrap">${photo(d)}<span class="photo-caption">연출 예시</span></div>` + detailCard(d, { noShare: false }) + `<button class="seller-link" data-seller="${esc(d.seller)}">${esc(d.seller)} 공구 소식 · 이 셀러 공구 모아 보기</button><p class="note">셀러 알림 받기는 앱에서 준비할 예정이에요.</p>`;
  const actions = $('sheetBody').querySelector('.deal > .actions');
  if (actions) {
    const content = document.createElement('div'); content.className = 'detail-scroll';
    while ($('sheetBody').firstChild) content.append($('sheetBody').firstChild);
    actions.classList.add('detail-dock'); $('sheetBody').append(content, actions);
  }
  $('sheet').hidden = false;
  updateCountdowns();
}
function closeSheet() {
  $('sheet').hidden = true; openSheet.id = null;
  if (location.hash.startsWith('#d=')) history.replaceState(null, '', location.pathname + location.search);
}

async function share(id) {
  const d = dealById(id); if (!d) return;
  const url = location.origin + location.pathname + '#d=' + encodeURIComponent(id);
  const s = JK.savings(d);
  shareText(`${d.product} 공구 ${won(d.price)}${s && s.strong ? ` (최저가보다 ${s.pct}% 저렴)` : ''} · ${JK.md(JK.parseDate(d.openDate))}~${JK.md(JK.parseDate(d.closeDate))}`, url);
}
const FAMILY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-3 2.2-5 5-5s5 2 5 5M13.5 19c0-2.4 1.3-4 3-4s3.5 1.6 3.5 4"/></svg>';
/* 가족에게 보내기: 찜·이번 달 챙길 것을 글로 묶어 카톡 등으로. 아기 이름·생일·사진은 절대 안 넣음(아기 정보는 이 폰에만) */
function familyText(kind) {
  const n = now();
  if (kind === 'likes') {
    const ds = (state.likes || []).map(dealById).filter((d) => d && JK.dealStatus(d, n));
    if (!ds.length) return '';
    return '[지금콕] 우리가 찜한 공구\n' + ds.map((d) => `· ${d.product} ${won(d.price)} (~${JK.md(JK.parseDate(d.closeDate))} 마감)`).join('\n');
  }
  const band = viewBand || myBand();
  const { rows, windows } = careDataFor(band);
  const done = state.done || {};
  const todo = rows.filter((i) => !done[i.kind + '|' + i.text]);
  if (!todo.length) return '';
  return `[지금콕] ${band.label} 챙길 것\n` + todo.map((i) => { const w = windows[rows.indexOf(i)]; return `· ${i.text}${w && w.phase !== 'after' ? ` (~${JK.md(w.end)})` : ''}`; }).join('\n');
}
function shareFamily(kind) {
  const text = familyText(kind);
  if (!text) { toast(kind === 'likes' ? '보낼 찜한 공구가 없어요.' : '남은 챙길 것이 없어요.'); return; }
  shareText(text, location.origin + location.pathname);
}
async function shareText(text, url) {
  try {
    if (navigator.share) { await navigator.share({ title: '지금콕', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    if (!navigator.clipboard) throw new Error('no clipboard');
    await Promise.race([navigator.clipboard.writeText(text + '\n' + url), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 1500))]);
    toast('링크를 복사했어요. 카톡에 붙여 넣어 보내세요.');
  } catch {
    openSheet.id = null;
    $('sheetBody').innerHTML = `<p><b>아래 글을 길게 눌러 복사하세요</b></p>
      <textarea class="copy-box" readonly rows="5" aria-label="보낼 글">${esc(text + '\n' + url)}</textarea>`;
    $('sheet').hidden = false;
    const box = $('sheetBody').querySelector('textarea'); box.focus(); box.select();
  }
}

/* ---------- 새 공구 (지난 방문 이후) ---------- */
function computeNew() {
  const n = now(), band = myBand();
  const known = new Set((state.known || []).map(String));
  const active = data.deals.filter((d) => JK.dealStatus(d, n) && JK.bandIds(d.bands).includes(band.id)).map((d) => String(d.id));
  newIds = state.known ? new Set(active.filter((id) => !known.has(id))) : new Set();
  state.known = [...new Set([...known, ...active])].slice(-500);
  save();
}

/* ---------- 이벤트 (한 곳에서) ---------- */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-like],[data-toggle],[data-share],[data-open],[data-tab],[data-home-view],[data-home-scope],[data-home-sort],[data-hero-seg],[data-hero-jump],[data-care]');
  if (!el) return;
  if (el.hasAttribute('data-care') || el.dataset.homeScope === 'care') {
    showTab('care'); window.scrollTo(0, 0); return;
  }
  if (el.dataset.homeScope === 'likes') { showTab('likes'); window.scrollTo(0, 0); return; }
  if (el.dataset.heroSeg) {
    heroSegment = el.dataset.heroSeg;
    heroSegmentPicked = true;
    renderHome();
    return;
  }
  if (el.dataset.heroJump) {
    heroSegment = el.dataset.heroJump;
    heroSegmentPicked = true;
    renderHome();
    $('homeHeroSection')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (el.dataset.homeSort) {
    sortOrder = el.dataset.homeSort;
    homeView = 'deals'; dealScope = 'all'; filterCat = null; sellerFilter = null;
    renderHome();
    react($('tab-home'), 'is-entering'); window.scrollTo(0, 0); return;
  }
  if (el.dataset.homeView || el.dataset.homeScope) {
    homeView = el.dataset.homeView || 'deals'; dealScope = el.dataset.homeScope || 'all';
    filterCat = null; renderHome();
    react($('tab-home'), 'is-entering'); window.scrollTo(0, 0); return;
  }
  if (el.dataset.like) {
    const id = el.dataset.like, likes = new Set(state.likes || []);
    const adding = !likes.has(id);
    adding ? likes.add(id) : likes.delete(id);
    state.likes = [...likes]; save();
    if (adding) vibrateConfirm();
    toast(adding ? '찜했어요 · 마감 전날 알려 드려요' : '찜을 풀었어요.');
    rerender();
    if (!$('storyViewer').hidden) renderStoryCard();
    document.querySelectorAll('[data-like]').forEach((b) => {
      const on = liked(b.dataset.like);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? '찜 취소' : '찜하기');
      if (adding && !reducedMotion() && b.dataset.like === id) {
        react(b, 'is-bursting');
        setTimeout(() => b.classList.remove('is-bursting'), 440);
      } else {
        b.classList.remove('is-bursting');
      }
    });
    if (adding && !reducedMotion()) react($('likeBadge'), 'is-popping');
  } else if (el.dataset.toggle) {
    const box = el.closest('.deal, .info, .sheet__box, .story-foot') || document;
    const m = box.querySelector(`[data-menu="${CSS.escape(el.dataset.toggle)}"]`);
    if (m) { m.hidden = !m.hidden; if (box.classList?.contains('story-foot')) stopStoryTimer(); } // box가 document일 땐 classList 없음
  } else if (el.dataset.share) {
    share(el.dataset.share);
  } else if (el.dataset.open) {
    openSheet(el.dataset.open);
  } else if (el.dataset.tab) {
    if (el.dataset.tab === 'home') { viewBand = null; homeView = 'dashboard'; dealScope = 'all'; }
    showTab(el.dataset.tab); window.scrollTo(0, 0);
  }
});
document.addEventListener('change', (ev) => {
  const k = ev.target.dataset && ev.target.dataset.k;
  if (k) { state.done = { ...(state.done || {}), [k]: ev.target.checked }; save(); updateHomeProgress(); }
  if (ev.target.id === 'bandSelect') { const b = BANDS.find((x) => x.id === ev.target.value); viewBand = b === myBand() ? null : b; heroSegmentPicked = false; renderHome(); }
});
document.querySelectorAll('.seg__btn').forEach((b) => { b.onclick = () => { agendaScope = b.dataset.scope; renderAgenda(); }; });
$('sheetClose').onclick = closeSheet;
$('sheet').onclick = (ev) => { if (ev.target === $('sheet')) closeSheet(); };
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (!$('storyViewer').hidden) closeStory();
    else if (!$('sheet').hidden) closeSheet();
  }
});
document.addEventListener('click', (ev) => {
  if (ev.target.closest('#storyCloseBtn') || ev.target === $('storyViewer')) { closeStory(); return; }
  const nav = ev.target.closest('[data-story-nav]');
  if (nav) { stepStory(nav.dataset.storyNav === 'next' ? 1 : -1); return; }
  const detail = ev.target.closest('[data-story-detail]');
  if (detail) { const id = detail.dataset.storyDetail; closeStory(); openSheet(id); return; }
  const sellerBtn = ev.target.closest('[data-story-seller]');
  if (sellerBtn) { openStory(sellerBtn.dataset.storySeller); return; }
  const dailyBtn = ev.target.closest('[data-daily-check]');
  if (dailyBtn) { toggleDailyCheck(dailyBtn.dataset.dailyCheck); return; }
});
$('editBtn').onclick = openProfileSheet;
$('homeProfileBtn').onclick = openProfileSheet;
$('bandResetBtn').onclick = () => { viewBand = null; heroSegmentPicked = false; renderHome(); };
$('resetBtn').onclick = () => {
  if (!confirm('아기 프로필(사진·이름·생일), 동네, 찜, 체크 기록을 이 폰에서 모두 지울까요?')) return;
  state = {}; try { localStorage.removeItem(LS_KEY); } catch { /* 무시 */ }
  newIds = new Set(); showStart(0);
};
$('homeLink').onclick = (ev) => { ev.preventDefault(); if (state.birth) { viewBand = null; homeView = 'dashboard'; dealScope = 'all'; showTab('home'); } else showStart(0); };
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#d=(.+)$/); if (m) openSheet(decodeURIComponent(m[1])); });

/* ---------- 시작 ---------- */
async function init() {
  if (DEMO) {
    data = window.SAMPLE_DATA; $('demoBar').hidden = false;
    if (CONFIG.LIVE_URL) fetch(CONFIG.LIVE_URL).then((r) => r.json()).then((j) => { // 실패하면 예시 라방 그대로
      if (Array.isArray(j.lives) && j.lives.length) { data.lives = j.lives; if (typeof renderLive15 === 'function') { renderLive15(); renderMy15(); } }
    }).catch(() => {});
  }
  else {
    try { const r = await fetch(CONFIG.DATA_URL); if (!r.ok) throw new Error(r.status); data = await r.json(); }
    catch { data = { deals: [], info: [] }; toast('공구 정보를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'); }
  }
  if (CONFIG.KAKAO_CHANNEL_URL) { $('kakaoMenu').href = CONFIG.KAKAO_CHANNEL_URL; $('kakaoMenu').hidden = false; }

  if (state.birth && JK.parseDate(state.birth)) { computeNew(); showTab('home'); } else showStart(0);
  const m = location.hash.match(/^#d=(.+)$/);
  if (m) openSheet(decodeURIComponent(m[1]));
  ensureCountdownTimer();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* 없어도 동작 */ });
  }
}

/* ---------- 5차 + 7차: 사진 탐색·추천 검색어 칩·편의 기능 ---------- */
function rememberQuery(q) { q = q.trim().slice(0, 60); if (!q) return; state.queries = [q, ...(state.queries || []).filter((x) => x !== q)].slice(0, 5); save(); }
function bandKeywords(bandId) {
  const map = {
    'pre': ['출산준비', '수유', '기저귀', '카시트'],
    '0-3': ['수유', '수면', '목욕', '기저귀'],
    '4-6': ['이유식', '수면', '목욕', '치발기'],
    '7-12': ['이유식', '장난감', '외출', '기저귀'],
    '13-24': ['장난감', '외출', '유아식', '목욕'],
    '25-36': ['장난감', '외출', '목욕', '엄마템']
  };
  return map[bandId] || ['수유', '수면', '목욕'];
}
function suggestions(bandObj) {
  const b = bandObj || myBand();
  const list = [...new Set([...(state.queries || []), ...bandKeywords(b.id)])].slice(0, 6);
  return list.map((q) => `<button type="button" class="suggest-chip" data-query="${esc(q)}"><svg class="suggest-chip__ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15.5 15.5 4.5 4.5"/></svg><span>${esc(q)}</span></button>`).join('');
}
function agendaDeals() { return data.deals.filter((d) => (agendaScope === 'all' || JK.bandIds(d.bands).includes(myBand().id)) && (!onlyLiked || liked(d.id))); }
function dayItems(deals, date) { return JK.agenda(deals, date, 1).filter((x) => JK.iso(x.date) === JK.iso(date)); }

function renderHomeExtras(deals, months, rows, windows, band) {
  $('homeCategories').innerHTML = categoryButtons(null);
  $('homeSuggestions').innerHTML = suggestions(band);
  $('swipeHint').hidden = !showSwipeHint;
  if (showSwipeHint && !state.swipeSeen) { state.swipeSeen = true; save(); }
  const care = rows.findIndex((i, idx) => windows[idx]?.phase === 'now');
  const monday = JK.addDays(now(), -((now().getDay() + 6) % 7));
  const chosen = weekDay ? JK.parseDate(weekDay) : now();
  $('weekStrip').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const date = JK.addDays(monday, i), iso = JK.iso(date), items = dayItems(deals, date);
    return `<button type="button" data-week="${iso}" aria-pressed="${iso === JK.iso(chosen)}" class="${iso === JK.iso(now()) ? 'is-today' : ''}" aria-label="${JK.md(date)} 공구 ${items.length}개"><span>${'월화수목금토일'[i]}</span><b>${date.getDate()}</b><i>${items.length ? '●' : ''}</i></button>`;
  }).join('');
  $('weekDeals').innerHTML = dayItems(deals, chosen).map(({ d }) => dealCard(d, { row: true })).join('') || '<p class="note">이날 오픈·마감하는 공구가 없어요.</p>';
  const upcoming = deals.filter((d) => JK.parseDate(d.openDate) > now()).sort((a, b) => JK.parseDate(a.openDate) - JK.parseDate(b.openDate));
  if ($('soonCountBadge')) $('soonCountBadge').textContent = upcoming.length;
  if ($('homeSoonSection')) $('homeSoonSection').hidden = !upcoming.length;
  $('upcomingDeals').innerHTML = upcoming.map((d) => dealCard(d, { row: true })).join('');
  $('allAges').setAttribute('aria-pressed', String(allAges));
  $('dealSort').textContent = '정렬 · ' + SORT_LABELS[sortOrder];
  $('sellerFilterNote').innerHTML = sellerFilter ? `${esc(sellerFilter)} <button type="button" data-clear-seller>셀러 필터 지우기</button>` : '';
  const alertDeals = (state.likes || []).map(dealById).filter((d) => d && (JK.daysBetween(JK.parseDate(d.openDate), now()) === 1 || JK.iso(JK.parseDate(d.closeDate)) === JK.iso(now())));
  $('alertsBtn').classList.toggle('has-alert', !!(alertDeals.length || care >= 0 || newIds.size || keywordHits().some((h) => h.fresh)));
  renderR6Home();
}

function renderAgenda() {
  $('onlyLiked').setAttribute('aria-pressed', String(onlyLiked));
  document.querySelectorAll('.seg__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scope === agendaScope)));
  $('agendaMode').textContent = agendaMode === 'month' ? '목록으로 보기' : '월간으로 보기';
  $('monthly').hidden = agendaMode !== 'month';
  if (agendaMode === 'list') { renderAgendaList(); return; }
  const n = now(), first = new Date(n.getFullYear(), n.getMonth() + monthOffset, 1), next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
  const count = JK.daysBetween(next, first), pad = (first.getDay() + 6) % 7, deals = agendaDeals();
  if (!selectedDay || JK.parseDate(selectedDay).getMonth() !== first.getMonth() || JK.parseDate(selectedDay).getFullYear() !== first.getFullYear()) selectedDay = JK.iso(monthOffset === 0 ? n : first);
  $('monthTitle').textContent = `${first.getFullYear()}년 ${first.getMonth() + 1}월`;
  $('monthGrid').innerHTML = Array.from({ length: pad }, () => '<span></span>').join('') + Array.from({ length: count }, (_, i) => {
    const date = JK.addDays(first, i), iso = JK.iso(date), items = dayItems(deals, date);
    return `<button type="button" class="month-day ${iso === JK.iso(n) ? 'is-today' : ''}" data-date="${iso}" aria-pressed="${iso === selectedDay}" aria-label="${JK.md(date)} 공구 ${items.length}개"><b>${i + 1}</b>${items.slice(0, 2).map(({ d }) => `<span class="cal-bar cat-${CAT_KEYS[CATS.indexOf(d.category)]}" title="${esc(d.product)}">${esc(d.category.split('·')[0])}</span>`).join('')}${items.length > 2 ? '<i aria-hidden="true">●</i>' : ''}</button>`;
  }).join('');
  const items = dayItems(deals, JK.parseDate(selectedDay));
  $('agendaList').innerHTML = `<h2 class="day-heading">${JK.md(JK.parseDate(selectedDay))} 오픈·마감 ${items.length}개</h2>` + (items.map(({ d }) => dealCard(d, { row: true })).join('') || '<p class="note">이날 일정은 없어요. 다른 날짜를 눌러 보세요.</p>');
}

function openUtility(title, html) { openSheet.id = null; delete $('sheet').dataset.liveId; $('sheetBody').innerHTML = `<h2 class="utility-title">${title}</h2>${html}`; $('sheet').hidden = false; }
const SORT_LABELS = { closing: '마감 임박순', saving: '최저가보다 많이 싼 순', new: '새로 올라온 순' };

function alertRow(d) {
  const st = JK.dealStatus(d, now()), key = 'alert-' + d.id;
  if (!st) return '';
  return `<article class="deal alert-row"><button type="button" class="alert-thumb" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세">${photo(d)}<span class="photo-caption">연출 예시</span></button><div class="alert-copy">${ageBadge(d)}<span class="tag">${JK.daysBetween(JK.parseDate(d.openDate), now()) === 1 ? '내일 오픈' : '오늘 마감'}</span>${d.ad && d.ad !== '없음' ? '<span class="tag tag--ad">[광고]</span>' : ''}<h3>${esc(d.product)}</h3><div class="actions"><button type="button" class="link-btn" data-open="${esc(d.id)}">상세 보기</button><button type="button" class="act-cal" data-toggle="${esc(key)}" aria-label="${st.calWord}일 캘린더에"><span class="cal-label">캘린더</span></button></div></div>${calMenu(JK.dealEvent(d, st), key, d.id)}</article>`;
}
function showAlerts() {
  const deals = (state.likes || []).map(dealById).filter((d) => d && (JK.daysBetween(JK.parseDate(d.openDate), now()) === 1 || JK.iso(JK.parseDate(d.closeDate)) === JK.iso(now())));
  const health = data.info.filter((i) => JK.windowOf(i, birthDate(), now())?.phase === 'now');
  openUtility('알림함', `<div class="alerts-view"><p class="note">앱 푸시가 아닌, 방문할 때 모아 보는 소식이에요.</p><section><h3>오늘·내일</h3>${deals.map(alertRow).join('') || '<p class="note">내일 오픈·오늘 마감인 찜이 없어요.</p>'}</section><section class="alerts-health"><h3>챙길 것</h3>${health.map((i) => `<p>${esc(i.text)}<span class="alert-window">${esc(JK.windowOf(i, birthDate(), now()).label)}</span><small class="care-source">출처: ${esc(i.sourceName)}</small></p>`).join('') || '<p class="note">현재 시기에 해당하는 챙길 것이 없어요.</p>'}<p class="disclaimer">아이 상태는 소아청소년과 전문의와 상담하세요.</p></section><section><h3>새 공구</h3><p class="note">지난번 이후 새 공구 ${newIds.size}개</p></section></div>`);
  document.querySelector('.alerts-view').insertAdjacentHTML('afterbegin', `<section><h3>곧 떨어져요</h3>${urgentSupplies().map(({ id, result }) => `<button type="button" class="utility-link" data-supply-view>${esc(SUPPLIES[id].name)} · ${supplyDayLabel(result.days)}</button>${supplyDealHtml(id, 1)}`).join('') || '<p class="note">일주일 안에 떨어질 소모품이 없어요.</p>'}</section>`);
  const view = document.querySelector('.alerts-view'), intro = view.querySelector(':scope > .note');
  view.prepend(intro); intro.insertAdjacentHTML('afterend', keywordSectionHtml());
}
function batchCalendar() {
  const deals = (state.likes || []).map(dealById).filter((d) => d && JK.dealStatus(d, now()));
  if (!deals.length) { toast('진행 중인 찜한 공구가 없어요.'); return; }
  const events = deals.map((d) => JK.dealEvent(d, JK.dealStatus(d, now())));
  const body = events.map((ev) => JK.icsText(ev).match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/)[0]).join('\r\n');
  const href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Jigeumkok//KO\r\n' + body + '\r\nEND:VCALENDAR');
  openUtility('찜한 공구 캘린더', `<p class="note">${deals.length}개 일정을 한 파일로 내려받아요. 구글 캘린더는 개별로 추가할 수 있어요.</p><a class="btn" download="jigeumkok-likes.ics" href="${href}">한 번에 캘린더 파일 받기</a>${events.map((ev, i) => `<a class="utility-link" target="_blank" rel="noopener" href="${JK.gcalUrl(ev)}">${esc(deals[i].product)} · 구글 캘린더</a>`).join('')}`);
}
function showRequest() {
  openUtility('이런 공구 찾아요', `<p class="note">원하는 상품과 개월만 적어 주세요. 샘플 화면이라 실제 요청은 보내지 않아요.</p><form id="requestForm"><label class="field"><span>찾는 상품</span><input name="product" required maxlength="80"></label><label class="field"><span>개월</span><select name="band">${BANDS.map((b) => `<option>${esc(b.label)}</option>`).join('')}</select></label><button class="btn">요청 미리보기</button></form>`);
  $('requestForm').onsubmit = (e) => { e.preventDefault(); if (!$('requestForm').reportValidity()) return; openUtility('요청 내용을 확인했어요', '<p>샘플 화면이에요. 실제 저장·전송은 아직 연결하지 않았어요.</p>'); };
}

function setupR5() {
  $('searchBtn').setAttribute('aria-label', '공구 검색');
  $('searchBtn').insertAdjacentHTML('beforebegin', '<button type="button" class="icon-btn" id="recentBtn" aria-label="최근 본 공구"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg></button><button type="button" class="icon-btn" id="alertsBtn" aria-label="알림함"><svg class="icon" viewBox="0 0 24 24"><path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 21h4"/></svg></button>');
  if (!document.querySelector('.persistent-search')) {
    $('homeDashboard').before(Object.assign(document.createElement('div'), {
      className: 'persistent-search',
      innerHTML: '<button type="button" class="search-bar-btn" data-tab="search"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><span>어떤 공구를 찾으세요?</span></button><div id="homeSuggestions" class="suggestion-row" aria-label="추천 검색어"></div>'
    }));
  }
  if (!$('homeCategories')) {
    const upcoming = document.querySelector('.dashboard-upcoming');
    upcoming.querySelector('h2').id = 'pickTitle';
    upcoming.insertAdjacentHTML('afterend', '<p id="swipeHint" class="swipe-hint">사진·카테고리를 옆으로 밀어보세요 <button type="button" data-dismiss-swipe aria-label="스와이프 안내 닫기">×</button></p><div class="home-cat-section"><div class="dashboard-heading"><h2 data-ico="🗂️" data-tone="lav">카테고리별 공구</h2></div><div id="homeCategories" class="category-rail"></div></div><section class="week-section"><div class="dashboard-heading"><h2 data-ico="📅" data-tone="blue">이번 주 공구</h2><button type="button" class="link-btn" data-tab="agenda">이번 달 전체 보기</button></div><div id="weekStrip" class="week-strip"></div><div id="weekDeals"></div></section><section><h2 class="sec" data-ico="⏰" data-tone="pink">곧 열려요</h2><div id="upcomingDeals" class="upcoming-rail"></div></section>');
    $('homeCategories').parentElement.after($('allDealsButton'), $('swipeHint'));
  }
  $('homeDeals').querySelector('.sec').insertAdjacentHTML('afterend', '<div class="list-tools"><button type="button" class="text-toggle" id="allAges" aria-pressed="false">전체 개월 보기</button><button type="button" class="text-toggle" id="dealSort" aria-haspopup="dialog">정렬 · 마감 임박순</button></div><div id="sellerFilterNote"></div>');
  $('filterChips').insertAdjacentHTML('afterend', '<div class="view-toggle" role="group" aria-label="보기 방식"><button type="button" data-deal-view="list" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>목록</button><button type="button" data-deal-view="grid" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg>사진</button></div><p class="note ig-note" id="igNote" hidden>%는 인터넷 최저가보다 싼 정도예요. 사진을 누르면 자세히 봐요.</p>');
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-deal-view]'); if (!b) return; state.dealView = b.dataset.dealView; save(); renderHome(); });
  $('tab-agenda').querySelector('.seg').insertAdjacentHTML('afterend', '<div class="agenda-tools"><button type="button" class="text-toggle" id="onlyLiked" aria-pressed="false">찜만 보기</button><button type="button" id="agendaToday">오늘</button><button type="button" id="agendaMode">목록으로 보기</button></div><div id="monthly"><div class="month-heading"><button type="button" id="prevMonth" aria-label="이전 달">‹</button><h2 id="monthTitle"></h2><button type="button" id="nextMonth" aria-label="다음 달">›</button></div><div class="week-labels">' + [...'월화수목금토일'].map((x) => '<span>' + x + '</span>').join('') + '</div><div id="monthGrid" class="month-grid"></div></div>');
  $('likeList').insertAdjacentHTML('beforebegin', '<p id="likeSummary" class="like-summary"></p><div class="family-row"><button type="button" class="utility-link" id="batchCalendar">찜한 공구 한 번에 캘린더에</button><button type="button" class="family-send" data-family="likes">' + FAMILY_ICON + '가족에게 보내기</button></div>');
  $('tab-more').querySelector('.menu').insertAdjacentHTML('afterbegin', '<div class="app-interest-card"><span class="menu__badge menu__badge--point" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 21h4"/></svg></span><div><strong>앱이 나오면 알려드릴까요?</strong><small>알림 신청은 준비 중이에요.</small></div></div>');
  $('editBtn').insertAdjacentHTML('afterend', '<button type="button" class="menu__item menu__item--icon" data-request><span class="menu__badge" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="m15.5 15.5 4.5 4.5"/></svg></span><span class="menu__body"><b>이런 공구 찾아요</b><span>원하는 상품·개월 알려 주기</span></span></button>');
  $('searchMine').checked = true;
  $('allAges').onclick = () => { allAges = !allAges; renderHome(); };
  $('dealSort').onclick = () => openUtility('공구 정렬', `<div class="sort-options" role="group" aria-label="공구 정렬">${Object.entries(SORT_LABELS).map(([value, label]) => `<button type="button" aria-pressed="${sortOrder === value}" data-sort="${value}">${label}</button>`).join('')}</div>`);
  $('onlyLiked').onclick = () => { onlyLiked = !onlyLiked; renderAgenda(); };
  $('agendaToday').onclick = () => { monthOffset = 0; selectedDay = JK.iso(now()); renderAgenda(); };
  $('prevMonth').onclick = () => { monthOffset--; selectedDay = null; renderAgenda(); };
  $('nextMonth').onclick = () => { monthOffset++; selectedDay = null; renderAgenda(); };
  $('agendaMode').onclick = () => { agendaMode = agendaMode === 'month' ? 'list' : 'month'; renderAgenda(); };
  $('batchCalendar').onclick = batchCalendar;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-family]'); if (b) shareFamily(b.dataset.family); });
  $('recentBtn').onclick = () => openUtility('최근 본 공구', (state.recent || []).map(dealById).filter(Boolean).map((d) => dealCard(d, { row: true })).join('') || '<p>아직 본 공구가 없어요.</p>');
  $('alertsBtn').onclick = showAlerts;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-sort]'); if (b) { sortOrder = b.dataset.sort; closeSheet(); renderHome(); $('dealSort').focus(); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-category],[data-week],[data-date],[data-query],[data-seller],[data-clear-seller],[data-request],[data-dismiss-swipe]'); if (!b) return;
    if (b.hasAttribute('data-category')) { filterCat = b.dataset.category === '전체' ? null : b.dataset.category; sellerFilter = null; homeView = 'deals'; dealScope = 'all'; renderHome(); window.scrollTo(0, 0); }
    else if (b.dataset.week) { weekDay = b.dataset.week; dealDay15 = b.dataset.week; showTab('deals'); window.scrollTo(0, 0); }
    else if (b.dataset.date) { selectedDay = b.dataset.date; renderAgenda(); }
    else if (b.dataset.query) { showTab('search'); $('searchInput').value = b.dataset.query; rememberQuery(b.dataset.query); renderSearch(); }
    else if (b.dataset.seller) { sellerFilter = b.dataset.seller; allAges = true; homeView = 'deals'; closeSheet(); showTab('home'); homeView = 'deals'; renderHome(); window.scrollTo(0, 0); }
    else if (b.hasAttribute('data-clear-seller')) { sellerFilter = null; renderHome(); }
    else if (b.hasAttribute('data-request')) showRequest();
    else { showSwipeHint = false; state.swipeSeen = true; save(); $('swipeHint').hidden = true; }
  });
}

/* ---------- 소모품·이유식·도우미·응급처치 (6차 계산 + 7차 시각 개편) ---------- */
const { inputNumber, supplyDaysLeft, porridgeCalc } = JK;
const SUPPLIES = { diaper: { name: '기저귀', unit: '매' }, formula: { name: '분유', unit: 'g' }, wipes: { name: '물티슈', unit: '매' }, babyfood: { name: '이유식(큐브·시판)', unit: '개' } };
const LOCAL_NOTE = '이 폰 브라우저에만 저장돼요. 저장소를 지우면 기록도 사라져요.';
const FEEDING_NOTE = '일반 정보예요. 아이 상태는 소아청소년과 전문의와 상담하세요.';
let porridgeMode = 'total';

function urgentSupplies() {
  return Object.entries(state.supplies || {}).filter(([id]) => SUPPLIES[id]).map(([id, record]) => ({ id, result: supplyDaysLeft(record, now()) })).filter((x) => x.result && x.result.days <= 7).sort((a, b) => a.result.days - b.result.days);
}
function supplyDeals(id) { return data.deals.filter((d) => d.supply === id && JK.bandIds(d.bands).includes(myBand().id) && JK.dealStatus(d, now())).slice(0, 2); }
function supplyDayLabel(days) { return days === 0 ? '오늘 떨어져요' : days === 1 ? '내일 떨어져요' : `약 ${days}일 뒤 떨어져요`; }
function supplyDealRow(d) {
  const st = JK.dealStatus(d, now()), future = JK.parseDate(d.openDate) > now();
  const ad = d.ad && d.ad !== '없음';
  return `<article class="supply-deal-row"><button type="button" class="supply-deal-open" data-open="${esc(d.id)}" aria-label="${esc(d.product)} 상세"><span class="photo-wrap">${photo(d)}<span class="photo-status">${esc(st.tags[0].label)}</span><span class="photo-caption">연출 예시</span></span><span class="supply-deal-copy">${ageBadge(d)}${ad ? '<span class="tag tag--ad">[광고]</span>' : ''}<strong>${esc(d.product)}</strong>${future ? '<span>오픈 알림 받기(캘린더)</span>' : `<span class="supply-price">${won(d.price)}</span>${priceCompareHtml(d, 'compact')}`}</span></button></article>`;
}
function supplyDealHtml(id, limit = 2) {
  const list = supplyDeals(id).slice(0, limit);
  return list.length ? list.map(supplyDealRow).join('') : `<p class="note">지금 열린 ${esc(SUPPLIES[id].name)} 공구는 없어요. 열리면 알림함에 보여 드릴게요.</p>`;
}
function feedingMeta() { return data.feeding || window.FEEDING_DATA; }
function ingredientItems() { return feedingMeta().ingredientGroups.flatMap((g) => g.items); }
function feedingStageFor(months) { const s = feedingMeta().stages; return s.find((x) => months >= x.from && months <= x.to) || (months > s[s.length - 1].to ? s[s.length - 1] : s[0]); }
function sourceLine(keys) { const m = feedingMeta(); return `<p class="sample-source">출처: ${keys.map((k) => m.sources[k]).filter(Boolean).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')} · ${esc(m.checkedAt.replace(/-/g, '.'))} 확인</p>`; }
function healthNote(keys) { return `${sourceLine(keys)}<p class="disclaimer">${FEEDING_NOTE}</p>`; }
function allergenOf(name) { return feedingMeta().allergens?.ingredientMap?.[name] || ''; }

function renderR6Home() {
  const urgent = urgentSupplies(), first = urgent[0];
  $('homeSupplyUrgent').hidden = !first;
  $('homeSupplyUrgent').innerHTML = first ? `<button type="button" data-supply-view>${esc(SUPPLIES[first.id].name)} · ${supplyDayLabel(first.result.days)}</button><button type="button" data-supply-buy="${first.id}">새로 샀어요</button>` : '';
  $('homeSupplyDeals').hidden = !first;
  $('homeSupplyDeals').innerHTML = first ? supplyDealHtml(first.id) : '';
  if (first) $('alertsBtn').classList.add('has-alert');
}

/* ---------- 7차 B: 도우미 2열 아이콘 타일 · 응급처치 상황 아이콘 · 이유식 타임라인/재료 그림 ---------- */
const TOOL_ICONS = {
  money: MONEY_ICONS.parent,
  firstaid: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="10" width="34" height="28" rx="8" fill="#FFE1D6" stroke="#2F2A26" stroke-width="2.2"/><path d="M18 10V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3" fill="none" stroke="#2F2A26" stroke-width="2.2"/><path d="M24 17v14M17 24h14" stroke="#AB3925" stroke-width="3.6" stroke-linecap="round"/></svg>`,
  night: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#E4DFEE"/><path d="M31 28a11 11 0 0 1-14-14 11 11 0 1 0 14 14Z" fill="#FFE27A" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M31 13v6M28 16h6" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  care: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="9" width="28" height="31" rx="6" fill="#FFFDFA" stroke="#2F2A26" stroke-width="2.2"/><path d="M10 17h28" stroke="#2F2A26" stroke-width="2.2"/><rect x="10" y="9" width="28" height="8" rx="4" fill="#D7E8E3" stroke="#2F2A26" stroke-width="2.2"/><path d="M17 6v6M31 6v6" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/><path d="m18 28 4 4 9-9" fill="none" stroke="#AB3925" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  feeding: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 24h30a15 15 0 0 1-30 0Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 24c0-5 4-8 10-8s10 3 10 8" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2.2"/><path d="M30 16l7-7" stroke="#2F2A26" stroke-width="2.4" stroke-linecap="round"/><circle cx="38" cy="8" r="2.5" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  supplies: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 17h28v19a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V17Z" fill="#F3E5B5" stroke="#2F2A26" stroke-width="2.2"/><path d="M8 17l4-7h24l4 7H8Z" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 10v7" stroke="#2F2A26" stroke-width="2"/><rect x="19" y="24" width="10" height="5" rx="2.5" fill="#FF7A59" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  weekend: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#DCE6EF"/><path d="M24 10c-6 0-11 4.6-11 10.6 0 7.4 11 17.4 11 17.4s11-10 11-17.4C35 14.6 30 10 24 10Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="20.5" r="4.2" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/></svg>`
};

// 응급처치: 자세·손 위치 그림 금지 → 오직 상황 구분용 추상/사물 아이콘만 사용
const AID_ICONS = {
  'choke-infant': { short: '목에 걸림 (돌 전)', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#FFE1D6"/><circle cx="20" cy="20" r="10" fill="none" stroke="#2F2A26" stroke-width="2.2" stroke-dasharray="5 3"/><circle cx="20" cy="20" r="4.5" fill="#AB3925"/></svg>` },
  'choke-child': { short: '목에 걸림 (돌 후)', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#F4DBCA"/><path d="M20 9l10 18H10Z" fill="#FFE27A" stroke="#2F2A26" stroke-width="2.1" stroke-linejoin="round"/><path d="M20 16v5m0 3.2v.6" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/></svg>` },
  'cpr': { short: '숨 안 쉼 · CPR', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#FFE1D6"/><path d="M20 29s-10-6.2-10-12.6a5.6 5.6 0 0 1 10-3.4 5.6 5.6 0 0 1 10 3.4C30 22.8 20 29 20 29Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/><path d="M13 20h4l2-4 3 7 2-3h3" fill="none" stroke="#FFFDFB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  'fever': { short: '열이 날 때', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#F3E5B5"/><path d="M17 11a3 3 0 0 1 6 0v11.5a5.5 5.5 0 1 1-6 0Z" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2.1"/><circle cx="20" cy="27" r="3" fill="#AB3925"/><path d="M20 17v8" stroke="#AB3925" stroke-width="2.4" stroke-linecap="round"/></svg>` },
  'burn': { short: '가벼운 화상', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#DCE6EF"/><path d="M20 9c-4.5 6.5-8 10.5-8 14.8a8 8 0 0 0 16 0C28 19.5 24.5 15.5 20 9Z" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2.1"/><path d="M16.5 24.5a3.5 3.5 0 0 0 7 0" fill="none" stroke="#AB3925" stroke-width="2" stroke-linecap="round"/></svg>` },
  'swallow': { short: '뭔가 삼킴', icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#E4DFEE"/><circle cx="20" cy="20" r="9" fill="#FFE27A" stroke="#2F2A26" stroke-width="2.1"/><path d="M16 17h8M16 23h8" stroke="#2F2A26" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="20" r="2" fill="#AB3925"/></svg>` }
};

// 이유식 단계별 작은 그릇 그림 (4~5 / 6~7 / 8~9 / 10~12개월)
const STAGE_ICONS = [
  `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M8 21h20a10 10 0 0 1-20 0Z" fill="#F4DBCA" stroke="#2F2A26" stroke-width="1.9"/><path d="M18 11c-2 2.8-3.5 4.4-3.5 6.2a3.5 3.5 0 0 0 7 0C21.5 15.4 20 13.8 18 11Z" fill="#FFFDFB" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M7 20h22a11 11 0 0 1-22 0Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="1.9"/><path d="M11 20c0-3.2 3.1-5.5 7-5.5s7 2.3 7 5.5" fill="#FFFDFB" stroke="#2F2A26" stroke-width="1.8"/><path d="M23 14l6-6" stroke="#2F2A26" stroke-width="2" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M7 20h22a11 11 0 0 1-22 0Z" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.9"/><circle cx="14" cy="17.5" r="2.2" fill="#FFFDFB" stroke="#2F2A26" stroke-width="1.6"/><circle cx="19" cy="15.5" r="2.2" fill="#FF7A59" stroke="#2F2A26" stroke-width="1.6"/><circle cx="23" cy="18" r="2" fill="#D7E8E3" stroke="#2F2A26" stroke-width="1.6"/></svg>`,
  `<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="5" y="9" width="26" height="19" rx="5" fill="#FFFDFB" stroke="#2F2A26" stroke-width="1.9"/><path d="M18 9v19M18 18h13" stroke="#2F2A26" stroke-width="1.7"/><circle cx="11.5" cy="18.5" r="3" fill="#FFE27A"/><circle cx="24.5" cy="13.5" r="2" fill="#FF7A59"/><circle cx="24.5" cy="23" r="2" fill="#D7E8E3"/></svg>`
];

// 이유식 재료 18종 따뜻한 스팟 SVG 아이콘 (hero-start.webp 진갈색 둥근 선 + 브랜드/파스텔 채움)
const INGREDIENT_ICONS = {
  '쌀': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 22h24a12 12 0 0 1-24 0Z" fill="#F4DBCA" stroke="#2F2A26" stroke-width="2"/><path d="M11 22c1-5 4.5-8 9-8s8 3 9 8" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2"/><circle cx="17" cy="18" r="1" fill="#2F2A26"/><circle cx="22" cy="17" r="1" fill="#2F2A26"/><circle cx="20" cy="20" r="1" fill="#2F2A26"/></svg>`,
  '밀': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 33V11" stroke="#2F2A26" stroke-width="2" stroke-linecap="round"/><ellipse cx="16" cy="14" rx="3" ry="4.5" transform="rotate(-25 16 14)" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/><ellipse cx="24" cy="14" rx="3" ry="4.5" transform="rotate(25 24 14)" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/><ellipse cx="16" cy="22" rx="3" ry="4.5" transform="rotate(-25 16 22)" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/><ellipse cx="24" cy="22" rx="3" ry="4.5" transform="rotate(25 24 22)" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  '소고기': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 22c0-7 5-11 12-11 6 0 10 3.5 10 8.5 0 6-4.5 10.5-11.5 10.5C13 30 9 27 9 22Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2"/><path d="M15 19c2-2 5-2 7 0s3 4 1 6-5 1-7-1" fill="none" stroke="#FFFDFB" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  '닭고기': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 24c-2-5 1-11 7-13 5-1.5 10 1.5 10 7 0 5-4 9-10 9Z" fill="#F4DBCA" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/><path d="M24 24l5 5" stroke="#2F2A26" stroke-width="2.6" stroke-linecap="round"/><circle cx="30" cy="30" r="2.2" fill="#FFFDFB" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  '달걀': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 8c-5.5 0-9.5 7-9.5 14a9.5 9.5 0 0 0 19 0c0-7-4-14-9.5-14Z" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2"/><circle cx="20" cy="23" r="4.5" fill="#FFE27A" stroke="#2F2A26" stroke-width="1.8"/></svg>`,
  '생선': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 20c4-6 11-8 18-5l7-4v18l-7-4c-7 3-14 1-18-5Z" fill="#DCE6EF" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="19" r="1.6" fill="#2F2A26"/><path d="M19 16.5c1.5 2 1.5 5 0 7" fill="none" stroke="#2F2A26" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  '두부': `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="13" width="22" height="16" rx="3" fill="#FFFDFB" stroke="#2F2A26" stroke-width="2"/><path d="M9 19h22M16 13v16M24 13v16" stroke="#DFD5C8" stroke-width="1.6"/><rect x="9" y="13" width="22" height="16" rx="3" fill="none" stroke="#2F2A26" stroke-width="2"/></svg>`,
  '감자': `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="21" rx="12" ry="9" transform="rotate(-12 20 21)" fill="#F3E5B5" stroke="#2F2A26" stroke-width="2"/><circle cx="15" cy="19" r="1.2" fill="#2F2A26"/><circle cx="23" cy="23" r="1.2" fill="#2F2A26"/><circle cx="24" cy="18" r="1" fill="#2F2A26"/></svg>`,
  '고구마': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 27c2-9 11-16 22-14-2 10-10 17-22 14Z" fill="#C96A55" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/><path d="M16 21l4-3" stroke="#FFE27A" stroke-width="2" stroke-linecap="round"/></svg>`,
  '애호박': `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="14" y="10" width="12" height="22" rx="6" transform="rotate(20 20 21)" fill="#B5D8A8" stroke="#2F2A26" stroke-width="2"/><path d="M23 9l2-2" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  '단호박': `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="23" rx="12" ry="9" fill="#FFE27A" stroke="#2F2A26" stroke-width="2"/><ellipse cx="20" cy="23" rx="5.5" ry="9" fill="#FFD15C" stroke="#2F2A26" stroke-width="1.8"/><path d="M20 14v-4" stroke="#2F2A26" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  '당근': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 14l-13 17 17-13Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/><path d="M25 14l4-5M25 14l1-6M25 14l6-1" stroke="#5A8F69" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  '브로콜리': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M17 22h6v10h-6Z" fill="#D7E8E3" stroke="#2F2A26" stroke-width="2"/><circle cx="14" cy="18" r="5.5" fill="#8CC099" stroke="#2F2A26" stroke-width="2"/><circle cx="26" cy="18" r="5.5" fill="#8CC099" stroke="#2F2A26" stroke-width="2"/><circle cx="20" cy="14" r="6" fill="#8CC099" stroke="#2F2A26" stroke-width="2"/></svg>`,
  '양배추': `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="11" fill="#D7E8E3" stroke="#2F2A26" stroke-width="2"/><path d="M14 27c2-6 6-10 12-12M12 20c5 0 9 3 12 8" fill="none" stroke="#2F2A26" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  '오이': `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="15" y="8" width="10" height="24" rx="5" transform="rotate(-25 20 20)" fill="#9FD1A8" stroke="#2F2A26" stroke-width="2"/><circle cx="17" cy="16" r="1" fill="#2F2A26"/><circle cx="22" cy="22" r="1" fill="#2F2A26"/></svg>`,
  '사과': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 14c-4-2-10 0-10 7.5S15 32 20 30c5 2 10-1 10-8.5S24 12 20 14Z" fill="#FF7A59" stroke="#2F2A26" stroke-width="2"/><path d="M20 13V9" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/><path d="M20 11c3-3 6-2 6-2s-1 3-6 2Z" fill="#8CC099" stroke="#2F2A26" stroke-width="1.6"/></svg>`,
  '배': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 11c-3 0-4.5 3.5-5.5 7-2 2.5-3.5 5-3.5 7.5a9 9 0 0 0 18 0c0-2.5-1.5-5-3.5-7.5-1-3.5-2.5-7-5.5-7Z" fill="#F3E5B5" stroke="#2F2A26" stroke-width="2"/><path d="M20 11V7.5" stroke="#2F2A26" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  '바나나': `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 26c6 4 16 1 19-10 .5-2-.5-4-2-4-1 7-8 11-16 10-2 0-3 2.5-1 4Z" fill="#FFE27A" stroke="#2F2A26" stroke-width="2" stroke-linejoin="round"/></svg>`
};

const NIGHT_LINKS = [
  { title: '달빛어린이병원 찾기', desc: '평일 밤·휴일에 아이를 보는 병원이에요(보건복지부 지정). 지역별 목록에서 지금 진료 중인지 보여요.', url: 'https://www.e-gen.or.kr/moonlight/main.do' },
  { title: '지금 여는 병원 찾기', desc: '내 주변에서 지금 진료하는 병원·의원을 지도로 찾아요.', url: 'https://www.e-gen.or.kr/egen/search_hospital.do' },
  { title: '약국 찾기', desc: '밤 늦게 여는 약국도 찾을 수 있어요.', url: 'https://www.e-gen.or.kr/egen/search_pharmacy.do' },
  { title: '응급실 찾기', desc: '가까운 응급실을 찾아요.', url: 'https://www.e-gen.or.kr/egen/search_emergency_room.do' }
];

function renderTools() {
  const months = JK.ageMonths(birthDate(), now()), meta = feedingMeta(), inFeeding = months >= meta.minMonths && months <= meta.maxMonths;
  const urgent = urgentSupplies()[0], money = moneyUrgent()[0];
  const { rows, completed } = careDataFor(myBand());
  const regionSub = state.night?.sido ? formatRegionLabel(state.night) : '동네 고르기';
  const tile = (attr, iconKey, title, sub, badge = '') => `<button type="button" class="tool-tile" ${attr}>
    <span class="tool-tile__head"><span class="tool-tile__art">${TOOL_ICONS[iconKey]}</span>${badge ? `<span class="tool-tile__badge">${esc(badge)}</span>` : ''}</span>
    <b class="tool-tile__title">${esc(title)}</b>
    <span class="tool-tile__sub">${esc(sub)}</span>
  </button>`;

  $('toolsList').innerHTML = `<div class="tools-grid">`
    + tile('data-tab="firstaid"', 'firstaid', '응급처치', '목에 걸림·숨 안 쉼·열·화상', '119')
    + tile('data-night-view', 'night', '밤·휴일 진료', state.night?.sido ? `${regionSub} 달빛어린이병원` : '달빛어린이병원 · 약국')
    + tile('data-tab="money"', 'money', '받을 돈 달력', money ? `${moneyNames(money)} 신청 ${money.left === 0 ? '오늘 마감' : 'D-' + money.left}` : '부모급여·아동수당 신청 기한', money && money.left <= 30 ? (money.left === 0 ? '오늘' : 'D-' + money.left) : '')
    + tile('data-tab="calc"', 'money', '받을 돈 계산기', '육아휴직·부모급여 합치면 얼마?')
    + tile('data-tab="guide"', 'care', '신청 길잡이', '무슨 서류를 어디에? 순서대로')
    + tile('data-tab="care"', 'care', '검진·접종 챙기기', rows.length ? `${myBand().label} · ${completed}/${rows.length} 완료` : '개월별 챙길 것 확인')
    + tile('data-feeding-view', 'feeding', '이유식 도우미', inFeeding ? `${feedingStageFor(months).title} · 배죽·재료` : '단계·배죽 계산·재료 기록')
    + tile('data-supply-view', 'supplies', '우리 집 소모품', urgent ? `${SUPPLIES[urgent.id].name} ${supplyDayLabel(urgent.result.days)}` : '기저귀·분유 떨어질 날 알림', urgent ? (urgent.result.days <= 3 ? '3일 안' : '곧') : '')
    + tile('data-tab="party"', 'care', '백일·돌잔치 준비', '테마·예산에 맞는 우리 가족 잔치')
    + tile('data-tab="weekend"', 'weekend', '이번 주말 우리 동네', state.night?.sido ? `${regionSub} · 아이랑 갈 곳` : '아이랑 갈 만한 곳 모음')
    + `</div>`;
}

function moonlightHtml() {
  const M = window.MOONLIGHT_DATA; if (!M) return '';
  const pick = state.night || {}, rows = M.list.map(([name, addr, tel, hours]) => { const [sido, gu = ''] = addr.split(' '); return { name, addr, tel, hours, sido, gu }; });
  const sidos = [...new Set(rows.map((r) => r.sido))], inSido = rows.filter((r) => r.sido === pick.sido), gus = [...new Set(inSido.map((r) => r.gu))].sort(), noGu = pick.gu && !gus.includes(pick.gu), shown = inSido.filter((r) => !pick.gu || noGu || r.gu === pick.gu);
  const chip = (attr, v, label, on) => `<button type="button" class="chip" ${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<section class="moonlight"><h2 data-ico="🌙" data-tone="lav">우리 동네 달빛어린이병원</h2><p class="note">평일 밤·휴일에 아이를 진료하는 곳이에요. 고른 지역은 이 폰에 기억해 둬요.</p>
${regionMapHtml(pick, 'data-moon-sido', 'data-moon-gu')}<details class="rmap-list"><summary>목록으로 고르기</summary><div class="chips" role="group" aria-label="시·도">${sidos.map((s) => chip('data-moon-sido', s, SIDO_SHORT[s] || s, s === pick.sido)).join('')}</div>
${pick.sido && gus.length > 1 ? `<div class="chips moon-gu" role="group" aria-label="시·군·구">${chip('data-moon-gu', '', '전체', !pick.gu)}${gus.map((g) => chip('data-moon-gu', g, g, g === pick.gu)).join('')}</div>` : ''}</details>
${pick.sido ? `<p class="moon-count">${noGu ? esc(pick.gu) + '에는 없어서 ' : ''}${esc(SIDO_SHORT[pick.sido] || pick.sido)}${pick.gu && !noGu ? ' ' + esc(pick.gu) : noGu ? ' 전체' : ''} · ${shown.length}곳 · 가기 전에 꼭 전화로 확인하세요</p>${shown.map((r) => { const td = HOURS.todayHours(r.hours, now()), week = HOURS.weekSummary(r.hours); return `<div class="moon-row"><div><b>${esc(r.name)}</b>${r.hours ? `<span class="moon-today">오늘(${td.day}) ${td.text ? esc(td.text) : '시간 정보 없음 · 전화로 확인'}</span>` : ''}<span>${esc(r.addr)}</span>${week.length ? `<details class="moon-week"><summary>요일별 진료시간</summary>${week.map((l) => `<span>${esc(l)}</span>`).join('')}</details>` : ''}</div><a class="moon-call" href="tel:${esc(r.tel)}" aria-label="${esc(r.name)} 전화 걸기 ${esc(r.tel)}">전화</a></div>`; }).join('')}` : '<p class="note">위에서 지역을 골라 주세요.</p>'}
<p class="sample-source">출처: <a href="${esc(M.source.url)}" target="_blank" rel="noopener">${esc(M.source.name)}</a> · ${esc(M.checkedAt.replace(/-/g, '.'))} 확인 · 진료시간은 확인한 날 기준이라 바뀔 수 있어요. 공휴일·지금 진료 중인지는 원문이나 전화로 확인하세요.</p></section>`;
}

function renderFirstAid() {
  const F = window.FIRSTAID_DATA;
  if (!selectedFirstAidId || !F.cards.some((c) => c.id === selectedFirstAidId)) {
    selectedFirstAidId = F.cards[0].id;
  }
  const active = F.cards.find((c) => c.id === selectedFirstAidId) || F.cards[0];

  $('firstaidContent').innerHTML = `
    <div class="night-urgent aid-urgent">
      <div><p><b>먼저 119에 전화해요</b><br><small>119에서 응급처치를 안내받을 수 있어요</small></p></div>
      <a class="btn aid-call-btn" href="tel:119"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>119 전화하기</a>
    </div>
    <p class="note">상황을 누르면 순서별 대처법이 아래에 나와요. 그림이 있는 원문을 미리 한 번 봐 두세요.</p>
    <div class="aid-grid" role="group" aria-label="응급 상황 선택">
      ${F.cards.map((c) => {
        const meta = AID_ICONS[c.id] || { short: c.title, icon: '' };
        const on = c.id === active.id;
        return `<button type="button" class="aid-tile" data-aid-select="${esc(c.id)}" aria-pressed="${on}">
          <span class="aid-tile__icon">${meta.icon}</span>
          <b class="aid-tile__title">${esc(meta.short).replace(/ \((.+)\)$/, '<small style="display:block;font-weight:500;opacity:.75">$1 아기</small>')}</b>
        </button>`;
      }).join('')}
    </div>
    <section class="aid-detail" id="aidDetail" aria-live="polite">
      <div class="aid-detail__head">
        <h2>${esc(active.title)}</h2>
        ${active.who ? `<p class="aid-detail__who">${esc(active.who)}</p>` : ''}
      </div>
      <ol class="aid-steps">
        ${active.lines.map((l, idx) => `<li class="aid-step"><span class="aid-step__num" aria-hidden="true">${idx + 1}</span><p>${esc(l)}</p></li>`).join('')}
      </ol>
      <a class="aid-origin-link" href="${esc(active.url)}" target="_blank" rel="noopener">${esc(F.sourceName)} 원문(그림) 보기 ↗</a>
      <p class="sample-source">출처: <a href="${esc(active.url)}" target="_blank" rel="noopener">${esc(F.sourceName)} 원문(그림) 보기 ↗</a> · ${esc(F.checkedAt.replace(/-/g, '.'))} 확인</p>
    </section>
    <p class="note">이 내용은 일반 안내이고 응급처치 교육을 대신하지 않아요. 실습 교육을 한 번 받아 두면 좋아요.</p>
    <p class="disclaimer">${FEEDING_NOTE}</p>`;
}

function renderNight() {
  $('nightContent').innerHTML = `<div class="night-urgent"><p><b>위급해 보이면 바로 119</b></p><a class="btn" href="tel:119">119 전화하기</a></div>${moonlightHtml()}<h2 class="menu__heading">다른 방법으로 찾기</h2>${NIGHT_LINKS.map((l) => `<a class="menu__item tool-row" href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.title)} ↗</b><span>${esc(l.desc)}</span></a>`).join('')}<p class="note">진료 시간은 자주 바뀌어요. 가기 전에 꼭 병원에 전화로 확인하세요.</p><p class="sample-source">출처: <a href="https://www.e-gen.or.kr/" target="_blank" rel="noopener">중앙응급의료센터 응급의료포털 E-Gen</a> · 2026.12.04 확인</p><p class="disclaimer">${FEEDING_NOTE}</p>`;
}

function renderSupplies() {
  const records = Object.entries(state.supplies || {}).filter(([id]) => SUPPLIES[id]);
  $('supplyContent').innerHTML = records.length ? `<div class="supply-adds">${Object.entries(SUPPLIES).filter(([id]) => !state.supplies[id]).map(([id, item]) => `<button type="button" class="text-toggle" data-supply-buy="${id}">+ ${item.name}</button>`).join('')}</div>${records.map(([id, record]) => {
    const result = supplyDaysLeft(record, now()), item = SUPPLIES[id];
    if (!result) return `<section class="supply-item"><h2>${item.name}</h2><p>저장된 값을 다시 확인해 주세요.</p><button type="button" data-supply-buy="${id}">다시 입력하기</button></section>`;
    return `<section class="supply-item supply-${result.status}"><div class="dashboard-heading"><h2>${item.name}</h2><span>${result.status === 'urgent' ? '3일 안' : result.status === 'soon' ? '일주일 안' : '넉넉해요'}</span></div><p class="supply-count">${result.days <= 1 ? supplyDayLabel(result.days) : `약 <b>${result.days}일</b> 남았어요`}</p><p class="note">${JK.md(JK.parseDate(result.emptyDate))}쯤 떨어져요 · 약 ${Number(result.remaining.toFixed(1))}${esc(item.unit)} 남음</p><progress max="1" value="${result.ratio}" aria-label="${item.name} 남은 양 ${Math.round(result.ratio * 100)}퍼센트"></progress><div class="supply-actions"><button type="button" data-supply-buy="${id}">새로 샀어요</button><button type="button" data-supply-correct="${id}">남은 양 고치기</button><button type="button" data-supply-empty="${id}">다 썼어요</button></div><p class="note">입력한 하루 사용량 ${esc(record.daily)}${item.unit} 기준 추정이에요.</p><div class="supply-connections"><h3>관련 공구</h3>${supplyDealHtml(id)}</div></section>`;
  }).join('')}` : `<div class="feature-empty"><h2>매일 적지 않아도 돼요</h2><p>살 때 한 번, 산 양과 하루 사용량을 적으면 떨어질 날을 계산해요.</p><button type="button" class="btn" data-supply-buy="diaper">기저귀부터 추가하기</button></div>`;
}

function openSupplyForm(id, correct = false) {
  const item = SUPPLIES[id]; if (!item) return;
  const old = state.supplies?.[id], result = old ? supplyDaysLeft(old, now()) : null;
  openUtility(correct ? '남은 양 고치기' : old ? '새로 샀어요' : `${item.name} 추가하기`, `<form id="supplyForm" novalidate><p>${item.name} · ${esc(item.unit)} 단위로 적어요.</p>${correct ? '' : `<label class="field"><span>산 날</span><input name="boughtAt" type="date" value="${JK.iso(now())}" max="${JK.iso(now())}" required></label>`}<label class="field"><span>${correct ? '지금 실제로 남은 양' : '산 양'} (${item.unit})</span><input name="quantity" inputmode="decimal" value="${correct ? result?.remaining ?? '' : old?.purchaseQuantity ?? ''}" autocomplete="off"></label>${correct ? '' : `<label class="field"><span>하루에 대략 쓰는 양 (${item.unit})</span><input name="daily" inputmode="decimal" value="${old?.daily ?? ''}" autocomplete="off"></label><p class="note">직접 고르는 숫자 보기예요. 평균·권장 사용량이 아니에요.</p><div class="number-options">${(id === 'diaper' || id === 'wipes' ? [4, 6, 8, 10] : [1, 2, 3, 4]).map((n) => `<button type="button" data-usage="${n}">하루 ${n}${item.unit}</button>`).join('')}</div>`}<p class="form-err" id="supplyError" role="alert" hidden></p><p class="note">${LOCAL_NOTE}</p><button class="btn">저장하기</button></form>`);
  $('supplyForm').onsubmit = (e) => {
    e.preventDefault(); const f = e.currentTarget.elements, quantity = inputNumber(f.quantity.value, correct), daily = correct ? old.daily : inputNumber(f.daily.value), boughtAt = correct ? JK.iso(now()) : f.boughtAt.value;
    if (quantity === null || daily === null || !supplyDaysLeft({ quantity, daily, boughtAt }, now())) { $('supplyError').textContent = '날짜와 양을 확인해 주세요. 산 양·하루 사용량은 0보다 큰 숫자로 적어요.'; $('supplyError').hidden = false; return; }
    state.supplies = { ...(state.supplies || {}), [id]: { quantity, daily, boughtAt, purchaseQuantity: correct ? old.purchaseQuantity : quantity } }; save(); closeSheet(); showTab('supplies');
  };
}

function renderFeeding() {
  const meta = feedingMeta(), months = JK.ageMonths(birthDate(), now()), al = meta.allergens;
  const currentStage = feedingStageFor(months);
  const currentIdx = meta.stages.indexOf(currentStage);
  if (selectedFeedingStageIdx === null || selectedFeedingStageIdx < 0 || selectedFeedingStageIdx >= meta.stages.length) {
    selectedFeedingStageIdx = currentIdx;
  }
  const stage = meta.stages[selectedFeedingStageIdx];
  const lines = (l) => l.map((x) => `<p>${esc(x)}</p>`).join('');

  $('feedingStage').innerHTML = `
    <div class="stage-timeline" role="group" aria-label="이유식 단계 타임라인">
      ${meta.stages.map((s, idx) => `
        <button type="button" class="stage-stop ${idx === currentIdx ? 'is-current' : ''}" data-feed-stage="${idx}" aria-pressed="${idx === selectedFeedingStageIdx}">
          <span class="stage-stop__icon">${STAGE_ICONS[idx] || STAGE_ICONS[0]}</span>
          <span class="stage-stop__range">${s.from}~${s.to}개월</span>
          ${idx === currentIdx ? '<span class="stage-stop__now">지금</span>' : ''}
        </button>`).join('')}
    </div>
    <div class="stage-card">
      <div class="stage-card__head">
        <h2>${esc(stage.title)}</h2>
        <span class="stage-card__tag">만 ${stage.from}~${stage.to}개월${selectedFeedingStageIdx === currentIdx ? ' · 지금 단계' : ''}</span>
      </div>
      <div class="stage-card__lines">${lines(stage.lines)}</div>
      ${sourceLine(stage.sources)}
    </div>
    <details class="stage-cautions"><summary>모든 개월 공통 주의점</summary>${lines(meta.cautions.lines)}${sourceLine(meta.cautions.sources)}</details>
    <p class="disclaimer">${FEEDING_NOTE}</p>`;

  renderPorridge();

  const recordedCount = Object.keys(state.ingredients || {}).filter((name) => ingredientItems().includes(name)).length;
  $('ingredientSummary').innerHTML = `먹어 본 재료 <b>${recordedCount}</b> / ${ingredientItems().length}가지`;
  $('ingredientList').innerHTML = `<p class="sample-source">종류별로 묶었을 뿐, 먹이는 순서나 권장 목록이 아니에요. ◇는 가공식품 알레르기 표시 대상 원재료예요.</p>${meta.ingredientGroups.map((group) => `
    <section class="ing-group">
      <h3>${esc(group.title)}</h3>
      <div class="ingredient-grid ingredient-grid--visual">
        ${group.items.map((name) => {
          const rec = state.ingredients?.[name];
          const isAllergen = !!allergenOf(name);
          const statusCls = rec ? (rec.reaction === 'issue' ? 'is-issue' : 'is-tried') : '';
          const isStamped = lastStampedIngredient === name;
          const sticker = rec ? (rec.reaction === 'issue' ? `<span class="ing-sticker ing-sticker--issue ${isStamped ? 'is-stamping' : ''}">이상 있었어요</span>` : `<span class="ing-sticker ${isStamped ? 'is-stamping' : ''}">먹어 봤어요 ✓</span>`) : '<span class="ing-sub">기록하기</span>';
          return `<button type="button" class="ing-tile ${statusCls}" data-ingredient="${esc(name)}">
            ${isAllergen ? '<span class="ing-allergen" aria-label="알레르기 표시 대상">◇ 표시</span>' : ''}
            <span class="ing-tile__art">${INGREDIENT_ICONS[name] || ''}</span>
            <b class="ing-tile__name">${isAllergen ? '◇ ' : ''}${esc(name)}</b>
            ${sticker}
          </button>`;
        }).join('')}
      </div>
    </section>`).join('')}${al ? `<details class="allergen-details"><summary>◇ 알레르기 표시 대상 원재료 보기</summary><p>가공식품 포장에 꼭 표시해야 하는 원재료예요. 우리 아기에게 알레르기가 있다는 뜻은 아니에요.</p><p>${esc(al.current.join(', '))}</p><p>${esc(al.addedFrom.replace(/-/g, '.'))}부터 ${esc(al.added.join('·'))}가 추가돼요.</p>${sourceLine([al.source])}</details>` : ''}`;

  const linked = data.deals.filter((d) => d.category === '수유·이유식' && (d.supply === 'babyfood' || d.product.includes('식판')) && JK.dealStatus(d, now())).slice(0, 2);
  $('feedingDeals').hidden = !linked.length;
  $('feedingDeals').innerHTML = `<h2 data-ico="🛍️" data-tone="peach">이유식 관련 공구</h2><p class="sample-source">구매를 권하는 목록이 아니에요.</p>${linked.map((d) => dealCard(d, { row: true })).join('')}`;
}

function porridgeVisualHtml(ratioVal, result) {
  const r = inputNumber(ratioVal);
  const ratio = r || 10;
  const ricePct = Math.max(8, Math.round((1 / (1 + ratio)) * 100));
  const waterPct = 100 - ricePct;
  return `<div class="porridge-visual" aria-hidden="true">
    <div class="porridge-bowl">
      <svg viewBox="0 0 88 58">
        <path d="M10 24h68a34 34 0 0 1-68 0Z" fill="#FFFDFA" stroke="#2F2A26" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M16 24c0-7 12-12 28-12s28 5 28 12" fill="#DCE6EF" stroke="#2F2A26" stroke-width="2"/>
        <ellipse cx="32" cy="24" rx="11" ry="4.5" fill="#F3E5B5" stroke="#2F2A26" stroke-width="1.8"/>
      </svg>
      <span class="porridge-ratio-pill">쌀 1 : 물 ${r ? Number(r.toFixed(1)) : '?'}</span>
    </div>
    <div class="porridge-bar-wrap">
      <div class="porridge-bar">
        <span class="porridge-bar__rice" style="width:${ricePct}%"></span>
        <span class="porridge-bar__water" style="width:${waterPct}%"></span>
      </div>
      <div class="porridge-bar__legend">
        <span><i class="dot dot--rice"></i>쌀 ${result ? result.rice.toFixed(1) + 'g' : '1'}</span>
        <span><i class="dot dot--water"></i>물 ${result ? result.water.toFixed(1) + 'ml' : (r ? Number(r.toFixed(1)) : 'n')}</span>
      </div>
    </div>
  </div>`;
}

function renderPorridge() {
  const prevRatio = $('porridgeForm')?.elements?.ratio?.value || '';
  const prevAmount = $('porridgeForm')?.elements?.amount?.value || '';
  $('porridgeForm').innerHTML = `
    <div class="feature-segment" role="group" aria-label="계산 방향">
      <button type="button" data-porridge-mode="total" aria-pressed="${porridgeMode === 'total'}">만들 양으로</button>
      <button type="button" data-porridge-mode="rice" aria-pressed="${porridgeMode === 'rice'}">가진 재료로</button>
    </div>
    <div class="field">
      <label for="porridgeRatio"><span>몇 배죽인가요? (쌀 기준)</span></label>
      <div class="ratio-chips" role="group" aria-label="배수 빠른 선택">
        ${[5, 7, 10].map((n) => `<button type="button" class="ratio-chip" data-ratio="${n}" aria-pressed="${String(prevRatio) === String(n)}">${n}배죽</button>`).join('')}
      </div>
      <input id="porridgeRatio" name="ratio" inputmode="decimal" autocomplete="off" placeholder="직접 입력 (예: 10)" value="${esc(prevRatio)}" aria-describedby="ratioNote">
      <p class="note" id="ratioNote">계산용 숫자 보기예요. 월령별 단계 추천이 아니에요.</p>
    </div>
    <label class="field">
      <span>${porridgeMode === 'total' ? '만들 양' : '가진 쌀 양'} (g)</span>
      <input name="amount" inputmode="decimal" autocomplete="off" placeholder="예: ${porridgeMode === 'total' ? '200' : '20'}" value="${esc(prevAmount)}">
    </label>
    <div id="porridgeVisual">${porridgeVisualHtml(prevRatio, null)}</div>
    <div id="porridgeResult" class="calc-result" aria-live="polite">배수와 양을 입력하면 결과가 보여요.</div>
    <p class="note">n배죽은 쌀과 물을 1:n으로 잡은 무게 계산이에요. 물 1g을 약 1ml로 표시해요. 조리 후 무게는 달라질 수 있어요.</p>
    <p class="note">밥으로 계산 (준비 중)</p>`;
  $('porridgeForm').oninput = updatePorridge;
  $('porridgeForm').onsubmit = (e) => { e.preventDefault(); updatePorridge(); };
  if (prevRatio || prevAmount) updatePorridge();
}

function updatePorridge() {
  const f = $('porridgeForm').elements;
  const result = porridgeCalc(porridgeMode, f.ratio.value, f.amount.value);
  document.querySelectorAll('.ratio-chip').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.ratio === f.ratio.value.trim()));
  });
  $('porridgeVisual').innerHTML = porridgeVisualHtml(f.ratio.value, result);
  if (result) {
    $('porridgeResult').innerHTML = `<div class="calc-nums">
      <div class="calc-num"><span>쌀</span><strong>${result.rice.toFixed(1)}<em>g</em></strong></div>
      <div class="calc-num"><span>물</span><strong>${result.water.toFixed(1)}<em>ml</em></strong></div>
      ${porridgeMode === 'rice' ? `<div class="calc-num calc-num--total"><span>합계</span><strong>${result.total.toFixed(1)}<em>g</em></strong></div>` : ''}
    </div>`;
  } else {
    $('porridgeResult').textContent = '배수와 양을 0보다 큰 숫자로 적어 주세요.';
  }
}

function openIngredient(name) {
  if (!ingredientItems().includes(name)) return;
  const old = state.ingredients?.[name];
  openUtility(`${esc(name)} 기록`, `<form id="ingredientForm" novalidate><p class="sample-source">${allergenOf(name) ? `◇ 가공식품 알레르기 표시 대상이에요(${esc(allergenOf(name))}). ` : ''}새 재료는 한 번에 한 가지씩 넣고 3~7일쯤 지켜봐요.</p><label class="field"><span>처음 먹은 날</span><input type="date" name="firstDate" aria-describedby="ingredientDateError" max="${JK.iso(now())}" value="${esc(old?.firstDate || JK.iso(now()))}"><small class="form-err field-error" id="ingredientDateError" role="alert" hidden></small></label><label class="field"><span>직접 지켜본 날 수</span><input name="observedDays" inputmode="decimal" aria-describedby="ingredientDaysError" value="${esc(old?.observedDays || '')}" autocomplete="off"><small class="form-err field-error" id="ingredientDaysError" role="alert" hidden></small></label><div class="feature-segment" role="group" aria-label="직접 관찰한 상태" aria-describedby="ingredientError"><button type="button" data-reaction="okay" aria-pressed="${old?.reaction === 'okay'}">괜찮았어요</button><button type="button" data-reaction="issue" aria-pressed="${old?.reaction === 'issue'}">이상 있었어요</button></div><p class="form-err field-error" id="ingredientError" role="alert" hidden></p><p id="reactionAdvice" class="reaction-advice" ${old?.reaction === 'issue' ? '' : 'hidden'}>이런 경우 소아청소년과 상담을 권해요.</p><label class="field"><span>메모 (선택)</span><textarea name="memo" maxlength="300">${esc(old?.memo || '')}</textarea></label>${healthNote(['kdca', 'kpsFoods'])}<p class="note">${LOCAL_NOTE}</p><button type="submit" class="btn">기록 저장하기</button></form>`);
  $('ingredientForm').dataset.observationReaction = old?.reaction || '';
  $('ingredientForm').oninput = (e) => { const id = e.target.getAttribute('aria-describedby'); if (id && $(id)) $(id).hidden = true; e.target.removeAttribute('aria-invalid'); };
  $('ingredientForm').onsubmit = (e) => {
    e.preventDefault(); const f = e.currentTarget.elements, days = inputNumber(f.observedDays.value), date = JK.parseDate(f.firstDate.value), reaction = e.currentTarget.dataset.observationReaction;
    e.currentTarget.querySelectorAll('.field-error').forEach((x) => { x.hidden = true; });
    e.currentTarget.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    const bad = !date || date > now() ? { id: 'ingredientDateError', message: '오늘까지의 날짜를 적어 주세요.', field: f.firstDate } : !days || !Number.isSafeInteger(days) ? { id: 'ingredientDaysError', message: '지켜본 날 수를 0보다 큰 정수로 적어 주세요.', field: f.observedDays } : !['okay', 'issue'].includes(reaction) ? { id: 'ingredientError', message: '직접 관찰한 상태를 골라 주세요.', field: e.currentTarget.querySelector('[data-reaction]') } : null;
    if (bad) { $(bad.id).textContent = bad.message; $(bad.id).hidden = false; bad.field.setAttribute('aria-invalid', 'true'); bad.field.focus(); return; }
    state.ingredients = { ...(state.ingredients || {}), [name]: { firstDate: f.firstDate.value, observedDays: days, reaction, memo: f.memo.value.trim() } }; save(); vibrateConfirm(); lastStampedIngredient = name; closeSheet(); showTab('feeding');
    setTimeout(() => { lastStampedIngredient = null; }, 500);
    if (reaction === 'issue') openUtility('관찰 기록을 저장했어요', `<p class="reaction-advice">이런 경우 소아청소년과 상담을 권해요.</p>${healthNote(['kpsFoods'])}<p class="note">${LOCAL_NOTE}</p><button type="button" class="utility-link" data-feeding-view>재료 목록으로</button>`);
  };
}

function setupR6() {
  document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-supplies" class="tab" hidden><h1 class="page-title" data-ico="🧴" data-tone="blue">우리 집 소모품</h1><p class="note">' + LOCAL_NOTE + '</p><div id="supplyContent"></div></section><section id="tab-feeding" class="tab" hidden><h1 class="page-title" data-ico="🥣" data-tone="yellow">이유식 도우미</h1><p class="note">' + LOCAL_NOTE + '</p><section id="feedingStage"></section><section id="porridgeSection"><h2 data-ico="🧮" data-tone="mint">배죽 계산기</h2><form id="porridgeForm"></form></section><section id="ingredientsSection"><h2 data-ico="🥕" data-tone="peach">먹어 본 재료</h2><p id="ingredientSummary"></p><div id="ingredientList"></div></section><section id="feedingDeals"></section></section>');
  if (!$('homeSupplyUrgent')) {
    document.querySelector('.summary-grid').insertAdjacentHTML('afterend', '<div id="homeSupplyUrgent" class="home-supply-urgent" hidden></div>');
    $('homeSupplyUrgent').insertAdjacentHTML('afterend', '<section id="homeSupplyDeals" aria-label="곧 떨어질 소모품 공구" hidden></section>');
  }
  document.querySelector('main').insertAdjacentHTML('beforeend', '<section id="tab-tools" class="tab" hidden><h1 class="page-title" data-ico="🧸" data-tone="peach">육아 도우미</h1><div id="toolsList"></div></section><section id="tab-night" class="tab" hidden><h1 class="page-title" data-ico="🌙" data-tone="lav">밤·휴일 진료 찾기</h1><div class="menu" id="nightContent"></div></section><section id="tab-firstaid" class="tab" hidden><h1 class="page-title" data-ico="🚑" data-tone="pink">응급처치</h1><div id="firstaidContent"></div></section>');
  ['supplies', 'feeding', 'night', 'firstaid'].forEach((id) => $('tab-' + id).insertAdjacentHTML('afterbegin', '<button type="button" class="link-btn back-link" data-tab="tools">← 육아 도우미</button>'));
  document.addEventListener('click', (e) => {
    const m = e.target.closest('[data-moon-sido],[data-moon-gu]');
    if (m) { state.night = m.hasAttribute('data-moon-sido') ? { sido: m.dataset.moonSido, gu: '' } : { ...state.night, gu: m.dataset.moonGu }; save(); showTab(tab); return; }
    const b = e.target.closest('[data-supply-view],[data-feeding-view],[data-night-view],[data-supply-buy],[data-supply-correct],[data-supply-empty],[data-usage],[data-porridge-mode],[data-ratio],[data-ingredient],[data-reaction],[data-aid-select],[data-feed-stage]');
    if (!b) return;
    if (b.matches('[data-supply-view],[data-feeding-view],[data-night-view]')) { closeSheet(); showTab(b.hasAttribute('data-supply-view') ? 'supplies' : b.hasAttribute('data-night-view') ? 'night' : 'feeding'); window.scrollTo(0, 0); }
    else if (b.dataset.supplyBuy) openSupplyForm(b.dataset.supplyBuy);
    else if (b.dataset.supplyCorrect) openSupplyForm(b.dataset.supplyCorrect, true);
    else if (b.dataset.supplyEmpty) { const id = b.dataset.supplyEmpty; state.supplies[id] = { ...state.supplies[id], quantity: 0, boughtAt: JK.iso(now()) }; save(); renderSupplies(); }
    else if (b.dataset.usage) { $('supplyForm').elements.daily.value = b.dataset.usage; }
    else if (b.dataset.porridgeMode) { porridgeMode = b.dataset.porridgeMode; renderPorridge(); }
    else if (b.dataset.ratio) { $('porridgeForm').elements.ratio.value = b.dataset.ratio; updatePorridge(); }
    else if (b.dataset.ingredient) openIngredient(b.dataset.ingredient);
    else if (b.dataset.reaction) { $('ingredientForm').dataset.observationReaction = b.dataset.reaction; document.querySelectorAll('[data-reaction]').forEach((x) => { x.setAttribute('aria-pressed', String(x === b)); x.removeAttribute('aria-invalid'); }); $('reactionAdvice').hidden = b.dataset.reaction !== 'issue'; $('ingredientError').hidden = true; }
    else if (b.dataset.aidSelect) { selectedFirstAidId = b.dataset.aidSelect; renderFirstAid(); $('aidDetail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    else if (b.dataset.feedStage !== undefined) { selectedFeedingStageIdx = Number(b.dataset.feedStage); renderFeeding(); }
  });
}

setupR5();
setupR6();
bindWizardEvents();
setupR11();
init();
