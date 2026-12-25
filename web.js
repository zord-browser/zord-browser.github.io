// The website's own half of Zord. The apps answer these requests natively; here the page does it itself,
// and everything it remembers stays in this browser.
(() => {
  const DIAL = [['YouTube', 'https://www.youtube.com/'], ['Gmail', 'https://mail.google.com/'], ['Maps', 'https://www.google.com/maps'], ['Wikipedia', 'https://www.wikipedia.org/'], ['Reddit', 'https://www.reddit.com/'], ['WhatsApp', 'https://web.whatsapp.com/'], ['GitHub', 'https://github.com/']].map(([title, url]) => ({ title, url }));
  const START = { theme: 'zord', hue: 265, customDark: false, shape: 'cut', ext: [], tabs: true, panel: false, scale: 1, wallpaper: 'ribbon', speed: 1, motion: true, clock: true, name: '', intro: true, music: false, track: 'drift', volume: 35, engine: 'zord', rules: {}, searx: '', dial: DIAL };
  let saved = {}; try { saved = JSON.parse(localStorage.zord || '{}') || {}; } catch {}
  const s = { ...START, ...saved }; if (!Array.isArray(s.dial)) s.dial = DIAL;
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'ar' || asked === 'en') s.lang = asked;
  const lang = s.lang || (/^ar/i.test(navigator.language || '') ? 'ar' : 'en'), AR = lang === 'ar';
  const set = o => { Object.assign(s, o); try { localStorage.zord = JSON.stringify(s); return true; } catch { return false; } };
  if (asked) set({});

  const ENGINES = { zord: ['Zord Engine', 'search.html?q='], google: ['Google', 'https://www.google.com/search?q='], duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q='], brave: ['Brave Search', 'https://search.brave.com/search?q='], bing: ['Bing', 'https://www.bing.com/search?q='] };
  const BANGS = { z: ENGINES.zord, g: ENGINES.google, ddg: ENGINES.duckduckgo, b: ENGINES.bing, i: ['Google Images', 'https://www.google.com/search?udm=2&q='], n: ['Google News', 'https://news.google.com/search?q='], m: ['Google Maps', 'https://www.google.com/maps/search/'], tr: ['Google Translate', 'https://translate.google.com/?sl=auto&text='], yt: ['YouTube', 'https://www.youtube.com/results?search_query='], w: ['Wikipedia', `https://${lang}.wikipedia.org/w/index.php?search=`], r: ['Reddit', 'https://www.reddit.com/search/?q='], gh: ['GitHub', 'https://github.com/search?q='], so: ['Stack Overflow', 'https://stackoverflow.com/search?q='], mdn: ['MDN', 'https://developer.mozilla.org/en-US/search?q='], npm: ['npm', 'https://www.npmjs.com/search?q='], a: ['Amazon', 'https://www.amazon.com/s?k='], e: ['eBay', 'https://www.ebay.com/sch/i.html?_nkw='], imdb: ['IMDb', 'https://www.imdb.com/find/?q='], tw: ['Twitch', 'https://www.twitch.tv/search?term='], st: ['Steam', 'https://store.steampowered.com/search/?term='], sp: ['Spotify', 'https://open.spotify.com/search/'], x: ['X', 'https://x.com/search?q='] };
  const searchUrl = (q, e) => (ENGINES[e] || ENGINES[s.engine] || ENGINES.zord)[1] + encodeURIComponent(q);
  function bang(q) {
    const m = /(?:^|\s)!([a-z0-9]+)(?=\s|$)/i.exec(q); if (!m) return null;
    const rest = q.replace(m[0], ' ').trim(), k = Object.hasOwn(BANGS, m[1].toLowerCase()) && BANGS[m[1].toLowerCase()];
    if (!k) return { name: 'DuckDuckGo !' + m[1], query: rest, url: ENGINES.duckduckgo[1] + encodeURIComponent(q) };
    return { name: k[0], query: rest, url: rest ? k[1] + encodeURIComponent(rest) : k === ENGINES.zord ? 'search.html' : new URL(k[1]).origin + '/' };
  }
  // A dot is not enough: "node.js" and "notes.txt" are searches, not addresses.
  const FILE = /\.(js|ts|jsx|tsx|css|html?|json|txt|pdf|png|jpe?g|gif|svg|exe|apk|doc|docx|xls|xlsx|csv|xml|java|kt|cpp|php|rb|yml|yaml)$/i;
  function asUrl(raw) {
    const t = raw.trim(); if (!t || /\s/.test(t)) return null;
    if (/^https?:\/\//i.test(t)) { try { return new URL(t).href; } catch { return null; } }
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t) || t.includes('@')) return null;
    const host = t.split(/[/?#]/)[0], name = host.replace(/:\d+$/, ''), local = name === 'localhost' || /^(\d{1,3}\.){3}\d{1,3}$/.test(name);
    if (!local && (!/^([\p{L}\p{N}_-]+\.)+([\p{L}]{2,}|xn--[a-z0-9-]+)$/u.test(name) || (host === t && FILE.test(name)))) return null;
    try { return new URL((local ? 'http://' : 'https://') + t).href; } catch { return null; }
  }
  const resolve = (q, e) => { q = q.trim(); return q ? bang(q)?.url || asUrl(q) || searchUrl(q, e) : null; };

  // Wikimedia answers other websites only when the address says who is asking.
  const cors = u => /^https:\/\/(\w+\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/.test(u) ? u + '&origin=*' : u;
  async function text(url) {
    if (!Engine.allowed(url, s.searx)) return null;
    const r = await fetch(cors(url), { credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? r.text() : null;
  }
  let turn = 0;
  const does = {
    newtab: () => ({ ...s, theme: themeFor(s), engine: ENGINES[s.engine]?.[0] || 'Zord Engine' }),
    go: a => { const to = a.url || resolve(a.text || '', a.engine); if (!to) return; if (a.newTab) window.open(to, '_blank', 'noopener'); else location.href = to; },
    open: u => void window.open(u, '_blank', 'noopener'),
    dialSet({ i, title, url }) { const u = asUrl(url); if (!u) return false; const d = [...s.dial], o = { title: title.trim() || new URL(u).hostname.replace(/^www\./, ''), url: u }; if (i == null) d.push(o); else d[i] = o; return set({ dial: d }); },
    dialRemove: i => set({ dial: s.dial.filter((_, n) => n !== i) }),
    suggest(q) {
      q = q.trim(); if (!q) return []; const out = [], sum = window.Engine?.calc(q), b = bang(q), u = asUrl(q), name = (window.searchWith ? ENGINES.zord : ENGINES[s.engine] || ENGINES.zord)[0];
      if (sum != null) out.push({ type: 'calc', text: '= ' + sum, sub: AR ? 'اضغط Enter للبحث عنها' : 'Press Enter to search for it', url: searchUrl(q) });
      else if (b) out.push({ type: 'bang', text: b.query || b.name, sub: b.name, url: b.url });
      else if (u) out.push({ type: 'url', text: q, sub: AR ? 'افتح هذا العنوان' : 'Open this address', url: u });
      else out.push({ type: 'search', text: q, sub: AR ? `ابحث في ${name}` : `Search ${name}`, query: q });
      const w = q.toLowerCase(); return out.concat(s.dial.filter(d => (d.title + ' ' + d.url).toLowerCase().includes(w)).slice(0, 3).map(d => ({ type: 'bookmark', text: d.title, sub: d.url, url: d.url })));
    },
    async remote(q) {
      q = q.trim(); if (q.length < 2 || !s.suggest || bang(q) || asUrl(q)) return []; const me = ++turn; await new Promise(r => setTimeout(r, 160)); if (me !== turn) return [];
      const l = Engine.arabic(q) ? 'ar' : lang === 'ar' ? 'en' : lang;
      try { const r = await fetch(`https://${l}.wikipedia.org/w/api.php?action=opensearch&format=json&limit=6&origin=*&search=${encodeURIComponent(q)}`, { credentials: 'omit' }); return (await r.json())[1] || []; } catch { return []; }
    },
    engineInfo: () => ({ lang: window.Engine?.arabic(new URLSearchParams(location.search).get('q') || '') ? 'ar' : AR ? 'en' : lang, searx: s.searx, braveKey: '', rules: s.rules, theme: themeFor(s) }),
    engineGet: u => text(u).catch(() => null),
    engineRule: ({ site, level }) => { const r = { ...s.rules }; if (level) r[site] = level; else delete r[site]; return set({ rules: r }); },
    engineSet: o => set({ searx: o.searx }),
  };
  START.suggest = true; if (saved.suggest === undefined) s.suggest = true;
  window.zord = { android: true, web: true, lang, ENGINES, settings: s, set, reset() { try { localStorage.removeItem('zord'); } catch {} }, on() {}, call: async (c, a) => does[c] ? does[c](a) : null };

  // Colours and direction go on before the first paint.
  const root = document.documentElement, t = themeFor(s); root.lang = lang; root.dir = AR ? 'rtl' : 'ltr';
  for (const k of ['frame', 'frameInk', 'field', 'surface', 'raised', 'ink', 'muted', 'line', 'accent', 'accentInk']) root.style.setProperty('--' + k, t[k]);
  root.dataset.shape = s.shape; const bar = document.querySelector('meta[name=theme-color]'); if (bar) bar.content = t.frame;

  // Installing. Chrome and Edge hand over a prompt; others install from their own menu.
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); zord.prompt = e; dispatchEvent(new Event('zord-install')); });
  addEventListener('appinstalled', () => { zord.prompt = null; dispatchEvent(new Event('zord-install')); });
  zord.installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register(document.querySelector('link[rel=manifest]').getAttribute('href').replace('manifest.webmanifest', 'sw.js')).catch(() => {}));
})();
