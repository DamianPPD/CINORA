'use strict';
const baseMask = '{Oryginalny} ({Polski}) [{Rok}]';
const maskDefaults = { file: baseMask + ' {Odcinek}', folder: baseMask, series: '{Kolekcja} SERIES' };
function fileOptions() {
  const { file, folder, series } = { ...maskDefaults, ...db.patterns };
  // Previous releases appended the episode outside the pattern.
  const legacy = db.patterns && !db.patterns.explicitEpisode && !file.includes('{Odcinek}');
  return { file: legacy ? file + ' {Odcinek}' : file, folder, series };
}
const org = (path, args) => desktop.organize(path, args);
const stem = (n) => n.replace(/\.[^.]+$/, '');
const extOf = (n) => n.slice(stem(n).length);
const fileGroup = (m) => groupsOf(rootOf(m)).find((g) => g.id === m.mainCollection) || groupsOf(rootOf(m))[0];
function fileLabel(mask, m, c) {
  const title = m.title || '',
    og = m.originalTitle || title;
  const fields = {
    Oryginalny: og,
    Polski: mask.includes('{Oryginalny}') && norm(og.trim()) === norm(title.trim()) ? '' : title,
    Rok: m.year,
    Kolekcja: c?.name,
    Numer: c ? String(positionOf(c, rootOf(m) || m)).padStart(2, '0') : '',
    Jakość: mask.includes('{Jakość}') ? tech(m, 'quality') : '',
    Odcinek: m.ep,
  };
  // Omit missing fields together with their punctuation and separator.
  const layout = simpleMask(mask);
  if (layout)
    mask = layout.rows
      .filter((r) => r.active && fields[r.key])
      .map(maskPart)
      .join(layout.sep);
  return mask
    .replace(/\{([^{}]+)\}/g, (_, k) => fields[k] || '')
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[-. ]+|[-. ]+$/g, '')
    .trim();
}
const parseSeries = (folder) => {
  const pattern = fileOptions().series;
  const parts = pattern.split('{Kolekcja}');
  if (parts.length !== 2 || !parts.join('').trim()) return '';
  for (const name of (folder || '').split('/').reverse()) {
    if (
      name.toLowerCase().startsWith(parts[0].toLowerCase()) &&
      name.toLowerCase().endsWith(parts[1].toLowerCase())
    )
      return name.slice(parts[0].length, name.length - parts[1].length).trim();
    if (pattern === maskDefaults.series && /[ _-]+series$/i.test(name))
      return name.replace(/[ _-]+series$/i, '').trim();
  }
  return '';
};
const cleanMsg = (e) => e.message.replace(/^.*?Error: /, '');
function actionDialog(title, html) {
  const d = document.createElement('dialog');
  d.className = 'orgDialog';
  d.innerHTML =
    '<header><h2>' +
    title +
    `</h2><button class="icon" aria-label="${uiText('Zamknij')}">` +
    icon('close') +
    '</button></header>' +
    html;
  document.body.append(d);
  d.showModal();
  d.onclose = () => d.remove();
  d.querySelector('header button').onclick = () => d.close();
  return d;
}
function adoptFile(m, info) {
  const file = diskFile(info);
  attach(m.file.Code, file);
  Object.assign(m.file, {
    Path: file.path,
    Relative: file.webkitRelativePath,
    Name: file.name,
    Size: file.size,
    Modified: file.lastModified,
  });
  m.folder = file.webkitRelativePath.split('/').slice(0, -1).join('/');
  subtitles.delete(m.file.Code);
  if ($('#editForm') && $('.location')) $('.location').outerHTML = editFile(m);
}
async function replaceVideo(m) {
  if (!m?.file || busy || processing || activeImport)
    return toast(uiText('Zaczekaj na zakończenie analizy.'));
  const [f] = await mediaSelection('single');
  if (!f) return;
  if (db.files.some((x) => x !== m && x.file.Path.toLowerCase() === f.path.toLowerCase()))
    return toast(uiText('Plik jest już przypisany do innej pozycji.'));
  const sample = { file: { Code: crypto.randomUUID() } };
  attach(sample.file.Code, f);
  await analyzeTracks(sample);
  attached.delete(sample.file.Code);
  const lines = [
    [uiText('Plik'), m.file.Path, f.path],
    [uiText('Rozmiar'), formatBytes(m.file.Size), formatBytes(f.size)],
    [uiText('Czas'), m.duration && time(m.duration), sample.duration && time(sample.duration)],
    [uiText('Rozdzielczość'), m.size, sample.size],
    [uiText('Dźwięk'), m.soundCodec, sample.soundCodec],
  ];
  const d = actionDialog(
    uiText('Zmień plik wideo'),
    `<section><div class="compare"><b></b><b>${uiText('Obecny')}</b><b>${uiText('Wybrany')}</b>` +
      lines.flatMap((row) => row.map((x) => '<span>' + esc(x || '—') + '</span>')).join('') +
      `</div><p>${uiText('Opis, grafiki, kolekcje i procent obejrzenia zostają w bibliotece. Oba pliki pozostaną na dysku.')}</p><p class="rangeError">` +
      (!sample.scanned
        ? uiText('Nie udało się potwierdzić parametrów. Sprawdź plik.')
        : m.file.Size !== f.size
          ? uiText('Rozmiary są różne. Sprawdź, czy to właściwy film.')
          : '') +
      `</p></section><footer><button class="btn">${uiText('Anuluj')}</button><button class="btn primary">${uiText('Potwierdź podpięcie')}</button></footer>`,
  );
  d.querySelector('footer button').onclick = () => d.close();
  d.querySelector('.primary').onclick = async (e) => {
    if (!db.files.includes(m)) return d.close();
    e.target.disabled = true;
    for (const k of [
      'duration',
      'codec',
      'soundCodec',
      'bitrate',
      'channels',
      'streams',
      'trackIndex',
      'size',
      'fps',
      'aspect',
      'scanned',
      'quality',
    ])
      delete m[k];
    delete sample.file;
    Object.assign(m, sample, { g1: extOf(f.name).slice(1).toUpperCase() });
    adoptFile(m, f);
    await save();
    d.close();
    if ($('#linkNow')) box.close();
    update(true);
    toast(uiText('Podpięto plik • zachowano kartę filmu'));
  };
}
function markedPath(value, other) {
  const parts = value.split(/([\\/])/),
    before = other.split(/([\\/])/);
  let suffix = 0;
  while (suffix < Math.min(parts.length, before.length) && parts.at(-1 - suffix) === before.at(-1 - suffix))
    suffix++;
  return parts
    .map((p, i) =>
      i % 2 || before[i] === p || i >= parts.length - suffix ? esc(p) : '<mark>' + esc(p) + '</mark>',
    )
    .join('');
}
function treeView(dir, list, highlight, newName, summary) {
  const line = (f) =>
    '<li class="' +
    (f.state || '') +
    '">' +
    lc(
      f.dir
        ? 'folder-open'
        : f.video
          ? 'file-video'
          : /\.(srt|vtt|ass|sub|txt)$/i.test(f.name)
            ? 'file-text'
            : 'file-image',
    ) +
    '<span title="' +
    esc(f.path) +
    '">' +
    esc(f.name) +
    '</span><small>' +
    esc(f.size == null ? '' : formatBytes(f.size)) +
    '</small></li>';
  return (
    '<details open><summary>' +
    icon('folder') +
    esc(dir) +
    '</summary><ul>' +
    (newName ? line(newName) : '') +
    list
      .slice()
      .sort((a, b) => Number(b.path === highlight) - Number(a.path === highlight))
      .map((f) => line({ ...f, state: f.path === highlight ? 'origin' : '' }))
      .join('') +
    '</ul></details>' +
    (summary || '')
  );
}
async function organizeFile(m, mode = 'rename', sidePath = '') {
  if (!m?.file || !attached.has(m.file.Code)) return replaceVideo(m);
  if (processing || activeImport || busy) return toast(uiText('Zaczekaj na zakończenie analizy.'));
  const p = realPath(m),
    contents = await org(p, { mode: 'list' }),
    related = contents.rows.filter((x) => x.related),
    list = groupsOf(rootOf(m)),
    presets = fileOptions();
  let roots = contents.roots,
    rev = 0,
    plan,
    locked = false;
  const modes = {
    rename: uiText('Nazwa pliku'),
    folder: uiText('Nazwa folderu'),
    move: uiText('Przenieś film'),
    ...(related.length ? { side: uiText('Okładki i napisy') } : {}),
  };
  const d = actionDialog(
    uiText('Organizacja plików'),
    `<section class="orgBody"><div class="orgTab">${tabs(modes, mode, 'data-mode')}</div><p class="hint">${uiText('Nazwy wynikają z zapisanych danych. Przed każdą zmianą na dysku poprosimy o potwierdzenie.')}</p><div class="orgForm"></div><div class="orgPaths"></div><div class="treeBoth"></div><div class="orgNotice" role="status"></div></section><footer><button class="btn" id="orgCancel">${uiText('Zamknij')}</button><button class="btn primary" disabled></button></footer>`,
  );
  const $d = (s) => d.querySelector(s),
    btn = $d('.primary'),
    form = $d('.orgForm'),
    msg = $d('.orgNotice');
  const tabIcons = { rename: 'file-pen-line', folder: 'folder-open', move: 'folder-input', side: 'files' };
  for (const t of d.querySelectorAll('[data-mode]'))
    t.insertAdjacentHTML('afterbegin', lc(tabIcons[t.dataset.mode]));
  const close = () => {
    if (!locked) d.close();
  };
  d.oncancel = (e) => {
    if (locked) e.preventDefault();
  };
  $d('header button').onclick = close;
  $d('#orgCancel').onclick = close;
  const c = () => list.find((x) => x.id === $d('#mainSeries')?.value) || fileGroup(m);
  const label = (k) => fileLabel(presets[k], m, c());
  const input = (key, title, v) =>
    `<div class="nameEntry"><label for="${key}">${title}</label>
    <div><input id="${key}" spellcheck="false" autocomplete="off" value="${esc(v)}" maxlength="250">
    <span class="suffix"></span>
    <button type="button" class="resetName" title="${uiText('Przywróć propozycję nazwy')}" aria-label="${uiText('Przywróć propozycję nazwy dla pola')} ${title}">${icon('rew')}<span>${uiText('Przywróć')}</span></button></div></div>`;
  function rememberSuggestion(field) {
    const row = field.closest('.nameEntry'),
      button = row.querySelector('button');
    field.defaultValue = field.value;
    row.querySelector('.suffix').textContent =
      field.id !== 'outName'
        ? ''
        : mode === 'rename'
          ? extOf(m.file.Name)
          : mode === 'side'
            ? extOf(sidePath)
            : '';
    const updateReset = () => (button.disabled = field.value === field.defaultValue);
    button.onclick = () => {
      field.value = field.defaultValue;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    field.oninput = updateReset;
    updateReset();
  }
  const tabs63 = () => {
    for (const t of d.querySelectorAll('[data-mode]')) {
      t.setAttribute('aria-pressed', mode === t.dataset.mode);
      t.onclick = () => {
        if (!locked) {
          mode = t.dataset.mode;
          render();
        }
      };
    }
  };
  let primary = m.mainCollection || list[0]?.id;
  function render() {
    d.dataset.operation = mode;
    tabs63();
    form.innerHTML = '';
    const group = list.find((x) => x.id === primary) || fileGroup(m);
    if (mode === 'move') {
      const key = isShow(m) ? 'shows' : 'movies';
      form.innerHTML =
        '<div class="rootLine"><button class="btn" id="chooseRoot">' +
        icon('folder') +
        `${uiText('Wybierz katalog')}</button><select id="targetRoot">` +
        [key, 'manual']
          .map(
            (k) =>
              '<option value="' +
              k +
              '" ' +
              (k === 'manual' && !roots[key] ? 'selected' : '') +
              '>' +
              esc(
                roots[k] ||
                  (k === 'manual' ? uiText('Własny katalog') : uiText('Brak domyślnej lokalizacji')),
              ) +
              '</option>',
          )
          .join('') +
        '</select></div><div class="fields63">' +
        (list.length
          ? `<label>${uiText('Kolekcja główna')}<select id="mainSeries">` +
            list
              .map(
                (x) =>
                  '<option value="' +
                  esc(x.id) +
                  '" ' +
                  (x === group ? 'selected' : '') +
                  '>' +
                  esc(x.name) +
                  '</option>',
              )
              .join('') +
            '</select></label>' +
            input('subSeries', uiText('Folder serii (opcjonalny)'), fileLabel(presets.series, m, group))
          : '') +
        input('subDir', uiText('Folder filmu (opcjonalny)'), label('folder')) +
        '</div>';
      $d('#chooseRoot').onclick = async () => {
        roots = await org('', { mode: 'pickRoot', key: 'manual' });
        if (roots.manual) {
          $d('#targetRoot').options[1].textContent = roots.manual;
          $d('#targetRoot').value = 'manual';
          refresh();
        }
      };
      if (list.length)
        $d('#mainSeries').onchange = () => {
          primary = c().id;
          $d('#subSeries').value = label('series');
          $d('#subDir').value = label('folder');
          form.querySelectorAll('.nameEntry input').forEach(rememberSuggestion);
          refresh();
        };
    } else if (mode === 'side') {
      form.innerHTML =
        `<div class="fields63"><label>${uiText('Wybierz jeden plik')}<select id="pickSide">` +
        related
          .map(
            (f) =>
              '<option ' +
              (f.path === sidePath ? 'selected' : '') +
              ' value="' +
              esc(f.path) +
              '">' +
              esc(f.previous ? f.path : f.name) +
              '</option>',
          )
          .join('') +
        '</select></label>' +
        input('outName', uiText('Nazwa bez rozszerzenia'), '') +
        '</div>';
      const suggest = () => {
        sidePath = $d('#pickSide').value;
        const old = stem(related.find((x) => x.path === sidePath).name);
        $d('#outName').value =
          stem(m.file.Name) + (old.match(/\.(?:pl|en|pol|eng|de|forced|sdh)(?:\.forced)?$/i)?.[0] || '');
      };
      $d('#pickSide').onchange = () => {
        suggest();
        rememberSuggestion($d('#outName'));
        refresh();
      };
      suggest();
    } else
      form.innerHTML = input(
        'outName',
        mode === 'folder' ? uiText('Nowa nazwa katalogu') : uiText('Nowa nazwa pliku'),
        label(mode === 'folder' ? 'folder' : 'file'),
      );
    form.querySelectorAll('.nameEntry input').forEach(rememberSuggestion);
    btn.textContent = {
      rename: uiText('Zmień nazwę pliku'),
      move: uiText('Przenieś ten film'),
      folder: uiText('Zmień nazwę folderu'),
      side: uiText('Zastosuj do jednego pliku'),
    }[mode];
    form.oninput = refresh;
    form.querySelector('#outName')?.focus({ preventScroll: true });
    refresh();
  }
  async function refresh() {
    if (locked) return;
    const id = ++rev;
    msg.style.background = '';
    btn.disabled = true;
    plan = null;
    const req = {
      mode,
      name: $d('#outName')?.value.trim(),
      src: $d('#pickSide')?.value,
      root: $d('#targetRoot')?.value,
      parts: [$d('#subSeries')?.value.trim(), $d('#subDir')?.value.trim()].filter(Boolean),
    };
    const clearPreview = () => {
      $d('.orgPaths').replaceChildren();
      $d('.treeBoth').replaceChildren();
    };
    msg.classList.remove('clash');
    msg.textContent = uiText('Sprawdzam lokalizację…');
    try {
      if (mode === 'move' && !roots[req.root]) {
        clearPreview();
        msg.textContent = uiText('Wybierz katalog docelowy, aby zobaczyć podgląd.');
        return;
      }
      const r = await org(p, req);
      if (id !== rev) return;
      plan = r;
      const folder = mode === 'folder';
      const entry = folder
        ? null
        : {
            name: r.dst.split(/[\\/]/).pop(),
            size: r.size,
            video: mode !== 'side',
            path: r.dst,
            state: r.conflict ? 'clash' : mode === 'move' ? 'moved' : 'renamed',
          };
      const extra = r.rows
        .filter((x) => x.previous)
        .map((x) => '<small class="oldSide">' + esc(x.path) + '</small>')
        .join('');
      $d('.orgPaths').innerHTML =
        `<div><strong>${uiText('Obecnie')}</strong>` +
        markedPath(r.src, r.dst) +
        `</div><div><strong>${uiText('Po zmianie')}</strong>` +
        markedPath(r.dst, r.src) +
        '</div>';
      const leaving =
        mode === 'move'
          ? `<p class="hint">${uiText('Wszystkie pozostałe pliki zostaną w dotychczasowym folderze.')}</p>`
          : '';
      $d('.treeBoth').innerHTML =
        '<div>' +
        treeView(
          contents.folder,
          r.rows.filter((x) => !x.previous),
          r.src,
          null,
          leaving,
        ) +
        extra +
        '</div><div>' +
        (r.base !== r.destDir && mode === 'move'
          ? `<div class="folderRoute"><small>${uiText('Nowe foldery')}</small>` +
            r.destDir
              .slice(r.base.length)
              .split(/[\\/]/)
              .filter(Boolean)
              .map(
                (part, i) =>
                  '<div style="padding-left:' + i * 18 + 'px">' + icon('folder') + esc(part) + '</div>',
              )
              .join('') +
            '</div>'
          : '') +
        treeView(
          mode === 'move' && r.base !== r.destDir ? uiText('Zawartość po przeniesieniu') : r.destDir,
          r.others,
          null,
          entry,
        ) +
        '</div>';
      msg.classList.toggle('clash', !!r.conflict);
      msg.textContent =
        r.conflict ||
        `${uiText('Wolne miejsce ·')} ` +
          formatBytes(r.free) +
          '   —   ' +
          (folder
            ? uiText('Nazwa zmieni się dla całego katalogu z zawartością.')
            : r.cross
              ? uiText('Kopia na innym dysku zostanie zweryfikowana przed usunięciem źródła.')
              : uiText('Zmieni się tylko wskazany plik.'));
      btn.disabled = !!r.conflict;
    } catch (e) {
      if (id === rev) {
        clearPreview();
        msg.classList.add('clash');
        msg.textContent = cleanMsg(e);
      }
    }
  }
  btn.onclick = async () => {
    if (!plan || locked || processing || activeImport) return;
    locked = true;
    btn.disabled = true;
    form.inert = true;
    busy = true;
    moveNote = msg;
    msg.textContent = uiText('Oczekiwanie na potwierdzenie…');
    try {
      await writes;
      const info = await org(p, { mode: 'commit', id: plan.id });
      if (info) {
        adoptFile(m, info);
        if (mode === 'move' && primary) m.mainCollection = primary;
        busy = false;
        await save();
        d.close();
        update(true);
        toast(uiText('Zaktualizowano lokalizację w bibliotece.'));
        return;
      }
      msg.textContent = uiText('Anulowano. Pliki pozostały na miejscu.');
    } catch (e) {
      msg.textContent = cleanMsg(e);
    } finally {
      busy = false;
      moveNote = null;
      locked = false;
      form.inert = false;
      if (d.open) {
        const old = msg.textContent;
        const before = rev;
        await refresh();
        if (rev === before + 1) msg.textContent = old;
      }
    }
  };
  render();
}
let moveNote;
desktop?.onMove((pct) => {
  if (moveNote)
    ((moveNote.textContent = (pct < 50 ? uiText('Kopiowanie') : uiText('Weryfikacja')) + ' · ' + pct + '%'),
      (moveNote.style.background = 'linear-gradient(to right, #67caa43d ' + pct + '%,transparent 0)'));
});
extraActions.organize = () => organizeFile(target(detail));
extraActions.replaceVideo = () => replaceVideo(target(detail));
