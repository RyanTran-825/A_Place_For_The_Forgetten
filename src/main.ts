import Phaser from 'phaser';
import '@fontsource/vt323/vietnamese-400.css';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/vt323/latin-ext-400.css';
import '@fontsource/cormorant-garamond/vietnamese-400.css';
import '@fontsource/cormorant-garamond/vietnamese-400-italic.css';
import '@fontsource/cormorant-garamond/vietnamese-600.css';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-ext-400.css';
import '@fontsource/cormorant-garamond/latin-ext-400-italic.css';
import '@fontsource/cormorant-garamond/latin-ext-600.css';
import './ui/style.css';
import { Boot } from './scenes/Boot';
import { Title } from './scenes/Title';
import { World } from './scenes/World';
import { Ending } from './scenes/Ending';
import { ui } from './ui/ui';
import { audio } from './systems/audio';
import * as ST from './systems/state';
(window as any).__st = ST; (window as any).__ui = ui;

const stage = document.getElementById('stage')!;
const uiRoot = document.getElementById('ui')!;
function layout() {
  const W = window.innerWidth, H = window.innerHeight; const r = 16 / 9;
  let w = W, h = W / r; if (h > H) { h = H; w = H * r; }
  stage.style.width = Math.floor(w) + 'px'; stage.style.height = Math.floor(h) + 'px';
  document.documentElement.style.setProperty('--u', (w / 480).toFixed(3) + 'px');
}
layout(); window.addEventListener('resize', layout);
ui.init(uiRoot);
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => audio.resume(), { once: false, passive: true }));

const boot = () => new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: 480, height: 270, pixelArt: true, roundPixels: true, backgroundColor: '#07080d',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 480, height: 270 },
  scene: [Boot, Title, World, Ending], audio: { noAudio: true }, fps: { target: 60 },
});
document.fonts?.ready.then(boot, boot) ?? boot();
