'use strict';
// Dedicated Electron profile. CINORA_SHOTS may point to a directory for release previews.
const { app, BrowserWindow } = require('electron'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
app.disableHardwareAcceleration();
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'cinora-layout-')));
app.requestSingleInstanceLock = () => true;
app.once('web-contents-created', (_, web) => {
  const errors = [];
  web.on('console-message', (e) => {
    if (e.level === 'error') {
      errors.push(e.message);
      console.error(e.message.slice(0, 200), e.lineNumber);
    }
  });
  web.once('did-finish-load', async () => {
    const w = BrowserWindow.fromWebContents(web),
      ev = (s) => web.executeJavaScript(s, true),
      sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    async function ready() {
      for (let i = 0; i < 100; i++) {
        if (await ev('typeof db!=="undefined"&&!!db&&!!pool.length')) return;
        await sleep(70);
      }
      throw Error('Startup timeout');
    }
    async function check(name, s) {
      assert.ok(await ev(s), name);
      console.log('PASS', name);
    }
    async function size(width, height) {
      w.setContentSize(width, height);
      await sleep(210);
    }
    async function shot(n) {
      if (!process.env.CINORA_SHOTS) return;
      await ev('document.activeElement?.blur();document.fonts.ready.then(()=>true)');
      web.setBackgroundThrottling(false);
      await ev('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
      await sleep(650);
      await web.capturePage();
      await sleep(200);
      fs.writeFileSync(path.join(process.env.CINORA_SHOTS, n + '.png'), (await web.capturePage()).toPNG());
    }
    try {
      await ready();
      await size(1420, 980);
      await ev("setTheme('dark');settings('table')");
      for (const [k, n] of Object.entries({ compact: 6, files: 8, all: 27, cinema: 9 })) {
        await check(
          k,
          "$('[data-preset=" +
            k +
            "]').click(); document.querySelectorAll('[name=visible]:checked').length===" +
            n +
            "&&$('#columnPreview').children.length===" +
            (n + 1),
        );
      }
      await ev("$('[name=visible][value=director]').click();$('#rememberCols').click();writes");
      await check(
        'custom selection',
        "db.myColumns.length===10 && $('[data-preset=mine]').getAttribute('aria-pressed')==='true'",
      );
      await ev("$('[data-preset=cinema]').click()");

      await check(
        'no title validation',
        "$('[data-preset=compact]').click();$('[name=visible][value=title]').click();$('#tableForm').requestSubmit();box.open&&!!$('#columnsError').textContent",
      );
      await ev("box.close();settings('appearance');$('[data-intensity=\"55\"]').click();writes");
      const loaded = new Promise((r) => web.once('did-finish-load', r));
      web.reload();
      await loaded;
      await ready();
      await check('persisted preferences', 'db.myColumns.length===10&&db.cinemaArt.intensity===55');
      await ev("settings('table');$('[data-preset=cinema]').click()");
      await sleep(350);
      await check(
        'film tile',
        "$('.colTiles [aria-pressed=true]').dataset.preset==='cinema'&&$('[data-preset=mine] small').textContent.includes('10')",
      );
      await shot('Kolumny');
      await ev(
        "settings('table');$('[data-preset=all]').click();$('[name=numberRows]').click();$('[data-preset=mine]').click();$('#tableForm').requestSubmit();writes",
      );
      await check(
        'restore without changing numbering',
        "!db.numberRows && columns().length===10&&!!$('th.c-director')",
      );
      await ev(
        "db.numberRows=true;db.omit=defaultOmit();settings('appearance');$('[data-intensity=\"0\"]').click();settings('about')",
      );
      await check('hide decorations', "!$('.aboutBrand .projector').offsetWidth");
      await ev("settings('appearance');$('[data-intensity=\"100\"]').click();settings('about')");
      await check(
        'about',
        "!!$('.aboutBrand .projector').offsetWidth&&!$('.dedication')&&$('.aboutBrand').textContent.includes('0.6.6')",
      );
      if (process.env.CINORA_SHOTS) await size(1440, 990);
      await shot('O-programie');
      for (const [x, y] of [
        [1366, 768],
        [1024, 720],
        [1600, 1000],
      ]) {
        await size(x, y);
        await ev("settings('table');$('[data-preset=all]').click()");
        console.log(
          'settings overflow',
          x,
          await ev(
            "[$('.tabBody').scrollWidth-$('.tabBody').clientWidth,$('.tabBody').scrollHeight-$('.tabBody').clientHeight]",
          ),
        );
        await check(
          'fixed footer ' + x,
          "$('.settingsFooter').getBoundingClientRect().bottom<=innerHeight+1&&$('.tabBody').scrollWidth<=$('.tabBody').clientWidth+1",
        );
      }
      await ev(
        "box.close();db.list=pool.slice(0,5).map(x=>x.key);go('list');if(opened)act('collapse');db.layout='grid';update()",
      );
      await check('list', "!!$('.watchListHeader .clap')");
      await shot('Moja-lista');
      await ev(
        "db.collections.push({id:'horyzont',color:'#ffa66b',symbol:'posters',tag:'PH',name:'Poza horyzontem',entries:Object.fromEntries([0,2,5].map((x,i)=>[pool.find(m=>m.title===movies[x].title).uid,i+1]))});collection('horyzont');if(opened)act('collapse')",
      );
      await check(
        'panorama in manual order',
        "[...document.querySelectorAll('.panorama img')].map(e=>e.getAttribute('src')).join() === [0,2,5].map(i=>img(movies[i].poster)).join()&&!numbered()",
      );
      await shot('Kolekcje');
      await ev(
        "settings('appearance');$('.artPrefs details').open=true;$('.artPrefs').scrollIntoView({block:'end'})",
      );
      await check(
        'resize panorama',
        `(()=>{const el=$('[data-artsize=panorama]'), before=$('#collectionLine .inGroup').offsetHeight;el.value=65;el.dispatchEvent(new Event('input'));return $('.artSample .panorama img')&&$('#collectionLine .inGroup').offsetHeight<before})()`,
      );
      await ev("$('#resetArt').click();box.close()");
      await size(1600, 1160);
      await ev("go('stats')");
      await shot('Statystyki-ciemne');
      await ev("setTheme('light')");
      await shot('Statystyki-jasne');
      await size(1640, 1350);
      await ev("go('movies');pick(pool.find(x=>x.title==='Horyzont'));if(!maxPane)act('expandPane')");
      await shot('Podglad-jasny');
      await size(1640, 1080);
      await ev("setTheme('dark');drawPane()");
      await check(
        'paired film rows',
        "[...$('.production dl').children].every((r,i,a)=>r.offsetHeight>=44&&a[i%3].offsetTop===r.offsetTop)",
      );
      await shot('Podglad-ciemny');
      await size(1640, 1220);
      await ev("go('shows');pick(pool.find(x=>x.title==='Nord'));if(!maxPane)act('expandPane')");
      await check(
        'paired series rows',
        "[...$('.production dl').children].every((r,i,a)=>r.offsetHeight>=44&&a[i%4].offsetTop===r.offsetTop)",
      );
      await shot('Serial');
      for (const width of [400, 555, 640, 840, 970, 1240, 1680]) {
        for (const theme of ['dark', 'light']) {
          const overflow = await ev(
            `setTheme('${theme}');$('#pane').style.setProperty('width','${width}px','important');$('#pane').style.setProperty('max-width','${width}px','important');$('.filmSheet').scrollWidth-$('.filmSheet').clientWidth`,
          );
          assert.ok(overflow <= 2, theme + ' ' + width + ' overflow ' + overflow);
        }
      }
      await ev("setTheme('dark');db.demo=false;go('history')");
      await check('empty history', "!!$('.empty .seat')");
      await shot('Historia');
      await check('history link', "$('.cinemaEmpty button').click();page==='list'");
      await check('empty list art', "!!$('.empty .clap')");
      await ev('writes');
      assert.deepEqual(errors, []);
      console.log('PASS cinema');
      app.exit(0);
    } catch (e) {
      console.error(e, errors);
      app.exit(1);
    }
  });
});
process.env.CINORA_TEST_LOCALE = 'pl';
require('../desktop/main.cjs');
