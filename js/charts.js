'use strict';
const chartSymbols = {
  akcja: 'zap',
  animacja: 'rabbit',
  biograficzny: 'book-open',
  przygodowy: 'mountain',
  dramat: 'drama',
  horror: 'ghost',
  komedia: 'laugh',
  kryminal: 'hat-glasses',
  thriller: 'scan-eye',
  'sci-fi': 'rocket',
  romans: 'heart',
  muzyczny: 'music',
  western: 'train-front',
  dokumentalny: 'file-video',
  historyczny: 'castle',
  fantasy: 'sparkles',
  familijny: 'baby',
  wojenny: 'shield',
  lektor: 'mic',
  napisy: 'subtitles',
  dubbing: 'speech',
  oryginalna: 'audio-lines',
};
const regionKeys = (() => {
  const names = new Intl.DisplayNames(['pl'], { type: 'region', fallback: 'none' }),
    out = new Map();
  for (let i = 0; i < 676; i++) {
    const code = String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)),
      label = names.of(code);
    if (
      label &&
      code !== 'FX' &&
      code !== 'UK' &&
      code !== 'SU' &&
      code !== 'DD' &&
      code !== 'TP' &&
      code !== 'YU' &&
      code !== 'ZR'
    )
      out.set(norm(label), code.toLowerCase());
  }
  return out;
})();
function chartIcon(f, name) {
  const k = norm(name);
  if (f === 'country') {
    const code =
      { usa: 'us', uk: 'gb', 'w. brytania': 'gb', 'korea pld.': 'kr', anglia: 'gb-eng', rosja: 'ru' }[k] ||
      regionKeys.get(k);
    return code ? '<img class="flag63" src="assets/flags/' + code + '.svg" alt="">' : lc('earth');
  }
  if (f === 'quality') return lc('monitor-play');
  return lc(chartSymbols[k] || (f === 'genre' ? 'film' : 'languages'));
}
function watchRing(w, n) {
  const a = w[0].pct,
    b = w[1].pct + a;
  return `<div class="ring63" style="--s:${a}%;--p:${b}%" aria-label="${uiText('Liczba tytułów')} ${n}"><span>${n}</span></div>`;
}
function refineStats() {
  const icons = ['clapperboard', 'tv-minimal', 'library-big', 'play-square', 'files', 'hard-drive', 'timer'];
  main
    .querySelectorAll('.statTotals>div')
    .forEach((el, i) =>
      el.insertAdjacentHTML('beforeend', '<div class="watermark">' + lc(icons[i]) + '</div>'),
    );
  const panel = main.querySelector('.statsPage');
  let timer;
  const hide = () => {
    clearTimeout(timer);
    panel.querySelector('.chartTip')?.remove();
  };
  for (const b of panel.querySelectorAll('.distribution button')) {
    b.removeAttribute('title');
    b.onpointerleave = hide;
    b.onpointerenter = () => {
      hide();
      timer = setTimeout(() => {
        const { facet: f, value: v } = b.dataset;
        const matches = pool.filter(
          (x) =>
            (statsTab === 'all' || isShow(x) === (statsTab === 'shows')) &&
            (f === 'country'
              ? splitNames(x.country).includes(v)
              : f === 'genre'
                ? genresOf(x).includes(v)
                : leafs(x).some((y) =>
                    f === 'version'
                      ? y.audio === v || (v === 'Napisy' && y.subs)
                      : (tech(y, 'quality') || 'Nieznana') === v,
                  )),
        );
        const tip = document.createElement('div');
        tip.className = 'chartTip';
        tip.innerHTML =
          '<strong>' +
          esc(v) +
          ' · ' +
          matches.length +
          '</strong><div>' +
          matches
            .slice(0, 4)
            .map(
              (x) =>
                '<figure>' + memberCover(x) + '<figcaption>' + esc(mainTitle(x)) + '</figcaption></figure>',
            )
            .join('') +
          '</div>';
        panel.append(tip);
        const r = b.getBoundingClientRect();
        tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 12, r.x + r.width * 0.3)) + 'px';
        tip.style.top = (r.y > tip.offsetHeight + 12 ? r.y - tip.offsetHeight - 8 : r.bottom + 8) + 'px';
      }, 480);
    };
  }
  panel.closest('.dashboard').addEventListener('scroll', hide, true);
}
