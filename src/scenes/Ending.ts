import Phaser from 'phaser';
import { drawSeascape } from './Title';
import { ui } from '../ui/ui';
import { ENDINGS } from '../data/story';
import { audio } from '../systems/audio';
import { saveGame } from '../systems/state';

export class Ending extends Phaser.Scene {
  constructor() { super('ending'); }
  async create(data: { id: string; epi: string[]; stats: string; dawn: boolean }) {
    drawSeascape(this, { dawn: data.dawn });
    ui.showHud(false); ui.prompt(null); ui.setGoal(null);
    document.getElementById('touch')?.remove();
    this.cameras.main.fadeIn(2400, 5, 6, 10);
    audio.setTheme(data.id === 'forgotten' ? 'night' : data.id === 'letgo' ? 'title' : 'lighthouse'); audio.setAmb(0.9, 0, 0.3);
    await ui.fade(false, 1600);
    await ui.ending(ENDINGS[data.id], data.epi, data.stats);
    await saveGame();
    this.cameras.main.fadeOut(1200, 5, 6, 10);
    this.time.delayedCall(1300, () => this.scene.start('title'));
  }
}
