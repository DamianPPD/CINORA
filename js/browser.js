'use strict';
let storage = null,
  archive = [],
  pref = { days: 1, keep: 5 },
  attached = new Map(),
  pictures = new Map(),
  videoLinks = new Map(),
  writeTo = null;
const img = (s) =>
  /^(?:intro-(?:3|9|14|19))\.webp$/.test(s)
    ? 'assets/images/' + s
    : pictures.get(s)?.url || (/^(?:p\d+|hero|still\d)\.webp$/.test(s) ? asset(s) : '');
const videoURL = (m) => {
  let id = m.file.Code;
  if (!attached.has(id)) throw Error(uiText('Wskaż ponownie plik wideo.'));
  if (attached.get(id).url) return attached.get(id).url;
  if (!videoLinks.has(id)) videoLinks.set(id, URL.createObjectURL(attached.get(id)));
  return videoLinks.get(id);
};
function attach(id, file) {
  if (videoLinks.has(id)) {
    URL.revokeObjectURL(videoLinks.get(id));
    videoLinks.delete(id);
  }
  attached.set(id, file);
}
const choose = (sel) =>
  new Promise((resolve) => {
    let el = $(sel);
    el.value = '';
    el.onchange = () => resolve([...el.files]);
    el.oncancel = () => resolve([]);
    el.click();
  });
function openDB() {
  return new Promise((ok, fail) => {
    let request = indexedDB.open('Cinora-Lokalna-v04', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('filmy');
    request.onsuccess = () => ok(request.result);
    request.onerror = () => fail(request.error);
  });
}
async function local(key, value) {
  if (storage !== 'sqlite') return oldLocal(key, value);
  if (value === undefined) {
    const row = await desktop.read(key);
    return key.startsWith('@') && row ? new Blob([row.bytes], { type: row.mime }) : row;
  }
  if (value instanceof Blob) value = { mime: value.type, bytes: new Uint8Array(await value.arrayBuffer()) };
  await desktop.write(key, value);
}
function oldLocal(key, value) {
  if (!storage) return Promise.resolve();
  return new Promise((ok, fail) => {
    let tx = storage.transaction('filmy', value === undefined ? 'readonly' : 'readwrite'),
      os = tx.objectStore('filmy');
    let request = value === undefined ? os.get(key) : os.put(value, key);
    tx.oncomplete = () => ok(request.result);
    tx.onabort = () => fail(tx.error || Error(uiText('Brak miejsca w profilu CINORY.')));
  });
}
async function digest(blob) {
  let bytes = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}
function fileBlob(b64) {
  let s = atob(b64),
    type = s.startsWith('\xff\xd8')
      ? 'image/jpeg'
      : s.startsWith('\x89PNG')
        ? 'image/png'
        : s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP'
          ? 'image/webp'
          : '';
  if (!type) throw Error(uiText('Nieobsługiwany format grafiki.'));
  let bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return new Blob([bytes], { type });
}
function base64Image(blob) {
  return new Promise((ok, fail) => {
    let r = new FileReader();
    r.onload = () => ok(r.result.split(',')[1]);
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
}
async function putPicture(blob, expected) {
  if (!blob || blob.size > 10 * 1024 * 1024 || !/^image\/(?:jpeg|png|webp)$/.test(blob.type))
    throw Error(uiText('Wybierz JPG, PNG lub WebP do 10 MB.'));
  let id = '@' + (await digest(blob));
  if (expected && expected !== id) throw Error(uiText('Uszkodzona grafika w kopii.'));
  if (!pictures.has(id)) {
    await local(id, blob);
    pictures.set(id, { blob, url: URL.createObjectURL(blob) });
  }
  return id;
}
function refs(state) {
  return new Set(
    [...state.files, ...Object.values(state.notes || {})]
      .flatMap((m) => [m.poster, m.art, ...(m.frames || []).map((f) => f.Src)])
      .filter((x) => /^@[a-f0-9]{64}$/.test(x)),
  );
}
async function preload(state) {
  if (!state) return;
  await reconnect(state);
  let wait = [];
  for (let id of refs(state))
    if (!pictures.has(id))
      wait.push(
        local(id).then((blob) => {
          if (blob) pictures.set(id, { blob, url: URL.createObjectURL(blob) });
        }),
      );
  await Promise.all(wait);
}
const demoFields = [
  'mediaType',
  'uid',
  'name',
  'title',
  'ep',
  'episodeDesc',
  'seasonDesc',
  'genre',
  'desc',
  'country',
  'year',
  'score',
  'audio',
  'subs',
  'director',
  'cast',
  'g2',
  'poster',
  'art',
  'tmdb',
  'people',
  'otherGenres',
  'originalTitle',
  'studio',
  'language',
  'writer',
  'votes',
  'scoreSource',
  'filmweb',
  'frames',
];
const originalDemos = structuredClone(demos);
// Only display localized copy for unedited sample fields. Editors and backups keep the raw values.
const sampleByKey = new Map(originalDemos.map((m) => [m.key, m]));
function shownField(m, field) {
  const raw = m[field],
    sample = sampleByKey.get((m.next || m).key);
  return !m.file && sample && raw === sample[field] ? demoText(raw) : raw;
}
function rememberDemos() {
  db.notes = Object.fromEntries(
    demos.map((m) => [
      m.key,
      Object.fromEntries(demoFields.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])),
    ]),
  );
}
function restoreDemos(state) {
  for (let [i, m] of demos.entries()) {
    let saved = state?.notes?.[m.key] || {};
    for (let k of demoFields) m[k] = Object.hasOwn(saved, k) ? saved[k] : originalDemos[i][k];
  }
}
function checked(state) {
  if (
    !state ||
    state.version !== 1 ||
    !Array.isArray(state.files) ||
    !state.marks ||
    typeof state.marks !== 'object' ||
    Array.isArray(state.marks)
  )
    throw Error(uiText('To nie jest biblioteka CINORY.'));
  for (let k of ['omit', 'list'])
    if (state[k] !== undefined && !Array.isArray(state[k])) throw Error(uiText('Uszkodzone ustawienia.'));
  if (
    !Array.isArray(state.files) ||
    (state.notes != null && (typeof state.notes !== 'object' || Array.isArray(state.notes)))
  )
    throw Error(uiText('Nieprawidłowa kolekcja.'));
  if (
    state.patterns &&
    ['file', 'folder', 'series'].some(
      (k) => typeof state.patterns[k] !== 'string' || state.patterns[k].length > 170,
    )
  )
    delete state.patterns;
  validateCollections(state);
  validate43(state);
  if (state.folderBase != null && typeof state.folderBase !== 'string')
    throw Error(uiText('Nieprawidłowa ścieżka.'));
  let ids = new Set();
  for (let m of [...state.files, ...Object.values(state.notes || {})]) {
    if (
      !m ||
      typeof m.title !== 'string' ||
      !m.title.trim() ||
      !/^(D)?\d{3,12}$/.test(m.uid) ||
      (m.ep && !/^S\d{2}E\d{2,3}$/.test(m.ep)) ||
      (m.frames &&
        (!Array.isArray(m.frames) ||
          m.frames.some((f) => !f || typeof f.Src !== 'string' || !Number.isFinite(f.At))))
    )
      throw Error(uiText('Nieprawidłowy wpis w bibliotece.'));
    for (let k of [
      'name',
      'originalTitle',
      'studio',
      'director',
      'cast',
      'writer',
      'language',
      'filmweb',
      'mediaType',
      'scoreSource',
      'tmdb',
      'g2',
      'genre',
      'audio',
      'country',
      'folder',
      'desc',
      'episodeDesc',
      'seasonDesc',
      'poster',
      'art',
    ])
      if (m[k] != null && typeof m[k] !== 'string') throw Error(uiText('Uszkodzony opis w pliku.'));
  }
  for (let m of state.files) {
    for (let k of ['season', 'branches', 'children', 'next', 'aggregate', 'seasons', 'progress']) delete m[k];
    let f = m.file;
    if (
      !f ||
      !/^[a-f0-9]{64}$/.test(f.Code) ||
      !Number.isFinite(f.Size) ||
      typeof f.Path !== 'string' ||
      typeof f.Name !== 'string' ||
      ids.has(f.Code)
    )
      throw Error(uiText('Nieprawidłowe dane nagrania.'));
    ids.add(f.Code);
  }
  state.vol = Number.isFinite(state.vol) ? Math.max(0, Math.min(1, state.vol)) : 0.65;
  state.fit = [0, 1, 2, 3].includes(state.fit) ? state.fit : 0;
  if (!Number.isSafeInteger(state.nextID) || state.nextID < 1) state.nextID = 1;
  return state;
}
function stamp() {
  return new Date().toISOString().slice(0, 19).replaceAll(':', '-').replace('T', '_');
}
async function snapshot(state, reason) {
  let snap = { at: Date.now(), state: structuredClone(state), reason };
  let next = [snap, ...archive].slice(0, pref.keep);
  await local('archive', next);
  archive = next;
}
async function api(op, v) {
  if (op === 'image') return putPicture(v);
  if (op === 'store') {
    await local('session', v);
    if (
      storage &&
      pref.days &&
      v.files.length &&
      (!archive.length || Date.now() - archive[0].at >= pref.days * 86400000)
    )
      await snapshot(v, uiText('Automatyczna'));
    return true;
  }
  throw Error(uiText('Nieobsługiwane działanie.'));
}
async function migrateProfile() {
  // Write graphics and snapshots before committing the session and migration flag.
  if (await desktop.read('migrated')) return;
  if (!(await desktop.read('session'))) {
    storage = await openDB();
    const old = await oldLocal('session'),
      prior = (await oldLocal('archive')) || [],
      opts = await oldLocal('pref');
    if (old) checked(old);
    const ids = new Set([old, ...prior.map((s) => s.state)].filter(Boolean).flatMap((s) => [...refs(s)]));
    for (const id of ids) {
      const blob = await oldLocal(id);
      if (blob) await desktop.write(id, { mime: blob.type, bytes: new Uint8Array(await blob.arrayBuffer()) });
    }
    if (opts) await desktop.write('pref', opts);
    if (prior.length) await desktop.write('archive', prior);
    if (old) await desktop.write('session', old);
    storage.close();
  }
  await desktop.write('migrated', true);
}
async function init() {
  if (!desktop) {
    document.body.innerHTML = `<section style="margin:10vh auto;max-width:520px;padding:24px"><h1>CINORA</h1><p>${uiText('Otwórz plik')} <b>CINORA.cmd</b> ${uiText('z rozpakowanego folderu projektu, aby uruchomić aplikację Windows.')}</p></section>`;
    return;
  }
  desktop.onClose(async () => {
    if (playing) stop();
    if (activeImport) {
      activeImport.cancelled = true;
      await save().catch(() => {});
    }
    await writes;
  });
  try {
    await migrateProfile();
    storage = 'sqlite';
    const mode = await desktop.read('appearance');
    if (mode) setTheme(mode);
    const width = await desktop.read('panelWidth');
    if (width >= 0.1 && width <= 0.72) proportion = width;
    archive = (await local('archive')) || [];
    pref = (await local('pref')) || pref;
    let state = await local('session');
    if (state) {
      checked(state);
      await preload(state);
    }
    applyState({ State: state });
    if (!storage) toast(uiText('Tryb tymczasowy. Zapisz bibliotekę do pliku przed zamknięciem.'));
  } catch (err) {
    storage = null;
    document.body.innerHTML =
      `<section style="margin:10vh auto;max-width:580px;padding:24px"><h1>CINORA</h1><p>${uiText('Nie udało się wczytać biblioteki. Zapis został wstrzymany, aby chronić dane.')}</p><p>` +
      esc(err.message) +
      `</p><button class="btn" id="retry">${uiText('Spróbuj ponownie')}</button></section>`;
    $('#retry').onclick = () => location.reload();
  }
}
function library() {
  settings('files');
}
function backups() {
  settings('backup');
}
function download(blob, name) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function packageBlob(state, full) {
  let chunks = ['{"Format":"CINORA-1","State":', JSON.stringify(state), ',"Images":{'],
    n = 0;
  if (full)
    for (let id of refs(state)) {
      let blob = pictures.get(id)?.blob;
      if (blob) chunks.push((n++ ? ',' : '') + '"' + id.slice(1) + '":"' + (await base64Image(blob)) + '"');
    }
  chunks.push('}}');
  return new Blob(chunks, { type: 'application/json' });
}
async function exportFile(op) {
  let name =
    (op === 'light' ? uiText('Cinora-dane-') : op === 'backup' ? uiText('Cinora-kopia-') : 'Cinora-') +
    stamp() +
    '.cinora';
  let handle = op === 'save' ? writeTo : null;
  if (!desktop && op === 'saveas' && window.showSaveFilePicker)
    try {
      handle = await showSaveFilePicker({
        suggestedName: name,
        types: [{ description: uiText('Biblioteka CINORA'), accept: { 'application/json': ['.cinora'] } }],
      });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  rememberDemos();
  let state = structuredClone(db);
  panel(uiText('Zapis biblioteki'), `<p>${uiText('Przygotowuję plik…')}</p>`);
  await writes.catch(() => {});
  let blob = await packageBlob(state, op !== 'light');
  if (desktop) {
    try {
      const ok = await desktop.save(
        name,
        await blob.arrayBuffer(),
        op === 'save' ? true : op === 'saveas' ? false : null,
      );
      if (ok) {
        if (op.startsWith('save')) writeTo = true;
        toast(uiText('Zapisano plik biblioteki'));
      }
    } finally {
      box.close();
    }
    return;
  }
  if (handle) {
    let w = await handle.createWritable();
    await w.write(blob);
    await w.close();
    writeTo = handle;
  } else download(blob, name);
  box.close();
  toast(handle ? uiText('Zapisano bibliotekę') : uiText('Przekazano plik do pobrania'));
}
async function replaceLibrary(state) {
  if (activeImport) return toast(uiText('Zakończ lub anuluj import przed zmianą biblioteki.'));
  $('#import63')?.remove();
  if (busy) return;
  state = checked(structuredClone(state));
  busy = true;
  try {
    await writes.catch(() => {});
    rememberDemos();
    if (storage) await snapshot(db, uiText('Przed zmianą'));
    await preload(state);
    await local('session', state);
    writeTo = null;
    if (desktop) await desktop.forgetSave();
    applyState({ State: state });
    toast(uiText('Biblioteka gotowa'));
  } finally {
    busy = false;
  }
}
async function openFile() {
  let [file] = await choose('#catalogFile');
  if (!file) return;
  let doc;
  try {
    doc = JSON.parse(await file.text());
  } catch {
    throw Error(uiText('Wybierz prawidłowy plik .cinora.'));
  }
  if (doc.Format !== 'CINORA-1') throw Error(uiText('Nieznany format biblioteki.'));
  checked(doc.State);
  if (
    !confirm(
      `${uiText('Otworzyć bibliotekę z pliku')} ` +
        file.name +
        '? ' +
        (storage
          ? uiText('Bieżąca sesja zostanie w kopiach lokalnych.')
          : uiText('Bieżąca sesja zostanie zastąpiona.')),
    )
  )
    return;
  for (let [id, data] of Object.entries(doc.Images || {})) await putPicture(fileBlob(data), '@' + id);
  await replaceLibrary(doc.State);
}
