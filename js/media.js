'use strict';
const trimTitle = (s) => s.replace(/^[\s–.-]+|[\s–.-]+$/g, '').trim();
function identify(file) {
  let data = parseName(file.Name),
    dirs = file.Path.replaceAll('\\', '/').split('/').slice(0, -1),
    folder = file.Relative.split('/').slice(0, -1).join('/'),
    parent = dirs.at(-1) || '';
  let clean = file.Name.replace(/\.[^.]+$/, '')
      .replace(/[._]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    match = clean.match(episodePattern);
  let s = parent.match(/^(.*?)(?:\bsezon|\bseason|\bs)[\s._-]*(\d{1,2})$/i),
    inFolder = s ? trimTitle(s[1]) || dirs.at(-2) : parent;
  let name = '',
    quality = clean.match(/\b(?:2160p|1080p|720p|480p|4K)\b/i)?.[0];
  if (!match && s) {
    match = clean.match(/^(?:odcinek|odc|ep|e)?\s*(\d{1,3})(?:\b|$)/i);
    if (match) data.ep = epCode(s[2], match[1]);
  }
  if (match) {
    let title = trimTitle(clean.slice(0, match.index));
    if (!title || /^(sezon|season)\s*\d+$/i.test(title))
      data.title = inFolder ? parseName(inFolder + '.mkv').title : uiText('Nieznany serial');
    name = trimTitle(
      clean
        .slice(match.index + match[0].length)
        .split(
          /\b(?:2160p|1080p|720p|480p|4k|bluray|hdr|web[ -]?(?:dl|rip)|hevc|[xh]\s*26[45]|pl|lektor|dubbing|napisy|brrip|aac)\b/i,
        )[0],
    );
    data.kind = 'show';
  }
  return {
    ...data,
    folder,
    file,
    quality,
    name,
    id: 'f' + file.Code,
    key: 'f' + file.Code,
    g1: file.Name.split('.').pop().toUpperCase(),
  };
}
const common = [
  'title',
  'genre',
  'country',
  'year',
  'score',
  'desc',
  'poster',
  'art',
  'director',
  'cast',
  'tmdb',
  'people',
  'otherGenres',
  'votes',
  'scoreSource',
  'originalTitle',
  'studio',
  'writer',
  'language',
  'filmweb',
  'g2',
];
function inherit(m, p) {
  if (!p) {
    m.uid = numberText(db.nextID++);
    return;
  }
  m.uid = p.uid;
  for (let k of common) if (p[k]) m[k] = p[k];
}
function field(key, title, v, attrs = '') {
  return `<label>${title}<input name="${key}" maxlength="260" value="${esc(v)}" ${attrs}></label>`;
}
const area = (key, title, v) =>
  `<label>${title}<textarea name="${key}" rows="4" maxlength="7000">${esc(v)}</textarea></label>`;
function mediaWait(v, event, change) {
  return new Promise((ok, fail) => {
    let finish = (err) => {
      clearTimeout(timer);
      v['on' + event] = v.onerror = null;
      err ? fail(Error(uiText('Nie udało się odczytać obrazu.'))) : ok();
    };
    let timer = setTimeout(() => finish(true), 12000);
    v.onerror = () => finish(true);
    v['on' + event] = () => finish(false);
    change();
  });
}
async function photo(v) {
  let c = document.createElement('canvas'),
    factor = Math.min(1, 900 / v.videoWidth, 540 / v.videoHeight);
  c.width = v.videoWidth * factor;
  c.height = v.videoHeight * factor;
  let ctx = c.getContext('2d');
  ctx.drawImage(v, 0, 0, c.width, c.height);
  let p = ctx.getImageData(0, 0, c.width, c.height).data,
    score = 0;
  for (let i = 4; i < p.length; i += 156) score += Math.abs(p[i] - p[i - 4]);
  return {
    quality: (score * 156) / p.length,
    blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)),
  };
}
async function inspect(m) {
  let v = document.createElement('video');
  v.muted = true;
  try {
    await mediaWait(v, 'loadedmetadata', () => {
      v.src = videoURL(m);
    });
    if (!isFinite(v.duration) || v.duration <= 0) throw Error(uiText('Nieznana długość.'));
    let r = {
      duration: v.duration,
      size: v.videoWidth ? v.videoWidth + ' × ' + v.videoHeight : '',
      frames: [],
    };
    if (v.videoWidth)
      for (let i = 0; i < 4; i++) {
        const before = m.frames?.[i];
        if (before?.locked) {
          r.frames.push(before);
          continue;
        }
        const part = 0.07 + i * 0.19 + Math.random() * 0.13;
        let best = null;
        for (let d of [0, 0.03, 0.06]) {
          await mediaWait(v, 'seeked', () => {
            v.currentTime = v.duration * (part + d);
          });
          let p = await photo(v);
          if (!best || p.quality > best.quality) best = { ...p, At: v.currentTime };
          if (p.quality > 5) break;
        }
        if (best?.blob && best.quality > 0.1)
          r.frames.push({ At: best.At, Src: await api('image', best.blob) });
        else if (before) r.frames.push(before);
      }
    return r;
  } finally {
    v.removeAttribute('src');
    v.load();
  }
}
let waiting = [],
  processing = false,
  scanning = null;
async function queueFrames(arr, force = false, report = null) {
  for (let m of arr)
    if (desktop || force || db.auto || !m.scanned || m.bitrate == null)
      waiting.push({ m, g: generation, force, report });
  if (processing) return;
  processing = true;
  try {
    while (waiting.length) {
      let { m, g, force, report: job } = waiting.shift();
      if (!attached.has(m.file.Code) || g !== generation || !db.files.includes(m)) continue;
      scanning = m;
      if ($('.foot span'))
        $('.foot span').textContent = `${uiText('Analiza · pozostało')} ` + (waiting.length + 1);
      if (desktop && !force)
        await sidecars(m, true).catch(() =>
          job
            ? job.warn(uiText('Nie odczytano plików dodatkowych'))
            : toast(uiText('Nie udało się wczytać plików towarzyszących')),
        );
      if (job) job.stage(uiText('Odczyt parametrów'));
      await analyzeTracks(m);
      if (g !== generation || !db.files.includes(m)) continue;
      if (job && !m.scanned) job.warn(uiText('Brak parametrów wideo'));
      const needFrames = force || (db.auto && !m.frames?.length && !job?.cancelled);
      if (job && needFrames) job.stage(uiText('Tworzenie kadrów'));
      if (needFrames)
        try {
          let r = await inspect(m);
          if (g !== generation || !db.files.includes(m)) continue;
          const previous = m.frames || [];
          if (r.frames.length) {
            for (let i = 0; i < previous.length; i++) if (previous[i].locked) r.frames[i] = previous[i];
            m.frames = [...r.frames.slice(0, 4), ...previous.slice(4)].filter(Boolean);
          }
          delete r.frames;
          Object.assign(m, r);
          if (force)
            toast(m.frames?.length ? uiText('Zapisano kadry') : uiText('Brak obrazu. Sprawdź kodek.'));
        } catch {
          if (force) toast(uiText('Brak obrazu. Sprawdź plik i kodek.'));
        }
      if (g !== generation || !db.files.includes(m)) continue;
      if (needFrames) {
        if (job && !m.frames?.length) job.warn(uiText('Nie udało się utworzyć kadrów'));
        m.checked = true;
      }
      if (job) continue;
      if (waiting.length % 5 === 0 || force) {
        if (!busy) save();
      }
      if (!playing && (!waiting.length || target(detail || {}) === m || waiting.length % 12 === 0))
        update(true);
    }
  } finally {
    processing = false;
    scanning = null;
  }
}
let frameIndex = 0;
function frame(index) {
  let shots = shotsFor(target(detail));
  frameIndex = (Number(index) + shots.length) % shots.length;
  modal(
    `<div id="lightbox"><img src="${img(shots[frameIndex].Src)}" alt="${uiText('Kadr')} ${frameIndex + 1}"><div>${button('shotPrev', 'prev', uiText('Poprzedni kadr'))}${frameIndex + 1} / ${shots.length}${button('shotNext', 'next', uiText('Następny kadr'))}</div></div>`,
  );
}
Object.assign(extraActions, {
  files: () => addFiles('files'),
  folder: () => addFiles('folder'),
  relink: () => addFiles('relink'),
  frame,
  shotPrev: () => frame(frameIndex - 1),
  shotNext: () => frame(frameIndex + 1),
  lockShot: (i) => {
    const f = target(detail).frames[i];
    f.locked = !f.locked;
    save();
    const b = $('[data-act="lockShot:' + i + '"]');
    b.innerHTML = icon(f.locked ? 'lock' : 'unlock');
    b.classList.toggle('locked', f.locked);
    b.title = f.locked ? uiText('Odblokuj kadr') : uiText('Zablokuj kadr');
    b.setAttribute('aria-label', b.title);
  },
});
