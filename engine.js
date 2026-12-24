// Zord Engine: asks many sources at once, on this device, and merges their answers into one list.
// Shared by the desktop and Android apps. It only builds addresses and reads replies; the app does the
// fetching, and only from the hosts listed in HOSTS (or a server the person added themselves).
(root => {
  const enc = encodeURIComponent, json = JSON.parse;
  const strip = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => char(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => char(+n)).replace(/&(quot|apos|lt|gt|nbsp|amp);/g, (_, n) => ({ quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&' }[n])).replace(/\s+/g, ' ').trim();
  const char = n => n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
  const clip = (s, n = 260) => { s = strip(s); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n / 2 ? s.lastIndexOf(' ', n) : n) + '…' : s; };
  const arabic = s => /[\u0600-\u06ff]/.test(s);
  const langOf = (q, lang) => arabic(q) ? 'ar' : /^[a-z]{2}/.test(lang || '') ? lang.slice(0, 2) : 'en';
  // RSS and Atom, read with plain patterns so it works the same in a page, a WebView and a test.
  const tag = (x, n) => { const m = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i').exec(x); return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : ''; };
  const items = (x, n) => x.match(new RegExp(`<${n}(?:\\s[^>]*)?>[\\s\\S]*?</${n}>`, 'gi')) || [];
  const day = d => { const t = typeof d === 'number' ? d : Date.parse(d); return Number.isFinite(t) ? t : undefined; };
  const TALK = '(site:reddit.com OR site:quora.com OR site:stackexchange.com OR site:stackoverflow.com OR site:news.ycombinator.com)', TALKS = /(^|\.)(reddit|quora|stackexchange|stackoverflow|superuser|askubuntu|news\.ycombinator|tripadvisor|resetera)\.com$|forum|community|discuss/, VIDEOS = /(^|\.)(youtube|vimeo|dailymotion|ted|twitch|tiktok|bilibili)\.(com|tv)$/, VIDEO = '(site:youtube.com OR site:vimeo.com OR site:dailymotion.com)';
  const bing = (wrap, only) => ({ url: (q, o) => `https://www.bing.com/search?format=rss&count=20&first=${(o.page - 1) * 20 + 1}&setlang=${o.lang}&q=${enc(wrap ? q + ' ' + wrap : q)}`,
    read: (t, q) => { if (!/<rss/i.test(t)) throw new Error('not a feed'); return onTopic(items(t, 'item').map(i => ({ title: strip(tag(i, 'title')), url: direct(strip(tag(i, 'link'))), text: strip(strip(tag(i, 'description'))), t: day(tag(i, 'pubDate')) })), q).filter(r => !only || only.test(domain(r.url))); } });
  // News links go through a click counter. The real address is inside, so use that.
  const direct = u => { const m = /^https?:\/\/www\.bing\.com\/news\/apiclick\.aspx\?.*?[?&]url=([^&]+)/i.exec(u); try { return m ? decodeURIComponent(m[1]) : u; } catch { return u; } };
  // Bing's feed sometimes answers a different question, most often in Arabic. Such a reply is refused, not shown.
  const stem = w => { w = w.replace(/^(?:وال|بال|ال)(?=..)/, ''); return w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w; };
  const SMALL = new Set('the a an of to in is are how what why who when where for and or on at with my do does في من على عن ما هو هي كيف متى اين لماذا الى و او هل'.split(' '));
  function onTopic(list, q) {
    if (!q || !list.length) return list; const all = words(q), want = [...new Set((all.some(w => !SMALL.has(w)) ? all.filter(w => !SMALL.has(w)) : all).map(stem))]; if (!want.length) return list;
    const near = r => { let u = r.url; try { u = decodeURIComponent(u); } catch {} const text = words(`${r.title} ${r.text} ${u}`).map(stem); return want.filter(w => text.some(t => t.startsWith(w))).length / want.length; };
    const marks = list.map(near); if (marks.filter(m => m >= .5).length < list.length * .4) throw new Error('unrelated'); return list.filter((_, i) => marks[i] > 0);
  }
  const stack = { name: 'Stack Overflow', url: (q, o) => `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&site=stackoverflow&pagesize=10&page=${o.page}&q=${enc(q)}`, read: t => json(t).items.map(i => ({ title: strip(i.title), url: i.link, text: `${i.answer_count} answers, ${i.score} votes. ${i.tags.slice(0, 4).join(', ')}`, t: i.creation_date * 1000 })) };
  const hacker = { name: 'Hacker News', url: (q, o) => `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=10&page=${o.page - 1}&query=${enc(q)}`, read: t => json(t).hits.map(h => ({ title: h.title, url: h.url || 'https://news.ycombinator.com/item?id=' + h.objectID, text: `${h.points} points, ${h.num_comments} comments on Hacker News`, t: h.created_at_i * 1000 })) };
  const wiki = { name: 'Wikipedia', url: (q, o) => `https://${langOf(q, o.lang)}.wikipedia.org/w/api.php?action=query&format=json&list=search&srlimit=8&sroffset=${(o.page - 1) * 8}&srsearch=${enc(q)}`, read: (t, q, o) => json(t).query.search.map(s => ({ title: s.title, url: `https://${langOf(q, o.lang)}.wikipedia.org/wiki/${enc(s.title.replace(/ /g, '_'))}`, text: clip(s.snippet) })) };

  const length = s => s > 0 ? `${s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}` : '';
  const SOURCES = {
    bing: { name: 'Bing', main: true, ...bing() },
    brave: { name: 'Brave Search', main: true, needs: 'braveKey', url: (q, o) => `https://api.search.brave.com/res/v1/web/search?count=20&offset=${o.page - 1}&q=${enc(q)}`, read: t => (json(t).web?.results || []).map(r => ({ title: strip(r.title), url: r.url, text: clip(r.description) })) },
    searx: { name: 'SearXNG', main: true, needs: 'searx', url: (q, o) => `${o.searx.replace(/\/+$/, '')}/search?format=json&pageno=${o.page}&q=${enc(q)}`, read: t => json(t).results.map(r => ({ title: strip(r.title), url: r.url, text: clip(r.content), via: r.engines })) },
    marginalia: { name: 'Marginalia', url: (q, o) => `https://api2.marginalia-search.com/search?count=10&page=${o.page}&query=${enc(q)}`, read: t => json(t).results.map(r => ({ title: strip(r.title), url: r.url, text: clip(r.description) })) },
    wiki, stack, hacker,
    news: { name: 'Bing News', main: true, ...bing(), url: (q, o) => `https://www.bing.com/news/search?format=rss&first=${(o.page - 1) * 10 + 1}&setlang=${o.lang}&q=${enc(q)}` },
    talk: { name: 'Bing', main: true, ...bing(TALK, TALKS) }, video: { name: 'Bing', main: true, ...bing(VIDEO, VIDEOS) },
    dailymotion: { name: 'Dailymotion', main: true, url: (q, o) => `https://api.dailymotion.com/videos?fields=title,url,description,created_time,duration&sort=relevance&limit=12&page=${o.page}&search=${enc(q)}`, read: t => json(t).list.map(v => ({ title: strip(v.title), url: v.url, text: [length(v.duration), clip(v.description, 180)].filter(Boolean).join('. '), t: v.created_time * 1000 })) },
    peertube: { name: 'PeerTube', url: (q, o) => `https://sepiasearch.org/api/v1/search/videos?count=10&start=${(o.page - 1) * 10}&nsfw=false&search=${enc(q)}`, read: t => json(t).data.map(v => ({ title: strip(v.name), url: v.url, text: [length(v.duration), clip(v.description, 180)].filter(Boolean).join('. '), t: day(v.publishedAt) })) },
    github: { name: 'GitHub', main: true, url: (q, o) => `https://api.github.com/search/repositories?per_page=12&page=${o.page}&q=${enc(q)}`, read: t => json(t).items.map(r => ({ title: r.full_name, url: r.html_url, text: `${clip(r.description, 200)} ${r.stargazers_count.toLocaleString('en')} stars${r.language ? ', ' + r.language : ''}`.trim() })) },
    mdn: { name: 'MDN', url: (q, o) => `https://developer.mozilla.org/api/v1/search?locale=en-US&page=${o.page}&q=${enc(q)}`, read: t => json(t).documents.map(d => ({ title: d.title, url: 'https://developer.mozilla.org' + d.mdn_url, text: clip(d.summary) })) },
    npm: { name: 'npm', url: (q, o) => `https://registry.npmjs.org/-/v1/search?size=6&from=${(o.page - 1) * 6}&text=${enc(q)}`, read: t => json(t).objects.map(({ package: p }) => ({ title: p.name, url: 'https://www.npmjs.com/package/' + p.name, text: clip(p.description) })) },
    crossref: { name: 'Crossref', main: true, url: (q, o) => `https://api.crossref.org/works?rows=12&offset=${(o.page - 1) * 12}&select=title,URL,author,issued,container-title&query=${enc(q)}`, read: t => json(t).message.items.filter(w => w.title?.[0]).map(w => ({ title: strip(w.title[0]), url: w.URL, text: [(w.author || []).slice(0, 3).map(a => a.family).filter(Boolean).join(', '), w['container-title']?.[0], w.issued?.['date-parts']?.[0]?.[0]].filter(Boolean).map(strip).join('. ') })) },
    arxiv: { name: 'arXiv', url: (q, o) => `https://export.arxiv.org/api/query?max_results=8&start=${(o.page - 1) * 8}&search_query=all:${enc(q)}`, read: t => items(t, 'entry').map(i => ({ title: strip(tag(i, 'title')), url: strip(tag(i, 'id')).replace('http:', 'https:'), text: clip(tag(i, 'summary')), t: day(tag(i, 'published')) })) },
    books: { name: 'Open Library', url: (q, o) => `https://openlibrary.org/search.json?limit=5&page=${o.page}&fields=key,title,author_name,first_publish_year&q=${enc(q)}`, read: t => json(t).docs.map(d => ({ title: d.title, url: 'https://openlibrary.org' + d.key, text: ['Book', d.author_name?.slice(0, 2).join(', '), d.first_publish_year].filter(Boolean).join('. ') })) },
    commons: { name: 'Wikimedia Commons', main: true, url: (q, o) => `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=24&gsroffset=${(o.page - 1) * 24}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=420&gsrsearch=${enc(q)}`, read: t => Object.values(json(t).query?.pages || {}).sort((a, b) => a.index - b.index).filter(p => /^image\//.test(p.imageinfo?.[0].mime)).map(p => { const i = p.imageinfo[0]; return { title: p.title.replace(/^[^:]+:|\.\w+$/g, ''), url: i.descriptionurl, thumb: i.thumburl, w: i.thumbwidth, h: i.thumbheight }; }) },
    openverse: { name: 'Openverse', main: true, url: (q, o) => `https://api.openverse.org/v1/images/?page_size=20&page=${o.page}&q=${enc(q)}`, read: t => json(t).results.map(r => ({ title: strip(r.title), url: r.foreign_landing_url, thumb: r.thumbnail, w: r.width, h: r.height })) },
  };
  const KINDS = {
    all: ['bing', 'brave', 'searx', 'marginalia', 'wiki'], images: ['openverse', 'commons'], news: ['news', 'hacker'], videos: ['video', 'dailymotion', 'peertube'],
    talk: ['talk', 'hacker', 'stack'], code: ['github', 'stack', 'mdn', 'npm'], study: ['crossref', 'arxiv', 'wiki', 'books'],
  };
  const WEIGHT = { clips: .25, dailymotion: .7, peertube: .4, marginalia: .45, wiki: .5, stack: .7, hacker: .5, npm: .5, books: .5, mdn: .9 };
  const HOSTS = ['www.bing.com', 'api.search.brave.com', 'api2.marginalia-search.com', 'api.stackexchange.com', 'hn.algolia.com', 'api.github.com', 'developer.mozilla.org', 'registry.npmjs.org', 'api.crossref.org', 'export.arxiv.org', 'openlibrary.org', 'commons.wikimedia.org', 'api.openverse.org', 'api.dailymotion.com', 'sepiasearch.org', 'api.dictionaryapi.dev', 'api.frankfurter.dev', 'geocoding-api.open-meteo.com', 'api.open-meteo.com'];
  /** The only addresses the app may fetch for the search page. */
  const allowed = (url, searx) => { let u; try { u = new URL(url); } catch { return false; } if (searx) try { const s = new URL(searx); if (u.origin === s.origin && u.pathname.endsWith('/search')) return true; } catch {} return u.protocol === 'https:' && !u.port && !u.username && (HOSTS.includes(u.hostname) || /^[a-z]{2,3}\.wikipedia\.org$/.test(u.hostname)); };
  // The same search, on another engine's own site.
  const ELSEWHERE = [['Google', 'https://www.google.com/search?q='], ['Bing', 'https://www.bing.com/search?q='], ['DuckDuckGo', 'https://duckduckgo.com/?q='], ['Brave Search', 'https://search.brave.com/search?q='], ['Startpage', 'https://www.startpage.com/do/search?q='], ['Ecosia', 'https://www.ecosia.org/search?q='], ['Qwant', 'https://www.qwant.com/?q='], ['Mojeek', 'https://www.mojeek.com/search?q='], ['Kagi', 'https://kagi.com/search?q='], ['Yahoo', 'https://search.yahoo.com/search?p='], ['Yandex', 'https://yandex.com/search/?text='], ['Baidu', 'https://www.baidu.com/s?wd=']];
  const BEST = { images: ['Google Images', 'https://www.google.com/search?udm=2&q='], news: ['Google News', 'https://news.google.com/search?q='], videos: ['YouTube', 'https://www.youtube.com/results?search_query='], talk: ['Reddit', 'https://www.reddit.com/search/?q='] };
  /** Where to send a search that needs more than we found. */
  const best = kind => BEST[kind] || ELSEWHERE[0];

  const sourcesFor = (kind, q, o) => (KINDS[kind] || KINDS.all).concat((!KINDS[kind] || kind === 'all') && looksLikeCode(q) ? ['stack', 'mdn'] : []).filter(id => !SOURCES[id].needs || o[SOURCES[id].needs]);
  const looksLikeCode = q => /\b(error|exception|undefined|function|array|regex|css|html|javascript|typescript|python|java|kotlin|rust|golang|sql|git|npm|api|react|linux|bash|docker)\b|[{}();]|=>|\w+\.\w+\(/i.test(q);
  const domain = u => { try { return new URL(u).hostname.replace(/^(www|m|mobile|amp)\./, ''); } catch { return ''; } };
  const TRACK = /^(utm_\w+|gclid|fbclid|msclkid|yclid|mc_eid|igshid|ref_src)$/i;
  function tidy(u) { try { const x = new URL(u); if (!/^https?:$/.test(x.protocol)) return null; for (const k of [...x.searchParams.keys()]) if (TRACK.test(k)) x.searchParams.delete(k); return x.href; } catch { return null; } }
  const same = u => { const x = new URL(u); x.searchParams.sort(); return domain(u) + x.pathname.replace(/\/(index\.\w+)?$/, '').toLowerCase() + x.search; };
  const words = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  const ruleFor = (rules, d) => { for (let p = d; p.includes('.'); p = p.slice(p.indexOf('.') + 1)) if (rules?.[p]) return rules[p]; return 0; };

  /**
   * Reciprocal rank fusion: a page scores by how high each source put it, so what several agree on rises.
   * lists: { sourceId: [{ title, url, text }] }. rules: { 'site.com': 2 pinned | 1 raised | -1 lowered | -2 hidden }.
   */
  function merge(lists, { q = '', rules = {}, limit = 60 } = {}) {
    const all = new Map(), want = words(q); let hidden = 0;
    for (const [id, list] of Object.entries(lists)) (list || []).forEach((r, i) => {
      const url = r.title && tidy(r.url); if (!url) return;
      const site = domain(url), rule = ruleFor(rules, site); if (rule === -2) { hidden++; return; }
      const k = same(url), have = all.get(k) || { ...r, url, site, rule, score: 0, from: [] }; if (have.from.includes(id)) return;
      const text = words(r.title + ' ' + (r.text || '')), hit = want.length ? want.filter(w => text.some(t => t.startsWith(w))).length / want.length : 1;
      const exact = id === 'wiki' && words(r.title).join(' ') === want.join(' ');
      have.score += (exact ? 1.6 : (WEIGHT[id] || 1) * (.45 + .55 * hit)) / (8 + i); have.from.push(id);
      if ((r.text || '').length > (have.text || '').length) have.text = r.text; if (url.startsWith('https:')) have.url = url; have.t ||= r.t; all.set(k, have);
    });
    const list = [...all.values()]; for (const r of list) r.score *= { 1: 2.2, '-1': .3 }[r.rule] || 1;
    list.sort((a, b) => (b.rule === 2) - (a.rule === 2) || b.score - a.score);
    // No single site may fill the page: from its third result on, each one waits further down.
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
  const UNITS = { length: { m: 1, km: 1e3, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, in: .0254, nmi: 1852 }, mass: { kg: 1, g: .001, mg: 1e-6, t: 1e3, lb: .45359237, oz: .028349523125, st: 6.35029318 }, volume: { l: 1, ml: .001, gal: 3.785411784, qt: .946352946, pt: .473176473, cup: .2365882365, floz: .0295735295625 }, speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: .44704, knot: .514444 }, data: { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1048576, gib: 1073741824 }, time: { s: 1, min: 60, h: 3600, day: 86400, week: 604800, year: 31557600 }, area: { m2: 1, km2: 1e6, ha: 1e4, acre: 4046.8564224, ft2: .09290304 }, temperature: { c: 1, f: 1, k: 1 } };
  const ALIAS = { metre: 'm', meter: 'm', kilometre: 'km', kilometer: 'km', centimetre: 'cm', centimeter: 'cm', millimetre: 'mm', millimeter: 'mm', mile: 'mi', yard: 'yd', foot: 'ft', feet: 'ft', inch: 'in', inche: 'in', kilogram: 'kg', kilo: 'kg', gram: 'g', tonne: 't', ton: 't', pound: 'lb', ounce: 'oz', stone: 'st', litre: 'l', liter: 'l', millilitre: 'ml', milliliter: 'ml', gallon: 'gal', quart: 'qt', pint: 'pt', kph: 'km/h', kmh: 'km/h', second: 's', sec: 's', minute: 'min', hour: 'h', hr: 'h', celsius: 'c', fahrenheit: 'f', kelvin: 'k', '°c': 'c', '°f': 'f', hectare: 'ha', byte: 'b', 'م': 'm', 'متر': 'm', 'كم': 'km', 'سم': 'cm', 'ميل': 'mi', 'قدم': 'ft', 'كجم': 'kg', 'كيلو': 'kg', 'غرام': 'g', 'رطل': 'lb', 'لتر': 'l' };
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

  const api = { SOURCES, KINDS, HOSTS, ELSEWHERE, best, onTopic, sourcesFor, allowed, merge, calc, convert, money, weather, define, langOf, domain, words, strip, clip, arabic, ruleFor };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Engine = api;
})(globalThis);
