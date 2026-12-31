'use strict';
Object.assign(icons, {
  keys: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6"/>',
  dictionary: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  cloud:
    '<path d="M7 18H6a4 4 0 0 1-.7-7.9 6.7 6.7 0 0 1 13-.9 4.5 4.5 0 0 1-.3 8.8h-1M12 12v9m-3-3 3 3 3-3"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  sliders:
    '<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
});
function settingsNavigation(tab) {
  const symbols = {
    general: 'sliders',
    appearance: 'pic',
    audio: 'lcheadphones',
    naming: 'lcfile-pen-line',
    printing: 'lcprinter',
    shortcuts: 'keys',
    files: 'library',
    table: 'columns',
    backup: 'save',
    dictionary: 'dictionary',
    online: 'cloud',
    about: 'info',
  };
  return (
    `<div role="navigation" class="setNav" aria-label="${uiText('Sekcje ustawień')}">` +
    Object.entries(settingsTabs)
      .map(
        ([k, v]) =>
          `<button data-settings="${k}" aria-pressed="${tab === k}">${icon(symbols[k])}${v}</button>`,
      )
      .join('') +
    '</div>'
  );
}
function keycaps(str) {
  return str
    .split(' ')
    .map((label) =>
      label === '/' && str.length > 1 ? `<i>${uiText('lub')}</i>` : '<kbd>' + esc(label) + '</kbd>',
    )
    .join(str.includes('Ctrl') ? '<i>+</i>' : '');
}
function helpCard(title, symbol, items) {
  return `<section class="keyCard"><h4>${icon(symbol)}${title}</h4><dl>${items.map(([action, key]) => `<div><dt>${action}</dt><dd>${keycaps(key)}</dd></div>`).join('')}</dl></section>`;
}
function aboutCinora() {
  const history = [
    ['0.6.6', uiText('Angielski interfejs i niezależny wybór języka danych z TMDB.')],
    [
      '0.6.5',
      uiText('Nowy układ produkcji i parametrów, własne kolumny, panoramy kolekcji i kinowe ilustracje.'),
    ],
    [
      '0.6.4',
      uiText('Kreator nazw, foldery docelowe, podgląd zmian, odświeżone ustawienia i karta serialu.'),
    ],
    [
      '0.6.3',
      uiText('Organizacja i podpinanie plików, raport importu, dźwięk, filtry, statystyki, druk i eksport.'),
    ],
    ['0.6.2', uiText('Odświeżone statystyki, tło karty filmu i zapis samej okładki obok filmu.')],
    ['0.6.1', uiText('Nowe karty tytułów, baza SQLite, zapamiętywanie okna i przeglądanie kolekcji.')],
    ['0.6.0', uiText('Aplikacja Windows, dwa układy karty filmu i obsługa lokalnych grafik.')],
    ['0.5.0', uiText('Parametry nagrań, nowe ustawienia, filtry techniczne i skróty.')],
    ['0.4.3', uiText('Kolekcje, statystyki, słowniki i układ kolumn.')],
    ['0.4.2', uiText('Widok okładek, edytor i losowanie kadrów.')],
    ['0.4.1', uiText('Panel szczegółów i nawigacja po odcinkach.')],
  ];
  return `<div class="cinoraAbout">
 <div class="aboutBrand"><img src="assets/images/mark.svg" alt=""><div><div class="wordmark">CINORA <small>0.6.6</small></div><div>${uiText('Biblioteka filmów i seriali')}</div></div><span aria-hidden="true" class="cinArt projector"></span></div><div class="makers"><div><button class="ppd" aria-label="${uiText('Wybierz własną ikonę')}" title="${uiText('Wybierz własną ikonę')}"></button><b>DamianPPD</b><small>${uiText('Pomysł, projekt i rozwój')}</small></div><em>×</em><div><i class="astra"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M32 2 38 25 60 32 38 38 32 62 26 38 4 32 26 25Z"/><path fill="var(--surface63)" d="m32 20 4 9 8 3-8 3-4 9-4-9-8-3 8-3Z"/><ellipse cx="32" cy="32" rx="33" ry="12" transform="rotate(-42 32 32)" stroke="currentColor" stroke-width="2.4" fill="none"/></svg></i><b>ASTRA</b><small>${uiText('Programowanie i wsparcie AI')}</small></div></div>
 <h3>${uiText('Skróty klawiszowe')}</h3>
 <div class="keyPairs">
 ${helpCard(uiText('Biblioteka'), 'library', [
   [uiText('Szukaj'), '/'],
   [uiText('Wybierz tytuł'), '↑ ↓'],
   [uiText('Odtwórz'), 'Enter'],
   [uiText('Zamknij panel'), 'Esc'],
   [uiText('Otwórz bibliotekę'), 'Ctrl O'],
   [uiText('Zapisz'), 'Ctrl S'],
   [uiText('Zapisz jako…'), 'Ctrl Shift S'],
 ])}
 ${helpCard(uiText('Odtwarzacz'), 'play', [
   [uiText('Odtwórz lub wstrzymaj'), uiText('Spacja / K')],
   [uiText('Głośność'), '↑ ↓'],
   [uiText('Przewiń o 10 s'), '← →'],
   [uiText('Wycisz'), 'M'],
   [uiText('Pełny ekran'), 'F'],
   [uiText('Proporcje obrazu'), 'A'],
   [uiText('Zamknij odtwarzacz'), 'Esc'],
 ])}
 </div>
 <details class="moreAbout"><summary>${icon('clock')}${uiText('Historia zmian')}${icon('down')}</summary>
 ${history.map(([v, txt]) => '<div class="historyLine"><b>' + v + '</b>' + txt + '</div>').join('')}</details>
 <details class="moreAbout"><summary>${icon('info')}${uiText('Źródła i licencje')}${icon('down')}</summary>
 <p><a href="assets/fonts/OFL.txt" target="_blank" rel="noopener">Inter · OFL</a>　<a href="assets/MediaInfo-LICENSE.txt" target="_blank" rel="noopener">MediaInfo.js · BSD</a></p><p>${uiText('Lucide · ISC / MIT　 flag-icons · MIT　 Mapa · Natural Earth　 SheetJS · Apache-2.0')}<br>${uiText('Opcjonalny FFmpeg 6.1.1 • eugeneware/ffmpeg-static (GPL). Szczegóły w START.txt.')}</p>${tmdbCredit()}</details></div>`;
}
function setupSettingsPage(tab) {
  const selected = box.querySelector('.setNav [aria-pressed=true]');
  const nav = selected.parentElement;
  nav.scrollLeft = selected.offsetLeft - nav.offsetLeft - (nav.clientWidth - selected.offsetWidth) / 2;
  if (tab === 'about') bindAvatar();
  if (tab === 'appearance') setupIllustrations();
  if (tab === 'about')
    for (const el of box.querySelectorAll('.moreAbout'))
      el.ontoggle = () => {
        if (el.open) el.scrollIntoView({ block: 'nearest' });
      };
}
let technicalFilter = {};
const fileFacetNames = uiLabels(() => ({
  mediaType: uiText('Typ'),
  quality: uiText('Jakość'),
  format: 'Format',
  codec: uiText('Kodek wideo'),
  soundCodec: uiText('Kodek audio'),
}));
function hasTechnicalFilter() {
  return Object.values(technicalFilter).some(Boolean);
}
function fileMatches(c) {
  if (technicalFilter.source && (technicalFilter.source === 'local') !== !!c.file) return false;
  return Object.keys(fileFacetNames).every(
    (k) =>
      !technicalFilter[k] ||
      (k === 'soundCodec' && splitNames(tech(c, k)).includes(technicalFilter[k])) ||
      ((k === 'mediaType' ? typeName(c) : tech(c, k)) || 'Nieznana') === technicalFilter[k],
  );
}
function filterTags() {
  const { min, max, scope, unit } = sizeFilter;
  const labels = {
    genre: genre.split('|').map(term).join(' / '),
    country: term(countryFilter),
    state: stateLabels[progressFilter],
    audio: versionFilter === 'unknown' ? uiText('Bez wersji') : term(versionFilter),
    folder: folderFilter,
    ...technicalFilter,
    mediaType: term(technicalFilter.mediaType),
    quality: term(technicalFilter.quality),
    yearFrom: technicalFilter.yearFrom && `${uiText('Od')} ` + technicalFilter.yearFrom,
    yearTo: technicalFilter.yearTo && `${uiText('Do')} ` + technicalFilter.yearTo,
    rating: technicalFilter.rating && '★ ' + uiText('od') + ' ' + technicalFilter.rating,
    source: technicalFilter.source ? (technicalFilter.source === 'local' ? uiText('Z dysku') : 'Demo') : '',
    size: bytesTest()
      ? (scope === 'episode' ? `${uiText('Odcinek ·')} ` : '') +
        (min && max ? min + ' – ' + max : min ? `${uiText('od')} ` + min : `${uiText('do')} ` + max) +
        ' ' +
        unit
      : '',
  };
  return Object.entries(labels)
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<button data-act="unfilter:${k}" title="${uiText('Usuń filtr ·')} ${esc(v)}"><span>${esc(v)}</span>${icon('close')}</button>`,
    )
    .join('');
}
Object.assign(extraActions, {
  unfilter: (k) => {
    switch (k) {
      case 'genre':
        genre = '';
        break;
      case 'country':
        countryFilter = '';
        break;
      case 'state':
        progressFilter = '';
        break;
      case 'audio':
        versionFilter = '';
        break;
      case 'folder':
        folderFilter = '';
        break;
      case 'size':
        sizeFilter = { min: '', max: '', unit: 'GB', scope: 'total' };
        break;
      default:
        delete technicalFilter[k];
    }
    collapsed43.clear();
    update();
  },
  showTech: () => {
    const el = $('.specsPanel');
    if (!el) return;
    el.open = true;
    el.querySelector('summary').focus({ preventScroll: true });
    el.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  },
});
function statsFilter(k, label) {
  const tab = statsTab;
  go(tab === 'all' ? 'start' : tab);
  if (k === 'country') countryFilter = label;
  if (k === 'genre') genre = label;
  if (k === 'quality') technicalFilter.quality = label;
  if (k === 'state') progressFilter = label;
  if (k === 'version') versionFilter = label;
  update();
}
document.addEventListener('click', (e) => {
  let item = e.target.closest('button[data-facet]');
  if (item) statsFilter(item.dataset.facet, item.dataset.value);
});
function bindAvatar() {
  const b = $('.makers .ppd');
  const key = 'cinora.avatar',
    set = (src) => {
      b.replaceChildren();
      if (!src) {
        src = 'assets/images/damian-ppd.webp';
      }
      const i = new Image();
      i.alt = 'DamianPPD';
      i.src = src;
      b.append(i);
    };
  set(localStorage.getItem(key));
  b.onclick = () => {
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/png,image/webp,image/jpeg';
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        if (f.size > 10485760 || !['image/png', 'image/webp', 'image/jpeg'].includes(f.type)) throw Error();
        const img = await createImageBitmap(f),
          canvas = document.createElement('canvas'),
          s = Math.min(img.width, img.height);
        canvas.width = canvas.height = 144;
        canvas
          .getContext('2d')
          .drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 144, 144);
        img.close();
        const url = canvas.toDataURL('image/webp', 0.94);
        localStorage.setItem(key, url);
        set(url);
        toast(uiText('Ikona zapisana na tym komputerze'));
      } catch {
        toast(uiText('Wybierz JPG, PNG lub WebP do 10 MB.'));
      }
    };
    file.click();
  };
  b.oncontextmenu = (e) => {
    e.preventDefault();
    if (localStorage.getItem(key) && confirm(uiText('Przywrócić oryginalne logo DamianPPD?'))) {
      localStorage.removeItem(key);
      set('');
    }
  };
}
