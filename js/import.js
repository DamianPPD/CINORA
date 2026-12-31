'use strict';
let activeImport;
const importLabels = uiLabels(() => ({
  added: uiText('Dodano'),
  duplicate: uiText('Duplikaty'),
  restored: uiText('Połączono'),
  changed: uiText('Inny rozmiar'),
  ignored: uiText('Brak dopasowania'),
  error: uiText('Błędy'),
}));
function revealVideo(m) {
  if (!db.files.includes(m)) return toast(uiText('Nie ma już tego pliku w bibliotece.'));
  if (m.ep) {
    expanded.add('g' + m.uid);
    expanded.add('g' + m.uid + 's' + m.ep.slice(1, 3));
  }
  go('start');
  pick(m, true);
}
function importCard() {
  const el = document.createElement('aside');
  el.id = 'import63';
  el.setAttribute('aria-label', uiText('Import filmów'));
  const x = {
    rows: [],
    done: 0,
    total: 0,
    issues: [],
    cancelled: false,
    el,
    stage(text) {
      if (!el.isConnected || x.cancelled) return;
      el.querySelector('h3 span').textContent = text;
      el.querySelector('p').textContent = x.current || '';
      const pct = x.total ? Math.floor((x.done * 100) / x.total) : 0;
      const bar = el.querySelector('progress');
      if (x.total) bar.value = pct;
      el.querySelector('small').textContent = x.total
        ? Math.min(x.done + 1, x.total) + ` ${uiText('z')} ` + x.total + '  ·  ' + pct + '%'
        : `${uiText('Znaleziono plików ·')} ` + (x.found || 0);
    },
    warn(text) {
      x.issues.push(text);
    },
    mount() {
      if (el.isConnected) return;
      if (box.open) box.close();
      $('#import63')?.remove();
      document.body.append(el);
      el.innerHTML =
        '<h3>' +
        lc('files') +
        `<span>${uiText('Przeszukiwanie folderów')}</span></h3><p></p><progress max="100"></progress><div class="row"><small role="status"></small><button class="btn">${uiText('Anuluj')}</button></div>`;
      el.querySelector('button').onclick = (e) => {
        x.cancelled = true;
        e.currentTarget.disabled = true;
        el.querySelector('h3 span').textContent = uiText('Zatrzymywanie importu…');
        desktop?.stopScan();
      };
    },
  };
  return x;
}
desktop?.onScan((data) => {
  const j = activeImport;
  if (!j) return;
  j.mount();
  if (data.error)
    j.rows.push({ name: data.error, status: 'error', note: uiText('Brak dostępu do pliku lub folderu') });
  else {
    j.found = data.count;
    j.current = data.file?.split(/[\\/]/).pop();
    j.stage(uiText('Przeszukiwanie folderów'));
  }
});
function reportImport(job) {
  const { el, rows, cancelled } = job;
  const counts = {};
  for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;
  const duplicate = rows.length === 1 && counts.duplicate === 1 && !cancelled;
  const proposals = new Map();
  for (const { m } of rows)
    if (m && db.files.includes(m)) {
      const name = parseSeries(m.folder);
      if (!name) continue;
      const old = db.collections.find((c) => norm(c.name) === norm(name));
      if (old && positionOf(old, m)) continue;
      if (!proposals.has(name)) proposals.set(name, { id: old?.id, name, items: new Set() });
      proposals.get(name).items.add(rootOf(m));
    }
  const warnings = rows.filter((r) => r.note && ['added', 'restored'].includes(r.status)).length;
  const summary = Object.entries(importLabels)
    .filter(([k]) => counts[k])
    .map(([k, label]) => '<span class="' + k + '">' + label + ' <b>' + counts[k] + '</b></span>')
    .join('');
  const title = duplicate
    ? uiText('Ten plik jest już w bibliotece')
    : cancelled
      ? uiText('Import zatrzymany')
      : job.failed
        ? uiText('Nie ukończono importu')
        : !rows.length
          ? uiText('Nie znaleziono plików wideo')
          : uiText('Import zakończony');
  el.innerHTML =
    '<h3>' +
    lc(
      cancelled || counts.error || counts.changed
        ? 'circle-alert'
        : duplicate
          ? 'copy-check'
          : 'circle-check',
    ) +
    '<span>' +
    title +
    '</span></h3>' +
    (duplicate ? '<p>' + esc(rows[0].name) + '</p>' : '<div class="outcomes">' + summary + '</div>') +
    (warnings ? `<p>${uiText('Uwagi do plików ·')} ` + warnings + '</p>' : '') +
    (cancelled ? `<p>${uiText('Przetworzone pozycje pozostają w bibliotece.')}</p>` : '') +
    [...proposals.values()]
      .map(
        (g, i) =>
          '<button class="seriesHint" data-series="' +
          i +
          '">' +
          icon('posters') +
          ` ${uiText('Sprawdź kolekcję ·')} ` +
          esc(g.name) +
          ' (+' +
          g.items.size +
          ')</button>',
      )
      .join('') +
    '<div class="row">' +
    (rows.length
      ? '<button class="btn" id="importDetail">' +
        (duplicate ? uiText('Pokaż w bibliotece') : uiText('Pokaż szczegóły')) +
        '</button>'
      : '') +
    `<button class="btn" id="importClose">${uiText('Zamknij')}</button></div>`;
  $('#importClose').onclick = () => el.remove();
  for (const b of el.querySelectorAll('[data-series]'))
    b.onclick = () => {
      const g = [...proposals.values()][+b.dataset.series];
      manage(g.id, g);
      b.remove();
    };
  if (rows.length)
    $('#importDetail').onclick = () => {
      if (duplicate) {
        el.remove();
        return revealVideo(rows[0].m);
      }
      const d = actionDialog(
        uiText('Szczegóły importu'),
        '<section>' +
          rows
            .map(
              (r, i) =>
                '<div class="importRow"><strong class="' +
                r.status +
                '">' +
                importLabels[r.status] +
                '</strong><span>' +
                esc(r.path || r.name) +
                '<small>' +
                esc(r.note) +
                '</small></span>' +
                (r.m ? '<button data-idx="' + i + `" class="btn">${uiText('Pokaż')}</button>` : '') +
                '</div>',
            )
            .join('') +
          '</section>',
      );
      for (const b of d.querySelectorAll('[data-idx]'))
        b.onclick = () => {
          d.close();
          el.remove();
          revealVideo(rows[b.dataset.idx].m);
        };
    };
}
async function addFiles(op, files) {
  if (activeImport || processing || busy) return toast(uiText('Poczekaj na zakończenie trwającej analizy.'));
  const job = (activeImport = importCard()),
    key = (f) => f.name.toLowerCase() + '|' + f.size;
  let changed = false,
    first;
  try {
    const selection = (await mediaSelection(op, files)).filter((f) => allowedVideo.test(f.name));
    if (!job.el.isConnected && !selection.length) return;
    job.mount();
    job.total = selection.length;
    const incoming = new Map(),
      known = new Map(),
      existing = new Map();
    for (const f of selection) incoming.set(key(f), (incoming.get(key(f)) || 0) + 1);
    for (const m of db.files) {
      const sig = key({ name: m.file.Name, size: m.file.Size });
      known.set(sig, known.has(sig) ? null : m);
      existing.set(m.file.Path.toLowerCase(), m);
    }
    for (const f of selection) {
      if (job.cancelled) break;
      job.current = f.name;
      job.issues = [];
      job.stage(uiText('Dodawanie do biblioteki'));
      const path = f.path || f.webkitRelativePath || f.name,
        sig = key(f),
        id = path.toLowerCase();
      let m = existing.get(id),
        status = 'error';
      try {
        if (!m && incoming.get(sig) === 1 && (op === 'relink' || !attached.has(known.get(sig)?.file.Code)))
          m = known.get(sig);
        if (m) {
          if (m.file.Size !== f.size) {
            status = 'changed';
            job.warn(uiText('Ta sama ścieżka, inny rozmiar. Użyj opcji „Zmień plik wideo”.'));
          } else if (!attached.has(m.file.Code) || op === 'relink') {
            existing.delete(m.file.Path.toLowerCase());
            adoptFile(m, f);
            existing.set(id, m);
            status = 'restored';
          } else status = 'duplicate';
        } else if (op === 'relink') status = 'ignored';
        else {
          const Code = await digest(new Blob([path + '|' + f.size + '|' + f.lastModified]));
          if (job.cancelled) break;
          m = db.files.find((x) => x.file.Code === Code);
          if (m) status = 'duplicate';
          else {
            m = appendFilm(
              {
                Name: f.name,
                Path: path,
                Relative: f.webkitRelativePath || path,
                Code,
                Size: f.size,
                Modified: f.lastModified,
              },
              job,
            );
            existing.set(id, m);
            attach(Code, f);
            status = 'added';
            if (!first) {
              first = m;
              go('start');
              pick(rootOf(m));
            }
          }
        }
        if (status === 'added' || status === 'restored') {
          changed = true;
          await queueFrames([m], false, job);
        }
      } catch (e) {
        job.warn(cleanMsg(e));
      }
      job.rows.push({ name: f.name, path, m, status, note: job.issues.join(' · ') });
      job.done++;
      if (job.done % 5 === 0 && changed) {
        await save();
        if (!playing) update(true);
      }
      if (job.done % 24 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    if (changed) {
      await save();
      if (!playing) update(true);
    }
  } catch (e) {
    job.mount();
    job.failed = true;
    job.rows.push({ name: cleanMsg(e), status: 'error' });
  } finally {
    activeImport = null;
    if (job.el.isConnected) reportImport(job);
  }
}
