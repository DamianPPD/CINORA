'use strict';
const { uiText } = require('../js/i18n.js');
// Decode one local stream on demand. A seek starts a fresh process at the
// requested timestamp. PCM is streamed to Chromium, never stored beside a film.
const { spawn } = require('node:child_process'),
  { Readable } = require('node:stream');
const { randomUUID, createHash } = require('node:crypto');
const path = require('node:path'),
  fs = require('node:fs/promises');
const bytesPerSecond = 48000 * 4;
const hash = '04e1307997530f9cf2fe35cba2ca7e8875ca91da02f89d6c7243df819c94ad00';
function wav(n) {
  const h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(n + 36, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(48000, 24);
  h.writeUInt32LE(bytesPerSecond, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(n, 40);
  return h;
}
function audioEngine(profile, protocol, net) {
  const windows = process.platform === 'win32';
  const bin = windows ? path.join(profile, 'cinora-ffmpeg-6.1.1.exe') : '/usr/bin/ffmpeg';
  const valid = (b) => createHash('sha256').update(b).digest('hex') === hash;
  let ready = false,
    active;
  const jobs = new Set();
  const reset = () => {
    active = null;
    for (const child of jobs) child.kill();
    jobs.clear();
  };
  const check = async () => {
    if (ready) return true;
    try {
      if (windows) ready = valid(await fs.readFile(bin));
      else {
        await fs.access(bin);
        ready = true;
      }
    } catch {}
    return ready;
  };
  async function install() {
    if (await check()) return true;
    if (!windows) throw Error(uiText('Brak FFmpeg'));
    const response = await net.fetch(
      'https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-win32-x64',
    );
    if (!response.ok) throw Error(uiText('Nie udało się pobrać FFmpeg z GitHub.'));
    const data = Buffer.from(await response.arrayBuffer());
    if (!valid(data)) throw Error(uiText('Niezgodna suma kontrolna FFmpeg.'));
    const tmp = bin + '.' + randomUUID();
    await fs.writeFile(tmp, data, { flag: 'wx' });
    await fs.rename(tmp, bin);
    ready = true;
    return true;
  }
  function start(filename, { index, seconds }) {
    if (!ready || !Number.isInteger(index) || index < 0 || index > 128 || !(seconds > 0 && seconds < 22000))
      throw Error(uiText('Sprawdź ścieżkę audio, długość filmu i moduł FFmpeg.'));
    reset();
    active = {
      filename,
      index,
      url: 'cinora://audio/' + randomUUID() + '.wav',
      pcm: Math.ceil(seconds * 48000) * 4,
    };
    return active.url;
  }
  protocol.handle('cinora', (request) => {
    const a = active;
    if (!a || request.url !== a.url) return new Response(null, { status: 404 });
    const size = a.pcm + 44,
      range = /^bytes=(\d+)-(\d*)$/i.exec(request.headers.get('range') || '');
    const from = Number(range?.[1] || 0),
      to = Math.min(Number(range?.[2] || size - 1), size - 1);
    if (from > to) return new Response(null, { status: 416 });
    const headers = {
      'Accept-Ranges': 'bytes',
      'Content-Type': 'audio/wav',
      'Content-Length': String(to - from + 1),
      'Cache-Control': 'no-store',
    };
    if (range) headers['Content-Range'] = 'bytes ' + from + '-' + to + '/' + size;
    async function* bytes() {
      if (from < 44) yield wav(a.pcm).subarray(from, Math.min(44, to + 1));
      if (to < 44 || active !== a) return;
      const offset = Math.max(0, from - 44);
      let remain = to - Math.max(from, 44) + 1,
        skip = offset % 4;
      const child = spawn(
        bin,
        [
          '-nostdin',
          '-v',
          'error',
          '-protocol_whitelist',
          'file,pipe',
          '-ss',
          String((offset - skip) / bytesPerSecond),
          '-i',
          a.filename,
          '-map',
          '0:a:' + a.index,
          '-vn',
          '-sn',
          '-dn',
          '-ac',
          '2',
          '-ar',
          '48000',
          '-f',
          's16le',
          'pipe:1',
        ],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
      );
      jobs.add(child);
      const stop = () => child.kill();
      request.signal?.addEventListener('abort', stop, { once: true });
      child.on('error', () => child.stdout.destroy());
      try {
        for await (let data of child.stdout) {
          if (active !== a) break;
          data = data.subarray(skip, skip + remain);
          skip = 0;
          remain -= data.length;
          yield data;
          if (!remain) break;
        }
      } finally {
        jobs.delete(child);
        stop();
        request.signal?.removeEventListener('abort', stop);
      }
    }
    return new Response(
      request.method === 'HEAD' ? null : Readable.toWeb(Readable.from(bytes(), { objectMode: false })),
      { status: range ? 206 : 200, headers },
    );
  });
  return { check, install, start, reset };
}
module.exports = { audioEngine, wav };
