'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { openStore, boundsFor } = require('../desktop/store.cjs');

test('legacy registry, new session, local artwork and preferences survive a restart', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinora-db-'));
  const legacy = path.join(dir, 'media.json');
  const media = ['I:\\Filmy\\Łódź [2026].mkv'];
  fs.writeFileSync(legacy, JSON.stringify({ media, owned: {} }));
  let db = openStore(dir);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  assert.deepEqual(db.read('registry').media, media);
  const bytes = fs.readFileSync(path.join(__dirname, '../assets/posters/p0.webp'));
  const id = '@' + createHash('sha256').update(bytes).digest('hex');
  const saved = { files: [{ poster: id, file: { Path: media[0] } }] };
  db.access(id, { mime: 'image/webp', bytes });
  assert.throws(() => db.access(id, { mime: 'image/webp', bytes: bytes.subarray(2) }));
  assert.throws(() => db.access('registry', { media: [] }));
  db.access('session', saved);
  db.access('appearance', 'light');
  db.save('registry', { media: [...media, 'D:\\Film.mkv'] });
  db.close();
  db = openStore(dir);
  assert.deepEqual(db.access('session'), saved);
  assert.deepEqual(Buffer.from(db.access(id).bytes), bytes);
  assert.equal(db.access('appearance'), 'light');
  assert.equal(db.read('registry').media.length, 2);
  assert.deepEqual(JSON.parse(fs.readFileSync(legacy)).media, media);
});
test('window fits the remaining screen after a display disconnect', () => {
  const main = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
  const secondary = { id: 2, workArea: { x: -1920, y: 0, width: 1920, height: 1080 } };
  const screen = { getAllDisplays: () => [main, secondary], getPrimaryDisplay: () => main };
  const rect = { width: 1350, height: 930, x: -1670, y: 45 };
  assert.deepEqual(boundsFor({ ...rect, display: 2 }, screen), rect);
  screen.getAllDisplays = () => [main];
  assert.deepEqual(boundsFor({ ...rect, display: 2 }, screen), { ...rect, x: 0 });
  assert.deepEqual(boundsFor({ ...rect, width: 2800, height: 2400 }, screen), main.workArea);
});
