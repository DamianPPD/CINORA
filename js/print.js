'use strict';
extraActions.printList = () => settings('printing');
const reportFields = uiLabels(() => ({
  originalTitle: uiText('Tytuł oryginalny'),
  title: uiText('Tytuł polski'),
  year: uiText('Rok'),
  genre: uiText('Gatunek'),
  score: uiText('Ocena'),
  length: uiText('Czas'),
  country: uiText('Kraj'),
  director: uiText('Reżyseria'),
  version: uiText('Wersja'),
  quality: uiText('Jakość'),
  format: 'Format',
  bytes: uiText('Rozmiar'),
  state: uiText('Stan oglądania'),
  groups: uiText('Kolekcje'),
  fileName: uiText('Plik'),
  folder: 'Folder',
}));
function printSettings() {
  return `<form id="print63"><div class="printOptions">${selectField('scope', uiText('Zakres'), activeCollection() ? 'g' + collectionId : '', [['visible', uiText('Wyniki w bibliotece')], ['movies', uiText('Filmy')], ['shows', uiText('Seriale')], ['list', uiText('Moja lista')], ['manual', uiText('Wybiorę tytuły')], ...db.collections.map((c) => ['g' + c.id, `${uiText('Kolekcja ·')} ` + c.name])], uiText('Cała biblioteka'))}
 ${selectField(
   'sort',
   uiText('Kolejność'),
   '',
   [
     ['originalTitle', uiText('Tytuł oryginalny')],
     ['title', uiText('Tytuł polski')],
     ['year', uiText('Rok')],
   ],
   uiText('Jak na liście'),
 )}${selectField(
   'orientation',
   uiText('Strona A4'),
   '',
   [
     ['portrait', uiText('Pionowo')],
     ['landscape', uiText('Poziomo')],
   ],
   uiText('Dopasuj do kolumn'),
 )}</div>
 <div class="manual63" hidden>${pool.map((m, i) => `<label><input name="pick" value="${i}" type="checkbox">${esc(mainTitle(m))} · ${esc(m.year || '—')}</label>`).join('')}</div>
 <h4>${uiText('Kolumny zestawienia')}</h4><div class="reportColumns">${Object.entries(reportFields)
   .map(
     ([k, label], i) =>
       `<label><input type="checkbox" name="col" value="${k}" ${i < 5 ? 'checked' : ''}>${label}</label>`,
   )
   .join('')}</div>
 <p class="hint">${uiText('Każdy serial zajmuje jeden wiersz. Wydruk i PDF są czarno-białe. Powyżej 9 kolumn wybierz Excel.')}</p>
 <div class="reportPreview"></div><div class="actions"><p class="hint" role="status"></p><button type="submit" class="btn" value="xlsx">Excel</button><button type="submit" class="btn" value="pdf">${uiText('Zapisz PDF')}</button><button type="submit" class="btn primary" value="print">${lc('printer')}${uiText('Drukuj')}</button></div></form>`;
}
function bindPrint() {
  const form = $('#print63'),
    preview = form.querySelector('.reportPreview'),
    footer = box.querySelector('.settingsFooter'),
    msg = footer.querySelector('[role=status]');

  function gather() {
    const fd = new FormData(form),
      scope = fd.get('scope'),
      cols = fd.getAll('col'),
      order = fd.get('sort'),
      group = db.collections.find((c) => 'g' + c.id === scope);
    form.querySelector('.manual63').hidden = scope !== 'manual';
    let items =
      scope === 'visible'
        ? [...roots]
        : scope === 'manual'
          ? fd.getAll('pick').map((i) => pool[i])
          : group
            ? pool
                .filter((m) => positionOf(group, m))
                .sort((a, b) => positionOf(group, a) - positionOf(group, b))
            : pool.filter((m) =>
                scope === 'list' ? saved(m) : scope ? isShow(m) === (scope === 'shows') : true,
              );
    if (order) items.sort((a, b) => collator.compare(String(value(a, order)), String(value(b, order))));
    const cell = (m, k) => {
      switch (k) {
        case 'state':
          return stateLabels[statusOf(m)];
        case 'groups':
          return groupsOf(m)
            .map((c) => c.name)
            .join(', ');
        case 'title':
          return m.title === m.originalTitle && cols.includes('originalTitle') ? '—' : m.title;
        case 'originalTitle':
          return m.originalTitle || m.title;
        case 'length':
          return duration(m) ? time(duration(m)) : '—';
        case 'bytes':
          return totalBytes(m) ? formatBytes(totalBytes(m)) : '—';
        default:
          return value(m, k) || '—';
      }
    };
    const head = [group ? uiText('Poz.') : uiText('Lp.'), ...cols.map((k) => reportFields[k])],
      rows = items.map((m, i) => [group ? positionOf(group, m) : i + 1, ...cols.map((k) => cell(m, k))]);
    const landscape = fd.get('orientation') ? fd.get('orientation') === 'landscape' : cols.length > 5;
    const title = form.elements.scope.selectedOptions[0].textContent;
    preview.innerHTML = `<b>${rows.length} ${uiText('poz. · A4')} ${landscape ? uiText('poziomo') : uiText('pionowo')}</b><div>${[head, ...rows.slice(0, 3)].map((r) => '<p>' + r.map((v) => '<span>' + esc(typeof v === 'number' ? String(v).replace('.', ',') : String(v)) + '</span>').join('') + '</p>').join('')}</div>`;
    footer
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = !rows.length || !cols.length || (b.value !== 'xlsx' && cols.length > 9)));
    msg.textContent = cols.length > 9 ? uiText('Na A4 zmieści się do 9 wybranych kolumn.') : '';
    return { head, rows, title, landscape };
  }
  form.onchange = gather;
  gather();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const p = gather();
    form.inert = footer.inert = true;
    try {
      const kind = e.submitter.value;
      msg.textContent = uiText('Przygotowuję zestawienie…');
      msg.textContent = (await desktop.report({ ...p, kind }))
        ? kind === 'print'
          ? uiText('Wysłano do druku.')
          : uiText('Zapisano plik.')
        : uiText('Anulowano.');
    } catch (e) {
      msg.textContent = cleanMsg(e);
    } finally {
      form.inert = footer.inert = false;
    }
  };
}
