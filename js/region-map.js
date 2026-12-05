/* 지역 고르기 지도 (프로토타입, Claude 2026-12-05 — 디자이너가 나중에 다듬기).
 * 전국 지도에서 시·도를 누르면 → 그 시·도의 시·군·구 지도로 바뀌고, 다시 동네를 누른다.
 * 누르는 곳은 부르는 쪽 버튼과 같은 data 속성(sAttr/gAttr)을 달아서, 기존 클릭 처리를 그대로 쓴다.
 * 지도 아래 버튼 목록은 그대로 둔다(키보드·화면 읽기, 2018 지도에 없는 새 구). 데이터: js/region-map-data.js */
function regionMapHtml(cur, sAttr, gAttr) {
  const M = globalThis.REGION_MAP; if (!M) return '';
  const sido = cur.sido && M.gu[cur.sido] ? cur.sido : '';
  const W = 330, short = (s) => (SIDO_SHORT[s] || s);
  let vb;
  if (sido) { const [x, y, w, h] = M.box[sido], p = Math.max(w, h) * 0.04; vb = [x - p, y - p, w + 2 * p, h + 2 * p]; }
  else vb = regionMapHtml.national || (regionMapHtml.national = (() => { const b = Object.values(M.box).reduce((a, [x, y, w, h]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x + w), Math.max(a[3], y + h)], [1e9, 1e9, -1e9, -1e9]); return [b[0] - 20, b[1] - 20, b[2] - b[0] + 40, b[3] - b[1] + 40]; })());
  const u = vb[2] / W; // 화면 1px = 지도 u
  const areas = sido ? Object.entries(M.gu[sido]) : Object.entries(M.sido);
  const on = (name) => sido ? name === cur.gu : false;
  const fs = (sido ? 10.5 : 12) * u;
  // 글씨가 지도 밖으로 잘리지 않게: 손으로 옮긴 뒤 글자 폭만큼 안쪽으로 당김
  const pos = (name, c, label) => {
    const f = !sido && REGION_LABEL_FIX[name], hw = label.length * fs * 0.55, hh = fs * 0.7;
    const x = c[0] + (f ? f[0] * u : 0), y = c[1] + (f ? f[1] * u : 0);
    return [Math.round(Math.min(Math.max(x, vb[0] + hw), vb[0] + vb[2] - hw)), Math.round(Math.min(Math.max(y, vb[1] + hh), vb[1] + vb[3] - hh))];
  };
  // 땅을 먼저 다 그리고 글씨는 맨 위 층에(옆 지역에 가려 잘리지 않게). 너무 작은 곳은 고른 때만 글씨
  const shapes = areas.map(([name, a]) => `<g class="rmap__area${on(name) ? ' is-on' : ''}" ${sido ? gAttr : sAttr}="${esc(name)}"><path d="${a.d}"/></g>`).join('');
  const labels = areas.map(([name, a]) => { const label = sido ? name.replace(/(.{2,})[시군구]$/, '$1') : short(name);
    if (sido && !on(name) && a.s / u < label.length * 10.5 * 0.9) return '';
    const [x, y] = pos(name, a.c, label); return `<text class="${on(name) ? 'is-on' : ''}" x="${x}" y="${y}">${esc(label)}</text>`; }).join('');
  const g = `${shapes}<g class="rmap__labels" font-size="${fs.toFixed(0)}" stroke-width="${(3 * u).toFixed(0)}">${labels}</g>`;
  return `<div class="rmap" data-level="${sido ? 'gu' : 'sido'}">
  <div class="rmap__bar">${sido ? `<button type="button" class="rmap__back" ${sAttr}="">← 전국 지도</button><b>${esc(short(sido))}${cur.gu ? ' · ' + esc(cur.gu) : ''}</b>` : '<b>사는 곳을 지도에서 눌러 주세요</b>'}</div>
  <svg viewBox="${vb.map((n) => Math.round(n)).join(' ')}" role="img" aria-label="${sido ? esc(short(sido)) + ' 시·군·구 지도. 아래 목록 버튼으로도 고를 수 있어요' : '전국 시·도 지도. 아래 목록 버튼으로도 고를 수 있어요'}" stroke-width="${(1 * u).toFixed(1)}">${g}</svg>
  <p class="rmap__src">지도: 통계청 SGIS 2018 행정구역(공공누리 1유형)</p></div>`;
}
// 작은 시·도 이름이 겹치지 않게 화면 px만큼 옮김 [오른쪽, 아래]
const REGION_LABEL_FIX = { '경기도': [18, 26], '인천광역시': [-14, 4], '서울특별시': [2, -2], '세종특별자치시': [-14, -6], '대전광역시': [6, 6], '대구광역시': [4, 4], '울산광역시': [8, 0], '부산광역시': [4, 6] };
