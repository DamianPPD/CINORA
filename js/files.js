const allowedVideo = /\.(mp4|mov|avi|mkv|m4v|webm|ts|ogv|wmv|mpg|mpeg|m2ts|flv)$/i;
function appendFilm(f, job) {
  const series = new Map(),
    episodes = new Set();
  for (const x of db.files)
    if (x.ep) {
      series.set(seriesKey(x), x);
      episodes.add(x.uid + x.ep);
    }
  let m = identify(f),
    k = seriesKey(m),
    p = m.ep && series.get(k);
  if (m.ep) {
    m.original = k;
    if (!p) {
      let candidates = db.files.filter(
        (x) => x.ep && (x.original === k || (slug(x.title) === slug(m.title) && (!m.year || !x.year))),
      );
      if (new Set(candidates.map((x) => x.uid)).size === 1) p = candidates[0];
    }
  }
  inherit(m, p);
  if (m.ep) {
    if (p) {
      let sibling = db.files.find(
        (x) => x.uid === m.uid && x.ep.slice(0, 3) === m.ep.slice(0, 3) && x.seasonDesc,
      );
      if (sibling) m.seasonDesc = sibling.seasonDesc;
    }
    series.set(k, m);
    if (episodes.has(m.uid + m.ep)) job.warn(uiText('Powtórzony numer odcinka'));
    episodes.add(m.uid + m.ep);
  }
  db.files.push(m);

  return m;
}
async function linkOne(m, play = false, begin = false, seek = null, refresh = false) {
  let [f] = await mediaSelection('single');
  if (!f) return;
  if (f.size !== m.file.Size || f.name.toLowerCase() !== m.file.Name.toLowerCase())
    throw Error(uiText('Wybierz ten sam plik co wcześniej. Oczekiwano „') + m.file.Name + '”.');
  attach(m.file.Code, f);
  if (f.path) {
    m.file.Path = f.path;
    m.file.Relative = f.webkitRelativePath;
    m.folder = f.webkitRelativePath.split('/').slice(0, -1).join('/');
    await sidecars(m, true).catch(() => {});
    save();
  }
  box.close();
  update(true);
  if (play) {
    playMovie(m, begin, seek);
    if (!m.scanned || m.bitrate == null) queueFrames([m]);
  } else if (refresh || !m.frames?.length || !m.scanned || m.bitrate == null) queueFrames([m], refresh);
}
function missing(m, begin, seek) {
  panel(
    uiText('Nie udało się otworzyć pliku'),
    `<p class="sample">${esc(realPath(m) || m.file.Name)}</p><p class="hint">${uiText('Sprawdź, czy dysk jest podłączony. Jeśli film jest teraz w innym miejscu, wybierz plik lub przeszukaj folder.')}</p><button id="linkNow" class="btn primary">${icon('play')}${uiText('Wybierz ten sam plik')}</button><button class="btn" data-act="replaceVideo">${uiText('Podłącz pod nową nazwą')}</button> ${button('relink', 'folder', uiText('Przeszukaj folder'), 'btn', true)}`,
  );
  $('#linkNow').onclick = () => run(() => linkOne(m, true, begin, seek));
}
function newSession() {
  panel(
    uiText('Nowa biblioteka'),
    `<p>${storage ? uiText('Bieżąca biblioteka trafi do kopii w tym profilu.') : uiText('Zapisz bibliotekę na dysku, zanim rozpoczniesz nową.')}</p>${button('new', 'plus', uiText('Utwórz pustą bibliotekę'), 'btn primary', true)}`,
  );
}
Object.assign(extraActions, {
  save: () => exportFile('save'),
  saveas: () => exportFile('saveas'),
  backup: () => exportFile('backup'),
  light: () => exportFile('light'),
  open: openFile,
  fresh: newSession,
  new: () => replaceLibrary({ version: 1, demo: false, marks: {}, files: [] }),
  snapshot: (i) => {
    if (
      confirm(`${uiText('Przywrócić kopię z')} ` + new Date(archive[i].at).toLocaleString(uiLocale()) + '?')
    )
      return replaceLibrary(archive[i].state);
  },
  link: () => linkOne(target(detail)),
  refresh: () => {
    let m = target(detail);
    if (m.frames?.length >= 4 && m.frames.slice(0, 4).every((f) => f.locked))
      return toast(uiText('Odblokuj przynajmniej jeden kadr.'));
    if (scanning === m || waiting.some((x) => x.m === m)) return toast(uiText('Kadry czekają w kolejce.'));
    return attached.has(m.file.Code) ? queueFrames([m], true) : linkOne(m, false, false, null, true);
  },
});
// Text and table header drags never enter the file importer.
for (const event of ['dragover', 'drop'])
  addEventListener(event, (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    const zone = box.open && !playing && e.target.closest?.('#fileZone');
    e.dataTransfer.dropEffect = zone ? 'copy' : 'none';
    const dropZone = $('#fileZone');
    dropZone?.classList.toggle('hot', !!zone && event === 'dragover');
    if (zone) {
      clearTimeout(zone.cooldown);
      zone.cooldown = setTimeout(() => zone.classList.remove('hot'), 500);
    }
  });
