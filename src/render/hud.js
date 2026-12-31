// 戰場介面：上方羊皮紙資訊欄（暫停、聲音、波次、經驗、符能、本波倒數）、主角血條、兩個天書鈕、牌桌上緣的補牌條。外觀都在 skin.js。
import { SHIFT, TOP } from './layout.js?v=221fb83f';
import { CFG } from '../core/config.js?v=221fb83f';
import { ELEMENTS, EL_NAME } from '../data/spells.js?v=221fb83f';
import { activateTianshu, canActivate } from '../core/game.js?v=221fb83f';
import { xpNeed } from '../core/buffs.js?v=221fb83f';
import { artProgress } from '../core/arts.js?v=221fb83f';
import { isMuted, setMuted, initAudio } from './audio.js?v=221fb83f';
import { SkillHud } from './skill-hud.js?v=221fb83f';
import { TIANSHU_ICON } from '../data/icons.js?v=221fb83f';
import { drawChain } from './chainfx.js?v=221fb83f';
import { themeOf } from '../data/stages.js?v=221fb83f';
import { FONT, bar, makeBtn, fit } from './skin.js?v=221fb83f';
import { EN } from '../i18n/index.js?v=221fb83f';

const DARK = '#3a2a1c', CREAM = '#fff3dc';
// 羊皮紙上的字用深褐、不描邊；戰場與木桌上的字用米白加深色描邊
const T = (s, x, y, size, color, o = 0.5, stroke = 0) =>
  s.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b1c10', strokeThickness: stroke }).setOrigin(o, 0.5).setDepth(50).setResolution(1.5);
const put = (t, s, max = 0) => { if (t.src !== s) { t.src = s; t.setText(s); if (max) fit(t, max); } };      // src：比對翻譯前的字；max：超過這個寬就縮

export class Hud {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.head = scene.add.image(0, 0, 'hud_head').setOrigin(0, 1).setDepth(47);
    this.tray = scene.add.image(0, game.cfg.FUN ? 988 : 1000, 'hud_tray').setOrigin(0, 0).setDepth(38);
    this.bars = scene.add.graphics().setDepth(49);
    this.pauseBtn = makeBtn(scene, { x: 42, y: 30, w: 54, h: 42, icon: 'pause', onDown: () => scene.askPause() });
    this.muteBtn = makeBtn(scene, { x: 108, y: 30, w: 54, h: 42, icon: 'sound', onDown: () => { setMuted(!isMuted()); initAudio(); } });
    this.wave = T(scene, 360, 30, 32, DARK);            // 畫布 720 寬，手機上縮成約 54%：字至少要 22 才看得清
    this.xpTxt = T(scene, 704, 20, 21, DARK, 1);
    this.chips = ELEMENTS.map((el) => ({
      el, bg: scene.add.image(0, 0, 'chip').setScale(0.5).setDepth(48),
      ic: scene.textures.exists(`el_${el}`) ? scene.add.image(0, 0, `el_${el}`).setDepth(50) : null,
      t: T(scene, 0, 0, 22, DARK), n: -1, at: -1e9,
    }));
    this.hp = T(scene, 360, 836 + SHIFT, 18, '#ffffff', 0.5, 4);
    this.tsBtns = game.tianshu.map((s, i) => this._makeTs(i));
    this.skillHud = new SkillHud(scene);
  }

  // 天書鈕：左邊圖示、右邊名稱與狀態；能啟動時變紅並輕輕跳
  _makeTs(i) {
    const s = this.scene, b = makeBtn(s, { x: i === 0 ? 68 : 652, y: 838 + SHIFT, w: 124, h: 60, color: 'dark', depth: 45, onDown: () => activateTianshu(this.g, i) });
    const icon = TIANSHU_ICON[this.g.tianshu[i].def.id], art = s.textures.exists(icon), tx = art ? 20 : 0;
    if (art) b.box.add(s.add.image(-44, -2, icon).setDisplaySize(42, 38));
    b.t = s.add.text(tx, -13, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '900', color: CREAM }).setOrigin(0.5).setResolution(1.5);
    b.u = s.add.text(tx, 11, '', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: CREAM }).setOrigin(0.5).setResolution(1.5);
    b.box.add([b.t, b.u]);
    return b;
  }

  // 娛樂模式沒有答題面板：牌桌上緣畫「下一張符咒」倒數條（手牌滿了就停在滿並顯示提示）
  supply(b) {
    const g = this.g;
    if (!g.cfg.FUN) return;
    if (!this.sup) this.sup = T(this.scene, 180, 1027, 17, '#ffffff', 0.5, 4).setDepth(51);
    const full = g.hand.length >= g.mods.handCap, k = full ? 1 : 1 - Math.max(0, g.autoT) / g.cfg.FUN_EVERY;
    bar(b, 20, 1015, 320, 24, k, full ? 0xf0a92c : 0x4fb3e6);
    put(this.sup, full ? '手牌滿了，再來的牌會讓牌升階' : '下一張符咒', 306);
  }

  sync() {
    const g = this.g, c = CFG, now = this.scene.time.now, b = this.bars;
    this.head.setPosition(0, TOP + 118);                 // 羊皮紙下緣（貼圖底部留 16 給影子）
    this.pauseBtn.sit(TOP + 30); this.muteBtn.sit(TOP + 30).icon(isMuted() ? 'mute' : 'sound');
    put(this.wave.setY(TOP + 29), !g.wave ? '準備' : g.look ? `每日挑戰 ${g.wave}/${g.cfg.STAGE_WAVES}${g.wave >= g.cfg.STAGE_WAVES ? ' Boss' : ''}` : g.cfg.TOWER ? `試煉塔 ${g.wave} 層${g.bossWave ? ' Boss' : ''}` : `${g.stage}-${g.wave} ${g.wave >= c.STAGE_WAVES ? 'Boss' : themeOf(g.stage).name}`);
    b.clear();
    // 本波倒數：沿著羊皮紙下緣一整條
    bar(b, 14, TOP + 92, 692, 7, g.waveT / c.WAVE_LEN, g.bossWave ? 0xe0503a : 0xf2b632);
    // 局內經驗（滿了三選一強化）
    if (g.arts) {                                        // 娛樂模式：離下一次神通還差多少
      bar(b, 566, TOP + 36, 138, 9, artProgress(g), 0xf2a52c);
      put(this.xpTxt.setY(TOP + 19), '下一種神通', 138);
    } else {
      const need = xpNeed(g.lv, g.cfg.XP_Q);
      bar(b, 566, TOP + 36, 138, 9, g.xp / need, 0x58b878);
      put(this.xpTxt.setY(TOP + 19), `Lv${g.lv}  ${Math.floor(g.xp)}/${need}`);
    }
    this.supply(b);
    drawChain(this, b);
    // 主角血條：數字寫在條上；護盾疊在上緣
    const hk = Math.max(0, g.hero.hp / g.hero.max), y = 828 + SHIFT;
    bar(b, 258, y, 204, 18, hk, hk > 0.4 ? 0x4db36c : hk > 0.2 ? 0xe8a12c : 0xdf4a3a);
    if (g.hero.shield > 0) bar(b, 262, y - 9, 196, 5, g.hero.shield / g.hero.max, 0x5aa9ee);
    put(this.hp.setY(y + 9), g.hero.shield > 0 ? `${Math.ceil(g.hero.hp)} +${Math.ceil(g.hero.shield)}盾` : `${Math.ceil(g.hero.hp)}`);
    // 符能：六塊小牌，數字增加時跳一下
    this.chips.forEach((ch, i) => {
      const x = 65 + i * 118, cy = TOP + 70, n = Math.floor(g.energy[ch.el]);
      if (n !== ch.n) { if (n > ch.n && ch.n >= 0) ch.at = now; ch.n = n; ch.t.setText(EN ? String(n) : `${EL_NAME[ch.el]} ${n}`); }
      const p = Math.max(0, 1 - (now - ch.at) / 240);
      ch.bg.setPosition(x, cy); ch.t.setPosition(x + 14, cy).setScale(1 + 0.22 * p);
      if (ch.ic) ch.ic.setPosition(x - 34, cy).setScale((30 / ch.ic.frame.height) * (1 + 0.4 * p));
    });
    this.skillHud.sync(g, b);
    // 天書
    g.tianshu.forEach((s, i) => {
      const ui = this.tsBtns[i], ready = canActivate(g, i);
      put(ui.t, s.def.name, 76);
      put(ui.u, s.on ? `自動 ${Math.max(0, s.t).toFixed(0)}秒` : ready ? '點我啟動' : `需要 ${Object.entries(s.def.req).map(([el, n]) => `${EL_NAME[el]}${n}`).join(' ')}`, 78);
      ui.color(s.on ? 'green' : ready ? 'red' : 'dark');
      ui.box.setScale(ready && !s.on ? 1 + 0.025 * Math.sin(now / 170) : 1);
    });
  }
}
