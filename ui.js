/* The shell both pages share: one bar with tabs, the Zordia side panel, the extensions
   registry and a settings sheet. Everything it remembers stays in this browser. */
(() => {
  const S = zord.settings, AR = zord.lang === 'ar', L = (ar, en) => (AR ? ar : en);
  const MARK = 'icon-192.png';
  const read = (k, d) => { try { return JSON.parse(localStorage[k] ?? 'null') ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const when = t => new Date(t).toLocaleTimeString(AR ? 'ar' : 'en', { hour: '2-digit', minute: '2-digit' });

  // ---- extensions: each one changes something the page really does ----
  const EXT = [
    { id: 'text-large', icon: 'book-open', name: ['نص أكبر', 'Larger text'], note: ['يزيد حجم الخط في كل الصفحات.', 'Raises the type size everywhere.'] },
    { id: 'calm', icon: 'moon', name: ['حركة هادئة', 'Calm motion'], note: ['يوقف الحركات ويخفّف الخلفية.', 'Stops animation and quiets the background.'] },
    { id: 'big-links', icon: 'arrow-up', name: ['عناوين أوضح', 'Clearer titles'], note: ['يكبّر عناوين النتائج لتقرأها بسرعة.', 'Makes result titles larger.'] },
    { id: 'wide', icon: 'columns-2', name: ['عرض واسع', 'Wide layout'], note: ['يستعمل عرض الشاشة كاملًا.', 'Uses the full width of the screen.'] },
    { id: 'contrast', icon: 'gauge', name: ['تباين أعلى', 'More contrast'], note: ['يرفع التباين ليكون النص أوضح.', 'Raises contrast for easier reading.'] },
    { id: 'no-images', icon: 'eye-off', name: ['بلا صور رمزية', 'No favicons'], note: ['يخفي أيقونات المواقع في النتائج.', 'Hides site icons in results.'] },
    { id: 'mark', icon: 'puzzle', name: ['شعار زورد', 'Zord watermark'], note: ['يضع شعار زورد خلف الصفحة.', 'Puts the Zord mark behind the page.'] },
    { id: 'arabic-first', icon: 'languages', name: ['العربية أولًا', 'Arabic first'], note: ['يفتح الواجهة بالعربية.', 'Opens the interface in Arabic.'] },
  ];
  const ext = () => (Array.isArray(S.ext) ? S.ext : []);
  const hasExt = id => ext().includes(id);
  const scale = () => (S.scale || 1) * (hasExt('text-large') ? 1.12 : 1);
  function applyExt() {
    document.documentElement.dataset.ext = ext().join(' ');
    document.documentElement.style.setProperty('--zord-scale', scale());
    if (hasExt('arabic-first') && zord.lang !== 'ar') zord.set({ lang: 'ar' });
  }
  function toggleExt(id) {
    const on = hasExt(id), next = on ? ext().filter(x => x !== id) : [...ext(), id];
    zord.set({ ext: next });
    if (id === 'arabic-first' && !on) { location.reload(); return; }
    applyExt();
    return !on;
  }

  // ---- tabs ----
  const TK = 'zordTabs', AK = 'zordActive';
  const tabs = () => { const t = read(TK, []); return Array.isArray(t) ? t : []; };
  const saveTabs = t => write(TK, t.slice(-12));
  function newTab(q = '', kind = '') {
    const blank = tabs().find(t => !t.q);
    if (!q && blank) { write(AK, blank.id); return blank; }
    const tab = { id: uid(), q, kind, title: q };
    saveTabs([...tabs(), tab]); write(AK, tab.id); return tab;
  }
  function closeTab(id) {
    const all = tabs(), at = all.findIndex(t => t.id === id), left = all.filter(t => t.id !== id);
    saveTabs(left);
    if (read(AK) !== id) return null;
    const next = left[Math.min(at, left.length - 1)];
    write(AK, next?.id || '');
    return next || 'blank';
  }
  function goTab(tab) {
    write(AK, tab.id);
    location.href = tab.q
      ? `search.html?q=${encodeURIComponent(tab.q)}${tab.kind && tab.kind !== 'all' ? '&k=' + encodeURIComponent(tab.kind) : ''}&t=${tab.id}`
      : `./?t=${tab.id}`;
  }
  /** Makes sure the tab in the address bar exists in the strip. */
  function syncTab() {
    const p = new URLSearchParams(location.search), q = p.get('q') || '', kind = p.get('k') || '', id = p.get('t') || read(AK);
    let all = tabs(), tab = id && all.find(x => x.id === id);
    if (!tab) { tab = { id: id || uid(), q, kind, title: q }; all = [...all, tab]; }
    else { tab.q = q || tab.q; tab.kind = kind || tab.kind; tab.title = tab.q; }
    saveTabs(all); write(AK, tab.id); return tab;
  }

  // ---- Zordia panel ----
  const CK = 'zordChat';
  const seed = () => [
    { id: 'team', title: L('فريق زورد', 'Zord team'), unread: 1, msgs: [{ me: false, text: L('أهلًا بك في زورديا. هنا تظهر محادثاتك الأخيرة.', 'Welcome to Zordia. Your recent conversations appear here.'), t: Date.now() - 36e5 }] },
    { id: 'design', title: L('تصميم الواجهة', 'Interface design'), msgs: [{ me: true, text: L('جرّبنا الشعار الجديد في صفحة الدخول.', 'We tried the new mark on the sign-in page.'), t: Date.now() - 864e5 }, { me: false, text: L('وصل، وصار أوضح بكثير.', 'It arrived, and it reads far better.'), t: Date.now() - 828e5 }] },
    { id: 'questions', title: L('أسئلة سريعة', 'Quick questions'), msgs: [{ me: false, text: L('اسأل ما تريد، وسنكمل هنا.', 'Ask anything and we will carry on here.'), t: Date.now() - 1728e5 }] },
  ];
  const convos = () => { const c = read(CK, null); return Array.isArray(c) && c.length ? c : seed(); };
  const saveChat = c => write(CK, c);
  const lastOf = c => c.msgs.at(-1)?.text || '';

  let active = null, panel = null, listBox = null, threadBox = null;
  function drawPanel() {
    const all = convos();
    if (!active) {
      listBox.hidden = false; threadBox.hidden = true;
      listBox.replaceChildren(...all.map(row => h('button', {
        className: 'zc-row', type: 'button',
        onclick: () => { active = row.id; row.unread = 0; saveChat(all); drawPanel(); },
      },
        h('img', { src: MARK, alt: '' }),
        h('span', { className: 'who' }, h('b', {}, row.title), h('span', {}, lastOf(row))),
        row.unread ? h('span', { className: 'dot' }) : null)));
      return;
    }
    const row = all.find(x => x.id === active) || all[0];
    listBox.hidden = true; threadBox.hidden = false;
    threadBox.replaceChildren(
      h('button', { className: 'zc-back', type: 'button', onclick: () => { active = null; drawPanel(); } },
        h('span', { icon: ['arrow-left', 16] }), L('كل المحادثات', 'All conversations')),
      h('div', { className: 'zc-msgs' }, row.msgs.map(m => h('div', { className: 'zc-msg' + (m.me ? ' me' : '') },
        m.text, h('time', {}, when(m.t))))),
      h('form', {
        className: 'zc-form',
        onsubmit: e => {
          e.preventDefault();
          const input = e.target.querySelector('input'), text = input.value.trim();
          if (!text) return;
          row.msgs.push({ me: true, text, t: Date.now() });
          saveChat(all); drawPanel();
          const box = threadBox.querySelector('.zc-msgs');
          if (box) box.scrollTop = box.scrollHeight;
        },
      },
        h('input', { type: 'text', placeholder: L('اكتب رسالة…', 'Write a message…'), 'aria-label': L('رسالة', 'Message') }),
        h('button', { type: 'submit', 'aria-label': L('إرسال', 'Send') }, h('span', { icon: ['send', 18] }))),
      h('p', { className: 'zc-note' }, L('تُحفظ الرسائل في هذا المتصفح فقط. المحادثات الحقيقية في تطبيق زورديا.', 'Messages stay in this browser. Real conversations live in the Zordia app.')));
  }
  function openPanel(open = true) {
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    document.getElementById('zveil')?.classList.toggle('on', open);
    document.querySelectorAll('[data-panel-toggle]').forEach(b => b.classList.toggle('on', open));
    if (open) { active = null; drawPanel(); }
  }
  function buildPanel() {
    const veil = h('div', { id: 'zveil', onclick: () => openPanel(false) });
    listBox = h('div', { className: 'zc-list' });
    threadBox = h('div', { className: 'zc-thread', hidden: true });
    panel = h('aside', { id: 'zchat', dir: AR ? 'rtl' : 'ltr', 'aria-label': L('زورديا', 'Zordia'), 'aria-hidden': 'true' },
      h('header', { className: 'zc-head' },
        h('img', { className: 'big', src: MARK, alt: '' }),
        h('div', {}, h('b', {}, 'Zordia'), h('small', {}, L('رسائل ومحادثات', 'Messages and conversations'))),
        h('button', { className: 'zbtn', type: 'button', onclick: () => openPanel(false), 'aria-label': L('إغلاق', 'Close') },
          h('span', { icon: ['x', 18] }))),
      listBox, threadBox,
      h('div', { className: 'zc-foot' },
        h('a', { className: 'main', href: 'https://rawcdn.githack.com/Zord-Chat/zord-chat.github.io/main/cdn/?d=' + new Date().toISOString().slice(0, 10) },
          h('span', { icon: ['message-circle', 16] }), L('افتح زورديا', 'Open Zordia')),
        h('a', { href: 'https://rawcdn.githack.com/Zord-Chat/zord-chat.github.io/main/cdn/zord-chat.apk', download: '' },
          h('span', { icon: ['download', 16] }), L('تحميل التطبيق', 'Get the app'))));
    document.body.append(veil, panel);
  }

  // ---- settings sheet ----
  let sheetWrap = null;
  function sheet() {
    if (sheetWrap) { sheetWrap.remove(); sheetWrap = null; return; }
    const themes = Object.keys(THEMES);
    const row = (label, note, control) => h('label', { className: 'zrow' },
      h('span', { className: 't' }, label, note && h('small', {}, note)), control);
    const pill = (text, on, onclick) => h('button', { className: 'zpill' + (on ? ' on' : ''), type: 'button', onclick }, text);
    const redraw = () => { if (sheetWrap) { sheetWrap.remove(); sheetWrap = null; sheet(); } };
    const box = h('div', { className: 'box' },
      h('h2', {}, h('img', { src: MARK, alt: '' }), L('الإعدادات', 'Settings')),
      h('h3', {}, L('المظهر', 'Appearance')),
      h('div', { className: 'zpills', style: 'margin-bottom:8px' },
        themes.map(t => pill(THEMES[t].name, S.theme === t, () => { zord.set({ theme: t }); paint(themeFor(zord.settings)); redraw(); }))),
      row(L('حجم النص', 'Text size'), L('من 100% إلى 130%', '100% to 130%'),
        h('input', {
          type: 'range', min: 1, max: 1.3, step: .05, value: S.scale || 1,
          oninput: e => { zord.set({ scale: +e.target.value }); document.documentElement.style.setProperty('--zord-scale', scale()); },
        })),
      row(L('الحركة', 'Motion'), L('خلفية متحركة وتأثيرات', 'Moving background and effects'),
        h('input', {
          className: 'zsw', type: 'checkbox', checked: S.motion !== false,
          onchange: e => { zord.set({ motion: e.target.checked }); document.documentElement.classList.toggle('no-motion', !e.target.checked); },
        })),
      h('h3', {}, L('البحث', 'Search')),
      h('div', { className: 'zpills' }, pill('Google', true, () => {})),
      row(L('مفتاح Google', 'Google key'), L('لبحث يُقرأ داخل زورد، من Custom Search API. يبقى على هذا الجهاز.', 'For search read inside Zord, from Custom Search API. Stays on this device.'),
        h('input', {
          className: 'zfield', type: 'text', dir: 'ltr', placeholder: 'AIza…', value: S.key || '', autocomplete: 'off',
          onchange: e => { zord.call('engineSet', { key: e.target.value.trim(), cx: S.cx || '' }); Object.assign(S, { key: e.target.value.trim() }); },
        })),
      row(L('معرّف المحرك', 'Engine id'), L('من programmablesearchengine.google.com', 'From programmablesearchengine.google.com'),
        h('input', {
          className: 'zfield', type: 'text', dir: 'ltr', placeholder: 'cx', value: S.cx || '', autocomplete: 'off',
          onchange: e => { zord.call('engineSet', { key: S.key || '', cx: e.target.value.trim() }); Object.assign(S, { cx: e.target.value.trim() }); },
        })),
      h('h3', {}, L('الشريط والتبويبات', 'Bar and tabs')),
      row(L('التبويبات', 'Tabs'), L('شريط تبويبات في الأعلى', 'A tab strip on top'),
        h('input', {
          className: 'zsw', type: 'checkbox', checked: S.tabs !== false,
          onchange: e => { zord.set({ tabs: e.target.checked }); document.body.classList.toggle('no-tabs', !e.target.checked); },
        })),
      row(L('لوحة زورديا', 'Zordia panel'), L('تُفتح عند البدء', 'Opens on start'),
        h('input', { className: 'zsw', type: 'checkbox', checked: !!S.panel, onchange: e => zord.set({ panel: e.target.checked }) })),
      h('h3', {}, L('الملحقات', 'Extensions')),
      ...EXT.slice(0, 4).map(x => row(L(...x.name), L(...x.note),
        h('input', { className: 'zsw', type: 'checkbox', checked: hasExt(x.id), onchange: () => { toggleExt(x.id); redraw(); } }))),
      h('p', { style: 'margin:8px 0 0' },
        h('a', { className: 'zbtn2', href: 'extensions.html' }, h('span', { icon: ['puzzle', 16] }), L('كل الملحقات', 'All extensions'))),
      h('h3', {}, L('البيانات', 'Data')),
      h('div', { className: 'zpills' },
        h('button', { className: 'zbtn2', type: 'button', onclick: () => { write(TK, []); write(AK, ''); location.href = './'; } }, L('امسح التبويبات', 'Clear tabs')),
        h('button', { className: 'zbtn2', type: 'button', onclick: () => { write(CK, seed()); active = null; drawPanel(); redraw(); } }, L('أعد ضبط المحادثات', 'Reset conversations'))),
      h('p', { style: 'margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap' },
        h('a', { className: 'zbtn2', href: 'browsers.html' }, L('المتصفحات المشهورة', 'Famous browsers')),
        h('a', { className: 'zbtn2', href: 'app/' }, L('التطبيق', 'App')),
        h('button', { className: 'zbtn2 main', type: 'button', onclick: () => { sheetWrap?.remove(); sheetWrap = null; } }, L('تم', 'Done'))));
    sheetWrap = h('div', { className: 'zsheet', id: 'zset', onclick: e => { if (e.target === sheetWrap) { sheetWrap.remove(); sheetWrap = null; } } }, box);
    document.body.append(sheetWrap);
  }

  // ---- the bar ----
  function bar(page) {
    const strip = h('div', { className: 'ztabs', id: 'ztabs' });
    const drawTabs = () => {
      const all = tabs(), act = read(AK);
      strip.replaceChildren(...all.map(t => h('button', {
        className: 'ztab' + (t.id === act ? ' on' : ''), type: 'button', onclick: () => goTab(t),
        title: t.q || L('تبويب جديد', 'New tab'),
      },
        h('img', { src: MARK, alt: '' }),
        h('span', {}, t.q || L('تبويب جديد', 'New tab')),
        h('i', {
          className: 'x', role: 'button', 'aria-label': L('أغلق', 'Close'),
          onclick: e => {
            e.stopPropagation();
            const next = closeTab(t.id);
            if (next === 'blank') location.href = './';
            else if (next) goTab(next);
            else drawTabs();
          },
        }, h('span', { icon: ['x', 12] })))),
        h('button', {
          className: 'new', type: 'button', 'aria-label': L('تبويب جديد', 'New tab'),
          onclick: () => { newTab(); location.href = './'; },
        }, h('span', { icon: ['plus', 16] })));
    };
    const el = h('header', { id: 'zbar' },
      h('a', { className: 'zmark', href: './', 'aria-label': 'Zord Web' }, h('img', { src: MARK, alt: '' }), h('b', {}, 'Zord Web')),
      h('div', { className: 'zgrow' }, strip),
      h('nav', { className: 'zacts' },
        h('button', {
          className: 'zbtn hide-phone', type: 'button', 'aria-label': L('الملحقات', 'Extensions'),
          title: L('الملحقات', 'Extensions'), onclick: () => { location.href = 'extensions.html'; },
        }, h('span', { icon: ['puzzle', 19] })),
        h('button', {
          className: 'zbtn', type: 'button', 'data-panel-toggle': '', 'aria-label': L('زورديا', 'Zordia'), title: 'Zordia',
          onclick: () => openPanel(!panel.classList.contains('open')),
        }, h('img', { src: MARK, alt: '' })),
        h('button', {
          className: 'zbtn', type: 'button', 'aria-label': L('الإعدادات', 'Settings'),
          title: L('الإعدادات', 'Settings'), onclick: sheet,
        }, h('span', { icon: ['settings', 19] })),
        h('a', {
          className: 'zbtn hide-phone', href: 'app/', 'aria-label': L('التطبيق', 'App'), title: L('التطبيق', 'App'),
        }, h('span', { icon: ['download', 19] }))));
    document.body.prepend(el);
    drawTabs();
    if (S.tabs === false) { el.querySelector('.zgrow').hidden = true; document.body.classList.add('no-tabs'); }

    document.body.append(h('nav', { id: 'znav' },
      h('a', { href: './', className: page === 'start' ? 'on' : '' }, h('img', { src: MARK, alt: '' }), L('البداية', 'Start')),
      h('a', { href: 'search.html', className: page === 'search' ? 'on' : '' }, h('span', { icon: ['search', 20] }), L('البحث', 'Search')),
      h('a', { href: 'extensions.html', className: page === 'ext' ? 'on' : '' }, h('span', { icon: ['puzzle', 20] }), L('الملحقات', 'Extensions')),
      h('button', { type: 'button', 'data-panel-toggle': '', onclick: () => openPanel(!panel.classList.contains('open')) }, h('span', { icon: ['message-circle', 20] }), 'Zordia'),
      h('button', { type: 'button', onclick: sheet }, h('span', { icon: ['settings', 20] }), L('الإعدادات', 'Settings'))));
  }

  window.UI = { EXT, hasExt, toggleExt, applyExt, sheet, openPanel, tabs: { list: tabs, add: newTab, close: closeTab, open: goTab, sync: syncTab } };

  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (panel?.classList.contains('open')) { openPanel(false); return; }
    if (sheetWrap) { sheetWrap.remove(); sheetWrap = null; }
  });

  addEventListener('DOMContentLoaded', () => {
    const page = document.body.classList.contains('newtab') ? 'start' : document.body.classList.contains('extpage') ? 'ext' : 'search';
    document.body.classList.add('has-zbar');
    if (S.motion === false) document.documentElement.classList.add('no-motion');
    applyExt();
    syncTab(); bar(page); buildPanel();
    if (S.panel || new URLSearchParams(location.search).get('panel') === '1') openPanel(true);
  });
})();
