// Small DOM helpers. Text always goes in as text, never as HTML.
const $ = s => document.querySelector(s);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'icon') e.innerHTML = icon(...[].concat(v));   // fixed icon set only
    else if (k in e && k !== 'list' && k !== 'style') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
const call = (c, a) => zord.call(c, a);
function paint(t) { document.documentElement.dataset.shape = t.shape || 'cut'; for (const k of ['frame', 'frameInk', 'field', 'surface', 'raised', 'ink', 'muted', 'line', 'accent', 'accentInk']) document.documentElement.style.setProperty('--' + k, t[k]); document.documentElement.style.colorScheme = t.dark ? 'dark' : 'light'; }
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
function fav(o, size = 16) {
  const st = `width:${size}px;height:${size}px;font-size:${Math.round(size * .6)}px;border-radius:0 ${Math.round(size / 3.4)}px`;
  if (o.favicon) return h('img', { className: 'fav', src: o.favicon, alt: '', style: st, draggable: false });
  if (/^zord:/.test(o.url || '')) return h('span', { icon: ['zord', size], className: 'fav' });
  let n = 0; for (const c of hostOf(o.url)) n = (n * 31 + c.charCodeAt(0)) % 110;
  return h('span', { className: 'fav letter', style: st + `;background:hsl(${n + 225} 58% 40%);color:#fff` }, (hostOf(o.url) || o.title || '?')[0].toUpperCase());
}
const size = b => b > 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(0, Math.round(b / 1e3)) + ' KB';
const SUG = { search: 'search', url: 'globe', tab: 'layers', bookmark: 'star', history: 'history', calc: 'calculator', bang: 'arrow-right' };

// The address/search box, shared by the address bar and the new tab page.
function omnibox(input, list, { onState } = {}) {
  let items = [], on = 0, turn = 0, typed = '';
  const draw = () => {
    list.replaceChildren(...items.map((s, i) => h('li', { className: i === on ? 'on' : '', role: 'option', id: 'sug' + i, 'aria-selected': i === on ? 'true' : 'false',
      onmousedown: e => { e.preventDefault(); if (e.button < 2) go(e.button === 1 || e.ctrlKey || e.metaKey, i); }, onmousemove: () => { if (on !== i) { on = i; draw(); } } },
      h('span', { icon: [SUG[s.type] || 'search', 17] }), h('b', {}, s.text), s.sub && h('small', {}, s.sub))));
    input.setAttribute('aria-activedescendant', items.length ? 'sug' + on : ''); onState?.(items.length);
  };
  async function update() {
    const me = ++turn, q = typed = input.value; on = 0;
    const local = await call('suggest', q); if (me !== turn) return;
    items = local; draw();
    const more = await call('remote', q); if (me !== turn || !more.length) return;
    const have = new Set(items.map(s => s.text.toLowerCase())), extra = more.filter(t => !have.has(t.toLowerCase())).map(t => ({ type: 'search', text: t, query: t }));
    items = [items[0], ...items.slice(1, 5), ...extra].filter(Boolean).slice(0, 10); if (on >= items.length) on = 0; draw();
  }
  function go(newTab, i = on) {
    const s = items[i]; turn++;
    if (!input.value.trim() && !s) return;
    // The first row mirrors the typed text; resolve it fresh in case typing outran the list.
    if (!s || (i === 0 && input.value !== typed) || (i === 0 && input.value.trim() && ['search', 'url', 'bang'].includes(s.type))) call('go', { text: input.value, newTab, engine: window.searchWith });
    else call('go', { text: s.query || s.text, url: s.query ? undefined : s.url, tabId: s.tabId, newTab, engine: window.searchWith });
  }
  input.addEventListener('input', update);
  input.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (items.length) { on = (on + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; draw(); } }
    else if (e.key === 'Enter') { e.preventDefault(); go(e.altKey); }
  });
  return { update, clear() { turn++; items = []; draw(); } };
}
