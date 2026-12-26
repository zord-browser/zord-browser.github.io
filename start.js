const S = zord.settings, AR = zord.lang === 'ar', CHAT = 'https://rawcdn.githack.com/Zord-Chat/zord-chat.github.io/main/v115/';
const T = AR ? { every: 'ابحث أو اكتب عنوانًا', into: e => `ابحث في ${e} أو اكتب عنوانًا`, chat: 'محادثات ومكالمات وقصص وريلز', get: 'التطبيق', getP: 'لأندرويد، أو ثبّته من هنا', add: 'إضافة موقع', edit: 'تعديل الموقع', name: 'الاسم', addr: 'العنوان، مثل example.com', bad: 'اكتب عنوان موقع، مثل example.com', remove: 'حذف', cancel: 'إلغاء', save: 'حفظ', done: 'تم', settings: 'الإعدادات', on: 'شغّل الموسيقى', off: 'أوقف الموسيقى', hi: ['تصبح على خير', 'صباح الخير', 'مساء الخير', 'مساء الخير'], comma: '، ',
    language: 'اللغة', look: 'المظهر', custom: 'لونك', dark: 'نسخة داكنة من لونك', corners: 'الزوايا', shapes: { cut: 'مقصوصة', round: 'دائرية', square: 'مربعة' }, engine: 'محرك البحث', engineOne: 'واحد فقط: Google', engineSetup: 'مفتاح Google وإعداداته', suggest: 'اقتراحات أثناء الكتابة', suggestP: 'ما تكتبه يصل إلى ويكيبيديا. أوقفها فلا يخرج شيء حتى تبحث.', wall: 'الخلفية', walls: { ribbon: 'شريط Z', stars: 'نجوم', waves: 'أمواج', bubbles: 'فقاعات', photo: 'صورتك', still: 'ثابتة' }, speed: 'سرعة الخلفية', photoBad: 'تعذّر فتح هذه الصورة. جرّب صورة أخرى.', clock: 'الساعة والتحية', yours: 'اسمك', intro: 'حركة الافتتاح', music: 'الموسيقى', tracks: { drift: 'هادئة', pulse: 'نابضة', rain: 'مطر' }, volume: 'مستوى الصوت', sites: 'مواقعك', editIt: t => `تعديل ${t}`, install: 'ثبّت Zord على هذا الجهاز', stays: 'كل ما تختاره هنا يبقى في هذا المتصفح.', reset: 'أعد كل شيء كما كان', sure: 'اضغط مرة أخرى للتأكيد' }
  : { every: 'Search or type an address', into: e => `Search ${e} or type an address`, chat: 'Chats, calls, stories and reels', get: 'Get the app', getP: 'For Android, or install it here', add: 'Add site', edit: 'Edit site', name: 'Name', addr: 'Address, such as example.com', bad: 'Enter a web address, such as example.com', remove: 'Remove', cancel: 'Cancel', save: 'Save', done: 'Done', settings: 'Settings', on: 'Turn music on', off: 'Turn music off', hi: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'], comma: ', ',
    language: 'Language', look: 'Look', custom: 'Your colour', dark: 'Dark version of your colour', corners: 'Corners', shapes: { cut: 'Cut', round: 'Round', square: 'Square' }, engine: 'Search engine', engineOne: 'One only: Google', engineSetup: 'Google key and settings', suggest: 'Suggestions while you type', suggestP: 'What you type goes to Wikipedia. Turn this off and nothing is sent until you search.', wall: 'Wallpaper', walls: { ribbon: 'Z ribbon', stars: 'Stars', waves: 'Waves', bubbles: 'Bubbles', photo: 'Your picture', still: 'Still' }, speed: 'Wallpaper speed', photoBad: 'That picture couldn’t be opened. Try another.', clock: 'Clock and greeting', yours: 'Your name', intro: 'Opening animation', music: 'Music', tracks: { drift: 'Drift', pulse: 'Pulse', rain: 'Rain' }, volume: 'Volume', sites: 'Your sites', editIt: t => `Edit ${t}`, install: 'Install Zord on this device', stays: 'Everything you choose here stays in this browser.', reset: 'Put everything back as it was', sure: 'Press again to confirm' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const q = $('#q'), list = $('#sugs'); q.setAttribute('aria-label', T.every);
const box = omnibox(q, list, { onState: n => { list.hidden = !n || !q.value; q.setAttribute('aria-expanded', String(!list.hidden)); } });
$('#s').onsubmit = e => { e.preventDefault(); };
q.addEventListener('blur', () => { list.hidden = true; }); q.addEventListener('focus', () => { if (q.value) box.update(); });
const cog = $('#cog'); cog.innerHTML = icon('settings', 22); cog.title = T.settings; cog.setAttribute('aria-label', T.settings); cog.onclick = settings;
let look, moving = true;

async function load() {
  const d = await call('newtab'); paint(d.theme); $('meta[name=theme-color]').content = d.theme.frame; q.placeholder = d.engine === 'Zord Engine' || innerWidth < 480 ? T.every : T.into(d.engine);
  $('#dial').replaceChildren(...d.dial.map((s, i) => { let t; const stop = () => clearTimeout(t);
      return h('a', { className: 'd', href: s.url, rel: 'noreferrer', draggable: false, oncontextmenu: e => { e.preventDefault(); stop(); edit(s, i); }, ontouchstart: () => { t = setTimeout(() => edit(s, i), 600); }, ontouchmove: stop, ontouchend: stop }, fav(s, 36), h('span', {}, s.title)); }),
    h('button', { className: 'd add', onclick: () => edit() }, h('span', { className: 'p', icon: 'plus' }), h('span', {}, T.add)));
  $('#chat').replaceChildren(h('img', { src: 'zordia-192.png', width: 46, height: 46, alt: '' }), h('span', {}, h('b', {}, 'Zordia'), h('small', {}, T.chat))); $('#chat').href = CHAT;
  [...$('#dial').children].forEach((el, i) => el.style.setProperty('--i', i));
  $('#get').hidden = zord.installed; $('#get').replaceChildren(h('span', { icon: ['download', 20] }), h('span', {}, h('b', {}, T.get), h('small', {}, T.getP)));
  const mute = $('#mute'); mute.title = d.music ? T.off : T.on; mute.setAttribute('aria-label', mute.title); mute.innerHTML = icon(d.music ? 'volume-2' : 'volume-x', 20); mute.onclick = () => { zord.set({ music: !S.music }); sound(); load(); };
  hello = d.clock ? d.name : null; greet();
  look = d.theme; style = d.wallpaper; speed = d.speed; const pic = style === 'photo' && localStorage.zordPhoto; if (style === 'photo' && !pic) style = 'ribbon'; document.body.style.backgroundImage = pic ? `linear-gradient(rgba(12,4,32,.32),rgba(12,4,32,.32)),url(${pic})` : ''; document.body.classList.toggle('photo', !!pic);
  moving = !['still', 'photo'].includes(style) && !calm; fit(); play();
}

// Music plays only while this page is in front, and only after you have touched it.
let song; const PLAYS = !!document.createElement('audio').canPlayType('audio/ogg; codecs=vorbis'); if (!PLAYS) $('#mute').hidden = true;
function sound() {
  if (!PLAYS) return; const src = `music/${S.track}.ogg`; if (!S.music) return void song?.pause();
  if (!song || song.dataset.src !== src) { song?.pause(); song = h('audio', { loop: true, src }); song.dataset.src = src; }
  song.volume = S.volume / 100; if (!document.hidden) song.play().catch(() => addEventListener('pointerdown', sound, { once: true }));
}
document.addEventListener('visibilitychange', () => document.hidden ? song?.pause() : sound());

function edit(s, i) {
  const t = h('input', { className: 'field', value: s?.title || '', placeholder: T.name, 'aria-label': T.name }), u = h('input', { className: 'field', dir: 'ltr', inputMode: 'url', autocapitalize: 'none', value: s?.url || '', placeholder: T.addr, 'aria-label': T.addr }), dlg = $('#edit');
  dlg.replaceChildren(h('h2', {}, s ? T.edit : T.add), h('form', { onsubmit: async e => { e.preventDefault(); if (await call('dialSet', { i, title: t.value, url: u.value }) && dlg.open) { dlg.close(); load(); } else { u.setCustomValidity(T.bad); u.reportValidity(); } } }, u, t,
    h('div', { className: 'acts' }, s && h('button', { type: 'button', className: 'btn', onclick: async () => { await call('dialRemove', i); dlg.close(); load(); } }, T.remove), h('i'), h('button', { type: 'button', className: 'btn', onclick: () => dlg.close() }, T.cancel), h('button', { className: 'btn main' }, T.save))));
  u.oninput = () => u.setCustomValidity(''); if (!dlg.open) dlg.showModal();
}

function settings() {
  const dlg = $('#set'), put = (o, redraw) => { zord.set(o); load(); if (redraw) draw(); };
  const pick = (label, key, opts, then) => h('fieldset', {}, h('legend', {}, label), h('div', { className: 'picks' }, Object.entries(opts).map(([v, name]) => h('label', { className: 'pick' }, h('input', { type: 'radio', name: key, value: v, checked: S[key] === v, onchange: () => then ? then(v) : put({ [key]: v }) }), h('span', {}, name)))));
  const flip = (label, key, note) => h('label', { className: 'line' }, h('span', {}, label, note && h('small', {}, note)), h('input', { type: 'checkbox', className: 'switch', checked: S[key], onchange: e => { put({ [key]: e.target.checked }); if (key === 'music') sound(); } }));
  const slide = (label, key, min, max, step, then) => h('label', { className: 'line' }, h('span', {}, label), h('input', { type: 'range', min, max, step, value: S[key], oninput: e => { put({ [key]: +e.target.value }); then?.(); } }));
  const photo = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
    try { const b = await createImageBitmap(e.target.files[0]), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); localStorage.zordPhoto = c.toDataURL('image/jpeg', .82); put({ wallpaper: 'photo' }, true); }
    catch { draw(); dlg.querySelector('#bad').hidden = false; } } });
  function draw() {
    const at = dlg.scrollTop, themes = { ...THEMES, custom: customTheme(S.hue, S.customDark) }, sup = CSS.supports('corner-shape', 'bevel');
    dlg.replaceChildren(...[h('header', {}, h('h2', {}, T.settings), h('button', { className: 'btn main', onclick: () => dlg.close() }, T.done)),
      zord.prompt ? h('button', { className: 'btn main wide', onclick: () => { zord.prompt.prompt(); zord.prompt.userChoice.then(() => { zord.prompt = null; draw(); }); } }, T.install) : null,
      pick(T.language, 'lang', { ar: 'العربية', en: 'English' }, v => { zord.set({ lang: v }); const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u); }),
      h('fieldset', {}, h('legend', {}, T.look), h('div', { className: 'looks' }, Object.entries(themes).map(([id, t]) => h('label', { className: 'swatch', style: `background:${t.frame};color:${t.frameInk}` }, h('input', { type: 'radio', name: 'theme', checked: S.theme === id, onchange: () => put({ theme: id }, true) }), h('span', { icon: ['zord', 34], style: `color:hsl(${(t.plates[0] + t.plates[1]) / 2} 80% ${t.plates[2] + 8}%)` }), h('span', {}, id === 'custom' ? T.custom : t.name))))),
      S.theme === 'custom' ? slide(T.custom, 'hue', 0, 359, 1) : null, S.theme === 'custom' ? flip(T.dark, 'customDark') : null,
      pick(T.corners, 'shape', sup ? T.shapes : { round: T.shapes.round, square: T.shapes.square }),
      pick(T.wall, 'wallpaper', T.walls, v => v === 'photo' ? photo.click() : put({ wallpaper: v })), photo, h('p', { id: 'bad', hidden: true, role: 'alert' }, T.photoBad),
      slide(T.speed, 'speed', .25, 3, .25), flip(T.clock, 'clock'),
      h('label', { className: 'line' }, h('span', {}, T.yours), h('input', { className: 'field', value: S.name, maxLength: 40, autocomplete: 'given-name', oninput: e => put({ name: e.target.value.trim() }) })), flip(T.intro, 'intro'),
      h('label', { className: 'line' }, h('span', {}, T.engine, h('small', {}, T.engineOne)), h('b', {}, 'Google')), h('a', { className: 'btn', href: 'search.html', style: 'margin:0 0 10px' }, T.engineSetup), flip(T.suggest, 'suggest', T.suggestP),
      PLAYS ? [flip(T.music, 'music'), pick(T.music, 'track', T.tracks, v => { put({ track: v }); sound(); }), slide(T.volume, 'volume', 0, 100, 1, sound)] : null,
      h('fieldset', {}, h('legend', {}, T.sites), h('div', { className: 'picks' }, S.dial.map((d, i) => h('button', { className: 'btn', 'aria-label': T.editIt(d.title), onclick: () => { dlg.close(); edit(d, i); } }, d.title)))),
      h('p', {}, T.stays), h('button', { className: 'btn', onclick: e => { if (e.target.dataset.sure) { zord.reset(); try { localStorage.removeItem('zordPhoto'); } catch {} location.reload(); } else { e.target.dataset.sure = 1; e.target.textContent = T.sure; } } }, T.reset)].flat().filter(Boolean));
    dlg.scrollTop = at;
  }
  draw(); dlg.showModal();
}
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });

// The page is a Z. Its arms are the search box and your sites; its diagonal is the wallpaper, an endless
// ribbon of interlocking plates. Everything is measured from the page, so it fits a window of any shape.
const wall = $('#wall'), mid = $('#mid'); let clock = 0, last = 0, raf = 0, hand = null, warm = 0, style = 'ribbon', speed = 1, hello = null;
function greet() {
  const box = $('#hello'); box.hidden = hello === null; if (box.hidden) return;
  const now = new Date(), hour = now.getHours(), words = T.hi[hour < 5 ? 0 : hour < 12 ? 1 : hour < 18 ? 2 : 3];
  box.querySelector('b').textContent = now.toLocaleTimeString(AR ? 'ar-u-nu-latn' : [], { hour: '2-digit', minute: '2-digit' }); box.querySelector('span').textContent = hello ? words + T.comma + hello : words;
}
setInterval(greet, 5000);
// Three plates fly in, lock into the Z and open onto the page. Any key or click skips it.
function intro(t) {
  const o = h('div', { id: 'intro', 'aria-hidden': 'true' }); o.style.background = t.frame;
  o.innerHTML = '<div><img src="logo-256.png" alt="" width="176" height="176" decoding="async"><b>Zord Web</b></div>';
  const done = () => { o.remove(); removeEventListener('keydown', done, true); };
  o.onclick = done; addEventListener('keydown', done, true);
  o.addEventListener('animationend', e => { if (e.animationName === 'intro-out') done(); });
  document.body.append(o); setTimeout(done, 1800);
}
// Other wallpapers. Each places its parts from a fixed list, so nothing jumps when the window changes size.
const bits = Array.from({ length: 90 }, (_, i) => { const r = k => (Math.sin((i + 1) * k) * 43758.5453) % 1; return [Math.abs(r(12.99)), Math.abs(r(78.23)), Math.abs(r(39.42))]; });
const others = {
  stars(g, W, H, [a, b, lum]) { bits.forEach(([x, y, z], i) => { const s = 1.5 + z * z * 5, X = (x * W - clock * (6 + z * 26)) % W, Y = y * H; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(clock * (.4 + z) + i)); g.fillStyle = i % 7 ? '#fff' : `hsl(${i % 2 ? a : b} 90% 78%)`; g.beginPath(); const x0 = X < 0 ? X + W : X; g.moveTo(x0 + s, Y); g.lineTo(x0 + s * 2.2, Y); g.lineTo(x0 + s * 1.2, Y + s); g.lineTo(x0, Y + s); g.fill(); }); g.globalAlpha = 1; },
  waves(g, W, H, [a, b, lum]) { for (let k = 0; k < 5; k++) { const base = H * (.36 + k * .14), amp = H * (.028 + k * .006); g.fillStyle = `hsl(${a + (b - a) * k / 4} 70% ${lum - 12 + k * 5}% / .42)`; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 24; x += 24) g.lineTo(x, base + amp * Math.sin(x / (110 + k * 34) + clock * (.5 + k * .13) + k)); g.lineTo(W, H); g.fill(); } },
  bubbles(g, W, H, [a, b, lum]) { bits.slice(0, 34).forEach(([x, y, z], i) => { const r = 10 + z * z * 74, Y = H + r - ((y * (H + 2 * r) + clock * (10 + z * 24)) % (H + 2 * r)), X = x * W + Math.sin(clock * .5 + i) * 18; g.fillStyle = `hsl(${a + (b - a) * x} 80% ${lum + 8}% / ${.1 + z * .2})`; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); }); },
};
function fit() {
  const d = $('#dial'), n = d.children.length, most = Math.max(2, Math.floor((d.clientWidth - 20) / (innerWidth < 520 || innerHeight < 480 ? 82 : 92))); let c = n;
  for (let r = 2; c > most; r++) c = Math.ceil(n / r);
  d.style.setProperty('--n', c || 1);
}
function paintWall() {
  const dpr = Math.min(2, devicePixelRatio), VW = innerWidth, VH = innerHeight, g = wall.getContext('2d');
  if (wall.width !== Math.round(VW * dpr) || wall.height !== Math.round(VH * dpr)) { wall.width = Math.round(VW * dpr); wall.height = Math.round(VH * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, VH);
  if (style === 'photo') return; if (others[style]) return others[style](g, VW, VH, look.plates);
  const box = mid.getBoundingClientRect(), W = box.width, H = box.height; if (W < 40 || H < 20) return;
  const band = W * .34, slope = (W - band) / H, left = y => box.x + (W - band) - slope * (y - box.y), poly = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  // Far away, wide shadows of the same diagonal drift the other way.
  const wide = Math.max(VW, VH) * .34, run = slope * VH, off = (clock * 9) % (wide * 2);
  g.globalAlpha = look.dark ? .5 : .34; for (let x = -wide * 2 + off; x < VW + run; x += wide * 2) poly(look.field, [x, 0], [x + wide, 0], [x + wide - run, VH], [x - run, VH]); g.globalAlpha = 1;
  const [a, b, lum] = look.plates, each = Math.max(64, H / 3), gap = Math.max(4, each * .06), key = Math.min(13, each * .13), at = (clock * 7) % each;
  g.save(); g.beginPath(); g.rect(0, box.y + 7, VW, H - 14); g.clip();
  for (let i = -1; i * each + at < H; i++) {
    const y0 = box.y + i * each + at + gap / 2, y1 = y0 + each - gap, t = Math.min(1, Math.max(0, (y0 + each / 2 - box.y) / H)), hue = a + (b - a) * t;
    const near = hand == null ? 0 : Math.max(0, 1 - Math.abs(hand - (y0 + y1) / 2) / each) * 10 * warm, sweep = Math.max(0, 1 - Math.abs(((clock * .07) % 1.8) - .4 - t) * 3.4) * 7, c = d => `hsl(${hue} 74% ${lum + d + near + sweep}%)`;
    // The key at the foot of each plate sits in the slot of the next.
    const edge = y => { const l = left(y), m = l + band * .5, w = band * .13; return [[l, y], [m - w, y], [m - w + key, y + key], [m + w - key, y + key], [m + w, y], [l + band, y]]; }, L = (y, k) => [left(y) + band * k, y];
    poly(c(0), ...edge(y0), ...edge(y1).reverse()); poly(c(-9), L(y0, .72), L(y0, 1), L(y1, 1), L(y1, .86)); poly(c(9), L(y0, 0), L(y0, .07), L(y1, .07), L(y1, 0));
  }
  g.restore();
}
// Thirty frames a second is smooth at this pace and easy on the battery. Hidden pages do not animate.
function tick(now) { raf = requestAnimationFrame(tick); if (now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt * speed; warm += ((hand == null ? 0 : 1) - warm) * .12; paintWall(); }
function play() { cancelAnimationFrame(raf); if (moving) raf = requestAnimationFrame(tick); else { clock = 0; paintWall(); } }
addEventListener('pointermove', e => { if (moving) hand = e.clientY; }); document.documentElement.addEventListener('pointerleave', () => { hand = null; });
new ResizeObserver(() => { if (look) { fit(); paintWall(); } }).observe(mid); addEventListener('resize', () => { if (look) { fit(); paintWall(); } });
// The arms slide in the first time you open a page, not on every new tab.
try { if (Date.now() - (localStorage.built || 0) > 36e5) { $('#z').classList.add('join'); localStorage.built = Date.now(); } } catch {}
// Shared from another app, or opened with ?q=: go straight to it.
{ const p = new URLSearchParams(location.search), t = (p.get('url') || p.get('q') || p.get('text') || '').trim(), link = /https?:\/\/\S+/.exec(t); if (t) call('go', link ? { url: link[0] } : { text: t }); }
load().then(() => { sound(); try { if (S.intro && !calm && !sessionStorage.opened) intro(look); sessionStorage.opened = 1; } catch {} });
