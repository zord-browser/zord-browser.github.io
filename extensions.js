/* The extensions page: every card carries the mark, and every switch does something. */
(() => {
  const S = zord.settings, AR = zord.lang === 'ar', L = (ar, en) => (AR ? ar : en);
  const MARK = 'icon-192.png';
  paint(themeFor(S));
  document.documentElement.lang = AR ? 'ar' : 'en';
  document.documentElement.dir = AR ? 'rtl' : 'ltr';

  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const draw = () => {
    const on = UI.EXT.filter(x => UI.hasExt(x.id)).length;
    count.textContent = L(`${on} من ${UI.EXT.length} مفعّلة`, `${on} of ${UI.EXT.length} on`);
    grid.replaceChildren(...UI.EXT.map(x => {
      const live = UI.hasExt(x.id);
      return h('div', { className: 'zext' + (live ? ' on' : '') },
        h('img', { src: MARK, alt: '' }),
        h('div', {},
          h('b', {}, L(...x.name)),
          h('p', {}, L(...x.note))),
        h('input', {
          className: 'zsw', type: 'checkbox', checked: live,
          'aria-label': L(...x.name),
          onchange: () => { UI.toggleExt(x.id); draw(); },
        }));
    }));
  };
  draw();
})();
