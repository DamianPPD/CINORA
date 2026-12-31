'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');
const call = (action, ...params) => ipcRenderer.invoke('media', action, ...params);
let receiveFiles;
addEventListener('drop', (e) => {
  if (!e.isTrusted || !e.target.closest?.('dialog[open] #fileZone')) return;
  const paths = Array.from(e.dataTransfer.files, (f) => webUtils.getPathForFile(f)).filter(Boolean);
  if (paths.length) receiveFiles?.(() => call('drop', paths));
});
contextBridge.exposeInMainWorld('cinora', {
  systemLanguage: process.argv.includes('--cinora-locale=pl') ? 'pl' : 'en',
  setLanguage: (code) => call('language', code),
  report: (p) => call('report', p),
  organize: (path, args) => call('organize', path, args),
  onMove: (fn) => ipcRenderer.on('file-progress', (_, pct) => fn(pct)),
  audioReady: () => call('audioReady'),
  installAudio: () => call('installAudio'),
  startAudio: (path, args) => call('startAudio', path, args),
  stopAudio: () => call('stopAudio'),
  read: (k) => call('db', k),
  write: (k, v) => call('db', k, v),
  onClose: (fn) =>
    ipcRenderer.once('finish-writes', async () => {
      try {
        await fn();
      } finally {
        call('flushed').catch(() => {});
      }
    }),
  onScan: (fn) => ipcRenderer.on('scan-status', (_, data) => fn(data)),
  stopScan: () => call('stopScan'),
  pick: (mode) => call('pick', mode),
  onFiles: (fn) => {
    receiveFiles = fn;
  },
  restore: (paths) => call('restore', paths),
  probe: (p) => call('probe', p),
  sides: (p) => call('sides', p),
  export: (p, role, buf) => call('export', p, role, buf),
  show: (p) => call('show', p),
  play: (p) => call('play', p),
  save: (name, data, reuse) => call('save', name, data, reuse),
  forgetSave: () => call('forgetSave'),
  theme: (mode) => call('theme', mode),
});
