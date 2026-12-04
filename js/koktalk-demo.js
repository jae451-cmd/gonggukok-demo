/* shortcut: 이 브라우저의 예시 데이터만 저장, 실제 서비스는 KOKTALK 서버 어댑터로 교체. */
(() => {
  const key = 'jigeumkok.koktalk.demo.v1';
  const boards = ['band', 'review', 'question', 'free', 'local'];
  const bodies = [
    '낮잠 시간에 잠깐 따뜻한 차를 마셨어요. 오늘의 작은 여유였어요.',
    '외출 가방은 전날 챙겨 두니 아침 준비가 한결 편했어요. 다들 어떻게 준비하세요?',
    '이번 주말에는 집에서 그림책을 같이 보려고 해요. 좋아하는 놀이가 있나요?',
    '공구 기간과 배송 날짜를 따로 메모해 두니 확인하기 편했어요.',
    '공구에서 산 물건의 포장 상자를 정리했어요. 종이 분리수거 날을 기다리는 중이에요.',
    '외출할 때 챙기는 물건 목록, 종이에 쓰시나요 아니면 휴대폰에 적으시나요?',
    '오늘 산책길에 낙엽 색이 참 예뻤어요. 짧게 걸어도 기분 전환이 되네요.',
    '잠깐 쉬는 시간에 듣기 좋은 음악을 찾고 있어요. 어떤 음악 좋아하세요?',
    '우리 동네 도서관에 다녀왔어요. 조용한 오후를 보내기 좋았어요.'
  ];
  let db;
  try { db = JSON.parse(localStorage.getItem(key)); } catch { /* 손상된 예시 데이터는 다시 시작 */ }
  if (!db || !Array.isArray(db.posts) || !Array.isArray(db.comments)) {
    db = { user: null, blocked: [], reports: [], likes: [], comments: [], posts: bodies.map((body, i) => ({
      id: 'demo-' + i, board: ['band', 'band', 'band', 'review', 'review', 'question', 'free', 'free', 'local'][i],
      boardBand: i === 2 ? '7-12' : '4-6', band: i === 2 ? '7-12' : '4-6', userId: 'neighbor-' + i,
      nickname: ['산책한바퀴', '느린오후', '초록그늘', '차곡차곡', '포근한하루', '작은쉼표', '구름산책', '따뜻한차', '동네한바퀴'][i],
      body: '[예시] ' + body, createdAt: new Date(Date.now() - (i + 1) * 180000).toISOString(), likeCount: i % 4, hidden: false
    })) };
    db.comments.push({ id: 'demo-comment', postId: 'demo-0', userId: 'neighbor-comment', nickname: '햇살한줌', band: '4-6', body: '[예시] 잠깐의 여유가 반갑지요. 편안한 오후 보내세요.', createdAt: new Date().toISOString() });
  }
  let saved = JSON.stringify(db);
  function save() {
    try { const value = JSON.stringify(db); localStorage.setItem(key, value); saved = value; }
    catch { db = JSON.parse(saved); throw new Error('이 폰에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); }
  }
  function user() { if (!db.user?.nickname) throw new Error('닉네임을 먼저 정해 주세요.'); return db.user; }
  function bodyText(body, max) { body = String(body || '').trim(); if (!body || body.length > max) throw new Error(`내용을 1~${max}자로 입력해 주세요.`); return body; }
  function post(id) { const p = db.posts.find((p) => p.id === id && !p.hidden && !db.blocked.includes(p.userId)); if (!p) throw new Error('글이 삭제되었거나 가려졌어요.'); return p; }
  const decorate = (p) => ({ ...p, likedByMe: db.likes.includes(p.id), mine: p.userId === db.user?.userId, commentCount: db.comments.filter((c) => c.postId === p.id && !c.hidden && !db.blocked.includes(c.userId)).length });
  window.KOKTALK = {
    mode: 'demo',
    async session() { return db.user && { ...db.user }; },
    async signIn() { db.user ||= { userId: 'demo-me', nickname: null, band: '' }; save(); return { ...db.user }; },
    async signOut() { db.user = null; save(); },
    async deleteAccount() {
      const u = user();
      const mine = new Set(db.posts.filter((p) => p.userId === u.userId).map((p) => p.id));
      db.posts.forEach((p) => { if (db.likes.includes(p.id)) p.likeCount = Math.max(0, p.likeCount - 1); });
      db.posts = db.posts.filter((p) => !mine.has(p.id));
      db.comments = db.comments.filter((c) => c.userId !== u.userId && !mine.has(c.postId));
      db.likes = []; db.reports = []; db.blocked = []; db.user = null; save();
    },
    async setProfile({ nickname, band }) {
      if (!db.user) throw new Error('먼저 시작하기를 눌러 주세요.');
      nickname = String(nickname || '').trim();
      if (nickname.length < 2 || nickname.length > 10) throw new Error('닉네임은 2~10자로 정해 주세요.');
      if (db.posts.some((p) => p.nickname === nickname && p.userId !== db.user.userId)) throw new Error('이미 쓰는 닉네임이에요');
      db.user = { ...db.user, nickname, band };
      [...db.posts, ...db.comments].filter((p) => p.userId === db.user.userId).forEach((p) => { p.nickname = nickname; p.band = band; });
      save(); return { ...db.user };
    },
    async listPosts({ board, band, before } = {}) {
      user(); return { posts: db.posts.filter((p) => !p.hidden && !db.blocked.includes(p.userId) && (!board || p.board === board) && (board !== 'band' || p.boardBand === band) && (!before || p.createdAt < before)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(decorate), next: null };
    },
    async getPost(id) { user(); return decorate(post(id)); },
    async createPost({ board, band, body }) {
      const u = user(); if (!boards.includes(board)) throw new Error('게시판을 골라 주세요.');
      const p = { id: crypto.randomUUID(), board, boardBand: band, band: u.band, body: bodyText(body, 1000), userId: u.userId, nickname: u.nickname, createdAt: new Date().toISOString(), likeCount: 0, hidden: false };
      db.posts.push(p); save(); return decorate(p);
    },
    async deletePost(id) { const u = user(), p = post(id); if (p.userId !== u.userId) throw new Error('내 글만 삭제할 수 있어요.'); db.posts = db.posts.filter((p) => p.id !== id); db.comments = db.comments.filter((c) => c.postId !== id); save(); },
    async listComments(postId) { user(); post(postId); return db.comments.filter((c) => c.postId === postId && !c.hidden && !db.blocked.includes(c.userId)).map((c) => ({ ...c, mine: c.userId === db.user.userId })); },
    async addComment(postId, body) { const u = user(); post(postId); const c = { id: crypto.randomUUID(), postId, userId: u.userId, nickname: u.nickname, band: u.band, body: bodyText(body, 500), createdAt: new Date().toISOString() }; db.comments.push(c); save(); return { ...c, mine: true }; },
    async deleteComment(id) { const u = user(); const c = db.comments.find((c) => c.id === id); if (!c || c.userId !== u.userId) throw new Error('내 댓글만 삭제할 수 있어요.'); db.comments = db.comments.filter((c) => c.id !== id); save(); },
    async toggleLike(id) { user(); const p = post(id), liked = !db.likes.includes(id); db.likes = liked ? [...db.likes, id] : db.likes.filter((x) => x !== id); p.likeCount = Math.max(0, p.likeCount + (liked ? 1 : -1)); save(); return { liked, likeCount: p.likeCount }; },
    async report({ postId, commentId, reason }) {
      const u = user(); if (!['spam', 'abuse', 'privacy', 'medical', 'etc'].includes(reason)) throw new Error('신고 이유를 골라 주세요.');
      const target = commentId ? db.comments.find((c) => c.id === commentId) : post(postId);
      if (!target) throw new Error('신고할 내용을 찾지 못했어요.');
      if (db.reports.some((r) => r.target === target.id && r.userId === u.userId)) throw new Error('이미 신고한 내용이에요.');
      db.reports.push({ target: target.id, userId: u.userId, reason });
      if (db.reports.filter((r) => r.target === target.id).length >= 3) target.hidden = true;
      save();
    },
    async block(userId) { const u = user(); if (userId === u.userId) throw new Error('내 글은 차단할 수 없어요.'); if (!db.blocked.includes(userId)) db.blocked.push(userId); save(); }
  };
})();
