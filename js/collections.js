'use strict';
Object.assign(icons, {
  tiles: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  stack: '<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  gem: '<path d="m12 2 9 10-9 10-9-10zM3 12h18"/>',
  spark: '<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/>',
  external: '<path d="M14 4h6v6M20 4 9 15M10 5H4v15h15v-6"/>',
});
const groupIcons = ['posters', 'orbit', 'stack', 'gem', 'spark', 'star', 'movies'];
const colors = ['#ffa66b', '#ac9bff', '#79b6ff', '#79dbc0', '#ffcb74', '#de92d4'];
let collectionId = '';
const activeCollection = () => db.collections.find((c) => c.id === collectionId);
const positionOf = (c, m) => c?.entries[m.uid] || 0;
const groupsOf = (m) => db.collections.filter((c) => positionOf(c, m));
const totalBytes = (m) => leafs(m).reduce((n, x) => n + displayBytes(x), 0);
const hasExtras = () => columns().some(([k]) => extraCols.some(([id]) => id === k));
const tableWidth = () =>
  hasExtras()
    ? columns().reduce(
        (n, [k]) =>
          n +
          (k === 'title'
            ? 248
            : ['cast', 'director', 'fileName', 'folder', 'originalTitle', 'group'].includes(k)
              ? 170
              : k === 'uid'
                ? 64
                : 105),
        40,
      )
    : Math.max(300, 719 - (9 - columns().length) * 58);
function scoreHint(m) {
  if (m.scoreSource === 'TMDB')
    return (
      'TMDB · ' +
      numericLabel(m.score) +
      ' / 10' +
      (m.votes ? ' · ' + Number(m.votes).toLocaleString(uiLocale()) + ` ${uiText('głosów')}` : '')
    );
  return (
    (m.scoreSource === 'Ręcznie'
      ? uiText('Ręcznie')
      : m.scoreSource || (!m.file ? uiText('Ocena demonstracyjna') : uiText('Ocena w katalogu'))) +
    ' · ' +
    numericLabel(m.score) +
    ' / 10'
  );
}
function extraCell(m, k) {
  if (k === 'group') {
    const gs = groupsOf(m);
    return gs.length
      ? `<div class="groupCell" title="${esc(gs.map((g) => g.name).join(' · '))}">${chip(gs[0])}${gs.length > 1 ? `<small>+${gs.length - 1}</small>` : ''}</div>`
      : '—';
  }
  if (k === 'bytes') {
    const n = totalBytes(m);
    return (
      '<span title="' +
      (m.file ? '' : 'Demo · ') +
      (m.children ? `${uiText('Łącznie ·')} ` : '') +
      n.toLocaleString(uiLocale()) +
      ' B">' +
      formatBytes(n) +
      '</span>'
    );
  }
  let v = value(m, k);
  if (k === 'language') v = term(v);
  if (k === 'aspect') v = numericLabel(v);
  return v ? '<span title="' + esc(v) + '">' + esc(v) + '</span>' : '—';
}
function validateCollections(state) {
  if (state.collections === undefined) return;
  const ids = new Set();
  for (let c of Array.isArray(state.collections) ? state.collections : [null]) {
    if (
      !c ||
      typeof c.id !== 'string' ||
      !/^[a-z0-9-]{1,60}$/i.test(c.id) ||
      ids.has(c.id) ||
      typeof c.name !== 'string' ||
      !c.name.trim() ||
      typeof c.tag !== 'string' ||
      !groupIcons.includes(c.symbol) ||
      !/^#[0-9a-f]{6}$/i.test(c.color) ||
      !c.entries ||
      typeof c.entries !== 'object' ||
      Array.isArray(c.entries) ||
      Object.entries(c.entries).some(
        ([uid, n]) => !/^D?\d{3,12}$/.test(uid) || !Number.isSafeInteger(n) || n <= 0,
      ) ||
      new Set(Object.values(c.entries)).size !== Object.keys(c.entries).length
    )
      throw Error(uiText('Nieprawidłowe dane kolekcji.'));
    ids.add(c.id);
  }
}
function cleanGroups() {
  const uids = new Set([...db.files, ...demos].map((x) => x.uid));
  for (let c of db.collections)
    for (let id of Object.keys(c.entries)) if (!uids.has(id)) delete c.entries[id];
}
function chip(c, m) {
  return `<button class="groupChip" style="--ink:${c.color}" data-act="collection:${c.id}" title="${esc(c.name)}">${icon(c.symbol)}${esc(c.tag || c.name)}${m ? ' · ' + positionOf(c, m) : ''}</button>`;
}
function groupBadge(m) {
  if (m.ep || m.season) return '';
  let c = activeCollection() || groupsOf(m)[0];
  return !c
    ? ''
    : collectionId
      ? `<b class="groupNumber" style="color:${c.color}">${positionOf(c, m)}</b>`
      : `<button class="tinyGroup" title="${esc(
          groupsOf(m)
            .map((g) => g.name)
            .join(' · '),
        )}" data-act="collection:${c.id}" style="color:${c.color}">${icon(c.symbol)}</button>`;
}
function posterGrid() {
  return (
    '<div class="posterGrid">' +
    roots
      .map((m) => {
        let src = img(m.poster),
          c = activeCollection(),
          p = mark(m)?.p;
        return `<article class="tile" data-id="${m.id}"><button class="pick" data-act="pick:${m.id}" aria-pressed="false" title="${esc([mainTitle(m), secondTitle(m)].filter(Boolean).join(' · '))}">
    <span class="tileArt ${isShow(m) ? 'tvCorner' : ''}">${src ? `<img loading="lazy" decoding="async" src="${src}" alt="">` : `<span class="blankArt">${esc(m.title)}</span>`}
    ${
      !c && groupsOf(m).length
        ? `<span class="groupMark" style="color:${groupsOf(m)[0].color}" title="${esc(
            groupsOf(m)
              .map((g) => g.name)
              .join(' · '),
          )}">${icon('posters')}</span>`
        : ''
    }
    ${c ? `<b style="color:${c.color}">${positionOf(c, m)}</b>` : ''}
    ${p ? `<i style="width:${Math.max(1, Math.min(100, p * 100))}%"></i>` : ''}</span>
    <strong>${esc(mainTitle(m))}</strong><small>${esc(m.year || '—')}${m.branches ? `<span>${m.seasons}S · ${m.children.length}E</span>` : ''}</small></button>${bookmark(m, 'tileBookmark')}</article>`;
      })
      .join('') +
    '</div>'
  );
}
function syncCollection() {
  const c = activeCollection();
  for (const b of document.querySelectorAll('.viewSwitch button'))
    b.setAttribute('aria-pressed', String(b.dataset.act === 'layout:' + db.layout));
  $('#collectionLine').innerHTML = c
    ? `<div class="inGroup" style="--ink:${c.color}">${collectionBanner(c)}${sort ? button('sequence', '', uiText('Przywróć kolejność'), 'textbtn', true) : ''}<span class="spacer"></span>${button('manage:' + c.id, 'edit', uiText('Edytuj kolejność'), 'textbtn')}${button('groups', 'close', uiText('Wróć do kolekcji'), 'textbtn')}</div>${groupNotes(c)}`
    : '';
}
function collection(id = '') {
  if (box.open) box.close();
  if (id) {
    go('start');
    expanded.clear();
  }
  collectionId = id;
  sort = id ? '' : db.sort || '';
  direction = id ? 1 : db.direction || 1;
  detail = null;
  update();
}
function groupList() {
  go('groups');
}
const nextNumber = (c) => Math.max(0, ...Object.values(c.entries)) + 1;
function numberConflict(c, n) {
  const uid = Object.keys(c.entries).find((k) => c.entries[k] === n),
    m = pool.find((x) => x.uid === uid);
  return !Number.isInteger(n) || n < 1 || n > 9999999
    ? uiText('Wpisz numer od 1 do 9999999.')
    : `${uiText('Pozycję')} ` +
        n +
        ` ${uiText('w „')}` +
        c.name +
        uiText('” zajmuje już „') +
        (m?.title || uid) +
        '”' +
        (m?.year ? ' (' + m.year + ')' : '') +
        '.';
}
function memberCover(m) {
  const src = img(m?.poster);
  return src
    ? '<img loading="lazy" src="' + src + '" alt="">'
    : '<span class="noThumb">' + icon('pic') + '</span>';
}
function manage(id, suggest) {
  const existing = db.collections.find((g) => g.id === id);
  const c = structuredClone(
    existing || {
      id: crypto.randomUUID(),
      symbol: 'posters',
      color: colors[db.collections.length % colors.length],
      name: '',
      tag: '',
      entries: {},
    },
  );
  if (suggest) {
    c.name = suggest.name;
    for (const m of suggest.items) if (!positionOf(c, m)) c.entries[m.uid] = nextNumber(c);
  }
  const titles = new Map(pool.map((m) => [m.uid, m]));
  const folders = unique(
    db.files
      .flatMap((m) => m.folder?.split('/') || [])
      .filter(
        (s) =>
          s &&
          !/^\.?(filmy|seriale|movies|series|sezon[ ._-]*\d+|season[ ._-]*\d+|s\d+)$/i.test(s) &&
          !/[[(](19|20)\d\d[)\]]/.test(s),
      ),
  );
  modal(`<div class="inside manager"><h2>${existing ? uiText('Edytuj kolekcję') : uiText('Nowa kolekcja')}</h2>
  <form id="groupForm"><section class="groupLeft"><h3>${icon('posters')} ${uiText('Dane kolekcji')}</h3><div class="groupNames">${field('groupName', uiText('Nazwa'), c.name, `required placeholder="${uiText('np. Uniwersum DC')}"`)}${field('tag', uiText('Skrót'), c.tag, 'placeholder="DC"')}</div>
  <div id="groupPreview"></div><div class="groupStyle">
  <div>${colors.map((v) => `<button type="button" data-color="${v}" style="--dot:${v}" aria-label="${uiText('Kolor')} ${v}"></button>`).join('')}<input type="color" aria-label="${uiText('Własny kolor')}" value="${c.color}"></div></div>
  ${folders.length ? selectField('fromFolder', uiText('Dodaj tytuły z folderu'), '', samePairs(folders), uiText('Wybierz folder…')) : ''}
  <details class="fold noteEdit" ${c.note ? 'open' : ''}><summary>${uiText('Notatki')}</summary><textarea name="note" maxlength="16000" rows="3" placeholder="${uiText('[ ] Znaleźć wydanie 4K&#10;Wklej link albo dopisz własną uwagę')}">${esc(c.note)}</textarea><button type="button" class="textbtn" id="addCheck">${uiText('+ Pole do odhaczania')}</button></details>
  </section><section class="groupRight"><h3>${lc('list-ordered')} ${uiText('Kolejność oglądania')} <b id="groupCount"></b></h3><div id="members"></div>
  <input type="search" id="memberSearch" placeholder="${uiText('Wyszukaj tytuł lub ID do dodania')}" aria-label="${uiText('Wyszukaj tytuł do dodania')}">
  <div id="candidates"></div></section><p class="error" role="alert"></p>
  <div class="actions">${existing ? `<button type="button" id="deleteGroup" class="btn" title="${uiText('Usuń kolekcję')}">` + icon('remove') + ` ${uiText('Usuń kolekcję')}</button>` : ''}<button type="button" data-act="groups" class="btn">${uiText('Anuluj')}</button><button type="submit" class="btn primary">${uiText('Zapisz')}</button></div></form></div>`);
  const form = $('#groupForm'),
    f = form.elements;
  f.tag.maxLength = 10;
  f.groupName.maxLength = 70;
  function paint() {
    form.style.setProperty('--ink', c.color);
    for (let b of form.querySelectorAll('[data-color]'))
      b.classList.toggle('chosen', b.dataset.color === c.color);
    form.querySelector('[type=color]').value = c.color;
  }
  form.querySelector('[type=color]').oninput = (e) => {
    c.color = e.target.value;
    paint();
  };
  paint();
  function candidates() {
    let search = norm($('#memberSearch').value);
    $('#candidates').innerHTML =
      pool
        .filter(
          (m) =>
            !positionOf(c, m) && norm(m.uid + ' ' + m.title + ' ' + (m.originalTitle || '')).includes(search),
        )

        .map(
          (m) =>
            `<button type="button" data-add="${m.uid}">${memberCover(m)}<strong>${esc(m.title)}</strong><small>${esc(m.year)} · ${m.uid}</small>${icon('plus')}</button>`,
        )
        .join('') || `<p class="hint">${uiText('Brak pasujących tytułów.')}</p>`;
  }
  const ordered = () => Object.keys(c.entries).sort((a, b) => c.entries[a] - c.entries[b]);
  function members() {
    $('#groupCount').textContent = ordered().length;
    $('#members').innerHTML =
      ordered()
        .map((uid, i, arr) => {
          const m = titles.get(uid);
          return `<div draggable="true" data-uid="${uid}"><span class="dragHandle" title="${uiText('Przeciągnij')}">⠿</span><input type="number" aria-label="${uiText('Pozycja')} ${uid}" value="${c.entries[uid]}" min="1" max="9999999" required>${memberCover(m)}<strong>${esc(m?.title || uid)}</strong><small>${esc(m?.year)}</small>${['up', 'down', 'close'].map((k, j) => `<button type="button" title="${[uiText('Przenieś wyżej'), uiText('Przenieś niżej'), uiText('Odłącz')][j]}" data-shift="${j - 1}" ${(j === 0 && !i) || (j === 1 && i === arr.length - 1) ? 'disabled' : ''}>${icon(k)}</button>`).join('')}</div>`;
        })
        .join('') || `<p class="hint">${uiText('Dodaj tytuły poniżej. Numer możesz wpisać ręcznie.')}</p>`;
    candidates();
  }
  $('#members').oninput = (e) => {
    if (e.target.type === 'number')
      c.entries[e.target.closest('[data-uid]').dataset.uid] = Number(e.target.value);
  };
  $('#memberSearch').oninput = candidates;
  $('#memberSearch').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('#candidates button')?.click();
    }
  };
  if (f.fromFolder)
    f.fromFolder.onchange = () => {
      if (!f.fromFolder.value) return;
      if (!f.groupName.value) f.groupName.value = f.fromFolder.value.replace(/^\./, '');
      for (let m of pool)
        if (!positionOf(c, m) && leafs(m).some((x) => x.folder?.split('/').includes(f.fromFolder.value)))
          c.entries[m.uid] = nextNumber(c);
      members();
    };
  members();
  enhanceGroup(c, form, ordered, members, paint);
  form.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.color) {
      c.color = d.color;
      paint();
    }
    if (d.add) {
      c.entries[d.add] = nextNumber(c);
      members();
      $('#members').scrollTop = 1e7;
    }
    if (d.shift !== undefined) {
      let uid = b.closest('[data-uid]').dataset.uid,
        arr = ordered(),
        other = arr[arr.indexOf(uid) + (+d.shift === -1 ? -1 : 1)];
      if (d.shift === '1') delete c.entries[uid];
      else if (other) [c.entries[uid], c.entries[other]] = [c.entries[other], c.entries[uid]];
      members();
    }
  };
  if (existing)
    $('#deleteGroup').onclick = () => {
      if (
        !confirm(uiText('Usunąć kolekcję „') + c.name + uiText('”? Wszystkie tytuły pozostaną w bibliotece.'))
      )
        return;
      db.collections = db.collections.filter((g) => g.id !== id);
      if (collectionId === id) collectionId = '';
      save();
      update();
      groupList();
    };
  form.onsubmit = (e) => {
    e.preventDefault();
    c.name = f.groupName.value.trim();
    c.tag = f.tag.value.trim();
    c.note = f.note.value.trim();
    if (!c.name || db.collections.some((g) => g.id !== id && norm(g.name) === norm(c.name)))
      return ($('.manager .error').textContent = uiText('Wpisz unikalną nazwę.'));
    if (new Set(Object.values(c.entries)).size !== Object.keys(c.entries).length)
      return ($('.manager .error').textContent = numberConflict(
        c,
        Object.values(c.entries).find((v, i, a) => a.indexOf(v) !== i),
      ));
    if (existing) Object.assign(existing, c);
    else db.collections.push(c);
    save();
    collection(c.id);
  };
}
Object.assign(extraActions, {
  groups: groupList,
  manage: (id) => manage(id),
  collection,
  sequence: () => {
    sort = '';
    update();
  },
  layout: (id) => {
    if (db.layout === id) return;
    db.layout = id;
    save();
    update();
    if (opened && detail) pick(detail);
  },
  copyFolder: async () => {
    let path = target(detail).folder;
    if (!path) return toast(uiText('Dodaj pliki przez „Wybierz folder”, aby zapamiętać ścieżkę.'));
    const prefix = !desktop && db.folderBase ? db.folderBase.replace(/[\\/]+$/, '') + '\\' : '';
    await navigator.clipboard.writeText(prefix + path.replaceAll('/', '\\'));
    toast(
      prefix || desktop
        ? uiText('Skopiowano ścieżkę do Eksploratora')
        : uiText('Skopiowano względną ścieżkę folderu'),
    );
  },
});
