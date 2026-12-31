'use strict';
const namingFields = uiLabels(() => ({
  Oryginalny: uiText('Tytuł oryginalny'),
  Polski: uiText('Tytuł polski'),
  Rok: uiText('Rok produkcji'),
  Numer: uiText('Numer w kolekcji'),
  Kolekcja: uiText('Nazwa kolekcji'),
  Jakość: uiText('Jakość'),
  Odcinek: uiText('Numer odcinka'),
}));
const joins = [' ', ' - ', '_', '.'];
const brackets = ['', '()', '[]'];
const maskPart = ({ key, wrap }) => (wrap[0] || '') + '{' + key + '}' + (wrap[1] || '');
// Only switch to the visual editor when it can reproduce the exact saved text.
function simpleMask(text) {
  const tokens = [...text.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
  if (
    !tokens.length ||
    new Set(tokens).size !== tokens.length ||
    tokens.some((k) => !Object.hasOwn(namingFields, k))
  )
    return null;
  const rows = tokens.map((key) => ({
    key,
    active: true,
    wrap: brackets.find((w) => w && text.includes(maskPart({ key, wrap: w }))) || '',
  }));
  const sep = joins.find((j) => rows.map(maskPart).join(j) === text);
  if (sep === undefined) return null;
  for (const key of Object.keys(namingFields))
    if (!tokens.includes(key))
      rows.push({ key, active: false, wrap: key === 'Polski' ? '()' : key === 'Rok' ? '[]' : '' });
  return { sep, rows };
}
function nameSettings() {
  return `<div class="naming">
 <div class="nameTabs">${tabs({ file: uiText('Plik wideo'), folder: uiText('Folder filmu'), series: uiText('Folder kolekcji') }, 'file', 'data-mask')}</div>
 <div id="maskEditor"></div>
 <section class="setCard rootSettings"><h4>${lc('folder-input')}${uiText('Foldery docelowe')}</h4>
 <p class="hint">${uiText('Przy przenoszeniu CINORA zaproponuje wybrany folder. Możesz go wtedy zmienić. Wybór tutaj zapisuje się od razu i nie przenosi żadnych plików.')}</p>
 ${['movies', 'shows'].map((k, i) => `<div class="rootLine" data-location="${k}"><b>${lc(i ? 'tv-minimal' : 'film')}${i ? uiText('Seriale') : uiText('Filmy')}</b><span>${uiText('Nie wybrano')}</span><button class="btn" data-root="${k}">${uiText('Wybierz folder')}</button><button class="icon" disabled data-open title="${uiText('Otwórz w Eksploratorze')}" aria-label="${uiText('Otwórz w Eksploratorze')}">${lc('folder-open')}</button><button class="icon" disabled data-clear title="${uiText('Wyczyść wybór folderu')}" aria-label="${uiText('Wyczyść wybór folderu')}">${icon('close')}</button></div>`).join('')}</section>
 <div class="actions"><span id="maskNote" role="status"></span><button id="patternDefault" class="btn">${icon('rew')}${uiText('Przywróć domyślne')}</button><button id="patternSave" class="btn primary">${icon('save')}${uiText('Zapisz szablony')}</button></div></div>`;
}
function bindNaming() {
  const editor = $('#maskEditor'),
    note = $('#maskNote'),
    draft = fileOptions();
  const custom = new Set(),
    models = {};
  let key = 'file',
    episodeSample = false;
  const sample = {
    title: 'Bad Boys 3',
    originalTitle: 'Bad Boys for Life',
    year: 2020,
    uid: 'ex',
    file: {},
    size: '1920 × 800',
  };
  const collection = { name: 'Bad Boys', entries: { ex: 3 } };
  const buttons = [...box.querySelectorAll('[data-mask]')];
  function preview() {
    const out = editor.querySelector('output');
    const episode = episodeSample && key !== 'series';
    const name = fileLabel(
      draft[key],
      episode ? { ...sample, title: 'Szron', originalTitle: 'Szron', year: 2025, ep: 'S01E03' } : sample,
      episode ? { name: 'Szron', entries: { ex: 1 } } : collection,
    );
    out.textContent = name ? name + (key === 'file' ? '.mkv' : '') : uiText('Wybierz pola nazwy');
    note.textContent = Object.keys(maskDefaults).some((k) => draft[k] !== fileOptions()[k])
      ? uiText('Niezapisane zmiany')
      : '';
  }
  function render() {
    const series = key === 'series';
    const model = (models[key] ||= simpleMask(draft[key]));
    const advanced = custom.has(key) || (!series && !model);
    const fields = series ? ['Kolekcja'] : Object.keys(namingFields);
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mask === key));
    const opts = (arr, v, labels) =>
      arr.map((w, i) => `<option value="${w}" ${w === v ? 'selected' : ''}>${labels[i]}</option>`).join('');
    const literal = series && /^\{Kolekcja\} [^{}]+$/.test(draft[key]);
    const manual = advanced || (series && !literal);
    editor.innerHTML = `<div class="maskControls"><b>${manual ? uiText('Własny szablon') : series ? uiText('Nazwa i stały dopisek') : uiText('Składniki nazwy')}</b>
   ${!series && !manual ? `<label>Separator<select id="joinNames">${opts(joins, model.sep, [uiText('Spacja'), uiText('Myślnik'), uiText('Podkreślenie'), uiText('Kropka')])}</select></label>` : ''}
   <button id="editMode" class="textbtn">${icon(manual ? 'sliders' : 'edit')}${manual ? uiText('Kreator') : uiText('Edytuj ręcznie')}</button></div>
   ${
     manual
       ? `<input spellcheck="false" aria-label="${uiText('Własny szablon')}" id="rawMask" maxlength="170" value="${esc(draft[key])}"><div class="maskTags">${fields.map((f) => `<button data-token="${f}">${f}</button>`).join('')}</div>
    <p class="hint">${series ? uiText('Wpisz nazwę kolekcji za pomocą znacznika i dodaj stały tekst, np. SERIES.') : uiText('Kliknij znacznik, aby wstawić go w miejscu kursora.')}</p>`
       : series
         ? `<label class="seriesSuffix">${uiText('Dopisek po nazwie kolekcji')}<input id="suffix" spellcheck="false" maxlength="159" value="${esc(draft[key].slice(10).trim())}"></label><p class="hint">${uiText('Dopisek pozwala rozpoznać folder kolekcji przy dodawaniu filmów.')}</p>`
         : `<div class="maskGrid">${model.rows
             .map(
               ({ key: f, active, wrap }, i) => `<div class="maskRow" data-pos="${i}" draggable="true">
     <span class="maskGrip" title="${uiText('Przeciągnij, aby zmienić kolejność')}">⠿</span>
     <label><input type="checkbox" value="${f}" ${active ? 'checked' : ''}>${namingFields[f]}</label>
     <select aria-label="${uiText('Nawiasy')} · ${namingFields[f]}" ${active ? '' : 'disabled'}>${opts(brackets, wrap, [uiText('Brak'), '( )', '[ ]'])}</select>
     ${[-1, 1].map((n) => `<button class="icon" data-step="${n}" ${model.rows[i + n] ? '' : 'disabled'} aria-label="${namingFields[f]} · ${n < 0 ? uiText('Wcześniej') : uiText('Później')}">${icon(n < 0 ? 'up' : 'down')}</button>`).join('')}</div>`,
             )
             .join('')}</div>`
   }
   <div class="liveSample"><span>${uiText('Przykład')}</span><output aria-live="polite"></output>${series ? '' : '<button id="sampleChange" class="textbtn"></button>'}</div>`;
    const change = editor.querySelector('#sampleChange');
    const sampleButton = () => {
      if (change) change.textContent = episodeSample ? uiText('Pokaż film') : uiText('Pokaż odcinek');
    };
    if (change)
      change.onclick = () => {
        episodeSample = !episodeSample;
        sampleButton();
        preview();
      };
    sampleButton();
    preview();
    $('#editMode').onclick = () => {
      custom.add(key);
      render();
    };
    if (manual) {
      const input = $('#rawMask');
      input.oninput = () => {
        draft[key] = input.value;
        models[key] = null;
        preview();
      };
      $('#editMode').onclick = () => {
        if (series ? !/^\{Kolekcja\} [^{}]+$/.test(draft[key]) : !simpleMask(draft[key])) {
          note.textContent = uiText('Kreator wymaga prostego wzoru. Zachowano Twój zapis.');
          return;
        }
        custom.delete(key);
        render();
      };
      for (const b of editor.querySelectorAll('[data-token]'))
        b.onclick = () => {
          input.setRangeText('{' + b.dataset.token + '}', input.selectionStart, input.selectionEnd, 'end');
          input.focus();
          input.oninput();
        };
      return;
    }
    if (series) {
      $('#suffix').oninput = (e) => {
        draft[key] = '{Kolekcja} ' + e.target.value.trim();
        preview();
      };
      return;
    }
    const sync = () => {
      draft[key] = model.rows
        .filter((r) => r.active)
        .map(maskPart)
        .join(model.sep);
      preview();
    };
    $('#joinNames').onchange = (e) => {
      model.sep = e.target.value;
      sync();
    };
    let dragging;
    function move(i, j) {
      if (i === j || !model.rows[i] || !model.rows[j]) return;
      model.rows.splice(j, 0, ...model.rows.splice(i, 1));
      sync();
      render();
      editor.querySelector('[data-pos="' + j + '"] input').focus({ preventScroll: true });
    }
    for (const el of editor.querySelectorAll('.maskRow')) {
      const i = +el.dataset.pos,
        row = model.rows[i],
        select = el.querySelector('select');
      el.querySelector('input').onchange = (e) => {
        row.active = e.target.checked;
        select.disabled = !row.active;
        if (row.key === 'Odcinek') {
          episodeSample = true;
          sampleButton();
        }
        sync();
      };
      select.onchange = (e) => {
        row.wrap = e.target.value;
        sync();
      };
      el.querySelectorAll('button').forEach((b) => (b.onclick = () => move(i, i + Number(b.dataset.step))));
      el.ondragstart = (e) => {
        dragging = i;
        e.dataTransfer.setData('text/plain', row.key);
        e.dataTransfer.effectAllowed = 'move';
      };
      el.ondragover = (e) => {
        if (dragging != null) {
          e.preventDefault();
          e.stopPropagation();
          el.classList.add('dropHere');
        }
      };
      el.ondragleave = () => el.classList.remove('dropHere');
      el.ondragend = () => {
        dragging = null;
        editor.querySelectorAll('.dropHere').forEach((r) => r.classList.remove('dropHere'));
      };
      el.ondrop = (e) => {
        if (dragging != null) {
          e.preventDefault();
          e.stopPropagation();
          el.classList.remove('dropHere');
          move(dragging, i);
        }
      };
    }
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        key = b.dataset.mask;
        render();
      }),
  );
  $('#patternDefault').onclick = () => {
    Object.assign(draft, maskDefaults);
    custom.clear();
    for (const k of Object.keys(maskDefaults)) delete models[k];
    render();
  };
  $('#patternSave').onclick = () => {
    for (const k of Object.keys(maskDefaults)) {
      const v = draft[k].trim();
      if (
        !v ||
        v.length > 170 ||
        /[<>:"/\\|?*]/.test(v) ||
        (k === 'series'
          ? v.split('{Kolekcja}').length !== 2 ||
            !v.replace('{Kolekcja}', '').trim() ||
            /[{}]/.test(v.replace('{Kolekcja}', ''))
          : /[{}]/.test(v.replace(/\{(Oryginalny|Polski|Rok|Kolekcja|Numer|Jakość|Odcinek)\}/g, '')) ||
            !fileLabel(v, { ...sample, ep: 'S01E03' }, collection))
      ) {
        key = k;
        render();
        note.textContent =
          k === 'series'
            ? uiText('Podaj nazwę kolekcji i stały dopisek.')
            : uiText('Sprawdź pola i nawiasy w nazwie.');
        return;
      }
    }
    db.patterns = Object.fromEntries(Object.keys(maskDefaults).map((k) => [k, draft[k].trim()]));
    db.patterns.explicitEpisode = true;
    save().then(
      () => {
        if (note.isConnected && note.textContent !== uiText('Błąd zapisu')) {
          preview();
          if (!note.textContent) note.textContent = uiText('Zapisano szablony');
        }
      },
      () => {
        note.textContent = uiText('Błąd zapisu');
      },
    );
  };
  render();
  const panel = box.querySelector('.rootSettings');
  async function locations(mode = 'roots', key) {
    const roots = await org('', { mode, key });
    for (const line of panel.querySelectorAll('[data-location]')) {
      const k = line.dataset.location,
        v = roots[k];
      line.querySelector('span').textContent = v || uiText('Nie wybrano');
      for (const [sel, op] of [
        ['root', 'pickRoot'],
        ['open', 'openRoot'],
        ['clear', 'clearRoot'],
      ]) {
        const b = line.querySelector('[data-' + sel + ']');
        b.disabled = !v && sel !== 'root';
        b.onclick = () => run(() => locations(op, k));
      }
    }
  }
  if (desktop) run(() => locations());
}
