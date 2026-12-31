'use strict';
const { uiText } = require('../js/i18n.js');
const { app, BrowserWindow, dialog, shell, ipcMain, nativeTheme, Menu, screen } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { filesIn, describeFile, companions, saveImage } = require('./media.cjs');
const { protocol, net } = require('electron');
protocol.registerSchemesAsPrivileged([
  { scheme: 'cinora', privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true } },
]);
let fileOps, audio;
app.setName('CINORA');
const root = path.dirname(__dirname);
const entry = pathToFileURL(path.join(root, 'index.html')).href;
let win,
  store,
  saveTarget,
  grants = new Map(),
  owned = {};
function persist() {
  store.save('registry', { media: [...grants.keys()], owned });
}
let pendingScan;
async function scanFiles(paths) {
  if (pendingScan) throw Error(uiText('Trwa już wyszukiwanie.'));
  const emit = (data) => {
    if (!win.isDestroyed()) win.webContents.send('scan-status', data);
  };
  const scan = (pendingScan = {
    error: (file) => emit({ error: file }),
    found: (file, count) => {
      if (count === 1 || count % 50 === 0) emit({ file, count });
    },
  });
  emit({ count: 0 });
  try {
    const source = await filesIn(paths, scan);
    return scan.cancelled ? [] : await register(source, true, scan);
  } finally {
    pendingScan = null;
  }
}
async function register(paths, refresh, scan) {
  const res = [];
  for (const p of new Set(paths)) {
    if (scan?.cancelled) break;
    if (!refresh && !grants.has(p)) continue;
    const info = await describeFile(p);
    if (info) {
      grants.set(p, info);
      res.push(info);
    } else scan?.error(p);
  }
  if (refresh) await persist();
  return res;
}
async function ipc(e, op, p, a, b) {
  if (
    e.sender !== win.webContents ||
    e.senderFrame !== win.webContents.mainFrame ||
    e.senderFrame.url !== entry
  )
    throw Error(uiText('Odmowa dostępu'));
  if (op === 'language') return require('../js/i18n.js').setLanguage(p);
  if (op === 'report') return require('./reports.cjs').report(win, p);
  if (op === 'organize') return fileOps.handle(p, a);
  if (op === 'audioReady') return audio.check();
  if (op === 'installAudio') return audio.install();
  if (op === 'stopAudio') return audio.reset();
  if (op === 'db') return store.access(p, a);
  if (op === 'flushed') {
    allowClose = true;
    win.close();
    return;
  }
  if (op === 'theme') {
    if (['dark', 'light', 'system'].includes(p)) nativeTheme.themeSource = p;
    return;
  }
  if (op === 'stopScan') {
    if (pendingScan) pendingScan.cancelled = true;
    return;
  }
  if (op === 'pick') {
    const folder = p === 'folder' || p === 'relink';
    const result = await dialog.showOpenDialog(win, {
      title:
        p === 'relink'
          ? uiText('Znajdź przeniesione filmy')
          : folder
            ? uiText('Dodaj folder z filmami')
            : uiText('Wybierz pliki wideo'),
      properties: folder
        ? ['openDirectory']
        : p === 'single'
          ? ['openFile']
          : ['openFile', 'multiSelections'],
      filters: folder
        ? []
        : [
            {
              name: uiText('Pliki wideo'),
              extensions: 'mp4 mov avi mkv m4v webm ts ogv wmv mpg mpeg m2ts flv'.split(' '),
            },
          ],
    });
    return result.canceled
      ? []
      : p === 'single'
        ? register(result.filePaths, true)
        : scanFiles(result.filePaths);
  }
  if (op === 'drop') return scanFiles(p);
  if (op === 'restore') return register(p, false);
  if (op === 'forgetSave') {
    saveTarget = null;
    return;
  }
  if (op === 'save') {
    let dest = b ? saveTarget : null;
    if (!dest) {
      const res = await dialog.showSaveDialog(win, {
        defaultPath: path.basename(p),
        filters: [{ name: uiText('Biblioteka CINORA'), extensions: ['cinora'] }],
      });
      if (res.canceled) return false;
      dest = res.filePath;
    }
    if (!/\.cinora$/i.test(dest)) dest += '.cinora';
    const temp = dest + '.' + require('node:crypto').randomUUID() + '.tmp';
    await fs.writeFile(temp, new Uint8Array(a), { flag: 'wx' });
    await fs.rename(temp, dest).catch(async (err) => {
      await fs.unlink(temp);
      throw err;
    });
    if (b !== null) saveTarget = dest;
    return true;
  }
  if (!grants.has(p) || !grants.get(p)) throw Error(uiText('Wskaż nagranie w bibliotece.'));
  if (op === 'startAudio') return audio.start(p, a);
  if (op === 'probe') {
    return new Promise((resolve, reject) => {
      const worker = new (require('node:worker_threads').Worker)(path.join(__dirname, 'probe.cjs'), {
        workerData: p,
      });
      const limit = setTimeout(() => {
        worker.terminate();
        reject(Error(uiText('Przekroczono czas analizy')));
      }, 30000);
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', () => {
        clearTimeout(limit);
        reject(Error(uiText('Analiza nie powiodła się')));
      });
    });
  }
  if (!(await describeFile(p)))
    throw Error(uiText('Nie znaleziono pliku. Sprawdź dysk lub wskaż nową lokalizację.'));
  if (op === 'show') return shell.showItemInFolder(p);
  if (op === 'play') {
    const error = await shell.openPath(p);
    if (error) throw Error(error);
    return;
  }
  if (op === 'sides') return companions(p);
  if (op === 'export') {
    const ok = await saveImage(p, a, b, owned);
    if (ok) await persist();
    return ok;
  }
  throw Error(uiText('Nieznana operacja'));
}
let allowClose = false,
  flushing = false;
const { boundsFor } = require('./store.cjs');
async function start() {
  store = require('./store.cjs').openStore(app.getPath('userData'));
  const cache = store.read('registry') || {};
  grants = new Map((cache.media || []).map((p) => [p, null]));
  owned = cache.owned || {};
  const last = store.read('geometry');
  const geometry = boundsFor(last, screen);
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    ...geometry,
    minWidth: Math.min(850, geometry.width),
    minHeight: Math.min(620, geometry.height),
    title: 'CINORA',
    show: false,
    backgroundColor: '#161619',
    icon: path.join(root, 'assets/images/CINORA.ico'),
    webPreferences: {
      additionalArguments: [
        '--cinora-locale=' +
          (/^pl(?:-|$)/i.test(
            process.env.CINORA_TEST_LOCALE || app.getPreferredSystemLanguages()[0] || app.getSystemLocale(),
          )
            ? 'pl'
            : 'en'),
      ],
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false,
    },
  });
  const web = win.webContents;
  fileOps = require('./organize.cjs').organizer({ grants, store, dialog, win, owned, persist, shell });
  audio = require('./audio.cjs').audioEngine(app.getPath('userData'), protocol, net);
  web.on('did-start-loading', audio.reset);
  app.on('will-quit', audio.reset);
  web.on('will-navigate', (e) => e.preventDefault());
  web.setWindowOpenHandler(({ url }) => {
    const u = new URL(url);
    if (
      u.protocol === 'https:' &&
      ['www.themoviedb.org', 'www.filmweb.pl', 'filmweb.pl'].includes(u.hostname)
    )
      shell.openExternal(url);
    for (const f of ['assets/fonts/OFL.txt', 'assets/MediaInfo-LICENSE.txt']) {
      const target = path.join(root, f);
      if (url === pathToFileURL(target).href) shell.openPath(target);
    }
    return { action: 'deny' };
  });
  web.session.setPermissionRequestHandler((_, perm, cb) =>
    cb(perm === 'speaker-selection' || perm === 'fullscreen' || perm === 'clipboard-sanitized-write'),
  );
  ipcMain.handle('media', ipc);
  function rememberWindow() {
    if (win.isMinimized() || win.isFullScreen()) return;
    const rect = win.getNormalBounds();
    store.save('geometry', {
      ...rect,
      display: screen.getDisplayMatching(rect).id,
      maximized: win.isMaximized(),
    });
  }
  win.on('resized', rememberWindow);
  win.on('moved', rememberWindow);
  win.on('close', (e) => {
    if (fileOps.busy) {
      e.preventDefault();
      return;
    }
    rememberWindow();
    if (allowClose || web.isDestroyed() || web.isCrashed()) return;
    e.preventDefault();
    if (flushing) return;
    flushing = true;
    web.send('finish-writes');
    setTimeout(() => {
      if (!win.isDestroyed() && !allowClose) {
        allowClose = true;
        win.close();
      }
    }, 5000).unref();
  });
  app.once('will-quit', () => store.close());
  win.once('ready-to-show', () => {
    if (last?.maximized) win.maximize();
    win.show();
  });
  await win.loadURL(entry);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.on('window-all-closed', () => app.quit());
  app
    .whenReady()
    .then(start)
    .catch((err) => {
      dialog.showErrorBox('CINORA', err.message);
      app.quit();
    });
}
