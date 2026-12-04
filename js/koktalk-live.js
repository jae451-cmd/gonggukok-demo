/* 콕톡 실제 서버판(Supabase). 화면은 window.KOKTALK 약속만 쓴다(web/03_design/_feedback-10.md).
 * CONFIG.SUPABASE_URL·SUPABASE_ANON_KEY가 비어 있으면 아무것도 하지 않고 예시판(koktalk-demo.js)을 그대로 둔다.
 * anon 키는 브라우저에 넣어도 되는 공개 키다. 권한은 web/supabase/koktalk.sql의 규칙(RLS)이 지킨다. */
(function () {
  const cfg = (window.KOKTALK_CONFIG || {});
  if (!cfg.url || !cfg.anonKey || !window.supabase) return;
  const sb = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const PAGE = 20;
  let blocked = null; // 차단한 사람 id 모음(세션마다 한 번 받음)

  const FRIENDLY = [
    [/profiles_nickname_key|duplicate key.*nickname/i, '이미 쓰는 닉네임이에요'],
    [/reports_(post|comment)_once/i, '이미 신고한 글이에요'],
    [/row-level security|permission denied/i, '로그인하고 닉네임을 정한 뒤에 쓸 수 있어요'],
    [/Failed to fetch|NetworkError/i, '인터넷 연결을 확인해 주세요']
  ];
  function fail(error) {
    const raw = String(error?.message || error || '');
    const hit = FRIENDLY.find(([re]) => re.test(raw));
    // 서버 트리거가 보낸 한국어 문구(도배 제한 등)는 그대로 보여 준다
    throw new Error(hit ? hit[1] : (/[가-힣]/.test(raw) ? raw : '잠시 후 다시 시도해 주세요'));
  }
  async function uid() { const { data } = await sb.auth.getSession(); return data.session?.user?.id || null; }
  async function myBlocks() {
    if (blocked) return blocked;
    const me = await uid(); if (!me) return (blocked = new Set());
    const { data, error } = await sb.from('blocks').select('blocked_id'); if (error) fail(error);
    return (blocked = new Set(data.map((r) => r.blocked_id)));
  }
  sb.auth.onAuthStateChange(() => { blocked = null; });

  const POST_COLS = 'id, board, band, user_id, body, like_count, comment_count, hidden, created_at, author:profiles(nickname, band)';
  function toPost(r, me, likedIds) {
    return { id: String(r.id), board: r.board, boardBand: r.band, band: r.author?.band || '', userId: r.user_id, nickname: r.author?.nickname || '(알 수 없음)',
      body: r.body, createdAt: r.created_at, likeCount: r.like_count, commentCount: r.comment_count,
      likedByMe: likedIds.has(String(r.id)), mine: r.user_id === me, hidden: r.hidden };
  }
  async function likedSet(ids) {
    if (!ids.length || !(await uid())) return new Set();
    const { data, error } = await sb.from('likes').select('post_id').in('post_id', ids); if (error) fail(error);
    return new Set(data.map((r) => String(r.post_id))); // id는 화면과 같게 문자열로
  }

  window.KOKTALK = {
    mode: 'live',
    async session() {
      const me = await uid(); if (!me) return null;
      const { data, error } = await sb.from('profiles').select('nickname, band').eq('id', me).maybeSingle(); if (error) fail(error);
      return { userId: me, nickname: data?.nickname || null, band: data?.band || '' };
    },
    async signIn() {
      try { sessionStorage.setItem('jk.kt.return', '1'); } catch { /* 돌아와서 콕톡 탭을 못 열 뿐 */ }
      // 주소 끝 #이 붙으면 Supabase Redirect URLs 정확히 일치가 깨져서 붙이지 않는다
      const { error } = await sb.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: location.origin + location.pathname } });
      if (error) fail(error);
    },
    async signOut() { const { error } = await sb.auth.signOut(); if (error) fail(error); },
    async deleteAccount() { const { error } = await sb.rpc('delete_me'); if (error) fail(error); await sb.auth.signOut(); },
    async setProfile({ nickname, band }) {
      const me = await uid(); if (!me) throw new Error('먼저 로그인해 주세요');
      const nick = String(nickname || '').trim();
      if (nick.length < 2 || nick.length > 10) throw new Error('닉네임은 2~10자로 정해 주세요');
      const row = { nickname: nick, band: band || '' };
      const { data: had } = await sb.from('profiles').select('id').eq('id', me).maybeSingle();
      const { error } = had ? await sb.from('profiles').update(row).eq('id', me) : await sb.from('profiles').insert({ id: me, ...row });
      if (error) fail(error);
    },
    async listPosts({ board, band, before } = {}) {
      const me = await uid(), skip = await myBlocks();
      let q = sb.from('posts').select(POST_COLS).eq('board', board).order('created_at', { ascending: false }).limit(PAGE);
      if (board === 'band' && band) q = q.eq('band', band);
      if (before) q = q.lt('created_at', before);
      const { data, error } = await q; if (error) fail(error);
      const liked = await likedSet(data.map((r) => r.id));
      const posts = data.filter((r) => !skip.has(r.user_id)).map((r) => toPost(r, me, liked));
      return { posts, next: data.length === PAGE ? data[data.length - 1].created_at : null };
    },
    async getPost(id) {
      const me = await uid();
      const { data, error } = await sb.from('posts').select(POST_COLS).eq('id', id).maybeSingle(); if (error) fail(error);
      if (!data) throw new Error('가려졌거나 지워진 글이에요');
      return toPost(data, me, await likedSet([data.id]));
    },
    async createPost({ board, band, body }) {
      const { data, error } = await sb.from('posts').insert({ board, band: board === 'band' ? (band || '') : '', body: String(body || '').trim() }).select(POST_COLS).single();
      if (error) fail(error);
      return toPost(data, await uid(), new Set());
    },
    async deletePost(id) { const { error } = await sb.from('posts').delete().eq('id', id); if (error) fail(error); },
    async listComments(postId) {
      const me = await uid(), skip = await myBlocks();
      const { data, error } = await sb.from('comments').select('id, post_id, user_id, body, hidden, created_at, author:profiles(nickname, band)').eq('post_id', postId).order('created_at');
      if (error) fail(error);
      return data.filter((r) => !skip.has(r.user_id)).map((r) => ({ id: String(r.id), postId: String(r.post_id), userId: r.user_id, nickname: r.author?.nickname || '(알 수 없음)',
        band: r.author?.band || '', body: r.body, createdAt: r.created_at, mine: r.user_id === me, hidden: r.hidden }));
    },
    async addComment(postId, body) {
      const { error } = await sb.from('comments').insert({ post_id: postId, body: String(body || '').trim() }); if (error) fail(error);
    },
    async deleteComment(id) { const { error } = await sb.from('comments').delete().eq('id', id); if (error) fail(error); },
    async toggleLike(postId) {
      const me = await uid(); if (!me) throw new Error('먼저 로그인해 주세요');
      const had = (await likedSet([postId])).has(String(postId));
      const { error } = had ? await sb.from('likes').delete().eq('post_id', postId).eq('user_id', me) : await sb.from('likes').insert({ post_id: postId });
      if (error) fail(error);
      const { data } = await sb.from('posts').select('like_count').eq('id', postId).maybeSingle();
      return { liked: !had, likeCount: data?.like_count ?? 0 };
    },
    async report({ postId, commentId, reason }) {
      const row = postId ? { post_id: postId, reason } : { comment_id: commentId, reason };
      const { error } = await sb.from('reports').insert(row); if (error) fail(error);
    },
    async block(userId) {
      const { error } = await sb.from('blocks').insert({ blocked_id: userId }); if (error && error.code !== '23505') fail(error);
      (await myBlocks()).add(userId);
    }
  };
})();
