'use strict';
function columnPresets() {
  const presets = {
    compact: ['title', 'year', 'genre', 'bytes', 'score', 'progress'],
    cinema: ['title', 'originalTitle', 'year', 'genre', 'country', 'version', 'length', 'score', 'progress'],
    files: ['title', 'bytes', 'format', 'resolution', 'codec', 'soundCodec', 'fps', 'length'],
    all: allCols.map(([k]) => k),
  };
  return presets;
}
const columnTiles = uiLabels(() => ({
  compact: [uiText('Kompaktowy'), 'backList'],
  cinema: [uiText('Filmowy'), 'movies'],
  files: [uiText('Techniczny'), 'chip65'],
  all: [uiText('Wszystkie'), 'tiles'],
  mine: [uiText('Mój układ'), 'bookmark'],
}));
icons.chip65 =
  '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".7"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/>';
function columnChoices() {
  return `<form id="tableForm">
 <div class="tileHead"><button type="button" class="textbtn" id="rememberCols"></button></div>
 <div class="colTiles" role="group" aria-label="${uiText('Wybierz układ kolumn')}">${Object.entries(
   columnTiles,
 )
   .map(
     ([k, [name, glyph]]) =>
       `<button type="button" data-preset="${k}"><i>${icon(glyph)}</i><span>${name}<small></small></span>${lc('circle-check')}</button>`,
   )
   .join('')}</div>
 <div class="tileInfo"><div id="colStatus" role="status"></div><label class="numberChoice"><input name="numberRows" type="checkbox" ${db.numberRows !== false ? 'checked' : ''}> ${uiText('Lp. w bibliotece')}</label></div>
 <div id="columnPreview" tabindex="0" aria-label="${uiText('Podgląd wiersza biblioteki')}"></div>
 ${columnSettings()}<div class="actions"><span id="columnsError" role="status"></span><button type="button" class="btn" data-act="defaultView">${uiText('Domyślne')}</button><button type="submit" class="btn primary">${uiText('Zastosuj')}</button></div></form>`;
}
const hasColumnTitle = (keys) => keys.some((k) => k === 'title' || k === 'originalTitle');
function columnSample(m, k, first) {
  if (!m) return '—';
  if (k === 'originalTitle') return m.originalTitle || (first === k ? m.title : '—');
  if (k === 'title' && first === 'originalTitle' && (!m.originalTitle || m.originalTitle === m.title))
    return '—';
  const v = value(m, k);
  if (k === 'bytes') return formatBytes(v);
  if (k === 'length') return v ? time(v) : '—';
  if (k === 'score') return v ? '★ ' + m.score : '—';
  if (k === 'progress')
    return statusOf(m) === 'seen' ? '100%' : statusOf(m) === 'active' ? pct(m) + '%' : '—';
  return v || '—';
}
function bindColumnChoices() {
  const form = $('#tableForm'),
    inputs = [...form.querySelectorAll('[name=visible]')],
    presets = columnPresets();
  const known = presets.all,
    remember = $('#rememberCols'),
    sample = roots[0] || pool[0];
  const sorted = initialOrder().filter((k) => k !== 'uid');
  const order = [
    ...new Set([...db.columnOrder.filter((k) => known.includes(k) && k !== 'uid'), ...sorted, 'uid']),
  ];
  const fields = () => order.filter((k) => inputs.some((el) => el.value === k && el.checked));
  if (Array.isArray(db.myColumns)) {
    const saved = known.filter((k) => db.myColumns.includes(k));
    if (hasColumnTitle(saved)) presets.mine = saved;
  }
  let preferred = 'mine';
  function preview() {
    const keys = fields(),
      valid = hasColumnTitle(keys),
      same = (a) => a && a.length === keys.length && keys.every((k) => a.includes(k));
    const active = same(presets[preferred]) ? preferred : Object.keys(presets).find((k) => same(presets[k]));
    for (const b of form.querySelectorAll('[data-preset]')) {
      const k = b.dataset.preset,
        list = presets[k];
      b.setAttribute('aria-pressed', String(k === active));
      b.classList.toggle('unsaved', !list);
      b.disabled = !list && !valid;
      b.querySelector('small').textContent = list
        ? list.length +
          ' ' +
          (list.length === 1
            ? uiText('kolumna')
            : [2, 3, 4, 22, 23, 24].includes(list.length)
              ? uiText('kolumny')
              : uiText('kolumn'))
        : uiText('Zapamiętaj');
      b.title = list
        ? order
            .filter((k) => list.includes(k))
            .map((k) => allCols.find(([id]) => id === k)[1])
            .join(' · ')
        : uiText('Zapamiętaj zaznaczone kolumny');
    }
    remember.innerHTML =
      icon('save') + (presets.mine ? uiText('Aktualizuj mój układ') : uiText('Zapamiętaj mój układ'));
    remember.disabled = !valid || !!same(presets.mine);
    $('#columnsError').textContent = valid ? '' : uiText('Zostaw przynajmniej jeden tytuł.');
    $('#colStatus').innerHTML =
      '<b>' +
      (columnTiles[active]?.[0] || uiText('Własny')) +
      '</b> · ' +
      keys.length +
      ` ${uiText('z')} ` +
      known.length +
      ` ${uiText('kolumn')}`;
    for (const f of form.querySelectorAll('fieldset')) {
      const legend = f.querySelector('legend');
      if (!legend.querySelector('small')) legend.append(document.createElement('small'));
      legend.querySelector('small').textContent =
        f.querySelectorAll('input:checked').length + ' / ' + f.querySelectorAll('input').length;
    }
    const first = keys.find((k) => k === 'title' || k === 'originalTitle');
    const cell = (h, v, k) =>
      `<span class="${k === first ? 'firstCol' : ''}"><small>${esc(h)}</small><span title="${esc(v)}">${esc(v)}</span></span>`;
    $('#columnPreview').innerHTML =
      (form.elements.numberRows.checked ? cell(uiText('Lp.'), 1, 'lp') : '') +
      keys.map((k) => cell(allCols.find(([id]) => id === k)[1], columnSample(sample, k, first), k)).join('');
  }
  remember.onclick = async () => {
    const selected = fields();
    if (!hasColumnTitle(selected)) return;
    db.myColumns = presets.mine = selected;
    preferred = 'mine';
    preview();
    try {
      await save();
      toast(uiText('Zapamiętano mój układ'));
    } catch {
      $('#columnsError')?.replaceChildren(uiText('Zapis nie powiódł się.'));
    }
  };
  for (const b of form.querySelectorAll('[data-preset]'))
    b.onclick = () => {
      preferred = b.dataset.preset;
      if (!presets[preferred]) return remember.click();
      for (const el of inputs) el.checked = presets[preferred].includes(el.value);
      preview();
      $('#columnPreview').scrollLeft = 0;
    };
  form.onchange = preview;
  preview();
}

const artSizes = uiLabels(() => ({
  projector: [uiText('O programie'), 85],
  seat: [uiText('Historia'), 85],
  clap: [uiText('Moja lista'), 80],
  reel: [uiText('Statystyki'), 90],
  panorama: [uiText('Kolekcje'), 100],
}));
function artPrefs() {
  const prefs = db.cinemaArt || {};
  const read = (key, fallback, min, max) =>
    Number.isFinite(prefs[key]) ? Math.min(max, Math.max(min, prefs[key])) : fallback;
  return {
    intensity: read('intensity', 100, 0, 100),
    ...Object.fromEntries(Object.entries(artSizes).map(([k, [, v]]) => [k, read(k, v, 60, 105)])),
  };
}
function applyIllustrations() {
  const prefs = artPrefs(),
    root = document.documentElement;
  root.classList.toggle('hideCinemaArt', prefs.intensity === 0);
  for (const [k, v] of Object.entries(prefs)) root.style.setProperty('--cin-' + k, v / 100);
}
function illustrationSettings() {
  const prefs = artPrefs();
  const control = (k, label, min, max) =>
    `<label class="artRange">${label}<input type="range" min="${min}" max="${max}" step="5" value="${prefs[k]}" data-artsize="${k}"><output>${prefs[k]}%</output></label>`;
  return `<section class="artPrefs"><h4>${uiText('Kinowe ilustracje')}</h4>
 <div class="artChoice"><div class="artSample" aria-hidden="true"><div class="cinArt projector"></div></div><div>${control('intensity', uiText('Intensywność'), 0, 100)}<div class="artOptions">${[
   ['0', uiText('Wyłącz')],
   ['55', uiText('Subtelnie')],
   ['100', uiText('Pełny efekt')],
 ]
   .map(([n, label]) => `<button data-intensity="${n}">${label}</button>`)
   .join('')}</div></div></div>
 <details><summary>${uiText('Rozmiar grafik i wysokość banera')}</summary>${Object.entries(artSizes)
   .map(([k, [label]]) => control(k, label, 60, 105))
   .join(
     '',
   )}<button class="textbtn" id="resetArt">${uiText('Przywróć domyślne rozmiary')}</button></details></section>`;
}
function setupIllustrations() {
  const host = $('.artPrefs'),
    sample = host.querySelector('.artSample');
  const sync = () => {
    const prefs = artPrefs();
    for (const el of host.querySelectorAll('[data-artsize]')) {
      el.value = prefs[el.dataset.artsize];
      el.nextElementSibling.textContent = el.value + '%';
    }
    for (const b of host.querySelectorAll('[data-intensity]'))
      b.setAttribute('aria-pressed', String(+b.dataset.intensity === prefs.intensity));
    applyIllustrations();
  };
  for (const el of host.querySelectorAll('[data-artsize]')) {
    el.oninput = () => {
      const k = el.dataset.artsize;
      db.cinemaArt = { ...artPrefs(), [k]: +el.value };
      if (k === 'panorama') {
        if (!sample.querySelector('.panorama')) {
          const posters = [0, 2, 5]
            .map((i) => '<img alt="" src="' + esc(img(movies[i].poster)) + '">')
            .join('');
          sample.innerHTML = '<div class="panorama">' + posters + '</div>';
        }
      } else if (k !== 'intensity') {
        sample.innerHTML = '<div class="cinArt ' + k + '"></div>';
      }
      sync();
    };
    el.onchange = () => save();
  }
  for (const b of host.querySelectorAll('[data-intensity]'))
    b.onclick = () => {
      db.cinemaArt = { ...artPrefs(), intensity: +b.dataset.intensity };
      sync();
      save();
    };
  $('#resetArt').onclick = () => {
    db.cinemaArt = { intensity: artPrefs().intensity };
    sync();
    save();
  };
  sync();
}
function collectionBanner(c) {
  const members = membersOf(c),
    files = members.flatMap(leafs),
    seconds = files.reduce((n, m) => n + duration(m), 0);
  const total =
    files.length && files.every((m) => duration(m))
      ? ' · ' + esc(lengthText({ file: true, duration: seconds }))
      : '';
  const images = members
    .map((m) => img(m.poster) || img(m.art))
    .filter(Boolean)
    .slice(0, 3);
  const title = esc(c.name);
  return `<div class="panorama" aria-hidden="true">${images.map((s) => `<img alt="" src="${esc(s)}">`).join('') || '<span class="cinArt reel"></span>'}</div>
 <div class="collectionName"><small>${icon(c.symbol)} ${uiText('Kolekcja')}</small><strong title="${title}">${title}</strong><span>${uiText('Filmy ·')} ${members.filter((m) => !isShow(m)).length}　${uiText('Seriale ·')} ${members.filter(isShow).length}${total}</span></div>`;
}
function drawCinemaList(filtered) {
  if (page !== 'list') return;
  const host = $('#collectionLine');
  if (!items.length) {
    if (!filtered && !q)
      $('#results .empty')?.insertAdjacentHTML(
        'afterbegin',
        '<div class="cinArt clap" aria-hidden="true"></div>',
      );
    return;
  }
  const shows = roots.filter(isShow).length;
  host.innerHTML = `<div class="watchListHeader"><div><strong>${uiText('Do obejrzenia')}</strong><small>${uiText('Filmy ·')} ${roots.length - shows}　${uiText('Seriale ·')} ${shows}</small></div><div class="cinArt clap" aria-hidden="true"></div></div>`;
}
