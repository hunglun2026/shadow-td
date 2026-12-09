// 直式資訊：頂部（波次、倒數、經驗、音效）、符能列、城牆上的血量與兩個天書鈕
import { SHIFT } from './layout.js?v=0f3b49e6';
import { CFG } from '../core/config.js?v=0f3b49e6';
import { ELEMENTS, EL_NAME, EL_COLOR } from '../data/spells.js?v=0f3b49e6';
import { activateTianshu, canActivate } from '../core/game.js?v=0f3b49e6';
import { xpNeed } from '../core/buffs.js?v=0f3b49e6';
import { isMuted, setMuted, initAudio } from './audio.js?v=0f3b49e6';
import { SkillHud } from './skill-hud.js?v=0f3b49e6';
import { themeOf } from '../data/stages.js?v=0f3b49e6';

const FONT = '"Noto Sans TC", sans-serif';
const T = (s, x, y, size, color, o = 0.5) =>
  s.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#3a2a52', strokeThickness: 4 }).setOrigin(o, 0.5).setDepth(50);

export class Hud {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.wave = T(scene, 360, 22, 26, '#ffffff');
    this.bars = scene.add.graphics().setDepth(49);
    this.hp = T(scene, 360, 850 + SHIFT, 16, '#ffffff');
    this.energy = ELEMENTS.map((el, i) => T(scene, 36 + i * 114, 76, 16, '#ffffff', 0));
    this.mute = T(scene, 10, 22, 14, '#ffffff', 0).setInteractive({ useHandCursor: true });
    this.mute.on('pointerdown', () => { setMuted(!isMuted()); initAudio(); });
    this.xpTxt = T(scene, 710, 20, 14, '#ffffff', 1);
    this.tsBtns = game.tianshu.map((s, i) => this._makeTs(i));
    this.skillHud = new SkillHud(scene);
  }

  _makeTs(i) {
    const s = this.scene;
    const x = i === 0 ? 70 : 650, y = 836 + SHIFT;
    const r = s.add.rectangle(x, y, 116, 52, 0x6b5a8c).setStrokeStyle(4, 0xffffff).setDepth(45).setInteractive({ useHandCursor: true });
    const t = s.add.text(x, y - 9, '', { fontFamily: FONT, fontSize: '18px', fontStyle: '900', color: '#ffffff' }).setOrigin(0.5).setDepth(46);
    const u = s.add.text(x, y + 13, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '700', color: '#e9defc' }).setOrigin(0.5).setDepth(46);
    r.on('pointerdown', () => activateTianshu(this.g, i));
    return { r, t, u };
  }

  sync() {
    const g = this.g, c = CFG;
    this.wave.setText(g.wave ? `${g.stage}-${g.wave} ${g.wave >= c.STAGE_WAVES ? 'Boss' : themeOf(g.stage).name}` : '準備');
    const b = this.bars;
    b.clear();
    // 波次倒數條
    const wk = Math.max(0, Math.min(1, g.waveT / c.WAVE_LEN));
    b.fillStyle(0x3a2a52, 0.55).fillRoundedRect(230, 42, 260, 12, 6).fillStyle(0xffd23f, 1).fillRoundedRect(230, 42, 260 * wk, 12, 6);
    // 局內經驗（答對累積，滿了三選一強化）
    const need = xpNeed(g.lv, g.cfg.XP_Q), xk = Math.min(1, g.xp / need);
    b.fillStyle(0x3a2a52, 0.55).fillRoundedRect(500, 36, 210, 12, 6).fillStyle(0x9be8a0, 1).fillRoundedRect(500, 36, 210 * xk, 12, 6);
    this.xpTxt.setText(`等級 ${g.lv}　經驗 ${Math.floor(g.xp)}/${need}`);
    this.mute.setText(isMuted() ? '音效：關' : '音效：開');
    // 主角血量與護盾（城牆上）
    const hk = Math.max(0, g.hero.hp / g.hero.max);
    b.fillStyle(0x3a2a52, 0.6).fillRoundedRect(270, 826 + SHIFT, 180, 14, 7).fillStyle(hk > 0.4 ? 0x66e08a : 0xff6b6b, 1).fillRoundedRect(270, 826 + SHIFT, 180 * hk, 14, 7);
    if (g.hero.shield > 0) b.fillStyle(0x3a2a52, 0.6).fillRoundedRect(270, 842 + SHIFT, 180, 6, 3).fillStyle(0x6bb8ff, 1).fillRoundedRect(270, 842 + SHIFT, 180 * Math.min(1, g.hero.shield / g.hero.max), 6, 3);
    this.hp.setPosition(360, 858 + SHIFT).setText(g.hero.shield > 0 ? `${Math.ceil(g.hero.hp)} +${Math.ceil(g.hero.shield)}盾` : `${Math.ceil(g.hero.hp)}`);
    // 符能（戰場上方一排）
    ELEMENTS.forEach((el, i) => {
      const x = 36 + i * 114;
      b.fillStyle(EL_COLOR[el], 1).fillCircle(x - 12, 76, 11);
      this.energy[i].setText(`${EL_NAME[el]}${Math.floor(g.energy[el])}`);
    });
    this.skillHud.sync(g, b);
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
