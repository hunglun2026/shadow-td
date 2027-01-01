// 手牌區（直式）：下方一排，最多 5 張。點一下就施放（自動瞄準），按住會顯示說明。
import { HERO_POS, TOP, BOT } from './layout.js?v=86d4fad8';
import { CFG } from '../core/config.js?v=86d4fad8';
import { castAuto } from '../core/game.js?v=86d4fad8';
import { linkOf, chainNow } from '../core/chain.js?v=86d4fad8';
import { ultNeed } from '../core/arts.js?v=86d4fad8';
import { breakEl, inGold } from '../core/boss.js?v=86d4fad8';
import { chainTip } from './chainfx.js?v=86d4fad8';
import { EL_NAME, EL_COLOR, EL_CSS, TIER_NAME, TIER_CSS, LV_MUL, lvTier, spellOf } from '../data/spells.js?v=86d4fad8';
import { W } from './layout.js?v=86d4fad8';
import { fit } from './skin.js?v=86d4fad8';

const FONT = '"Noto Sans TC", sans-serif';
// 牌桌範圍（補牌條與連招格的下面，到畫面底）：一排就放大置中，兩排就平分高度
const area = (fun) => [fun ? 1064 : 1010, 1274 + BOT];
const pop = (age) => (age >= 260 ? 1 : 1 + 0.28 * Math.sin((1 - age / 260) * Math.PI / 2) * (age < 90 ? age / 90 : 1));   // 新牌 0.26 秒內先脹大再回到原大小

export class HandUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    this.slots = [];
    this.down = null;                       // 手指按下的那張牌 { id, x, y }
    for (let i = 0; i < CFG.HAND_MAX; i++) this.slots.push(this._makeSlot(i));
    this.infoId = -1; this.infoUntil = 0;
    this.infoG = scene.add.graphics().setDepth(70);
    this.infoT = [0, 1, 2].map((i) => scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: i === 0 ? '18px' : '14px', fontStyle: i === 0 ? '900' : '700', color: '#2b2622', wordWrap: { width: 680 } }).setDepth(71).setVisible(false));
    scene.input.on('pointerup', (p) => this._up(p));
    // 五個固定的牌位：出牌後其他牌不移動，補進來的牌填空位（2027-01-01：以前會往左擠，手指和數字鍵都按錯）
    this.cell = new Map(); this.holes = scene.add.graphics().setDepth(39);
    this.nums = scene.sys.game.device.input.touch ? [] : [1, 2, 3, 4, 5].map((n) => scene.add.text(0, 0, String(n), { fontFamily: FONT, fontSize: '20px', fontStyle: '900', color: '#ffe9b8', stroke: '#2b1c10', strokeThickness: 5 }).setOrigin(0.5).setDepth(56));
  }

  _makeSlot(i) {
    const s = this.scene, sharp = (t) => t.setResolution(2.5);      // 牌會放大顯示：字用 2.5 倍解析度畫，才不會糊
    const bg = s.add.image(0, 0, 'card_fire_0').setScale(1 / 3).setInteractive({ useHandCursor: true });
    const name = sharp(s.add.text(0, 18, '', { fontFamily: FONT, fontSize: '18px', fontStyle: '900', color: '#34241a' }).setOrigin(0.5));
    const glyph = s.add.text(0, -21, '', { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 5 }).setOrigin(0.5);
    const tag = sharp(s.add.text(0, 37, '', { fontFamily: FONT, fontSize: '13px', fontStyle: '900', color: '#2b2622' }).setOrigin(0.5));
    const lv = sharp(s.add.text(-27, -41, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '900', color: '#ffffff', stroke: '#2b1c10', strokeThickness: 3 }).setOrigin(0, 0.5));
    const icon = s.add.image(0, -21, '__DEFAULT').setVisible(false);          // 元素圖（美術 v2，有載入才顯示，沒有就顯示字）
    const glow = s.add.image(0, 0, 'card_glow').setScale(0.5).setVisible(false);     // 接得上連招的牌：外圍金光
    const box = s.add.container(0, 1142, [glow, bg, icon, glyph, name, tag, lv]).setDepth(40).setVisible(false);
    bg.on('pointerdown', (p) => this._down(i, p));
    return { box, glow, bg, icon, name, glyph, tag, lv, cardId: -1 };
  }

  _cells(hand) {
    const ids = new Set(hand.map((c) => c.id)); for (const id of [...this.cell.keys()]) if (!ids.has(id)) this.cell.delete(id);
    for (const c of hand) if (!this.cell.has(c.id)) { const used = new Set(this.cell.values()); let k = 0; while (used.has(k)) k++; this.cell.set(c.id, k); }
  }
  // 數字鍵：打第 n 個牌位的牌
  key(n) { const i = this.g.hand.findIndex((c) => this.cell.get(c.id) === n); if (i >= 0) this._play(i); }

  _down(i, p) {
    const c = this.g.hand[i];
    if (this.g.over || !c || this.g.pick) return;
    this.infoId = c.id; this.infoAt = this.scene.time.now + (this.g.f ? 380 : 0); this.infoUntil = this.g.f ? Infinity : this.scene.time.now + 2500;      // 親手守牆：按住才顯示說明，點一下就出牌不擋畫面
    this.down = { id: c.id, x: p.x, y: p.y, pid: p.id };
  }

  // 手指放開：沒有滑走就算「點一下」，施放這張牌
  _up(p) {
    if (!this.down || this.down.pid !== p.id) return;                        // 另一根手指在拖主角，不算
    const d = this.down; if (this.g.f) this.infoUntil = 0;
    this.down = null;
    if (Math.hypot(p.x - d.x, p.y - d.y) > 30) return;
    const i = this.g.hand.findIndex((c) => c.id === d.id);
    if (i >= 0) this._play(i);
  }
  _play(i) {
    const slot = this.slots[i], from = { x: slot.box.x, y: slot.box.y, s: slot.box.scale, key: slot.bg.texture.key, el: this.g.hand[i].el };
    if (castAuto(this.g, i)) this._throw(from); else this.fx.text(360, HERO_POS.y + 25, this.g.f && this.g.enemies.length ? '正前方沒有怪，跑過去再放' : '場上沒有怪', '#ffffff', 24);
  }

  // 打出去的牌：往主角的方向飛起、縮小、散成元素光（以前是直接消失）
  _throw(f) {
    const s = this.scene, c = s.add.image(f.x, f.y, f.key).setScale(f.s / 3).setDepth(56);
    s.tweens.add({ targets: c, x: (f.x + (s.heroX ?? HERO_POS.x)) / 2, y: HERO_POS.y + 40, scale: f.s / 9, angle: f.x < 360 ? 14 : -14, alpha: 0.15, duration: 230, ease: 'Cubic.easeIn', onComplete: () => c.destroy() });
    this.fx.glow(f.x, f.y, 260, EL_COLOR[f.el], 0.32, 0.9, 55);
    this.fx.burst(f.x, f.y - 50, EL_COLOR[f.el], 8);
  }

  _drawInfo() {
    const c = this.g.hand.find((x) => x.id === this.infoId);
    const on = c && this.scene.time.now >= (this.infoAt || 0) && this.scene.time.now < this.infoUntil && !this.g.pick;
    this.infoG.clear();
    this.infoT.forEach((t) => t.setVisible(!!on));
    if (!on) return;
    const sp = spellOf(c.el, c.sp);
    const x0 = 10, y0 = TOP + 112, w = 700, hgt = 92;
    this.infoG.fillStyle(0xfaf0d8, 0.98).fillRoundedRect(x0, y0, w, hgt, 14).lineStyle(4, EL_COLOR[c.el], 1).strokeRoundedRect(x0, y0, w, hgt, 14);
    this.infoT[0].setText(`${EL_NAME[c.el]}系・${sp.name}　${c.lv} 階（${TIER_NAME[lvTier(c.lv)]}）　威力 x${LV_MUL[c.lv - 1]}　${sp.role}`).setPosition(x0 + 14, y0 + 8).setColor(EL_CSS[c.el]);
    this.infoT[1].setText(sp.desc).setPosition(x0 + 14, y0 + 34);
    this.infoT[2].setText('提示：' + sp.hint).setPosition(x0 + 14, y0 + 62).setColor('#35507a');
  }

  // 每幀把遊戲手牌同步到牌位（內容沒變就不改文字）
  sync() {
    const hand = this.g.hand; this._cells(hand);
    this._drawInfo();
    const [a0, a1] = area(this.g.cfg.FUN), cellW = 704 / CFG.HAND_MAX, scale = Math.min(1.72, (a1 - a0 - 8) / 114, (cellW - 6) / 78);
    const now = this.scene.time.now, ease = 1 - Math.pow(0.0001, Math.min(0.05, this.scene.game.loop.delta / 1000) * 2.2);
    const X = (k) => W / 2 + (k - (CFG.HAND_MAX - 1) / 2) * cellW, cy = (a0 + a1) / 2;
    if (this.holeY !== cy) { this.holeY = cy; this.holes.clear(); for (let k = 0; k < CFG.HAND_MAX; k++) this.holes.fillStyle(0x1c0f05, 0.28).fillRoundedRect(X(k) - 39 * scale, cy - 56 * scale, 78 * scale, 112 * scale, 12); this.nums.forEach((t, k) => t.setPosition(X(k), cy + 56 * scale - 2)); }
    const was = this.posOf || new Map(), at = this.posOf = new Map();      // 牌 id → 目前位置：前面的牌打掉後，後面的牌滑過去補位，不用跳的
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i], c = hand[i];
      if (!c) { s.box.setVisible(false); s.cardId = -1; continue; }
      const x = X(this.cell.get(c.id));
      const pressed = this.down && this.down.id === c.id;
      const link = linkOf(this.g, c.el), ty = (a0 + a1) / 2 - (link || breakEl(this.g) === c.el ? 9 : 0) - (breakEl(this.g) === c.el && inGold(this.g) ? 8 + 8 * Math.abs(Math.sin(now / 90)) : 0) + (pressed ? 6 : 0), old = was.get(c.id);
      const q = old ? { x: old.x + (x - old.x) * ease, y: old.y + (ty - old.y) * ease, born: old.born } : { x, y: ty + 70, born: now };      // 新牌從下面滑上來
      at.set(c.id, q); s.bornAt = q.born;
      s.box.setVisible(true).setDepth(40 + i).setPosition(q.x, q.y).setScale((pressed ? scale * 0.94 : scale) * pop(now - q.born));
      if (s.cardId !== c.id || s.lvShown !== c.lv) {
        if (s.cardId === c.id) q.born = now;                 // 同一張牌升階：跳一下
        s.cardId = c.id; s.lvShown = c.lv;
        const tier = lvTier(c.lv);
        s.bg.setTexture(`card_${c.el}_${tier}`);
        const art = this.scene.textures.exists(`el_${c.el}`);
        s.icon.setVisible(art);
        if (art) s.icon.setTexture(`el_${c.el}`).setDisplaySize(47 * s.icon.width / s.icon.height, 47);
        s.glyph.setText(art ? '' : EL_NAME[c.el]);
        fit(s.name.setText(spellOf(c.el, c.sp).name), 61);
        s.lv.setText(c.lv + '階');
        s.linkShown = null;
      }
      const last = link && chainNow(this.g) === ultNeed(this.g, this.g.cfg.CHAIN.need) - 1;       // 五行連招：接得上就發亮、往上浮，標籤寫連招名稱（不只靠顏色）
      const brk = breakEl(this.g) === c.el;                                        // Boss 蓄力中，這張可以打斷：紅光，優先於連招提示
      s.glow.setVisible(!!link || brk);
      const gold = brk && inGold(this.g);                                                        // 蓄力條進了金色段：這張牌換金框、一直跳，現在打最賺
      if (brk) s.glow.setAlpha(0.8 + 0.2 * Math.sin(now / 70)).setTint(gold ? 0xffe03a : 0xff3a1a);
      else if (link) {
        s.glow.setAlpha(0.72 + 0.28 * Math.sin(now / 130)).setTint(last ? 0xff6a2a : 0xffd23f);
        chainTip(this.scene);
      }
      const tag = gold ? '現在！' : brk ? '打斷！' : last ? '放大招' : link;
      if (s.linkShown !== tag) {
        s.linkShown = tag;
        const tier = lvTier(c.lv);
        fit(s.tag.setText(tag || TIER_NAME[tier]), 61).setColor(tag ? '#a3280f' : TIER_CSS[tier]);
      }
    }
  }
}
