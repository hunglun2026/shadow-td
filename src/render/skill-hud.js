// 資訊欄下面的神通列：這一關學到的神通，最多 4 格，一開始就把 4 個空格畫出來，看得到還能帶幾種。圖示下方的點是階級（滿三點＝圓滿，金框）。
// 電腦：滑鼠移過去出說明；手機平板：手指點一下出說明（再點或點別處關掉，4 秒自動收）。只讀 g.arts，不改規則。
import { TOP } from './layout.js?v=c60eae1c';
import { baseOf, maxOf, artName, artIcon, ART_BY_ID, SCHOOL, PACE, PAIRS } from '../data/arts.js?v=c60eae1c';

const FONT = '"Noto Sans TC", sans-serif';
const X0 = 14, S = 54, GAP = 8, N = PACE.maxKinds + 2, FLASH_MS = 900, TIP_MS = 4000;
const top = () => TOP + 92;                                   // TOP：瘦長手機把上方整組往上貼（layout.js）

export class SkillHud {
  constructor(scene) {
    this.scene = scene;
    this.prev = {}; this.flash = {};                          // id → 上次階級／閃到什麼時候（毫秒）
    this.tip = null;                                          // { i, until } 目前開著說明的格子
    this.pinned = false; this.tipKey = '';
    this.tipBg = scene.add.graphics().setDepth(70).setVisible(false);
    this.tipTxt = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '20px', fontStyle: '900', color: '#ffffff' }).setDepth(71).setVisible(false).setWordWrapWidth(400, true).setLineSpacing(5);
    scene.input.on('pointerdown', (p, over) => { if (!over.some((o) => o.getData && o.getData('skillSlot'))) this.hideTip(); });
    this.slots = Array.from({ length: N }, (_, i) => {
      const x = X0 + i * (S + GAP), hit = scene.add.rectangle(x, 0, S, S, 0x000000, 0.001).setOrigin(0, 0).setDepth(52).setInteractive({ useHandCursor: true }).setData('skillSlot', true);
      hit.on('pointerover', (p) => { if (!p.wasTouch) this.showTip(i); });
      hit.on('pointerout', (p) => { if (!p.wasTouch && !this.pinned) this.hideTip(); });
      hit.on('pointerdown', (p) => {
        if (p.wasTouch) { if (this.tip && this.tip.i === i) this.hideTip(); else this.showTip(i, true); }
        else { this.pinned = true; this.showTip(i); }         // 滑鼠點一下＝固定住說明，點別處才關
      });
      return { x, hit, num: scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '900', color: '#ffd23f', stroke: '#2b1c10', strokeThickness: 5 }).setOrigin(1, 0.5).setDepth(53).setResolution(2).setVisible(false), img: scene.add.image(0, 0, '__DEFAULT').setDepth(51).setVisible(false) };
    });
  }

  showTip(i, auto = false) { this.tip = { i, until: auto ? this.scene.time.now + TIP_MS : Infinity }; this.tipKey = ''; }
  hideTip() { this.tip = null; this.pinned = false; this.tipBg.setVisible(false); this.tipTxt.setVisible(false); }

  _drawTip(g, id, i) {
    const a = ART_BY_ID[id], lv = g.arts.have[id], pairs = PAIRS.filter((p) => g.arts.pairs[p.name] && (p.a === id || p.b === id));
    const text = [`${artName(a, lv)}　${a.base ? `${lv} 級` : lv >= 3 ? '圓滿' : `${lv} 階`}`, a.t[a.base ? 0 : lv - 1], ...pairs.map((p) => `好搭檔 ${p.name}：${p.t}`)].join('\n'), x = Math.min(720 - 436, X0 + i * (S + GAP)), y = top() + S + 12;
    if (text !== this.tipKey) {
      this.tipKey = text;
      this.tipTxt.setText(text);
      this.tipBg.clear().fillStyle(0x2b2622, 0.94).fillRoundedRect(x, y, 424, this.tipTxt.height + 22, 12)
        .lineStyle(3, colorOf(a), 1).strokeRoundedRect(x, y, 424, this.tipTxt.height + 22, 12);
    }
    this.tipTxt.setPosition(x + 12, y + 11);
    this.tipBg.setVisible(true); this.tipTxt.setVisible(true);
  }

  sync(g, gfx) {
    const now = this.scene.time.now, y = top(), order = this.order = !g.arts ? [] : g.charms ? [...baseOf(g.who).map((a) => a.id), ...g.arts.order] : g.arts.order;
    this.slots.forEach((s, i) => {
      const id = order[i] && g.arts.have[order[i]] ? order[i] : undefined, a = ART_BY_ID[id], icon = a && artIcon(a, g.arts.have[id]);
      s.hit.setPosition(s.x, y).setVisible(!!id); s.num.setVisible(!!(id && a.base));
      if (!g.charms && i >= PACE.maxKinds) { s.img.setVisible(false); return; }
      s.img.setVisible(!!id && this.scene.textures.exists(icon));
      if (!id && g.charms) return;                            // 還沒學的不畫空格：看起來像壞掉的圖示（2027-01-02 Muse）
      if (!id) { gfx.fillStyle(0x34241a, 0.28).fillRoundedRect(s.x, y, S, S, 12).lineStyle(2, 0xfff3dc, 0.55).strokeRoundedRect(s.x, y, S, S, 12); return; }
      const lv = g.arts.have[id], full = lv >= maxOf(a);
      if (this.prev[id] !== lv) this.flash[id] = now + FLASH_MS;
      this.prev[id] = lv;
      const flashing = (this.flash[id] || 0) > now && Math.floor(now / 150) % 2 === 0;
      gfx.fillStyle(0x34241a, 0.3).fillRoundedRect(s.x + 1, y + 3, S + 1, S + 1, 13).fillStyle(full ? 0xffedb0 : 0xf6eedb, 1).fillRoundedRect(s.x, y, S, S, 12);
      gfx.lineStyle(flashing || full ? 4 : 3, flashing ? 0xffffff : full ? 0xd9a52a : colorOf(a), 1).strokeRoundedRect(s.x, y, S, S, 12);
      if (a.base) { const t = `+${lv}`; s.num.setPosition(s.x + S - 2, y + S - 4); if (s.num.text !== t) s.num.setText(t); } else for (let k = 0; k < 3; k++) gfx.fillStyle(0x34241a, 1).fillCircle(s.x + S / 2 + (k - 1) * 13, y + S, 6).fillStyle(k < lv ? 0xffc23a : 0x8d7f6c, 1).fillCircle(s.x + S / 2 + (k - 1) * 13, y + S, 4);
      s.img.setTexture(icon);
      const f = s.img.frame;
      s.img.setScale(44 / Math.max(f.width, f.height)).setPosition(s.x + S / 2, y + S / 2 - 2);
    });
    if (!this.tip) return;
    const id = order[this.tip.i];
    if (!id || !g.arts.have[id] || now > this.tip.until) this.hideTip(); else this._drawTip(g, id, this.tip.i);
  }
}
const colorOf = (a) => parseInt(SCHOOL[a.school][1].slice(1), 16);
