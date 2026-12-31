'use strict';
const settingsTabs = uiLabels(() => ({
  general: uiText('Ogólne'),
  appearance: uiText('Wygląd'),
  audio: uiText('Odtwarzacz'),
  naming: uiText('Nazwy plików'),
  printing: uiText('Druk i eksport'),
  shortcuts: uiText('Skróty klawiszowe'),
  table: uiText('Kolumny'),
  files: uiText('Biblioteka'),
  backup: uiText('Kopie'),
  dictionary: uiText('Słowniki'),
  online: uiText('Metadane'),
  about: uiText('O programie'),
}));
const tabs = (options, active, attr) =>
  '<div class="tabs">' +
  Object.entries(options)
    .map(([k, v]) => `<button type="button" ${attr}="${k}" aria-pressed="${active === k}">${v}</button>`)
    .join('') +
  '</div>';
function settings(tab = 'general') {
  const pages = {
    dictionary: () => '<div id="dictHost"></div>',
    about: () => aboutCinora().replace(/<h3>(?:Skróty|Keyboard)[\s\S]*?(?=<details class="moreAbout)/, ''),
    shortcuts: showShortcuts,
    appearance,
    audio: audioSettings,
    naming: nameSettings,
    printing: printSettings,
    general:
      () => `${languageControls(true)}<h4>${uiText('Wyświetlanie')}</h4>${check('demo', uiText('Pokaż przykładową kolekcję'), db.demo)}
    ${check('originalFirst', uiText('Tytuł oryginalny na pierwszym miejscu'), db.originalFirst)}<h4>${uiText('Kadry')}</h4>${check('auto', uiText('Losuj kadry po dodaniu filmów'), db.auto)}${check('spoilers', uiText('Ukrywaj kadry nieoglądanych odcinków'), db.spoilers)}
    <p class="hint">${uiText('Kłódka przy zdjęciu chroni wybrany kadr przed ponownym losowaniem.')}</p>
    ${desktop ? check('exportPictures', uiText('Zapisuj okładkę obok filmu'), db.exportPictures) + `<p class="hint">${uiText('Po zmianie okładki w edytorze obok Film.mkv powstanie Film.jpg. Tło i kadry pozostają w bazie. Twoje własne pliki są chronione.')}</p>` : ''}
    <div class="appVersion">${storage ? uiText('Zapis automatyczny · lokalna baza SQLite') : uiText('Tryb tymczasowy')}</div>`,
    files: libraryCards,
    table: columnChoices,
    online:
      () => `<h3>TMDB</h3>${languageControls(false)}<p class="hint">${uiText('Do wyszukiwania tytułów, ocen, opisów i grafik użyj tokenu odczytu TMDB. Token zostaje tylko do odświeżenia lub zamknięcia aplikacji.')}</p>
      <form id="tokenForm">${tokenInput()}<div class="actions"><button type="submit" class="btn primary">${uiText('Zastosuj')}</button></div></form>
      <p class="hint">${uiText('Otwórz edytor filmu lub serialu i kliknij „Pobierz dane” przy tytule. TMDB dostarcza opisy, grafikę, oceny i obsadę. Filmweb otwiera wyszukiwanie w przeglądarce. Parametry techniczne pochodzą z nagrania.')}</p><p><a target="_blank" rel="noopener" href="https://www.themoviedb.org/settings/api">${uiText('Konto TMDB ↗')}</a> · ${fwButton(detail || { title: '' })}</p>${tmdbCredit()}`,
    backup:
      () => `${opt('backup', 'save', uiText('Zapisz pełną kopię'), uiText('Z grafikami'))}${opt('light', 'file', uiText('Zapisz małą kopię'), uiText('Bez grafik'))}${opt('open', 'folder', uiText('Przywróć z pliku…'))}
      ${
        storage
          ? `<h3>${uiText('Kopie lokalne')}</h3><form id="prefs"><div class="pair">${selectField(
              'days',
              uiText('Częstotliwość'),
              String(pref.days),
              [
                ['1', uiText('Codziennie')],
                ['7', uiText('Co tydzień')],
              ],
              uiText('Wyłączone'),
            )}<label>${uiText('Zachowaj kopii')}<input name="keep" type="number" value="${pref.keep}" min="1" max="25" required></label></div><div class="actions"><button type="submit" class="btn">${uiText('Zapisz ustawienia')}</button></div></form><p class="hint">${uiText('Kopie powstają przy zmianach i przed zastąpieniem biblioteki. Wybierz datę, aby przywrócić stan.')}</p>${archive.map((s, i) => opt('snapshot:' + i, 'rew', new Date(s.at).toLocaleString(uiLocale()), esc(s.reason) + ' · ' + s.state.files.length)).join('')}`
          : `<p>${uiText('Brak pamięci lokalnej.')}</p>`
      }`,
  };
  modal(
    `<div class="inside settings"><h2>${uiText('Ustawienia')}</h2><div class="settingsLayout">${settingsNavigation(tab)}<div class="settingsPage"><div class="tabBody" data-area="${tab}">${tab !== 'about' ? '<h3 class="setTitle">' + settingsTabs[tab] + '</h3>' : ''}${pages[tab]()}</div></div></div></div>`,
  );
  for (let b of box.querySelectorAll('[data-settings]'))
    b.onclick = () => {
      settings(b.dataset.settings);
      box.querySelector('.setNav [aria-pressed=true]').focus({ preventScroll: true });
    };
  setupSettingsPage(tab);
  bindLanguageControls();
  // Only the content scrolls. Preserve form ownership for docked submit buttons.
  const actions = box.querySelector('.tabBody form > .actions, .naming > .actions');
  if (actions) {
    const form = actions.closest('form');
    if (form) for (const b of actions.querySelectorAll('button')) b.setAttribute('form', form.id);
    actions.classList.add('settingsFooter');
    box.querySelector('.settingsPage').append(actions);
  }
  if (tab === 'audio') setupAudio();
  if (tab === 'naming') bindNaming();
  if (tab === 'printing') bindPrint();
  if (tab === 'dictionary') dictionaryPanel();
  if (tab === 'table') bindTableSettings();
  if (tab === 'general')
    for (const k of ['demo', 'auto', 'spoilers', 'originalFirst', ...(desktop ? ['exportPictures'] : [])])
      $('#' + k).onchange = (e) => {
        db[k] = e.target.checked;
        if (k === 'originalFirst') titleOrder(db[k]);
        save();
        update(true);
        if (k === 'auto' && db.auto) queueFrames(db.files.filter((x) => !x.checked));
      };
  if ($('#prefs'))
    $('#prefs').onsubmit = (e) => {
      e.preventDefault();
      run(async () => {
        let fd = new FormData(e.target);
        pref = { days: +fd.get('days'), keep: +fd.get('keep') };
        await local('pref', pref);
        box.close();
        toast(uiText('Zapisano ustawienia'));
      });
    };
  if ($('#tokenForm'))
    $('#tokenForm').onsubmit = (e) => {
      e.preventDefault();
      token = readToken();
      box.close();
      toast(token ? uiText('Ustawiono token TMDB') : uiText('Usunięto token TMDB'));
    };
}
const tokenInput = () =>
  `<label>API Read Access Token<input name="key" type="password" id="tmdbToken" autocomplete="off" placeholder="${uiText('Wklej token TMDB')}" value="${esc(token)}"></label>`;
const readToken = () =>
  $('#tmdbToken')
    .value.trim()
    .replace(/^Bearer\s+/i, '');
const tmdbCredit = () =>
  '<div class="tmCredit"><img width="84" src="assets/images/tmdb.svg" alt="TMDB">This product uses the TMDB API but is not endorsed or certified by TMDB.</div>';
function profile() {
  settings();
}
function tableSettings() {
  settings('table');
}
