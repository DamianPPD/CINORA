'use strict';
const fwLink = (v, title) => {
  try {
    let u = new URL(v);
    if (u.protocol === 'https:' && ['www.filmweb.pl', 'filmweb.pl'].includes(u.hostname)) return u.href;
  } catch {}
  return 'https://www.filmweb.pl/search?q=' + encodeURIComponent(title);
};
const fwButton = (m) =>
  `<a class="fwLink" href="${esc(fwLink(m.filmweb, m.title))}" target="_blank" rel="noopener noreferrer">Filmweb ${icon('external')}</a>`;
function edit(initial) {
  const m = detail,
    t = target(m),
    root = rootOf(m),
    s = m.season,
    ep = m.ep,
    branch = !!m.children;
  let draft = {
    people: root.people || [],
    poster: root.poster,
    art: root.art,
    tmdb: root.tmdb,
    scoreSource: root.scoreSource,
    votes: root.votes,
    score: root.score,
    episodes: new Map(),
    replace: false,
  };
  const sectionName = s ? `${uiText('Sezon')} ` + Number(s) : ep ? ep : '';
  const sections = { info: uiText('Dane'), production: uiText('Produkcja'), sets: uiText('Kolekcje') };
  if (sectionName) sections.info = sectionName;
  let memberships = structuredClone(db.collections);
  const title = s
    ? uiText('Edytuj sezon')
    : ep
      ? uiText('Edytuj odcinek')
      : branch
        ? uiText('Edytuj serial')
        : uiText('Edytuj film');
  const perEpisode = !branch
    ? `<div id="epFields"><div class="pair">${field('s', uiText('Sezon'), ep ? Number(ep.slice(1, 3)) : 1, 'type=number min=0 max=99 required')}${field('e', uiText('Odcinek'), ep ? Number(ep.slice(4)) : 1, 'type=number min=1 max=999 required')}</div>${field('name', uiText('Tytuł odcinka'), m.name)}${area('episodeDesc', uiText('Opis odcinka'), m.episodeDesc)}</div>`
    : '';
  modal(`<div class="inside editor"><h2>${title}</h2>${editFile(t)}<form id="editForm" novalidate>
  <div class="editLayout"><div class="artTools"><div id="coverPreview"></div>
  <button type="button" class="btn" id="chooseCover">${icon('pic')} ${uiText('Zmień okładkę')}</button>
  <button type="button" id="chooseArt" class="backdropPreview"></button>
  <button type="button" class="textbtn" id="clearArt">${uiText('Usuń tło')}</button>
  </div><div class="editMain">${tabs(sections, 'info', 'data-tab')}
  <div class="editBody">
    <section data-section="info">
    <div class="titleFields">${field('title', uiText('Tytuł polski'), m.title, 'required')}
    ${typeChoice(m)}<button type="button" class="btn" id="fetchMeta">${icon('search')} ${uiText('Pobierz dane')}</button></div>
    ${s ? area('seasonDesc', uiText('Opis sezonu'), m.seasonDesc) : ''}${perEpisode}
    <div id="mainFields">${field('originalTitle', uiText('Tytuł oryginalny'), m.originalTitle)}
    <div class="pair">${field('year', uiText('Rok'), m.year, 'inputmode=numeric')}${field('score', uiText('Ocena / 10'), m.score, 'inputmode=decimal')}</div>
    ${choiceWidget('genre', uiText('Gatunki'))}
    ${area('desc', isShow(m) ? uiText('Opis serialu') : uiText('Opis filmu'), m.desc)}</div></section>
    <section data-section="production" hidden>
      <div class="pair">${field('director', isShow(m) ? uiText('Twórcy / reżyseria') : uiText('Reżyseria'), m.director)}${field('writer', uiText('Scenariusz'), m.writer)}</div>
      <label>${uiText('Obsada')}<textarea rows="2" name="cast" placeholder="${uiText('Nazwiska oddziel przecinkiem')}">${esc(m.cast)}</textarea></label>${field('studio', 'Studio', m.studio)}
      <div class="pair">${choiceWidget('country', uiText('Kraj produkcji'))}${choiceWidget('language', uiText('Język oryginalny'))}</div>
      <div class="pair">${selectField('audio', uiText('Ścieżka audio'), t.audio, samePairs(db.dict.audio, term), uiText('Nie podano'))}<label class="withSub"><input name="subs" type="checkbox" class="switch" ${t.subs ? 'checked' : ''}>${uiText('Napisy')}</label></div>
      ${branch ? check('allAudio', `${uiText('Zastosuj wersję do wszystkich odcinków')} ` + (s ? uiText('sezonu') : uiText('serialu')), false) : ''}
      ${sectionName ? `<p class="hint">${uiText('Dane produkcji i grafiki dotyczą całego serialu.')}</p>` : ''}</section>
    <section data-section="sets" hidden><h4>${uiText('Przypisz do kolekcji')}</h4><p class="hint">${uiText('Każda kolekcja ma własną numerację. Wpisz pozycję tytułu w kolejności oglądania.')}</p>
      <div class="newGroup findSet"><input type="search" id="findSet" placeholder="${uiText('Szukaj kolekcji…')}" aria-label="${uiText('Wyszukaj kolekcję')}"><button type="button" class="btn" aria-pressed="false" id="onlyJoined">${uiText('Przypisane')}</button></div><div id="memberships"></div><h4>${uiText('Utwórz nową kolekcję')}</h4><div class="newGroup"><input id="newName" maxlength="70" placeholder="${uiText('Nowa kolekcja, np. Uniwersum DC')}"><button type="button" id="newSet" class="btn">${icon('plus')} ${uiText('Utwórz')}</button></div></section>
    <section data-section="online" hidden>
      <div class="sourceRow"><button class="btn" type="button" id="backData">${uiText('‹ Wróć do edycji')}</button><span>${uiText('Źródło · TMDB')}</span></div><div class="newGroup"><input id="lookup" value="${esc(m.title)}" aria-label="${uiText('Szukany tytuł')}"><button type="button" class="btn" id="lookupBtn">${icon('search')} ${uiText('Szukaj')}</button></div>
      <div id="found"></div>
    </section>
  </div></div></div>
  <div class="importFooter" hidden></div><div class="editFooter"><small id="sourceName" title="${uiText('Źródło metadanych')}">${esc(sourceLabel(m))}</small><span role="status" id="editMessage"></span><button type="button" class="btn" data-act="close">${uiText('Anuluj')}</button><button type="submit" class="btn primary">${icon('save')} ${uiText('Zapisz')}</button></div>
  </form></div>`);
  const form = $('#editForm'),
    f = form.elements;
  const locationText = form.querySelector('.location span');
  if (locationText) locationText.scrollLeft = locationText.scrollWidth;
  const selected = setupChoices(form, m);
  constrainNumbers(form);
  const say = (msg) => {
    if (form.isConnected) $('#editMessage').textContent = msg;
  };
  const part = (k) => {
    for (const b of form.querySelectorAll('[data-tab]'))
      b.setAttribute('aria-pressed', String(b.dataset.tab === k));
    for (const x of form.querySelectorAll('[data-section]')) x.hidden = x.dataset.section !== k;
    form.dataset.step = k;
    drawCover();
    $('.importFooter').hidden = k !== 'online' || !$('#applyMeta');
    $('.editBody').scrollTop = 0;
    say('');
  };
  for (const b of form.querySelectorAll('[data-tab]')) b.onclick = () => part(b.dataset.tab);
  const isEpisode = () => !branch && (f.kind ? f.kind.value === 'show' : !!ep);
  const sync = () => {
    if (!branch) $('#epFields').hidden = !isEpisode();
    $('#mainFields').hidden = !!s || isEpisode();
    f.title.readOnly = !!s || (!!ep && !m.file);
    if (ep && !isEpisode()) f.title.readOnly = false;
  };
  if (f.kind) f.kind.onchange = sync;
  sync();
  function drawCover() {
    const src = img(draft.poster),
      art = img(draft.art);
    $('#coverPreview').innerHTML = src
      ? `<img alt="${uiText('Okładka')}" src="${src}"><button type="button" title="${uiText('Usuń okładkę')}" class="icon">${icon('close')}</button>`
      : icon('pic');
    if (src)
      $('#coverPreview button').onclick = () => {
        draft.poster = '';
        drawCover();
      };
    $('#chooseArt').innerHTML =
      (art ? '<img alt="" src="' + art + '">' : '') +
      '<span>' +
      (art ? uiText('Zmień tło') : uiText('Dodaj tło')) +
      '</span>';
    $('#clearArt').hidden = !art;
  }
  drawCover();
  let pending = false;
  async function loadImage(k) {
    if (pending) return;
    const [file] = await choose('#poster');
    if (!file || !form.isConnected) return;
    pending = true;
    try {
      draft[k] = await putPicture(file);
      if (form.isConnected) drawCover();
    } catch (e) {
      say(e.message);
    } finally {
      pending = false;
    }
  }
  $('#chooseCover').onclick = () => loadImage('poster');
  $('#chooseArt').onclick = () => loadImage('art');
  $('#clearArt').onclick = () => {
    draft.art = '';
    drawCover();
  };
  function filterGroups() {
    let count = 0;
    const search = norm($('#findSet').value);
    const joined = $('#onlyJoined').getAttribute('aria-pressed') === 'true';
    for (const row of form.querySelectorAll('#memberships>div')) {
      const checked = row.querySelector('[data-index]').checked;
      row.hidden = (joined && !checked) || !norm(row.textContent).includes(search);
      if (checked) count++;
    }
    $('#onlyJoined').textContent = `${uiText('Przypisane ·')} ` + count;
  }
  $('#findSet').oninput = filterGroups;
  $('#onlyJoined').onclick = (e) => {
    let b = e.currentTarget;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    filterGroups();
  };
  function drawGroups() {
    $('#memberships').innerHTML = memberships
      .map(
        (c, i) =>
          `<div style="--ink:${c.color}"><label><input type="checkbox" data-index="${i}" ${positionOf(c, m) ? 'checked' : ''}>${icon(c.symbol)}${esc(c.name)}</label><small>${uiText('Pozycja')}</small><input type="number" aria-label="${uiText('Numer w kolekcji')}" value="${positionOf(c, m) || nextNumber(c)}" min="1" max="9999999" ${positionOf(c, m) ? '' : 'disabled'}></div>`,
      )
      .join('');
    filterGroups();
    for (let b of form.querySelectorAll('[data-index]'))
      b.onchange = () => {
        b.closest('div').querySelector('[type=number]').disabled = !b.checked;
        filterGroups();
      };
  }
  const collect = () => {
    for (let b of form.querySelectorAll('[data-index]')) {
      let c = memberships[b.dataset.index],
        n = b.closest('div').querySelector('[type=number]');
      delete c.entries[m.uid];
      if (!b.checked) continue;
      if (!n.value || !n.checkValidity() || Object.values(c.entries).includes(+n.value)) {
        part('sets');
        say(numberConflict(c, +n.value));
        $('#findSet').value = '';
        filterGroups();
        n.focus();
        return false;
      }
      c.entries[m.uid] = +n.value;
    }
    return true;
  };
  drawGroups();
  $('#newSet').onclick = () => {
    const name = $('#newName').value.trim();
    if (!name || memberships.some((c) => norm(c.name) === norm(name)))
      return say(uiText('Wpisz unikalną nazwę.'));
    if (!collect()) return;
    memberships.push({
      id: crypto.randomUUID(),
      name,
      tag: '',
      symbol: 'posters',
      color: colors[memberships.length % colors.length],
      entries: { [m.uid]: 1 },
    });
    $('#newName').value = '';
    $('#findSet').value = '';
    drawGroups();
    $('#memberships>div:last-child input[type=number]').focus();
    say('');
  };
  $('#backData').onclick = () => part('info');
  $('#fetchMeta').onclick = () => {
    if (!token) return say(uiText('Zapisz zmiany, a następnie dodaj token TMDB w Ustawieniach → Metadane.'));
    const name = f.title.value.trim() || f.originalTitle.value.trim();
    if (!name) return say(uiText('Najpierw podaj tytuł.'));
    $('#lookup').value = name;
    part('online');
    $('#lookupBtn').click();
  };
  form.onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) {
      e.preventDefault();
      if (e.target.closest('[data-section=online]')) $('#lookupBtn').click();
      if (e.target.id === 'newName') $('#newSet').click();
    }
  };
  const lookup = async (fn) => {
    if (pending) return;
    pending = true;
    say(uiText('Pobieranie…'));
    form.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch (err) {
      say(
        err instanceof TypeError ? uiText('Nie udało się połączyć z TMDB. Sprawdź połączenie.') : err.message,
      );
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
    }
  };
  $('#lookupBtn').onclick = () =>
    lookup(async () => {
      if (!token) return say(uiText('Wklej token odczytu TMDB.'));
      const query = $('#lookup').value.trim();
      if (!query) return say(uiText('Podaj tytuł.'));
      const kind = branch || isEpisode() ? 'tv' : 'movie';
      let out = $('#found');
      drawCover();
      out.innerHTML = '';
      $('.importFooter').hidden = true;
      $('.importFooter').replaceChildren();
      const year = f.year.value;
      let r = await tm('search/' + kind, {
        query,
        ...(year ? { [kind === 'tv' ? 'first_air_date_year' : 'primary_release_year']: year } : {}),
      });
      if (!r.results.length && year) r = await tm('search/' + kind, { query });
      if (!form.isConnected) return;
      say('');
      out.innerHTML =
        r.results
          .slice(0, 12)
          .map(
            (x) =>
              `<button type="button" class="match">${picture(x.poster_path) ? `<img src="${picture(x.poster_path)}" alt="">` : icon('pic')}<span>${esc(x.title || x.name)}<small>${esc((x.release_date || x.first_air_date || '').slice(0, 4))} · ${esc(x.original_title || x.original_name)}</small></span></button>`,
          )
          .join('') || uiText('Brak wyników. Spróbuj podać oryginalny tytuł.');
      out.querySelectorAll('button').forEach(
        (b, i) =>
          (b.onclick = () =>
            lookup(async () => {
              let id = r.results[i].id;
              const result = await metadataDetails(kind, id);
              if (!form.isConnected || !result) return;
              const { data, posters, background } = result;
              say('');
              let selected = 0;
              $('.editBody').scrollTop = 0;
              out.innerHTML = `<h3>${esc(data.title)}</h3><p class="hint">${esc([data.year, data.genre, data.country, data.score ? '★ ' + data.score : ''].filter(Boolean).join(' · '))}</p>${data.desc ? `<details class="metaOverview"><summary>${uiText('Opis filmu lub serialu')}</summary><p>` + esc(data.desc) + '</p></details>' : `<p>${uiText('Brak opisu')}</p>`}
      <div class="covers">${posters.map((p, j) => `<button type="button" class="${j ? '' : 'on'}"><img src="${picture(p, 'w185')}" alt="${uiText('Plakat')} ${j + 1}"></button>`).join('')}</div>
      `;
              $('.importFooter').hidden = form.dataset.step !== 'online';
              $('.importFooter').innerHTML =
                `<div class="importData"><strong>${uiText('Co pobrać z TMDB?')}</strong><div class="checks">${check('replace', uiText('Zastąp wypełnione pola'), false)}${posters.length ? check('getCover', uiText('Użyj wybranej okładki'), true) : ''}
      ${background ? check('getArt', uiText('Pobierz tło'), !draft.art) : ''}${data.score ? check('getRating', `${uiText('Ocena TMDB ·')} ` + data.score, true) : ''}
      ${root.branches ? check('getEpisodes', uiText('Pobierz opisy sezonów i odcinków'), true) : ''}
      </div></div><div class="importActions"><button type="button" id="cancelImport" class="btn">${uiText('Anuluj pobieranie')}</button><button type="button" id="applyMeta" class="btn primary">${uiText('Zastosuj dane TMDB')}</button></div>`;
              $('#cancelImport').onclick = () => part('info');
              const covers = out.querySelectorAll('.covers button');
              const showPoster = () => {
                if (form.dataset.step !== 'online') return;
                if (!$('#getCover')?.checked) return drawCover();
                $('#coverPreview').innerHTML =
                  `<img alt="${uiText('Wybrana okładka z TMDB')}" src="` + picture(posters[selected]) + '">';
              };
              if (covers.length) {
                $('#getCover').onchange = showPoster;
                showPoster();
              }
              covers.forEach(
                (v, j) =>
                  (v.onclick = () => {
                    covers[selected].classList.remove('on');
                    selected = j;
                    v.classList.add('on');
                    $('#getCover').checked = true;
                    showPoster();
                  }),
              );
              $('#applyMeta').onclick = () =>
                lookup(async () => {
                  const replace = $('#replace').checked,
                    wantRating = $('#getRating')?.checked,
                    wantEpisodes = $('#getEpisodes')?.checked,
                    cover = $('#getCover')?.checked,
                    art = $('#getArt')?.checked;
                  let missed = 0,
                    updates = new Map();
                  if (wantEpisodes)
                    for (const season of root.branches) {
                      if (!form.isConnected) return;
                      try {
                        let info = await tm('tv/' + id + '/season/' + Number(season.season));
                        for (let x of info.episodes)
                          updates.set(epCode(season.season, x.episode_number), {
                            name: x.name,
                            episodeDesc: x.overview,
                            seasonDesc: info.overview,
                          });
                      } catch {
                        missed++;
                      }
                    }
                  if (cover)
                    try {
                      draft.poster = await cachePic(posters[selected], 'w500');
                    } catch {
                      missed++;
                    }
                  if (art)
                    try {
                      draft.art = await cachePic(background, 'w780');
                    } catch {
                      missed++;
                    }
                  if (!form.isConnected) return;
                  draft.episodes = updates;
                  draft.replace = replace;
                  draft.tmdb = data.tmdb;
                  draft.people = data.people;
                  for (const node of form.querySelectorAll('[data-dict]')) {
                    let k = node.dataset.dict;
                    node.fill(k === 'genre' ? data.genres : splitNames(data[k]), replace);
                  }
                  if (wantRating)
                    Object.assign(draft, { scoreSource: 'TMDB', votes: data.votes, score: data.score });
                  for (let [k, v] of Object.entries({ ...data, ...updates.get(t.ep) })) {
                    let el = f.namedItem(k);
                    if (!el || !v || (k === 'score' && !wantRating)) continue;
                    if (k === 'title' && sectionName) continue;
                    if (replace || !el.value || k === 'score') el.value = v;
                  }
                  drawCover();
                  $('#sourceName').textContent = sourceLabel(draft);
                  part('info');
                  say(
                    missed
                      ? uiText('Część danych jest niedostępna. Sprawdź zmiany.')
                      : uiText('Dane z TMDB w formularzu. Sprawdź i zapisz.'),
                  );
                });
            })),
      );
    });
  form.onsubmit = (e) => {
    e.preventDefault();
    if (pending) return say(uiText('Poczekaj na zakończenie pobierania.'));
    if (form.dataset.step === 'online') {
      if ($('#applyMeta')) $('#applyMeta').click();
      return;
    }
    let data = Object.fromEntries(new FormData(form));
    for (let k in data) data[k] = data[k].trim();
    data.score = data.score.replace('.', ',');
    if (
      !data.title ||
      (data.year && (!/^\d{4}$/.test(data.year) || +data.year < 1888 || +data.year > 2100)) ||
      (data.score && !/^(?:[0-9](?:,[0-9])?|10(?:,0)?)$/.test(data.score))
    ) {
      part('info');
      return say(uiText('Sprawdź tytuł, rok i ocenę od 0 do 10.'));
    }
    for (let k in selected) writeDict(data, k, selected[k]);
    data.people = draft.people.filter((p) => splitNames(data.cast + ', ' + data.director).includes(p.name));
    if (!collect()) return;
    let oldUid = m.uid,
      scope = leafs(root),
      oldKey = root.key;
    if (isEpisode()) {
      if (!f.s.checkValidity() || !f.e.checkValidity() || Number(f.e.value) < 1) {
        part('info');
        return say(uiText('Sprawdź numer sezonu i odcinka.'));
      }
      let code = epCode(data.s, data.e);
      let siblings = m.file ? db.files : demos;
      let p =
        ep && data.title === m.title
          ? m
          : siblings.find(
              (x) =>
                x.ep &&
                slug(x.title) === slug(data.title) &&
                (!data.year || !x.year || String(x.year) === data.year),
            );
      if (
        p &&
        siblings.some((x) => x !== m && x.uid === p.uid && x.ep === code) &&
        !confirm(`${uiText('W serialu jest już')} ` + code + uiText('. Zachować oba nagrania?'))
      )
        return;
      if (p && p !== m && p.uid !== m.uid) {
        if (!confirm(uiText('Dołączyć odcinek do serialu „') + p.title + uiText('” i użyć jego danych?')))
          return;
        inherit(m, p);
        scope = [];
      } else if (ep && data.title !== m.title) {
        if (
          !confirm(
            uiText('Przenieść ten odcinek do osobnego serialu „') +
              data.title +
              uiText('”? Nazwę całego serialu zmienisz z poziomu jego głównego wpisu.'),
          )
        )
          return;
        m.uid = numberText(db.nextID++);
        scope = [m];
      }
      if (!ep || oldUid !== m.uid || code.slice(0, 3) !== m.ep.slice(0, 3))
        m.seasonDesc =
          siblings.find((x) => x !== m && x.uid === m.uid && x.ep.slice(0, 3) === code.slice(0, 3))
            ?.seasonDesc || '';
      Object.assign(m, { ep: code, name: data.name, episodeDesc: data.episodeDesc, kind: 'show' });
      expanded.add('g' + m.uid);
      expanded.add('g' + m.uid + 's' + code.slice(1, 3));
    } else if (!branch && ep) {
      m.uid = numberText(db.nextID++);
      m.kind = 'movie';
      m.ep = '';
      m.name = '';
      scope = [m];
    }
    if (f.kind)
      m.mediaType =
        f.kind.value.startsWith('type:') && f.kind.value !== 'type:Film' ? f.kind.value.slice(5) : '';
    if (oldUid !== m.uid) {
      for (const c of memberships) {
        if (!c.entries[m.uid] && c.entries[oldUid]) c.entries[m.uid] = nextNumber(c);
        if (!db.files.some((x) => x.uid === oldUid)) delete c.entries[oldUid];
      }
    }
    if (!branch && (!!ep !== isEpisode() || oldUid !== m.uid) && db.list.includes(oldKey)) {
      const newKey = isEpisode() ? 'g' + m.uid : m.key;
      if (!ep || !db.files.some((x) => x.uid === oldUid)) db.list = db.list.filter((k) => k !== oldKey);
      if (!db.list.includes(newKey)) db.list.push(newKey);
    }
    Object.assign(data, {
      poster: draft.poster,
      art: draft.art,
      tmdb: draft.tmdb,
      scoreSource: data.score === String(draft.score || '') ? draft.scoreSource : 'Ręcznie',
      votes: data.score === String(draft.score || '') ? draft.votes : 0,
    });
    const posterChanged = draft.poster !== t.poster;
    for (const x of scope) {
      for (const k of common) if (k in data) x[k] = data[k];
      for (const [k, v] of Object.entries(draft.episodes.get(x.ep) || {}))
        if (v && (draft.replace || !x[k])) x[k] = v;
      if (s && x.ep.slice(1, 3) === s) x.seasonDesc = data.seasonDesc;
      if (x === m && isEpisode()) {
        x.name = data.name;
        x.episodeDesc = data.episodeDesc;
      }
    }
    if (!branch || $('#allAudio').checked)
      for (const x of leafs(m)) {
        x.audio = data.audio;
        x.subs = f.subs.checked;
      }
    for (let k in selected) db.dict[k] = unique([...db.dict[k], ...selected[k]]);
    db.collections = memberships;
    box.close();
    save();
    update(true);
    toast(uiText('Zapisano dane'));
    if (t.file && posterChanged) exportCover(t, true);
  };
  part('info');
  if (initial === 'online') $('#fetchMeta').click();
}
extraActions.meta = () => edit('online');
extraActions.cover = () => {
  edit();
  $('#chooseCover').click();
};
