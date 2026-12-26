/* The row of controls GX keeps under the tabs, and the phone's tab counter.
   ui.js builds the bar; this adds what the look needs and keeps every control real:
   back, forward and reload speak to history, the omnibox searches or opens an address
   through zord.call('go'), and the counter opens the list of open tabs. */
(() => {
  const AR = window.zord?.lang === 'ar';
  const L = (ar, en) => (AR ? ar : en);
  const barNow = () => document.getElementById('zbar');
  const wide = matchMedia('(min-width:900px)');
  const start = document.body.classList.contains('newtab');

  function go(raw) {
    const text = raw.trim();
    if (!text) return;
    const looksLikeAddress = !/\s/.test(text) && /^([\p{L}\p{N}_-]+\.)+[\p{L}]{2,}([/:?#]|$)/u.test(text);
    if (looksLikeAddress) { location.href = /^https?:\/\//i.test(text) ? text : 'https://' + text; return; }
    window.zord.call('go', { text });
  }

  /* ---- the address row ---- */
  function addressRow(bar) {
    if (document.getElementById('gxaddr')) return;
    const key = s => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nav'; b.textContent = s; return b; };
    const back = key('‹'), fwd = key('›'), reload = key('⟳');
    back.title = L('رجوع', 'Back'); fwd.title = L('تقدّم', 'Forward'); reload.title = L('إعادة التحميل', 'Reload');
    back.onclick = () => history.back();
    fwd.onclick = () => history.forward();
    reload.onclick = () => location.reload();
    const mark = document.createElement('img');
    mark.src = 'icon-192.png'; mark.alt = '';
    const box = document.createElement('form');
    box.className = 'box';
    const input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('enterkeyhint', 'go');
    input.setAttribute('aria-label', L('ابحث أو اكتب عنوانًا', 'Search or type an address'));
    input.placeholder = L('ابحث أو اكتب عنوانًا', 'Search or type an address');
    const here = new URLSearchParams(location.search).get('q');
    input.value = here || (start ? '' : decodeURIComponent(location.pathname.replace(/^\//, '')));
    input.onfocus = () => input.select();
    const go_ = document.createElement('button');
    go_.type = 'submit';
    go_.className = 'go';
    go_.textContent = '↵';
    go_.setAttribute('aria-label', L('انتقل', 'Go'));
    box.append(mark, input, go_);
    box.onsubmit = (e) => { e.preventDefault(); go(input.value); };
    const row = document.createElement('div');
    row.id = 'gxaddr';
    row.append(back, fwd, reload, box);
    bar.after(row);
  }

  /* ---- the phone's tab counter and switcher ---- */
  function tabSheet() {
    const old = document.getElementById('gxtabs');
    if (old) { old.remove(); return; }
    const list = document.createElement('div');
    list.className = 'box';
    const head = document.createElement('h2');
    head.textContent = L('التبويبات', 'Tabs');
    list.append(head);
    const all = window.UI.tabs.list();
    all.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'zrow';
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'zbtn2';
      open.style.flex = '1';
      open.textContent = t.q || L('تبويب جديد', 'New tab');
      open.onclick = () => { window.UI.tabs.open(t); document.getElementById('gxtabs')?.remove(); };
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'zbtn2';
      close.textContent = '✕';
      close.setAttribute('aria-label', L('أغلق', 'Close'));
      close.onclick = () => { window.UI.tabs.close(t.id); row.remove(); };
      row.append(open, close);
      list.append(row);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'zbtn2 main';
    add.style.marginTop = '10px';
    add.textContent = L('تبويب جديد', 'New tab');
    add.onclick = () => { window.UI.tabs.add(); location.href = './'; };
    list.append(add);
    const wrap = document.createElement('div');
    wrap.className = 'zsheet';
    wrap.id = 'gxtabs';
    wrap.append(list);
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
    document.body.append(wrap);
  }

  function counter(bar) {
    if (document.querySelector('.gxcount')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zbtn gxcount';
    b.title = L('التبويبات', 'Tabs');
    b.setAttribute('aria-label', L('التبويبات', 'Tabs'));
    b.innerHTML = `<b>${window.UI.tabs.list().length}</b>`;
    b.onclick = tabSheet;
    const acts = bar.querySelector('.zacts');
    if (acts) acts.prepend(b);
  }

  /* ---- the phone's bottom bar: back, home, tabs, Zordia, menu ---- */
  function phoneNav() {
    const nav = document.getElementById('znav');
    if (!nav || wide.matches) return;
    nav.replaceChildren();
    const item = (label, glyph, onclick, on) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (on) b.className = 'on';
      b.innerHTML = `<span style="font:600 19px/1 var(--gx-mono)">${glyph}</span><span>${label}</span>`;
      b.onclick = onclick;
      return b;
    };
    nav.append(
      item(L('رجوع', 'Back'), '‹', () => history.back()),
      item(L('البداية', 'Home'), '⌂', () => { location.href = './'; }, start),
      item(L('التبويبات', 'Tabs'), '▢', tabSheet),
      item('Zordia', '💬', () => window.UI.openPanel(true)),
      item(L('القائمة', 'Menu'), '⋮', () => window.UI.sheet()),
    );
  }

  function build() {
    const bar = barNow();
    if (!bar || !window.UI) return;
    if (wide.matches) { addressRow(bar); phoneNav(); } else { phoneNav(); counter(bar); }
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', build); else build();
  wide.addEventListener('change', () => { location.reload(); });
  addEventListener('zord-tabs', build);
})();
