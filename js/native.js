'use strict';
const desktop = window.cinora;
desktop?.onFiles((files) => {
  run(() => addFiles('files', files));
});
const subtitles = new Map();
function diskFile(info) {
  return { ...info, webkitRelativePath: info.path.replaceAll('\\', '/') };
}
async function mediaSelection(op, files) {
  if (desktop)
    return (await (typeof files === 'function' ? files() : files || desktop.pick(op))).map(diskFile);
  return files || choose(op === 'single' ? '#oneFilm' : op === 'files' ? '#files' : '#folder');
}
function realPath(t) {
  return attached.get(t.file?.Code)?.path || t.file?.Path || '';
}
async function reconnect(state) {
  if (!desktop) return;
  const infos = await desktop.restore(state.files.map((m) => m.file.Path));
  const map = new Map(infos.map((info) => [info.path, info]));
  for (const [code, url] of videoLinks) URL.revokeObjectURL(url);
  videoLinks.clear();
  attached.clear();
  subtitles.clear();
  for (const m of state.files) {
    const info = map.get(m.file.Path);
    if (info && info.size === m.file.Size) attach(m.file.Code, diskFile(info));
  }
}
async function sidecars(m, refresh = false) {
  if (!desktop || !m?.file || !attached.has(m.file.Code)) return;
  const data = await desktop.sides(realPath(m));
  const cache = (pic) => putPicture(new Blob([pic.bytes], { type: pic.type }));
  if (data.sub) {
    subtitles.set(m.file.Code, data.sub.name);
    if (refresh) m.subs = true;
  }
  if (!refresh) return data.sub;
  for (const k of ['poster', 'art']) if (data[k] && !m[k]) m[k] = await cache(data[k]);
  if (!m.frames?.length && data.frames.length) {
    m.frames = [];
    for (const pic of data.frames) m.frames.push({ At: 0, Src: await cache(pic) });
  }
}
async function autoSubs(m) {
  if (!m?.file || !desktop || !m.subs) return;
  const sub = await sidecars(m);
  if (!sub || playing !== m || subURL) return;
  let str;
  try {
    str = new TextDecoder('utf-8', { fatal: true }).decode(sub.bytes);
  } catch {
    str = new TextDecoder('windows-1250').decode(sub.bytes);
  }
  if (playing === m && !subURL) await loadSub(new Blob([str]), m);
}
async function coverJpeg(blob) {
  if (blob.type === 'image/jpeg') return blob;
  const image = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    return await new Promise((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(Error('JPEG'))), 'image/jpeg', 0.95),
    );
  } finally {
    image.close();
  }
}
async function exportCover(t, automatic = false) {
  if (!desktop || !t?.file || !attached.has(t.file.Code) || (automatic && !db.exportPictures)) return;
  const blob = pictures.get(t.poster)?.blob;
  if (!blob) {
    if (!automatic) toast(uiText('Najpierw wybierz okładkę.'));
    return;
  }
  try {
    const path = realPath(t);
    const jpeg = await coverJpeg(blob);
    const written = await desktop.export(path, 'poster', new Uint8Array(await jpeg.arrayBuffer()));
    if (!written) toast(uiText('Zachowano istniejącą okładkę na dysku.'));
    else if (!automatic) toast(uiText('Zapisano okładkę obok filmu.'));
  } catch {
    toast(uiText('Nie udało się zapisać okładki na dysku. Pozostaje w bazie CINORY.'));
  }
}
function desktopActions(t) {
  if (!desktop || !t.file || !attached.has(t.file.Code)) return '';
  return (
    opt('externalPlayer', 'play', uiText('Odtwórz w domyślnym odtwarzaczu')) +
    opt('explore', 'folder', uiText('Pokaż plik w Eksploratorze')) +
    (t.poster ? opt('exportCover', 'pic', uiText('Zapisz okładkę obok filmu')) : '')
  );
}
Object.assign(extraActions, {
  explore: () => desktop.show(realPath(target(detail))),
  externalPlayer: () => desktop.play(realPath(target(detail))),
  exportCover: () => exportCover(target(detail)),
  copyPath: async () => {
    await navigator.clipboard.writeText(realPath(target(detail)));
    toast(uiText('Skopiowano ścieżkę'));
  },
});

async function refreshFile(m) {
  if (!desktop || !m?.file) return;
  const [info] = await desktop.restore([m.file.Path]);
  if (info && info.size === m.file.Size) attach(m.file.Code, diskFile(info));
  else attached.delete(m.file.Code);
}
window.addEventListener('focus', () => {
  if (typeof db !== 'undefined' && db && !playing && !box.open && detail)
    refreshFile(target(detail)).catch(error);
});
