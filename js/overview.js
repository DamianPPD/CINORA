'use strict';
const specialPage = () => page === 'groups' || page === 'stats';
let statsTab = 'all';
function renderDashboard() {
  rebuild();
  showNav();
  items = [];
  roots = [];
  detail = null;
  opened = false;
  tableWatcher.disconnect();
  main.classList.remove('showPane', 'maxPane');
  main.innerHTML = '<div class="dashboard">' + (page === 'groups' ? groupsPage() : statsPage()) + '</div>';
  if (page === 'stats') refineStats();
  for (const b of main.querySelectorAll('[data-stat]'))
    b.onclick = () => {
      statsTab = b.dataset.stat;
      renderDashboard();
    };
}
const membersOf = (c) =>
  pool.filter((x) => positionOf(c, x)).sort((a, b) => positionOf(c, a) - positionOf(c, b));
function groupsPage() {
  return `<div class="dashHead"><h1>${uiText('Kolekcje')}</h1>${button('manage', 'plus', uiText('Nowa kolekcja'), 'btn primary', true)}</div>
 ${
   !db.collections.length
     ? `<div class="noGroups"><div class="demoCover">${icon('posters')}</div><h2>${uiText('Twoje uniwersa i serie')}</h2><p>${uiText('Połącz tytuły z biblioteki i ustaw własną kolejność oglądania.')}</p>
 <div class="suggestions">${[uiText('Uniwersum DC'), 'Harry Potter', 'Batman'].map((n, i) => button('example:' + i, 'plus', n, 'btn', true)).join('')}</div><small>${uiText('Wybierz nazwę i dodaj własne tytuły.')}</small></div>`
     : ''
 }
 <div class="groupCards">${db.collections
   .map((c) => {
     let arr = membersOf(c),
       seen = arr.filter((x) => statusOf(x) === 'seen').length,
       tv = arr.filter(isShow).length;
     let pct = arr.length
       ? Math.round((100 * arr.reduce((s, x) => s + (mark(x)?.p || 0), 0)) / arr.length)
       : 0;
     let covers = arr
       .map((x) => img(x.poster))
       .filter(Boolean)
       .slice(0, 3);
     return `<article style="--ink:${c.color}"><button data-act="collection:${c.id}" class="groupHero">
   ${covers.map((s) => `<img alt="" src="${s}">`).join('') || icon(c.symbol)}<span>${icon(c.symbol)}${esc(c.tag)}</span></button>
   <div><button data-act="collection:${c.id}"><strong>${esc(c.name)}</strong></button>${button('manage:' + c.id, 'edit', uiText('Edytuj kolekcję'))}</div>
   <small>${uiText('Filmy ·')} ${arr.length - tv}　 ${uiText('Seriale ·')} ${tv} ${c.note ? `　${uiText('✎ Notatki')}` : ''}</small>
   <div class="collectionMeter"><i style="width:${pct}%"></i></div><div><small>${uiText('Obejrzano')} ${seen} ${uiText('z')} ${arr.length} · ${pct}%</small>${seen < arr.length ? button('resumeGroup:' + c.id, 'play', uiText('Kontynuuj'), 'textbtn', true) : ''}</div></article>`;
   })
   .join('')}</div>`;
}
function linkText(text) {
  return text
    .split(/(https?:\/\/[^\s<>"']+)/gi)
    .map((s, i) =>
      i % 2 ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(s)}</a>` : esc(s),
    )
    .join('');
}
function groupNotes(c) {
  if (!c.note) return '';
  return `<details class="notes"><summary>${uiText('Notatki ·')} ${esc(c.name)}</summary><div>${c.note
    .split('\n')
    .map((line, i) => {
      let match = line.match(/^\s*\[([ xX])\]\s*(.*)$/);
      return match
        ? `<div><input type="checkbox" aria-label="${uiText('Odhacz pozycję')}" data-note="${i}" ${match[1] !== ' ' ? 'checked' : ''}><span>${linkText(match[2])}</span></div>`
        : `<div>${linkText(line)}</div>`;
    })
    .join('')}</div></details>`;
}
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-note]'),
    c = activeCollection();
  if (!el || !c) return;
  const lines = c.note.split('\n');
  lines[el.dataset.note] = lines[el.dataset.note].replace(/\[[ xX]\]/, el.checked ? '[x]' : '[ ]');
  c.note = lines.join('\n');
  save();
});
function enhanceGroup(c, form, ordered, members, paint) {
  const f = form.elements;
  let manual = !!c.tag;
  f.tag.addEventListener('input', () => {
    manual = !!f.tag.value;
  });
  const preview = () => {
    const title = f.groupName.value.trim() || uiText('Uniwersum DC');
    const simple = title.replace(/uniwersum|universe|seria|kolekcja/gi, '').trim();
    const tag = (
      simple.match(/\b[A-Z]{2,5}\b/)?.[0] ||
      simple
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    ).slice(0, 6);
    if (!manual) f.tag.value = f.groupName.value.trim() ? tag : '';
    $('#groupPreview').innerHTML =
      `${icon(c.symbol)}<b>${esc(f.tag.value || tag)}</b> · ${esc(title)} <small>${f.groupName.value ? uiText('Podgląd') : uiText('Przykład')}</small>`;
  };
  form.addEventListener('input', preview);
  form.addEventListener('change', preview);
  form.addEventListener('click', () =>
    queueMicrotask(() => {
      if (form.isConnected) preview();
    }),
  );
  preview();
  const area = f.note;
  $('#addCheck').onclick = () => {
    let start = area.selectionStart;
    area.setRangeText(
      (start && area.value[start - 1] !== '\n' ? '\n' : '') + '[ ] ',
      start,
      area.selectionEnd,
      'end',
    );
    area.focus();
  };
  let drag;
  const host = $('#members');
  host.ondragstart = (e) => {
    drag = e.target.closest('[data-uid]')?.dataset.uid;
    if (drag) e.dataTransfer.setData('text/plain', drag);
  };
  host.ondragover = (e) => {
    if (drag) e.preventDefault();
  };
  host.ondragend = () => (drag = null);
  host.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const to = e.target.closest('[data-uid]')?.dataset.uid;
    if (!drag || !to || to === drag) return;
    const order = ordered(),
      nums = order.map((k) => c.entries[k]),
      idx = order.indexOf(to);
    order.splice(order.indexOf(drag), 1);
    order.splice(idx, 0, drag);
    order.forEach((uid, i) => (c.entries[uid] = nums[i]));
    drag = null;
    members();
  };
}
Object.assign(icons, {
  reels:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 3v18m9-18v18M3 8h4m10 0h4M3 16h4m10 0h4M8 12h8"/>',
  seasonCount: '<rect x="3" y="10" width="18" height="11" rx="2"/><path d="M5 6.5h14M8 3h8"/>',
  disk: '<path d="m3 13 3-8h12l3 8"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M6 16.5h.2m3 0H11"/>',
  genres: '<path d="m3 3 9 .2 9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.25"/>',
  world:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 9h18M3 15h18"/>',
  screenQuality: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8M6 11V8h3m9 3v3h-3"/>',
  languages: '<path d="M3 6h12M9 3v3M5 9c2 4 4 6 7 7M13 6c-1 6-5 10-10 12m10 3 4.5-11L22 21m-7-4h5"/>',
  watch: '<path d="M12 2a10 10 0 1 1-8 4M3 2v5h5"/><path d="m10 8 6 4-6 4z"/>',
});
function statsPage() {
  const titles = pool.filter((x) => statsTab === 'all' || isShow(x) === (statsTab === 'shows')),
    videos = titles.flatMap(leafs),
    shows = titles.filter(isShow),
    films = titles.filter((x) => !isShow(x)),
    localVideos = videos.filter((x) => x.file);
  const seconds = Math.floor(videos.reduce((a, x) => a + duration(x), 0)),
    days = Math.floor(seconds / 86400);
  const blocks = [
    [uiText('Filmy'), films.length],
    [uiText('Seriale'), shows.length],
    [uiText('Sezony'), shows.reduce((a, x) => a + x.seasons, 0)],
    [uiText('Odcinki'), videos.filter((x) => x.ep).length],
    [uiText('Kolekcje'), db.collections.filter((c) => titles.some((x) => positionOf(c, x))).length],
    localVideos.length
      ? [uiText('Na dysku'), formatBytes(localVideos.reduce((a, x) => a + x.file.Size, 0))]
      : [uiText('Tytuły'), titles.length],
    [
      uiText('Czas nagrań'),
      (days ? days + ' d ' : '') +
        Math.floor((seconds % 86400) / 3600) +
        ' h ' +
        Math.floor((seconds % 3600) / 60) +
        ' min',
    ],
  ];
  const metrics = [
    ['reels', 'orange'],
    ['shows', 'violet'],
    ['seasonCount', 'blue'],
    ['file', 'mint'],
    ['posters', 'rose'],
    [localVideos.length ? 'disk' : 'library', 'blue'],
    ['clock', 'orange'],
  ];
  const percent = (n, total) => (total ? (100 * n) / total : 0);
  const labelPct = (p) => (p > 0 && p < 1 ? '<1%' : p < 100 && p > 99 ? '>99%' : Math.round(p) + '%');
  function bars(title, arr, key, facet, symbol, tint) {
    const counts = new Map();
    for (const item of arr)
      for (const label of new Set(key(item).filter(Boolean))) counts.set(label, (counts.get(label) || 0) + 1);
    const rows = [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
    return `<section class="statPanel ${tint}"><h2>${icon(symbol)}${title}</h2><div class="distribution">${
      rows
        .map(([name, count]) => {
          const pct = percent(count, arr.length);
          return `<button data-facet="${facet}" data-value="${esc(name)}" title="${esc(term(name))} · ${count} ${uiText('z')} ${arr.length}"><span>${chartIcon(facet, name)}${esc(term(name))}</span><i aria-hidden="true"><em style="width:${pct}%"></em></i><b>${count}</b><small>${esc(labelPct(pct))}</small></button>`;
        })
        .join('') || `<p class="statEmpty">${uiText('Brak danych')}</p>`
    }</div></section>`;
  }
  const watch = ['seen', 'active', 'unseen'].map((key, i) => {
    const count = titles.filter((x) => statusOf(x) === key).length;
    return { key, count, pct: percent(count, titles.length), tint: ['mint', 'orange', 'slate'][i] };
  });
  return `<div class="statsPage">
    <div class="dashHead"><h1>${uiText('Statystyki')}</h1><span class="cinArt reel" aria-hidden="true"></span>${tabs({ all: uiText('Całość'), movies: uiText('Filmy'), shows: uiText('Seriale') }, statsTab, 'data-stat')}</div>
    <div class="statTotals">${blocks.map(([title, n], i) => `<div class="${metrics[i][1]}"><span>${icon(metrics[i][0])}${title}</span><strong>${n}</strong></div>`).join('')}</div>
    <section class="statPanel watchPanel">${watchRing(watch, titles.length)}<h2>${icon('watch')}${uiText('Postęp oglądania')}</h2>
    <div class="watchLegend">${watch.map((w) => `<button data-facet="state" data-value="${w.key}" class="${w.tint}"><i></i>${stateLabels[w.key]} <b>${w.count}</b><small>${esc(labelPct(w.pct))}</small></button>`).join('')}</div>
    <div class="watchTrack">${watch
      .filter((w) => w.count)
      .map(
        (w) =>
          `<button data-facet="state" data-value="${w.key}" class="${w.tint}" style="width:${w.pct}%" title="${stateLabels[w.key]} · ${w.count}" aria-label="${stateLabels[w.key]} · ${w.count}"></button>`,
      )
      .join('')}</div></section>
    <div class="statCharts">
    ${bars(uiText('Gatunki'), titles, genresOf, 'genre', 'genres', 'orange')}
    ${bars(uiText('Kraje produkcji'), titles, (x) => splitNames(x.country), 'country', 'world', 'violet')}
    ${bars(uiText('Jakość nagrań'), videos, (x) => [tech(x, 'quality') || 'Nieznana'], 'quality', 'screenQuality', 'mint')}
    ${bars(uiText('Wersje językowe'), videos, (x) => [x.audio, x.subs ? 'Napisy' : ''], 'version', 'languages', 'blue')}
    </div>
    <p class="statNote">${uiText('Kliknij pasek, aby zobaczyć tytuły. Jakość i wersje językowe liczymy dla filmów i poszczególnych odcinków. Jeden tytuł może należeć do kilku kategorii.')}${localVideos.length ? ` ${uiText('Rozmiar dotyczy tylko plików z dysku.')}` : ''}${db.demo ? ` ${uiText('Uwzględniono także przykłady.')}` : ''}${videos.some((x) => !duration(x)) ? ` ${uiText('Czas obejmuje tylko odczytane długości.')}` : ''}</p>
  </div>`;
}
Object.assign(extraActions, {
  example: (i) => {
    manage();
    let el = $('#groupForm [name=groupName]');
    el.value = [uiText('Uniwersum DC'), 'Harry Potter', 'Batman'][i];
    el.dispatchEvent(new Event('input', { bubbles: true }));
  },
  resumeGroup: (id) => {
    collection(id);
    const next = roots.find((m) => statusOf(m) !== 'seen');
    if (next) {
      pick(next);
      playMovie(next);
    }
  },
});
