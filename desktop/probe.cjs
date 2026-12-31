'use strict';
// MediaInfo runs away from both the app renderer and the window event loop.
const fs = require('node:fs/promises');
const { workerData, parentPort } = require('node:worker_threads');
const { mediaInfoFactory } = require('../js/mediainfo.js');
const { binary } = require('../js/binary.js');
(async () => {
  const media = await mediaInfoFactory({ format: 'object', locateFile: () => binary });
  const file = await fs.open(workerData, 'r');
  try {
    const size = (await file.stat()).size;
    const result = await media.analyzeData(size, async (length, offset) => {
      const buffer = Buffer.alloc(length);
      const { bytesRead } = await file.read(buffer, 0, length, offset);
      return buffer.subarray(0, bytesRead);
    });
    const keys = [
      '@type',
      'Width',
      'Height',
      'FrameRate',
      'Duration',
      'Format',
      'OverallBitRate',
      'Channels',
      'DisplayAspectRatio',
      'Language',
      'Title',
    ];
    const track = (result.media?.track || []).map((t) => Object.fromEntries(keys.map((k) => [k, t[k]])));
    parentPort.postMessage({ media: { track } });
  } finally {
    await file.close();
    media.close();
  }
})().catch((err) => {
  throw err;
});
