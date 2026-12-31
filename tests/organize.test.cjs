'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path');
const { organizer, transfer, segment } = require('../desktop/organize.cjs');
const { sheet } = require('../desktop/reports.cjs');
const { wav } = require('../desktop/audio.cjs');
async function sandbox(t) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'cinora-test-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const folder = path.join(base, 'stare'),
    dest = path.join(base, 'nowe'),
    src = path.join(folder, 'test.mkv'),
    side = path.join(folder, 'test.pl.srt');
  await fs.mkdir(folder);
  await fs.mkdir(dest);
  await fs.writeFile(src, 'movie');
  await fs.writeFile(side, 'subtitles');
  const data = { session: { files: [{ file: { Path: src }, uid: '005', title: 'Blade' }] } };
  const grants = new Map([[src, { path: src }]]),
    dialog = {
      showMessageBox: async () => ({ response: 1 }),
      showOpenDialog: async () => ({ filePaths: [dest] }),
    };
  const { handle } = organizer({
    dialog,
    win: { webContents: { send() {} } },
    grants,
    owned: {},
    store: { read: (k) => data[k], save: (k, v) => (data[k] = v) },
    persist() {},
  });
  return {
    src,
    dest,
    side,
    folder,
    handle,
    dialog,
    data,
    grants,
    commit: (p, r) => handle(p, { mode: 'commit', id: r.id }),
  };
}
test('Windows names and traversal', () => {
  for (const bad of [
    '..',
    'prn',
    'NUL.bin',
    'lpt1',
    'ab/c',
    'abc*',
    'ab\\cd',
    'C:',
    'foo.',
    'foo ',
    'a?b',
    '',
  ])
    assert.throws(() => segment(bad));
  assert.equal(segment('Błysk (Łowca) [2026]'), 'Błysk (Łowca) [2026]');
});
test('Confirm one file at a time, preserve extension, update registry, move a subtitle separately', async (t) => {
  const { src, dest, side, handle, commit, data, grants } = await sandbox(t);
  const r = await handle(src, { mode: 'rename', name: 'Blade (Wieczny łowca) [1998]' });
  assert.equal(await fs.readFile(src, 'utf8'), 'movie');
  assert.equal(path.extname(r.dst), '.mkv');
  await commit(src, r);
  assert.ok(grants.has(r.dst));
  assert.ok(!grants.has(src));
  assert.equal(data.session.files[0].file.Path, r.dst);
  await handle('', { mode: 'pickRoot', key: 'movies' });
  const m = await handle(r.dst, { mode: 'move', root: 'movies', parts: ['Blade SERIES', 'Blade [1998]'] });
  assert.equal(m.dst, path.join(dest, 'Blade SERIES', 'Blade [1998]', path.basename(r.dst)));
  await commit(r.dst, m);
  assert.equal(await fs.readFile(m.dst, 'utf8'), 'movie');
  assert.equal(await fs.readFile(side, 'utf8'), 'subtitles');
  const a = await handle(m.dst, { mode: 'list' });
  assert.ok(a.rows.find((f) => f.previous && f.path === side));
  const b = await handle(m.dst, { mode: 'side', src: side, name: 'Blade.pl' });
  await commit(m.dst, b);
  assert.equal(await fs.readFile(b.dst, 'utf8'), 'subtitles');
  assert.equal(data.session.files[0].uid, '005');
  assert.equal(data.session.files[0].file.Path, m.dst);
});
test('Check conflicts before and after confirmation, reject stale preview', async (t) => {
  const { src, handle, commit, dialog } = await sandbox(t);
  const r = await handle(src, { mode: 'rename', name: 'other' });
  await fs.writeFile(r.dst, 'keep');
  await assert.rejects(commit(src, r));
  assert.ok((await handle(src, { mode: 'rename', name: 'other' })).conflict);
  const another = await handle(src, { mode: 'rename', name: 'third' });
  await assert.rejects(commit(src, r));
  dialog.showMessageBox = async () => ({ response: 0 });
  assert.equal(await commit(src, another), null);
  assert.equal(await fs.readFile(src, 'utf8'), 'movie');
  assert.equal(await fs.readFile(r.dst, 'utf8'), 'keep');
});
test('Folder preview excludes shared locations, rechecks new files', async (t) => {
  const { src, folder, handle, commit } = await sandbox(t);
  const r = await handle(src, { mode: 'folder', name: 'Film' });
  const second = path.join(folder, 'other.mp4');
  await fs.writeFile(second, 'second');
  await assert.rejects(commit(src, r));
  await assert.rejects(handle(src, { mode: 'folder', name: 'Other' }));
  await fs.unlink(second);
  const plan = await handle(src, { mode: 'folder', name: 'Film' });
  const info = await commit(src, plan);
  assert.equal(info.path, path.join(plan.dst, 'test.mkv'));
  assert.equal(await fs.readFile(path.join(plan.dst, 'test.pl.srt'), 'utf8'), 'subtitles');
});
test('Copy path verifies bytes before removal and never overwrites', async (t) => {
  const { src, dest } = await sandbox(t);
  const dst = path.join(dest, 'file.mkv');
  const bytes = Buffer.alloc(2141000, 111);
  await fs.writeFile(src, bytes);
  await fs.writeFile(dst, 'keep');
  const s = await fs.stat(src);
  await assert.rejects(transfer(src, dst, s, () => {}, true));
  assert.equal(await fs.readFile(dst, 'utf8'), 'keep');
  await fs.unlink(dst);
  await assert.rejects(
    transfer(
      src,
      dst,
      s,
      () => {
        throw Error('interrupted');
      },
      true,
    ),
  );
  await assert.rejects(fs.stat(dst));
  assert.deepEqual(await fs.readFile(src), bytes);
  let end = 0;
  await transfer(src, dst, s, (n) => (end = n), true);
  assert.equal(end, 2 * s.size);
  assert.deepEqual(await fs.readFile(dst), bytes);
  await assert.rejects(fs.stat(src));
});
test('Excel and WAV containers', () => {
  const data = sheet(
    ['Lp.', 'Tytuł'],
    [
      [1, 'Łowca'],
      [2, '=1+2'],
    ],
  );
  assert.equal(Buffer.from(data.subarray(0, 2)).toString(), 'PK');
  const h = wav(192000);
  assert.equal(h.readUInt16LE(22), 2);
  assert.equal(h.readUInt32LE(24), 48000);
  assert.equal(h.readUInt32LE(40), 192000);
});
