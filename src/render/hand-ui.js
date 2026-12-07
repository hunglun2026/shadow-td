// 手牌區：8 個固定的牌位（物件池），拖曳到戰場放開就施放
import { CFG } from '../core/config.js?v=a4cc6e91';
import { castFromHand } from '../core/game.js?v=a4cc6e91';
import { EL_NAME, EL_COLOR, RARITY_COLOR, spellOf } from '../data/spells.js?v=a4cc6e91';

const FONT = '"Noto Sans TC", sans-serif';
const CARD_Y = 600, GAP = 86, CAST_LINE_Y = 540;

export class HandUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    this.slots = [];
    this.drag = null;                       // { index, ghost }
    for (let i = 0; i < CFG.QUIZ.softCap + 4; i++) this.slots.push(this._makeSlot(i));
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
    const box = s.add.container(0, CARD_Y, [bg, glyph, name, tag]).setDepth(40).setVisible(false);
    bg.on('pointerdown', (p) => this._grab(i, p));
    return { box, bg, name, glyph, tag, cardId: -1 };
  }

  _grab(i, p) {
    if (this.g.over || !this.g.hand[i]) return;
    this.drag = { index: i, id: this.g.hand[i].id };
    this._move(p);
  }

  _move(p) {
    if (!this.drag) return;
    const card = this.g.hand.find((c) => c.id === this.drag.id);
    if (!card) { this.drag = null; this.aim.setVisible(false); return; }
    const sp = spellOf(card.el, card.r);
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
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      const c = hand[i];
      if (!c) { s.box.setVisible(false); s.cardId = -1; continue; }
      const gap = n <= this.g.mods.handCap ? GAP : Math.min(GAP, 640 / (n - 1));    // 超過 8 張就縮距，牌會疊在一起
      const x = CFG.W / 2 + (i - (n - 1) / 2) * gap - 40;
      const dragging = this.drag && this.drag.id === c.id;
      s.box.setVisible(true).setDepth(40 + i).setPosition(x, dragging ? CARD_Y + 14 : CARD_Y).setAlpha(dragging ? 0.55 : 1).setScale(dragging ? 1.05 : 1);
      if (s.cardId !== c.id) {
        s.cardId = c.id;
        s.bg.setTexture(`card_${c.el}_${c.r}`);
        s.glyph.setText(EL_NAME[c.el]);
        s.name.setText(spellOf(c.el, c.r).name);
        s.tag.setText(['普通', '稀有', '史詩'][c.r]).setColor(c.r === 0 ? '#5a4a70' : c.r === 1 ? '#1d5fc0' : '#6a2fc0');
      }
    }
  }
}
