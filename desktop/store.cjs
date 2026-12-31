'use strict';
const { uiText } = require('../js/i18n.js');
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const { createHash } = require('node:crypto');

function openStore(profile) {
  const db = new DatabaseSync(path.join(profile, 'cinora.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS artwork (id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL);
    PRAGMA user_version=1;`);
  const query = db.prepare('SELECT payload FROM state WHERE key=?');
  const write = db.prepare('INSERT OR REPLACE INTO state(key,payload) VALUES(?,?)');
  const pic = db.prepare('SELECT mime,bytes FROM artwork WHERE id=?');
  const put = db.prepare('INSERT OR IGNORE INTO artwork VALUES(?,?,?)');
  const read = (k) => {
    const row = query.get(k);
    return row ? JSON.parse(row.payload) : undefined;
  };
  const save = (k, v) => {
    write.run(k, JSON.stringify(v));
  };
  // Keep the original file intact for users returning to the earlier version.
  const legacy = path.join(profile, 'media.json');
  if (!read('registry') && fs.existsSync(legacy)) {
    try {
      const reg = JSON.parse(fs.readFileSync(legacy, 'utf8'));
      if (Array.isArray(reg.media)) save('registry', reg);
    } catch (e) {
      console.warn(uiText('Nie udało się odczytać starego rejestru ścieżek.'), e.message);
    }
  }
  function access(k, v) {
    if (/^@[a-f0-9]{64}$/.test(k)) {
      if (v === undefined) return pic.get(k);
      if (
        !ArrayBuffer.isView(v.bytes) ||
        v.bytes.byteLength > 10485760 ||
        !/^image\/(?:jpeg|png|webp)$/.test(v.mime) ||
        '@' + createHash('sha256').update(v.bytes).digest('hex') !== k
      )
        throw Error(uiText('Niepoprawna grafika'));
      put.run(k, v.mime, v.bytes);
      return;
    }
    if (!['session', 'archive', 'pref', 'migrated', 'appearance', 'panelWidth'].includes(k))
      throw Error(uiText('Nieznane ustawienie'));
    if (v === undefined) return read(k);
    save(k, v);
  }
  return { access, read, save, close: () => db.close() };
}

function boundsFor(saved, screen) {
  const displays = screen.getAllDisplays();
  const target = displays.find((d) => d.id === saved?.display) || screen.getPrimaryDisplay();
  const area = target.workArea;
  const width = Math.min(area.width, Math.max(850, saved?.width || 1550));
  const height = Math.min(area.height, Math.max(620, saved?.height || 950));
  const fit = (n, start, length) =>
    Number.isFinite(n) ? Math.min(start + length, Math.max(start, n)) : start + Math.floor(length / 2);
  return {
    width,
    height,
    x: fit(saved?.x, area.x, area.width - width),
    y: fit(saved?.y, area.y, area.height - height),
  };
}
module.exports = { openStore, boundsFor };
