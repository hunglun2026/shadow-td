// 直式資訊：頂部（波次、倒數、經驗、音效）、符能列、城牆上的血量與兩個天書鈕
import { SHIFT } from './layout.js?v=17b249c1';
import { CFG } from '../core/config.js?v=17b249c1';
import { ELEMENTS, EL_NAME, EL_COLOR } from '../data/spells.js?v=17b249c1';
import { activateTianshu, canActivate } from '../core/game.js?v=17b249c1';
import { xpNeed } from '../core/buffs.js?v=17b249c1';
import { isMuted, setMuted, initAudio } from './audio.js?v=17b249c1';
import { SkillHud } from './skill-hud.js?v=17b249c1';
import { TIANSHU_ICON } from '../data/icons.js?v=17b249c1';
import { drawChain } from './chainfx.js?v=17b249c1';
import { themeOf } from '../data/stages.js?v=17b249c1';

const FONT = '"Noto Sans TC", sans-serif';
const T = (s, x, y, size, color, o = 0.5) =>
  s.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b2622', strokeThickness: 4 }).setOrigin(o, 0.5).setDepth(50);

export class Hud {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.wave = T(scene, 360, 24, 34, '#ffffff');       // 畫布 720 寬，手機上縮成約 54%：字至少要 22 才看得清
    this.bars = scene.add.graphics().setDepth(49);
    this.hp = T(scene, 360, 850 + SHIFT, 22, '#ffffff');
    this.energy = ELEMENTS.map((el, i) => T(scene, 30 + i * 118, 74, 24, '#ffffff', 0));
    this.mute = T(scene, 10, 24, 22, '#ffffff', 0).setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Rectangle(-10, -14, 150, 54), hitAreaCallback: Phaser.Geom.Rectangle.Contains });   // 看不見的可點範圍放大（手機上畫布縮小）
    this.mute.on('pointerdown', () => { setMuted(!isMuted()); initAudio(); });
    this.xpTxt = T(scene, 710, 24, 22, '#ffffff', 1);
    this.tsBtns = game.tianshu.map((s, i) => this._makeTs(i));
    this.skillHud = new SkillHud(scene);
  }

  _makeTs(i) {
    const s = this.scene;
    const x = i === 0 ? 70 : 650, y = 836 + SHIFT;
    const r = s.add.rectangle(x, y, 116, 52, 0x5c5245).setStrokeStyle(3, 0x2b2622).setDepth(45).setInteractive({ useHandCursor: true });
    const icon = TIANSHU_ICON[this.g.tianshu[i].def.id], art = s.textures.exists(icon);
    if (art) s.add.image(x - 36, y, icon).setDisplaySize(36, 36).setDepth(46);      // 美術 v2 天書圖示（左邊），字往右移
    const tx = art ? x + 14 : x;
    const t = s.add.text(tx, y - 11, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '900', color: '#ffffff' }).setOrigin(0.5).setDepth(46);
    const u = s.add.text(tx, y + 14, '', { fontFamily: FONT, fontSize: '17px', fontStyle: '700', color: "#f3ead3" }).setOrigin(0.5).setDepth(46);
    r.on('pointerdown', () => activateTianshu(this.g, i));
    return { r, t, u };
  }

  // 娛樂模式沒有答題面板：在手牌上方畫「下一張符咒」倒數條（手牌滿了就停在滿並顯示提示）
  supply(b) {
    const g = this.g;
    if (!g.cfg.FUN) { if (this.sup) this.sup.setVisible(false); return; }
    if (!this.sup) this.sup = this.scene.add.text(360, 1017, '', { fontFamily: FONT, fontSize: '16px', fontStyle: '900', color: '#2b2622', stroke: '#ffffff', strokeThickness: 3 }).setOrigin(0.5).setDepth(51);
    const full = g.hand.length >= g.mods.handCap, k = full ? 1 : 1 - Math.max(0, g.autoT) / g.cfg.FUN_EVERY;
    b.fillStyle(0x2b2622, 0.55).fillRoundedRect(130, 996, 460, 22, 11).fillStyle(full ? 0xffc23a : 0x9be8ff, 1).fillRoundedRect(130, 996, 460 * k, 22, 11);
    this.sup.setVisible(true).setText(full ? '手牌滿了，再來的牌會讓牌升階' : '下一張符咒').setPosition(360, 1007);
  }

  sync() {
    const g = this.g, c = CFG;
    this.wave.setText(!g.wave ? '準備' : g.look ? `每日挑戰 ${g.wave}/${g.cfg.STAGE_WAVES}${g.wave >= g.cfg.STAGE_WAVES ? ' Boss' : ''}` : g.cfg.TOWER ? `試煉塔 ${g.wave} 層${g.bossWave ? ' Boss' : ''}` : `${g.stage}-${g.wave} ${g.wave >= c.STAGE_WAVES ? 'Boss' : themeOf(g.stage).name}`);
    const b = this.bars;
    b.clear();
    // 波次倒數條
    const wk = Math.max(0, Math.min(1, g.waveT / c.WAVE_LEN));
    b.fillStyle(0x2b2622, 0.55).fillRoundedRect(230, 48, 260, 14, 7).fillStyle(0xffd23f, 1).fillRoundedRect(230, 48, 260 * wk, 14, 7);
    // 局內經驗（答對累積，滿了三選一強化）
    const need = xpNeed(g.lv, g.cfg.XP_Q), xk = Math.min(1, g.xp / need);
    b.fillStyle(0x2b2622, 0.55).fillRoundedRect(500, 42, 210, 12, 6).fillStyle(0x9be8a0, 1).fillRoundedRect(500, 42, 210 * xk, 12, 6);
    this.xpTxt.setText(`Lv${g.lv}  ${Math.floor(g.xp)}/${need}`);
    this.supply(b);
    drawChain(this, b);
    this.mute.setText(isMuted() ? '聲音關' : '聲音開');
    // 主角血量與護盾（城牆上）
    const hk = Math.max(0, g.hero.hp / g.hero.max);
    b.fillStyle(0x2b2622, 0.6).fillRoundedRect(270, 826 + SHIFT, 180, 14, 7).fillStyle(hk > 0.4 ? 0x66e08a : 0xff6b6b, 1).fillRoundedRect(270, 826 + SHIFT, 180 * hk, 14, 7);
    if (g.hero.shield > 0) b.fillStyle(0x2b2622, 0.6).fillRoundedRect(270, 842 + SHIFT, 180, 6, 3).fillStyle(0x6bb8ff, 1).fillRoundedRect(270, 842 + SHIFT, 180 * Math.min(1, g.hero.shield / g.hero.max), 6, 3);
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
      if (s.on) { ui.r.setFillStyle(0x3c7d55); ui.u.setText(`自動 ${Math.max(0, s.t).toFixed(0)}秒`); }
      else if (ready) { ui.r.setFillStyle(0xc8412f); ui.u.setText('點我啟動'); }
      else { ui.r.setFillStyle(0x5c5245); ui.u.setText(`需要 ${reqTxt}`); }
    });
  }
}
