/* 15차: 기존 공구·도우미 화면을 연결하고 방송 예시만 별도 관리합니다. */
let dealDay15 = '', dealStatus15 = '', liveDay15 = '', liveCategory15 = '';
const date15 = (offset) => JK.iso(JK.addDays(now(), offset));
const dayLabel15 = (iso) => iso === date15(0) ? '오늘' : iso === date15(1) ? '내일' : JK.md(JK.parseDate(iso));
const weekday15 = (iso) => '일월화수목금토'[JK.parseDate(iso).getDay()];
const activeOn15 = (d, iso) => (!d.openDate || d.openDate <= iso) && (!d.closeDate || d.closeDate >= iso);
const liveEnd15 = (l) => l.end ? new Date(l.end) : new Date(new Date(l.start).getTime() + 3600000);
const livePhase15 = (l) => new Date() >= liveEnd15(l) ? 'ended' : new Date() >= new Date(l.start) ? 'on' : 'next';
const liveLiked15 = (id) => (state.liveLikes || []).includes(id);
const liveReminder15 = (id) => (state.liveReminders || []).includes(id);
function art15(path, emoji = '🧸') {
  return `<span class="art15"><span aria-hidden="true">${emoji}</span><img src="${esc(path)}" alt="연출 예시" loading="lazy" onerror="this.remove()"></span>`;
}
function empty15(kind, text) {
  return `<div class="empty15">${art15(`assets/live/${kind}-empty.webp`, kind === 'live' ? '📺' : '🛍️')}<h2>${text}</h2><button type="button" data-alerts15>키워드 알림 받기</button></div>`;
}
function dealRows15() {
  const day = date15(0);
  return data.deals.filter((d) => JK.dealStatus(d, now()))
    .filter((d) => !dealDay15 || activeOn15(d, dealDay15))
    .filter((d) => !filterCat || d.category === filterCat)
    .filter((d) => !sellerFilter || d.seller === sellerFilter)
    .filter((d) => allAges || JK.bandIds(d.bands).includes((viewBand || myBand()).id))
    .filter((d) => !state.onlyLowest || JK.priceCompare(d)?.isLowest)
    .filter((d) => !dealStatus15 || (dealStatus15 === 'open' ? d.openDate === day : dealStatus15 === 'closing' ? d.closeDate === day : dealStatus15 === 'soon' ? d.openDate > day : activeOn15(d, day)))
    .sort((a, b) => sortOrder === 'saving' ? (JK.savings(b)?.pct || 0) - (JK.savings(a)?.pct || 0) : sortOrder === 'new' ? String(b.createdAt).localeCompare(String(a.createdAt)) : String(a.closeDate).localeCompare(String(b.closeDate)));
}
function renderDeals15() {
  if (dealScope !== 'all') { dealStatus15 = dealScope === 'today' ? 'open' : 'closing'; dealScope = 'all'; }
  const list = dealRows15(), grid = state.dealView === 'grid';
  const statusNames = {open: '오늘 오픈', active: '진행 중', closing: '오늘 마감', soon: '오픈 예정'};
  $('tab-deals').innerHTML = `<div class="head15"><h1>공구 <small>${list.length}</small></h1><div><button type="button" data-tab="search" aria-label="공구 검색">⌕</button><button type="button" data-alerts15 aria-label="키워드 알림">${bellSvg()}</button></div></div>
    <div class="dealbar15"><div class="under15"><button type="button" aria-current="page">리스트</button><button type="button" data-tab="agenda">달력</button></div><div class="view15"><button type="button" data-view15="list" aria-pressed="${!grid}">목록</button><button type="button" data-view15="grid" aria-pressed="${grid}">사진</button></div></div>
    <div class="dates15" aria-label="공구 날짜"><button type="button" data-day15="" aria-pressed="${!dealDay15}">전체</button>${Array.from({length: 15}, (_, i) => { const iso = date15(i - 1); return `<button type="button" data-day15="${iso}" class="${i === 1 ? 'today15' : ''}" aria-pressed="${dealDay15 === iso}" aria-label="${iso} 공구 ${data.deals.filter(d => activeOn15(d, iso)).length}건"><span>${weekday15(iso)}</span><b>${JK.parseDate(iso).getDate()}</b><small>${data.deals.filter(d => activeOn15(d, iso)).length}건</small></button>`; }).join('')}</div>
    <div class="filters15"><label><span class="sr-only">카테고리</span><select id="cat15"><option value="">카테고리</option>${CATS.map(c => `<option ${filterCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label><span class="sr-only">공구 상태</span><select id="status15"><option value="">상태 전체</option>${Object.entries(statusNames).map(([k,v]) => `<option value="${k}" ${dealStatus15 === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><button type="button" data-mine15 aria-pressed="${!allAges}">내 개월만 ${!allAges ? '✓' : ''}</button><label><span class="sr-only">정렬</span><select id="sort15">${Object.entries({closing: '마감 빠른 순',new: '최신 순',saving: '할인 큰 순'}).map(([k,v]) => `<option value="${k}" ${sortOrder === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="selected15">${[[filterCat,'category'],[statusNames[dealStatus15],'status'],[dealDay15 && dayLabel15(dealDay15),'day'],[sellerFilter,'seller']].filter(x => x[0]).map(([v,k]) => `<button type="button" data-clear15="${k}" aria-label="${esc(v)} 필터 해제">${esc(v)} ×</button>`).join('')}</div>
    ${list.length ? grid ? `<div class="ig-grid">${list.map(d => dealTile(d)).join('')}</div>` : `<div class="dealrows15">${list.map(d => {
      const upcoming = d.openDate > date15(0), closing = d.closeDate === date15(0), status = upcoming ? 'D-' + JK.daysBetween(JK.parseDate(d.openDate),now()) : closing ? '오늘 마감' : '진행 중';
      const pct = JK.savings(d)?.pct;
      return `<article class="dealrow15"><button type="button" class="dealopen15" data-open="${esc(d.id)}">${photo(d)}<span class="dealcopy15"><span class="meta15"><span class="tag">${esc(d.category)}</span><span>${d.ad && d.ad !== '없음' ? '[광고]' : '셀러 공구'}</span></span><strong>${esc(d.product)}</strong><span class="dealbottom15"><span class="price15">공구가 <b>${won(d.price)}</b>${pct > 0 ? `<em>${pct}%</em>` : ''}</span><small title="${esc(d.seller)} · ${d.openDate}~${d.closeDate}">${esc(d.seller)} · ${JK.md(JK.parseDate(d.openDate))}~${JK.md(JK.parseDate(d.closeDate))}</small></span></span></button><div class="dealright15"><span class="${closing ? 'coral15' : upcoming ? '' : 'green15'}">${status}</span><button type="button" class="heart15" data-like="${esc(d.id)}" aria-label="${esc(d.product)} ${liked(d.id) ? '찜 취소' : '찜하기'}" aria-pressed="${liked(d.id)}">${liked(d.id) ? '♥' : '♡'}</button></div></article>`;
    }).join('')}</div>` : empty15('deal', '이 날은 공구가 없어요')}
    <p class="note">%는 인터넷 최저가 대비예요. 날짜·가격은 게시 전 다시 확인하세요. 이미지는 연출 예시예요.</p><button type="button" class="report15" data-tab="report">＋ 제보</button>`;
}
// 진짜 방송은 판매처 사진을 안 쓰므로 카테고리별 우리 그림(연출 이미지)으로
const LIVE_ART15 = { '기저귀·물티슈': 'assets/live/live-1.webp', '이유식·간식': 'assets/live/live-3.webp', '장난감': 'assets/live/live-5.webp', '옷·신발': 'assets/live/live-6.webp', '가구·용품': 'assets/live/live-9.webp' };
const catArt15 = (l) => LIVE_ART15[l.category] || 'assets/live/live-9.webp';
// 사장님 결정(2026-12-06): 진짜 방송은 플랫폼의 대표 사진을 복사하지 않고 원래 주소로 띄움 + 출처 표시. 못 불러오면 우리 그림
const liveSrc15 = (l) => /^https:\/\//.test(l.image || '') ? `사진: ${l.platform} 쇼핑라이브` : '연출 이미지';
function liveArt15(l) {
  if (!/^https:\/\//.test(l.image || '')) return art15(l.image || catArt15(l));
  return `<span class="art15"><span aria-hidden="true">🧸</span><img src="${esc(l.image)}" alt="${esc(l.title)} 방송 대표 사진" loading="lazy" referrerpolicy="no-referrer" data-fb="${esc(catArt15(l))}" onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';this.alt='연출 이미지'}else this.remove()"></span>`;
}
function liveMoney15(l) { return `<span class="price15"><em>${l.rate ? l.rate + '%' : ''}</em> 방송가 <b>${l.price ? won(l.price) : '방송에서 확인'}</b></span>`; }
// 상세 버튼: 큰 '방송 보러 가기' 하나 + 아래 같은 크기 세 칸(알림·캘린더·찜)
const ICON15 = { play: '<path d="M8 5.5v13l10.5-6.5z"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>' };
const icon15 = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON15[n]}</svg>`;
function liveActions15(l, phase) {
  const rem = liveReminder15(l.id), liked = liveLiked15(l.id), ended = phase === 'ended';
  return `<div class="liveacts15"><button type="button" class="livego15" data-live-visit="${esc(l.id)}">${icon15('play')}${phase === 'on' ? '지금 방송 보러 가기' : ended ? '방송 페이지 보기' : '방송 보러 가기'}<span aria-hidden="true">↗</span></button>
  <div class="livesub15">${ended ? '' : `<button type="button" data-live-remind="${esc(l.id)}" aria-pressed="${rem}">${icon15('bell')}<span>${rem ? '알림 예약됨' : '10분 전 알림'}</span></button>`}<button type="button" data-live-calendar="${esc(l.id)}">${icon15('cal')}<span>캘린더에 넣기</span></button><button type="button" data-live-like="${esc(l.id)}" aria-pressed="${liked}" aria-label="${esc(l.title)} ${liked ? '찜 취소' : '찜하기'}">${icon15('heart')}<span>${liked ? '찜했어요' : '찜하기'}</span></button></div></div>`;
}
// LIVE 배지(사장님 2026-12-06: 'LIVE', 유아틱 말고 전문적으로) — 그림 대신 글자라 작아도 또렷
const LIVEBADGE15 = (cls = '') => `<span class="livetag15 ${cls}" role="img" aria-label="방송 중"><i aria-hidden="true"></i>LIVE</span>`;
const ONAIR15 = LIVEBADGE15('livetag15--hero');
function liveHeart15(l) { return `<button type="button" class="heart15" data-live-like="${esc(l.id)}" aria-label="${esc(l.title)} ${liveLiked15(l.id) ? '찜 취소' : '찜하기'}" aria-pressed="${liveLiked15(l.id)}">${liveLiked15(l.id) ? '♥' : '♡'}</button>`; }
function liveList15(list) {
  const dates = [...new Set(list.map(l => l.start.slice(0,10)))].sort((a,b) => (a < date15(0)) - (b < date15(0)) || a.localeCompare(b));
  return dates.map(iso => `<section class="livegroup15"><h2>${dayLabel15(iso)} <small>${JK.md(JK.parseDate(iso))} ${weekday15(iso)}</small></h2>${list.filter(l => l.start.startsWith(iso)).sort((a,b) => a.start.localeCompare(b.start)).map(l => `<article class="liverow15 ${livePhase15(l) === 'ended' ? 'ended15' : ''}"><button type="button" class="liveopen15" data-live-open="${esc(l.id)}"><time>${l.start.slice(11,16)}${livePhase15(l) === 'on' ? LIVEBADGE15('livetag15--row') : ''}</time>${liveArt15(l)}<span class="livecopy15"><strong>${esc(l.title)}</strong><small>${esc(l.platform)} · ${esc(l.brand)}</small>${liveMoney15(l)}<small>${livePhase15(l) === 'ended' ? '방송 종료' : esc(l.benefit)}</small></span></button>${liveHeart15(l)}</article>`).join('')}</section>`).join('');
}
function renderLive15() {
  const byDate = (data.lives || []).filter(l => !liveDay15 || l.start.startsWith(liveDay15));
  const list = byDate.filter(l => !liveCategory15 || l.category === liveCategory15);
  const categories = [...new Set((data.lives || []).map(l => l.category))];
  const next = [...list].filter(l => livePhase15(l) !== 'ended').sort((a,b) => a.start.localeCompare(b.start))[0];
  $('tab-live').innerHTML = `<div class="head15"><h1>라방</h1><button type="button" data-live-alerts15 aria-label="라방 알림함">${bellSvg()}</button></div><p class="intro15">오늘·내일 육아 라이브 방송을 모아 봤어요</p>
    <div class="under15 scroll15" aria-label="방송 날짜"><button type="button" data-live-day="" aria-pressed="${!liveDay15}">전체</button>${Array.from({length: 7},(_,i) => `<button type="button" data-live-day="${date15(i)}" aria-pressed="${liveDay15 === date15(i)}">${dayLabel15(date15(i))}${i > 1 ? ' ' + weekday15(date15(i)) : ''}</button>`).join('')}</div>
    <div class="livecats15 scroll15" aria-label="방송 카테고리">${['',...categories].map(c => `<button type="button" data-live-cat="${c}" aria-pressed="${liveCategory15 === c}">${c || '전체'} <b>${byDate.filter(l => !c || l.category === c).length}</b></button>`).join('')}</div>
    ${next ? `<h2 class="next15">${livePhase15(next) === 'on' ? '지금 방송 중' : '다음 방송'}</h2><article class="livehero15"><button type="button" data-live-open="${next.id}" class="liveheroart15">${liveArt15(next)}${livePhase15(next) === 'on' ? ONAIR15 : `<span class="livebadge15">${dayLabel15(next.start.slice(0,10)) + ' ' + next.start.slice(11,16)}</span>`}<span class="artnote15">${esc(liveSrc15(next))}</span></button><div class="liveherocopy15"><small>${esc(next.platform)} · ${esc(next.brand)}</small><button type="button" class="herotitle15" data-live-open="${next.id}">${esc(next.title)}</button>${liveMoney15(next)}<div class="heroactions15">${livePhase15(next) === 'on' ? `<button type="button" class="herogo15" data-live-visit="${next.id}">${icon15('play')}지금 보러 가기</button>` : `<button type="button" data-live-remind="${next.id}" aria-pressed="${liveReminder15(next.id)}">${icon15('bell')}${liveReminder15(next.id) ? '알림 예약됨' : '10분 전 알림'}</button>`}${liveHeart15(next)}</div></div></article>` : ''}
    ${list.length ? liveList15(list) : empty15('live','이 날은 라방이 없어요')}<p class="note">${(data.lives || []).some((l) => l.url === '#') ? '모두 가상의 예시 방송이에요. 실제 구매로 연결되지 않아요.' : '네이버·카카오 쇼핑라이브 공개 일정에서 옮겼어요. 사진은 각 방송의 대표 사진이에요(없으면 연출 이미지). 시간·가격은 방송에서 다시 확인하세요. 사진·내용을 빼길 원하시면 제보로 알려 주세요.'}</p><button type="button" class="report15" data-tab="report" data-report-mode="live">＋ 라방 등록</button>`;
}
function renderMy15() {
  renderTools(); renderMore();
  $('tab-my').innerHTML = `<div class="head15"><h1>마이</h1></div><p class="intro15">담아 둔 공구와 육아 도우미를 한곳에</p><div class="mytiles15"><button type="button" data-tab="likes"><span>♡</span><b>찜한 공구 ${(state.likes || []).length}</b></button><button type="button" data-tab="liveLikes"><span>▻</span><b>찜한 라방 ${(state.liveLikes || []).length}</b></button><button type="button" data-alerts15><span>♧</span><b>키워드 알림</b></button></div><h2 class="myheading15">육아 도우미</h2><div id="myTools15"></div><h2 class="myheading15">내 정보와 설정</h2><div class="mysettings15"><button type="button" data-profile15>아기 프로필 바꾸기 <span>›</span></button><button type="button" data-tab="more">우리 동네 · 알림 · 설정 <span>›</span></button><button type="button" data-tab="report">공구 제보하기 <span>›</span></button><button type="button" data-live-alerts15>라방 알림함 <span>›</span></button></div>`;
  const tools = $('tab-tools').querySelector('.tools-grid');
  if (tools) $('myTools15').innerHTML = tools.outerHTML;
  else $('myTools15').innerHTML = '<button type="button" class="btn" data-tab="tools">육아 도우미 열기</button>';
}
function renderLiveLikes15() {
  const list = (data.lives || []).filter(l => liveLiked15(l.id));
  $('tab-liveLikes').innerHTML = `<button type="button" data-tab="my" class="back-link">← 마이</button><h1>찜한 라방 <small>${list.length}</small></h1>${list.length ? liveList15(list) : empty15('live','아직 찜한 라방이 없어요')}<button type="button" class="btn" data-tab="live">라방 둘러보기</button>`;
}
function openLive15(id) {
  const l = (data.lives || []).find(l => l.id === id); if (!l) return;
  const mins = Math.ceil((new Date(l.start) - new Date()) / 60000), phase = livePhase15(l);
  openUtility('라방 상세', `<div class="livedetail15">${liveArt15(l)}<p class="note">${l.url === '#' ? '연출 예시 · 실제 방송이 아니에요' : liveSrc15(l) + ' · 시간·가격은 방송에서 다시 확인하세요'}</p><p class="coral15">${phase === 'on' ? LIVEBADGE15() + ' 방송 중' : phase === 'ended' ? '방송 종료' : '방송 예정'} · ${dayLabel15(l.start.slice(0,10))} ${new Date(l.start).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})}${mins > 0 ? ' · ' + (mins < 60 ? mins + '분' : Math.ceil(mins / 60) + '시간') + ' 뒤' : ''}</p><h2>${esc(l.title)}</h2><p>${esc(l.platform)} · ${esc(l.brand)}</p>${liveMoney15(l)}<p>${esc(l.benefit)}</p>${liveActions15(l, phase)}<p class="note">알림은 이 브라우저 알림함에서 확인해요. 웹 푸시가 아니에요.</p></div>`);
  $('sheet').dataset.liveId = id;
}
function showLiveAlerts15() {
  const list = (data.lives || []).filter(l => liveReminder15(l.id));
  openUtility('라방 알림함', '<p class="note">이 폰에 예약돼요. 시작 10분 전부터 여기에서 확인해요.</p>' + (list.map(l => `<button type="button" class="reminder15" data-live-open="${l.id}"><strong>${esc(l.title)}</strong><span>${dayLabel15(l.start.slice(0,10))} ${l.start.slice(11,16)} · ${Date.now() >= new Date(l.start).getTime()-600000 ? livePhase15(l) === 'ended' ? '방송 종료' : '방송 확인할 시간이에요' : '알림 대기'}</span></button>`).join('') || '<p>예약한 라방이 없어요.</p>'));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-day15],[data-view15],[data-mine15],[data-clear15],[data-alerts15],[data-live-day],[data-live-cat],[data-live-open],[data-live-like],[data-live-remind],[data-live-calendar],[data-live-visit],[data-live-alerts15],[data-profile15]'); if (!b) return;
  if (b.hasAttribute('data-alerts15')) { showAlerts(); return; }
  if (b.hasAttribute('data-profile15')) { openProfileSheet(); return; }
  if (b.hasAttribute('data-live-alerts15')) { showLiveAlerts15(); return; }
  if (b.hasAttribute('data-day15')) dealDay15 = b.dataset.day15;
  if (b.dataset.view15) { state.dealView = b.dataset.view15; save(); }
  if (b.hasAttribute('data-mine15')) allAges = !allAges;
  if (b.dataset.clear15) { const k = b.dataset.clear15; if(k === 'category') filterCat = null; if(k === 'status') dealStatus15 = ''; if(k === 'day') dealDay15 = ''; if(k === 'seller') sellerFilter = null; if(k === 'mine') allAges = true; }
  if (b.hasAttribute('data-live-day')) { liveDay15 = b.dataset.liveDay; renderLive15(); return; }
  if (b.hasAttribute('data-live-cat')) { liveCategory15 = b.dataset.liveCat; renderLive15(); return; }
  if (b.dataset.liveOpen) { openLive15(b.dataset.liveOpen); return; }
  const id = b.dataset.liveLike || b.dataset.liveRemind || b.dataset.liveCalendar || b.dataset.liveVisit;
  if (id) {
    const l = (data.lives || []).find(l => l.id === id); if (!l) return;
    if (b.dataset.liveVisit) { if (l.url === '#') toast('예시 방송이에요. 실제 방송 링크는 준비 중이에요.'); else if (/^https?:\/\//.test(l.url)) window.open(l.url, '_blank', 'noopener,noreferrer'); return; }
    if (b.dataset.liveCalendar) {
      const stamp = (d) => d.toISOString().replace(/[-:]/g, '').slice(0,15) + 'Z';
      const escape = (s) => String(s).replace(/\\/g,'\\\\').replace(/[;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
      // shortcut: 기존 공구 캘린더는 종일 일정 전용, 시간 일정 공통화 때 이 생성기를 합칩니다.
      const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//jigeumkok//KO','BEGIN:VEVENT',`UID:${l.id}@jigeumkok`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(new Date(l.start))}`,`DTEND:${stamp(liveEnd15(l))}`,`SUMMARY:${escape(l.title)}`,`DESCRIPTION:${escape(l.platform + ' ' + l.brand + ' · ' + l.benefit)}`,'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY',`DESCRIPTION:${escape(l.title)}`,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); a.download = 'jigeumkok-live.ics'; a.click(); return;
    }
    const key = b.dataset.liveLike ? 'liveLikes' : 'liveReminders', values = new Set(state[key] || []), adding = !values.has(id);
    if (key === 'liveReminders' && adding && livePhase15(l) === 'ended') { toast('이미 끝난 방송이에요.'); return; }
    adding ? values.add(id) : values.delete(id); state[key] = [...values];
    const result = save(); toast(result.ok ? key === 'liveLikes' ? adding ? '라방을 찜했어요' : '찜을 풀었어요' : adding ? '이 폰 알림함에 예약했어요' : '알림 예약을 취소했어요' : '저장 공간이 부족해요. 브라우저 설정을 확인해 주세요.');
    if (tab === 'live') renderLive15(); if (tab === 'liveLikes') renderLiveLikes15(); if (tab === 'my') renderMy15();
    if (!$('sheet').hidden && $('sheet').dataset.liveId === id) openLive15(id);
    return;
  }
  renderDeals15();
});
document.addEventListener('change', (e) => {
  if (!['cat15','status15','sort15'].includes(e.target.id)) return;
  if (e.target.id === 'cat15') filterCat = e.target.value || null;
  if (e.target.id === 'status15') dealStatus15 = e.target.value;
  if (e.target.id === 'sort15') sortOrder = e.target.value;
  renderDeals15();
});

/* 예전 진입점은 유지하고 아래 탭만 새 구조로 배치합니다. */
(() => {
  const nav = document.getElementById('tabbar'), buttons = [...nav.children];
  const make = (name, label, path) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.tab = name; b.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}`; return b; };
  buttons[2].dataset.tab = 'my'; buttons[2].childNodes.forEach(n => { if(n.nodeType === Node.TEXT_NODE) n.textContent = '마이'; });
  nav.replaceChildren(buttons[0], make('deals','공구','M4 8h16v13H4ZM8 8V6a4 4 0 0 1 8 0v2'), make('live','라방','M3 6h18v15H3Zm5-4 4 4 4-4m-6 9 5 3-5 3Z'), buttons[1], buttons[2]);
  nav.setAttribute('aria-label','주 메뉴');
  document.querySelector('#tab-agenda h1')?.insertAdjacentHTML('afterend','<button type="button" class="back-link" data-tab="deals">← 공구 리스트</button>');
  let returnFocus;
  const sheet = document.getElementById('sheet');
  let wasHidden = sheet.hidden;
  new MutationObserver(records => {
    if (!records.some(r => r.attributeName === 'hidden')) return;
    if (!sheet.hidden) { if (wasHidden) returnFocus = document.activeElement; sheet.querySelector('[role=dialog]').setAttribute('aria-label','상세 및 안내'); if (wasHidden || !sheet.contains(document.activeElement)) document.getElementById('sheetClose').focus(); }
    else if (!wasHidden) { delete sheet.dataset.liveId; (returnFocus?.isConnected && returnFocus !== document.body ? returnFocus : document.querySelector('.tabbar [aria-current=page]'))?.focus(); }
    wasHidden = sheet.hidden;
  }).observe(sheet,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('keydown', e => {
    if (sheet.hidden || e.key !== 'Tab') return;
    const nodes = [...sheet.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex="0"]')].filter(n => n.getClientRects().length && !n.disabled);
    const first = nodes[0], last = nodes[nodes.length-1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
  document.addEventListener('DOMContentLoaded',() => {
    document.getElementById('searchBtn').insertAdjacentHTML('beforebegin','<button type="button" class="icon-btn" id="likesBtn15" data-tab="likes" aria-label="찜한 공구">♡</button>');
    const oldAlerts = showAlerts;
    showAlerts = function() { oldAlerts(); document.querySelector('.alerts-view').insertAdjacentHTML('afterbegin',`<section><h3>라방 알림</h3><button type="button" class="utility-link" data-live-alerts15>예약한 라방 ${(state.liveReminders || []).length}개 확인</button></section>`); };
    document.getElementById('alertsBtn').onclick = () => showAlerts();
  });
})();
