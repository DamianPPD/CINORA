function act(cmd) {
  let [a, id] = cmd.split(':'),
    m = nodes.get(id);
  if (busy) return;
  if (playing) return playerAction(a);
  if (extraActions[a]) return run(() => extraActions[a](id, m));
  switch (a) {
    case 'pick':
      pick(m);
      break;
    case 'play':
    case 'begin':
      playMovie(m, a === 'begin');
      break;
    case 'fav':
      if (m.ep || m.season) m = nodes.get('g' + m.uid);
      if (saved(m)) db.list = db.list.filter((k) => k !== m.key);
      else db.list.push(m.key);
      save();
      update(true);
      toast(saved(m) ? uiText('Dodano do mojej listy') : uiText('Usunięto z mojej listy'));
      break;
    case 'panel':
    case 'collapse':
      if (a === 'panel' && !opened) pick(detail);
      else {
        opened = false;
        drawPane();
        if (detail) $(`tr[data-id="${detail.id}"] .pick`)?.focus({ preventScroll: true });
      }
      break;
    case 'sort': {
      const first = ['year', 'length', 'score', 'progress', 'bytes', 'seasonCount', 'episodeCount'].includes(
        id,
      )
        ? -1
        : 1;
      if (sort !== id) {
        sort = id;
        direction = first;
      } else if (direction === first) direction *= -1;
      else sort = '';
      if (!collectionId && page !== 'history') {
        db.sort = sort;
        db.direction = direction;
        save();
      }
      update();
      break;
    }
    case 'view':
      tableSettings();
      break;
    case 'defaultView':
      db.omit = defaultOmit();
      db.widths = {};
      db.columnOrder = initialOrder();
      db.originalFirst = true;
      sizePanel(defaultWidth, true);
      db.sort = '';
      db.density = 'regular';
      sort = '';
      save();
      box.close();
      update(true);
      break;
    case 'edit':
      edit();
      break;
    case 'filters':
      filters();
      break;
    case 'reset':
      if (box.open) box.close();
      collapsed43.clear();
      technicalFilter = {};
      sizeFilter = { min: '', max: '', unit: 'GB', scope: 'total' };
      countryFilter = versionFilter = genre = folderFilter = progressFilter = q = '';
      render();
      break;
    case 'prev':
      move(-1);
      break;
    case 'next':
      move(1);
      break;
    case 'profile':
      profile();
      break;
    case 'cover':
      $('#poster').click();
      break;
    case 'add':
      addPanel();
      break;
    case 'close':
      box.close();
      break;
    case 'start':
    case 'local':
      go(a);
      break;
    case 'random': {
      if (box.open) box.close();
      let pool = items.some((m) => m.file) ? items.filter((m) => m.file) : items;
      if (!pool.length) return toast(uiText('Brak tytułów do losowania.'));
      if (pool.length > 1) pool = pool.filter((x) => x !== detail);
      pick(pool[Math.floor(Math.random() * pool.length)]);
      break;
    }
    case 'clear':
      panel(
        uiText('Wyczyścić historię?'),
        `<p>${uiText('Usuniesz zapamiętane miejsca odtwarzania, także dla plików z dysku.')}</p><div class="actions">${button('close', '', uiText('Anuluj'), 'btn', true)}${button('confirm', '', uiText('Wyczyść'), 'btn primary', true)}</div>`,
      );
      break;
  }
}
document.addEventListener('click', (e) => {
  let el = e.target.closest('button'),
    tr = e.target.closest('#results [data-id]');
  if (el?.dataset.go) go(el.dataset.go);
  else if (el?.dataset.act) act(el.dataset.act);
  else if (tr) pick(nodes.get(tr.dataset.id));
  else if (e.target === $('#shade')) act('collapse');
  else if (e.target === box) {
    let r = box.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close();
  }
});
addEventListener('keydown', (e) => {
  if (document.querySelector('.orgDialog[open]')) return;
  if (e.ctrlKey && !playing && !box.open) {
    let op = { s: e.shiftKey ? 'saveas' : 'save', o: 'open' }[e.key.toLowerCase()];
    if (op) {
      e.preventDefault();
      act(op);
      return;
    }
  }
  if (e.key === 'Escape' && !pop.hidden) {
    pop.hidden = true;
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (box.open && $('#lightbox') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    act(e.key === 'ArrowLeft' ? 'shotPrev' : 'shotNext');
    return;
  }
  let k = e.key.toLowerCase();
  if (playing) {
    if (e.target.closest?.('#audioPanel')) return;
    let a = {
      ' ': 'toggle',
      k: 'toggle',
      m: 'mute',
      a: 'fit',
      f: 'full',
      arrowright: 'fwd',
      arrowleft: 'rew',
    }[k];
    if (a) {
      e.preventDefault();
      playerAction(a);
    }
    if (['arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault();
      volume(soundPlayer().volume + (k === 'arrowup' ? 0.05 : -0.05));
      flash(Math.round(soundPlayer().volume * 100) + '%');
    }
    return;
  }
  if (box.open || specialPage()) return;
  if (maxPane && k === 'escape') {
    e.preventDefault();
    togglePanel();
    return;
  }
  if (maxPane && k === '/') return;
  if (e.target.matches('input,select,textarea')) {
    if (e.target.id === 'query' && k === 'escape') {
      e.preventDefault();
      q = e.target.value = '';
      e.target.blur();
      update();
      return;
    }
    if (e.target.id === 'query' && (k === 'arrowdown' || k === 'enter') && items.length) {
      e.preventDefault();
      e.target.blur();
      pick(items[0], true);
    }
    return;
  }
  if (k === 'escape' && opened) act('collapse');
  if (k === '/') {
    e.preventDefault();
    if (small.matches && opened) act('collapse');
    $('#query').focus();
  }
  if (['arrowup', 'arrowdown'].includes(k) && items.length) {
    e.preventDefault();
    move(k === 'arrowup' ? -1 : 1);
  }
  if (
    k === 'enter' &&
    detail &&
    opened &&
    (!e.target.closest('button') || e.target.closest('.pick')?.getAttribute('aria-pressed') === 'true')
  ) {
    e.preventDefault();
    playMovie(detail);
  }
});
addEventListener('pagehide', logProgress);
init();
