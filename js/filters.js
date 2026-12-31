'use strict';
function filters() {
  const src = subset().flatMap(leafs),
    t = technicalFilter,
    sel = (n, title, values) => selectField(n, title, t[n], samePairs(unique(values)));
  const segments = (name, title, options, cur) =>
    `<div class="seg63"><span>${title}</span><div>${[['', 'Wszystkie'], ...options].map(([v, s]) => `<label><input name="${name}" type="radio" value="${esc(v)}" ${v === (cur || '') ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div></div>`;
  const lookup = (key, title, val, opts, multi = false) =>
    `<details class="choose63"><summary>${title}<span></span></summary><div><input type="search" aria-label="Szukaj" placeholder="Szukaj…"><section>${(multi
      ? []
      : ['']
    )
      .concat(unique(opts))
      .map(
        (v) =>
          `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${key}" value="${esc(v)}" ${(multi ? val.split('|').includes(v) : val === v) ? 'checked' : ''}>${esc(v || 'Wszystkie')}</label>`,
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
      return k === 'quality' ? segments(k, label, samePairs(values), t[k]) : sel(k, label, values);
    })
    .join('');
  panel(
    'Filtry',
    `<form id="filterForm"><div class="filterBody63">
 <section><h3>${lc('clapperboard')} Film i serial</h3>
 ${segments('status', 'Stan oglądania', Object.entries(stateLabels), progressFilter)}
 <div class="filterRow">${lookup('genre', 'Gatunek', genre, src.flatMap(genresOf), true)}${lookup(
   'country',
   'Kraj produkcji',
   countryFilter,
   src.flatMap((x) => splitNames(x.country)),
 )}
 ${selectField('version', 'Wersja', versionFilter, [...samePairs(unique([...db.dict.audio, 'Napisy'])), ['unknown', 'Nie podano']])}
 <label>Ocena od<input name="rating" type="number" step=".1" min="0" max="10" value="${esc(t.rating || '')}" placeholder="0 – 10"></label>
 ${['yearFrom', 'yearTo'].map((k, i) => `<label>Rok ${i ? 'do' : 'od'}<input type="number" min="1800" max="9999" name="${k}" value="${esc(t[k] || '')}" placeholder="Bez ograniczeń"></label>`).join('')}${selectField(
   'source',
   'Źródło',
   t.source,
   [
     ['local', 'Pliki z dysku'],
     ['demo', 'Przykłady'],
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
 <section><h3>${lc('monitor-play')} Obraz i dźwięk</h3><div class="filterRow">${facets}
 </div>
 ${sizeFields()}</section></div>
 <div class="actions"><button type="button" class="btn" id="clear63">Wyczyść</button><button type="button" data-act="close" class="btn">Anuluj</button><button type="submit" class="btn primary"></button></div></form>`,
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
        Array.from(d.querySelectorAll(':checked'), (x) => x.value)
          .filter(Boolean)
          .join(', ') || 'Wszystkie';
    submit.textContent = 'Sprawdź zakres';
    submit.disabled = true;
    $('.rangeError').textContent = '';
    if (!f.checkValidity()) return;
    if (fd.get('yearFrom') && fd.get('yearTo') && +fd.get('yearFrom') > +fd.get('yearTo')) {
      $('.rangeError').textContent = 'Sprawdź kolejność lat.';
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
      submit.textContent = 'Pokaż wyniki (' + results(true) + ')';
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
