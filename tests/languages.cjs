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
      await size(1440, 990);
      await check(
        'English OS and automatic metadata',
        "uiLanguage==='en' && tmdbLocale()==='en-US'&&document.documentElement.lang==='en' && $('#nav').textContent.includes('Movies') && document.title.includes('0.6.6')",
      );
      await ev("setTheme('dark');go('start')");
      await check(
        'English sample and unchanged custom description',
        "shownField(demos[0],'desc').includes('astronaut') && shownField({...demos[0],desc:'Moja notatka'},'desc')==='Moja notatka' && shownField({...demos[0],file:{}},'desc')===demos[0].desc",
      );
      await check(
        'same dictionary entries for TMDB',
        "canon('country','Poland')==='Polska'&&canon('language','English')==='Angielski'",
      );
      assert.equal(require('../js/i18n.js').uiLocale(), 'en-US');
      await shot('Library-EN');
      await check(
        'English column names',
        "allCols.some(c=>c[1]==='Original title') && reportFields.title==='Localized title'",
      );
      await check(
        'stored values',
        "term('Polska')==='Poland' && term('Lektor')==='Voice-over' && term('My words')==='My words'",
      );
      for (const tab of await ev('Object.keys(settingsTabs)')) {
        await ev("settings('" + tab + "')");
        await check(
          'English settings ' + tab,
          "box.open && $('.settings h2').textContent==='Settings' && $('.tabBody').scrollWidth <= $('.tabBody').clientWidth+2",
        );
        if (tab === 'general') await shot('Settings-EN');
      }
      await ev("settings('online')");
      const choose = (id, code) =>
        ev(
          `(()=>{const el=document.getElementById('${id}');el.value='${code}';el.dispatchEvent(new Event('change',{bubbles:true}))})()`,
        );
      await choose('tmdbLanguage', 'pl');
      await check('TMDB in Polish with English UI', "uiLanguage==='en' && tmdbLocale()==='pl-PL'");
      const mock = `(async()=>{const old=window.fetch,urls=[]; try{
        window.fetch=async u=>{urls.push(new URL(u).searchParams.get('language'));return new Response(JSON.stringify({title:'Łódź',overview:'Saved text',original_language:'en'}))};
        await tm('search/movie',{query:'test'});const x=await metadataDetails('movie',1);
        return [urls,x.data.title,x.data.desc,x.data.language];
      }finally{window.fetch=old}})()`;
      assert.deepEqual(await ev(mock), [['pl-PL', 'pl-PL'], 'Łódź', 'Saved text', 'Angielski']);
      await ev("settings('general')");
      const before = await ev('JSON.stringify(db)');
      await choose('uiLanguage', 'pl');
      await check(
        'live Polish',
        "uiLanguage==='pl'&&document.documentElement.lang==='pl'&&$('.settings h2').textContent==='Ustawienia' && $('#nav').textContent.includes('Filmy')&&reportFields.title==='Tytuł polski'",
      );
      assert.equal(require('../js/i18n.js').uiLocale(), 'pl-PL');
      await choose('tmdbLanguage', 'en');
      assert.deepEqual(await ev(mock), [['en-US', 'en-US'], 'Łódź', 'Saved text', 'English']);
      await check(
        'Polish UI, English metadata',
        "uiLanguage==='pl' && tmdbLocale()==='en-US' && reportFields.title==='Tytuł lokalny'",
      );
      assert.ok(before === (await ev('JSON.stringify(db)')), 'library unchanged');
      await ev('writes');
      await new Promise((resolve) => {
        web.once('did-finish-load', resolve);
        web.reload();
      });
      await ready();
      await check('preferences after reload', "uiLanguage==='pl' && tmdbLocale()==='en-US'");
      await ev("settings('general')");
      await choose('uiLanguage', 'auto');
      await check(
        'system language restored',
        "uiLanguage==='en' && settingsTabs.general==='General' && $('#nav').textContent.includes('Movies')",
      );
      await choose('tmdbLanguage', 'auto');
      await check('metadata follows app', "tmdbChoice==='auto'&&tmdbLocale()==='en-US'");
      await ev("box.close();go('stats')");
      await check(
        'English statistics',
        "main.innerText.includes('Statistics') && main.innerText.includes('Poland')",
      );
      await ev("go('movies');filters()");
      await check(
        'English filter keeps stored Polish key',
        "box.innerText.includes('Filters') && !!box.querySelector('[value=Akcja]') && box.querySelector('[value=Akcja]').parentElement.textContent.includes('Action')",
      );
      await ev("box.close();pick(pool.find(x=>x.title==='Horyzont'));if(!maxPane)act('expandPane')");
      await shot('Movie-EN');
      await ev('writes');
      assert.deepEqual(errors, []);
      console.log('PASS languages');
      app.exit(0);
    } catch (e) {
      console.error(e, errors);
      app.exit(1);
    }
  });
});
process.env.CINORA_TEST_LOCALE = 'en';
require('../desktop/main.cjs');
