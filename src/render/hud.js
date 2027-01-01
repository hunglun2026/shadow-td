// 戰場介面：上方羊皮紙資訊欄（暫停、聲音、波次、下一種神通還差多少、本波倒數）、神通列、主角血條、牌桌上緣的補牌條。外觀都在 skin.js。
import { SHIFT, TOP } from './layout.js?v=1d2d7d4a';
import { CFG } from '../core/config.js?v=1d2d7d4a';
import { artProgress } from '../core/arts.js?v=1d2d7d4a';
import { isMuted, setMuted, initAudio, voiceOn, setVoice } from './audio.js?v=1d2d7d4a';
import { EN } from '../i18n/index.js?v=1d2d7d4a';
import { SkillHud } from './skill-hud.js?v=1d2d7d4a';
import { drawChain } from './chainfx.js?v=1d2d7d4a';
import { themeOf } from '../data/stages.js?v=1d2d7d4a';
import { FONT, bar, makeBtn, fit } from './skin.js?v=1d2d7d4a';

const DARK = '#3a2a1c', CREAM = '#fff3dc';
// 羊皮紙上的字用深褐、不描邊；戰場與木桌上的字用米白加深色描邊
const T = (s, x, y, size, color, o = 0.5, stroke = 0) =>
  s.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b1c10', strokeThickness: stroke }).setOrigin(o, 0.5).setDepth(50).setResolution(1.5);
const put = (t, s, max = 0) => { if (t.src !== s) { t.src = s; t.setText(s); if (max) fit(t, max); } };      // src：比對翻譯前的字；max：超過這個寬就縮

export class Hud {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.head = scene.add.image(0, 0, 'hud_head').setOrigin(0, 1).setDepth(47);
    this.tray = scene.add.image(0, game.cfg.STUDY ? 846 : game.cfg.FUN ? 988 : 1000, 'hud_tray').setOrigin(0, 0).setDepth(38);
    this.bars = scene.add.graphics().setDepth(49);
    this.pauseBtn = makeBtn(scene, { x: 42, y: 30, w: 54, h: 42, icon: 'pause', onDown: () => scene.askPause() });
    this.muteBtn = makeBtn(scene, { x: 108, y: 30, w: 54, h: 42, icon: 'sound', onDown: () => { setMuted(!isMuted()); initAudio(); } });
    if (!EN) this.voiceBtn = makeBtn(scene, { x: 174, y: 30, w: 54, h: 42, icon: 'voice', onDown: () => { initAudio(); setVoice(!voiceOn()); this.fx(voiceOn() ? '語音：開' : '語音：關'); } });      // 語音隨時開關
    this.clock = T(scene, 568, 30, 27, CREAM, 1).setDepth(51);      // 這一局打了多久
    this.wave = T(scene, EN ? 360 : 382, 30, 32, DARK);            // 畫布 720 寬，手機上縮成約 54%：字至少要 22 才看得清
    this.xpTxt = T(scene, 704, 20, 21, DARK, 1);
    this.hp = T(scene, 360, 836 + SHIFT, 18, '#ffffff', 0.5, 4);
    this.skillHud = new SkillHud(scene);
  }

  fx(t) { this.scene.fx.text(360, TOP + 190, t, '#fff3dc', 32); }

  // 娛樂模式沒有答題面板：牌桌上緣畫「下一張符咒」倒數條（手牌滿了就停在滿並顯示提示）
  supply(b) {
    const g = this.g;
    if (!g.cfg.FUN || g.charms) return;
    if (!this.sup) this.sup = T(this.scene, 180, 1027, 17, '#ffffff', 0.5, 4).setDepth(51);
    const full = g.hand.length >= g.cfg.HAND_MAX, k = full ? 1 : 1 - Math.max(0, g.autoT) / g.cfg.FUN_EVERY;
    bar(b, 20, 1015, 320, 24, k, full ? 0xf0a92c : 0x4fb3e6);
    put(this.sup, full ? '手牌滿了，再來的牌會讓牌升階' : '下一張符咒', 306);
  }

  sync() {
    const g = this.g, c = CFG, now = this.scene.time.now, b = this.bars;
    this.head.setPosition(0, TOP + 84);                 // 羊皮紙下緣（貼圖底部留 16 給影子）
    this.pauseBtn.sit(TOP + 30); this.muteBtn.sit(TOP + 30).icon(isMuted() ? 'mute' : 'sound');
    if (this.voiceBtn) this.voiceBtn.sit(TOP + 30).icon(voiceOn() && !isMuted() ? 'voice' : 'novoice');
    put(this.wave.setY(TOP + 29), !g.wave ? '準備' : g.look ? `每日挑戰 ${g.wave}/${g.cfg.STAGE_WAVES}${g.wave >= g.cfg.STAGE_WAVES ? ' Boss' : ''}` : g.cfg.TOWER ? `試煉塔 ${g.wave} 層${g.bossWave ? ' Boss' : ''}` : `${g.stage}-${g.wave} ${g.wave >= c.STAGE_WAVES ? 'Boss' : themeOf(g.stage).name}`, 330);
    b.clear();
    // 計時：神通列右邊的深色小牌，畫一個小時鐘
    const sec = Math.floor(g.t), cy = TOP + 110, a = (sec % 60) / 60 * 6.283 - 1.571;
    b.fillStyle(0x2b1c10, 0.78).fillRoundedRect(462, cy - 20, 120, 40, 20).lineStyle(3, 0xfff3dc, 1).strokeCircle(485, cy, 11).lineBetween(485, cy, 485 + Math.cos(a) * 8, cy + Math.sin(a) * 8);
    put(this.clock.setY(cy), `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
    // 本波倒數：沿著羊皮紙下緣一整條
    bar(b, 14, TOP + 58, 692, 7, g.waveT / c.WAVE_LEN, g.bossWave ? 0xe0503a : 0xf2b632);
    if (g.arts) { bar(b, 566, TOP + 36, 138, 9, artProgress(g), 0xf2a52c); put(this.xpTxt.setY(TOP + 19), g.charms ? '下次三選一' : '下一種神通', 138); }      // 離下一次神通還差多少
    this.supply(b);
    drawChain(this, b);
    // 主角血條：數字寫在條上；護盾疊在上緣
    const hk = Math.max(0, g.hero.hp / g.hero.max), y = 828 + SHIFT;
    bar(b, 258, y, 204, 18, hk, hk > 0.4 ? 0x4db36c : hk > 0.2 ? 0xe8a12c : 0xdf4a3a);
    if (g.hero.shield > 0) bar(b, 262, y - 9, 196, 5, g.hero.shield / g.hero.max, 0x5aa9ee);
    put(this.hp.setY(y + 9), g.hero.shield > 0 ? `${Math.ceil(g.hero.hp)} +${Math.ceil(g.hero.shield)}盾` : `${Math.ceil(g.hero.hp)}`);
    this.skillHud.sync(g, b);
  }
}
