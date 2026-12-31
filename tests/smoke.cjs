'use strict';
// Run with Electron from the project directory. Uses an isolated profile and demo media only.
const { app, BrowserWindow, dialog, shell } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinora-qa-'));
app.disableHardwareAcceleration();
app.requestSingleInstanceLock = () => true; // Isolated test instance
app.setPath('userData', dir);
const project = path.dirname(__dirname);
const film = path.join(dir, '16 Blocks (16 Przecznic) [2006].webm');
const source = path.join(project, 'assets/video/intro.webm');
fs.copyFileSync(source, film);
fs.copyFileSync(path.join(project, 'assets/posters/p0.webp'), film.slice(0, -5) + '-poster.webp');
fs.writeFileSync(film.slice(0, -5) + '.pl.srt', '1\n00:00:00,000 --> 00:00:02,000\nŁódź\n');
for (const ep of ['S01E01', 'S01E02', 'S02E01'])
  fs.copyFileSync(source, path.join(dir, 'Moja seria ' + ep + ' - Powrót.webm'));
const dest = path.join(dir, 'Test.cinora');
dialog.showOpenDialog = async () => ({ filePaths: [dir] });
dialog.showSaveDialog = async () => ({ filePath: dest });
let opened, revealed;
shell.openPath = async (p) => {
  opened = p;
  return '';
};
shell.showItemInFolder = (p) => {
  revealed = p;
};
const wait = (n) => new Promise((r) => setTimeout(r, n));
let errors = [];
app.on('web-contents-created', (_, web) => {
  web.on('console-message', (e) => {
    if (e.level === 'error') {
      errors.push(e.message);
      console.error(e.message.slice(0, 200), e.lineNumber);
    }
  });
  web.on('preload-error', (e, p, err) => errors.push(err.message));
  web.once('did-finish-load', async () => {
    const w = BrowserWindow.fromWebContents(web);
    const mockImage = fs.readFileSync(path.join(project, 'assets/posters/p1.webp'));
    web.session.protocol.handle('https', (request) => {
      if (new URL(request.url).hostname !== 'image.tmdb.org') return new Response(null, { status: 404 });
      return new Response(mockImage, {
        headers: { 'Content-Type': 'image/webp', 'Access-Control-Allow-Origin': '*' },
      });
    });
    const ev = (s) => web.executeJavaScript(s, true);
    async function until(cond) {
      for (let i = 0; i < 480; i++) {
        if (i % 50 === 49)
          console.log(
            'STATUS',
            await ev(
              '[scanning?.title,waiting.length,scanning?.scanned,scanning?.frames?.length,video.readyState]',
            ),
          );
        if (await ev(cond)) return;
        await wait(100);
      }
      throw Error('Timeout ' + cond);
    }
    async function check(name, cond) {
      if (!(await ev(cond))) throw Error(name);
      console.log('PASS ' + name);
    }
    async function shot(name) {
      if (!process.env.CINORA_SHOTS) return;
      await wait(600);
      const png = await web.capturePage();
      fs.writeFileSync(path.join(process.env.CINORA_SHOTS, name + '.png'), png.toPNG());
    }
    try {
      await until('typeof db!=="undefined"&&!!db');
      await check('desktop & demo', '!!desktop && roots.length===16 && !!storage');
      await check(
        'SQLite, original title first and ID hidden',
        "storage==='sqlite' && columns()[0][0]==='originalTitle' && !document.querySelector('th.c-uid') && $('.swapTitles svg').clientWidth>0",
      );
      await ev("$('.swapTitles').click()");
      await check(
        'swap titles, preserve episode controls',
        "columns()[0][0]==='title' && !db.originalFirst && !!$('td.c-title .countTag')",
      );
      await ev(
        "$('.swapTitles').click();act('view');document.querySelector('[name=visible][value=uid]').click();$('#tableForm').requestSubmit()",
      );
      await check(
        'optional ID at the end',
        "columns().at(-1)[0]==='uid' && !!$('td.c-originalTitle .countTag')",
      );
      await ev(
        "act('view');document.querySelector('[name=visible][value=uid]').click();$('#tableForm').requestSubmit()",
      );
      await ev(
        `(()=>{const dt=new DataTransfer();dt.setData('text/plain','originalTitle');$('th.c-originalTitle').dispatchEvent(new DragEvent('dragover',{bubbles:true,dataTransfer:dt}))})()`,
      );
      await check('no drop overlay', "!$('#drop')&&!box.open&&!$('#fileZone')");
      await ev('addPanel()');
      await check('file drop limited to import dialog', "!!$('#fileZone').offsetWidth && box.open");
      await ev('box.close();db.auto=false;addFiles("folder")');
      await until('!processing');
      await ev('db.auto=true;db.exportPictures=true;queueFrames([db.files.find(x=>!x.ep)],true)');
      await until('!processing');
      console.log(
        'scan',
        await ev('JSON.stringify(db.files.map(x=>[x.title,x.ep,x.frames?.length,x.size,x.codec,x.subs]))'),
      );
      await check(
        'series grouping',
        'db.files.length===4 && pool.filter(x=>x.file).length===2 && pool.find(x=>x.file&&x.branches).branches.length===2',
      );
      await ev("pick(db.files.find(x=>!x.ep));setTheme('light');");
      await check(
        'file, frames, poster & subtitles',
        'detail.frames?.length===4&&!!detail.poster&&detail.subs&&detail.scanned',
      );
      await check(
        'fixed rows and clean details',
        "document.querySelectorAll('.production dl>div').length===6 && document.querySelectorAll('.specFacts>div').length===8 && $('.specsStrip').children.length===6 && !$('#pane').textContent.includes(detail.file.Name)",
      );
      await ev("$('.specsPanel summary').click()");
      await until('db.specsOpen===false');
      await ev('update(true)');
      await check('collapsed technical details', "!$('.specsPanel').open && $('.specsStrip').offsetWidth>0");
      await ev("$('.specsPanel summary').click()");
      await until('db.specsOpen===true');
      fs.renameSync(film, film + '.away');
      await ev('playMovie(detail)');
      await check('missing file prompt only on playback', "box.open&&!!$('#linkNow')");
      await ev('box.close()');
      fs.renameSync(film + '.away', film);
      await ev('playMovie(detail)');
      await until('video.readyState>1&&!!subURL');
      await ev('stop();');
      await ev('extraActions.explore()');
      await ev('extraActions.externalPlayer()');
      if (revealed !== film || opened !== film) throw Error('Incorrect external file');
      const coverPath = film.slice(0, -5) + '.jpg';
      if (fs.existsSync(coverPath)) throw Error('Unexpected image written while generating frames');
      await ev('exportCover(detail,true)');
      if (!fs.existsSync(coverPath) || fs.readFileSync(coverPath).readUInt16BE() !== 0xffd8)
        throw Error('JPEG cover');
      await ev('db.exportPictures=false; extraActions.exportCover()');
      if (fs.readdirSync(dir).some((f) => /-kadr-|-fanart/i.test(f))) throw Error('Extra artwork in folder');
      console.log('PASS local playback, external paths & image export');
      await ev(`edit();document.querySelector('[name=kind]').value='type:Dokument';
 document.querySelector('[data-tab=sets]').click();
 for(let i=0;i<8;i++){document.getElementById('newName').value='Kolekcja '+i;document.getElementById('newSet').click()}`);
      await shot('sets');
      await ev("document.querySelector('.editFooter .primary').click();");
      await check(
        'custom type, collection index and overflow',
        'typeName(detail)==="Dokument"&&groupsOf(detail).length===8&&!!$(".allMemberships").offsetWidth',
      );
      await ev("act('expandPane');");
      await check(
        'collection bar icon and count',
        "$('.collectBar .ico').getBoundingClientRect().width<24 && $('.allMemberships').offsetWidth>0",
      );
      await ev("$('.allMemberships').click()");
      await check(
        'collection chooser',
        "!pop.hidden && pop.querySelectorAll('.partsList button').length===8",
      );
      await ev("pop.querySelectorAll('.partsList button')[5].click()");
      await check('current part highlighted', "!pop.hidden&&!!pop.querySelector('[aria-current=true]')");
      await ev("pop.querySelector('[aria-current=true]').click()");
      await check('selected collection name', "$('.groupChoice span').textContent==='Kolekcja 5'");
      await shot('wide');
      await ev("setTheme('dark')");
      await shot('dark');
      await ev("act('expandPane');act('layout:grid');");
      await shot('grid');
      await ev("act('layout:table');pick(db.files.find(x=>!x.ep));");
      w.setContentSize(1000, 660);
      await ev(
        `token='test-value';tm=async path=>path.startsWith('search')?{results:[{id:1,title:'Próba'}]}:{title:'Próba',original_title:'Test',overview:'Długi opis '.repeat(60),release_date:'2006',vote_average:6.5,genres:[{name:'Akcja'}],images:{posters:Array.from({length:12},(_,i)=>({file_path:'/image'+i+'.jpg'}))}};edit('online');`,
      );
      await until('!!$(".match")');
      await ev("$('.match').click()");
      await until('!!$("#applyMeta")');
      await ev("$('.covers button:nth-child(3)').click()");
      await check('poster preview', "$('#coverPreview img').getAttribute('src').endsWith('/image2.jpg')");
      await until("$('#coverPreview img').complete");
      await check('decoded poster image', "$('#coverPreview img').naturalWidth>0");
      await shot('tmdb');
      await check(
        'visible import controls & no misleading save button',
        `$('#applyMeta').getBoundingClientRect().bottom<=innerHeight&&$('#applyMeta').offsetHeight>0&&!$('.editFooter .primary').offsetHeight&&$('#coverPreview').offsetWidth>45&&$('#coverPreview').offsetHeight>45&&!!$('#replace').offsetHeight&&!!$('.location').textContent`,
      );
      const oldPoster = await ev('detail.poster');
      await ev("$('#replace').click();$('#applyMeta').click()");
      await until("$('#editForm').dataset.step==='info'");
      await ev("$('.editFooter .primary').click()");
      await check('apply TMDB fixture', 'detail.title==="Próba"&&detail.scoreSource==="TMDB"');
      if (oldPoster === (await ev('detail.poster'))) throw Error('Poster was not saved');
      await ev("exportFile('saveas')");
      if (JSON.parse(fs.readFileSync(dest)).State.files.length !== 4) throw Error('Backup');
      await ev('save()');
      const loaded = new Promise((res) => web.once('did-finish-load', res));
      web.reload();
      await loaded;
      await until('typeof db!=="undefined"&&!!db');
      await check(
        'reload paths, settings and collection',
        'attached.size===4 && db.collections.length===8 && themeChoice==="dark"',
      );
      await ev('settings("general")');
      const h = await ev('box.offsetHeight');
      for (const tab of [
        'appearance',
        'shortcuts',
        'table',
        'files',
        'backup',
        'dictionary',
        'online',
        'about',
      ]) {
        await ev('settings("' + tab + '")');
        if ((await ev('box.offsetHeight')) !== h) throw Error('Panel jumped: ' + tab);
      }
      await ev("box.close();go('groups');setTheme('light')");
      await shot('groups');
      await ev("go('stats')");
      await shot('stats');
      await check(
        'statistics',
        "document.querySelectorAll('.statCharts .statPanel').length===4&&document.querySelectorAll('.statTotals strong').length===7 && document.querySelectorAll('.watchLegend button').length===3",
      );
      await ev("$('.watchTrack button').click()");
      await check(
        'clickable progress bar',
        "page==='start' && !!progressFilter && roots.length>0 && roots.every(x=>statusOf(x)===progressFilter)",
      );
      await ev("act('reset');go('stats')");
      await ev("$('.statsPage [data-stat=movies]').click();$('.statsPage [data-facet=genre]').click()");
      await check(
        'clickable genre chart',
        "page==='movies'&&genre&&roots.length>0&&roots.every(x=>genresOf(x).includes(genre))",
      );
      await ev("act('reset')");
      await ev(
        `go('start');act('filters');document.querySelector('[name=mediaType]').value='Dokument';$('#filterForm').requestSubmit()`,
      );
      await check(
        'row number and first title alignment',
        "!!$('#results .lp63') && $('#results th[data-field]').getBoundingClientRect().left-$('#results .lp63').getBoundingClientRect().left < 54",
      );
      await check(
        'file naming rules',
        "fileLabel(baseMask,{title:'Blade',originalTitle:'Blade',year:1998})==='Blade [1998]'&&parseSeries('Film/Blade SERIES/Blade [1998]')==='Blade'",
      );
      await check('type filter', 'roots.length===1 && typeName(roots[0])==="Dokument"');
      await ev('collection(db.collections[0].id)');
      await check('separate collection numbering', "!!collectionId&&!$('#results .lp63')");
      await ev(
        "go('start');act('filters');document.querySelector('[name=rating]').value='8';$('#filterForm').requestSubmit()",
      );
      await check('rating threshold', 'roots.length>0&&roots.every(m=>numPL(m.score)>=8)');
      await ev("filters();$('#clear63').click();$('#filterForm').requestSubmit()");
      await check('filter reset', 'roots.length===pool.length');
      await ev("act('reset');act('sort:bytes');act('layout:grid')");
      await check('grid sorting', 'roots.every((m,i)=>!i||totalBytes(roots[i-1])>=totalBytes(m))');
      await ev(
        `replaceLibrary({version:1,demo:true,files:[],marks:{},dict:{genre:[],country:[],language:[],audio:[]}})`,
      );
      await check('0.5 dictionary migration', 'db.dict.mediaType.includes("Dokument")&&roots.length===16');
      const legacy = JSON.parse(fs.readFileSync(dest, 'utf8'));
      legacy.State.collections[0].symbol = 'orbit';
      const fileData = JSON.stringify(legacy);
      await ev(`(async()=>{
    const picker=$('#catalogFile'),oldConfirm=window.confirm;
    window.confirm=()=>true;
    picker.click=()=>{
      const dt=new DataTransfer();
      dt.items.add(new File([${JSON.stringify(fileData)}],'Test.cinora'));
      picker.files=dt.files;
      picker.onchange();
    };
    try{await openFile()}finally{delete picker.click;window.confirm=oldConfirm}
 })()`);
      await check(
        'restore from saved .cinora',
        'attached.size===4 && db.collections.length===8 && db.collections.every(c=>c.symbol==="posters") && db.files.some(x=>x.title==="Próba")',
      );
      if (errors.length) throw Error(errors.join().slice(0, 500));
      console.log('PASS desktop smoke');
      app.exit(0);
    } catch (e) {
      console.error('FAIL', e);
      app.exit(1);
    }
  });
});
process.env.CINORA_TEST_LOCALE = 'pl';
require('../desktop/main.cjs');
