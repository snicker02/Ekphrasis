// Ekphrasis — the controls on the picture for Simple and My setup (kit-glue.js decides which show): Play, music styles,
// effects as pictures of your own source, New tune and Surprise me.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { h, buildBar, setBtn, Gallery } from './simple.js?v=2.1.0';
import { GENRES, GENRE_ORDER } from '../engine/genres.js';
import { FX_PRESETS, activeEffects, applyPreset, emptyStack } from '../fx.js';

const any = (a) => a[Math.floor(Math.random() * a.length)];
const FLASHES = Object.keys(FX_PRESETS).filter((k) => FX_PRESETS[k][1].strobe);   // never picked by Surprise me
const MUSIC = [['', ['auto']], ['Calm', ['ambient', 'lofi', 'jazz', 'classical', 'gamelan']], ['Beats', ['synthwave', 'house', 'dnb', 'trap', 'chiptune']], ['No rules', ['ekphrasis']]];
const NAME = { auto: 'Let the picture choose', ekphrasis: 'Free' }, NOTE = { auto: 'Picks the style that suits the colors and light.' };
export const musicName = (id) => NAME[id] || GENRES[id].label;
const fxName = (id) => (id === 'none' ? 'No effects' : FX_PRESETS[id][0]);

export class OnPicture {
  constructor(app) {
    this.app = app; const view = document.getElementById('viewwrap'), stage = document.getElementById('stage');
    const { bar, btn } = buildBar(stage, [
      ['photo', 'photo', 'Photo', 'Choose what the music is made from', () => this.strip('photo')],
      ['play', 'play', 'Play', 'Play the music (Space)', () => app.toggle()],
      ['music', 'sound', 'Music', 'Pick a style of music', () => { this.shut(); this.music.open(); }],
      ['fx', 'pictures', 'Effects', 'Pick how the picture moves with the music', () => { this.shut(); this.effects.open(); }],
      ['tune', 'evolve', 'New tune', 'Another tune in the same style, from the same picture', () => { this.shut(); app.newTune(); }],
      ['surprise', 'surprise', 'Surprise me', 'Other music and other effects', () => { this.shut(); this.surprise(); }]
    ]);
    this.bar = bar; this.btn = btn;
    const b = (text, title, fn) => h('button', { type: 'button', text, title, onclick: fn }), S = (id, label, ...k) => h('div', { class: 'sb-strip', role: 'group', 'aria-label': label, hidden: true, 'data-strip': id }, ...k);
    this.strips = {
      photo: S('photo', 'Photo', b('Picture or video…', 'Choose one from your device', () => { this.shut(); app.openFile(); }), b('Camera', 'Make music from your camera', () => { this.shut(); app.webcam(); }), b('New sample', 'Another built-in picture', () => app.sample())),
      save: S('save', 'Save', this.video = b('Video with music', 'Saves an MP4 (or records it live)', () => { this.shut(); app.saveVideo(); }), this.wav = b('Music only', 'Saves the sound as a WAV file', () => app.saveMusic(this.wav)), b('Picture', 'Saves the view as it is now (PNG)', () => { this.shut(); app.savePicture(); }))
    };
    this.start = h('div', { class: 'sb-start' }, h('b', { text: 'Make music from a picture' }), h('div', {}, h('button', { type: 'button', class: 'go', text: 'Choose a picture…', onclick: () => app.openFile() }), h('button', { type: 'button', text: '▶ Play this one', onclick: () => app.toggle() })));
    stage.append(...Object.values(this.strips), this.start);
    this.music = new Gallery({ host: view, title: 'Music', version: app.version, current: () => app.S.genre, onPick: (id) => { app.setMusic(id); app.toast(musicName(id)); },
      groups: () => MUSIC.map(([g, l]) => [g, l.map((id) => ({ key: id, name: musicName(id), note: NOTE[id] || GENRES[id].blurb }))]) });
    this.music.root.classList.add('sb-words');
    this.effects = new Gallery({ host: view, title: 'Effects', version: app.version, current: () => app.S.fxPreset, onPick: (id) => { app.setEffects(id); app.toast(fxName(id)); },
      groups: () => [['', Object.keys(FX_PRESETS).map((id) => ({ key: id, name: fxName(id), note: FLASHES.includes(id) ? '⚠ Flashing lights' : '' }))]] });
    const open = this.effects.open.bind(this.effects), close = this.effects.close.bind(this.effects);
    this.effects.open = () => { open(); this.draw(); }; this.effects.close = () => { close(); this.token = null; };
    this.sync();
  }
  open() { return this.music.isOpen || this.effects.isOpen; }
  shut() { for (const s of Object.values(this.strips)) s.hidden = true; this.btn.photo.classList.remove('on'); }
  strip(id) { const s = this.strips[id], was = s.hidden; this.shut(); s.hidden = !was; this.btn.photo.classList.toggle('on', id === 'photo' && was); if (id === 'save') this.video.textContent = this.app.recording() ? 'Stop recording' : this.app.live() ? 'Record video' : 'Video with music'; }
  touched() { this.start.remove(); }
  sync() { const on = this.app.playing(), b = this.btn.play; if (this.on === on) return; this.on = on; setBtn(b, on ? 'stop' : 'play', on ? 'Stop' : 'Play'); b.classList.toggle('on', on); if (on) this.touched(); }
  // the effects on your own picture, at the moment of a drum beat
  async draw() {
    const me = this.token = {}, tiles = [...this.effects.list.querySelectorAll('.sb-t')], cv = tiles.map((b) => { const c = h('canvas', { width: 240, height: 150 }); b.prepend(c); return c; });
    for (const [i, b] of tiles.entries()) {
      await new Promise((r) => setTimeout(r, 0)); if (this.token !== me) return;
      const c = this.app.shot(activeEffects(applyPreset(emptyStack(), b.dataset.key))); if (!c) { cv.forEach((x) => x.remove()); return; }
      cv[i].getContext('2d').drawImage(c, 0, 0, 240, 150);
    }
  }
  surprise() {
    const S = this.app.S, g = any(GENRE_ORDER.filter((x) => x !== 'ekphrasis' && x !== this.app.genre())), f = any(Object.keys(FX_PRESETS).filter((x) => x !== 'none' && x !== S.fxPreset && !FLASHES.includes(x)));
    this.app.surprise(g, f); this.app.toast(musicName(g) + ' · ' + fxName(f));
  }
}
