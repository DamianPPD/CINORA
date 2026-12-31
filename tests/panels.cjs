'use strict';
// Run with Electron from this directory's parent. Isolated demo database and temporary output.
const { app, BrowserWindow, dialog, shell } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cinora-panels-'));
app.disableHardwareAcceleration();
app.setPath('userData', profile);
app.requestSingleInstanceLock = () => true;
dialog.showSaveDialog = async (_, options) => ({ filePath: path.join(profile, options.defaultPath) });
dialog.showOpenDialog = async () => ({ filePaths: [profile] });
let openedDirectory;
shell.openPath = async (path) => {
  openedDirectory = path;
  return '';
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.once('web-contents-created', (_, web) => {
  const errors = [];
  web.on('console-message', (e) => {
    if (e.level === 'error') errors.push(e.message);
  });
  web.once('did-finish-load', async () => {
    const win = BrowserWindow.fromWebContents(web);
    const ev = (s) => web.executeJavaScript(s, true);
    const check = async (name, s) => {
      assert.ok(await ev(s), name);
      console.log('PASS', name);
    };
    async function until(s) {
      for (let i = 0; i < 120; i++) {
        if (await ev(s)) return;
        await sleep(75);
      }
      throw Error('Timeout ' + s);
    }
    try {
      await until('pool.length>0');
      for (const [w, h] of [
        [1366, 768],
        [1024, 720],
        [1600, 1000],
      ]) {
        win.setContentSize(w, h);
        await sleep(100);
        for (const name of ['printing', 'naming', 'audio', 'about']) {
          await ev("settings('" + name + "')");
          await sleep(120);
          await check(
            name + ' fits ' + w,
            `['#box','.tabBody','.setNav'].every(s=>{const el=$(s);return el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1})`,
          );
        }
      }
      await check('actual author logo', "$('.makers .ppd img').naturalWidth===2048 && !!$('.astra svg')");
      await ev("settings('naming')");
      await check(
        'default sample',
        "$('.liveSample output').textContent==='Bad Boys for Life (Bad Boys 3) [2020].mkv'",
      );
      await ev("$('#sampleChange').click()");
      await check('episode preview', "$('.liveSample output').textContent==='Szron [2025] S01E03.mkv'");
      await ev("$('#sampleChange').click()");
      await ev(
        `$('.maskRow input[value=Polski]').click();$('#joinNames').value=' - ';$('#joinNames').dispatchEvent(new Event('change'));$('.maskRow input[value=Numer]').click()`,
      );
      await check(
        'checkbox and separator',
        "$('.liveSample output').textContent==='Bad Boys for Life - [2020] - 03.mkv'",
      );
      await ev(
        `$('.maskRow[data-pos="0"] button[data-step="1"]').click();$('.maskRow[data-pos="1"] button[data-step="1"]').click()`,
      );
      await check(
        'manual order',
        "$('.liveSample output').textContent==='[2020] - Bad Boys for Life - 03.mkv'",
      );
      await ev(
        `$('[data-mask=folder]').click();$('#editMode').click();$('#rawMask').value='Film {Oryginalny} [{Rok}]';$('#rawMask').dispatchEvent(new Event('input'));$('[data-mask=series]').click();$('#suffix').value='CYKL';$('#suffix').dispatchEvent(new Event('input'));$('#patternSave').click()`,
      );
      await check(
        'three distinct masks and optional parts',
        `fileLabel(db.patterns.file,{title:'Blade',year:1998})==='[1998] - Blade'&&db.patterns.folder==='Film {Oryginalny} [{Rok}]'&&parseSeries('Film/Blade CYKL/Blade')==='Blade'`,
      );
      await ev("settings('naming');$('[data-mask=folder]').click()");
      await check('custom text preserved', "$('#rawMask').value===db.patterns.folder");
      await ev("$('#patternDefault').click();$('#patternSave').click()");
      await check(
        'defaults',
        "db.patterns.file===maskDefaults.file && db.patterns.series==='{Kolekcja} SERIES'",
      );
      await sleep(140);
      await ev("$('[data-root=movies]').click()");
      await until("!$('[data-location=movies] [data-open]').disabled");
      await ev("$('[data-location=movies] [data-open]').click()");
      await sleep(200);
      assert.equal(openedDirectory, profile);
      await ev("$('[data-location=movies] [data-clear]').click()");
      await until("$('[data-location=movies] [data-open]').disabled");
      await check('cleared folder', "$('[data-location=movies] span').textContent==='Nie wybrano'");
      await ev("settings('printing')");
      for (const kind of ['xlsx', 'pdf']) {
        await ev("$('.settingsFooter [value=" + kind + "]').click()");
        await until("!$('#print63').inert");
        await check(kind + ' complete', "$('.settingsFooter [role=status]').textContent==='Zapisano plik.'");
        assert.ok(fs.statSync(path.join(profile, 'CINORA.' + kind)).size > 500);
      }
      win.setContentSize(1000, 690);
      await sleep(120);
      await ev(
        "$('#print63 select').value='manual';$('#print63 select').dispatchEvent(new Event('change',{bubbles:true}))",
      );
      await check(
        'docked footer',
        `(()=>{const body=$('.tabBody'),foot=$('.settingsFooter');const y=foot.getBoundingClientRect().top;body.scrollTop=body.scrollHeight;return body.scrollTop>0 && foot.getBoundingClientRect().top===y && foot.getBoundingClientRect().bottom<=box.getBoundingClientRect().bottom && !$('#print63').scrollTop})()`,
      );
      await ev("box.close();setTheme('dark');pick(pool.find(t=>t.uid==='D002'));act('expandPane')");
      await sleep(200);
      await check(
        'series poster, episode and dividers',
        `Math.abs($('.jacket').getBoundingClientRect().top-$('.headingFilm').getBoundingClientRect().top)<3 && !!$('.episodeCard .epSynopsis') && [...document.querySelectorAll('.production dl>div')].every(d=>getComputedStyle(d).borderBottomWidth==='0px')`,
      );
      await ev(
        "$('#episodePicker').selectedIndex=1;$('#episodePicker').dispatchEvent(new Event('change',{bubbles:true}))",
      );
      await check(
        'selected episode details',
        "$('.specsTitle').textContent.includes('S01E02') && !!$('.selectedEpisode')",
      );
      await ev('writes');
      assert.deepEqual(errors, []);
      console.log('PASS panels');
      app.exit(0);
    } catch (e) {
      console.error(e, errors);
      app.exit(1);
    }
  });
});
process.env.CINORA_TEST_LOCALE = 'pl';
require('../desktop/main.cjs');
