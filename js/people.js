'use strict';
let descriptionObserver;
function setupDescriptions() {
  descriptionObserver?.disconnect();
  const nodes = $('#pane').querySelectorAll('.story p,.epSynopsis,.narrative .fold p');
  const refresh = () => {
    for (const p of nodes) {
      const b = p.nextElementSibling;
      if (p.classList.contains('shortText')) b.hidden = p.scrollHeight <= p.clientHeight + 1;
    }
  };
  for (let p of nodes) {
    p.classList.add('shortText');
    const b = document.createElement('button');
    b.className = 'textbtn moreText';
    b.textContent = uiText('Rozwiń opis');
    b.setAttribute('aria-expanded', 'false');
    b.onclick = () => {
      const short = p.classList.toggle('shortText');
      b.textContent = short ? uiText('Rozwiń opis') : uiText('Zwiń opis');
      b.setAttribute('aria-expanded', String(!short));
      refresh();
    };
    p.after(b);
  }
  descriptionObserver = new ResizeObserver(() =>
    requestAnimationFrame(() => {
      if (nodes[0]?.isConnected) refresh();
    }),
  );
  for (const p of nodes) descriptionObserver.observe(p);
  refresh();
}
function personLine(m, k, label) {
  const arr = splitNames(m[k]);
  if (!arr.length) return line(label, '—');
  const render = (name, i) => `<button data-act="person:${k}.${i}">${esc(name)}</button>`;
  const max = k === 'cast' ? 4 : 2;
  const first = arr.slice(0, max).map(render).join(', ');
  return `<div><dt>${label}</dt><dd class="people"><span class="shortNames">${first}</span>${
    arr.length > max
      ? `<details class="moreNames"><summary title="${uiText('Pokaż pozostałe osoby')}"><span>+${arr.length - max}</span><b>${uiText('Zwiń')}</b></summary>${arr
          .slice(max)
          .map((v, i) => render(v, i + max))
          .join(', ')}</details>`
      : ''
  }</dd></div>`;
}
function personCard(key) {
  const [k, i] = key.split('.'),
    name = splitNames(detail[k])[i];
  if (!name) return;
  const person = detail.people?.find((p) => p.name === name);
  const titles = pool.filter(
    (x) =>
      ['cast', 'director'].some((f) => splitNames(x[f]).some((n) => norm(n) === norm(name))) &&
      (!person || !x.people?.some((p) => p.name === name && p.id !== person.id)),
  );
  modal(`<div class="inside actor"><div class="actorHead"><div id="portrait">${esc(
    name
      .split(' ')
      .map((x) => x[0])
      .slice(0, 2)
      .join(''),
  )}</div><div><h2>${esc(name)}</h2><p id="born">${k === 'director' ? uiText('Reżyseria') : uiText('Obsada')}</p><div id="personMeta">${token ? `<button id="bio" class="textbtn">${uiText('Pobierz profil i filmografię')}</button>` : uiText('Profil online wymaga tokenu w ustawieniach.')}</div></div></div>
 <div id="life"></div><h3>${uiText('W mojej bibliotece ·')} ${titles.length}</h3>
 <div class="actorTitles">${titles.map((m) => `<button data-act="showRecord:${m.id}">${img(m.poster) ? `<img src="${img(m.poster)}" alt="">` : icon('pic')}<span>${esc(mainTitle(m))}</span><small>${esc(m.year || '')}</small></button>`).join('')}</div>
 <div id="otherWorks"></div></div>`);
  const info = $('#personMeta');
  async function load(id) {
    if (!info.isConnected) return;
    info.textContent = uiText('Pobieranie…');
    try {
      if (!id) {
        const hits = await tm('search/person', { query: name });
        if (!info.isConnected) return;
        const people = hits.results.filter((p) => Number.isSafeInteger(p.id)).slice(0, 8);
        if (!people.length) {
          info.textContent = uiText('Brak wyników.');
          return;
        }
        info.innerHTML = people
          .map(
            (p) =>
              `<button class="match">${esc(p.name)} · ${esc(
                p.known_for
                  ?.map((m) => m.title || m.name)
                  .slice(0, 2)
                  .join(', '),
              )}</button>`,
          )
          .join('');
        info.querySelectorAll('button').forEach((b, j) => (b.onclick = () => load(people[j].id)));
        return;
      }
      const data = await tm('person/' + id, { append_to_response: 'combined_credits' });
      if (!info.isConnected) return;
      info.textContent = [data.birthday, data.place_of_birth].filter(Boolean).join(' · ');
      if (picture(data.profile_path))
        $('#portrait').innerHTML = `<img src="${picture(data.profile_path, 'w185')}" alt="">`;
      if (data.biography)
        $('#life').innerHTML =
          `<details class="fold"><summary>${uiText('Biografia')}</summary><p>` +
          esc(data.biography) +
          '</p></details>';
      const credits = data.combined_credits || {};
      const works = [...(credits.cast || []), ...(credits.crew || []).filter((x) => x.job === 'Director')];
      const dedup = [...new Map(works.map((x) => [x.media_type + '/' + x.id, x])).values()];
      const year = (x) => (x.release_date || x.first_air_date || '').slice(0, 4);
      $('#otherWorks').innerHTML =
        `<h3>${uiText('Filmografia ·')} ` +
        dedup.length +
        '</h3>' +
        dedup
          .sort((a, b) => year(b).localeCompare(year(a)))
          .map((x) => {
            const owned = pool.find((m) => m.tmdb === x.media_type + '/' + x.id);
            return `<p>${esc(x.title || x.name)} · ${esc(year(x))}${owned ? button('showRecord:' + owned.id, 'check', uiText('W bibliotece'), 'textbtn', true) : ''}</p>`;
          })
          .join('');
    } catch {
      if (info.isConnected)
        info.textContent = uiText('Nie udało się pobrać profilu. Sprawdź token i połączenie.');
    }
  }
  if ($('#bio')) $('#bio').onclick = () => load(person?.id);
}
extraActions.person = personCard;
