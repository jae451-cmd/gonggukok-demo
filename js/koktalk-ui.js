/* 콕톡 화면: 데이터 접근은 window.KOKTALK 약속만 사용한다. */
(() => {
  let board = 'all', sort = 'new', me = null, posts = [], next = null, request = 0, busy = false;
  let draft = null, activity = 'posts', searchRequest = 0, photoBusy = false;
  let returnFocus, rulesBack = null;
  const dialog = document.createElement('dialog');
  dialog.className = 'kt-sheet';
  dialog.setAttribute('aria-labelledby', 'ktTitle');
  document.body.append(dialog);
  const chat = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/></svg>';
  const empathy = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4-7c2 0 2 2 1 6h5a2 2 0 0 1 2 2l-2 8H8ZM3 10h5v10H3Z"/></svg>';
  const labels = () => ({ all: '전체', band: `${BANDS.find((b) => b.id === me?.band)?.label || myBand().label} 맘`, review: '공구 후기', wanted: '공구 찾아요', question: '질문', free: '자유', local: '우리 동네' });
  const icons = { all: '💬', band: '🌱', review: '🛍️', wanted: '🔎', question: '💡', free: '☕', local: '🏡' };
  function art(kind, cls = '') { return `<span class="kt-art ${cls}" aria-hidden="true"><span>${icons[kind] || ({ welcome: '💬', empty: '🌱', hot: '🔥' })[kind] || '💬'}</span><img src="assets/koktalk/${['welcome', 'empty', 'hot'].includes(kind) ? kind : 'board-' + kind}.webp" alt="" onerror="this.remove()"></span>`; }
  function imageUrl(src) { return /^(assets\/|data:image\/(jpeg|webp);base64,|https:\/\/)/.test(src || '') ? src : ''; }
  const titleOf = (p) => p.title || p.body.slice(0, 40);
  function thumb(p) { const src = imageUrl(p.images?.[0]) || imageUrl(dealById(p.dealId)?.image); return src ? `<span class="kt-thumb"><img src="${esc(src)}" alt="" onerror="this.remove()"><span>${icons[p.board] || '💬'}</span></span>` : art(p.board, 'kt-thumb'); }
  function row(p, hot = false) { return `<button type="button" class="${hot ? 'kt-hot-card' : 'kt-row'}" data-kt="detail" data-id="${esc(p.id)}"><span class="kt-row-copy"><span class="kt-tag">${esc(labels()[p.board] || p.board)}</span><strong>${esc(titleOf(p))}</strong>${hot ? '' : `<span class="kt-excerpt">${esc(p.body)}</span>`}<small>${hot ? '' : `${esc(p.nickname)} · ${esc(BANDS.find((b) => b.id === p.band)?.label || '개월 미설정')} · ${esc(ago(p.createdAt))}<br>`}조회 ${Number(p.viewCount) || 0}　♥ ${Number(p.likeCount) || 0}　💬 ${Number(p.commentCount) || 0}</small></span>${thumb(p)}</button>`; }
  function matches(value) {
    const words = String(value).replace(/\[예시\]|[?!.,]/g, ' ').split(/\s+/).filter((w) => w.length >= 2);
    const found = new Map();
    words.forEach((w) => JK.searchDeals(data.deals, w, now()).filter(({ d }) => JK.parseDate(d.openDate) <= now()).forEach(({ d }) => found.set(String(d.id), d)));
    return [...found.values()];
  }
  function dealCards(deals) { return deals.map((d) => `<button type="button" class="kt-deal" data-kt="deal" data-id="${esc(d.id)}"><img src="${esc(imageUrl(d.image))}" alt=""><span><b>${esc(d.product)}</b><small>${Number(d.price).toLocaleString()}원 · ${JK.daysBetween(JK.parseDate(d.closeDate), now()) < 0 ? '마감' : 'D-' + JK.daysBetween(JK.parseDate(d.closeDate), now())}</small></span></button>`).join(''); }
  function wanted(p) { const deals = matches(p.title + ' ' + p.body); return `<aside class="kt-matches"><h3>${deals.length ? `지금 열린 공구 ${deals.length}개` : '찾는 공구를 기다리고 있나요?'}</h3>${deals.length ? dealCards(deals) : `<form id="ktKeyword"><label class="field"><span>알림 받을 상품 단어</span><input name="keyword" maxlength="20" value="${esc((p.title || p.body).replace('[예시]', '').trim().split(/\s+/)[0])}" required></label><button class="btn" type="submit">이 공구 열리면 알려 주세요</button><p class="note">이 폰의 알림함에 모아 드려요.</p></form>`}</aside>`; }
  const action = (name, text, cls = '') => `<button type="button" class="${cls}" data-kt="${name}">${text}</button>`;
  const text = (body) => esc(body).replace(/\r?\n/g, '<br>');
  const medical = (body) => /열[이은도]?\s?(나|났|올|있)|고열|미열|해열|체온|3[5-9](\.\d)?\s?도|경련|약을|약\s*먹|토했|토해|구토|발진|아파|아프|설사|기침|진단|처방/.test(body) ? '<p class="kt-medical">아이 상태는 소아청소년과 전문의와 상담하세요</p>' : '';
  function ago(date) { const n = Math.max(0, Math.floor((Date.now() - new Date(date)) / 60000)); return n < 1 ? '방금 전' : n < 60 ? `${n}분 전` : n < 1440 ? `${Math.floor(n / 60)}시간 전` : `${Math.floor(n / 1440)}일 전`; }
  function author(p) {
    const b = BANDS.find((b) => b.id === p.band);
    return `<div class="kt-author"><span class="kt-avatar" aria-hidden="true">${esc(p.nickname?.[0] || '콕')}</span><div><b>${esc(p.nickname)}</b><span class="age-badge">${esc(b?.label || '개월 미설정')}</span><small>${esc(ago(p.createdAt))}</small></div><button type="button" data-kt="menu" data-id="${esc(p.id)}" data-comment="${p.postId ? esc(p.postId) : ''}" aria-label="${esc(p.nickname)} ${p.postId ? '댓글' : '글'} 메뉴">⋯</button></div>`;
  }
  function sheet(title, html) {
    if (!dialog.open) returnFocus = document.activeElement;
    dialog.innerHTML = `<header><h2 id="ktTitle">${title}</h2>${action('close', '×', 'kt-close')}</header>${html}`;
    dialog.querySelector('.kt-close').setAttribute('aria-label', '닫기');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('input:not([type=checkbox]),textarea,select,button').focus();
  }
  function close() { if (rulesBack) { dialog.replaceChildren(...rulesBack); rulesBack = null; dialog.querySelector('button')?.focus(); return; } dialog.close(); if (returnFocus?.isConnected) returnFocus.focus(); else document.querySelector('[data-tab="koktalk"]')?.focus(); }
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  const rules = '<ol class="kt-rules"><li><b>서로를 존중해요</b><p>다른 경험과 생각도 다정하게 들어 주세요.</p></li><li><b>진단·처방을 대신하지 않아요</b><p>건강이 걱정되면 병원 상담을 권해 주세요.</p></li><li><b>광고·판매·공구 홍보는 올리지 않아요</b><p>공구 소식은 더보기의 공구 제보로 알려 주세요.</p></li><li><b>개인정보를 지켜요</b><p>전화번호·주소·아이 얼굴을 올리지 마세요.</p></li><li><b>신고한 글은 확인해요</b><p>서로 다른 이용자의 신고 3번이면 글이 자동으로 가려지고 운영자가 확인해요.</p></li></ol>';
  const hints = '<div class="kt-hints"><p>서로 존중하며 경험을 나눠요.</p><p>진단·처방, 광고·판매 글은 올리지 않아요.</p><p>아이 이름·전화번호·주소를 적지 마세요.</p></div>';
  const modeNote = () => window.KOKTALK.mode === 'demo' ? '<p class="kt-demo">예시 공간 · 실제 카카오 연결 없이 이 브라우저에만 저장돼요</p>' : '';
  async function render() {
    const token = ++request, root = $('koktalkRoot');
    root.innerHTML = '<p role="status">콕톡을 불러오고 있어요…</p>';
    try {
      await window.KOKTALK_READY;
      me = await window.KOKTALK.session();
      if (token !== request || tab !== 'koktalk') return;
      if (!me) {
        root.innerHTML = `<div class="kt-welcome">${art('welcome', 'kt-scene')}<h2>같은 시기를 지나는<br>우리의 이야기</h2><p>작은 질문도, 평범한 하루도.<br>비슷한 개월의 이웃과 가볍게 나눠요.</p><p class="kt-privacy">닉네임만 보여요.<br>아기 이름·사진은 올라가지 않아요.</p>${modeNote()}<label class="agree kt-age"><input type="checkbox" id="ktAge"> 만 14세 이상이에요</label><button class="btn kt-kakao" data-kt="signin" disabled>카카오로 시작하기</button>${action('rules', '함께 지킬 운영 규칙', 'link-btn')}</div>`;
        return;
      }
      if (!me.nickname) { root.innerHTML = '<p>콕톡에서 쓸 닉네임을 정해 주세요.</p>' + action('profile', '닉네임 정하기', 'btn'); profile(); return; }
      const [result, hot, notices] = await Promise.all([window.KOKTALK.listPosts({ board, band: me.band, sort }), window.KOKTALK.hotPosts(), window.KOKTALK.notices()]);
      if (token !== request || tab !== 'koktalk') return;
      posts = result.posts.filter((p) => !p.hidden); next = result.next;
      root.innerHTML = `<div class="kt-top"><h1>콕톡<span>오늘도, 함께 키워요</span></h1><button data-kt="account" aria-label="내 활동">${chat}</button><button data-kt="alerts" aria-label="키워드 알림">${bellSvg()}</button></div>${action('search', '⌕　글·댓글·닉네임 검색', 'kt-search-open')}<div class="kt-chips" aria-label="게시판">${Object.entries(labels()).map(([id, label]) => `<button type="button" data-kt="board" data-board="${id}" aria-pressed="${board === id}">${id === 'all' ? '<span aria-hidden="true">💬</span>' : art(id)}${esc(label)}</button>`).join('')}</div>${notices.slice(0, 1).map((p) => `<button class="kt-notice" data-kt="detail" data-id="${esc(p.id)}">📌 <b>공지</b><span>${esc(titleOf(p))}</span> ›</button>`).join('')}<section class="kt-hot"><h2>${art('hot')}지금 많이 보는 글</h2><div class="kt-hot-track">${hot.map((p) => row(p, true)).join('')}</div></section><div class="kt-sort"><h2>${esc(labels()[board])}</h2><div role="group" aria-label="글 정렬">${['new', 'hot'].map((s) => `<button data-kt="sort" data-sort="${s}" aria-pressed="${sort === s}">${s === 'new' ? '최신순' : '인기순'}</button>`).join('')}</div></div><div id="ktPosts">${cards()}</div>${next ? action('next', '이전 글 더 보기', 'btn btn--ghost') : ''}${window.KOKTALK.mode === 'demo' ? '<p class="kt-mode">예시 공간 · 이 브라우저에 저장돼요</p>' : ''}${action('write', '✏️ 글쓰기', 'kt-write')}`;
    } catch (e) { if (token !== request) return; root.innerHTML = '<p>콕톡을 불러오지 못했어요.</p>' + action('retry', '다시 시도', 'btn'); toast(e.message); }
  }
  function cards() {
    return posts.length ? posts.map((p) => row(p)).join('') : `<div class="kt-empty">${art('empty', 'kt-scene')}<h2>첫 글을 남겨 보세요</h2><p>사소한 이야기도 반가워요.<br>이곳의 첫 이웃이 되어 주세요.</p>${action('write', '첫 이야기 쓰기', 'btn')}</div>`;
  }
  function profile() {
    sheet('닉네임 정하기', `<p>이웃에게 보여 줄 이름이에요.<br>아기 이름 대신 나만의 닉네임을 써 주세요.</p><form id="ktProfile"><label class="field"><span>닉네임 · 2~10자</span><input name="nickname" minlength="2" maxlength="10" required value="${esc(me?.nickname || '')}" autocomplete="off"></label><label class="field"><span>내 개월</span><select name="band">${BANDS.map((b) => `<option value="${esc(b.id)}" ${b.id === (me?.band || myBand().id) ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}</select></label><p id="ktNickError" class="form-err" role="status"></p><button class="btn" type="submit">닉네임 저장하기</button></form>`);
  }
  async function detail(id, view = true) {
    const p = await window.KOKTALK.getPost(id, { view }), comments = (await window.KOKTALK.listComments(id)).filter((c) => !c.hidden);
    sheet('이야기 나누기', `${p.board === 'wanted' ? wanted(p) : ''}<article class="kt-detail"><span class="kt-tag">${esc(labels()[p.board])}</span><h2 class="kt-post-title">${esc(titleOf(p))}</h2>${author(p)}<p class="kt-mode">조회 ${Number(p.viewCount) || 0}</p><div class="kt-photos">${(p.images || []).map((src) => imageUrl(src) ? `<button type="button" data-kt="photo" data-src="${esc(imageUrl(src))}" data-id="${esc(id)}"><img src="${esc(imageUrl(src))}" alt="첨부 사진 크게 보기"></button>` : '').join('')}</div>${medical(p.title + ' ' + p.body)}<div class="kt-body">${text(p.body)}</div>${p.dealId && dealById(p.dealId) ? `<h3>연결된 공구</h3>${dealCards([dealById(p.dealId)])}` : ''}<button class="kt-like" data-kt="like" data-id="${esc(id)}" aria-pressed="${p.likedByMe}">${empathy}공감 <span>${Number(p.likeCount) || 0}</span><i class="kt-sparks" aria-hidden="true">•</i></button></article><h3 class="kt-comment-title">댓글 ${comments.length}</h3><div class="kt-comments">${comments.map((c) => `<article>${author(c)}${medical(c.body)}<p>${text(c.body)}</p></article>`).join('') || '<p class="note">첫 댓글로 마음을 나눠 주세요.</p>'}</div><form id="ktComment" class="kt-comment-dock" data-id="${esc(id)}"><label for="ktCommentBody" class="sr-only">댓글 · 최대 500자</label><textarea id="ktCommentBody" name="body" maxlength="500" rows="1" placeholder="다정한 댓글을 남겨 주세요" required></textarea><button type="submit">등록</button></form>`);
  }
  function write() {
    draft = { board: board === 'all' ? 'wanted' : board, title: '', body: '', images: [], dealId: null };
    chooseBoard();
  }
  function chooseBoard() { sheet('어떤 이야기를 나눌까요?', `<p class="kt-step">1 / 3 · 게시판 고르기</p><div class="kt-board-grid">${['wanted', 'review', 'question', 'free', 'local', 'band'].map((id) => `<button data-kt="compose" data-board="${id}">${art(id)}<b>${esc(labels()[id])}</b></button>`).join('')}</div>`); }
  function captureDraft() { const f = $('ktWrite'); if (f) { draft.title = f.elements.title.value; draft.body = f.elements.body.value; } }
  function compose() {
    sheet('이야기를 적어 주세요', `<p class="kt-step">2 / 3 · ${esc(labels()[draft.board])}</p>${action('choose-board', '‹ 게시판 바꾸기', 'link-btn')}<form id="ktWrite">${['wanted', 'review'].includes(draft.board) ? action('link-deal', draft.dealId ? '연결 공구 바꾸기' : '🛍️ 공구 연결하기', 'kt-link-deal') : ''}<div id="ktLinked">${draft.dealId ? `<p>${esc(dealById(draft.dealId)?.product || '')} ${action('unlink', '연결 해제', 'link-btn')}</p>` : ''}</div><label class="field"><span>제목 · 2~40자</span><input name="title" id="ktWriteTitle" minlength="2" maxlength="40" placeholder="무엇이 궁금한가요?" value="${esc(draft.title)}" required></label><div id="ktComposeMatches" aria-live="polite"></div><label class="field"><span>내용 · 최대 1000자</span><textarea id="ktWriteBody" name="body" maxlength="1000" rows="5" placeholder="오늘의 작은 이야기를 들려주세요" required>${esc(draft.body)}</textarea></label><p class="kt-count" id="ktCount">${1000 - draft.body.length}자 남음</p><label class="kt-photo-add">📷 사진 추가 (${draft.images.length}/3)<input type="file" id="ktPhotoInput" accept="image/jpeg,image/png,image/webp" multiple ${draft.images.length === 3 ? 'disabled' : ''}></label><p class="note">아이 얼굴·주소가 보이지 않게 해 주세요.</p><div class="kt-draft-photos">${draft.images.map((src, i) => `<div><img src="${esc(src)}" alt="선택한 사진 ${i + 1}"><button type="button" data-kt="remove-photo" data-index="${i}" aria-label="사진 ${i + 1} 빼기">×</button></div>`).join('')}</div>${!['wanted', 'review'].includes(draft.board) ? action('link-deal', '🛍️ 공구 연결하기', 'kt-link-deal') : ''}${hints}${action('rules', '운영 규칙 보기', 'link-btn')}<button class="btn" type="submit">다음 · 올리기 전 확인</button></form>`);
    composeMatches();
  }
  function composeMatches() { const el = $('ktComposeMatches'); if (!el || draft.board !== 'wanted') return; const deals = matches($('ktWriteTitle').value); el.innerHTML = deals.length ? `<aside class="kt-matches"><b>이미 열린 공구가 있어요</b>${dealCards(deals.slice(0, 3))}</aside>` : ''; }
  function reviewDraft() { sheet('올리기 전 확인', `<p class="kt-step">3 / 3 · ${esc(labels()[draft.board])}</p><h2 class="kt-post-title">${esc(draft.title)}</h2><div class="kt-photos">${draft.images.map((src) => `<img src="${esc(src)}" alt="첨부할 사진">`).join('')}</div><p class="kt-body">${text(draft.body)}</p>${draft.dealId ? dealCards([dealById(draft.dealId)]) : ''}${medical(draft.title + ' ' + draft.body)}${hints}${action('publish', '올리기', 'btn')}${action('edit-draft', '이어서 수정하기', 'link-btn')}`); }
  function linkDeals() { captureDraft(); sheet('공구 연결하기', `<label class="field"><span>지금 공구에서 검색</span><input id="ktDealSearch" placeholder="예: 식판, 기저귀"></label><div id="ktDealResults"></div>${action('edit-draft', '글쓰기로 돌아가기', 'link-btn')}`); drawDealResults(''); }
  function drawDealResults(q) { const deals = q.trim() ? JK.searchDeals(data.deals, q, now()).map(({ d }) => d) : data.deals.filter((d) => JK.dealStatus(d, now())); $('ktDealResults').innerHTML = deals.slice(0, 20).map((d) => `<button class="kt-deal" data-kt="select-deal" data-id="${esc(d.id)}"><img src="${esc(imageUrl(d.image))}" alt=""><span>${esc(d.product)}<small>연결하기</small></span></button>`).join('') || '<p>맞는 공구가 아직 없어요.</p>'; }
  async function account() { const items = await window.KOKTALK.myActivity(activity); sheet('내 활동', `<p class="kt-account"><b>${esc(me.nickname)}</b> <span class="age-badge">${esc(BANDS.find((b) => b.id === me.band)?.label || '')}</span></p><div class="kt-activity-tabs" role="group" aria-label="내 활동">${[['posts', '내가 쓴 글'], ['comments', '댓글 단 글'], ['likes', '공감한 글']].map(([id, label]) => `<button data-kt="activity" data-kind="${id}" aria-pressed="${id === activity}">${label}</button>`).join('')}</div>${items.map((p) => row(p)).join('') || `<div class="kt-empty">${art('empty', 'kt-scene')}<p>아직 기록이 없어요.</p></div>`}<div class="kt-menu">${action('profile', '닉네임·개월 바꾸기')}${action('signout', '로그아웃')}${action('withdraw', '콕톡 탈퇴하기')}</div>`); }
  function search() { let recent = []; try { recent = JSON.parse(localStorage.getItem('jk.kt.search') || '[]'); } catch {} sheet('콕톡 검색', `<form id="ktSearch"><label class="sr-only" for="ktSearchInput">글·댓글·닉네임 검색</label><div class="kt-search-form"><input id="ktSearchInput" maxlength="80" placeholder="글·댓글·닉네임 검색"><button type="submit">검색</button></div></form><h3>최근 검색어</h3><div class="kt-recent">${recent.map((q) => `<button data-kt="recent" data-query="${esc(q)}">${esc(q)}</button>`).join('') || '<p class="note">검색한 단어가 여기에 보여요.</p>'}</div><div id="ktSearchResults" aria-live="polite"></div>`); }
  async function searchResults(q, remember = false) { const token = ++searchRequest; if (remember && q.trim()) { try { const old = JSON.parse(localStorage.getItem('jk.kt.search') || '[]'); localStorage.setItem('jk.kt.search', JSON.stringify([q.trim(), ...old.filter((v) => v !== q.trim())].slice(0, 6))); } catch { toast('최근 검색어를 저장하지 못했어요.'); } } const result = await window.KOKTALK.listPosts({ q }); if (token !== searchRequest || !$('ktSearchResults')) return; $('ktSearchResults').innerHTML = `<h3>검색 결과</h3>${result.posts.map((p) => row(p)).join('') || `<div class="kt-empty">${art('empty', 'kt-scene')}<p>맞는 이야기가 없어요.</p></div>`}${result.next ? '<p class="note">최근 결과 12개예요. 단어를 더해 좁혀 주세요.</p>' : ''}`; }
  async function shrink(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15000000) throw new Error('15MB 이하 JPG·PNG·WebP 사진을 골라 주세요.');
    const bitmap = await createImageBitmap(file), scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    const src = canvas.toDataURL('image/jpeg', .72); if (src.length > 500000) throw new Error('사진이 커요. 더 작은 사진을 골라 주세요.'); return src;
  }
  function menu(p) {
    sheet(p.postId ? '댓글 메뉴' : '글 메뉴', `<div class="kt-menu">${p.mine ? `<button data-kt="delete" data-id="${esc(p.id)}" data-comment="${p.postId ? esc(p.postId) : ''}">내 ${p.postId ? '댓글' : '글'} 삭제하기</button>` : `<button data-kt="report" data-id="${esc(p.id)}" data-comment="${p.postId ? esc(p.postId) : ''}">신고하기</button><button data-kt="block-confirm" data-user="${esc(p.userId)}">이 사람 글 안 보기</button>`}</div>`);
  }
  function privacy() {
    sheet('개인정보 처리방침', '<p class="kt-demo">검토 전 초안 · 시행일 준비 중</p><div class="kt-policy"><h3>이 폰에만 남는 정보</h3><p>아기 이름·사진·생일, 관심·동네·찜, 소모품·이유식·알림·오늘 체크 기록은 서버로 보내지 않아요. 더보기에서 이 폰의 정보를 지울 수 있어요.</p><h3>콕톡을 이용하면</h3><p>카카오 계정 식별 번호, 카카오 닉네임·프로필 사진 주소(로그인 때 함께 전달, 사진은 선택 동의, 화면엔 안 씀), 지금콕 닉네임·고른 개월, 글·댓글·공감·신고·차단 기록을 커뮤니티 제공과 운영을 위해 보관해요. 글·댓글은 지우거나 탈퇴할 때까지, 그 밖의 기록은 탈퇴할 때까지 보관해요. 카카오 이메일·전화번호는 받지 않아요.</p><h3>처리 업체와 제공</h3><p>Supabase Inc.(미국)가 서울 리전에서 데이터 저장·로그인을 처리하고, 카카오가 로그인을 제공해요. 국외 이전 여부 검토와 접속 기록 보관 기간은 준비 중이에요. 법령상 요청 외에는 제3자·광고 회사에 정보를 주지 않아요.</p><h3>내 정보 관리</h3><p>글·댓글을 직접 삭제하거나 콕톡 내 정보에서 탈퇴할 수 있어요. 탈퇴하면 프로필·글·댓글·공감·신고·차단 기록이 함께 지워져요. 만 14세 이상만 이용할 수 있어요.</p><h3>문의와 변경 안내</h3><p>열람·정정·삭제 연락처, 개인정보 보호 책임자 이름·이메일은 준비 중이에요. 방침이 바뀌면 앱 공지로 알려요.</p></div>');
  }
  document.addEventListener('change', async (e) => {
    if (e.target.id === 'ktAge') $('koktalkRoot').querySelector('[data-kt="signin"]').disabled = !e.target.checked;
    if (e.target.id === 'ktPhotoInput') {
      captureDraft(); const current = draft, files = [...e.target.files];
      if (files.length + draft.images.length > 3) { toast('사진은 최대 3장이에요.'); e.target.value = ''; return; }
      photoBusy = true;
      try { const images = await Promise.all(files.map(shrink)); if (current === draft) { draft.images.push(...images); compose(); } }
      catch (err) { toast(err.message); } finally { photoBusy = false; }
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'ktWriteBody') $('ktCount').textContent = `${1000 - e.target.value.length}자 남음`;
    if (e.target.id === 'ktWriteTitle') composeMatches();
    if (e.target.id === 'ktDealSearch') drawDealResults(e.target.value);
    if (e.target.id === 'ktSearchInput') searchResults(e.target.value).catch((err) => toast(err.message));
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-kt]'); if (!b || b.disabled || busy) return;
    try {
      const a = b.dataset.kt, id = b.dataset.id;
      if (a === 'close' && rulesBack) { dialog.replaceChildren(...rulesBack); rulesBack = null; dialog.querySelector('button')?.focus(); }
      else if (a === 'close') close();
      else if (a === 'rules') { if (dialog.open) rulesBack = [...dialog.childNodes]; sheet('함께 지킬 운영 규칙', rules + action('back', '돌아가기', 'btn')); }
      else if (a === 'privacy') privacy();
      else if (a === 'back') { if (rulesBack) { dialog.replaceChildren(...rulesBack); rulesBack = null; dialog.querySelector('button')?.focus(); } else close(); }
      else if (a === 'signin') { busy = true; await window.KOKTALK.signIn(); await render(); }
      else if (a === 'profile') profile();
      else if (a === 'search') search();
      else if (a === 'recent') { $('ktSearchInput').value = b.dataset.query; await searchResults(b.dataset.query, true); }
      else if (a === 'sort') { sort = b.dataset.sort; await render(); }
      else if (a === 'alerts') { close(); showAlerts(); }
      else if (a === 'activity') { activity = b.dataset.kind; await account(); }
      else if (a === 'compose') { draft.board = b.dataset.board; compose(); }
      else if (a === 'choose-board') { captureDraft(); chooseBoard(); }
      else if (a === 'edit-draft') compose();
      else if (a === 'link-deal') linkDeals();
      else if (a === 'unlink') { captureDraft(); draft.dealId = null; compose(); }
      else if (a === 'select-deal') { draft.dealId = id; compose(); }
      else if (a === 'remove-photo') { captureDraft(); draft.images.splice(Number(b.dataset.index), 1); compose(); }
      else if (a === 'publish') { busy = true; b.disabled = true; try { const p = await window.KOKTALK.createPost(draft); board = draft.board; draft = null; await render(); await detail(p.id); vibrateConfirm(); } catch (err) { b.disabled = false; throw err; } }
      else if (a === 'deal') { close(); openSheet(id); }
      else if (a === 'photo') { sheet('첨부 사진', `<img class="kt-full-photo" src="${esc(imageUrl(b.dataset.src))}" alt="확대한 첨부 사진"><button class="btn" data-kt="photo-back" data-id="${esc(id)}">글로 돌아가기</button>`); }
      else if (a === 'photo-back') await detail(id, false);
      else if (a === 'board') { board = b.dataset.board; await render(); }
      else if (a === 'retry') await render();
      else if (a === 'write') write();
      else if (a === 'detail') await detail(id);
      else if (a === 'next') { const r = await window.KOKTALK.listPosts({ board, band: me.band, sort, before: next }); posts.push(...r.posts.filter((p) => !p.hidden)); next = r.next; $('ktPosts').innerHTML = cards(); if (!next) b.remove(); }
      else if (a === 'like') { busy = true; const r = await window.KOKTALK.toggleLike(id); b.setAttribute('aria-pressed', String(r.liked)); b.querySelector('span').textContent = r.likeCount; if (r.liked) { react(b, 'kt-pop'); vibrateConfirm(); } if (tab === 'koktalk') await render(); }
      else if (a === 'menu') { const p = b.dataset.comment ? (await window.KOKTALK.listComments(b.dataset.comment)).find((c) => c.id === id) : await window.KOKTALK.getPost(id, { view: false }); if (p) menu(p); }
      else if (a === 'report') sheet('신고하기', `<p>신고 이유를 골라 주세요. 운영자가 확인해요.</p><form id="ktReport" data-id="${esc(id)}" data-comment="${esc(b.dataset.comment)}"><label class="field"><span>신고 이유</span><select name="reason"><option value="spam">광고·판매·도배</option><option value="abuse">비방·욕설</option><option value="privacy">개인정보 노출</option><option value="medical">의료 진단·처방</option><option value="etc">기타</option></select></label><button class="btn" type="submit">신고 접수하기</button></form>`);
      else if (a === 'block-confirm') sheet('이 사람 글 안 보기', `<p>이 사람이 쓴 글과 댓글을 숨길까요?</p><button class="btn" data-kt="block" data-user="${esc(b.dataset.user)}">숨기기</button>`);
      else if (a === 'block') { busy = true; await window.KOKTALK.block(b.dataset.user); close(); await render(); toast('이 사람의 글과 댓글을 숨겼어요.'); }
      else if (a === 'delete') sheet('삭제할까요?', `<p>삭제한 ${b.dataset.comment ? '댓글' : '글'}은 되돌릴 수 없어요.</p><button class="btn" data-kt="delete-confirm" data-id="${esc(id)}" data-comment="${esc(b.dataset.comment)}">삭제하기</button>`);
      else if (a === 'delete-confirm') { busy = true; if (b.dataset.comment) { await window.KOKTALK.deleteComment(id); await detail(b.dataset.comment); } else { await window.KOKTALK.deletePost(id); close(); } await render(); toast('삭제했어요.'); }
      else if (a === 'account') await account();
      else if (a === 'signout') { busy = true; await window.KOKTALK.signOut(); close(); await render(); }
      else if (a === 'withdraw') sheet('콕톡에서 탈퇴할까요?', `<p>닉네임과 쓴 글·댓글·공감·신고·차단 기록이 모두 삭제돼요. 되돌릴 수 없어요.</p>${action('withdraw-confirm', '모두 삭제하고 탈퇴하기', 'btn')}${action('account', '돌아가기', 'link-btn')}`);
      else if (a === 'withdraw-confirm') { busy = true; await window.KOKTALK.deleteAccount(); close(); await render(); toast('콕톡에서 탈퇴했어요.'); }
    } catch (err) { toast(err.message); } finally { busy = false; }
  });
  document.addEventListener('submit', async (e) => {
    const f = e.target; if (!['ktProfile', 'ktWrite', 'ktComment', 'ktReport', 'ktSearch', 'ktKeyword'].includes(f.id)) return;
    e.preventDefault(); if (busy) return;
    if (f.id === 'ktSearch') { await searchResults($('ktSearchInput').value, true).catch((err) => toast(err.message)); return; }
    if (f.id === 'ktKeyword') { const kw = cleanKeyword(f.elements.keyword.value); if (!(state.keywords || []).includes(kw)) toggleKeyword(kw); else toast('이미 알림 받는 단어예요.'); return; }
    if (f.id === 'ktWrite') { if (photoBusy) { toast('사진을 준비하고 있어요. 잠시 기다려 주세요.'); return; } captureDraft(); draft.title = draft.title.trim(); draft.body = draft.body.trim(); if (draft.title.length < 2 || !draft.body) { toast('제목은 2~40자, 내용은 1~1000자로 적어 주세요.'); return; } reviewDraft(); return; }
    const submit = f.querySelector('[type=submit]');
    try {
      if (f.id === 'ktProfile') {
        const nick = f.elements.nickname.value.trim();
        if (state.baby?.name && nick === state.baby.name && f.dataset.warned !== nick) { f.dataset.warned = nick; $('ktNickError').textContent = '아기 이름과 같아요. 다른 닉네임을 권해요. 그대로 쓰려면 한 번 더 저장해 주세요.'; return; }
      }
      busy = true; submit.disabled = true;
      if (f.id === 'ktProfile') { await window.KOKTALK.setProfile({ nickname: f.elements.nickname.value.trim(), band: f.elements.band.value }); close(); await render(); }
      else if (f.id === 'ktComment') { await window.KOKTALK.addComment(f.dataset.id, f.elements.body.value); await detail(f.dataset.id, false); await render(); vibrateConfirm(); }
      else { await window.KOKTALK.report({ ...(f.dataset.comment ? { commentId: f.dataset.id } : { postId: f.dataset.id }), reason: f.elements.reason.value }); close(); await render(); toast('신고를 접수했어요.'); }
    } catch (err) { toast(err.message); if (f.id === 'ktProfile') $('ktNickError').textContent = err.message; }
    finally { busy = false; submit.disabled = false; }
  });
  window.renderKoktalk = render;
  // 카카오 인증 후 돌아오는 주소에서도 닉네임 없는 세션을 먼저 처리한다.
  let back = location.hash === '#koktalk';
  try { back ||= sessionStorage.getItem('jk.kt.return') === '1'; sessionStorage.removeItem('jk.kt.return'); } catch { /* 저장소 막힘 */ }
  if (back) window.KOKTALK_READY.then(() => showTab('koktalk'));
})();
