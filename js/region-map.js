/* 지역 고르기 지도 (프로토타입, Claude 2026-12-05 — 디자이너가 나중에 다듬기).
 * 전국 지도에서 시·도를 누르면 → 그 시·도의 시·군·구 지도로 바뀌고, 다시 동네를 누른다.
 * 광주처럼 작은 곳(REGION_MAP.zoom)은 한 덩어리로 보여 주고, 누르면 확대해서 구를 고른다.
 * 누르는 곳은 부르는 쪽 버튼과 같은 data 속성(sAttr/gAttr)을 달아서, 기존 클릭 처리를 그대로 쓴다.
 * 지도 아래 버튼 목록은 그대로 둔다(키보드·화면 읽기, 2018 지도에 없는 새 구). 데이터: js/region-map-data.js */
function regionMapHtml(cur, sAttr, gAttr, zoomKey) {
  const M = globalThis.REGION_MAP; if (!M) return '';
  const sido = cur.sido && M.gu[cur.sido] ? cur.sido : '';
  const zooms = Object.entries(M.zoom || {}).filter(([, z]) => z.sido === sido);
  if (zoomKey === undefined) zoomKey = (zooms.find(([, z]) => z.gus.includes(cur.gu)) || [''])[0]; // 고른 구가 광주 안이면 처음부터 확대
  const zoom = zoomKey && M.zoom[zoomKey];
  const W = 330, short = (s) => (SIDO_SHORT[s] || s), pad = (b, k) => { const p = Math.max(b[2], b[3]) * k; return [b[0] - p, b[1] - p, b[2] + 2 * p, b[3] + 2 * p]; };
  const vb = zoom ? pad(zoom.box, 0.06) : sido ? pad(M.box[sido], 0.04) : regionMapHtml.national || (regionMapHtml.national = (() => { const b = Object.values(M.box).reduce((a, [x, y, w, h]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x + w), Math.max(a[3], y + h)], [1e9, 1e9, -1e9, -1e9]); return [b[0] - 20, b[1] - 20, b[2] - b[0] + 40, b[3] - b[1] + 40]; })());
  const u = vb[2] / W; // 화면 1px = 지도 u
  const fs = (sido ? 13 : 14) * u;
  const inZoom = (name) => zooms.some(([, z]) => z.gus.includes(name));
  const areas = sido ? Object.entries(M.gu[sido]).filter(([name]) => !zoom || zoom.gus.includes(name)) : Object.entries(M.sido);
  const on = (name) => sido ? name === cur.gu : false;
  // 글씨가 지도 밖으로 잘리지 않게: 손으로 옮긴 뒤 글자 폭만큼 안쪽으로 당김
  const pos = (name, c, label) => {
    const f = !sido && REGION_LABEL_FIX[name], hw = label.length * fs * 0.55, hh = fs * 0.7;
    const x = c[0] + (f ? f[0] * u : 0), y = c[1] + (f ? f[1] * u : 0);
    return [Math.round(Math.min(Math.max(x, vb[0] + hw), vb[0] + vb[2] - hw)), Math.round(Math.min(Math.max(y, vb[1] + hh), vb[1] + vb[3] - hh))];
  };
  const text = (label, [x, y], cls = '') => `<text class="${cls}" x="${x}" y="${y}">${esc(label)}</text>`;
  // 땅을 먼저 다 그리고 글씨는 맨 위 층에(옆 지역에 가려 잘리지 않게). 너무 작은 곳은 고른 때만 글씨
  let shapes = '', labels = '';
  areas.forEach(([name, a]) => {
    const grouped = sido && !zoom && inZoom(name);
    shapes += `<g class="rmap__area${on(name) ? ' is-on' : ''}${grouped ? ' rmap__zoomable' : ''}" ${grouped ? `data-rmap-zoom="${esc(zooms.find(([, z]) => z.gus.includes(name))[0])}"` : `${sido ? gAttr : sAttr}="${esc(name)}"`}><path d="${a.d}"/></g>`;
    if (grouped) return;
    const label = sido ? name.replace(/(.{2,})[시군구]$/, '$1') : short(name);
    if (sido && !zoom && !on(name) && a.s / u < label.length * 13 * 0.9) return;
    labels += text(label, pos(name, a.c, label), on(name) ? 'is-on' : '');
  });
  if (sido && !zoom) zooms.forEach(([k, z]) => { labels += text(`${k} ›`, pos('', [z.box[0] + z.box[2] / 2, z.box[1] + z.box[3] / 2], k + ' ›'), 'is-zoom'); });
  if (!sido) Object.entries(M.zoom || {}).forEach(([k, z]) => { // 전국 지도에도 광주 자리를 작게 표시
    shapes += `<g class="rmap__inner" aria-hidden="true">${z.gus.map((g) => `<path d="${M.gu[z.sido][g].d}"/>`).join('')}</g>`;
    labels += text(k, [Math.round(z.box[0] + z.box[2] / 2), Math.round(z.box[1] - 7 * u)], 'is-sub');
  });
  const title = zoom ? `${short(sido)} · ${zoomKey}${cur.gu && zoom.gus.includes(cur.gu) ? ' ' + cur.gu : ''}` : `${short(sido)}${cur.gu ? ' · ' + cur.gu : ''}`;
  const back = zoom ? `<button type="button" class="rmap__back" data-rmap-zoom="">← ${esc(short(sido))} 전체</button>` : `<button type="button" class="rmap__back" ${sAttr}="">← 전국 지도</button>`;
  const small = sido ? areas.filter(([name, a]) => !inZoom(name) && a.s / u < 44) : [];
  return `<div class="rmap" data-level="${zoom ? 'zoom' : sido ? 'gu' : 'sido'}" data-sido="${esc(cur.sido || '')}" data-gu="${esc(cur.gu || '')}" data-sattr="${esc(sAttr)}" data-gattr="${esc(gAttr)}">
  <div class="rmap__bar">${sido ? `${back}<b>${esc(title)}</b>` : '<b>사는 곳을 지도에서 눌러 주세요</b>'}</div>
  <button type="button" class="rmap__magnify" data-rmap-magnify aria-label="지도 두 배 확대" aria-pressed="false">＋ <span>확대</span></button>
  <div class="rmap__canvas"><svg viewBox="${vb.map((n) => Math.round(n)).join(' ')}" role="img" aria-label="${sido ? esc(zoom ? zoomKey : short(sido)) + ' 시·군·구 지도. 아래 목록 버튼으로도 고를 수 있어요' : '전국 시·도 지도. 아래 목록 버튼으로도 고를 수 있어요'}" stroke-width="${(1 * u).toFixed(1)}">${shapes}<g class="rmap__labels" font-size="${fs.toFixed(0)}" stroke-width="${(3 * u).toFixed(0)}">${labels}</g></svg></div>
  ${small.length ? `<div class="rmap__small" role="group" aria-label="작은 구 바로 고르기">${small.map(([name]) => `<button type="button" ${gAttr}="${esc(name)}" aria-pressed="${on(name)}">${esc(name)}</button>`).join('')}</div>` : ''}
  <p class="rmap__src">지도: 통계청 SGIS 2018 행정구역(공공누리 1유형)</p></div>`;
}
// 작은 시·도 이름이 겹치지 않게 화면 px만큼 옮김 [오른쪽, 아래]
const REGION_LABEL_FIX = { '경기도': [18, 26], '인천광역시': [-14, 4], '서울특별시': [2, -2], '세종특별자치시': [-14, -6], '대전광역시': [6, 6], '대구광역시': [4, 4], '울산광역시': [8, 0], '부산광역시': [4, 6], '전남광주통합특별시': [-14, 22] };
// 확대/되돌리기는 지도만 다시 그림(고른 동네는 그대로)
document.addEventListener('click', (e) => {
  const mag = e.target.closest('[data-rmap-magnify]');
  if (mag) {
    const canvas = mag.closest('.rmap').querySelector('.rmap__canvas');
    const enlarged = mag.getAttribute('aria-pressed') !== 'true';
    mag.setAttribute('aria-pressed', String(enlarged));
    mag.setAttribute('aria-label', enlarged ? '지도 확대 해제' : '지도 두 배 확대');
    mag.querySelector('span').textContent = enlarged ? '축소' : '확대';
    canvas.classList.toggle('is-enlarged', enlarged);
    if (enlarged) { canvas.scrollLeft = canvas.clientWidth / 2; canvas.scrollTop = canvas.clientHeight / 2; }
    return;
  }
  const z = e.target.closest('[data-rmap-zoom]'), box = z && z.closest('.rmap');
  if (!box) return;
  const d = box.dataset;
  box.outerHTML = regionMapHtml({ sido: d.sido, gu: d.gu }, d.sattr, d.gattr, z.dataset.rmapZoom);
});
