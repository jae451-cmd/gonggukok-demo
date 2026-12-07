/* 공구콕 서비스워커: 앱 화면(껍데기)만 캐시해서 빨리 열리게.
 * 공구 데이터(구글 시트 등 다른 주소)는 캐시하지 않음 → 지난 공구 정보가 보일 일 없음.
 * 화면 파일을 고치면 VERSION을 올린다. */
const VERSION = 'jk-v73';
const SHELL = ['./', 'index.html', 'css/r15.css', 'css/r16.css', 'js/icons.js', 'js/live.js', 'js/live-sample.js', 'css/style.css', 'js/core.js', 'js/sample-data.js', 'js/feeding-data.js', 'js/hours.js', 'js/moonlight-data.js', 'js/firstaid-data.js', 'js/weekend-data.js', 'js/weekend.js', 'js/app.js', 'assets/img/welcome.webp',
  'css/koktalk.css', 'css/r11.css', 'css/r13.css', 'css/r14.css', 'css/party.css', 'css/region-map.css', 'js/r11.js', 'js/party.js', 'js/region-map.js', 'js/keep-place.js', 'js/region-map-data.js', 'js/party-data.js', 'js/money-data.js', 'js/calc.js', 'css/calc.css', 'js/guide-data.js', 'js/guide.js', 'css/guide.css', 'js/money.js', 'css/money.css', 'js/koktalk-demo.js', 'js/koktalk-config.js', 'js/koktalk-ui.js',
  'manifest.webmanifest', 'assets/img/kok-baby.webp', 'assets/img/kok-mom.webp', 'assets/img/kok-dad.webp', 'assets/icon-192.png', 'assets/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // 다른 주소(데이터, 폰트)는 그대로 네트워크
  // 같은 주소: 네트워크 먼저(최신), 안 되면 캐시(오프라인)
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((res) => { // 브라우저 10분 저장분 말고 서버에 바뀐 게 있는지 확인(없으면 304)
      const copy = res.clone();
      if (res.ok) caches.open(VERSION).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
