// The page of Zord Engine. Everything found on the web is shown as text, never as markup.
const params = new URLSearchParams(location.search), Q = (params.get('q') || '').trim().slice(0, 400), KIND = Object.hasOwn(Engine.KINDS, params.get('k')) ? params.get('k') : 'all';
const AR = zord.lang === 'ar';
const T = AR ? { hint: 'ابحث في Google', search: 'بحث', all: 'الكل', images: 'صور', news: 'أخبار', videos: 'فيديو', talk: 'نقاشات', code: 'برمجة', study: 'دراسة', asking: n => `نسأل ${n}…`, found: (n, s) => `${n} نتيجة من ${s}`, silent: s => `لم يُجب: ${s}.`, odd: s => `رفضنا نتائج ${s} لأنها لا تطابق بحثك.`, go: n => `ابحث في ${n}`, none: 'لا توجد نتائج. جرّب كلمات أقل أو أبسط.', dead: 'لم يُجب أي مصدر. تحقق من اتصالك ثم حاول مجددًا.', retry: 'حاول مجددًا', more: 'المزيد من النتائج', late: n => `وصلت ${n} نتائج إضافية`, show: 'اعرضها', hiddenN: n => `أُخفيت ${n} من مواقع حظرتها.`, by: s => `عثر عليها: ${s}.`, sites: d => `ماذا تريد من ${d}؟`, pin: 'ثبّت أولًا', up: 'ارفع', norm: 'عادي', down: 'اخفض', block: 'أخفِ', beside: 'افتح بجانب النتائج', else: 'ابحث نفسه في', sbs: 'جنبًا إلى جنب مع Google', asked: 'من سألنا', got: n => `${n} نتيجة`, no: 'لم يجب', sources: 'المصادر وقواعدك', save: 'حفظ', cancel: 'إلغاء', read: 'اقرأ في ويكيبيديا', feels: 'المحسوسة', why: 'لماذا هذه النتيجة؟', pinned: 'مثبّت', gkey: 'مفتاح Google', gcx: 'معرّف محرك البحث (cx)', gkeyP: 'من console.cloud.google.com: فعّل Custom Search API ثم أنشئ مفتاحًا. يبقى على هذا الجهاز.', gcxP: 'من programmablesearchengine.google.com: أنشئ محركًا يبحث في الويب كله، وخذ المعرّف من الرابط.', need: 'هذه الصفحة تسأل Google مباشرة، وتحتاج مفتاحًا ومعرّفًا مرة واحدة.', needP: 'بلا مفتاح لا يمكن قراءة نتائج Google هنا. يمكنك البحث في Google نفسه الآن، أو وضع المفتاح من الإعدادات.', open: 'أكمل في Google', braveP: 'يضيف فهرس Brave الكامل. تحصل على المفتاح من brave.com/search/api.', searx: 'خادم SearXNG خاص بك', searxP: 'عنوان خادمك. يجب أن يسمح بصيغة JSON.', rules: 'مواقع غيّرت ترتيبها', bad: 'أدخل عنوانًا يبدأ بـ https:// أو http://' }
  : { hint: 'Search Google', search: 'Search', all: 'All', images: 'Images', news: 'News', videos: 'Videos', talk: 'Talk', code: 'Code', study: 'Study', asking: n => `Asking ${n}…`, found: (n, s) => `${n} results from ${s}`, silent: s => `${s} didn’t answer.`, odd: s => `${s} sent results that don’t match your search, so they were left out.`, go: n => `Search ${n}`, none: 'Nothing found. Try fewer or simpler words.', dead: 'No source answered. Check your connection, then try again.', retry: 'Try again', more: 'More results', late: n => `${n} more results came in.`, show: 'Show them', hiddenN: n => `${n} hidden from sites you blocked.`, by: s => `Found by ${s}.`, sites: d => `From now on, ${d} should be:`, pin: 'Pinned first', up: 'Higher', norm: 'Normal', down: 'Lower', block: 'Hidden', beside: 'Open beside results', else: 'Same search elsewhere', sbs: 'Side by side with Google', asked: 'Who was asked', got: n => `${n} results`, no: 'didn’t answer', sources: 'Sources and your rules', save: 'Save', cancel: 'Cancel', read: 'Read on Wikipedia', feels: 'Feels like', why: 'Why this result?', pinned: 'Pinned', gkey: 'Google key', gcx: 'Search engine id (cx)', gkeyP: 'From console.cloud.google.com: enable Custom Search API, then make a key. It stays on this device.', gcxP: 'From programmablesearchengine.google.com: make an engine that searches the whole web, and copy its id.', need: 'This page asks Google directly, and needs a key and an id once.', needP: 'Without a key, Google\u2019s results cannot be read here. Carry on at Google itself now, or add the key in settings.', open: 'Carry on at Google', braveP: 'Adds Brave’s full index of the web. Get a key at brave.com/search/api.', searx: 'Your own SearXNG server', searxP: 'Its address. The server must allow the JSON format.', rules: 'Sites you’ve moved', bad: 'Enter an address that starts with https:// or http://' };
const ICON = { all: 'layers', images: 'image', news: 'newspaper', videos: 'play', talk: 'message-circle', code: 'code', study: 'book-open' };
const names = ids => new Intl.ListFormat(AR ? 'ar' : 'en').format([...new Set(ids.map(i => Engine.SOURCES[i].name))]), link = (q, k) => '?q=' + encodeURIComponent(q) + (k && k !== 'all' ? '&k=' + k : '');
document.documentElement.lang = AR ? 'ar' : 'en'; document.documentElement.dir = AR ? 'rtl' : 'ltr'; document.title = Q ? Q + ' – Google' : 'Google – Zord';

window.searchWith = 'google'; // a search from this page stays here, whatever the default is
const q = $('#q'), sugs = $('#sugs'), box = omnibox(q, sugs, { onState: n => { sugs.hidden = !n || !q.value || document.activeElement !== q; q.setAttribute('aria-expanded', String(!sugs.hidden)); } });
q.value = Q; q.placeholder = q.ariaLabel = T.hint; $('#ask').innerHTML = icon('search', 21); $('#ask').ariaLabel = T.search;
$('#f').onsubmit = e => { e.preventDefault(); if (q.value.trim()) call('go', { text: q.value, engine: 'google' }); }; q.onblur = () => { sugs.hidden = true; };
$('#kinds').append(...Object.keys(Engine.KINDS).map(k => h('a', { href: link(Q, k), 'aria-current': k === KIND && Q ? 'page' : null, onclick: Q ? null : e => { e.preventDefault(); if (q.value.trim()) location.search = link(q.value.trim(), k); else q.focus(); } }, h('span', { icon: [ICON[k], 17] }), T[k])));
document.body.classList.toggle('home', !Q); document.body.classList.toggle('wide', KIND === 'images');

let info, lists = {}, state = {}, page = 1, opened, shown = 0, held = false;
const fetchText = url => call('engineGet', url).then(t => { if (typeof t !== 'string') throw new Error('no answer'); return t; });
const opt = () => ({ page, lang: info.lang, key: info.key, cx: info.cx });
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms))]);

async function ask() {
  const ids = Engine.sourcesFor(KIND, Q, opt()), o = opt(); $('#wait').textContent = T.asking(names(ids)); let first = true;
  const early = setTimeout(() => { if (first && Object.values(lists).some(l => l.length)) { first = false; render(); } }, 1100);
  await Promise.all(ids.map(async id => {
    const s = Engine.SOURCES[id]; state[id] ??= { n: 0 };
    try {
      const once = async () => s.read(await within(fetchText(s.url(Q, o)), 7000), Q, o); let got;
      try { got = await once(); } catch (e) { if (e.message !== 'unrelated') throw e; got = await once(); }
      lists[id] = (lists[id] || []).concat(got); state[id].n += got.length; state[id].failed = false;
    } catch (e) { state[id].failed = true; state[id].odd = e.message === 'unrelated'; }
    // The first good answer is shown at once. Later ones join in only while nobody is reading yet, so nothing moves under a finger.
    if (s.main && lists[id]?.length && first) { first = false; render(); } else if (!first) held ? late() : render();
  })); clearTimeout(early); if (first || !held) render(); else late(); finish(ids);
}
const now = () => Engine.merge(lists, { q: Q, rules: info.rules, limit: 200 });
function late() { const n = now().results.length - shown; if (n > 0) $('#wait').replaceChildren(T.late(n) + ' ', h('button', { onclick: () => { render(); finish(Object.keys(state)); } }, T.show)); }
const problems = bad => { const odd = bad.filter(i => state[i].odd), quiet = bad.filter(i => !state[i].odd); return [quiet.length ? T.silent(names(quiet)) + ' ' : '', odd.length ? T.odd(names(odd)) + ' ' : ''].join(''); };
function finish(ids) {
  const good = ids.filter(i => state[i].n), bad = ids.filter(i => state[i].failed), m = now(), w = $('#wait'); if (w.querySelector('button') && good.length) return tail(ids);
  w.replaceChildren(...(good.length ? [T.found(m.results.length, names(good)) + (AR ? '. ' : '. '), problems(bad), m.hidden ? T.hiddenN(m.hidden) : ''] : bad.length === ids.length ? [T.dead + ' ', h('button', { onclick: () => location.reload() }, T.retry)] : [T.none + ' ', problems(bad)]));
  // When the big indexes have little to offer, say so by offering the place that does.
  if (!ids.some(i => Engine.SOURCES[i].main && state[i].n) || m.results.length < 5) { const [n, u] = Engine.best(KIND); $('#answer').querySelector('.better')?.remove(); $('#answer').append(h('a', { className: 'btn main better', href: u + encodeURIComponent(Q), rel: 'noreferrer' }, T.go(n))); }
  tail(ids);
}
function render() {
  const { results } = now(); shown = results.length;
  $('#list').replaceChildren(...(KIND === 'images' ? [h('div', { className: 'pics' }, results.filter(r => /^https:\/\//.test(r.thumb || '')).map(r => h('a', { href: r.url, rel: 'noreferrer', style: `flex-basis:${Math.round(200 * Math.min(2.2, Math.max(.6, (r.w || 4) / (r.h || 3))))}px` }, h('img', { src: r.thumb, alt: r.title, loading: 'lazy', onerror: e => e.target.parentNode.remove() }), h('span', {}, `${r.title}, ${r.site}`))))] : results.map(row)));
}
const ago = t => { const d = (t - Date.now()) / 864e5, f = new Intl.RelativeTimeFormat(AR ? 'ar' : 'en', { numeric: 'auto' }); return d < -365 ? new Date(t).toLocaleDateString(AR ? 'ar' : 'en', { year: 'numeric', month: 'short' }) : d < -30 ? f.format(Math.round(d / 30), 'month') : d < -1 ? f.format(Math.round(d), 'day') : f.format(Math.min(0, Math.round(d * 24)), 'hour'); };
function row(r) {
  const most = Math.max(2, Object.values(state).filter(s => s.n).length), key = r.url, path = (() => { try { return decodeURIComponent(new URL(r.url).pathname).split('/').filter(Boolean).slice(0, 3).join(' › '); } catch { return ''; } })();
  const el = h('article', { className: 'r' }, h('a', { href: r.url, rel: 'noreferrer' }, h('div', { className: 'at' }, fav({ url: r.url }, 20), h('span', {}, h('b', {}, r.site), path && ' › ' + path)), h('h2', {}, r.title)),
    h('button', { className: 'by', title: T.why, 'aria-label': `${T.why} ${T.by(names(r.from))}`, 'aria-expanded': String(opened === key), onclick: () => { opened = opened === key ? null : key; el.replaceWith(row(r)); } }, r.rule === 2 ? h('span', { className: 'pin' }, T.pinned) : null, h('span', { className: 'plates' }, Array.from({ length: Math.min(most, 5) }, (_, i) => h('i', { className: i < r.from.length ? '' : 'off' })))),
    r.text || r.t ? h('p', {}, r.t && ['news', 'talk', 'hacker'].some(k => k === KIND || r.from.includes(k)) ? h('time', {}, ago(r.t) + ' – ') : null, r.text) : null, opened === key ? why(r) : null); return el;
}
const setRule = async (d, v) => { await call('engineRule', { site: d, level: v }); info = await call('engineInfo'); };
const why = r => h('div', { className: 'why' }, h('p', {}, T.by(names(r.from))), h('p', {}, T.sites(r.site)), h('div', { className: 'acts' }, [[2, 'pin'], [1, 'up'], [0, 'norm'], [-1, 'down'], [-2, 'block']].map(([v, k]) => h('button', { className: 'btn' + (r.rule === v ? ' on' : ''), 'aria-pressed': String(r.rule === v), onclick: async () => { await setRule(r.site, v); if (v === -2) opened = null; render(); finish(Object.keys(state)); } }, T[k]))), zord.android ? null : h('div', { className: 'acts', style: 'margin-top:12px' }, h('button', { className: 'btn', onclick: () => call('beside', r.url) }, T.beside)));
function tail(ids) {
  const canMore = page < 5 && ids.some(i => state[i].n), e = encodeURIComponent(Q);
  $('#end').replaceChildren(...[canMore && h('button', { className: 'btn main more', onclick: async ev => { ev.target.disabled = true; page++; held = false; const y = scrollY; await ask(); scrollTo(0, y); } }, T.more), h('h3', {}, T.else), h('div', { className: 'else' }, zord.android ? null : h('button', { className: 'btn', onclick: () => call('beside', Engine.ELSEWHERE[0][1] + e) }, T.sbs), [...(Engine.best(KIND) === Engine.ELSEWHERE[0] ? [] : [Engine.best(KIND)]), ...Engine.ELSEWHERE].map(([n, u]) => h('a', { className: 'btn', href: u + e, rel: 'noreferrer' }, n))),
    h('h3', {}, T.asked), h('ul', { className: 'src' }, ids.map(i => h('li', {}, `${Engine.SOURCES[i].name}: ${state[i].failed && !state[i].n ? (state[i].odd ? T.odd(Engine.SOURCES[i].name) : T.no) : T.got(state[i].n)}`))), h('button', { className: 'btn', style: 'margin-top:12px', onclick: settings }, T.sources), h('p', { id: 'more-app' }, AR ? 'لا يستطيع أي موقع قراءة Bing مباشرة، لذلك تبحث هذه الصفحة في مصادر أقل من التطبيق. ' : 'No website can read Bing directly, so this page asks fewer places than the app does. ', h('a', { href: 'app/' }, AR ? 'نزّل تطبيق أندرويد' : 'Get the Android app'))].filter(Boolean));
}
function settings() {
  const k = h('input', { id: 'gk', className: 'field', value: info.key || '', autocomplete: 'off', dir: 'ltr' }),
    c = h('input', { id: 'gc', className: 'field', value: info.cx || '', autocomplete: 'off', dir: 'ltr' }),
    d = $('#dlg'), rules = Object.entries(info.rules), word = { 2: 'pin', 1: 'up', '-1': 'down', '-2': 'block' };
  d.replaceChildren(h('h2', {}, T.sources),
    h('form', { onsubmit: async e => { e.preventDefault(); await call('engineSet', { key: k.value.trim(), cx: c.value.trim() }); location.reload(); } },
      h('label', { htmlFor: 'gk' }, T.gkey), k, h('p', {}, T.gkeyP),
      h('label', { htmlFor: 'gc' }, T.gcx), c, h('p', {}, T.gcxP),
      rules.length ? h('label', {}, T.rules) : null,
      h('ul', { className: 'rules' }, rules.map(([site, v]) => h('li', {}, h('span', {}, site + ': ' + T[word[v]]), h('button', { type: 'button', className: 'btn', onclick: async ev => { ev.target.closest('li').remove(); await setRule(site, 0); render(); } }, T.norm)))),
      h('div', { className: 'acts' }, h('button', { className: 'btn main' }, T.save), h('button', { type: 'button', className: 'btn', onclick: () => d.close() }, T.cancel))));
  d.showModal();
}

const reply = (big, ...rest) => $('#answer').prepend(h('div', { className: 'ans' }, h('div', { className: 'big' }, big), rest));
async function answers() {
  const sum = Engine.calc(Q); if (sum !== null) return reply(sum, h('p', {}, Q)); const u = Engine.convert(Q); if (u) return reply(u.value, h('p', {}, u.from));
  const get = async url => JSON.parse(await within(fetchText(url), 6000)), m = Engine.money(Q), w = Engine.weather(Q), d = Engine.define(Q), num = n => n.toLocaleString(AR ? 'ar' : 'en', { maximumFractionDigits: 2 });
  if (m) { const r = await get(`https://api.frankfurter.dev/v1/latest?base=${m.a}&symbols=${m.b}`); if (r.rates?.[m.b]) return reply(`${num(m.n * r.rates[m.b])} ${m.b}`, h('p', {}, `${num(m.n)} ${m.a}, ${r.date}`)); }
  if (w) { const g = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=${info.lang}&name=${encodeURIComponent(w)}`)).results?.[0]; if (!g) return;
    const f = await get(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`), deg = n => Math.round(n) + '°';
    return reply(`${deg(f.current.temperature_2m)} ${sky(f.current.weather_code)}`, h('p', {}, `${g.name}${g.country ? (AR ? '، ' : ', ') + g.country : ''}. ${T.feels} ${deg(f.current.apparent_temperature)}`), h('div', { className: 'days' }, f.daily.time.map((t, i) => h('span', {}, h('b', {}, new Date(t + 'T12:00').toLocaleDateString(AR ? 'ar' : 'en', { weekday: 'short' })), `${deg(f.daily.temperature_2m_max[i])} / ${deg(f.daily.temperature_2m_min[i])}`)))); }
  if (d) { const r = (await get('https://api.dictionaryapi.dev/api/v2/entries/en/' + d))[0]; return reply(r.word, r.phonetic && h('p', {}, r.phonetic), h('ol', {}, r.meanings.flatMap(x => x.definitions.slice(0, 2).map(y => h('li', {}, `${x.partOfSpeech}: ${y.definition}`))).slice(0, 4))); }
}
const sky = c => { const i = c === 0 ? 0 : c < 4 ? 1 : c < 50 ? 2 : c < 70 || (c > 79 && c < 83) ? 3 : c < 90 ? 4 : 5; return (AR ? ['صحو', 'غائم جزئيًا', 'ضباب', 'مطر', 'ثلج', 'عواصف رعدية'] : ['Clear', 'Cloudy', 'Fog', 'Rain', 'Snow', 'Thunderstorm'])[i]; };
async function card() {
  if (Q.length > 80 || Engine.calc(Q)) return; const l = Engine.langOf(Q, info.lang), at = `https://${l}.wikipedia.org`;
  const found = JSON.parse(await fetchText(`${at}/w/api.php?action=query&format=json&list=search&srlimit=1&srsearch=${encodeURIComponent(Q)}`)).query.search[0]; if (!found) return;
  // Shown only when the article is really about this, not for any page that mentions it.
  const a = Engine.words(Q), b = Engine.words(found.title); if (!a.every(x => b.includes(x)) && !b.every(x => a.includes(x))) return;
  const s = JSON.parse(await fetchText(`${at}/api/rest_v1/page/summary/${encodeURIComponent(found.title.replace(/ /g, '_'))}`)); if (s.type !== 'standard') return; const pic = s.thumbnail?.source;
  $('#card').replaceChildren(h('article', { dir: s.dir }, pic && /^https:\/\/upload\.wikimedia\.org\//.test(pic) ? h('img', { src: pic, alt: '' }) : null, h('div', {}, h('h2', {}, s.title), s.description && h('small', {}, s.description), h('p', {}, Engine.clip(s.extract, 420)), h('a', { href: `${at}/wiki/${encodeURIComponent(found.title.replace(/ /g, '_'))}`, rel: 'noreferrer' }, T.read))));
}
const hold = () => { held = true; };
$('#list').addEventListener('pointermove', e => { if (e.movementX || e.movementY) hold(); }); addEventListener('scroll', hold, { passive: true }); addEventListener('touchstart', hold, { passive: true });
// j and k or the arrow keys move through results; / returns to the search box.
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) || $('#dlg').open) return; if (e.key === '/') { e.preventDefault(); return q.select(); }
  const by = { j: 1, k: -1 }[e.key]; if (!by) return; const l = [...document.querySelectorAll('.r>a,.pics a')]; if (!l.length) return; hold(); const i = l.indexOf(document.activeElement); l[Math.max(0, Math.min(l.length - 1, i + by))].focus();
});
function needGoogle() {
  $('#wait').replaceChildren(T.need);
  $('#answer').append(h('div', { className: 'ans' }, h('div', { className: 'big' }, 'Google'), h('p', {}, T.needP),
    h('div', { className: 'acts' }, h('button', { className: 'btn main', type: 'button', onclick: settings }, T.sources),
      h('a', { className: 'btn', href: 'https://www.google.com/search?q=' + encodeURIComponent(Q), rel: 'noreferrer' }, T.open))));
}
(async () => { info = await call('engineInfo'); paint(info.theme); if (!Q) return void ((!info.key || !info.cx) ? (needGoogle(), q.focus()) : q.focus()); if (!info.key || !info.cx) return void needGoogle(); if (KIND === 'all') { answers().catch(() => {}); card().catch(() => {}); } ask(); })();
