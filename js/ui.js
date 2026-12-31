'use strict';
Object.assign(icons, {
  shortcuts: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01"/>',
  groups: '<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  library: '<path d="M4 4v16M8 4v16M12 5l4-1 5 15-4 1z"/>',
  profile:
    '<path d="m10 2-.6 2.4-2 .9L5 4.1 2.5 8l2 1.8v4.4l-2 1.8L5 20l2.4-1.3 2 .9L10 22h4l.6-2.4 2-.9L19 20l2.5-4-2-1.8V9.8l2-1.8L19 4l-2.4 1.3-2-.9L14 2z"/><circle cx="12" cy="12" r="3.3"/>',
  more: '<path stroke-width="3.6" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  save: '<path d="M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8"/>',
});
for (let el of document.querySelectorAll('.tools .icon')) {
  el.innerHTML = icon(el.dataset.act);
  el.setAttribute('aria-label', el.title);
}
const line = (key, v) => (v ? `<div><dt>${key}</dt><dd>${esc(v)}</dd></div>` : '');
const summary = (h, s, act = 'edit') =>
  `<div class="summary"><h3>${h}</h3>${s ? `<p>${esc(s)}</p>` : button(act, 'edit', uiText('Dodaj opis'), 'textbtn', true)}</div>`;
const rootOf = (m) => (isShow(m) ? nodes.get('g' + m.uid) : m);
function menu(x, y) {
  let m = detail,
    t = target(m);
  pop.innerHTML =
    opt(
      'edit',
      'edit',
      m.season
        ? uiText('Edytuj sezon')
        : m.ep
          ? uiText('Edytuj odcinek')
          : m.children
            ? uiText('Edytuj serial')
            : uiText('Edytuj film'),
    ) +
    (t.file
      ? (attached.has(t.file.Code) ? opt('organize', 'lcfile-pen-line', uiText('Organizacja plików')) : '') +
        opt('replaceVideo', 'lcfolder-input', uiText('Zmień plik wideo'))
      : '') +
    desktopActions(t) +
    opt(
      'seen',
      'seen',
      statusOf(m) === 'seen' ? uiText('Oznacz jako nieobejrzane') : uiText('Oznacz jako obejrzane'),
    ) +
    (mark(m) ? opt('forget', 'clock', uiText('Usuń z historii')) : '') +
    (m.file ? opt('remove', 'remove', uiText('Usuń z biblioteki')) : '');
  let b = $('[data-act=more]').getBoundingClientRect();
  pop.hidden = false;
  pop.style.top = Math.max(6, Math.min(y ?? b.bottom + 5, innerHeight - pop.offsetHeight - 10)) + 'px';
  pop.style.left =
    Math.max(6, Math.min(x ?? b.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 8)) + 'px';
  pop.querySelector('button').focus({ preventScroll: true });
}
document.addEventListener('contextmenu', (e) => {
  let tr = e.target.closest('#results [data-id]');
  if (tr) {
    e.preventDefault();
    pick(nodes.get(tr.dataset.id));
    menu(e.clientX, e.clientY);
  }
});
document.addEventListener(
  'click',
  (e) => {
    if (!pop.hidden) {
      pop.hidden = true;
      if (!e.target.closest('#pop') && e.target.closest('[data-act=more]')) e.stopImmediatePropagation();
    }
  },
  true,
);
document.addEventListener(
  'scroll',
  (e) => {
    if (e.target !== pop) pop.hidden = true;
  },
  true,
);
const check = (id, t, b) =>
  `<label class="pref"><input class="switch" type="checkbox" id="${id}" ${b ? 'checked' : ''}>${t}</label>`;
function addPanel() {
  panel(
    uiText('Dodaj do biblioteki'),
    `<div class="actionCards">${card('files', 'file', uiText('Dodaj pliki'), uiText('Wybierz jeden lub kilka filmów albo odcinków.'), uiText('Wybierz pliki'))}${card('folder', 'folder', uiText('Dodaj folder'), uiText('Wyszukaj filmy i seriale także w podfolderach.'), uiText('Wybierz folder'))}</div>
    <div id="fileZone">${icon('folder')} ${uiText('Przeciągnij tutaj pliki lub foldery')}</div>`,
  );
  const zone = $('#fileZone');
  zone.ondragleave = () => zone.classList.remove('hot');
}
function changeMarks(v) {
  for (let f of leafs(detail)) db.marks[f.key] = v ? { p: 1, at: Date.now() } : false;
  save();
  update(true);
}
const extraActions = {
  library,
  backups,
  more: () => menu(),
  tree: (id, m) => {
    if (autoExpand43(m)) {
      if (collapsed43.has(id)) collapsed43.delete(id);
      else collapsed43.add(id);
    } else if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    detail = m;
    update(true);
  },
  locate: () => {
    navigateEpisode(target(detail));
  },
  parent: () => pick(rootOf(detail)),
  seen: () => changeMarks(statusOf(detail) !== 'seen'),
  forget: () => changeMarks(false),
  confirm: () => {
    db.marks = Object.fromEntries(demos.map((d) => [d.key, false]));
    box.close();
    save();
    update(true);
  },
  remove: () =>
    panel(
      uiText('Usunąć z biblioteki?'),
      `<p>${esc(detail.title)} · ${leafs(detail).length} ${uiText('plików. Nagrania pozostaną na dysku.')}</p>${button('removeYes', 'remove', uiText('Usuń wpisy'), 'btn', true)}`,
    ),
  removeYes: () => {
    let del = new Set(leafs(detail));
    if (!isShow(detail) || leafs(rootOf(detail)).every((x) => del.has(x)))
      db.list = db.list.filter((k) => k !== rootOf(detail).key);
    for (let m of del) delete db.marks[m.key];
    db.files = db.files.filter((m) => !del.has(m));
    cleanGroups();
    box.close();
    save();
    update(true);
  },
  copy: async () => {
    await navigator.clipboard.writeText(target(detail).file.Name);
    toast(uiText('Skopiowano nazwę pliku'));
  },
  reveal: () => {
    $('.gallery').classList.remove('hiddenFrames');
    $('.reveal').remove();
  },
};
