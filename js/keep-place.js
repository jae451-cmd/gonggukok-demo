/* 화면 자리 지키기(AGENTS.md 앱 화면 검수 1번): 칩·필터·하트처럼 누른 뒤에도 같은 버튼이 남아 있으면
 * 다시 그려도 그 버튼이 화면 같은 자리에 있고, 옆으로 밀던 칩 줄도 밀던 만큼 그대로 둔다.
 * 누른 버튼이 사라지면(다른 화면으로 넘어감) 또는 탭이 바뀌면 손대지 않는다. */
(function () {
  const keyOf = (el) => { // 버튼의 data-* 값으로 '같은 버튼'을 다시 찾는다
    const attrs = [...el.attributes].filter((a) => a.name.startsWith('data-') && a.name !== 'data-tab');
    return attrs.length ? el.tagName.toLowerCase() + attrs.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '';
  };
  const shown = (el) => el.offsetParent || getComputedStyle(el).position === 'fixed';
  const hScroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return p; return null; };
  const vScroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; };
  const tabNow = () => [...document.querySelectorAll('main > .tab')].find((t) => !t.hidden)?.id;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button,[role=button],label,a[href="#"]');
    if (!btn || btn.closest('.rmap') || btn.hasAttribute('data-tab')) return; // 지도는 region-map.js가 따로 지킴
    const key = keyOf(btn);
    if (!key) return;
    const same = [...document.querySelectorAll(key)].filter(shown), idx = same.indexOf(btn);
    const top = btn.getBoundingClientRect().top, row = hScroller(btn), left = row ? row.scrollLeft : 0, tab = tabNow();
    setTimeout(() => {
      if (btn.isConnected && !row) return; // 다시 그리지 않았으면 할 일 없음
      if (tabNow() !== tab) return;
      const now = [...document.querySelectorAll(key)].filter(shown)[Math.max(idx, 0)];
      if (!now) return;
      const nr = hScroller(now);
      if (row && nr && nr.scrollLeft !== left) nr.scrollLeft = left;
      const dy = now.getBoundingClientRect().top - top;
      if (Math.abs(dy) < 1) return;
      const sc = vScroller(now);
      if (sc) sc.scrollTop += dy; else window.scrollBy(0, dy);
    });
  }, true);
})();
