'use strict';
// File units follow the binary convention used in earlier CINORA exports.
const units = ['B', 'KB', 'MB', 'GB', 'TB'];
function formatBytes(n) {
  if (!Number.isFinite(n)) return '—';
  let i = 0;
  while (i < 4 && n >= 1024) {
    n /= 1024;
    i++;
  }
  return n.toLocaleString(uiLocale(), { maximumFractionDigits: i ? 2 : 0 }) + ' ' + units[i];
}
let sizeFilter = { min: '', max: '', unit: 'GB', scope: 'total' };
const numPL = (v) => Number(String(v).replace(',', '.'));
const toBytes = (v, u) => numPL(v) * 1024 ** units.indexOf(u.toUpperCase());
function sizeQuery(raw) {
  const q = raw.trim();
  const match = q.match(
    /(?:^|\s)(?:(>=|<=|>|<|=|≥|≤)\s*)?(\d+(?:[.,]\d+)?)\s*(tb|gb|mb|kb|b)?(?:\s*(?:-|–|—|\.\.)\s*(\d+(?:[.,]\d+)?)\s*(tb|gb|mb|kb|b)?)?$/i,
  );
  if (!match || !(match[3] || match[5])) return { needle: norm(q) };
  const [, op, x, u, y, v] = match;
  const n = toBytes(x, u || v);
  let accepts;
  if (y) {
    const z = toBytes(y, v || u);
    accepts = (b) => b >= Math.min(n, z) && b <= Math.max(n, z);
  } else if (op === '>') accepts = (b) => b > n;
  else if (op === '<') accepts = (b) => b < n;
  else if (op === '>=' || op === '≥') accepts = (b) => b >= n;
  else if (op === '<=' || op === '≤') accepts = (b) => b <= n;
  else accepts = (b) => Math.round((b / toBytes(1, u)) * 100) === Math.round(numPL(x) * 100);
  return { needle: norm(q.slice(0, match.index).trim()), accepts };
}
function bytesTest() {
  const { min, max, unit } = sizeFilter;
  if (min === '' && max === '') return null;
  let lo = min === '' ? 0 : toBytes(min, unit),
    hi = max === '' ? Infinity : toBytes(max, unit);
  return (n) => lo <= n && n <= hi;
}
function sizeFields() {
  const { min, max, unit, scope } = sizeFilter;
  return `<fieldset class="sizeFields"><legend>${uiText('Rozmiar pliku')}</legend><div class="pair">
 <label>${uiText('Od')}<input inputmode="decimal" name="min" value="${esc(min)}" placeholder="0"></label>
 <label>${uiText('Do')}<input inputmode="decimal" name="max" value="${esc(max)}" placeholder="${uiText('Bez limitu')}"></label>
 <label>${uiText('Jednostka')}<select name="unit">${units
   .slice(1)
   .map((u) => `<option ${unit === u ? 'selected' : ''}>${u}</option>`)
   .join('')}</select></label></div>
 <label>${uiText('Rozmiar serialu')}<select name="scope"><option value="total">${uiText('Suma wszystkich odcinków')}</option><option value="episode" ${scope === 'episode' ? 'selected' : ''}>${uiText('Pojedynczy odcinek')}</option></select></label><div class="rangeError" role="alert"></div></fieldset>`;
}
function getSizeFields(fd) {
  let next = Object.fromEntries(['min', 'max', 'unit', 'scope'].map((k) => [k, fd.get(k).trim()]));
  if (
    [next.min, next.max].some((x) => x && !/^\d+([.,]\d+)?$/.test(x)) ||
    (next.min && next.max && numPL(next.min) > numPL(next.max))
  ) {
    $('.rangeError').textContent = uiText('Wpisz poprawny zakres, np. od 0,5 do 4 GB.');
    return false;
  }
  sizeFilter = next;
  return true;
}
const mainTitle = (m) => (db.originalFirst && m.originalTitle ? m.originalTitle : m.title);
const secondTitle = (m) =>
  m.originalTitle && m.originalTitle !== m.title ? (db.originalFirst ? m.title : m.originalTitle) : '';
const technicalKeys = [
  'format',
  'bytes',
  'resolution',
  'quality',
  'codec',
  'soundCodec',
  'fps',
  'aspect',
  'folder',
  'fileName',
];
const labelWidths = {
  uid: 64,
  title: 205,
  originalTitle: 222,
  genre: 105,
  year: 64,
  country: 100,
  version: 104,
  score: 75,
  progress: 90,
  length: 86,
  bytes: 105,
  format: 82,
  resolution: 142,
  quality: 88,
  codec: 118,
  soundCodec: 116,
  aspect: 104,
  fps: 90,
  director: 152,
  cast: 175,
  folder: 186,
  fileName: 180,
  language: 125,
  group: 150,
};
function orderedColumns() {
  const order = db.columnOrder || [];
  const pos = (k) => (k === 'uid' ? 9999 : order.indexOf(k) < 0 ? 999 : order.indexOf(k));
  return allCols.filter(([k]) => !db.omit.includes(k)).sort(([k], [l]) => pos(k) - pos(l));
}
function columnSettings() {
  const field = ([id, t]) =>
    `<label><input type="checkbox" class="switch" name="visible" value="${id}" ${db.omit.includes(id) ? '' : 'checked'}>${t}</label>`;
  return [false, true]
    .map(
      (tech) =>
        `<fieldset><legend>${tech ? uiText('Dane techniczne') : uiText('Dane tytułu')}</legend><div class="chooseCols">${allCols
          .slice()
          .sort(([a], [b]) => db.columnOrder.indexOf(a) - db.columnOrder.indexOf(b))
          .filter(([id]) => technicalKeys.includes(id) === tech)
          .map(field)
          .join('')}</div></fieldset>`,
    )
    .join('');
}
function tableSize(table) {
  if (!table || !table.isConnected) return;
  const cols = Array.from(table.querySelectorAll('col[data-col]'));
  const available = $('#results').clientWidth;
  const compact = available < 1150;
  const widths = cols.map((el) => {
    let k = el.dataset.col;
    return db.widths[k] || Math.round((labelWidths[k] || 112) * (compact && k !== 'title' ? 0.91 : 1));
  });
  const flex = cols.findIndex(
    (el) => !db.widths[el.dataset.col] && ['title', 'originalTitle'].includes(el.dataset.col),
  );
  let total = widths.reduce((x, y) => x + y, numbered() ? 86 : 39);
  if (total < available && flex !== -1) {
    widths[flex] += available - total;
    total = available;
  }
  table.style.width = total + 'px';
  cols.forEach((c, i) => (c.style.width = widths[i] + 'px'));
  const stuck =
    widths.length > 1 &&
    ['title', 'originalTitle'].includes(cols[0]?.dataset.col) &&
    available >= widths[0] + 190 &&
    total > available;
  if (table.dataset.frozen !== String(stuck)) {
    table.dataset.frozen = String(stuck);
    table
      .querySelectorAll(numbered() ? 'tr > :nth-child(2)' : 'tr > :first-child')
      .forEach((el) => el.classList.toggle('stuck', stuck));
  }
  table.style.setProperty('--pin', '0px');
}
const numbered = () =>
  db.numberRows !== false && !collectionId && ['start', 'movies', 'shows'].includes(page);
function tableCols() {
  return (
    '<colgroup>' +
    (numbered() ? '<col style="width:47px">' : '') +
    columns()
      .map(([k]) => `<col data-col="${k}">`)
      .join('') +
    '<col style="width:39px"></colgroup>'
  );
}
const tableWatcher = new ResizeObserver(() => requestAnimationFrame(() => tableSize($('#results table'))));
function connectTable() {
  tableWatcher.disconnect();
  const table = $('#results table');
  if (!table) return;
  const view = $('#results');
  view.onscroll = () => view.classList.toggle('scrolled', view.scrollLeft > 0);
  view.onscroll();
  tableWatcher.observe(view);
  tableSize(table);
  let moving = '';
  const heads = table.querySelectorAll('th[data-field]');
  heads.forEach((th) => {
    const k = th.dataset.field,
      h = th.querySelector('.grip'),
      btn = th.querySelector('button');
    btn.draggable = k !== 'uid';
    btn.ondragstart = (e) => {
      moving = k;
      e.dataTransfer.setData('text/plain', k);
      e.dataTransfer.effectAllowed = 'move';
    };
    th.ondragover = (e) => {
      if (moving) {
        e.preventDefault();
        th.classList.add('receiving');
      }
    };
    th.ondragleave = () => th.classList.remove('receiving');
    btn.ondragend = () => {
      moving = '';
      heads.forEach((h) => h.classList.remove('receiving'));
    };
    th.ondrop = (e) => {
      if (!moving) return;
      e.preventDefault();
      e.stopPropagation();
      let order = columns().map(([id]) => id);
      let index = order.indexOf(k);
      order.splice(order.indexOf(moving), 1);
      order.splice(index, 0, moving);
      db.columnOrder = [...order, ...allCols.map(([id]) => id).filter((id) => !order.includes(id))];
      if (order.includes('title') && order.includes('originalTitle'))
        db.originalFirst = order.indexOf('originalTitle') < order.indexOf('title');
      moving = '';
      save();
      update(true);
    };
    const adjust = (w) => {
      db.widths[k] = Math.max(46, Math.min(1000, Math.round(w)));
      tableSize(table);
    };
    h.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      let x = e.clientX,
        w = th.offsetWidth;
      h.setPointerCapture(e.pointerId);
      h.onpointermove = (ev) => adjust(w + ev.clientX - x);
      h.onlostpointercapture = () => {
        h.onpointermove = null;
        save();
      };
    };
    h.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        adjust(th.offsetWidth + (e.key === 'ArrowLeft' ? -10 : 10));
        save();
      }
    };
    h.ondblclick = () => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = 'bold 14px Inter, Arial';
      let w = ctx.measureText(th.innerText).width + 44;
      for (const td of table.querySelectorAll('td.c-' + k))
        w = Math.max(w, ctx.measureText(td.innerText).width + 32 + (k === 'title' ? 44 : 0));
      adjust(Math.min(w, 560));
      save();
    };
  });
}
function qualityFor(w, h) {
  return w >= 7600 || h >= 4320
    ? '8K'
    : w >= 3800 || h >= 2160
      ? '4K'
      : w >= 1900 || h >= 1080
        ? 'Full HD'
        : w >= 1260 || h >= 720
          ? 'HD'
          : w
            ? 'SD'
            : '';
}
const fileData = (m, k) => {
  if (!m.file) {
    const sample = demoSpec(m);
    m = { ...sample, g1: sample.format };
  }
  if (k === 'resolution') return m.size || '';
  if (k === 'format') return m.g1;
  if (k === 'quality')
    return (
      qualityFor(...(m.size || '').split(' × ').map(Number)) ||
      { '2160p': '4K', '1080p': 'Full HD', '720p': 'HD', '480p': 'SD' }[m.quality?.toLowerCase()] ||
      m.quality ||
      ''
    );
  if (k === 'fps') return m.fps ? Number(m.fps).toLocaleString(uiLocale(), { maximumFractionDigits: 3 }) : '';
  return m[k] || '';
};
function tech(m, k) {
  if (!m.children) return fileData(m, k);
  const set = new Set(m.children.map((x) => fileData(x, k)));
  return set.size > 1 ? uiText('Różne') : [...set][0];
}

async function analyzeTracks(m) {
  const f = attached.get(m.file.Code);
  if (!f) return;
  try {
    if (!desktop) return;
    const data = await desktop.probe(f.path);
    let tracks = data.media?.track || [],
      v = tracks.find((t) => t['@type'] === 'Video'),
      general = tracks.find((t) => t['@type'] === 'General');
    m.streams = tracks
      .filter((t) => t['@type'] === 'Audio')
      .map((t) => ({ format: t.Format, lang: t.Language, channels: t.Channels, title: t.Title }));
    if (!v) {
      m.scanned = false;
      return;
    }
    if (+v.Width && +v.Height) m.size = v.Width + ' × ' + v.Height;
    if (v.FrameRate) m.fps = Number(v.FrameRate);
    if (+general?.Duration) m.duration = +general.Duration;
    m.codec = v.Format || '';
    m.bitrate = Number(general?.OverallBitRate) || (+m.duration ? Math.round((f.size * 8) / m.duration) : 0);
    const audio = tracks.find((t) => t['@type'] === 'Audio');
    const channels = Number(audio?.Channels);
    m.channels = channels ? { 1: 'Mono', 2: 'Stereo' }[channels] || channels + ' kan.' : '';
    m.soundCodec = unique(tracks.filter((t) => t['@type'] === 'Audio').map((t) => t.Format)).join(', ');
    const ar = +v.DisplayAspectRatio || v.Width / v.Height;
    if (ar)
      m.aspect =
        [
          [16, 9],
          [4, 3],
          [21, 9],
          [3, 2],
          [5, 4],
          [1, 1],
          [9, 16],
        ]
          .find(([a, b]) => Math.abs(a / b - ar) < 0.005)
          ?.join(':') || ar.toFixed(2).replace('.', ',') + ':1';
    m.scanned = true;
  } catch {
    m.scanned = false;
  }
}

const collapsed43 = new Set();
function rootNeedle43(m, needle) {
  return (
    !!needle &&
    !norm(
      [
        m.uid,
        m.title,
        m.originalTitle,
        m.cast,
        m.director,
        m.writer,
        m.country,
        m.year,
        m.folder,
        genresOf(m).join(' '),
        typeName(m),
        term(typeName(m)),
        term(m.country),
        term(m.audio),
        term(m.language),
        genresOf(m).map(term).join(' '),
        ...groupsOf(m).map((c) => c.name),
      ].join(' '),
    ).includes(needle)
  );
}
function autoExpand43(m) {
  return (
    Object.keys(fileFacetNames).some((k) => k !== 'mediaType' && technicalFilter[k]) ||
    (sizeFilter.scope === 'episode' && !!bytesTest()) ||
    rootNeedle43(rootOf(m), sizeQuery(q).needle)
  );
}
