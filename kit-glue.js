/* Ekphrasis on snicker-kit, the shared snicker02 desktop controls (its own copy in kit/, with the Simple / My setup / Full setups). Each panel section
   becomes a kit section (a floating palette on desktop, a tab on phones); the kit turns its sliders, toggles and lists
   into compact fields that drive the original inputs, so main.js keeps working as it is.
   MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
const $ = (id) => document.getElementById(id);
// shared by the kit glue files: fit a rendered canvas to the size picked in the kit's Export panel and save it
function skFit(src, w, h, smooth) {
  if (src.width === w && src.height === h) return src;
  let cur = src, cw = src.width, ch = src.height;
  if (smooth !== false) {
    while (cw / 2 >= w && ch / 2 >= h) {
      const t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = smooth !== false; g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return out;
}
function skSave(canvas, o, base) {
  return new Promise((res, rej) => canvas.toBlob((b) => {
    if (!b) { rej(new Error('encode failed')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = base + '.' + o.ext;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, o.mime, o.quality));
}

function start() {
  if (!window.SnickerKit) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:30px;font:15px system-ui;color:#ddd;background:#111;margin:0">The shared controls (snicker-kit.js) did not load from snicker02.github.io.</p>');
    return;
  }
  const E = window.ekphrasis;
  const ICONS = { Source: 'open', Style: 'sparkle', Arrangement: 'layers', Scan: 'lens', Harmony: 'color', Rhythm: 'anim', Instruments: 'detail', Space: 'warp', Visuals: 'light', Export: 'export' };
  const secs = [...document.querySelectorAll('#panel > .sec')];
  const credit = document.querySelector('#panel > .credit'); if (credit) secs[secs.length - 1].append(credit);
  const sections = secs.map((s, i) => { const t = s.querySelector(':scope > h3').textContent.trim(); return { id: 's' + i, title: t, icon: ICONS[t] || 'dot', el: s }; });
  const pic = E.pic, B = pic.btn, on = 'On the picture', still = async (o) => { await skSave(skFit(E.frameCanvas(), o.w, o.h), o, 'ekphrasis'); };
  const levels = {
    simple: ['top.undo', 'top.export', 'bar.photo', 'bar.play', 'bar.music', 'bar.fx', 'bar.tune', 'bar.surprise'],
    labels: { export: 'Save' },
    save: () => pic.strip('save'),   // video, music or picture
    items: [
      { id: 'bar.photo', label: 'Photo', group: on, tip: 'A picture, a video, your camera or a sample', els: [B.photo] },
      { id: 'bar.play', label: 'Play', group: on, tip: 'Play and stop', els: [B.play] },
      { id: 'bar.music', label: 'Music', group: on, tip: 'Every style of music', els: [B.music] },
      { id: 'bar.fx', label: 'Effects', group: on, tip: 'How the picture moves with the music', els: [B.fx] },
      { id: 'bar.tune', label: 'New tune', group: on, tip: 'Another tune in the same style', els: [B.tune] },
      { id: 'bar.surprise', label: 'Surprise me', group: on, tip: 'Other music and other effects', els: [B.surprise] },
      { id: 'roll', label: 'Notes as they play', group: on, tip: 'The strip under the picture', els: [$('rollwrap')] },
      { id: 'top.play', label: 'Play', group: 'Top bar', els: [$('play')] },
      { id: 'top.rec', label: 'Record', group: 'Top bar', tip: 'Records the view and the music live', els: [$('rec')] },
      { id: 'top.readout', label: 'Key, tempo and chord', group: 'Top bar', els: [$('readout')] }
    ],
    note: false,   // every style sets the instruments and more: "hidden in use" would always be on
    onChange: () => { pic.shut(); if (window.__kit && !window.__kit.itemShown('confirmMode')) E.applyPending(); }
  };
  const kit = window.SnickerKit.create({
    app: 'Ekphrasis', version: '2.1.0', levels, state: E.appState,
    viewer: $('viewwrap'),
    sections,
    presets: false,
    actions: {
      open: () => $('file').click(),
      shelf: window.SnickerShelf ? () => $('shelfBtn').click() : null
    },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: 8192,
      source: () => { const c = E.frameCanvas(); return [c.width, c.height]; },
      // a still of the view as it is now (the video, WAV and MIDI exports stay in the Export section)
      run: (o) => new Promise((res) => requestAnimationFrame(async () => {
        try { await still(o); kit.toast('Saved ' + o.w + ' × ' + o.h); }
        catch (e) { kit.toast('Export failed: ' + e.message); }
        res();
      }))
    },
    keys: [['Space', 'Play / stop'], ['Enter', 'Apply pending composition changes']],
    about: 'Turns an image or a video into music: the picture is read for colour, light and motion, a composer writes a piece in the genre you pick, and the view and piano roll play it back. Export saves MP4 video, WAV audio or MIDI (Export section); the top bar Export saves a still. Created with help from Claude AI.'
  });
  window.__kit = kit;
  ['play', 'rec', 'apply'].forEach((id) => kit.addTop($(id)));
  kit.addTop($('readout')).classList.add('sk-readout');
  pic.app.savePicture = () => requestAnimationFrame(async () => { const c = E.frameCanvas(), k = Math.min(2, 2560 / Math.max(c.width, c.height)), w = Math.round(c.width * k), hh = Math.round(c.height * k); try { await still({ w, h: hh, ext: 'png', mime: 'image/png' }); kit.toast('Saved ' + w + ' × ' + hh); } catch (e) { kit.toast('Saving did not work: ' + e.message); } });
  $('topbar').hidden = true; $('app').hidden = true;
}
(function wait(n) { if ((window.ekphrasis && window.ekphrasis.frameCanvas) || n > 400) start(); else setTimeout(() => wait(n + 1), 25); })(0);
