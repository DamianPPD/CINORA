'use strict';
const themeKey = 'cinora.appearance';
let themeChoice = 'dark';
try {
  themeChoice = localStorage.getItem(themeKey) || 'dark';
} catch {}
const systemStyle = matchMedia('(prefers-color-scheme: light)');
function setTheme(mode) {
  themeChoice = ['light', 'dark', 'system'].includes(mode) ? mode : 'dark';
  const theme = themeChoice === 'system' ? (systemStyle.matches ? 'light' : 'dark') : themeChoice;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(themeKey, themeChoice);
  } catch {}
  desktop?.theme(themeChoice);
  if (storage === 'sqlite') desktop.write('appearance', themeChoice).catch(error);
  document
    .querySelectorAll('[data-theme-choice]')
    .forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.themeChoice === themeChoice)));
}
systemStyle.addEventListener('change', () => {
  if (themeChoice === 'system') setTheme('system');
});
setTheme(themeChoice);
function appearance() {
  return `<div class="themePicks">${[
    ['dark', uiText('Ciemny'), uiText('Plakat i karty z danymi')],
    ['light', uiText('Jasny'), uiText('Panorama i poziome kadry')],
  ]
    .map(
      ([id, title, sub]) => `
  <button data-theme-choice="${id}" aria-pressed="${themeChoice === id}"><span class="miniTheme ${id}"></span>
   <strong>${title}</strong><small>${sub}</small></button>`,
    )
    .join('')}</div>
   <button class="btn" data-theme-choice="system" aria-pressed="${themeChoice === 'system'}">${uiText('Zgodny z motywem Windows')}</button>
   <p class="hint">${uiText('Wybrany styl obejmuje wszystkie widoki. Przeciągnij krawędź panelu filmu, aby dopasować szerokość. Dwuklik przywraca domyślną.')}</p>
   ${illustrationSettings()}`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme-choice]');
  if (b) setTheme(b.dataset.themeChoice);
});
const card = (act, ic, title, body, label) =>
  `<section class="taskCard">${icon(ic)}<div><strong>${title}</strong><p>${body}</p></div>${button(act, '', label, 'btn', true)}</section>`;
function libraryCards() {
  return `<p class="hint">${uiText('CINORA zapisuje zmiany automatycznie w lokalnej bazie SQLite. Plik .cinora to osobna kopia biblioteki.')}</p><div class="actionCards">
   ${card('printList', 'lcprinter', uiText('Druk i eksport'), uiText('Wydruk, PDF lub arkusz Excel.'), uiText('Otwórz'))}
   ${card('save', 'save', uiText('Zapisz bibliotekę'), uiText('Dane, kolekcje, okładki i kadry w pliku .cinora. Filmy pozostają na dysku.'), uiText('Zapisz'))}
   ${card('saveas', 'save', uiText('Zapisz jako…'), uiText('Wybierz inną nazwę lub lokalizację pliku biblioteki.'), uiText('Zapisz jako…'))}
   ${card('open', 'folder', uiText('Otwórz bibliotekę'), uiText('Wczytaj zapisany katalog, również z wersji 0.5.0.'), uiText('Otwórz plik'))}
   ${card('relink', 'rew', uiText('Filmy po zmianie folderu'), uiText('Po zmianie dysku lub imporcie wskaż folder. Dopasujemy pliki po nazwie i rozmiarze bez dodawania nowych.'), uiText('Znajdź pliki'))}
   ${card('fresh', 'plus', uiText('Nowa biblioteka'), uiText('Zacznij od pustego katalogu. Zachowamy lokalną kopię bieżących danych.'), uiText('Utwórz'))}
  </div>`;
}
const typeName = (m) => (isShow(m) ? 'Serial' : m.mediaType || 'Film');
function typeChoice(m) {
  if (m.children || (m.ep && !m.file))
    return `<label>${uiText('Typ')}<input value="${term('Serial')}" readonly></label>`;
  const list = [
    'Film',
    ...(m.file ? ['Serial'] : []),
    ...db.dict.mediaType.filter((x) => !['Film', 'Serial'].includes(x)),
  ];
  return `<label>${uiText('Typ')}<select name="kind">${list.map((v) => `<option value="${v === 'Serial' ? 'show' : 'type:' + esc(v)}" ${typeName(m) === v ? 'selected' : ''}>${esc(term(v))}</option>`).join('')}</select></label>`;
}
Object.assign(icons, {
  foldPane: '<path d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',
  openPane: '<path d="m19 5-7 7 7 7M11 5l-7 7 7 7"/>',
  exchange: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  posters: '<rect x="8" y="6" width="12" height="16" rx="2"/><path d="M15 3H5a2 2 0 0 0-2 2v12"/>',
});
icons.groups = icons.posters;
function titleOrder(original) {
  const first = original ? 'originalTitle' : 'title',
    second = original ? 'title' : 'originalTitle';
  const order = db.columnOrder;
  for (const key of [first, second]) if (!order.includes(key)) order.push(key);
  const a = order.indexOf(first),
    b = order.indexOf(second);
  if (a > b) [order[a], order[b]] = [second, first];
  db.originalFirst = original;
  if ((sort === first || sort === second) && !db.omit.includes(first)) sort = db.sort = first;
}
extraActions.swapTitle = () => {
  titleOrder(db.columnOrder.indexOf('title') < db.columnOrder.indexOf('originalTitle'));
  save();
  update(true);
};
let chosenSeries;
function collectionBar(m) {
  const list = groupsOf(m);
  const c = list.find((c) => c.id === collectionId) || list.find((c) => c.id === chosenSeries) || list[0];
  if (!c) return '';
  return `<div class="collectBar"><button class="groupChoice" data-act="parts:${c.id}" style="--ink:${c.color}" aria-haspopup="true" title="${esc(c.name)}">${icon(c.symbol)}<span>${esc(c.name)}</span>${icon('down')}</button>
 ${list.length > 1 ? `<button class="allMemberships" data-act="memberships" aria-label="${uiText('Pozostałe kolekcje')}">+${list.length - 1}</button>` : ''}</div>`;
}
function showChooser(html) {
  const anchor = $('.groupChoice');
  const rect = anchor.getBoundingClientRect();
  pop.innerHTML = '<div class="partsList">' + html + '</div>';
  pop.hidden = false;
  pop.style.top = rect.bottom + 8 + 'px';
  pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 10, rect.left)) + 'px';
  const active = pop.querySelector('[aria-current=true]') || pop.querySelector('button');
  active?.focus({ preventScroll: true });
  if (active) pop.scrollTop = Math.max(0, active.offsetTop - 130);
}
extraActions.memberships = () =>
  showChooser(
    groupsOf(detail)
      .map(
        (c) =>
          `<button data-act="parts:${c.id}" style="--ink:${c.color}">${icon(c.symbol)}${esc(c.name)}</button>`,
      )
      .join(''),
  );
extraActions.parts = (id) => {
  const c = db.collections.find((c) => c.id === id);
  if (!c) return;
  chosenSeries = id;
  const records = pool.filter((x) => positionOf(c, x)).sort((a, b) => positionOf(c, a) - positionOf(c, b));
  showChooser(
    `<button class="groupLink" data-act="collection:${id}">${icon(c.symbol)}${esc(c.name)} ${icon('next')}</button>` +
      records
        .map(
          (x) =>
            `<button data-act="part:${x.id}" aria-current="${detail.uid === x.uid}"><b>${String(positionOf(c, x)).padStart(2, '0')}</b>${img(x.poster) ? `<img alt="" src="${img(x.poster)}">` : icon('pic')}<span>${esc(mainTitle(x))}</span><small>${esc(x.year || '—')}</small></button>`,
        )
        .join(''),
  );
};
extraActions.part = (id, m) => {
  if (!m) return;
  if (!roots.includes(m)) {
    const wide = maxPane;
    go('start');
    maxPane = wide;
  }
  pick(nodes.get(id));
};
function sourceLabel(m) {
  return m.tmdb ? 'TMDB · ' + m.tmdb : m.file ? uiText('Dane lokalne') : uiText('Kolekcja demonstracyjna');
}
function editFile(t) {
  if (!t.file) return '';
  return `<div class="location">${button('organize', 'lcfile-pen-line', uiText('Organizacja plików'), 'btn', true)}<span title="${esc(realPath(t))}">${esc(realPath(t))}</span>${button('copyPath', 'lcclipboard-copy', uiText('Kopiuj ścieżkę'), 'icon')}${desktop && attached.has(t.file.Code) ? button('explore', 'folder', uiText('Pokaż plik w Eksploratorze'), 'icon') : ''}</div>`;
}
function showShortcuts() {
  const temp = document.createElement('div');
  temp.innerHTML = aboutCinora();
  return temp.querySelector('.keyPairs').outerHTML;
}
extraActions.shortcuts = () => settings('shortcuts');
addEventListener('keydown', (e) => {
  if (
    !document.querySelector('.orgDialog[open]') &&
    e.key === 'F1' &&
    !playing &&
    (!box.open || $('.settings'))
  ) {
    e.preventDefault();
    settings('shortcuts');
  }
});
