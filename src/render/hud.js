// 畫面上方與底部的資訊：波次、倒數、主角血量、符能、補牌倒數、天書按鈕
import { CFG } from '../core/config.js?v=07d879a6';
import { ELEMENTS, EL_NAME, EL_COLOR } from '../data/spells.js?v=07d879a6';
import { activateTianshu, canActivate } from '../core/game.js?v=07d879a6';
import { xpNeed } from '../core/buffs.js?v=07d879a6';
import { isMuted, setMuted, initAudio } from './audio.js?v=07d879a6';

const FONT = '"Noto Sans TC", sans-serif';
const T = (s, x, y, size, color, o = 0.5) =>
  s.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#3a2a52', strokeThickness: 4 }).setOrigin(o, 0.5).setDepth(50);

export class Hud {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.wave = T(scene, 640, 26, 28, '#ffffff');
    this.bars = scene.add.graphics().setDepth(49);
    this.hp = T(scene, 170, 316, 18, '#ffffff');
    this.energy = ELEMENTS.map((el, i) => T(scene, 262 + i * 100, 702, 18, '#ffffff', 0));
    this.mute = T(scene, 20, 28, 16, '#ffffff', 0).setInteractive({ useHandCursor: true });
    this.mute.on('pointerdown', () => { setMuted(!isMuted()); initAudio(); });
    this.drawTxt = T(scene, 1150, 505, 15, '#ffffff');
    this.xpTxt = T(scene, 1100, 28, 16, '#ffffff');
    this.tsBtns = game.tianshu.map((s, i) => this._makeTs(i));
  }

  _makeTs(i) {
    const s = this.scene;
    const y = 568 + i * 66;
    const r = s.add.rectangle(72, y, 120, 54, 0x6b5a8c).setStrokeStyle(4, 0xffffff).setDepth(45).setInteractive({ useHandCursor: true });
    const t = s.add.text(72, y - 8, '', { fontFamily: FONT, fontSize: '19px', fontStyle: '900', color: '#ffffff' }).setOrigin(0.5).setDepth(46);
    const u = s.add.text(72, y + 14, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: '#e9defc' }).setOrigin(0.5).setDepth(46);
    r.on('pointerdown', () => activateTianshu(this.g, i));
    return { r, t, u };
  }

  sync() {
    const g = this.g, c = CFG;
    this.wave.setText(g.wave ? `第 ${g.wave} 波` : '準備');
    const b = this.bars;
    b.clear();
    // 波次倒數條
    const wk = Math.max(0, Math.min(1, g.waveT / c.WAVE_LEN));
    b.fillStyle(0x3a2a52, 0.55).fillRoundedRect(500, 48, 280, 12, 6).fillStyle(0xffd23f, 1).fillRoundedRect(500, 48, 280 * wk, 12, 6);
    // 主角血量
    const hk = g.hero.hp / g.hero.max;
    b.fillStyle(0x3a2a52, 0.6).fillRoundedRect(110, 296, 120, 14, 7).fillStyle(hk > 0.4 ? 0x66e08a : 0xff6b6b, 1).fillRoundedRect(110, 296, 120 * hk, 14, 7);
    if (g.hero.shield > 0) b.fillStyle(0x3a2a52, 0.6).fillRoundedRect(110, 314, 120, 8, 4).fillStyle(0x6bb8ff, 1).fillRoundedRect(110, 314, 120 * Math.min(1, g.hero.shield / g.hero.max), 8, 4);
    this.hp.setText(g.hero.shield > 0 ? `${Math.ceil(g.hero.hp)} +${Math.ceil(g.hero.shield)}盾` : `${Math.ceil(g.hero.hp)}`);
    // 局內經驗（答對累積，滿了三選一強化）
    const need = xpNeed(g.lv), xk = Math.min(1, g.xp / need);
    b.fillStyle(0x3a2a52, 0.55).fillRoundedRect(980, 48, 240, 12, 6).fillStyle(0x9be8a0, 1).fillRoundedRect(980, 48, 240 * xk, 12, 6);
    this.xpTxt.setText(`強化 Lv ${g.lv}　答對 ${g.xp}/${need}`);
    // 補牌倒數
    const full = g.hand.length >= g.mods.handCap;
    const dk = full ? 1 : 1 - Math.max(0, g.drawT) / g.mods.drawEvery;
    b.fillStyle(0x3a2a52, 0.55).fillRoundedRect(1090, 520 - 28, 120, 10, 5).fillStyle(0x9be8ff, 1).fillRoundedRect(1090, 520 - 28, 120 * dk, 10, 5);
    this.drawTxt.setText(full ? '補牌暫停・答題可超過' : '下一張').setPosition(1150, 520 - 44);
    this.mute.setText(isMuted() ? '音效：關' : '音效：開');
    // 符能
    ELEMENTS.forEach((el, i) => {
      const x = 250 + i * 100;
      b.fillStyle(EL_COLOR[el], 1).fillCircle(x - 12, 702, 11);
      this.energy[i].setText(`${EL_NAME[el]}${Math.floor(g.energy[el])}`).setPosition(x + 6, 702);
    });
    // 天書
    g.tianshu.forEach((s, i) => {
      const ui = this.tsBtns[i];
      const ready = canActivate(g, i);
      const reqTxt = Object.entries(s.def.req).map(([el, n]) => `${EL_NAME[el]}${n}`).join(' ');
      ui.t.setText(s.def.name);
      if (s.on) { ui.r.setFillStyle(0x3fb86a); ui.u.setText(`自動 ${Math.max(0, s.t).toFixed(0)}秒`); }
      else if (ready) { ui.r.setFillStyle(0xff9a3d); ui.u.setText('點我啟動'); }
      else { ui.r.setFillStyle(0x6b5a8c); ui.u.setText(`需要 ${reqTxt}`); }
    });
  }
}
