/* 12차: 백일·돌잔치 — 한 화면 목록(종류 칩 + 작은 사진 리스트) → 업체 상세 → 준비 가이드.
 * 2026-12-06 사장님: 종류별 큰 타일이 너무 커서 들어갔다 나왔다 불편 → 공구·라방처럼 칩으로 거르고 바로 목록.
 * 사용자 피드백: 한 페이지에 다 몰려 불편 + 글씨만 많음 → 화면마다 사진이 먼저, 긴 글은 상세에만.
 * 섬네일 assets/party/<id>.webp 는 공구콕이 만든 '분위기 예시' 그림(업체 사진 아님) → 업체 그림에 라벨 필수. */
let partySido = null; // 장소 지역(null = 아직 안 고름 → 내 지역)
let partyEvent = null, partyView = 'hub', partyKind = '', partyVendor = '', partyThemes = [], partyPrice = '';
const PARTY_SYMBOLS = { venue: icon('home'), table: icon('cake'), snap: icon('camera'), hanbok: icon('skin'), helper: icon('star'), favor: icon('gift') };
const PARTY_EVENT_ICONS = {
  baek: icon('moon'),
  dol: icon('cake')
};
function partyTier(v) {
  if (v.priceFrom == null) return '문의';
  const tier = PARTY_DATA.tiers[v.kind];
  return v.priceFrom < tier.cheap ? '실속' : v.priceFrom >= tier.premium ? '프리미엄' : '보통';
}
const partySidoNow = () => partySido ?? (state.night?.sido || '');
// 장소만 지역으로 거름(돌상·스냅·한복은 전국 택배·출장)
function partyInEvent(kind, anySido) { const sd = anySido ? '' : partySidoNow(); return PARTY_DATA.vendors.filter((v) => v.events.includes(partyEvent) && (!kind || v.kind === kind) && (v.kind !== 'venue' || !sd || v.sido === sd)); }
function partyResults() {
  return partyInEvent(partyKind).filter((v) => (!partyThemes.length || partyThemes.some((t) => v.themes.includes(t))) && (!partyPrice || partyTier(v) === partyPrice));
}
const manwon = (p) => p < 100000 ? p.toLocaleString('ko-KR') : `${+(p / 10000).toFixed(1)}만`; // 10만 아래는 49,800처럼 그대로
function partyPriceShort(v) { return v.priceFrom == null ? '가격 문의' : `${/^1인/.test(v.unit) ? '1인 ' : ''}${manwon(v.priceFrom)}원부터`; } // 1인 식대와 패키지 총액이 헷갈리지 않게
function partyPriceFull(v) { return v.priceFrom == null ? '가격 문의' : v.priceTo ? `${manwon(v.priceFrom)}~${manwon(v.priceTo)}원` : `${manwon(v.priceFrom)}원부터`; }
// 업체 그림이 없으면 종류 그림, 그것도 없으면 종류별 색 + 기호(onerror)
// 사장님 결정(2026-12-06): 업체 대표 사진은 원래 주소로 띄우고 출처 표시(복사·저장 안 함). 못 불러오면 우리 그림 → 종류 그림 → 색+기호
const partySrcName = (u) => /pstatic\.net/.test(u) ? '네이버 플레이스' : '업체 홈페이지';
function partyImgErr(img) {
  const next = (img.dataset.fb || '').split('|').filter(Boolean);
  const tag = img.nextElementSibling;
  if (!next.length) { tag?.remove(); img.remove(); return; }
  img.dataset.fb = next.slice(1).join('|');
  if (tag && img.dataset.real) { tag.textContent = '분위기 예시'; img.dataset.real = ''; img.alt = ''; }
  img.src = next[0];
}
function partyImg(id, kind, cls, label, real) {
  const own = `assets/party/${esc(id)}.webp`, kindArt = `assets/party/kind-${esc(kind)}.webp`;
  const src = real && /^https:\/\//.test(real) ? real : '';
  const fb = (src ? [own, kindArt] : [kindArt]).filter((u) => u !== own || !id.startsWith('kind-')).join('|');
  const small = /row|q|chip/.test(cls), name = src ? partySrcName(src) : '';
  const tag = src ? (small ? `출처 ${name.split(' ')[0].replace('업체', '업체')}` : `사진: ${name}`) : '분위기 예시';
  return `<span class="pimg ${cls}" data-kind="${esc(kind)}"><span class="pimg__sym" aria-hidden="true">${PARTY_SYMBOLS[kind] || icon('star')}</span><img src="${esc(src || own)}" alt="" loading="lazy" width="640" height="480" referrerpolicy="no-referrer" data-real="${src ? 1 : ''}" data-fb="${fb}" onerror="partyImgErr(this)">${(label || src) && cls !== 'pimg--row' ? `<i class="pimg__tag">${tag}</i>` : ''}</span>`; // 목록 줄은 출처를 사진 위 9px 대신 글 줄에(partyRow)
}
function partyHeart(v) {
  const on = (state.partySaved || []).includes(v.id);
  return `<button type="button" class="like kok-like pv-like" data-party-save="${esc(v.id)}" aria-pressed="${on}" aria-label="${esc(v.name)} ${on ? '저장 취소' : '저장'}">${on ? icon('heart-filled', 'pv-heart') : icon('heart', 'pv-heart')}</button>`;
}
function partyBack(go, label) { return `<button type="button" class="link-btn back-link" ${go}>← ${esc(label)}</button>`; }
function partyRow(v) {
  return `<li class="pr-row"><button type="button" class="pr-open" data-party-vendor="${esc(v.id)}">${partyImg(v.id, v.kind, 'pimg--row', true, v.image)}<span class="pr-body"><small>${esc(PARTY_DATA.kinds[v.kind])} · ${esc(v.region)}${/^https:\/\//.test(v.image || '') ? ` · 사진 ${esc(partySrcName(v.image).split(' ')[0])}` : ''}</small><b>${esc(v.name)}</b><span class="pr-price">${esc(partyPriceShort(v))}</span>${v.themes.length ? `<span class="pr-tags">${v.themes.slice(0, 2).map((t) => `<i>${esc(t)}</i>`).join('')}</span>` : ''}</span></button>${partyHeart(v)}</li>`;
}
const partyRows = (list) => `<ul class="pr-list">${list.map(partyRow).join('')}</ul>`;
const partyFoot = () => `<p class="party-foot">${esc(checkedDate(JK.parseDate(PARTY_DATA.checkedAt)))} 확인 · 공개 정보로 공구콕이 정리 · 제휴·광고 아님<br>사진은 각 업체의 대표 사진(없으면 분위기 예시) · 빼길 원하시면 제보로</p>`;

function renderParty() {
  if (!partyEvent) partyEvent = JK.ageMonths(birthDate(), now()) < 6 ? 'baek' : 'dol';
  const view = { hub: partyHub, list: partyHub, vendor: partyDetail, guide: partyGuide, saved: partySavedView }[partyView] || partyHub;
  $('partyContent').innerHTML = view();
}
function partyHub() {
  const D = PARTY_DATA, saved = (state.partySaved || []).map((id) => D.vendors.find((v) => v.id === id)).filter(Boolean);
  const kinds = Object.keys(D.kinds).map((k) => [k, partyInEvent(k).length]).filter(([, n]) => n);
  if (partyKind && !kinds.some(([k]) => k === partyKind)) partyKind = ''; // 백일↔돌잔치 바꿨는데 그 종류가 없으면 전체로
  const pool = partyInEvent(partyKind), vendors = partyResults();
  const themes = D.themes.filter((t) => pool.some((v) => v.themes.includes(t)));
  const tiers = ['실속', '보통', '프리미엄', '문의'].filter((t) => pool.some((v) => partyTier(v) === t));
  const filtered = partyThemes.length || partyPrice;
  const ev = (k, label) => `<button type="button" data-party-event="${k}" aria-pressed="${partyEvent === k}">${PARTY_EVENT_ICONS[k]}${label}</button>`;
  const kindChip = (k, label, n) => `<button type="button" class="pk-chip" data-party-kind="${k}" aria-pressed="${partyKind === k}">${k ? partyImg('kind-' + k, k, 'pimg--chip', false) : ''}<span>${esc(label)}</span><small>${n}</small></button>`;
  const chip = (attr, val, on) => `<button type="button" class="chip" ${attr}="${esc(val)}" aria-pressed="${on}">${esc(val)}</button>`;
  const groups = partyKind ? [[partyKind, vendors]] : kinds.map(([k]) => [k, vendors.filter((v) => v.kind === k)]).filter(([, l]) => l.length);
  return `${partyBack('data-tab="tools"', '육아 도우미')}
  <header class="ph-head"><p>우리 가족의 첫 기념일</p><h1 data-icon="tt-cake" data-tone="pink">${iconBadge('tt-cake', 'pink')}${partyEvent === 'baek' ? '백일 준비' : '돌잔치 준비'}</h1></header>
  <div class="party-switch" role="group" aria-label="잔치 종류">${ev('baek', '백일')}${ev('dol', '돌잔치')}</div>
  <div class="ph-quick${saved.length ? '' : ' is-one'}"><button type="button" class="ph-q" data-party-go="guide">${partyImg('guide', 'helper', 'pimg--q', false)}<span><b>준비 가이드</b><small>예산·일정·계약 확인</small></span></button>${saved.length ? `<button type="button" class="ph-q" data-party-go="saved">${partyImg(saved[0].id, saved[0].kind, 'pimg--q', false, saved[0].image)}<span><b>저장한 업체</b><small>${saved.length}곳</small></span></button>` : ''}</div>
  ${partySidoRow()}
  <div class="pk-chips" role="group" aria-label="종류 고르기">${kindChip('', '전체', partyInEvent('').length)}${kinds.map(([k, n]) => kindChip(k, D.kinds[k], n)).join('')}</div>
  ${themes.length + tiers.length > 1 ? `<div class="pl-chips" aria-label="테마·가격대 고르기">${filtered ? `<button type="button" class="chip pl-clear" data-party-reset>${icon('close')} 전체</button>` : ''}${themes.map((t) => chip('data-party-theme', t, partyThemes.includes(t))).join('')}<span class="pl-sep" aria-hidden="true"></span>${tiers.map((t) => chip('data-party-price', t, partyPrice === t)).join('')}</div>` : ''}
  ${partyKind === 'venue' ? '<p class="pl-tip">장소는 1인 식대 × 보증인원 + 대관료로 비교해요</p>' : ''}
  ${vendors.length ? groups.map(([k, l]) => `<section class="pr-group"><h2>${esc(D.kinds[k])} <small>${l.length}곳</small></h2>${partyRows(l)}</section>`).join('') : '<div class="empty panel"><h2>조건에 맞는 곳이 없어요</h2><button type="button" class="btn" data-party-reset>조건 지우기</button></div>'}
  ${partyFoot()}`;
}
function partySidoRow() {
  const sd = partySidoNow(), venues = PARTY_DATA.vendors.filter((v) => v.kind === 'venue' && v.events.includes(partyEvent));
  const sidos = [...new Set([...venues.map((v) => v.sido), ...(sd ? [sd] : [])])].sort((a, b) => venues.filter((v) => v.sido === b).length - venues.filter((v) => v.sido === a).length);
  const name = (x) => (typeof SIDO_SHORT !== 'undefined' && SIDO_SHORT[x]) || x;
  const n = venues.filter((v) => v.sido === sd).length;
  return `<div class="pr-sido"><label><span>${icon('location')} 장소 지역</span><select data-party-sido aria-label="장소 지역">${`<option value="" ${!sd ? 'selected' : ''}>전국 ${venues.length}곳</option>`}${sidos.map((x) => `<option value="${esc(x)}" ${x === sd ? 'selected' : ''}>${esc(name(x))} ${venues.filter((v) => v.sido === x).length}곳${x === state.night?.sido ? ' · 우리 동네' : ''}</option>`).join('')}</select></label>${sd && !n ? `<p>${esc(name(sd))} 장소는 아직 정리 중이에요. 아는 곳이 있으면 제보해 주세요.</p>` : ''}</div>`;
}
function partyDetail() {
  const D = PARTY_DATA, v = D.vendors.find((x) => x.id === partyVendor);
  if (!v) { partyView = 'hub'; return partyHub(); }
  return `${partyBack('data-party-go="back"', partyFrom === 'saved' ? '저장한 업체' : partyEvent === 'baek' ? '백일 준비' : '돌잔치 준비')}
  <div class="pd-hero">${partyImg(v.id, v.kind, 'pimg--hero', true, v.image)}${partyHeart(v)}</div>
  <p class="pd-meta">${esc(D.kinds[v.kind])} · ${esc(v.region)}</p><h1 class="pd-name">${esc(v.name)}</h1>
  <p class="pd-price">${esc(partyPriceFull(v))}${v.unit ? `<small>${esc(v.unit)}</small>` : ''}</p>
  ${v.themes.length ? `<div class="pd-tags">${v.themes.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
  ${v.includes ? `<h2 class="pd-sub">이런 게 들어 있어요</h2><ul class="pd-includes">${v.includes.split(/\s+·\s+/).map((t) => `<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>` : ''}
  ${v.note ? `<div class="pd-note"><b>꼭 확인</b><p>${esc(v.note)}</p></div>` : ''}
  <a class="btn pd-official" href="${esc(v.url)}" target="_blank" rel="noopener">공식 페이지에서 사진·가격 보기 ↗</a>
  <p class="pd-source">${esc(checkedDate(JK.parseDate(v.checkedAt)))} 확인 · 가격은 업체에서 다시 확인하세요<br>출처: ${esc(v.sourceName)} · ${v.image ? `사진은 ${partySrcName(v.image)}의 대표 사진이에요(빼길 원하시면 제보로 알려 주세요)` : '그림은 분위기 예시예요'}</p>`;
}
function partySavedView() {
  const D = PARTY_DATA, list = (state.partySaved || []).map((id) => D.vendors.find((v) => v.id === id)).filter(Boolean);
  return `${partyBack('data-party-go="hub"', partyEvent === 'baek' ? '백일 준비' : '돌잔치 준비')}
  <header class="pl-head"><h1 data-icon="tt-pin" data-tone="peach">${iconBadge('tt-pin', 'peach')}저장한 업체</h1></header>
  ${list.length ? partyRows(list) : '<div class="empty panel"><h2>저장한 업체가 없어요</h2><p>마음에 드는 곳의 하트를 눌러 두세요.</p></div>'}
  <p class="party-foot">저장은 이 폰에만 남아요.</p>`;
}
function partyGuide() {
  const D = PARTY_DATA, g = D.guide, checks = state.partyChecks || {}, done = g.checks.filter((_, i) => checks[i]).length;
  return `${partyBack('data-party-go="hub"', partyEvent === 'baek' ? '백일 준비' : '돌잔치 준비')}
  <div class="pg-hero">${partyImg('guide', 'helper', 'pimg--hero', false)}<div><p>차근차근</p><h1 data-icon="tt-book" data-tone="blue">${iconBadge('tt-book', 'blue')}준비 가이드</h1></div></div>
  ${partyEvent === 'baek' ? `<section class="pg-sec pg-baek"><h2>백일은 이렇게</h2>${g.baek.map((t) => `<p>${icon('star')}<span>${esc(t)}</span></p>`).join('')}</section>` : ''}
  <section class="pg-sec"><h2 data-icon="tt-wallet" data-tone="yellow">${iconBadge('tt-wallet', 'yellow')}예산 먼저 정해요 <small>돌잔치 기준</small></h2><ol class="pg-budget">${g.budgets.map((b, i) => `<li><span class="pg-bar" style="--w:${(i + 1) * 25}%"><b>${esc(b.label)}</b></span><strong>${esc(b.range)}</strong><small>${esc(b.who)}</small></li>`).join('')}</ol></section>
  <section class="pg-sec"><h2 data-icon="tt-calendar" data-tone="blue">${iconBadge('tt-calendar', 'blue')}언제 무엇을 할까요</h2><ol class="pg-time">${g.timeline.map((t, i) => `<li><span class="pg-time__dot" aria-hidden="true">${i + 1}</span><div><b>${esc(t.when)}</b><p>${esc(t.what)}</p></div></li>`).join('')}</ol></section>
  <section class="pg-sec"><h2 data-icon="tt-tag" data-tone="mint">${iconBadge('tt-tag', 'mint')}항목별 시세</h2><ul class="pg-market">${g.items.map((it) => `<li>${D.kinds[it.kind] ? partyImg('kind-' + it.kind, it.kind, 'pimg--dot', false) : `<span class="pimg pimg--dot" data-kind="${esc(it.kind)}"><span class="pimg__sym" aria-hidden="true">${PARTY_SYMBOLS[it.kind] || icon('star')}</span></span>`}<div><b>${esc(it.label)}</b><span class="pg-ranges">${it.range.split(/\s+·\s+/).map((r) => `<span>${esc(r)}</span>`).join('')}</span></div></li>`).join('')}</ul></section>
  <section class="pg-sec"><h2 data-icon="tt-check-square" data-tone="mint">${iconBadge('tt-check-square', 'mint')}계약 전, 다섯 가지 확인</h2><p class="note">체크는 이 폰에만 저장돼요.</p>${g.checks.map((c, i) => { const [head, ...rest] = c.split(': '); return `<label class="party-check"><input type="checkbox" data-party-check="${i}" ${checks[i] ? 'checked' : ''}><span><b>${esc(head)}</b>${rest.length ? `<small>${esc(rest.join(': '))}</small>` : ''}</span></label>`; }).join('')}
  ${done === g.checks.length ? `<p class="pg-done">${icon('star')} 다 확인했어요. 좋은 날 되세요!</p>` : ''}</section>
  <p class="party-foot">시세는 구성에 따라 달라요 · <a href="${esc(g.sourceUrl)}" target="_blank" rel="noopener">${esc(g.sourceName)} ↗</a></p>`;
}

let partyFrom = 'hub', partyY = 0; // 상세에서 뒤로 갈 곳(목록 또는 저장)과 그때 보던 위치
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-tab="party"]')) { partyView = 'hub'; return; } // 도우미·홈에서 들어오면 늘 허브부터
  const b = e.target.closest('[data-party-event],[data-party-kind],[data-party-theme],[data-party-price],[data-party-reset],[data-party-save],[data-party-vendor],[data-party-go]');
  if (!b) return;
  let top = true;
  if (b.dataset.partyEvent) { partyEvent = b.dataset.partyEvent; top = false; }
  if ('partyKind' in b.dataset) { partyKind = b.dataset.partyKind; partyThemes = []; partyPrice = ''; top = false; }
  if (b.dataset.partyTheme) { const t = b.dataset.partyTheme; partyThemes = partyThemes.includes(t) ? partyThemes.filter((x) => x !== t) : [...partyThemes, t]; top = false; }
  if (b.dataset.partyPrice) { partyPrice = partyPrice === b.dataset.partyPrice ? '' : b.dataset.partyPrice; top = false; }
  if (b.hasAttribute('data-party-reset')) { partyThemes = []; partyPrice = ''; top = false; }
  if (b.dataset.partyVendor) { partyFrom = partyView === 'saved' ? 'saved' : 'hub'; partyY = window.scrollY; partyVendor = b.dataset.partyVendor; partyView = 'vendor'; }
  if (b.dataset.partyGo) partyView = b.dataset.partyGo === 'back' ? partyFrom : b.dataset.partyGo;
  if (b.dataset.partySave) {
    const id = b.dataset.partySave, list = state.partySaved || [];
    state.partySaved = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    if (!save().ok) toast('저장 공간이 부족해요.');
    top = false;
  }
  const back = b.dataset.partyGo === 'back', box = $('partyContent');
  box.style.minHeight = top ? '' : box.offsetHeight + 'px'; // 거르면 목록이 짧아져도 화면이 위로 튀지 않게
  renderParty();
  if (back) window.scrollTo(0, partyY); // 상세에서 돌아오면 보던 자리로
  else if (top) { window.scrollTo(0, 0); react($('tab-party'), 'is-entering'); }
  else if (b.isConnected === false) { // 다시 그려서 누른 버튼이 바뀌었으면 같은 버튼에 초점을 돌려준다(키보드 사용자)
    const key = Object.keys(b.dataset)[0], same = key && document.querySelector(`#partyContent [data-${key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}="${CSS.escape(b.dataset[key] || '')}"]`);
    if (same) same.focus({ preventScroll: true });
  }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-party-sido]')) { const box = $('partyContent'); box.style.minHeight = box.offsetHeight + 'px'; const y = window.scrollY; partySido = e.target.value; renderParty(); window.scrollTo(0, y); return; }
  if (!e.target.matches('[data-party-check]')) return;
  state.partyChecks = { ...state.partyChecks, [e.target.dataset.partyCheck]: e.target.checked };
  if (!save().ok) toast('저장 공간이 부족해요.');
  const all = PARTY_DATA.guide.checks.every((_, i) => state.partyChecks[i]);
  if (all !== !!document.querySelector('.pg-done')) { const y = window.scrollY; renderParty(); window.scrollTo(0, y); document.querySelector(`[data-party-check="${e.target.dataset.partyCheck}"]`)?.focus({ preventScroll: true }); }
});
