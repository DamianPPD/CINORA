'use strict';
// Fictional entries have no File objects. Their profiles never enter disk totals or file matching.
const demoProfiles = [
  ['3840 × 2160', 'HEVC', 'DTS-HD MA', 'MKV', '16:9', '5.1', 23800],
  ['1920 × 1080', 'AVC', 'AC-3', 'MKV', '16:9', '5.1', 7600],
  ['1920 × 800', 'AVC', 'AAC', 'MP4', '2,40:1', '2.0', 5900],
  ['3840 × 1600', 'HEVC', 'E-AC-3', 'MKV', '2,40:1', '5.1', 18100],
  ['1280 × 720', 'AVC', 'AAC', 'MP4', '16:9', '2.0', 3200],
];
function demoSpec(m) {
  const i = Number(m.uid.slice(1)) - 1;
  const [size, codec, soundCodec, format, aspect, channels, bitrate] =
    demoProfiles[[0, 1, 3, 1, 4, 2, 0, 2, 3, 1, 4, 0, 2, 3, 1, 4][i] ?? 1];
  return {
    size,
    codec,
    soundCodec,
    format,
    aspect,
    channels,
    bitrate: bitrate * 1000,
    fps: [1, 5, 11, 15].includes(i) ? 25 : 23.976,
    bytes: Math.round((bitrate * 1000 * duration(m)) / 8),
  };
}
function displayBytes(m) {
  return m.file ? m.file.Size : demoSpec(m).bytes;
}
function specsPanel(t) {
  const info = t.file ? t : demoSpec(t);
  const fmt = tech(t, 'format'),
    quality = tech(t, 'quality'),
    size = formatBytes(displayBytes(t));
  const rows = [
    [uiText('Rozdzielczość'), tech(t, 'resolution')],
    [uiText('Proporcje'), numericLabel(info.aspect)],
    [uiText('Kodek wideo'), info.codec],
    [uiText('Klatki/s'), tech(t, 'fps')],
    [uiText('Dźwięk'), info.soundCodec],
    [uiText('Kanały'), info.channels?.toString().replace(/ kan\.$/, ' ' + uiText('kan.'))],
    [
      uiText('Przepływność'),
      info.bitrate
        ? (info.bitrate / 1e6).toLocaleString(uiLocale(), { maximumFractionDigits: 2 }) + ' Mb/s'
        : '',
    ],
    [uiText('Czas'), duration(t) ? time(duration(t)) : ''],
  ];
  const head = t.ep ? ' · ' + esc(t.ep) : '';
  return `<details class="specs specsPanel" ${db.specsOpen !== false ? 'open' : ''}>
 <summary><span class="specsTitle">${uiText('Parametry techniczne')}${head}</span>${icon('down')}
 <span class="specsStrip">${[quality, tech(t, 'resolution'), fmt, tech(t, 'codec'), info.soundCodec, size]
   .map((v) => v || '—')
   .map((s) => '<span>' + esc(s) + '</span>')
   .join('')}</span></summary>
 <dl class="specFacts">${rows.map(([k, v]) => line(k, v || '—')).join('')}</dl></details>`;
}
document.addEventListener(
  'toggle',
  (e) => {
    const d = e.target;
    if (!d.matches?.('.specsPanel') || !d.isConnected || (db.specsOpen !== false) === d.open) return;
    db.specsOpen = d.open;
    save();
  },
  true,
);
