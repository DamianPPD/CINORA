'use strict';
const $ = (s) => document.querySelector(s),
  box = $('#box'),
  screenBox = $('#screen'),
  video = $('#video'),
  main = $('#main');
const assets = {
  'hero.webp': 'assets/images/hero.webp',
  'intro.webm': 'assets/video/intro.webm',
  'p0.webp': 'assets/posters/p0.webp',
  'p1.webp': 'assets/posters/p1.webp',
  'p10.webp': 'assets/posters/p10.webp',
  'p11.webp': 'assets/posters/p11.webp',
  'p12.webp': 'assets/posters/p12.webp',
  'p13.webp': 'assets/posters/p13.webp',
  'p14.webp': 'assets/posters/p14.webp',
  'p15.webp': 'assets/posters/p15.webp',
  'p2.webp': 'assets/posters/p2.webp',
  'p3.webp': 'assets/posters/p3.webp',
  'p4.webp': 'assets/posters/p4.webp',
  'p5.webp': 'assets/posters/p5.webp',
  'p6.webp': 'assets/posters/p6.webp',
  'p7.webp': 'assets/posters/p7.webp',
  'p8.webp': 'assets/posters/p8.webp',
  'p9.webp': 'assets/posters/p9.webp',
  'still0.webp': 'assets/images/still0.webp',
  'still1.webp': 'assets/images/still1.webp',
  'still2.webp': 'assets/images/still2.webp',
  'still3.webp': 'assets/images/still3.webp',
};
const asset = (name) => assets[name] || name;
const icons = {
  search: '<circle cx="10.8" cy="10.8" r="7.6"/><path d="m16.5 16.5 5 5"/>',
  add: '<path d="M21.5 11V8a2 2 0 0 0-2-2H11L8 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h7M18 13v9m-4.5-4.5h9"/>',
  folder: '<path d="M22 18V8a2 2 0 0 0-2-2h-9L8 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2Z"/>',
  play: '<path fill="currentColor" stroke="none" d="M4.6 4.2q0-2.7 2.4-1.4l14 8q2 1.2 0 2.4l-14 8q-2.4 1.3-2.4-1.4Z"/>',
  pause: '<path fill="currentColor" d="M6 4h3v16H6zM15 4h3v16h-3z"/>',
  star: '<path fill="currentColor" d="m12 2 3 6.4 7 1-5 5 .99 7L12 18l-6.1 3.4 1.1-7-5-5 7-1z"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>',
  heart: '<path d="M12 21S2 15 2 8.6C2 2.9 9 1.4 12 6.3c3-4.9 10-3.4 10 2.3C22 15 12 21 12 21Z"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<path d="m4 13 5 5L21 6"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  file: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m10 8 6 4-6 4z"/>',
  random:
    '<rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(12 12 12)"/><path stroke-width="2.8" d="m8.6 7 .1.1M7 15.3l.1.1M17 8.7l.1.1M15.3 17l.1.1M12 12l.1.1"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  pic: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m5 21 11-11 5 5"/>',
  vol: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  cc: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 12h5m3 0h4M6 16h2m3 0h7"/>',
  rew: '<path d="M4 9a9 9 0 1 1 0 8M4 4v5h5"/>',
  fwd: '<path d="M20 9a9 9 0 1 0 0 8m0-13v5h-5"/>',
  remove: '<path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7"/>',
};
const icon = (n) =>
  `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[n] || ''}</svg>`;
const esc = (t) =>
  String(t ?? '').replace(
    /[<>"'&]/g,
    (s) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[s],
  );
const button = (act, ic, label, cl = 'icon', show = false) =>
  `<button class="${cl}" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}">${ic ? icon(ic) : ''}${show ? esc(label) : ''}</button>`;
const opt = (act, ic, text, mini = '') =>
  `<button class="option" data-act="${act}">${icon(ic)}${text}<small>${mini}</small></button>`;
const navs = uiLabels(() => ({
  start: uiText('Wszystkie'),
  movies: uiText('Filmy'),
  shows: uiText('Seriale'),
  groups: uiText('Kolekcje'),
  list: uiText('Moja lista'),
  history: uiText('Historia'),
  stats: uiText('Statystyki'),
}));
const titles = uiLabels(() => ({
  ...navs,
  start: uiText('Biblioteka'),
  local: uiText('Z dysku'),
  new: uiText('Ostatnio dodane'),
  search: uiText('Wyniki wyszukiwania'),
}));
$('#nav').innerHTML = Object.entries(navs)
  .map(([k, v]) => `<button data-go="${k}">${v}</button>`)
  .join('');
const records = [
  [
    'Horyzont',
    2026,
    138,
    'Sci-Fi',
    'Przygodowy',
    '8,6',
    'Na planecie, z której nikt nie wrócił, samotny astronauta odbiera sygnał ratunkowy. Rozpoznaje w nim własny głos.',
  ],
  [
    'Rewir',
    2025,
    115,
    'Kryminał',
    'Thriller',
    '8,1',
    'Ostatniej nocy przed emeryturą komisarz wraca na osiedle, na którym zaginął jego pierwszy informator.',
  ],
  [
    'Abyss',
    2026,
    124,
    'Sci-Fi',
    'Thriller',
    '7,8',
    'Pod dnem Pacyfiku załoga batyskafu odnajduje ślady miasta. W jednym z okien nadal pali się światło.',
  ],
  [
    'Sol',
    2025,
    103,
    'Dramat',
    'Romans',
    '7,7',
    'W najgorętsze lato od stulecia fotografka wraca na Sycylię, by wywołać ostatnią rolkę filmu po matce.',
  ],
  [
    'Ronin',
    2024,
    146,
    'Akcja',
    'Historyczny',
    '8,5',
    'Samuraj bez pana eskortuje przez góry chłopca niosącego list, który może zakończyć wojnę.',
  ],
  [
    'Signal',
    2026,
    108,
    'Sci-Fi',
    'Kryminał',
    '8,2',
    'W mieście pełnym kamer znika cała ulica. Jedynym świadkiem jest człowiek, który naprawia stare radia.',
  ],
  [
    'Sierra',
    2024,
    129,
    'Western',
    'Przygodowy',
    '7,6',
    'Dwaj bracia ruszają śladem ostatniego transportu złota. Każdy z nich ma inną mapę.',
  ],
  [
    'Nokturn',
    2025,
    119,
    'Dramat',
    'Thriller',
    '8,0',
    'W partyturze zaginionego kompozytora pianistka odkrywa zapisaną nutami historię swojej rodziny.',
  ],
  [
    'Szron',
    2025,
    52,
    'Kryminał',
    'Thriller',
    '8,4',
    'Odwilż odsłania samochód zatopiony w górskim jeziorze. Na tylnym siedzeniu leży świeży bukiet.',
    'S01E04',
    0.65,
  ],
  [
    'Redline',
    2026,
    117,
    'Akcja',
    'Dramat',
    '8,0',
    'Mechanik z pustyni ma jedną noc, by dostarczyć samochód na drugi koniec stanu. Ktoś zna każdy jego zakręt.',
    '',
    0.36,
  ],
  [
    'Neon',
    2025,
    48,
    'Thriller',
    'Kryminał',
    '8,3',
    'Po północy do tokijskiej rozgłośni dzwoni kobieta, której głos zamilkł na antenie dziesięć lat temu.',
    'S02E03',
    0.79,
  ],
  [
    'Nord',
    2024,
    58,
    'Historyczny',
    'Przygodowy',
    '8,7',
    'Przywódca wyprawy wraca do pustej osady. Na brzegu czeka jedna łódź z jeszcze ciepłym paleniskiem.',
    'S01E06',
    0.26,
  ],
  [
    'Dryf',
    2025,
    99,
    'Thriller',
    'Przygodowy',
    '7,5',
    'Dwie siostry na samotnym jachcie odkrywają, że ktoś co noc zmienia ich kurs.',
  ],
  [
    'Faza',
    2026,
    46,
    'Sci-Fi',
    'Przygodowy',
    '7,9',
    'Nad miasteczkiem pojawia się zorza, a pod jej światłem czas zaczyna płynąć w przeciwnym kierunku.',
    'S01E01',
  ],
  [
    'Casino',
    2024,
    55,
    'Kryminał',
    'Dramat',
    '8,2',
    'Na włoskim wybrzeżu młody krupier rozpoznaje przy stole człowieka, który przed laty upozorował własną śmierć.',
    'S01E01',
  ],
  [
    'Dym',
    2025,
    55,
    'Dramat',
    'Historyczny',
    '8,3',
    'Łódź, rok 1926. Prywatny detektyw szuka właściciela fabryki, której nikt nigdy nie widział.',
    'S01E01',
  ],
];
let movies = records.map(([title, year, min, g1, g2, score, desc, ep, progress], id) => ({
  title,
  year,
  min,
  g1,
  g2,
  score,
  desc,
  ep,
  progress,
  id,
  key: 'demo' + id,
  poster: 'p' + id + '.webp',
  art: id === 0 ? 'hero.webp' : id >= 8 && id <= 11 ? 'still' + (id - 8) + '.webp' : null,
}));
let versionFilter = '',
  countryFilter = '',
  listHasFiles = false,
  page = 'start',
  genre = '',
  sort = '',
  direction = 1,
  q = '',
  detail = null,
  playing = null,
  progressFilter = '',
  folderFilter = '',
  opened = true,
  items = [];
const order = [0, 8, 9, 10, 11, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15];
const time = (s) => {
  s = Math.floor(s) || 0;
  return (
    (s >= 3600 ? Math.floor(s / 3600) + ':' : '') +
    String(Math.floor(s / 60) % 60).padStart(2, '0') +
    ':' +
    String(s % 60).padStart(2, '0')
  );
};
let toastTimer;
function toast(msg) {
  let t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3100);
}
const empty = (title, desc, act = '', label = '') =>
  `<div class="empty"><h2>${title}</h2><p>${desc}</p>${act ? button(act, '', label, 'btn', true) : ''}</div>`;
function subset() {
  let items = list();
  if (page === 'history') return historyItems();
  if (page === 'shows') return items.filter(isShow);
  if (page === 'movies') return items.filter((m) => !isShow(m));
  if (page === 'list') return items.filter(saved);
  if (page === 'local') return items.filter((m) => m.file);
  return items;
}
const norm = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replaceAll('ł', 'l');
function modal(html) {
  box.innerHTML = button('close', 'close', uiText('Zamknij'), 'icon close') + html;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
function panel(title, body) {
  modal(`<div class="inside"><h2>${title}</h2>${body}</div>`);
}
let idle,
  flashTime,
  localURL,
  subURL,
  lastWrite = 0;
const fits = uiLabels(() => [uiText('Dopasuj'), '16:9', uiText('Wypełnij'), uiText('Rozciągnij')]),
  rates = [1, 1.25, 1.5, 1.75, 2, 0.5, 0.75];
function wake() {
  clearTimeout(idle);
  screenBox.classList.remove('quiet');
  if (!video.paused)
    idle = setTimeout(() => {
      if (!video.paused) screenBox.classList.add('quiet');
    }, 3000);
}
function flash(t) {
  $('#flash').textContent = t;
  $('#flash').classList.add('show');
  clearTimeout(flashTime);
  flashTime = setTimeout(() => $('#flash').classList.remove('show'), 1350);
}
function ratio() {
  video.style.objectFit = ['contain', 'fill', 'cover', 'fill'][db.fit];
  video.style.width = db.fit === 1 ? 'min(100vw, 177.7778dvh)' : '100%';
  video.style.height = db.fit === 1 ? 'min(100dvh, 56.25vw)' : '100%';
  $('#fit').textContent = fits[db.fit];
}
function logProgress() {
  if (!playing || !isFinite(video.duration) || !video.duration || video.currentTime < 0.15) return;
  db.marks[playing.key] = { p: video.ended ? 1 : video.currentTime / video.duration, at: Date.now() };
  save();
}
function sync() {
  if (!playing) return;
  let d = video.duration,
    t = video.currentTime;
  $('#seek').value = isFinite(d) && d ? (t / d) * 1000 : 0;
  $('#clock').textContent = time(t) + ' / ' + time(isFinite(d) ? d : 0);
  $('#titlecard').style.opacity = playing.file
    ? 0
    : Math.min(1, Math.max(0, (t - 18.4) / 1.4), Math.max(0, 24 - t));
  if (Date.now() - lastWrite > 3000) {
    lastWrite = Date.now();
    logProgress();
  }
}
function volume(x) {
  const el = soundPlayer();
  el.muted = false;
  el.volume = Math.max(0, Math.min(1, x));
  db.vol = el.volume;
  save();
  wake();
}
function sound() {
  if (!playing) return;
  const el = soundPlayer();
  $('#vol').value = el.muted ? 0 : el.volume;
  $('#mute').innerHTML = icon(el.muted || !el.volume ? 'mute' : 'vol');
}
function playState() {
  if (!playing) return;
  $('#toggle').innerHTML = icon(video.paused ? 'play' : 'pause');
  $('#toggle').setAttribute('aria-label', video.paused ? uiText('Odtwórz') : uiText('Pauza'));
  wake();
}
async function playMovie(m, begin = false, seek = null) {
  m = target(m);
  if (m.file && desktop) {
    await refreshFile(m);
    if (playing) return;
  }
  if (m.file && !attached.has(m.file.Code)) return missing(m, begin, seek);
  if (box.open) box.close();
  playing = m;
  screenBox.showModal();
  $('#issue').hidden = true;
  $('#flash').classList.remove('show');
  $('#titlecard').textContent = m.file ? '' : m.title;
  $('#titlecard').style.opacity = 0;
  $('#phead').innerHTML =
    button('stop', 'prev', uiText('Powrót do filmoteki')) +
    `<strong>${esc([m.title, m.ep, shownField(m, 'name')].filter(Boolean).join(' · '))}</strong>` +
    (!m.file ? '<span class="tag">Demo · 24 s</span>' : '');
  $('#bar').innerHTML =
    `<input type="range" min="0" max="1000" value="0" id="seek" aria-label="${uiText('Pozycja nagrania')}"><div class="row"><button id="toggle" data-act="toggle" title="${uiText('Odtwórz / pauza (Spacja)')}">${icon('pause')}</button><button class="jump" data-act="rew" aria-label="${uiText('Cofnij 10 sekund')}">${icon('rew')}<span>10</span></button><button class="jump" data-act="fwd" aria-label="${uiText('Przewiń 10 sekund')}">${icon('fwd')}<span>10</span></button><button id="mute" data-act="mute" title="${uiText('Wycisz (M)')}" aria-label="${uiText('Wycisz')}">${icon('vol')}</button><input id="vol" type="range" min="0" max="1" step=".01" aria-label="${uiText('Głośność')}"><span id="clock">00:00</span><div class="spacer"></div><button id="openSound" data-act="soundPanel" title="${uiText('Ścieżka i wyjście audio')}">${lc('headphones')} Audio</button><button id="rate"  data-act="rate" title="${uiText('Prędkość')}">1×</button><button id="fit" data-act="fit" title="${uiText('Proporcje (A)')}"></button>${button('subs', 'cc', uiText('Wczytaj napisy SRT lub VTT'))}${button('full', 'full', uiText('Pełny ekran (F)'))}</div>`;
  $('#seek').oninput = (e) => {
    if (isFinite(video.duration)) video.currentTime = (video.duration * e.target.value) / 1000;
    wake();
  };
  $('#vol').oninput = (e) => volume(+e.target.value);
  video.volume = db.vol;
  video.muted = false;
  sound();
  ratio();
  let p = mark(m)?.p || 0;
  video.onloadedmetadata = () => {
    if (seek !== null) video.currentTime = seek;
    else if (!begin && p > 0 && p < 1 && isFinite(video.duration)) video.currentTime = p * video.duration;
    if (m.file && isFinite(video.duration)) m.duration = video.duration;
    initSound(m);
    sync();
  };

  video.onerror = () => {
    $('#issue').hidden = false;
    $('#issue').textContent = uiText(
      'Nie można odtworzyć nagrania. Wróć do filmu i wybierz z menu ⋯ opcję „Odtwórz w domyślnym odtwarzaczu”.',
    );
  };
  video.src = m.file ? videoURL(m) : asset('intro.webm');
  autoSubs(m).catch(() => flash(uiText('Sprawdź napisy obok pliku')));
  video.play().catch(() => {
    playState();
  });
  wake();
}
function stop() {
  if (!playing) return;
  logProgress();
  stopStream();
  playing = null;
  clearTimeout(idle);
  video.pause();
  video.onerror = video.onloadedmetadata = null;
  video.removeAttribute('src');
  video.replaceChildren();
  video.load();
  if (localURL) URL.revokeObjectURL(localURL);
  if (subURL) URL.revokeObjectURL(subURL);
  subURL = localURL = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  screenBox.close();
  update(true);
}
video.ontimeupdate = sync;
video.onvolumechange = sound;
video.onpause = () => {
  playState();
  logProgress();
};
video.onplay = playState;
video.onended = () => {
  logProgress();
  playState();
};
screenBox.oncancel = (e) => {
  e.preventDefault();
  if ($('#audioPanel')) return $('#audioPanel').remove();
  stop();
};
screenBox.onpointermove = wake;
screenBox.onpointerdown = wake;
function full() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (screenBox.requestFullscreen)
    screenBox.requestFullscreen().catch(() => flash(uiText('Pełny ekran jest niedostępny w tym widoku.')));
  else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  else flash(uiText('Pełny ekran niedostępny'));
}
function toggle() {
  if (video.paused) video.play().catch(() => {});
  else video.pause();
  wake();
}
video.onclick = toggle;
video.ondblclick = full;
function jump(n) {
  if (isFinite(video.duration))
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + n));
  flash(n < 0 ? '−10 s' : '+10 s');
  wake();
}
$('#subs').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) await loadSub(f, playing);
};
async function loadSub(f, m) {
  let text = (await f.text()).replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (!playing || m !== playing) return;
  if (!text.includes('-->')) return flash(uiText('Nie udało się odczytać napisów.'));
  if (!text.startsWith('WEBVTT')) text = 'WEBVTT\n\n' + text.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2');
  if (subURL) URL.revokeObjectURL(subURL);
  let t = document.createElement('track');
  t.kind = 'subtitles';
  t.label = uiText('Napisy');
  t.srclang = 'pl';
  t.default = true;
  t.src = subURL = URL.createObjectURL(new Blob([text], { type: 'text/vtt' }));
  t.onload = () => flash(uiText('Wczytano napisy'));
  t.onerror = () => flash(uiText('Błąd napisów'));
  video.replaceChildren(t);
  t.track.mode = 'showing';
  let b = $('#bar [data-act="subs"]');
  b.title = uiText('Wyłącz napisy');
  b.setAttribute('aria-label', b.title);
  b.classList.add('saved');
}
function playerAction(a) {
  wake();
  switch (a) {
    case 'stop':
      stop();
      break;
    case 'toggle':
      toggle();
      break;
    case 'rew':
      jump(-10);
      break;
    case 'fwd':
      jump(10);
      break;
    case 'soundPanel':
      showAudio();
      break;
    case 'mute':
      if (!soundPlayer().volume) volume(0.6);
      else soundPlayer().muted = !soundPlayer().muted;
      break;
    case 'fit':
      db.fit = (db.fit + 1) % 4;
      save();
      ratio();
      flash(fits[db.fit]);
      break;
    case 'rate':
      video.playbackRate = rates[(rates.indexOf(video.playbackRate) + 1) % rates.length];
      $('#rate').textContent = video.playbackRate + '×';
      break;
    case 'full':
      full();
      break;
    case 'subs':
      if (video.querySelector('track')) {
        video.replaceChildren();
        let b = $('#bar [data-act="subs"]');
        b.title = uiText('Wczytaj napisy SRT lub VTT');
        b.setAttribute('aria-label', b.title);
        b.classList.remove('saved');
        flash(uiText('Wyłączono napisy'));
      } else $('#subs').click();
      break;
  }
}
Object.assign(icons, {
  filter:
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>',
  edit: '<path d="M14 5l5 5M3 21l5-1 13-13a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z"/>',
  sort: '<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  seen: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  side: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M15 4v16"/>',
});
const small = matchMedia('(max-width: 760px)');
const statusOf = (m) => (mark(m)?.p >= 1 ? 'seen' : mark(m)?.p > 0 ? 'active' : 'unseen');
const stateLabels = uiLabels(() => ({
  active: uiText('W trakcie'),
  seen: uiText('Obejrzane'),
  unseen: uiText('Nieoglądane'),
}));
const duration = (m) => (m.file ? m.duration || 0 : m.min * 60);
const lengthText = (m) =>
  !duration(m)
    ? '—'
    : duration(m) < 60
      ? time(duration(m))
      : (duration(m) >= 3600 ? Math.floor(duration(m) / 3600) + ` ${uiText('godz.')} ` : '') +
        Math.floor((duration(m) % 3600) / 60) +
        ' min';
const category = (m) => (m.file ? m.genre || m.g1 : m.g1);
const fileSize = (m) => formatBytes(m.file.Size);
const value = (m, col) => {
  if (technicalKeys.includes(col) && !['bytes', 'fileName', 'folder'].includes(col)) return tech(m, col);
  return (
    {
      uid: m.uid,
      genre: term(movieGenre(m)),
      country: term(m.country) || '',
      version: audioLabel(m) === '—' ? '' : audioLabel(m),
      title: m.title,
      year: Number(m.year) || 0,
      length: duration(m),
      score: Number(String(m.score || '').replace(',', '.')) || 0,
      progress: mark(m)?.p || 0,
      format: m.file ? m.g1 : '',
      director: m.director || '',
      cast: m.cast || '',
      originalTitle: m.originalTitle || m.title,
      mediaType: term(typeName(m)),
      resolution: m.size || m.quality || '',
      bytes: totalBytes(m),
      fileName: m.file?.Name || '',
      folder: m.folder || '',
      seasonCount: m.seasons || 0,
      episodeCount: m.children?.length || 0,
      group: groupsOf(m)
        .map((c) => c.name)
        .join(' '),
      language: m.language || '',
    }[col] ?? ''
  );
};
const sortLocale = () => new Intl.Collator(uiLocale(), { numeric: true, sensitivity: 'base' });
let collator = sortLocale();
uiRefreshers.push(() => {
  collator = sortLocale();
});

const audioChoices = ['Lektor', 'Dubbing', 'Oryginał'];
const countries = [
  'USA',
  'Polska',
  'Kanada',
  'Włochy',
  'Japonia',
  'Korea Płd.',
  'USA',
  'Francja',
  'Polska',
  'USA',
  'Japonia',
  'Norwegia',
  'Hiszpania',
  'Niemcy',
  'Włochy',
  'Polska',
];
const variants = [1, 0, 2, 2, 2, 1, 0, 0, 0, 1, 2, 2, 0, 1, 2, 0];
const numberText = (n) => String(n).padStart(3, '0');
const epCode = (s, e) => 'S' + String(+s).padStart(2, '0') + 'E' + String(+e).padStart(2, '0');
const isShow = (m) => (m.kind ? m.kind === 'show' : !!m.ep);
const audioLabel = (m) => [term(m.audio), m.subs ? uiText('Napisy') : ''].filter(Boolean).join(' + ') || '—';
const movieGenre = (m) => m.genre ?? (m.file ? '' : m.g1);
const episodePattern = /\b(?:s(\d{1,2})[\s.-]*e(\d{1,3})|(\d{1,2})x(\d{1,3}))\b/i;
function parseName(filename) {
  const clean = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = clean.match(episodePattern);
  const ep = match ? epCode(match[1] ?? match[3], match[2] ?? match[4]) : '';
  const text = norm(clean);
  const lector = /\b(?:lektor(?:\s*pl)?|lector|lek\s+pl|pl\s+lek)\b/.test(text);
  const dub = /\b(?:dubbing|dubbingpl|dub(?:bed)?\s+pl|pl\s+dub(?:bed)?|dub)\b/.test(text);
  const subs =
    /\b(?:napisy(?:pl)?|nap\s+pl|pl\s+nap|plsub[s]?|sub[s]?\s+pl|pl\s+sub[s]?|subpl|subtitles)\b/.test(text);
  const audio = lector === dub ? '' : lector ? 'Lektor' : 'Dubbing';
  const year = clean.match(/(?:^|[^0-9])((?:19|20)\d{2})(?=$|[^0-9])/)?.[1] || '';
  let title = clean
    .slice(0, match?.index ?? clean.length)
    .split(
      /\b(?:2160p|1080p|720p|480p|BluRay|WEB[ -]?DL|BRRip|x26[45]|PL\s+(?:DUB|LEK|SUBS?)|Lektor|Dubbing|Napisy|PLSUBS?|SUBPL)\b/i,
    )[0]
    .trim();
  title =
    title
      .replace(/\s+PL$/i, '')
      .replace(/(?:[\s[(.-]+(?:19|20)\d{2}[\])]?|[\s[(–-])+$/, '')
      .trim() || clean;
  return { title, year, ep, kind: ep ? 'show' : 'movie', audio, subs };
}
for (const [index, id] of order.entries()) {
  const m = movies[id];
  m.uid = 'D' + numberText(index + 1);
  m.country = countries[id];
  m.audio = variants[id] === 2 ? '' : audioChoices[variants[id]];
  m.subs = variants[id] === 2 || id === 2 || id === 9;
}
// Obsada i opisy należą do fikcyjnej kolekcji demonstracyjnej.
const sampleCredits = [
  ['Ewa Rudzka', 'Marek Rosiak, Nina Wolska, Alan Król'],
  ['Rafał Nowak', 'Jakub Kos, Marta Wajs, Daniel Bor'],
  ['Jules Ferrier', 'Sophie Roy, Noah Mill, Léa Girard'],
  ['Lia Marino', 'Ada Ferri, Elio Bassi'],
  ['Akira Toda', 'Rei Matsui, Kenji Abe'],
  ['Kim Ha-jin', 'Lee Seon-mi, Park Do-hyun'],
  ['Roy Bell', 'Paul Grant, Nell Hart'],
  ['Camille Duret', 'Louis Valin, Ana Blanc'],
  ['Iga Morawska', 'Marta Różycka, Tomasz Brzeziński, Oskar Lis'],
  ['Tara Lynn', 'Evan Hall, Nina York'],
  ['Haru Sasaki', 'Yuna Mori, Ren Ito'],
  ['Eira Vik', 'Ingrid Berg, Erik Nord'],
  ['Isabel Marín', 'Vera León, Clara Serra'],
  ['Mira Feld', 'Lena Winter, Jonas Adler, Emilia Voss'],
  ['Dario Berti', 'Luca Fabbri, Pia Marchetti'],
  ['Maja Rutka', 'Adam Górski, Ewa Bielska'],
];
for (let [i, m] of movies.entries()) [m.director, m.cast] = sampleCredits[i];

const extraCols = uiLabels(() => [
  ['originalTitle', uiText('Tytuł oryginalny')],
  ['director', uiText('Reżyseria')],
  ['cast', uiText('Obsada')],
  ['mediaType', uiText('Typ')],
  ['language', uiText('Język')],
  ['group', uiText('Kolekcje')],
  ['seasonCount', uiText('Sezony')],
  ['episodeCount', uiText('Odcinki')],
  ['resolution', uiText('Rozdzielczość')],
  ['quality', uiText('Jakość')],
  ['codec', uiText('Kodek wideo')],
  ['soundCodec', uiText('Kodek audio')],
  ['fps', uiText('Klatki/s')],
  ['aspect', uiText('Proporcje')],
  ['bytes', uiText('Rozmiar')],
  ['fileName', uiText('Nazwa pliku')],
  ['folder', 'Folder'],
]);
const defaultOmit = () => [
  'uid',
  ...extraCols.map(([k]) => k).filter((k) => !['bytes', 'resolution', 'originalTitle', 'group'].includes(k)),
];
const allCols = uiLabels(() => [
  ['uid', 'ID'],
  ['title', uiText('Tytuł polski')],
  ['genre', uiText('Gatunek')],
  ['year', uiText('Rok')],
  ['country', uiText('Kraj')],
  ['version', uiText('Wersja')],
  ['length', uiText('Czas')],
  ['score', uiText('Ocena')],
  ['format', 'Format'],
  ['progress', uiText('Postęp')],
  ...extraCols,
]);
const columns = () => orderedColumns();
const filmIcon =
  '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 4v16m9-16v16M3 9h4.5M3 15h4.5m9-6H21m-4.5 6H21"/>';
const tvIcon = '<rect x="2" y="5" width="20" height="13" rx="2.5"/><path d="M8 21h8"/>';
Object.assign(icons, {
  movies: filmIcon,
  shows: tvIcon,
  columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
});
function bindTableSettings() {
  bindColumnChoices();
  $('#tableForm').onsubmit = (e) => {
    e.preventDefault();
    let fd = new FormData(e.target);
    if (!fd.getAll('visible').some((x) => x === 'title' || x === 'originalTitle'))
      return ($('#columnsError').textContent = uiText('Zostaw przynajmniej jeden tytuł.'));
    db.density = 'regular';
    db.numberRows = fd.has('numberRows');
    db.omit = allCols.map((c) => c[0]).filter((id) => !fd.getAll('visible').includes(id));
    if (db.omit.includes(sort)) sort = db.sort = '';
    save();
    box.close();
    update(true);
  };
}
function showNav() {
  const pool = list();
  $('#nav').innerHTML = Object.entries(navs)
    .map(
      ([k, v]) =>
        `<button data-go="${k}" aria-label="${v}" class="${k === (collectionId ? 'groups' : page) ? 'on' : ''}">${['movies', 'shows'].includes(k) ? `${icon(k)}${v}<b>${pool.filter((m) => isShow(m) === (k === 'shows')).length}</b>` : v}</button>`,
    )
    .join('');
}
function render() {
  if (specialPage()) return renderDashboard();
  showNav();
  main.innerHTML = `<div class="collection"><div class="toolbar"><div class="heading"><h1>${titles[page]}</h1><span id="count"></span></div><div class="options"><label class="find">${icon('search')}<input type="search" id="query" placeholder="${uiText('Szukaj…')}" title="${uiText('Tytuł, aktor, rok, gatunek, kolekcja, folder, ID lub rozmiar. Przykłady — > 5 GB, 700 MB – 2 GB, Batman > 1 GB')}" aria-label="${uiText('Szukaj w bibliotece')}" value="${esc(q)}"></label>${button('filters', 'filter', uiText('Filtry'), 'aux', true)}<div class="viewSwitch">${button('layout:table', 'backList', uiText('Tabela'), 'aux dice')}${button('layout:grid', 'tiles', uiText('Okładki'), 'aux dice')}</div>${button('view', 'columns', uiText('Widoczne kolumny'), 'aux dice colButton')}${button('random', 'random', uiText('Wylosuj seans'), 'aux dice randomize')}${page === 'history' ? button('clear', 'remove', uiText('Wyczyść historię'), 'aux dice') : ''}</div></div><div id="collectionLine"></div><div class="filterTags"></div><div id="results"></div><div class="foot"></div></div><div id="shade" hidden></div><div id="divider" role="separator" aria-controls="pane" tabindex="0" aria-orientation="vertical" aria-label="${uiText('Szerokość panelu')}" title="${uiText('Przeciągnij krawędź · Dwuklik przywraca domyślną szerokość')}" hidden></div><aside id="pane" aria-label="${uiText('Szczegóły tytułu')}" hidden></aside>`;
  connectDivider();
  $('#query').oninput = (e) => {
    q = e.target.value;
    collapsed43.clear();
    update();
  };
  update();
}
function headingHTML() {
  const titles = columns().filter(([k]) => ['originalTitle', 'title'].includes(k));
  return `<thead><tr>${numbered() ? `<th class="lp63" scope="col">${uiText('Lp.')}</th>` : ''}${columns()
    .map(
      ([id, label]) =>
        `<th scope="col" data-field="${id}" class="c-${id}" aria-sort="${sort === id ? (direction === 1 ? 'ascending' : 'descending') : 'none'}"><button data-act="sort:${id}" title="${uiText('Sortuj według kolumny')} ${label}">${label}${icon(sort !== id ? 'sort' : direction === 1 ? 'up' : 'down')}</button>${titles.length === 2 && titles[0][0] === id ? button('swapTitle', 'exchange', uiText('Zamień kolejność tytułów'), 'swapTitles') : ''}<span class="grip"  role="separator" aria-label="${uiText('Szerokość')} · ${label}" tabindex="0" aria-orientation="vertical" title="${uiText('Przeciągnij krawędź lub kliknij dwukrotnie, aby dopasować')}"></span></th>`,
    )
    .join('')}<th scope="col" class="c-fav" aria-label="${uiText('Moja lista')}"></th></tr></thead>`;
}

function star(m) {
  return m.score
    ? `<span class="star" title="${esc(scoreHint(m))}">${icon('star')}${esc(numericLabel(m.score))}</span>`
    : '—';
}
function pct(m) {
  return Math.max(1, Math.min(99, Math.round((mark(m)?.p || 0) * 100)));
}
function progress(m) {
  if (statusOf(m) === 'seen')
    return `<span class="done" title="${uiText('Obejrzano')}">${icon('seen')}100%</span>`;
  if (statusOf(m) === 'unseen') return `<span class="dash" title="${uiText('Nieoglądane')}">—</span>`;
  return `<div class="progress"><div class="meter"><div style="width:${pct(m)}%"></div></div>${pct(m)}%</div>`;
}
function bookmark(m, cls = 'icon') {
  return button(
    'fav:' + m.id,
    'bookmark',
    saved(m) ? uiText('Usuń z mojej listy') : uiText('Dodaj do mojej listy'),
    cls + (saved(m) ? ' saved' : ''),
  );
}

function update(keep = false) {
  if (specialPage()) return renderDashboard();
  let scroll = $('#results').scrollTop,
    scrollX = $('#results').scrollLeft;
  rebuild();
  showNav();
  const tableItems = results();
  items = db.layout === 'grid' ? roots : tableItems;
  syncCollection();
  detail = nodes.get(String(detail?.id));
  let filtered = Boolean(
    hasTechnicalFilter() ||
    bytesTest() ||
    genre ||
    progressFilter ||
    folderFilter ||
    countryFilter ||
    versionFilter,
  );
  main.dataset.density = db.density;
  $('[data-act="filters"]').classList.toggle('lit', filtered);
  $('#count').textContent = roots.length;
  $('.filterTags').innerHTML = filterTags();
  if (!items.includes(detail) && !(db.layout === 'grid' && detail && roots.includes(rootOf(detail)))) {
    const parent = detail && rootOf(detail);
    detail = roots.includes(parent) ? parent : items[0] || null;
  }
  if (!items.length && small.matches) opened = false;
  let noResults =
    filtered || q
      ? empty(
          uiText('Brak wyników'),
          uiText('Zmień zapytanie lub usuń filtry.'),
          'reset',
          uiText('Pokaż wszystkie'),
        )
      : page === 'list'
        ? empty(
            uiText('Lista jest pusta'),
            uiText('Kliknij zakładkę obok wybranego tytułu.'),
            'start',
            uiText('Przejdź do biblioteki'),
          )
        : page === 'history'
          ? `<div class="empty cinemaEmpty"><div class="cinArt seat" aria-hidden="true"></div><h2>${uiText('Jeszcze nic nie oglądałeś')}</h2><p>${uiText('Tutaj znajdziesz ostatnio odtwarzane filmy i seriale.')}</p><button class="btn primary" data-go="list">${uiText('Przejdź do mojej listy')}</button></div>`
          : empty(
              uiText('Brak tytułów'),
              uiText('Wybierz pliki lub folder z filmami.'),
              'add',
              uiText('Dodaj filmy'),
            );
  $('#results').innerHTML = items.length
    ? db.layout === 'grid'
      ? posterGrid()
      : `<table class="libraryTable" aria-label="${uiText('Kolekcja filmowa')}">${tableCols()}${headingHTML()}<tbody>${items.map(row).join('')}</tbody></table>`
    : noResults;
  drawCinemaList(filtered);
  connectTable();
  $('#results').scrollTop = keep ? scroll : 0;
  $('#results').scrollLeft = scrollX;
  const localRows = roots.flatMap(leafs).filter((m) => m.file && matchCurrentFile(m));
  let files = localRows.length;
  const bytes = localRows.reduce((n, m) => n + m.file.Size, 0);
  const localSummary =
    files +
    ' ' +
    (files === 1
      ? uiText('plik')
      : files % 10 >= 2 && files % 10 <= 4 && !(files % 100 >= 12 && files % 100 <= 14)
        ? uiText('pliki')
        : uiText('plików')) +
    ' · ' +
    formatBytes(bytes);
  $('.foot').innerHTML =
    `<span>${files ? localSummary : db.demo && roots.length ? uiText('Dane przykładowe') : uiText('Biblioteka lokalna')}</span>${filtered ? button('reset', 'close', uiText('Usuń filtry'), 'textbtn', true) : ''}${page === 'local' ? button('start', 'file', uiText('Cała biblioteka'), 'textbtn', true) : db.demo && list().some((m) => m.file) ? button('local', 'folder', uiText('Z dysku'), 'textbtn', true) : ''}<span class="spacer"></span>${items.length ? button('panel', 'side', opened ? uiText('Ukryj szczegóły') : uiText('Pokaż szczegóły'), 'textbtn', true) : ''}`;
  drawPane(!keep);
}
function drawPane(reset = true) {
  if (specialPage() || !$('#pane')) return;
  const pane = $('#pane'),
    visible = !!(opened && detail),
    pos = pane.scrollTop;
  main.classList.toggle('showPane', visible);
  pane.hidden = !visible;
  $('#shade').hidden = !visible || !small.matches;
  const openFolds =
    !reset && pane.dataset.selection === String(detail?.id)
      ? Array.from(pane.querySelectorAll('details'), (d) => d.open)
      : [];
  pane.dataset.selection = String(detail?.id);
  pane.innerHTML = visible ? describe(detail) : '';
  if (visible) setupDescriptions();
  if (openFolds.length) pane.querySelectorAll('details').forEach((d, i) => (d.open = !!openFolds[i]));
  pane.scrollTop = reset ? 0 : pos;
  let b = $('[data-act="panel"]');
  if (b) {
    let txt = visible ? uiText('Ukryj szczegóły') : uiText('Pokaż szczegóły');
    b.innerHTML = icon(visible ? 'foldPane' : 'openPane') + txt;
    b.title = txt;
    b.setAttribute('aria-label', txt);
  }
  let r = $('#results .selected');
  if (r) {
    r.classList.remove('selected');
    r.querySelector('.pick').setAttribute('aria-pressed', 'false');
  }
  if (visible) {
    let selected = $('#results [data-id="' + (db.layout === 'grid' ? rootOf(detail).id : detail.id) + '"]');
    if (selected) {
      selected.classList.add('selected');
      selected.querySelector('.pick').setAttribute('aria-pressed', 'true');
    }
  }
  syncPanel(visible);
}
function pick(m, focus = false) {
  if (!m) return;
  detail = m;
  opened = true;
  drawPane();
  const el = $('#results .selected');
  if (el) {
    let body = $('#results'),
      b = body.getBoundingClientRect(),
      r = el.getBoundingClientRect(),
      top = b.top + ($('thead')?.offsetHeight || 0);
    if (r.top < top) body.scrollTop += r.top - top;
    else if (r.bottom > b.bottom) body.scrollTop += r.bottom - b.bottom;
    if (focus && !small.matches && !maxPane) el.querySelector('.pick').focus({ preventScroll: true });
  }
  if (maxPane) $('#expandPane').focus({ preventScroll: true });
  else if (small.matches) $('#pane [data-act="collapse"]').focus({ preventScroll: true });
}
function move(step) {
  if (items.length)
    pick(
      items[
        (items.indexOf(db.layout === 'grid' && detail ? rootOf(detail) : detail) + step + items.length) %
          items.length
      ],
      true,
    );
}
function go(next) {
  collapsed43.clear();
  if (box.open) box.close();
  maxPane = false;
  page = next;
  chosenSeries = undefined;
  technicalFilter = {};
  sizeFilter = { min: '', max: '', unit: 'GB', scope: 'total' };
  $('#top').inert = false;
  versionFilter = countryFilter = genre = q = folderFilter = progressFilter = collectionId = '';
  sort = page === 'history' ? '' : db.sort || '';
  direction = db.direction === -1 ? -1 : 1;
  detail = null;
  opened = !small.matches;
  render();
}
small.addEventListener('change', () => {
  opened = !small.matches;
  drawPane();
});

const selectField = (name, title, cur, choices, first = uiText('Wszystkie')) =>
  `<label>${title}<select name="${name}"><option value="">${first}</option>${choices.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const unique = (a) => [...new Set(a.filter(Boolean))].sort(collator.compare);
const samePairs = (arr, display = (x) => x) => arr.map((x) => [x, display(x)]);
