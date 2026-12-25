// frame = window chrome and start page, field = the toolbar plate, surface = pages and panels.
// plates = first hue, last hue and lightness of the parts that make up the Z.
const THEMES = {
  zord:       { name: 'Zord',       dark: false, frame: '#0B0A0C', frameInk: '#f4eeff', field: '#17141C', surface: '#0B0A0C', raised: '#ffffff', ink: '#F5F0F2', muted: '#A79FA6', line: '#2A2530', accent: '#E8203A', accentInk: '#ffffff', plates: [256, 300, 60] },
  nightshade: { name: 'Nightshade', dark: true,  frame: '#190a38', frameInk: '#efe8ff', field: '#301860', surface: '#211046', raised: '#2f1a5e', ink: '#f2ebff', muted: '#b9a7de', line: '#4a337f', accent: '#c49bff', accentInk: '#210a4a', plates: [250, 285, 46] },
  orchid:     { name: 'Orchid',     dark: false, frame: '#7d1a9c', frameInk: '#fdedff', field: '#932eb3', surface: '#fdf4ff', raised: '#ffffff', ink: '#3a0b49', muted: '#764a83', line: '#eed2f5', accent: '#981cba', accentInk: '#ffffff', plates: [280, 325, 62] },
  plum:       { name: 'Plum',       dark: true,  frame: '#430d3b', frameInk: '#ffe9f8', field: '#641c58', surface: '#33092d', raised: '#48133f', ink: '#ffecf9', muted: '#d9a6cd', line: '#70305f', accent: '#ff9be0', accentInk: '#3d0633', plates: [290, 330, 50] },
  lavender:   { name: 'Lavender',   dark: false, frame: '#d6c5ff', frameInk: '#2a1266', field: '#ece3ff', surface: '#faf7ff', raised: '#ffffff', ink: '#2a1266', muted: '#62528c', line: '#dfd3f6', accent: '#5a2bd0', accentInk: '#ffffff', plates: [250, 285, 58] },
  indigo:     { name: 'Indigo',     dark: true,  frame: '#2a1f9e', frameInk: '#ecebff', field: '#3d32b8', surface: '#17115c', raised: '#241c79', ink: '#eeedff', muted: '#b3aeec', line: '#40379e', accent: '#b9b0ff', accentInk: '#170f5c', plates: [238, 270, 62] },
};

// "Your colour": the same roles, made from any hue. Fills are darkened until white text is easy to read on them.
const rgb = (h, s, l) => { const a = s / 100 * Math.min(l / 100, 1 - l / 100), f = n => { const k = (n + h / 30) % 12; return l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const lum = c => c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const under = (h, s, l, ratio) => { let c = rgb(h, s, l); while (1.05 / (lum(c) + .05) < ratio && l > 5) c = rgb(h, s, --l); return hex(c); };
const customTheme = (h, dark) => dark
  ? { name: 'Your colour', dark, frame: hex(rgb(h, 60, 13)), frameInk: hex(rgb(h, 80, 95)), field: hex(rgb(h, 55, 22)), surface: hex(rgb(h, 58, 15)), raised: hex(rgb(h, 50, 22)), ink: hex(rgb(h, 90, 95)), muted: hex(rgb(h, 40, 76)), line: hex(rgb(h, 40, 34)), accent: hex(rgb(h, 95, 80)), accentInk: hex(rgb(h, 80, 12)), plates: [h - 14, h + 28, 48] }
  : { name: 'Your colour', dark, frame: under(h, 75, 34, 7), frameInk: hex(rgb(h, 90, 97)), field: under(h, 64, 43, 5.5), surface: hex(rgb(h, 100, 98)), raised: '#ffffff', ink: hex(rgb(h, 80, 17)), muted: under(h, 30, 40, 5.5), line: hex(rgb(h, 60, 89)), accent: under(h, 74, 46, 5.5), accentInk: '#ffffff', plates: [h - 8, h + 36, 58] };
const themeFor = s => s.theme === 'custom' ? customTheme(s.hue, s.customDark) : Object.hasOwn(THEMES, s.theme) ? THEMES[s.theme] : THEMES.zord;
