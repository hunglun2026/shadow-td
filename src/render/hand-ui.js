// 手牌區：8 個固定的牌位（物件池），拖曳到戰場放開就施放
import { CFG } from '../core/config.js?v=7662d217';
import { castFromHand } from '../core/game.js?v=7662d217';
import { EL_NAME, EL_COLOR, EL_CSS, TIER_NAME, TIER_CSS, LV_MUL, lvTier, spellOf } from '../data/spells.js?v=7662d217';

const FONT = '"Noto Sans TC", sans-serif';
const CARD_Y = 600, GAP = 86, CAST_LINE_Y = 540;

export class HandUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    this.slots = [];
    this.drag = null;                       // { index, ghost }
    for (let i = 0; i < CFG.QUIZ.softCap + 4; i++) this.slots.push(this._makeSlot(i));
    this.infoId = -1; this.infoUntil = 0;
    this.infoG = scene.add.graphics().setDepth(70);
    this.infoT = [0, 1, 2].map((i) => scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: i === 0 ? '19px' : '15px', fontStyle: i === 0 ? '900' : '700', color: '#3a2a52', wordWrap: { width: 660 } }).setDepth(71).setVisible(false));
    this.aim = scene.add.image(0, CFG.GROUND_Y, 'ring').setVisible(false).setDepth(18).setAlpha(0.8);
    scene.input.on('pointermove', (p) => this._move(p));
    scene.input.on('pointerup', (p) => this._release(p));
  }

  _makeSlot(i) {
    const s = this.scene;
    const bg = s.add.image(0, 0, 'card_fire_0').setInteractive({ useHandCursor: true });
    const name = s.add.text(0, 14, '', { fontFamily: FONT, fontSize: '19px', fontStyle: '900', color: '#3a2a52' }).setOrigin(0.5);
    const glyph = s.add.text(0, -18, '', { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#3a2a52', strokeThickness: 5 }).setOrigin(0.5);
    const tag = s.add.text(0, 40, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: '#3a2a52' }).setOrigin(0.5);
    const lv = s.add.text(-31, -50, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '900', color: '#ffffff', stroke: '#3a2a52', strokeThickness: 3 }).setOrigin(0, 0.5);
    const box = s.add.container(0, CARD_Y, [bg, glyph, name, tag, lv]).setDepth(40).setVisible(false);
    bg.on('pointerdown', (p) => this._grab(i, p));
    bg.on('pointerover', () => this._info(i, 1800));
    return { box, bg, name, glyph, tag, lv, cardId: -1 };
  }

  // 顯示第 i 張牌的說明（滑過或點一下；觸控沒有「滑過」，點一下就會顯示）
  _info(i, ms) {
    const c = this.g.hand[i];
    if (!c) return;
    this.infoId = c.id;
    this.infoUntil = this.scene.time.now + ms;
  }

  _drawInfo() {
    const c = this.g.hand.find((x) => x.id === this.infoId);
    const on = c && this.scene.time.now < this.infoUntil && !this.g.pick;
    this.infoG.clear();
    this.infoT.forEach((t) => t.setVisible(!!on));
    if (!on) return;
    const sp = spellOf(c.el, c.sp);
    const x0 = 250, y0 = 76, w = 700, hgt = 86;     // 放在天空區，不擋住怪走的路
    this.infoG.fillStyle(0xffffff, 0.96).fillRoundedRect(x0, y0, w, hgt, 14).lineStyle(4, EL_COLOR[c.el], 1).strokeRoundedRect(x0, y0, w, hgt, 14);
    this.infoT[0].setText(`${EL_NAME[c.el]}系・${sp.name}　${c.lv} 階（${TIER_NAME[lvTier(c.lv)]}）　威力 x${LV_MUL[c.lv - 1]}　${sp.role}`).setPosition(x0 + 16, y0 + 8).setColor(EL_CSS[c.el]);
    this.infoT[1].setText(sp.desc + (c.lv < 10 ? '　答對題目、湊三張一樣的，都會讓牌升階。' : '　已經是最高階！')).setPosition(x0 + 16, y0 + 34);
    this.infoT[2].setText('提示：' + sp.hint).setPosition(x0 + 16, y0 + 58).setColor('#8a6bd8');
  }

  _grab(i, p) {
    if (this.g.over || !this.g.hand[i]) return;
    this._info(i, 2500);
    this.drag = { index: i, id: this.g.hand[i].id };
    this._move(p);
  }

  _move(p) {
    if (!this.drag) return;
    const card = this.g.hand.find((c) => c.id === this.drag.id);
    if (!card) { this.drag = null; this.aim.setVisible(false); return; }
    const sp = spellOf(card.el, card.sp);
    const x = Phaser.Math.Clamp(p.x, 240, CFG.W - 20);
    this.aim.setPosition(x, CFG.GROUND_Y).setTint(EL_COLOR[card.el])
      .setScale((sp.radius || 90) / 120).setVisible(p.y < CAST_LINE_Y);
  }

  _release(p) {
    if (!this.drag) return;
    const i = this.g.hand.findIndex((c) => c.id === this.drag.id);
    this.drag = null;
    this.aim.setVisible(false);
    if (i >= 0 && p.y < CAST_LINE_Y) castFromHand(this.g, i, Phaser.Math.Clamp(p.x, 240, CFG.W - 20));
  }

  // 每幀把遊戲手牌同步到牌位（內容沒變就不改文字）
  sync() {
    const hand = this.g.hand;
    const n = hand.length;
    this._drawInfo();
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      const c = hand[i];
      if (!c) { s.box.setVisible(false); s.cardId = -1; continue; }
      const gap = n <= this.g.mods.handCap ? GAP : Math.min(GAP, 640 / (n - 1));    // 超過 8 張就縮距，牌會疊在一起
      const x = CFG.W / 2 + (i - (n - 1) / 2) * gap - 40;
      const dragging = this.drag && this.drag.id === c.id;
      s.box.setVisible(true).setDepth(40 + i).setPosition(x, dragging ? CARD_Y + 14 : CARD_Y).setAlpha(dragging ? 0.55 : 1).setScale(dragging ? 1.05 : 1);
      if (s.cardId !== c.id || s.lvShown !== c.lv) {
        s.cardId = c.id; s.lvShown = c.lv;
        const tier = lvTier(c.lv);
        s.bg.setTexture(`card_${c.el}_${tier}`);
        s.glyph.setText(EL_NAME[c.el]);
        s.name.setText(spellOf(c.el, c.sp).name);
        s.lv.setText(c.lv + '階');
        s.tag.setText(TIER_NAME[tier]).setColor(TIER_CSS[tier]);
      }
    }
  }
}
