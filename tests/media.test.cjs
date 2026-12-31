'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const media = require('../desktop/media.cjs');

async function workspace(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cinora-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return async (name, data = 'a') => {
    const f = path.join(dir, name);
    await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f, data);
    return f;
  };
}
test('Folder z podfolderem, ścieżka ze spacjami i znakiem #', async (t) => {
  const file = await workspace(t);
  const a = await file('Tytuł #1.MKV');
  const b = await file('serial/Powrót S01E04.webm');
  await file('pliki/film.mkv.exe');
  await file('folder.jpg');
  assert.deepEqual((await media.filesIn([path.dirname(a)])).sort(), [a, b].sort());
  assert.equal((await media.describeFile(a)).url.includes('%231.MKV'), true);
  assert.equal(await media.describeFile('film.mp4'), undefined);
});
test('Okładka folderu dotyczy tylko jednego filmu. Napisy PL mają pierwszeństwo', async (t) => {
  const file = await workspace(t);
  const a = await file('Test.mp4');
  await file('folder.JPG');
  await file('Test.srt');
  await file('Test.PL.vtt');
  await file('Test-kadr-01.webp');
  const l = await media.companions(a);
  assert.equal(l.poster.name, 'folder.JPG');
  assert.equal(l.sub.name, 'Test.PL.vtt');
  assert.equal(l.frames.length, 1);
  const b = await file('Drugi.mkv');
  const other = await media.companions(b);
  assert.equal(other.poster, undefined);
  assert.equal(other.sub, undefined);
  await file('test-poster.jpg');
  assert.equal((await media.companions(a)).poster.name, 'test-poster.jpg');
});
test('Obok filmu zapisuje się tylko okładka o nazwie filmu', async (t) => {
  const file = await workspace(t);
  const a = await file('Test.mp4'),
    saved = {};
  const image = (n) => Buffer.from([255, 216, n, 255, 217]);
  const write = (role, n) => media.saveImage(a, role, image(n), saved);
  const poster = path.join(path.dirname(a), 'Test.jpg');
  assert.equal(await write('poster', 1), true);
  assert.equal(await write('poster', 2), true);
  assert.deepEqual(await fs.readFile(poster), image(2));
  assert.equal((await media.companions(a)).poster.name, 'Test.jpg');
  for (const role of ['fanart', 'kadr-01', 'kadr-02', 'kadr-03', 'kadr-04', '../inne'])
    await assert.rejects(write(role, 3));
  await assert.rejects(media.saveImage(a, 'poster', Buffer.from('abc'), saved));
  assert.deepEqual((await fs.readdir(path.dirname(a))).sort(), ['Test.jpg', 'Test.mp4']);
  await file('Test.jpg', 'moja zmiana');
  assert.equal(await write('poster', 3), false);
  assert.equal(await fs.readFile(poster, 'utf8'), 'moja zmiana');
});
test('CINORA zachowuje prywatne okładki', async (t) => {
  const file = await workspace(t);
  for (const ext of ['jpg', 'png', 'webp', 'JPG']) {
    const name = 'Film_' + ext;
    const a = await file(name + '.mkv');
    const original = await file(name + '.' + ext, 'oryginał');
    assert.equal(await media.saveImage(a, 'poster', Buffer.from([255, 216, 255, 217]), {}), false);
    assert.equal(await fs.readFile(original, 'utf8'), 'oryginał');
  }
});
