// 戰場上的緞帶與視窗（2026-12-30 從 scene.js 拆出來重畫）：波次開場的紅緞帶、暫停視窗。
import { FONT, makeBtn } from './skin.js?v=f7a5bbcb';

const T = (s, y, size, color, stroke = 0) => s.add.text(0, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#4a120a', strokeThickness: stroke, align: 'center' }).setOrigin(0.5).setResolution(1.5);

// 緞帶：滑入 → 停 → 滑出。sub 是緞帶下面的小字；boss 時大一號，後面壓一條暗帶
export function ribbon(scene, title, sub = '', boss = false, hold = 750) {
  if (scene._rib) { scene.tweens.killTweensOf(scene._rib); scene._rib.destroy(); }
  const k = boss ? 1.12 : 0.92, parts = [];
  if (boss || sub) parts.push(scene.add.rectangle(0, sub ? 24 : 0, 1500, sub ? 176 : 120, 0x1d0f06, boss ? 0.55 : 0.4));
  if (scene.textures.exists('ui_ribbon')) parts.push(scene.add.image(0, 0, 'ui_ribbon').setDisplaySize(500, 128));
  const t = T(scene, -6, 40, '#fff3d6', 6).setText(title);
  if (t.width > 330) t.setScale(330 / t.width);                     // 緞帶中間平的部分約 340 寬，字太長就縮
  parts.push(t);
  if (sub) { const u = T(scene, 82, 27, boss ? '#ffc9a8' : '#fff3d6', 5).setText(sub); if (u.width > 640) u.setScale(640 / u.width); parts.push(u); }
  const box = scene._rib = scene.add.container(-420, scene.g?.charms && !boss ? 214 : 330, parts).setDepth(61).setScale(scene.g?.charms && !boss ? k * 0.8 : k).setAlpha(0);
  scene.tweens.chain({ targets: box, tweens: [
    { x: 360, alpha: 1, duration: 260, ease: 'Back.easeOut' },
    { x: 366, duration: hold + (boss ? 350 : 0) },
    { x: 1140, alpha: 0, duration: 220, ease: 'Cubic.easeIn', onComplete: () => { if (scene._rib === box) scene._rib = null; box.destroy(); } }] });
}

// 暫停：規則不推進；離開會保留已拿到的獎勵（main.js 的 onLeave）
export class PauseBox {
  constructor(scene, { onPause, onQuit }) {
    this.onPause = onPause; this.scene = scene;
    const mask = scene.add.rectangle(360, 640, 720, 4000, 0x1a0e06, 0.66).setDepth(200).setInteractive();      // 擋住底下所有操作
    const paper = scene.textures.exists('ui_panel') ? scene.add.image(0, 0, 'ui_panel').setDisplaySize(560, 440) : scene.add.rectangle(0, 0, 540, 420, 0xf6eedb).setStrokeStyle(4, 0x34241a);
    const title = T(scene, -138, 42, '#3a2a1c').setText('遊戲暫停'), sub = T(scene, -78, 22, '#6b5038').setText('已經拿到的獎勵和經驗都會保留');
    this.card = scene.add.container(360, 600, [paper, title, sub]).setDepth(201);
    this.go = makeBtn(scene, { x: 360, y: 612, w: 340, h: 76, color: 'green', text: '繼續', size: 32, depth: 202, onDown: () => this.show(false) });
    this.quit = makeBtn(scene, { x: 360, y: 712, w: 340, h: 66, color: 'red', text: '離開本局', size: 26, depth: 202, onDown: () => { if (!this.sure) { this.sure = true; this.quit.label('真的要離開？再按一次'); return; } this.show(false); onQuit(); } });      // 按兩次才離開，免得誤觸
    this.mask = mask;
    this._vis(false);
  }
  _vis(on) { this.mask.setVisible(on); this.card.setVisible(on); this.go.show(on); this.quit.show(on); }
  show(on) {
    this.onPause(on); this._vis(on); this.sure = false; this.quit.label('離開本局');
    if (on) { this.card.setScale(0.9); this.scene.tweens.add({ targets: this.card, scale: 1, duration: 180, ease: 'Back.easeOut' }); }
  }
}
