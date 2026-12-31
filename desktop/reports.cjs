'use strict';
const { uiText, uiLocale } = require('../js/i18n.js');
const fs = require('node:fs/promises');
const html = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function sheet(head, rows) {
  const x = require('./xlsx.mini.min.cjs'),
    book = x.utils.book_new();
  const tab = x.utils.aoa_to_sheet([head, ...rows]);
  tab['!cols'] = head.map((h, i) => ({
    wch: Math.min(64, rows.reduce((n, r) => Math.max(n, String(r[i]).length), h.length) + 5),
  }));
  tab['!autofilter'] = { ref: tab['!ref'] };
  x.utils.book_append_sheet(book, tab, uiText('Biblioteka'));
  return x.write(book, { type: 'buffer', bookType: 'xlsx', compression: true });
}
async function report(win, { kind, head, rows, landscape, title }) {
  const { dialog, BrowserWindow } = require('electron');
  if (!['pdf', 'print', 'xlsx'].includes(kind) || !head.length || head.length > 24 || !rows.length)
    throw Error(uiText('Sprawdź zakres wydruku.'));
  rows = rows.map((r) =>
    head.map((_, i) => (typeof r[i] === 'number' ? r[i] : String(r[i] ?? '').slice(0, 32000))),
  );
  let target;
  if (kind !== 'print') {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: uiText('Zapisz zestawienie'),
      defaultPath: 'CINORA.' + kind,
      filters: [{ name: kind.toUpperCase(), extensions: [kind] }],
    });
    if (canceled) return false;
    if (!filePath.toLowerCase().endsWith('.' + kind)) throw Error(uiText('Wymagane rozszerzenie .') + kind);
    target = filePath;
  }
  if (kind === 'xlsx') {
    await fs.writeFile(target, sheet(head, rows));
    return true;
  }
  const page = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false },
  });
  const contents = page.webContents;
  try {
    const tr = (xs, tag) =>
      '<tr>' + xs.map((v) => '<' + tag + '>' + html(v) + '</' + tag + '>').join('') + '</tr>';
    const doc = `<!DOCTYPE html><html lang="${uiLocale()}"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'"><title>CINORA</title>
 <style>body{font:${head.length > 7 ? '8' : '9.5'}pt Arial,sans-serif;color:#151515;margin:0}header{font-weight:bold;font-size:15pt;border-bottom:2px solid;padding-bottom:8pt}p{color:#555}table{width:100%;border-collapse:collapse;line-height:1.28}th,td{text-align:left;padding:5pt 3pt;vertical-align:top;border-bottom:.5pt solid #bbb;overflow-wrap:anywhere}th{border-bottom:1pt solid}thead{display:table-header-group}tr{break-inside:avoid}th:first-child{width:4%}</style>
 <header>CINORA &nbsp; / &nbsp; ${html(title)}</header><p>${new Date().toLocaleDateString(uiLocale())} ${uiText('&nbsp; · &nbsp; Liczba pozycji &nbsp;')} ${rows.length}</p>
 <table><thead>${tr(head, 'th')}</thead><tbody>${rows
   .map((r) =>
     tr(
       r.map((n) => (typeof n === 'number' ? String(n).replace('.', ',') : n)),
       'td',
     ),
   )
   .join('')}</tbody></table></html>`;
    const tmp = await fs.mkdtemp(require('node:path').join(require('node:os').tmpdir(), 'cinora-print-'));
    try {
      const source = require('node:path').join(tmp, 'lista.html');
      await fs.writeFile(source, doc);
      await contents.loadFile(source);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
    const opts = { landscape: !!landscape, pageSize: 'A4' };
    if (kind === 'pdf') {
      const buffer = await contents.printToPDF({
        ...opts,
        margins: { top: 0.5, left: 0.48, right: 0.48, bottom: 0.65 },
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate:
          '<div style="font:9px Arial;width:100%;text-align:right;padding-right:14mm">CINORA &nbsp; · &nbsp; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      });
      await fs.writeFile(target, buffer);
      return true;
    }
    return await new Promise((ok, fail) =>
      contents.print({ ...opts, silent: false, color: false }, (done, why) =>
        done ? ok(true) : /cancel/i.test(why) ? ok(false) : fail(Error(why)),
      ),
    );
  } finally {
    page.destroy();
  }
}
module.exports = { report, sheet };
