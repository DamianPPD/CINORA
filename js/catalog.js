'use strict';
let db,
  env,
  roots = [],
  pool = [],
  nodes = new Map(),
  expanded = new Set(),
  writes = Promise.resolve(),
  generation = 0,
  busy = false;
const pop = $('#pop'),
  saved = (m) => db.list.includes(m.ep || m.season ? 'g' + m.uid : m.key),
  list = () => pool,
  target = (m) => m.next || m;
const mark = (m) =>
  m.children ? m.aggregate : (db.marks[m.key] ?? (m.progress ? { p: m.progress, at: 20 - m.id } : null));
const historyItems = () =>
  list()
    .filter((m) => mark(m))
    .sort((a, b) => mark(b).at - mark(a).at);
const leafs = (m) => m.children || [m];
const slug = (s) => norm(s).replace(/[^\p{L}\d]+/gu, '');
const seriesKey = (m) => slug(m.title) + '|' + (m.year || '');
function error(e) {
  if (playing) flash(e.message);
  else panel(uiText('Nie udało się dokończyć'), `<p>${esc(e.message)}</p>`);
}
async function run(fn) {
  try {
    await fn();
  } catch (e) {
    error(e);
  }
}
function save() {
  if (busy) return writes;
  rememberDemos();
  let copy = structuredClone(db);
  writes = writes.catch(() => {}).then(() => api('store', copy));
  writes.catch(error);
  return writes;
}
const demos = order.flatMap((i) => {
  let m = movies[i];
  m.originalTitle = [
    'Beyond the Horizon',
    'Rewir',
    'The Abyss',
    'Il sole',
    'Rōnin',
    'Sin ho',
    'Sierra',
    'Nocturne',
    'Szron',
    'Redline',
    'Neon no machi',
    'Nord',
    'A la deriva',
    'Die Phase',
    'Il casinò',
    'Dym',
  ][i];
  if (!m.ep) return [m];
  let end = i === 8 ? 2 : +m.ep.slice(1, 3);
  let eps = [];
  for (let s = 1; s <= end; s++)
    for (let e = 1; e <= (i === 8 ? 6 : 8); e++) {
      let ep = epCode(s, e),
        id = 1000 + i * 100 + s * 10 + e;
      let name = [
        'Powrót',
        'Ślad',
        'Przesłuchanie',
        'Drugi brzeg',
        'Cisza',
        'Granica',
        'Spotkanie',
        'Ostatnia noc',
      ][e - 1];
      eps.push({
        ...m,
        ep,
        id,
        name,
        key: 'demo' + i + ep,
        progress: ep === m.ep ? m.progress : ep < m.ep ? 1 : 0,
        episodeDesc:
          i === 8 && s === 1
            ? [
                'Rybak znajduje zamarznięty samochód. Marta wraca w rodzinne strony.',
                'Na brzegu jeziora pojawia się drugi komplet śladów.',
                'Jeden ze świadków zmienia zeznania.',
                'Marta rozpoznaje na zdjęciu dom, który spłonął przed laty. Prom na drugi brzeg właśnie odpływa.',
                'Dyżurny odbiera telefon z pustego schroniska.',
                'Zaczyna się odwilż. Ekipa wraca na jezioro.',
              ][e - 1]
            : '',
      });
    }
  if (i === 13) {
    const episodeText = [
      'Po dziesięciu latach Lea wraca do domu. W nocy na nieczynnej wieży ciśnień zapala się światło.',
      'Na leśnej drodze trójka przyjaciół odkrywa ślady rowerów. Pasują do ich własnych opon.',
      'Zegarek Noaha zatrzymuje się o tej samej godzinie, którą wskazują zegary na starych zdjęciach.',
      'Po drugiej stronie jeziora Lea znajduje otwartą stację nasłuchową.',
      'Na chwilę milkną wszystkie radia. Jedynym dźwiękiem w eterze jest głos dziecka.',
      'Mieszkańcy zamykają drogę do lasu. Lea odkrywa przejście pod torami.',
      'W archiwum zachowało się nagranie spotkania, które ma odbyć się dopiero jutro.',
      'Do świtu zostało czterdzieści minut. Przyjaciele po raz ostatni wyruszają pod wieżę.',
    ];
    for (let [i, m] of eps.entries()) {
      m.seasonDesc =
        'Zorza nad lasem pojawia się po raz pierwszy od trzydziestu lat. Troje przyjaciół rusza śladem tajemniczych świateł i odkrywa, że każdy z nich pamięta inny przebieg tej samej nocy.';
      m.episodeDesc = episodeText[i];
    }
  }
  return eps;
});
function group(children, id, season) {
  let next =
    children.filter((m) => statusOf(m) === 'active').sort((a, b) => mark(b).at - mark(a).at)[0] ||
    children.find((m) => statusOf(m) !== 'seen') ||
    children[0];
  let at = children.reduce((x, m) => Math.max(x, mark(m)?.at || -Infinity), -Infinity);
  let aggregate =
    at === -Infinity
      ? null
      : { at, p: children.reduce((x, m) => x + (mark(m)?.p || 0), 0) / children.length };
  let m = {
    ...next,
    id,
    key: id,
    children,
    season,
    ep: '',
    aggregate,
    next,
    kind: 'show',
    seasons: new Set(children.map((c) => c.ep.slice(1, 3))).size,
  };
  if (new Set(children.map(audioLabel)).size > 1) {
    m.audio = uiText('Różne');
    m.subs = false;
  }
  if (season) m.name = `${uiText('Sezon')} ` + Number(season);
  return m;
}
function rebuild() {
  pool = [];
  nodes.clear();
  let groups = new Map();
  for (let m of [...db.files, ...(db.demo ? demos : [])]) {
    nodes.set(String(m.id), m);
    if (!m.ep) {
      pool.push(m);
      continue;
    }
    let id = 'g' + m.uid;
    if (!groups.has(id)) {
      groups.set(id, []);
      pool.push(id);
    }
    groups.get(id).push(m);
  }
  pool = pool.map((x) => {
    if (typeof x !== 'string') return x;
    let arr = groups.get(x).sort((a, b) => collator.compare(a.ep, b.ep));
    let m = group(arr, x),
      seasons = new Map();
    for (let c of arr) {
      let n = c.ep.slice(1, 3);
      if (!seasons.has(n)) seasons.set(n, []);
      seasons.get(n).push(c);
    }
    m.branches = Array.from(seasons, ([s, a]) => group(a, x + 's' + s, s));
    for (let a of [m, ...m.branches]) nodes.set(a.id, a);
    return m;
  });
}
let matchCurrentFile = () => true;
function results(countOnly = false) {
  const { needle, accepts } = sizeQuery(q),
    range = bytesTest();
  const whole = range && sizeFilter.scope === 'total',
    per =
      (range && !whole) || Object.keys(fileFacetNames).some((k) => k !== 'mediaType' && technicalFilter[k]);
  const matches = (c) =>
    fileMatches(c) &&
    (!folderFilter || c.folder === folderFilter) &&
    (!versionFilter ||
      (versionFilter === 'unknown'
        ? audioLabel(c) === '—'
        : versionFilter === 'Napisy'
          ? c.subs
          : c.audio === versionFilter)) &&
    (!(range && !whole) || range(displayBytes(c))) &&
    (!needle ||
      norm(
        [
          c.uid,
          c.title,
          c.originalTitle,
          c.ep,
          c.name,
          shownField(c, 'name'),
          c.file?.Name,
          typeName(c),
          term(typeName(c)),
          term(c.country),
          term(c.audio),
          term(c.language),
          genresOf(c).map(term).join(' '),
          ...groupsOf(c).map((g) => g.name),
          c.cast,
          c.director,
          c.writer,
          c.country,
          c.year,
          c.folder,
          genresOf(c).join(' '),
        ].join(' '),
      ).includes(needle));
  const visible = subset().filter(
    (m) =>
      (!accepts || accepts(totalBytes(m))) &&
      (!whole || range(totalBytes(m))) &&
      (!genre || genre.split('|').some((x) => genresOf(m).includes(x))) &&
      (!technicalFilter.yearFrom || Number(m.year) >= +technicalFilter.yearFrom) &&
      (!technicalFilter.yearTo || (!!m.year && Number(m.year) <= +technicalFilter.yearTo)) &&
      (!technicalFilter.rating || (!!m.score && numPL(m.score) >= numPL(technicalFilter.rating))) &&
      (!countryFilter || splitNames(m.country).includes(countryFilter)) &&
      (!progressFilter || statusOf(m) === progressFilter) &&
      leafs(m).some(matches),
  );
  if (countOnly)
    return collectionId ? visible.filter((m) => positionOf(activeCollection(), m)).length : visible.length;
  matchCurrentFile = matches;
  roots = visible;
  // Keep the correct episode in the inspector for episode-specific searches.
  if (needle || folderFilter || versionFilter || per)
    for (const root of roots) {
      if (!root.branches) continue;
      for (const node of [root, ...root.branches]) {
        if (matches(node.next)) continue;
        const found = node.children.find(matches);
        if (found) node.next = found;
      }
    }
  const collection = activeCollection();
  if (collection) {
    roots = roots.filter((m) => positionOf(collection, m));
    if (!sort) roots.sort((a, b) => positionOf(collection, a) - positionOf(collection, b));
  }
  if (sort) {
    const vals = new Map(roots.map((m) => [m, value(m, sort)]));
    roots.sort((a, b) => {
      const x = vals.get(a),
        y = vals.get(b);
      return direction * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(x, y));
    });
  }
  return roots.flatMap((m) => {
    let search = per || rootNeedle43(m, needle);
    if (!m.branches || (search ? collapsed43.has(m.id) : !expanded.has(m.id))) return [m];
    return [
      m,
      ...m.branches.flatMap((s) => {
        let kids = search ? s.children.filter(matches) : s.children;
        return kids.length
          ? [s, ...((search ? !collapsed43.has(s.id) : expanded.has(s.id)) ? kids : [])]
          : [];
      }),
    ];
  });
}
function row(m) {
  let branch = !!m.children,
    active = detail === m && opened,
    open = branch && (autoExpand43(m) ? !collapsed43.has(m.id) : expanded.has(m.id)),
    label = esc(
      [m.title, m.season ? m.name : m.ep, m.ep ? shownField(m, 'name') : ''].filter(Boolean).join(' · '),
    );
  let code = branch
    ? m.season
      ? m.children.length + ` ${uiText('odc.')}`
      : m.seasons + 'S · ' + m.children.length + 'E'
    : '';
  const shown = columns();
  const firstOriginal = shown.find(([k]) => ['originalTitle', 'title'].includes(k))?.[0] === 'originalTitle';
  const displayName = firstOriginal ? m.originalTitle || m.title : m.title;
  let vals = {
    uid: m.ep
      ? '<span class="twig">└</span>'
      : m.season
        ? `<span class="num">S${m.season}</span>`
        : `<span class="num">${esc(m.uid)}</span>`,
    title: `<div class="titleRow">${collectionId ? groupBadge(m) : ''}<button class="pick" data-act="pick:${m.id}" title="${label}" aria-label="${label}" aria-pressed="${active}">${m.ep ? `<span class="code">${esc(m.ep)}</span>` : ''}<span class="name">${esc(m.ep ? shownField(m, 'name') || `${uiText('Odcinek')} ` + Number(m.ep.slice(4)) : m.season ? m.name : displayName)}</span></button>${branch ? `<button class="countTag" data-act="tree:${m.id}" aria-expanded="${open}" title="${open ? uiText('Zwiń') : uiText('Rozwiń')} · ${m.children.length} ${uiText('odc.')}">${code}${icon(open ? 'up' : 'down')}</button>` : ''}</div>`,
    genre: `<span title="${esc(genresOf(m).map(term).join(', '))}">${esc(term(movieGenre(m)) || '—')}</span>`,
    year: esc(m.year || '—'),
    country: esc(term(m.country) || '—'),
    version: `<span class="version" title="${esc(audioLabel(m))}">${m.audio && m.subs ? esc(term(m.audio)) + ` <span class="cc" aria-label="${uiText('i napisy')}">CC</span>` : esc(audioLabel(m))}</span>`,
    length: duration(m) ? (branch ? '~' : '') + time(duration(m)) : '—',
    score: star(m),
    format: esc(tech(m, 'format') || '—'),
    progress: progress(m),
    ...Object.fromEntries(extraCols.filter(([k]) => !db.omit.includes(k)).map(([k]) => [k, extraCell(m, k)])),
  };
  if (firstOriginal) {
    vals.originalTitle = vals.title;
    vals.title = m.ep || m.season || !m.originalTitle || m.title === m.originalTitle ? '—' : esc(m.title);
  } else
    vals.originalTitle = m.ep || m.season || m.title === m.originalTitle ? '—' : esc(m.originalTitle || '—');
  return `<tr data-id="${m.id}" class="${active ? 'selected ' : ''}${isShow(m) ? 'tv ' : ''}${m.season ? 'season' : m.ep ? 'episode' : ''}">${numbered() ? '<td class="lp63">' + (m.ep || m.season ? '' : roots.indexOf(m) + 1) + '</td>' : ''}${shown
    .map(([key]) => `<td class="c-${key}">${vals[key]}</td>`)
    .join('')}<td class="c-fav">${m.ep || m.season ? '' : bookmark(m)}</td></tr>`;
}
function applyState(info) {
  restoreDemos(info.State);
  env = info;
  generation++;
  expanded.clear();
  db = {
    version: 1,
    nextID: 1,
    files: [],
    density: 'regular',
    omit: ['format'],
    marks: {},
    list: [],
    demo: true,
    vol: 0.65,
    fit: 0,
    auto: true,
    spoilers: true,
    collections: [],
    layout: 'table',
    ...info.State,
  };
  if (!db.columns42) {
    db.omit = [...new Set([...db.omit, ...extraCols.map(([k]) => k)])];
    db.columns42 = true;
  }
  initialize43();
  applyIllustrations();
  db.nextID = db.files.reduce((n, f) => Math.max(n, 1 + Number(f.uid)), db.nextID || 1);
  db.files.forEach((m) => {
    m.id = m.key = 'f' + m.file.Code;
  });
  if (!['grid', 'table'].includes(db.layout)) db.layout = 'table';
  if (!allCols.some(([k]) => k === db.sort)) db.sort = '';
  go('start');
}
