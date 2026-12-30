// 手牌區（直式）：下方兩排，4 張一排（超過 8 張變 6 張一排）。點一下就施放（自動瞄準），按住會顯示說明。
import { HERO_POS } from './layout.js?v=17b249c1';
import { CFG } from '../core/config.js?v=17b249c1';
import { castAuto } from '../core/game.js?v=17b249c1';
import { linkOf, chainNow } from '../core/chain.js?v=17b249c1';
import { chainTip } from './chainfx.js?v=17b249c1';
import { EL_NAME, EL_COLOR, EL_CSS, TIER_NAME, TIER_CSS, LV_MUL, lvTier, spellOf } from '../data/spells.js?v=17b249c1';
import { W } from './layout.js?v=17b249c1';

const FONT = '"Noto Sans TC", sans-serif';
const ROW_Y = [1066, 1196];
const SOLO_Y = 1142;
const FUN_DY = 26;                          // 娛樂模式手牌下移，空出一列放「下一張符咒」倒數條
const pop = (age) => (age >= 260 ? 1 : 1 + 0.28 * Math.sin((1 - age / 260) * Math.PI / 2) * (age < 90 ? age / 90 : 1));   // 新牌 0.26 秒內先脹大再回到原大小

export class HandUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    this.slots = [];
    this.down = null;                       // 手指按下的那張牌 { id, x, y }
    for (let i = 0; i < CFG.QUIZ.softCap + 4; i++) this.slots.push(this._makeSlot(i));
    this.infoId = -1; this.infoUntil = 0;
    this.infoG = scene.add.graphics().setDepth(70);
    this.infoT = [0, 1, 2].map((i) => scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: i === 0 ? '18px' : '14px', fontStyle: i === 0 ? '900' : '700', color: '#2b2622', wordWrap: { width: 680 } }).setDepth(71).setVisible(false));
    scene.input.on('pointerup', (p) => this._up(p));
  }

  _makeSlot(i) {
    const s = this.scene;
    const bg = s.add.image(0, 0, 'card_fire_0').setInteractive({ useHandCursor: true });
    const name = s.add.text(0, 14, '', { fontFamily: FONT, fontSize: '19px', fontStyle: '900', color: '#2b2622' }).setOrigin(0.5);
    const glyph = s.add.text(0, -18, '', { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 5 }).setOrigin(0.5);
    const tag = s.add.text(0, 40, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: '#2b2622' }).setOrigin(0.5);
    const lv = s.add.text(-31, -50, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 3 }).setOrigin(0, 0.5);
    const icon = s.add.image(0, -18, '__DEFAULT').setVisible(false);          // 元素圖（美術 v2，有載入才顯示，沒有就顯示字）
    const glow = s.add.rectangle(0, 0, bg.width + 16, bg.height + 16, 0xffd23f, 0.5).setStrokeStyle(6, 0xffd23f).setVisible(false);     // 接得上連招的牌：金框發亮
    const box = s.add.container(0, ROW_Y[0], [glow, bg, icon, glyph, name, tag, lv]).setDepth(40).setVisible(false);
    bg.on('pointerdown', (p) => this._down(i, p));
    return { box, glow, bg, icon, name, glyph, tag, lv, cardId: -1 };
  }

  _down(i, p) {
    const c = this.g.hand[i];
    if (this.g.over || !c || this.g.pick) return;
    this.infoId = c.id;
    this.infoUntil = this.scene.time.now + 2500;
    this.down = { id: c.id, x: p.x, y: p.y };
  }

  // 手指放開：沒有滑走就算「點一下」，施放這張牌
  _up(p) {
    if (!this.down) return;
    const d = this.down;
    this.down = null;
    if (Math.hypot(p.x - d.x, p.y - d.y) > 30) return;
    const i = this.g.hand.findIndex((c) => c.id === d.id);
    if (i < 0) return;
    if (!castAuto(this.g, i)) this.fx.text(360, HERO_POS.y + 25, '場上沒有怪', '#ffffff', 24);
  }

  _drawInfo() {
    const c = this.g.hand.find((x) => x.id === this.infoId);
    const on = c && this.scene.time.now < this.infoUntil && !this.g.pick;
    this.infoG.clear();
    this.infoT.forEach((t) => t.setVisible(!!on));
    if (!on) return;
    const sp = spellOf(c.el, c.sp);
    const x0 = 10, y0 = 100, w = 700, hgt = 92;
    this.infoG.fillStyle(0xffffff, 0.96).fillRoundedRect(x0, y0, w, hgt, 14).lineStyle(4, EL_COLOR[c.el], 1).strokeRoundedRect(x0, y0, w, hgt, 14);
    this.infoT[0].setText(`${EL_NAME[c.el]}系・${sp.name}　${c.lv} 階（${TIER_NAME[lvTier(c.lv)]}）　威力 x${LV_MUL[c.lv - 1]}　${sp.role}`).setPosition(x0 + 14, y0 + 8).setColor(EL_CSS[c.el]);
    this.infoT[1].setText(sp.desc).setPosition(x0 + 14, y0 + 34);
    this.infoT[2].setText('提示：' + sp.hint).setPosition(x0 + 14, y0 + 62).setColor('#35507a');
  }

  // 每幀把遊戲手牌同步到牌位（內容沒變就不改文字）
  sync() {
    const hand = this.g.hand, n = hand.length;
    this._drawInfo();
    const solo = n <= 4;                                  // 4 張以內只有一排：放大並放在手牌區正中間，不要上面擠、下面空一大塊
    const cols = n <= 8 ? 4 : 6, cellW = solo ? 184 : n <= 8 ? 176 : 118, scale = solo ? 1.4 : n <= 8 ? 1.1 : 0.98;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i], c = hand[i];
      if (!c) { s.box.setVisible(false); s.cardId = -1; continue; }
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
      const x = W / 2 + (col - (inRow - 1) / 2) * cellW;
      const pressed = this.down && this.down.id === c.id;
      s.box.setVisible(true).setDepth(40 + i).setPosition(x, (solo ? SOLO_Y : ROW_Y[row]) + (this.g.cfg.FUN ? FUN_DY : 0) + (pressed ? 6 : 0)).setScale((pressed ? scale * 0.94 : scale) * pop(this.scene.time.now - (s.bornAt ?? -1e9)));
      if (s.cardId !== c.id || s.lvShown !== c.lv) {
        if (s.cardId !== c.id) s.bornAt = this.scene.time.now;      // 新牌：彈出一下
        s.cardId = c.id; s.lvShown = c.lv;
        const tier = lvTier(c.lv);
        s.bg.setTexture(`card_${c.el}_${tier}`);
        const art = this.scene.textures.exists(`el_${c.el}`);
        s.icon.setVisible(art);
        if (art) s.icon.setTexture(`el_${c.el}`).setDisplaySize(46 * s.icon.width / s.icon.height, 46);
        s.glyph.setText(art ? '' : EL_NAME[c.el]);
        s.name.setText(spellOf(c.el, c.sp).name);
        s.lv.setText(c.lv + '階');
        s.linkShown = null;
      }
      const link = linkOf(this.g, c.el), last = link && chainNow(this.g) === this.g.cfg.CHAIN.need - 1;       // 五行連招：接得上就發亮、往上浮，標籤寫連招名稱（不只靠顏色）
      s.glow.setVisible(!!link);
      if (link) {
        s.glow.setAlpha(0.65 + 0.35 * Math.sin(this.scene.time.now / 130)).setStrokeStyle(6, last ? 0xff5a2a : 0xffd23f);
        s.box.y -= 10; chainTip(this.scene);
      }
      const tag = last ? '放大招' : link;
      if (s.linkShown !== tag) {
        s.linkShown = tag;
        const tier = lvTier(c.lv);
        s.tag.setText(tag || TIER_NAME[tier]).setColor(tag ? '#a3280f' : TIER_CSS[tier]);
      }
    }
  }
}
