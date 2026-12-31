'use strict';
const decoded = new Audio();
let audioIndex = -1,
  audioEpoch = 0;
const soundPlayer = () => (audioIndex >= 0 ? decoded : video);
const audioTracks = (m) => (Array.isArray(m?.streams) ? m.streams : []);
const needsDecoder = (t) => /AC-?3|DTS|TRUEHD|MLP/i.test(t?.format || '');
const sinkKey = 'cinora.sink';
async function useSink(element, key = localStorage.getItem(sinkKey) || '') {
  if (!element.setSinkId && key)
    throw Error(uiText('Użyj miksera głośności Windows, aby ustawić wyjście CINORY.'));
  if (!element.setSinkId || element.sinkId === key) return;
  try {
    await element.setSinkId(key);
  } catch {
    await element.setSinkId('');
    if (key) throw Error(uiText('Wybrane urządzenie jest niedostępne. Użyto domyślnego.'));
  }
}
async function outputs(el) {
  const sinks = (await navigator.mediaDevices.enumerateDevices()).filter(
    (d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default',
  );
  el.innerHTML =
    `<option value="">${uiText('Domyślne Windows')}</option>` +
    sinks
      .map(
        (d, i) =>
          '<option value="' +
          esc(d.deviceId) +
          '">' +
          esc(d.label || `${uiText('Wyjście')} ` + (i + 1)) +
          '</option>',
      )
      .join('');
  if (!sinks.length) {
    el.insertAdjacentHTML(
      'afterend',
      `<small>${uiText('Jeśli brakuje karty, wybierz wyjście dla CINORY w mikserze głośności Windows.')}</small>`,
    );
  }
  const saved = localStorage.getItem(sinkKey);
  if (saved && sinks.some((x) => x.deviceId === saved)) el.value = saved;
  el.onchange = async () => {
    try {
      await useSink(video, el.value);
      await useSink(decoded, el.value);
      localStorage.setItem(sinkKey, el.value);
    } catch (e) {
      el.value = '';
      localStorage.removeItem(sinkKey);
      await Promise.allSettled([useSink(video, ''), useSink(decoded, '')]);
      audioMsg(e.message);
    }
  };
}
function audioMsg(msg) {
  const out = document.querySelector('#audioPanel #audioMsg') || (box.open && box.querySelector('#audioMsg'));
  if (out) out.textContent = msg;
  else if (playing) flash(msg);
}
async function testTone(output) {
  const ctx = new AudioContext();
  try {
    if (ctx.setSinkId) await ctx.setSinkId(output.value);
    await ctx.resume();
    const gain = ctx.createGain(),
      o = ctx.createOscillator(),
      t = ctx.currentTime;
    o.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.05);
    gain.gain.linearRampToValueAtTime(0, t + 0.65);
    o.frequency.setValueAtTime(440, t);
    o.frequency.setValueAtTime(660, t + 0.26);
    o.start();
    o.stop(t + 0.7);
    await new Promise((resolve) => (o.onended = resolve));
  } catch {
    audioMsg(uiText('Sprawdź urządzenie i głośność w Windows.'));
  } finally {
    ctx.close();
  }
}
function audioSettings() {
  return `<section class="setCard audioCard">
   <h4>${lc('volume-2')} ${uiText('Wyjście dźwięku')}</h4>
   <p class="hint">${uiText('Wybierz głośniki lub słuchawki. CINORA zapamięta wybór na tym komputerze.')}</p>
   <div class="outputRow"><select id="outDevice" aria-label="${uiText('Wyjście dźwięku')}"><option>${uiText('Domyślne Windows')}</option></select>
   <button type="button" class="btn" id="testTone">${lc('audio-lines')}${uiText('Test dźwięku')}</button></div>
   <p id="audioMsg" class="hint" role="status"></p></section>
   <section class="setCard audioCard"><h4>${lc('headphones')} ${uiText('Kodeki audio')} <small id="decoderState">${uiText('Sprawdzam…')}</small></h4>
   <p class="hint">${uiText('Moduł FFmpeg umożliwia odtwarzanie AC-3 i DTS w stereo oraz zmianę ścieżki audio.')}</p>
   <div class="decoderTools"><button type="button" class="btn" id="installDecoder" hidden>${uiText('Pobierz FFmpeg')}</button>
   <span id="codecInfo" class="hint" role="status"></span></div>
   <progress hidden aria-label="${uiText('Pobieranie i sprawdzanie FFmpeg')}"></progress></section>`;
}
async function setupAudio(host = box) {
  const ui = (s) => host.querySelector(s);
  const out = ui('#outDevice'),
    btn = ui('#installDecoder'),
    state = ui('#decoderState'),
    info = ui('#codecInfo'),
    progress = ui('.audioCard progress');
  ui('#testTone').onclick = () => testTone(out);
  outputs(out).catch(() => audioMsg(uiText('Brak listy urządzeń. Użyj miksera Windows.')));
  const status = (ready) => {
    btn.hidden = ready;
    state.textContent = ready ? uiText('Gotowy') : uiText('Brak modułu');
    state.classList.toggle('ready', ready);
    info.textContent = ready
      ? uiText('Moduł jest dostępny na tym komputerze.')
      : uiText('Jednorazowo z GitHuba · 6.1.1 · 79 MB');
  };
  if (!desktop) {
    state.textContent = uiText('Uruchom CINORA.cmd');
    return;
  }
  try {
    status(await desktop.audioReady());
  } catch {
    state.textContent = uiText('Nie udało się sprawdzić modułu');
    return;
  }
  btn.onclick = async () => {
    btn.disabled = true;
    progress.hidden = false;
    state.textContent = uiText('Pobieranie');
    info.textContent = uiText('Pobieram i sprawdzam moduł…');
    try {
      await desktop.installAudio();
      status(true);
    } catch {
      state.textContent = uiText('Błąd pobierania');
      info.textContent = uiText('Sprawdź połączenie z GitHubem i spróbuj ponownie.');
      return;
    } finally {
      progress.hidden = true;
      btn.disabled = false;
    }
    if (playing && btn.isConnected && host.id === 'audioPanel' && $('#track63')) {
      $('#track63').disabled = false;
      const ix = audioTracks(playing).findIndex(needsDecoder);
      if (ix >= 0) {
        $('#track63').value = String(ix);
        await selectStream(ix);
      }
    }
  };
}
function stopStream() {
  audioEpoch++;
  audioIndex = -1;
  decoded.pause();
  decoded.removeAttribute('src');
  decoded.load();
  desktop?.stopAudio().catch(() => {});
  $('#audioPanel')?.remove();
}
async function selectStream(index) {
  if (!playing) return;
  const m = playing,
    epoch = ++audioEpoch,
    muted = soundPlayer().muted;
  if (index >= 0) {
    try {
      const url = await desktop.startAudio(realPath(m), { index, seconds: video.duration });
      if (epoch !== audioEpoch) return;
      audioIndex = index;
      video.muted = true;
      decoded.muted = muted;
      decoded.volume = db.vol;
      decoded.playbackRate = video.playbackRate;
      decoded.src = url;
      decoded.currentTime = video.currentTime;
      if (!video.paused) {
        await decoded.play();
        if (epoch === audioEpoch && Math.abs(decoded.currentTime - video.currentTime) > 0.065)
          decoded.currentTime = video.currentTime;
      }
    } catch {
      if (epoch === audioEpoch) {
        audioMsg(uiText('Nie udało się uruchomić dźwięku. Wybierz inną ścieżkę.'));
        await selectStream(-1);
      }
      return;
    }
  } else {
    audioIndex = -1;
    decoded.pause();
    decoded.removeAttribute('src');
    decoded.load();
    desktop.stopAudio();
    video.muted = muted;
    video.volume = db.vol;
  }
  if (epoch !== audioEpoch) return;
  m.trackIndex = index;
  save();
  sound();
  if ($('#track63')) $('#track63').value = String(index);
}
async function initSound(m) {
  const epoch = ++audioEpoch;
  for (const el of [video, decoded]) useSink(el).catch((e) => audioMsg(e.message));
  if (!m.file || !desktop) return;
  if (!audioTracks(m).length) await analyzeTracks(m);
  if (playing !== m || epoch !== audioEpoch) return;
  const streams = audioTracks(m);
  const ix =
    Number.isInteger(m.trackIndex) && m.trackIndex < streams.length
      ? m.trackIndex
      : needsDecoder(streams[0])
        ? 0
        : -1;
  if (ix >= 0) {
    const ready = await desktop.audioReady();
    if (epoch !== audioEpoch) return;
    if (ready) await selectStream(ix);
    else
      flash(`${uiText('Dźwięk')} ` + streams[ix].format + ` ${uiText('· kliknij Audio i pobierz FFmpeg')}`);
  }
}
async function showAudio() {
  if ($('#audioPanel')) {
    $('#audioPanel').remove();
    return;
  }
  const m = playing;
  const wrap = document.createElement('section');
  wrap.id = 'audioPanel';
  screenBox.append(wrap);
  const streams = audioTracks(m);
  const rows = streams
    .map(
      (t, i) =>
        '<option value="' +
        i +
        '">' +
        esc(
          [
            i + 1 + '. ' + (t.lang || 'Audio'),
            t.title,
            t.format,
            t.channels ? t.channels + ` ${uiText('kan.')}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        ) +
        '</option>',
    )
    .join('');
  wrap.innerHTML =
    '<h3>' +
    lc('headphones') +
    `${uiText('Dźwięk')}<button aria-label="${uiText('Zamknij')}" class="icon">` +
    icon('close') +
    `</button></h3><label>${uiText('Ścieżka audio')}<select id="track63" disabled><option value="-1">${uiText('Domyślna odtwarzacza')}</option>` +
    rows +
    '</select></label>' +
    audioSettings();
  wrap.querySelector('button').onclick = () => wrap.remove();
  const list = $('#track63');
  list.value = String(audioIndex);
  list.onchange = () => selectStream(+list.value);
  await setupAudio(wrap);
  list.disabled = !streams.length || !(await desktop.audioReady());
}
for (const ev of ['pause', 'waiting', 'seeking', 'ended']) video.addEventListener(ev, () => decoded.pause());
for (const ev of ['playing', 'seeked', 'timeupdate', 'ratechange'])
  video.addEventListener(ev, () => {
    if (audioIndex < 0 || video.seeking || !playing) return;
    decoded.playbackRate = video.playbackRate;
    if (
      decoded.readyState >= 1 &&
      (ev === 'seeked' ||
        (Math.abs(decoded.currentTime - video.currentTime) > 0.105 &&
          decoded.readyState >= 3 &&
          !decoded.seeking))
    )
      decoded.currentTime = video.currentTime;
    if (!video.paused && video.readyState >= 3 && decoded.paused && !decoded.ended && !decoded.error)
      decoded.play().catch(() => {});
  });
decoded.onvolumechange = sound;
decoded.onerror = () => {
  if (audioIndex >= 0) audioMsg(uiText('Nie udało się zdekodować dźwięku. Otwórz menu Audio.'));
};
