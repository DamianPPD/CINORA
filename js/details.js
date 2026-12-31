'use strict';
Object.assign(icons, {
  maximize: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  minimize: '<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  enlarge: '<path d="M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7"/>',
  backList: '<path d="M9 5h12M9 12h12M9 19h12M3 5h.2M3 12h.2M3 19h.2"/>',
});
let maxPane = false,
  dragPane = null;
const widthKey = 'cinora.details.width',
  defaultWidth = 0.39;
let proportion = defaultWidth;
try {
  let stored = Number(localStorage.getItem(widthKey));
  if (stored >= 0.1 && stored <= 0.72) proportion = stored;
} catch {}
function panelRange(width) {
  const low = width < 960 ? Math.min(354, Math.round(width * 0.44)) : 390;
  const high = Math.max(low, Math.min(width - 440, Math.round(width * 0.69)));
  const fit = (n) => Math.max(low, Math.min(high, Math.round(n)));
  return { low, high, fit };
}
function sizePanel(fraction = proportion, remember = false) {
  let rail = $('#divider');
  if (!rail) return;
  const w = main.clientWidth || innerWidth;
  const { low, high, fit } = panelRange(w);
  const px = fit(fraction * w);
  main.style.setProperty('--detailsWidth', px + 'px');
  rail.setAttribute('aria-valuemin', low);
  rail.setAttribute('aria-valuemax', high);
  rail.setAttribute('aria-valuenow', px);
  rail.setAttribute('aria-valuetext', Math.round((px * 100) / w) + '%');
  rail.dataset.measure = Math.round((px * 100) / w) + '%';
  if (remember) {
    proportion = fraction === defaultWidth ? defaultWidth : px / w;
    if (desktop) desktop.write('panelWidth', proportion).catch(error);
    try {
      localStorage.setItem(widthKey, String(proportion));
    } catch {}
  }
}
function connectDivider() {
  const bar = $('#divider');
  sizePanel();
  bar.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || maxPane) return;
    bar.setPointerCapture(e.pointerId);
    dragPane = { id: e.pointerId, x: e.clientX, initial: $('#pane').offsetWidth };
    main.classList.add('sizing');
  };
  bar.onpointermove = (e) => {
    if (dragPane?.id !== e.pointerId) return;
    sizePanel((dragPane.initial + dragPane.x - e.clientX) / main.clientWidth);
  };
  bar.onpointerup =
    bar.onpointercancel =
    bar.onlostpointercapture =
      (e) => {
        if (dragPane?.id !== e.pointerId) return;
        if (e.type === 'pointerup' && e.clientX !== dragPane.x)
          sizePanel((dragPane.initial + dragPane.x - e.clientX) / main.clientWidth, true);
        else sizePanel();
        dragPane = null;
        main.classList.remove('sizing');
      };
  bar.ondblclick = () => sizePanel(defaultWidth, true);
  bar.onkeydown = (e) => {
    let w = main.clientWidth,
      step = e.shiftKey ? 80 : 16,
      px = $('#pane').offsetWidth;
    let dest = {
      ArrowLeft: (px + step) / w,
      ArrowRight: (px - step) / w,
      Home: 0,
      End: 1,
      Enter: defaultWidth,
    }[e.key];
    if (dest === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    sizePanel(dest, true);
  };
}
addEventListener('resize', () => sizePanel());
function syncPanel(visible) {
  if (!visible) maxPane = false;
  main.classList.toggle('maxPane', maxPane);
  $('#divider').hidden = !visible || maxPane || small.matches;
  $('#top').inert = maxPane;
  $('.collection').inert = visible && (small.matches || maxPane);
}
function togglePanel() {
  if (!detail || !opened) return;
  maxPane = !maxPane;
  syncPanel(true);
  let btn = $('#expandPane');
  btn.innerHTML = icon(maxPane ? 'minimize' : 'maximize');
  btn.title = maxPane ? uiText('Przywróć panel') : uiText('Powiększ na całe okno');
  btn.setAttribute('aria-label', btn.title);
  btn.setAttribute('aria-pressed', String(maxPane));
  $('#pane').scrollTop = 0;
  btn.focus({ preventScroll: true });
}
extraActions.expandPane = togglePanel;
extraActions.posterZoom = () => {
  let src = img(detail.poster);
  if (src) modal(`<div class="posterView"><img src="${src}" alt="${esc(detail.title)}"></div>`);
};
function navigateEpisode(node) {
  if (!node) return;
  let root = rootOf(node);
  collapsed43.clear();
  if (rootNeedle43(root, sizeQuery(q).needle)) {
    q = '';
    $('#query').value = '';
  }
  const chosen = target(node);
  const range = bytesTest();
  if (sizeFilter.scope === 'episode' && range && !range(displayBytes(chosen)))
    sizeFilter = { min: '', max: '', unit: 'GB', scope: 'total' };
  if (!fileMatches(chosen)) for (const k of Object.keys(fileFacetNames)) delete technicalFilter[k];
  expanded.add(root.id);
  if (node.ep) expanded.add(root.id + 's' + node.ep.slice(1, 3));
  detail = node;
  update(true);
  if (detail) pick(detail);
}
document.addEventListener('change', (e) => {
  if (e.target.id !== 'seasonPicker' && e.target.id !== 'episodePicker') return;
  navigateEpisode(nodes.get(e.target.value));
  document.getElementById(e.target.id)?.focus({ preventScroll: true });
});
function picker(key, label, arr, sel, caption) {
  return `<label class="picker"><span>${label}</span><select id="${key}" aria-label="${label}">${arr.map((x) => `<option value="${x.id}" ${x.id === sel.id ? 'selected' : ''}>${esc(caption(x))}</option>`).join('')}</select>${icon('down')}</label>`;
}
const episodeLabel = (m) =>
  m.ep + ' · ' + (shownField(m, 'name') || `${uiText('Odcinek')} ` + Number(m.ep.slice(4)));
function seriesBar(m, t, root) {
  let season = root.branches.find((s) => s.season === t.ep.slice(1, 3));
  let done = root.children.filter((c) => statusOf(c) === 'seen').length;
  let percent = Math.round((mark(root)?.p || 0) * 100);
  return `<section class="serialBar" aria-label="${uiText('Odcinki i postęp serialu')}">
 <div class="picks">${picker('seasonPicker', uiText('Sezon'), root.branches, season, (s) => `${uiText('Sezon')} ` + Number(s.season))}${picker('episodePicker', uiText('Odcinek'), season.children, t, episodeLabel)}</div>
 <div class="overall"><span>${uiText('Postęp serialu')}</span><strong>${percent}%</strong><span class="spacer"></span><span>${done} ${uiText('z')} ${root.children.length} ${uiText('odc. obejrzanych')}</span></div>
 <div class="track" role="progressbar" aria-label="${uiText('Postęp serialu')}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div></section>`;
}
function story(m, t) {
  const section = (title, body) =>
    `<section class="story"><h3>${esc(title)}</h3><p>${esc(body)}</p></section>`;
  if (!isShow(m)) return section(uiText('Opis'), shownField(m, 'desc') || '—');
  let title = m.ep ? episodeLabel(t) : m.season ? m.name : uiText('O serialu');
  let mainText = m.ep
    ? shownField(t, 'episodeDesc')
    : m.season
      ? shownField(t, 'seasonDesc')
      : shownField(m, 'desc');
  let primary = section(title, mainText || '—');
  if (m.ep) primary = '<div class="episodeCard selectedEpisode">' + primary + '</div>';
  if ((m.ep || m.season) && m.desc && m.desc !== mainText)
    primary += `<details class="fold"><summary>${uiText('O serialu')}</summary><p>${esc(shownField(m, 'desc'))}</p></details>`;
  if (!m.ep) {
    let sub = shownField(t, 'episodeDesc');
    primary += `<section class="episodeCard"><button class="nowEpisode" data-act="locate"><span>${statusOf(t) === 'active' ? uiText('W trakcie') : statusOf(m) === 'seen' ? uiText('Od początku') : uiText('Następny odcinek')}</span><strong>${esc(episodeLabel(t))}</strong>${icon('next')}</button>`;
    primary += `<p class="epSynopsis">${esc(sub || '—')}</p></section>`;
  } else primary += button('parent', 'backList', uiText('Wróć do serialu'), 'textbtn addStory', true);
  return primary;
}
const demoFrames = [3, 9, 14, 19].map((At) => ({ At, Src: 'intro-' + At + '.webp' }));
const shotsFor = (t) => t.frames || (t.file ? [] : demoFrames);
Object.assign(icons, {
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0M12 14v3"/>',
  shuffle:
    '<path d="M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3"/>',
});
function shotGrid(t, hide) {
  const shots = shotsFor(t);
  const allLocked = shots.length >= 4 && shots.slice(0, 4).every((x) => x.locked);
  const control = t.file
    ? button(
        'refresh',
        'shuffle',
        allLocked ? uiText('Odblokuj kadr, aby losować') : uiText('Losuj niezablokowane kadry'),
        'textbtn shuffle',
      )
    : '';
  const tiles = Array.from({ length: 4 }, (_, i) => {
    const f = shots[i];
    return !f || !img(f.Src)
      ? `<div class="blankShot" aria-label="${uiText('Brak kadru')}">${icon('pic')}</div>`
      : `<div class="filmShot"><button data-act="frame:${i}" title="${uiText('Powiększ kadr')}"><img loading="lazy" src="${img(f.Src)}" alt="${uiText('Kadr')} ${i + 1}"></button>${t.file ? button('lockShot:' + i, f.locked ? 'lock' : 'unlock', f.locked ? uiText('Odblokuj kadr') : uiText('Zablokuj kadr'), 'pin ' + (f.locked ? 'locked' : '')) : ''}</div>`;
  }).join('');
  return `<section class="stillsBlock"><div class="sectionTitle"><h3>${uiText('Kadry')}</h3>${control}</div>
  <div class="gallery ${hide ? 'hiddenFrames' : ''}">${tiles}${hide && shots.length ? button('reveal', 'pic', uiText('Pokaż kadry'), 'reveal', true) : ''}</div></section>`;
}
function facts(m, t, root) {
  let fields = [
    [uiText('Scenariusz'), m.writer],

    [uiText('Kraj'), term(m.country)],
    [uiText('Język'), term(m.language)],
    [uiText('Wersja'), audioLabel(t) === '—' ? '' : audioLabel(t)],
  ];
  if (t.ep) {
    let runtime = root.children.reduce((sum, c) => sum + duration(c), 0);
    fields.push(
      [uiText('Czas odcinka'), lengthText(t)],
      [
        uiText('Łączny czas'),
        root.children.every((c) => duration(c)) ? lengthText({ file: true, duration: runtime }) : '',
      ],
    );
  }
  let rows =
    personLine(m, 'director', isShow(m) ? uiText('Twórcy') : uiText('Reżyseria')) +
    personLine(m, 'cast', uiText('Obsada')) +
    fields.map(([k, v]) => line(k, v || '—')).join('');
  return `<section class="production"><div class="sectionTitle"><h3>${uiText('Produkcja')}</h3>${button('edit', 'edit', uiText('Edytuj dane'), 'textbtn')}</div>${rows ? `<dl>${rows}</dl>` : button('meta', 'search', uiText('Uzupełnij dane z TMDB'), 'textbtn addStory', true)}</section>`;
}
function describe(m) {
  let t = target(m),
    root = rootOf(m),
    show = isShow(m),
    active = statusOf(t) === 'active',
    cover = img(m.poster);
  let hide = db.spoilers && t.ep && statusOf(t) === 'unseen' && !!t.file;
  let art =
    img(m.art) ||
    (!t.file && m.uid === 'D014' ? 'assets/images/faza.png' : '') ||
    (!hide && (img(t.frames?.[1]?.Src) || t.frames?.map((f) => img(f.Src)).find(Boolean)));
  let meta = [
    m.score ? star(m) : '<span class="star">' + icon('star') + '—</span>',
    esc(m.year || '—'),
    show
      ? root.seasons + ` ${uiText('sez. ·')} ` + root.children.length + ` ${uiText('odc.')}`
      : duration(m)
        ? lengthText(m)
        : '—',
  ]
    .map((x) => '<span>' + x + '</span>')
    .join('');
  let ph = cover
    ? `<button data-act="posterZoom" class="jacket" title="${uiText('Powiększ okładkę')}"><img src="${cover}" alt="${uiText('Okładka –')} ${esc(m.title)}">${icon('enlarge')}</button>`
    : `<button data-act="cover" class="jacket noCover">${icon('pic')}${uiText('Okładka')}</button>`;
  let position = active
    ? `<div class="playPosition">${progress(t)}<small>${t.file && !duration(t) ? uiText('W trakcie') : (t.file ? '' : 'Demo · ') + time(Math.ceil((t.file ? duration(t) : 24) * (1 - mark(t).p))) + ` ${uiText('do końca')}`}</small></div>`
    : '';
  let enlarged = maxPane ? uiText('Przywróć panel') : uiText('Powiększ na całe okno');
  return `<div class="dossier ${show ? 'serial' : ''}">
 <div class="paneNav">${button('prev', 'prev', uiText('Poprzedni tytuł'))}${button('next', 'next', uiText('Następny tytuł'))}${collectionBar(m)}<span class="spacer"></span><button class="icon" data-act="expandPane" id="expandPane" aria-label="${enlarged}" title="${enlarged}" aria-pressed="${maxPane}">${icon(maxPane ? 'minimize' : 'maximize')}</button>${button('collapse', 'foldPane', uiText('Zwiń szczegóły'))}</div>
 <div class="filmSheet">
 <div class="scene ${art ? '' : 'blurArt'}">${art || cover ? `<img alt="" src="${art || cover}">` : ''}</div>
 <div class="headingFilm"><h2>${esc(mainTitle(m))}</h2><div class="altTitle">${esc(secondTitle(m) || '—')}</div>
 <div class="metaLine">${meta}</div><div class="genreLine">${!['Film', 'Serial'].includes(typeName(m)) ? '<b>' + esc(term(typeName(m))) + '</b> · ' : ''}${esc(genresOf(m).map(term).join(' · ') || '—')}</div></div>
 <div class="posterStack">${ph}<div class="playZone">${show ? seriesBar(m, t, root) : ''}
 ${position}<div class="actions">${button('play:' + m.id, 'play', active ? uiText('Wznów') : t.file ? uiText('Odtwórz') : uiText('Odtwórz demo'), 'btn primary', true)}${active ? button('begin:' + m.id, 'rew', uiText('Od początku'), 'aux dice') : ''}${bookmark(m, 'aux dice')}${button('more', 'more', uiText('Więcej opcji'), 'aux dice')}</div></div>
 </div><div class="narrative">${story(m, t)}</div>
 <div class="credits">${facts(m, t, root)}</div>
 ${shotGrid(t, hide)}${specsPanel(t)}
 </div></div>`;
}
