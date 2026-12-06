/* 콕톡 연결 설정. 사장님이 Supabase 프로젝트를 만든 뒤 아래 두 칸만 채우면 실제 서버로 바뀐다.
 * (방법: docs/05_koktalk-setup.md) 비어 있으면 예시판(이 폰에만 저장)으로 동작.
 * anon(public) 키는 공개해도 되는 키. service_role 키는 절대 넣지 말 것. */
window.KOKTALK_CONFIG = {
  // 피드백 받는 동안은 예시판(사장님 2026-12-06 "로그인 화면은 맨 마지막에"). 로그인 붙일 때 아래 두 값을 넣는다.
  // 사장님 프로젝트(2026-12-06, 뭄바이·무료, SQL 적용·권한 확인 완료): https://abkiitcongxuahnaefvk.supabase.co
  // 공개(publishable) 키: sb_publishable_B65JnKlXiuOQQislnM490w_VBs-gf42
  url: '',
  anonKey: ''
};
// 화면은 콕톡을 처음 쓰기 전에 await KOKTALK_READY 할 것(실제 서버판으로 바뀌는 걸 기다림)
window.KOKTALK_READY = (function () {
  const c = window.KOKTALK_CONFIG;
  if (!c.url || !c.anonKey) return Promise.resolve('demo');
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('콕톡 서버 연결 파일을 못 불러왔어요')); document.head.append(s); });
  return load('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js')
    .then(() => load('js/koktalk-live.js'))
    .then(() => 'live')
    .catch(() => 'demo'); // 실패하면 예시판 그대로(화면이 멈추지 않게)
})();
