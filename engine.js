// Zord's search page, with one engine: Google.
//
// Google's own index is only available through its Programmable Search JSON API, and that
// needs a key and a search-engine id (cx) from the person running Zord. So the page asks
// Google directly when those are set, and otherwise sends the search to google.com. No other
// engine is asked, ever: no Bing, no Brave, no SearXNG.
//
// This file only builds addresses and reads replies; the app does the fetching, and only
// from the hosts in HOSTS.
(root => {
  const enc = encodeURIComponent, json = JSON.parse;
  const char = n => n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
  const strip = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => char(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => char(+n)).replace(/&(quot|apos|lt|gt|nbsp|amp);/g, (_, n) => ({ quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&' }[n])).replace(/\s+/g, ' ').trim();
  const clip = (s, n = 260) => { s = strip(s); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n / 2 ? s.lastIndexOf(' ', n) : n) + '…' : s; };
  const arabic = s => /[\u0600-\u06ff]/.test(s);
  const langOf = (q, lang) => arabic(q) ? 'ar' : /^[a-z]{2}/.test(lang || '') ? lang.slice(0, 2) : 'en';

  // Google hands results over in one shape, web and pictures alike.
  const page = o => `num=10&start=${(o.page - 1) * 10 + 1}&hl=${o.lang}`;
  const google = (searchType, name) => ({
    name,
    // Both the key and the engine id must be there, or Google cannot be asked at all.
    needs: 'cx',
    url: (q, o) => `https://www.googleapis.com/customsearch/v1?key=${enc(o.key || '')}&cx=${enc(o.cx || '')}&${page(o)}${searchType ? '&searchType=' + searchType : ''}&q=${enc(q)}`,
    read: t => {
      const j = json(t);
      if (j.error) throw new Error(j.error.message || 'google refused');
      return (j.items || []).map(r => searchType === 'image'
        ? { title: strip(r.title), url: r.image?.contextLink || r.link, thumb: r.image?.thumbnailLink, w: r.image?.width, h: r.image?.height, text: clip(r.snippet, 160) }
        : { title: strip(r.title), url: r.link, text: clip(r.snippet) });
    },
  });

  const SOURCES = { google: google('', 'Google'), images: google('image', 'Google Images') };
  const KINDS = { all: ['google'], images: ['images'] };
  const WEIGHT = {};
  // Everything the page may fetch: Google's API, and the small services that answer a
  // question on its own (money, weather, a word) and the Wikipedia card.
  const HOSTS = ['www.googleapis.com', 'api.frankfurter.dev', 'geocoding-api.open-meteo.com', 'api.open-meteo.com', 'api.dictionaryapi.dev'];
  /** The only addresses the app may fetch for the search page. */
  const allowed = url => { let u; try { u = new URL(url); } catch { return false; } return u.protocol === 'https:' && !u.port && !u.username && (HOSTS.includes(u.hostname) || /^[a-z]{2,3}\.wikipedia\.org$/.test(u.hostname)); };
  // The same search, on Google itself.
  const ELSEWHERE = [['Google', 'https://www.google.com/search?q=']];
  const BEST = { images: ['Google Images', 'https://www.google.com/search?udm=2&q='] };
  /** Where to send a search that needs more than we found. */
  const best = kind => BEST[kind] || ELSEWHERE[0];

  const sourcesFor = (kind, q, o) => (KINDS[kind] || KINDS.all).filter(id => !SOURCES[id].needs || o[SOURCES[id].needs]);
  const domain = u => { try { return new URL(u).hostname.replace(/^(www|m|mobile|amp)\./, ''); } catch { return ''; } };
  const TRACK = /^(utm_\w+|gclid|fbclid|msclkid|yclid|mc_eid|igshid|ref_src)$/i;
  function tidy(u) { try { const x = new URL(u); if (!/^https?:$/.test(x.protocol)) return null; for (const k of [...x.searchParams.keys()]) if (TRACK.test(k)) x.searchParams.delete(k); return x.href; } catch { return null; } }
  const same = u => { const x = new URL(u); x.searchParams.sort(); return domain(u) + x.pathname.replace(/\/(index\.\w+)?$/, '').toLowerCase() + x.search; };
  const words = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  const ruleFor = (rules, d) => { for (let p = d; p.includes('.'); p = p.slice(p.indexOf('.') + 1)) if (rules?.[p]) return rules[p]; return 0; };

  /**
   * One list, tidied: repeats merged, sites the person moved pushed up or taken out,
   * and no single site allowed to fill the page.
   * lists: { sourceId: [{ title, url, text }] }. rules: { 'site.com': 2 pinned | 1 raised | -1 lowered | -2 hidden }.
   */
  function merge(lists, { q = '', rules = {}, limit = 60 } = {}) {
    const all = new Map(), want = words(q); let hidden = 0;
    for (const [id, list] of Object.entries(lists)) (list || []).forEach((r, i) => {
      const url = r.title && tidy(r.url); if (!url) return;
      const site = domain(url), rule = ruleFor(rules, site); if (rule === -2) { hidden++; return; }
      const k = same(url), have = all.get(k) || { ...r, url, site, rule, score: 0, from: [] }; if (have.from.includes(id)) return;
      const text = words(r.title + ' ' + (r.text || '')), hit = want.length ? want.filter(w => text.some(t => t.startsWith(w))).length / want.length : 1;
      have.score += (WEIGHT[id] || 1) * (.45 + .55 * hit) / (8 + i); have.from.push(id);
      if ((r.text || '').length > (have.text || '').length) have.text = r.text; if (url.startsWith('https:')) have.url = url; have.t ||= r.t; all.set(k, have);
    });
    const list = [...all.values()]; for (const r of list) r.score *= { 1: 2.2, '-1': .3 }[r.rule] || 1;
    list.sort((a, b) => (b.rule === 2) - (a.rule === 2) || b.score - a.score);
    const seen = {}, out = list.map((r, i) => { const n = seen[r.site] = (seen[r.site] || 0) + 1; return [r, i + (n > 2 && r.rule < 1 ? (n - 2) * 5 : 0)]; }).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return { results: out.slice(0, limit), hidden };
  }

  // Answers worked out on the device
  function calc(s) {
    s = s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/×/g, '*').replace(/÷/g, '/').replace(/,(?=\d{3})/g, '').replace(/=\s*$/, '');
    if (s.length > 80 || !/\d\s*[-+*/^%]\s*[\d(.-]|√|sqrt/.test(s) || !/^(?:[\d\s+\-*/().^%√]|sqrt|pi)+$/i.test(s) || /^\d+([-/])\d+\1\d+$/.test(s.trim())) return null;
    const t = s.match(/\d*\.?\d+|sqrt|√|pi|[-+*/^%()]/gi) || []; let i = 0;
    const atom = () => { const x = t[i++]; if (x === '(') { const v = sum(); if (t[i++] !== ')') throw 0; return v; } if (x === '-') return -power(); if (x === '+') return power(); if (/^(sqrt|√)$/i.test(x)) return Math.sqrt(atom()); if (/^pi$/i.test(x)) return Math.PI; if (!/^[\d.]+$/.test(x || '')) throw 0; return +x; };
    const power = () => { const a = atom(); return t[i] === '^' ? (i++, a ** power()) : a; };
    const times = () => { let a = power(); while (/^[*/%]$/.test(t[i])) { const o = t[i++], b = power(); a = o === '*' ? a * b : o === '/' ? a / b : a % b; } return a; };
    const sum = () => { let a = times(); while (/^[-+]$/.test(t[i])) a = t[i++] === '+' ? a + times() : a - times(); return a; };
    try { const v = sum(); return i === t.length && Number.isFinite(v) ? String(+v.toPrecision(12)) : null; } catch { return null; }
  }
  const UNITS = { length: { m: 1, km: 1e3, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, in: .0254, nmi: 1852 }, mass: { kg: 1, g: .001, mg: 1e-6, t: 1e3, lb: .45359237, oz: .028349523125, st: 6.35029318 }, volume: { l: 1, ml: .001, gal: 3.785411784, qt: .946352946, pt: .473176473, cup: .2365882365 }, temperature: { c: 1, f: 1, k: 1 }, time: { s: 1, min: 60, h: 3600, d: 86400, wk: 604800 }, data: { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12 } };
  const ALIAS = { metre: 'm', meter: 'm', kilometre: 'km', kilometer: 'km', centimetre: 'cm', centimeter: 'cm', millimetre: 'mm', millimeter: 'mm', mile: 'mi', yard: 'yd', foot: 'ft', feet: 'ft', inch: 'in', inche: 'in', kilogram: 'kg', kilo: 'kg', gram: 'g', tonne: 't', ton: 't', pound: 'lb', ounce: 'oz', litre: 'l', liter: 'l', gallon: 'gal', celsius: 'c', fahrenheit: 'f', kelvin: 'k', second: 's', minute: 'min', hour: 'h', day: 'd', week: 'wk', byte: 'b', megabyte: 'mb', gigabyte: 'gb', terabyte: 'tb' };
  const unit = s => { s = s.toLowerCase().replace(/\s+/g, ''); for (const x of [s, s.replace(/s$/, '')]) { const k = ALIAS[x] || x; for (const [g, u] of Object.entries(UNITS)) if (Object.hasOwn(u, k)) return [g, k]; } return null; };
  const TURN = /^(-?[\d.,]+)\s*(.+?)\s+(?:to|in|into|as|=|إلى|الى|كم)\s+(.+?)\??$/i;
  function convert(q) {
    const m = TURN.exec(q.trim()), a = m && unit(m[2]), b = m && unit(m[3]), n = m && parseFloat(m[1].replace(/,/g, '')); if (!a || !b || a[0] !== b[0] || !Number.isFinite(n)) return null;
    const v = a[0] === 'temperature' ? (c => b[1] === 'c' ? c : b[1] === 'f' ? c * 9 / 5 + 32 : c + 273.15)(a[1] === 'c' ? n : a[1] === 'f' ? (n - 32) * 5 / 9 : n - 273.15) : n * UNITS[a[0]][a[1]] / UNITS[b[0]][b[1]];
    const show = u => a[0] === 'temperature' ? (u === 'k' ? 'K' : '°' + u.toUpperCase()) : u.replace('2', '²'); return { value: `${+v.toPrecision(7)} ${show(b[1])}`, from: `${n} ${show(a[1])}` };
  }
  const money = q => { const m = /^([\d.,]+)?\s*([a-z]{3})\s+(?:to|in|إلى|الى)\s+([a-z]{3})\??$/i.exec(q.trim()); return m && !unit(m[2]) ? { n: parseFloat((m[1] || '1').replace(/,/g, '')), a: m[2].toUpperCase(), b: m[3].toUpperCase() } : null; };
  const weather = q => (/^(?:the )?weather (?:in |for |at )?(.{2,60}?)\??$/i.exec(q) || /^(.{2,60}?) (?:weather|forecast)$/i.exec(q) || /^(?:حالة )?(?:ال)?طقس (?:في )?(.{2,60})$/.exec(q))?.[1] || null;
  const define = q => (/^(?:define|definition of|meaning of) ([a-z-]{2,40})\??$/i.exec(q) || /^([a-z-]{2,40}) (?:definition|meaning)$/i.exec(q))?.[1].toLowerCase() || null;

  const api = { SOURCES, KINDS, HOSTS, ELSEWHERE, best, sourcesFor, allowed, merge, calc, convert, money, weather, define, langOf, domain, words, strip, clip, arabic, ruleFor };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Engine = api;
})(globalThis);
