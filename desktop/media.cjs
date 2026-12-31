'use strict';
const { uiText } = require('../js/i18n.js');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const video = /\.(mp4|mov|avi|mkv|m4v|webm|ts|ogv|wmv|mpg|mpeg|m2ts|flv)$/i;
const digest = (data) => createHash('sha256').update(data).digest('hex');
const imageExt = ['jpg', 'jpeg', 'png', 'webp'];
async function filesIn(paths, scan = {}) {
  const found = [];
  async function visit(name) {
    if (scan.cancelled) return;
    const meta = await fs.lstat(name).catch(() => {
      scan.error?.(name);
      return null;
    });
    if (!meta || meta.isSymbolicLink()) return;
    if (meta.isDirectory()) {
      for (const e of await fs.readdir(name, { withFileTypes: true }).catch(() => {
        scan.error?.(name);
        return [];
      })) {
        if (scan.cancelled) break;
        if (e.isDirectory() || (e.isFile() && video.test(e.name))) await visit(path.join(name, e.name));
      }
    } else if (meta.isFile() && video.test(name)) {
      found.push(name);
      scan.found?.(name, found.length);
    }
  }
  for (const name of paths) await visit(name);
  return found;
}
async function describeFile(filename) {
  if (!path.isAbsolute(filename) || !video.test(filename)) return;
  const s = await fs.lstat(filename).catch(() => null);
  if (!s?.isFile()) return;
  return {
    name: path.basename(filename),
    size: s.size,
    lastModified: Math.floor(s.mtimeMs),
    path: filename,
    url: pathToFileURL(filename).href,
  };
}
async function companions(filename) {
  const { name, dir } = path.parse(filename);
  const files = (await fs.readdir(dir, { withFileTypes: true })).filter((f) => f.isFile()).map((f) => f.name);
  const single = files.filter((f) => video.test(f)).length === 1;
  const map = new Map(files.map((f) => [f.toLowerCase(), f]));
  async function find(stems, exts) {
    for (const s of stems)
      for (const ext of exts) {
        const match = map.get((s + '.' + ext).toLowerCase());
        if (!match) continue;
        const file = path.join(dir, match),
          info = await fs.lstat(file);
        if (!info.isFile() || info.size > 10 * 1024 * 1024) continue;
        return {
          name: match,
          bytes: await fs.readFile(file),
          type: 'image/' + (ext === 'jpg' ? 'jpeg' : ext),
        };
      }
  }
  const poster = await find(
    [
      name,
      name + '-poster',
      name + '.poster',
      name + '-cover',
      ...(single ? ['poster', 'folder', 'cover', 'okładka', 'okladka'] : []),
    ],
    imageExt,
  );
  const art = await find(
    [name + '-fanart', name + '-tlo', ...(single ? ['fanart', 'backdrop', 'background', 'tlo'] : [])],
    imageExt,
  );
  const sub = await find([name + '.pl', name + '.pol', name, name + '.en'], ['srt', 'vtt']);
  const frames = [];
  for (let i = 1; i <= 4; i++) {
    const f = await find([name + '-kadr-0' + i], imageExt);
    if (f) frames.push(f);
  }
  return { poster, art, sub, frames };
}
async function saveImage(filename, role, bytes, owned) {
  if (role !== 'poster' || !ArrayBuffer.isView(bytes) || bytes.byteLength > 10485760)
    throw Error(uiText('Nieprawidłowa grafika'));
  const data = Buffer.from(bytes);
  if (data[0] !== 255 || data[1] !== 216) throw Error(uiText('Oczekiwano okładki JPEG'));
  const { dir, name } = path.parse(filename);
  const dest = path.join(dir, name + '.jpg');
  // Never create a competing cover for a same-stem file of another type.
  const possible = new Set(imageExt.map((ext) => (name + '.' + ext).toLowerCase()));
  for (const entry of await fs.readdir(dir)) {
    if (
      possible.has(entry.toLowerCase()) &&
      entry !== path.basename(dest) &&
      (process.platform !== 'win32' || entry.toLowerCase() !== path.basename(dest).toLowerCase())
    )
      return false;
  }
  const hash = digest(data);
  const current = await fs.lstat(dest).catch((e) => {
    if (e.code !== 'ENOENT') throw e;
  });
  if (current) {
    if (!current.isFile() || current.size > 10485760) return false;
    const before = digest(await fs.readFile(dest));
    if (before === hash) return true;
    if (owned[dest] !== before) return false;
    const tmp = dest + '.tmp-' + require('node:crypto').randomUUID();
    await fs.writeFile(tmp, data, { flag: 'wx' });
    await fs.rename(tmp, dest).catch(async (e) => {
      await fs.unlink(tmp);
      throw e;
    });
  } else await fs.writeFile(dest, data, { flag: 'wx' });
  owned[dest] = hash;
  return true;
}
module.exports = { filesIn, describeFile, companions, saveImage };
