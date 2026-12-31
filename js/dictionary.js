'use strict';
const dictionaryNames = uiLabels(() => ({
  mediaType: uiText('Typy'),
  genre: uiText('Gatunki'),
  country: uiText('Kraje'),
  language: uiText('Języki'),
  audio: uiText('Wersje audio'),
}));
const defaults43 = {
  mediaType: ['Dokument', 'Koncert'],
  genre:
    'Akcja|Animacja|Anime|Biograficzny|Dla dzieci|Dokumentalny|Dramat|Dramat historyczny|Dramat sądowy|Edukacyjny|Erotyczny|Familijny|Fantasy|Film noir|Historyczny|Horror|Komedia|Komedia romantyczna|Komedia kryminalna|Kostiumowy|Krótkometrażowy|Kryminał|Melodramat|Muzyczny|Musical|Mystery|Przygodowy|Psychologiczny|Reality show|Romans|Sci-Fi|Sensacyjny|Sportowy|Szpiegowski|Tajemnica|Telewizyjny|Talk show|Thriller|Western|Wojenny|Wojenny i polityczny|Wiadomości|Obyczajowy|Opera mydlana|Dzieci i młodzież|Akcja i przygoda|Sci-Fi i fantasy'.split(
      '|',
    ),
  country:
    'Polska|USA|Wielka Brytania|Japonia|Francja|Niemcy|Kanada|Korea Południowa|Hiszpania|Włochy|Chiny|Indie|Norwegia|Szwecja|Dania|Australia|Rosja|Ukraina|Irlandia|Czechy|Meksyk|Hongkong|Nowa Zelandia|Belgia|Austria|Chorwacja|Finlandia|Grecja|Holandia|Węgry|Turcja|Tajwan|Brazylia|Argentyna|Szwajcaria|Rumunia|Islandia'.split(
      '|',
    ),
  language:
    'Polski|Angielski|Niemiecki|Francuski|Rosyjski|Włoski|Japoński|Chiński|Hiszpański|Koreański|Szwedzki|Duński|Norweski|Czeski|Ukraiński|Portugalski|Arabski|Hindi|Turecki|Fiński|Niderlandzki|Węgierski|Tajski'.split(
      '|',
    ),
  audio: [...audioChoices, 'Lektor i dubbing', 'Audiodeskrypcja'],
};
const aliases = {
  mediaType: {},
  genre: {
    sciencefiction: 'Sci-Fi',
    scifi: 'Sci-Fi',
    action: 'Akcja',
    drama: 'Dramat',
    crime: 'Kryminał',
    animation: 'Animacja',
    comedy: 'Komedia',
    documentary: 'Dokumentalny',
    adventure: 'Przygodowy',
    family: 'Familijny',
    romance: 'Romans',
    history: 'Historyczny',
    war: 'Wojenny',
    music: 'Muzyczny',
    filmtelewizyjny: 'Telewizyjny',
  },
  country: {
    koreapld: 'Korea Południowa',
    unitedstatesofamerica: 'USA',
    stanyzjednoczone: 'USA',
    uk: 'Wielka Brytania',
    us: 'USA',
  },
  language: {
    english: 'Angielski',
    polish: 'Polski',
    spanish: 'Hiszpański',
    german: 'Niemiecki',
    french: 'Francuski',
  },
  audio: {},
};
const splitNames = (v) => [
  ...new Set(
    String(v || '')
      .split(/[,;\n]+/)
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
const genresOf = (m) => splitNames([movieGenre(m), m.g2, ...(m.otherGenres || [])].filter(Boolean).join(','));
const dictValues = (m, k) => (k === 'genre' ? genresOf(m) : splitNames(m[k]));
const initialOrder = () => [
  'originalTitle',
  'title',
  'genre',
  'year',
  'bytes',
  'country',
  'version',
  'length',
  'score',
  'format',
  'resolution',
  'progress',
  ...allCols
    .map(([k]) => k)
    .filter(
      (k) =>
        ![
          'uid',
          'title',
          'originalTitle',
          'genre',
          'year',
          'country',
          'version',
          'length',
          'score',
          'bytes',
          'format',
          'resolution',
          'progress',
        ].includes(k),
    ),
  'uid',
];
function validate43(state) {
  const invalid = () => {
    throw Error(uiText('Nieprawidłowy słownik lub układ biblioteki.'));
  };
  if (state.dict)
    for (let k of Object.keys(dictionaryNames))
      if (
        !(k === 'mediaType' && state.dict[k] === undefined) &&
        (!Array.isArray(state.dict[k]) || state.dict[k].some((v) => typeof v !== 'string'))
      )
        invalid();
  if (state.collections?.some((c) => c.note != null && typeof c.note !== 'string')) invalid();
  for (let m of [...state.files, ...Object.values(state.notes || {})]) {
    if (m.otherGenres && (!Array.isArray(m.otherGenres) || m.otherGenres.some((g) => typeof g !== 'string')))
      invalid();
    if (
      m.people &&
      (!Array.isArray(m.people) ||
        m.people.some((p) => !p || typeof p.name !== 'string' || !Number.isSafeInteger(p.id)))
    )
      invalid();
  }
}
function initialize43() {
  // The old icon strings remain valid on import, including pre-0.6.1 backups.
  for (const group of db.collections) group.symbol = 'posters';
  const valid = allCols.map(([k]) => k);
  if (!db.release43) {
    db.omit = unique([
      ...db.omit.filter((k) => !['bytes', 'resolution', 'format', 'originalTitle'].includes(k)),
      ...['quality', 'codec', 'soundCodec', 'fps', 'aspect'],
    ]);
    db.release43 = true;
  }
  if (db.omit.includes('originalTitle') && db.omit.includes('title'))
    db.omit = db.omit.filter((k) => k !== 'title');
  if (!Array.isArray(db.columnOrder)) db.columnOrder = initialOrder();
  db.widths = Object.fromEntries(
    Object.entries(db.widths || {}).filter(
      ([k, v]) => valid.includes(k) && Number.isFinite(v) && v >= 46 && v <= 1000,
    ),
  );
  db.dict ??= structuredClone(defaults43);
  db.dict.mediaType ??= structuredClone(defaults43.mediaType);
  if (!db.version06) {
    db.omit = db.omit.filter((k) => k !== 'group');
    if (!db.omit.includes('mediaType')) db.omit.push('mediaType');
    db.version06 = true;
  }
  if (!db.version061) {
    db.originalFirst = true;
    db.omit = unique([...db.omit, 'uid']);
    db.columnOrder = [
      'originalTitle',
      'title',
      ...db.columnOrder.filter((k) => !['uid', 'title', 'originalTitle'].includes(k)),
      'uid',
    ];
    if (db.sort === 'uid') db.sort = '';
    db.version061 = true;
  }
  db.density = 'regular';
  for (let k in dictionaryNames)
    db.dict[k] = unique([...db.dict[k], ...[...demos, ...db.files].flatMap((m) => dictValues(m, k))]);
}
function canon(k, v) {
  const word = String(v).trim().replace(/\s+/g, ' '),
    key = slug(word);
  const translated =
    aliases[k][key] ||
    defaults43[k].find(
      (option) => Object.hasOwn(englishTerms, option) && slug(englishTerms[option]) === key,
    ) ||
    word;
  return db.dict[k].find((x) => slug(x) === slug(translated)) || translated;
}
function writeDict(m, k, vals) {
  if (k === 'genre') {
    m.genre = vals[0] || '';
    m.g2 = vals[1] || '';
    m.otherGenres = vals.slice(2);
  } else m[k] = vals.join(', ');
}
function dictionaryPanel(k = 'genre') {
  const rows = [...db.files, ...demos];
  const counts = new Map();
  for (let m of rows)
    for (let word of dictValues(m, k)) {
      if (!counts.has(word)) counts.set(word, new Set());
      if (m.file || db.demo) counts.get(word).add(m.uid);
    }
  const host = $('#dictHost');
  host.innerHTML = `${tabs(dictionaryNames, k, 'data-dictionary')}
 ${k === 'mediaType' ? `<p class="hint">${uiText('Film i Serial są wbudowane. Dodatkowe typy opisują pojedyncze nagrania i są dostępne w zakładce Filmy.')}</p>` : ''}<div class="dictActions"><input type="search" id="dictSearch" placeholder="${uiText('Szukaj w słowniku')}"><button class="btn" id="normalize">${uiText('Ujednolić')}</button><button class="btn primary" id="addWord">${uiText('+ Dodaj')}</button></div>
 <div id="dictEdit"></div><div id="dictList"></div>`;
  for (let b of host.querySelectorAll('[data-dictionary]'))
    b.onclick = () => dictionaryPanel(b.dataset.dictionary);
  function listWords() {
    const q = norm($('#dictSearch').value);
    $('#dictList').innerHTML = db.dict[k]
      .map((word, i) =>
        norm(word).includes(q) || norm(term(word)).includes(q)
          ? `<button data-word="${i}"><strong>${esc(term(word))}</strong><small>${counts.get(word)?.size || 0} ${uiText('tyt.')}</small>${icon('edit')}</button>`
          : '',
      )
      .join('');
    for (let b of host.querySelectorAll('[data-word]'))
      b.onclick = () => editWord(db.dict[k][+b.dataset.word]);
  }
  listWords();
  $('#dictSearch').oninput = listWords;
  function process(map) {
    for (const m of rows) writeDict(m, k, [...new Set(dictValues(m, k).map(map).filter(Boolean))]);
    db.dict[k] = unique(db.dict[k].map(map));
    if (k === 'genre' && genre) genre = map(genre);
    if (k === 'country' && countryFilter) countryFilter = map(countryFilter);
    if (k === 'audio' && versionFilter) versionFilter = map(versionFilter);
    save();
    update(true);
    dictionaryPanel(k);
  }
  $('#normalize').onclick = () => {
    const changes = db.dict[k].map((x) => [x, canon(k, x)]).filter(([x, y]) => x !== y);
    if (!changes.length) return ($('#dictEdit').textContent = uiText('Nazwy są już spójne.'));
    if (
      confirm(
        `${uiText('Połączyć nazwy w całej bibliotece?')}
` + changes.map(([x, y]) => x + ' → ' + y).join('\n'),
      )
    )
      process((x) => canon(k, x));
  };
  $('#addWord').onclick = () => editWord('');
  function editWord(old) {
    $('#dictEdit').innerHTML =
      `<form id="editWord"><div class="newGroup"><input name="word" maxlength="70" required placeholder="${uiText('Nowa nazwa')}" value="${esc(old)}"><button class="btn primary">${uiText('Zapisz')}</button>${old ? `<button type="button" class="btn" id="dropWord">${uiText('Usuń')}</button>` : ''}</div>
  ${old ? selectField('merge', uiText('Połącz z'), '', samePairs(db.dict[k].filter((x) => x !== old)), uiText('Pozostaw osobno')) : ''}<div class="rangeError"></div></form>`;
    let form = $('#editWord');
    form.elements.word.focus();
    if (old)
      $('#dropWord').onclick = () => {
        if (counts.has(old))
          return ($('#dictEdit .rangeError').textContent = uiText(
            'Ta pozycja jest używana. Najpierw połącz ją z inną.',
          ));
        if (confirm(uiText('Usunąć „') + old + '”?')) process((x) => (x === old ? '' : x));
      };
    form.onsubmit = (e) => {
      e.preventDefault();
      const merge = form.elements.merge?.value;
      let name = merge || form.elements.word.value.trim().replace(/\s+/g, ' ');
      if (k === 'mediaType' && ['film', 'serial'].includes(slug(name)))
        return ($('#dictEdit .rangeError').textContent = uiText('Film i Serial są typami wbudowanymi.'));
      if (!name || /[,;]/.test(name))
        return ($('#dictEdit .rangeError').textContent = uiText('Wpisz jedną nazwę.'));
      if (!merge && db.dict[k].some((w) => w !== old && slug(w) === slug(name)))
        return ($('#dictEdit .rangeError').textContent = uiText('Ta nazwa już istnieje.'));
      if (!old) {
        db.dict[k].push(canon(k, name));
        db.dict[k] = unique(db.dict[k]);
        save();
        return dictionaryPanel(k);
      }
      if (confirm(uiText('Zmienić „') + old + '” na „' + name + '” we wszystkich wpisach?'))
        process((x) => (x === old ? name : x));
    };
  }
}
function choiceWidget(k, label) {
  return `<div class="choice" data-dict="${k}"><span>${label}</span><div class="tokens"></div><input type="search" aria-label="${uiText('Wyszukaj')} · ${label}" placeholder="${uiText('Wybierz z listy…')}" autocomplete="off"><div class="choices" hidden></div></div>`;
}
function setupChoices(form, m) {
  const selected = {};
  for (let node of form.querySelectorAll('[data-dict]')) {
    let k = node.dataset.dict,
      values = (selected[k] = dictValues(m, k)),
      search = node.querySelector('input'),
      menu = node.querySelector('.choices');
    let suggestions = [];
    const paint = () => {
      node.querySelector('.tokens').innerHTML = values
        .map(
          (v, i) =>
            `<button type="button" data-unset="${i}" title="${uiText('Usuń z wyboru')}">${esc(term(v))} ${icon('close')}</button>`,
        )
        .join('');
      for (const b of node.querySelectorAll('[data-unset]'))
        b.onclick = () => {
          values.splice(+b.dataset.unset, 1);
          paint();
        };
      const words = unique([...db.dict[k], ...suggestions]).filter(
        (x) =>
          !values.includes(x) &&
          (norm(x).includes(norm(search.value)) || norm(term(x)).includes(norm(search.value))),
      );
      menu.innerHTML =
        words.map((v, i) => `<button type="button" data-option="${i}">${esc(term(v))}</button>`).join('') ||
        `<small>${uiText('Nowe pozycje dodasz w ustawieniach.')}</small>`;
      for (const b of menu.querySelectorAll('button'))
        b.onclick = () => {
          values.push(words[b.dataset.option]);
          search.value = '';
          menu.hidden = true;
          paint();
        };
    };
    node.fill = (words, replace) => {
      suggestions = unique(words.map((v) => canon(k, v)));
      if (suggestions.length && (replace || !values.length)) values.splice(0, values.length, ...suggestions);
      paint();
    };
    search.onfocus =
      search.oninput =
      search.onclick =
        () => {
          menu.hidden = false;
          paint();
        };
    search.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Enter') menu.querySelector('button')?.click();
        menu.hidden = true;
      }
    };
    node.onfocusout = (e) => {
      if (!node.contains(e.relatedTarget)) {
        menu.hidden = true;
        search.value = '';
      }
    };
    paint();
  }
  return selected;
}
function constrainNumbers(form) {
  for (let [k, max] of [
    ['year', 4],
    ['s', 2],
    ['e', 3],
  ]) {
    const el = form.elements.namedItem(k);
    if (!el) continue;
    el.type = 'text';
    el.inputMode = 'numeric';
    el.maxLength = max;
    el.pattern = '[0-9]{1,' + max + '}';
    el.oninput = () => {
      el.value = el.value.replace(/\D/g, '').slice(0, max);
    };
  }
  const score = form.elements.score;
  score.oninput = () => {
    let [a, b] = score.value.replace(/[^0-9.,]/g, '').split(/[.,]/);
    score.value =
      (+a > 10 ? '10' : a.slice(0, 2)) + (b === undefined ? '' : ',' + (+a >= 10 ? '0' : b.slice(0, 1)));
  };
}
