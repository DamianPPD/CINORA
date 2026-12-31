'use strict';
function filters() {
  const src = subset().flatMap(leafs),
    t = technicalFilter,
    sel = (n, title, values) => selectField(n, title, t[n], samePairs(unique(values), term));
  const segments = (name, title, options, cur) =>
    `<div class="seg63"><span>${title}</span><div>${[['', uiText('Wszystkie')], ...options].map(([v, s]) => `<label><input name="${name}" type="radio" value="${esc(v)}" ${v === (cur || '') ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div></div>`;
  const lookup = (key, title, val, opts, multi = false) =>
    `<details class="choose63"><summary>${title}<span></span></summary><div><input type="search" aria-label="${uiText('Szukaj')}" placeholder="${uiText('Szukaj…')}"><section>${(multi
      ? []
      : ['']
    )
      .concat(unique(opts))
      .map(
        (v) =>
          `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${key}" value="${esc(v)}" ${(multi ? val.split('|').includes(v) : val === v) ? 'checked' : ''}>${esc((key === 'folder' ? v : term(v)) || uiText('Wszystkie'))}</label>`,
      )
      .join('')}</section></div></details>`;
  const facets = Object.entries(fileFacetNames)
    .map(([k, label]) => {
      const values = unique(
        src.flatMap((m) => {
          const a = (k === 'mediaType' ? typeName(m) : tech(m, k)) || 'Nieznana';
          return k === 'soundCodec' ? splitNames(a) : [a];
        }),
      );
      return k === 'quality' ? segments(k, label, samePairs(values, term), t[k]) : sel(k, label, values);
    })
    .join('');
  panel(
    uiText('Filtry'),
    `<form id="filterForm"><div class="filterBody63">
 <section><h3>${lc('clapperboard')} ${uiText('Film i serial')}</h3>
 ${segments('status', uiText('Stan oglądania'), Object.entries(stateLabels), progressFilter)}
 <div class="filterRow">${lookup('genre', uiText('Gatunek'), genre, src.flatMap(genresOf), true)}${lookup(
   'country',
   uiText('Kraj produkcji'),
   countryFilter,
   src.flatMap((x) => splitNames(x.country)),
 )}
 ${selectField('version', uiText('Wersja'), versionFilter, [...samePairs(unique([...db.dict.audio, 'Napisy']), term), ['unknown', uiText('Nie podano')]])}
 <label>${uiText('Ocena od')}<input name="rating" type="number" step=".1" min="0" max="10" value="${esc(t.rating || '')}" placeholder="0 – 10"></label>
 ${['yearFrom', 'yearTo'].map((k, i) => `<label>${uiText('Rok')} ${i ? uiText('do') : uiText('od')}<input type="number" min="1800" max="9999" name="${k}" value="${esc(t[k] || '')}" placeholder="${uiText('Bez ograniczeń')}"></label>`).join('')}${selectField(
   'source',
   uiText('Źródło'),
   t.source,
   [
     ['local', uiText('Pliki z dysku')],
     ['demo', uiText('Przykłady')],
   ],
 )}</div>${
   src.some((m) => m.folder)
     ? lookup(
         'folder',
         'Folder',
         folderFilter,
         src.map((m) => m.folder),
       )
     : ''
 }</section>
 <section><h3>${lc('monitor-play')} ${uiText('Obraz i dźwięk')}</h3><div class="filterRow">${facets}
 </div>
 ${sizeFields()}</section></div>
 <div class="actions"><button type="button" class="btn" id="clear63">${uiText('Wyczyść')}</button><button type="button" data-act="close" class="btn">${uiText('Anuluj')}</button><button type="submit" class="btn primary"></button></div></form>`,
  );
  const f = $('#filterForm'),
    submit = f.querySelector('[type=submit]'),
    lists = [...f.querySelectorAll('details')];
  for (const d of lists) {
    const search = d.querySelector('input[type=search]');
    search.oninput = () =>
      d
        .querySelectorAll('label')
        .forEach((l) => (l.hidden = !norm(l.textContent).includes(norm(search.value))));
    d.onchange = (e) => {
      if (e.target.type === 'radio') d.open = false;
    };
    d.ontoggle = () => {
      if (d.open) {
        search.focus();
        d.scrollIntoView({ block: 'nearest' });
      }
    };
  }
  f.addEventListener('pointerdown', (e) =>
    lists.forEach((d) => {
      if (!d.contains(e.target)) d.open = false;
    }),
  );
  function apply(commit = false) {
    const fd = new FormData(f),
      prev = [technicalFilter, sizeFilter, genre, countryFilter, versionFilter, progressFilter, folderFilter];
    for (const d of lists)
      d.querySelector('summary span').textContent =
        Array.from(d.querySelectorAll(':checked'), (x) => (x.name === 'folder' ? x.value : term(x.value)))
          .filter(Boolean)
          .join(', ') || uiText('Wszystkie');
    submit.textContent = uiText('Sprawdź zakres');
    submit.disabled = true;
    $('.rangeError').textContent = '';
    if (!f.checkValidity()) return;
    if (fd.get('yearFrom') && fd.get('yearTo') && +fd.get('yearFrom') > +fd.get('yearTo')) {
      $('.rangeError').textContent = uiText('Sprawdź kolejność lat.');
      return;
    }
    if (!getSizeFields(fd)) return;
    technicalFilter = Object.fromEntries(
      [...Object.keys(fileFacetNames), 'source', 'rating', 'yearFrom', 'yearTo'].map((k) => [
        k,
        fd.get(k) || '',
      ]),
    );
    genre = fd.getAll('genre').join('|');
    countryFilter = fd.get('country') || '';
    versionFilter = fd.get('version');
    progressFilter = fd.get('status') || '';
    folderFilter = fd.get('folder') || '';
    if (commit) {
      box.close();
      collapsed43.clear();
      update();
      return;
    }
    try {
      submit.textContent = uiText('Pokaż wyniki (') + results(true) + ')';
      submit.disabled = false;
    } finally {
      [technicalFilter, sizeFilter, genre, countryFilter, versionFilter, progressFilter, folderFilter] = prev;
    }
  }
  f.oninput = () => apply();
  f.onsubmit = (e) => {
    e.preventDefault();
    apply(true);
  };
  $('#clear63').onclick = () => {
    for (const x of f.querySelectorAll('select,input')) {
      if (x.type === 'radio' || x.type === 'checkbox') x.checked = !x.value;
      else x.value = x.name === 'scope' ? 'total' : x.name === 'unit' ? 'GB' : '';
      if (x.type === 'search') x.oninput();
    }
    apply();
  };
  apply();
}
