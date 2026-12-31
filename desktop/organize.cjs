'use strict';
const { uiText } = require('../js/i18n.js');
const fs = require('node:fs/promises'),
  path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { describeFile } = require('./media.cjs');
const side = /\.(jpe?g|png|webp|srt|vtt|ass|ssa|sub|idx)$/i;
const video = /\.(mp4|mov|avi|mkv|m4v|webm|ts|ogv|wmv|mpg|mpeg|m2ts|flv)$/i;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
function segment(name) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 255 ||
    /[<>:"/\\|?*\x00-\x1f]|[ .]$/.test(name) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)
  )
    throw Error(uiText('Podaj poprawną nazwę dla Windows. Bez ścieżki i znaków specjalnych.'));
  return name;
}
async function stat(f) {
  try {
    return await fs.lstat(f);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
const stamp = (s) => [s.dev, s.ino, s.size, s.mtimeMs].join('/');
async function listing(dir) {
  const rows = [];
  for (const item of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, item.name),
      isFile = item.isFile();
    const s = isFile ? await fs.lstat(p).catch(() => null) : null;
    rows.push({
      name: item.name,
      path: p,
      dir: item.isDirectory(),
      size: s?.size,
      related: !!s && side.test(item.name),
      video: !!s && video.test(item.name),
    });
  }
  return rows.sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name, 'pl'));
}
async function ensureBase(root, parts) {
  let base = root;
  for (const part of ['', ...parts]) {
    if (part) base = path.join(base, segment(part));
    const s = await stat(base);
    if (!s)
      return base === root
        ? Promise.reject(Error(uiText('Folder docelowy jest niedostępny.')))
        : path.dirname(base);
    if (!s.isDirectory() || s.isSymbolicLink())
      throw Error(uiText('Wybrana lokalizacja nie jest zwykłym katalogiem.'));
  }
  return base;
}
async function digestFile(p, onBytes = () => {}) {
  const hash = createHash('sha256');
  for await (const buf of require('node:fs').createReadStream(p, { highWaterMark: 1024 * 1024 })) {
    hash.update(buf);
    onBytes(buf.length);
  }
  return hash.digest('hex');
}
async function transfer(src, dst, original, progress, copy = false) {
  let created;
  if (!copy) {
    try {
      await fs.link(src, dst);
      created = stamp(original);
    } catch (e) {
      if (!['EXDEV', 'EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EINVAL', 'ENOSYS'].includes(e.code)) throw e;
      copy = true;
    }
  }
  if (copy) {
    const input = await fs.open(src, 'r');
    let output,
      bytes = 0,
      hash = createHash('sha256');
    try {
      output = await fs.open(dst, 'wx');
      const buf = Buffer.alloc(1024 * 1024);
      for (;;) {
        const { bytesRead } = await input.read(buf, 0, buf.length, null);
        if (!bytesRead) break;
        hash.update(buf.subarray(0, bytesRead));
        let off = 0;
        while (off < bytesRead) {
          const n = (await output.write(buf, off, bytesRead - off)).bytesWritten;
          if (!n) throw Error(uiText('Przerwano zapis.'));
          off += n;
        }
        bytes += bytesRead;
        progress(bytes, 2 * original.size);
      }
      await output.sync();
      await output.close();
      output = null;
      created = stamp(await fs.lstat(dst));
      if (
        bytes !== original.size ||
        hash.digest('hex') !== (await digestFile(dst, (n) => progress((bytes += n), 2 * original.size)))
      )
        throw Error(uiText('Kopia nie przeszła weryfikacji. Oryginał pozostaje na miejscu.'));
    } catch (e) {
      if (output) {
        const id = stamp(await output.stat());
        await output.close();
        output = null;
        if (stamp(await fs.lstat(dst)) === id) await fs.unlink(dst).catch(() => {});
      } else if (created && stamp(await fs.lstat(dst)) === created) await fs.unlink(dst).catch(() => {});
      throw e;
    } finally {
      await input.close();
      await output?.close();
    }
  }
  if (stamp(await fs.lstat(dst)) !== created)
    throw Error(uiText('Plik docelowy zmienił się. Zachowano oryginał.'));
  if (stamp(await fs.lstat(src)) !== stamp(original))
    throw Error(uiText('Źródło zmieniło się w trakcie operacji. Zachowano obie ścieżki.'));
  try {
    await fs.unlink(src);
  } catch {
    throw Error(uiText('Zapisano kopię, ale źródło pozostało na dysku. Sprawdź obie lokalizacje.'));
  }
}
function organizer({ grants, store, dialog, win, owned, persist, shell }) {
  const config = store.read('locations63') || { roots: {}, companions: {} };
  const saveConfig = () => store.save('locations63', config);
  let plan,
    busy = false,
    sequence = 0;
  const listFor = async (videoPath) => {
    const here = path.dirname(videoPath),
      rows = await listing(here);
    for (const p of config.companions[videoPath] || []) {
      if (same(path.dirname(p), here) || !side.test(p)) continue;
      const s = await stat(p);
      if (s?.isFile())
        rows.push({ path: p, name: path.basename(p), related: true, size: s.size, previous: true });
    }
    return rows;
  };
  async function preview(p, a) {
    const folder = path.dirname(p),
      rows = await listFor(p);
    let src = p,
      dst,
      root = folder,
      parts = [],
      operation = a.mode;
    if (operation === 'folder') {
      if (
        !path.basename(folder) ||
        Object.values(config.roots).some((r) => same(folder, r)) ||
        rows.some((f) => !f.previous && (f.dir || (f.video && f.path !== p)))
      )
        throw Error(uiText('Zmiana nazwy wymaga osobnego folderu jednego filmu, bez podfolderów.'));
      root = path.dirname(folder);
      src = folder;
      dst = path.join(root, segment(a.name));
    } else if (operation === 'move') {
      root = config.roots[a.root];
      if (!root || !path.isAbsolute(root)) throw Error(uiText('Wybierz folder docelowy.'));
      parts = a.parts.map(segment);
      dst = path.join(root, ...parts, path.basename(p));
    } else {
      if (operation === 'side') {
        if (!rows.find((x) => x.related && x.path === a.src))
          throw Error(uiText('Nie znaleziono pliku dodatkowego.'));
        src = a.src;
      } else if (operation !== 'rename') throw Error(uiText('Nieznana operacja.'));
      dst = path.join(root, segment(a.name) + path.extname(src));
    }
    const base = await ensureBase(root, parts),
      s = await fs.lstat(src);
    if (s.isSymbolicLink() || !(operation === 'folder' ? s.isDirectory() : s.isFile()))
      throw Error(uiText('Nie można zmienić tego pliku.'));
    const disk = await fs.statfs(base);
    const free = disk.bsize * disk.bavail,
      cross = (await fs.stat(base)).dev !== s.dev;
    const destDir = operation === 'folder' ? dst : path.dirname(dst);
    const conflict = same(src, dst)
      ? uiText('Nazwa i lokalizacja są takie same.')
      : (await stat(dst))
        ? uiText('Nazwa jest już zajęta. Wybierz inną.')
        : cross && s.size > free
          ? uiText('Brak miejsca na dysku.')
          : '';
    const others =
      operation === 'folder'
        ? rows.filter((f) => !f.previous)
        : same(folder, destDir)
          ? rows.filter((f) => !f.previous && f.path !== src)
          : same(base, destDir)
            ? await listing(destDir)
            : [];
    return {
      id: randomUUID(),
      operation,
      src,
      dst,
      root,
      parts,
      base,
      free,
      cross,
      conflict,
      size: s.size,
      stamp: stamp(s),
      destDir,
      others,
      rows,
    };
  }
  async function handle(p, a) {
    if (busy) throw Error(uiText('Trwa operacja na dysku.'));
    if (a.mode === 'roots') return config.roots;
    if (a.mode === 'clearRoot' || a.mode === 'openRoot') {
      if (!['movies', 'shows'].includes(a.key)) throw Error(uiText('Nieprawidłowy folder.'));
      if (a.mode === 'clearRoot') {
        delete config.roots[a.key];
        saveConfig();
      } else {
        const dir = config.roots[a.key];
        if (!dir || !(await stat(dir))?.isDirectory() || (await shell.openPath(dir)))
          throw Error(uiText('Nie można otworzyć tego folderu.'));
      }
      return config.roots;
    }
    if (a.mode === 'pickRoot') {
      if (!['movies', 'shows', 'manual'].includes(a.key)) throw Error(uiText('Nieprawidłowy folder.'));
      const r = await dialog.showOpenDialog(win, {
        title: uiText('Wybierz lokalizację docelową'),
        properties: ['openDirectory', 'createDirectory'],
      });
      if (!r.canceled) {
        config.roots[a.key] = r.filePaths[0];
        saveConfig();
      }
      return config.roots;
    }
    if (!grants.get(p)) throw Error(uiText('Wskaż dostępny plik wideo.'));
    if (a.mode === 'list')
      return {
        rows: await listFor(p),
        roots: config.roots,
        folder: path.dirname(p),
        base: path.basename(path.dirname(p)),
      };
    if (a.mode !== 'commit') {
      const seq = ++sequence;
      plan = null;
      const fresh = await preview(p, a);
      if (seq === sequence) plan = { ...fresh, p, a };
      return fresh;
    }
    if (!plan || plan.id !== a.id || plan.p !== p || plan.conflict)
      throw Error(uiText('Odśwież podgląd przed potwierdzeniem.'));
    const saved = plan;
    plan = null;
    busy = true;
    try {
      const { src, dst, operation } = saved;
      const choice = await dialog.showMessageBox(win, {
        type: 'question',
        title: uiText('CINORA • Jedna operacja'),
        message:
          operation === 'folder'
            ? uiText('Zmienić nazwę folderu z całą zawartością?')
            : operation === 'move'
              ? uiText('Przenieść tylko ten plik wideo?')
              : operation === 'side'
                ? uiText('Zmienić ten jeden plik dodatkowy?')
                : uiText('Zmienić nazwę filmu na dysku?'),
        detail: src + '\n\n→  ' + dst,
        buttons: [uiText('Anuluj'), uiText('Potwierdź zmianę')],
        cancelId: 0,
        defaultId: 0,
      });
      if (choice.response !== 1) return null;
      const check = await preview(p, saved.a);
      if (
        check.conflict ||
        check.stamp !== saved.stamp ||
        check.dst !== dst ||
        (operation === 'folder' && JSON.stringify(saved.others) !== JSON.stringify(check.others))
      )
        throw Error(uiText('Dane na dysku uległy zmianie. Odśwież podgląd.'));
      let next = p;
      if (operation === 'folder') {
        await fs.rename(src, dst);
        next = path.join(dst, path.basename(p));
        for (const f of check.others)
          if (owned[f.path]) {
            owned[path.join(dst, f.name)] = owned[f.path];
            delete owned[f.path];
          }
      } else {
        if (operation === 'move') {
          await fs.mkdir(path.dirname(dst), { recursive: true });
          await ensureBase(check.root, check.parts);
        }
        let last = -1;
        await transfer(
          src,
          dst,
          await fs.lstat(src),
          (n, total) => {
            const pct = Math.floor((n * 100) / total);
            if (pct !== last) {
              last = pct;
              win.webContents.send('file-progress', pct);
            }
          },
          check.cross,
        );
        if (operation !== 'side') next = dst;
        if (owned[src]) {
          owned[dst] = owned[src];
          delete owned[src];
        }
      }
      const extra = check.rows
        .filter((f) => f.related && (f.previous || operation === 'move') && f.path !== src)
        .map((f) => f.path);
      delete config.companions[p];
      if (extra.length) config.companions[next] = extra;
      saveConfig();
      const info = await describeFile(next);
      if (!info) throw Error(uiText('Sprawdź położenie pliku po operacji.'));
      grants.delete(p);
      grants.set(next, info);
      await persist();
      if (next !== p) {
        const snapshot = store.read('session');
        const item = snapshot?.files?.find((x) => x.file.Path === p);
        if (item) {
          Object.assign(item.file, {
            Path: next,
            Name: info.name,
            Relative: next.replaceAll('\\', '/'),
            Modified: info.lastModified,
          });
          item.folder = path.dirname(next).replaceAll('\\', '/');
          store.save('session', snapshot);
        }
      }
      return info;
    } finally {
      busy = false;
    }
  }
  return {
    handle,
    get busy() {
      return busy;
    },
  };
}
module.exports = { organizer, transfer, segment };
