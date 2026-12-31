// Boss 蓄力大招的畫面（規則在 core/boss.js）：上方警告牌（招式名、要出的元素、剩多少時間）、Boss 身上聚氣、打斷與吃招的演出
import { EL_CSS, EL_COLOR, EL_NAME } from '../data/spells.js?v=80175227';
import { FONT, bar, fit } from './skin.js?v=80175227';
import { rays } from './inkfx.js?v=80175227';
import { P, TOP, HERO_POS } from './layout.js?v=80175227';
import { sfx } from './audio.js?v=80175227';

const Y = () => TOP + 262;
export class BossFx {
  constructor(scene, g) {
    this.scene = scene; this.g = g; this.was = '';
    const T = (y, size, color) => scene.add.text(360, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#3a0f08', strokeThickness: 6 }).setOrigin(0.5).setDepth(63).setResolution(2).setVisible(false);
    this.red = scene.add.rectangle(360, 640, 720, 4000, 0xc0180c, 0).setDepth(19).setVisible(false);
    this.b = scene.add.graphics().setDepth(62);
    this.title = T(0, 30, '#ffd9c2'); this.hint = T(0, 22, '#fff3d6');
    this.ic = [0, 1, 2].map(() => ({ glow: scene.add.image(0, 0, 'glow').setDepth(62.5).setBlendMode(Phaser.BlendModes.ADD).setVisible(false), im: scene.add.image(0, 0, '__DEFAULT').setDepth(63).setVisible(false) }));
  }

  sync() {
    const c = this.g.charge, s = this.scene, now = s.time.now, on = !!c && !this.g.over;
    this.b.clear();
    if (!on) {
      if (this.shown) { this.shown = false; for (const o of [this.red, this.title, this.hint]) o.setVisible(false); for (const q of this.ic) { q.im.setVisible(false); q.glow.setVisible(false); } }
      return;
    }
    const k = Math.max(0, (c.until - this.g.t) / c.dur), y = Y(), n = c.need.length, urgent = k < 0.35;
    if (!this.shown) { this.shown = true; for (const o of [this.red, this.title, this.hint]) o.setVisible(true); }
    this.red.setAlpha(0.07 + (1 - k) * 0.1 + 0.05 * Math.sin(now / (urgent ? 60 : 130)));
    const w = 404, h = 172, b = this.b;                                                        // 警告牌：深紅底、墨框、金邊，跟羊皮紙介面明顯不同，一眼知道是危險
    b.fillStyle(0x34140c, 0.92).fillRoundedRect(360 - w / 2, y - h / 2, w, h, 16).lineStyle(5, 0x1d0a05, 1).strokeRoundedRect(360 - w / 2, y - h / 2, w, h, 16).lineStyle(3, urgent && now % 240 < 120 ? 0xffe36b : 0xe8573f, 1).strokeRoundedRect(360 - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 12);
    const title = `Boss 蓄力：${c.name}`, hint = `${n > 1 ? '依序打出' : '打出'}「${c.need.map((e) => EL_NAME[e]).join(' → ')}」打斷牠！`;
    if (this.ti !== title) { this.ti = title; fit(this.title.setText(title), w - 34); }
    if (this.hi !== hint) { this.hi = hint; fit(this.hint.setText(hint), w - 34); }
    this.title.setPosition(360, y - 60); this.hint.setPosition(360, y + 44);
    this.ic.forEach((q, i) => {
      const el = c.need[i], show = i < n;
      q.im.setVisible(show); q.glow.setVisible(show && i === c.i);
      if (!show) return;
      const x = 360 + (i - (n - 1) / 2) * 96, done = i < c.i, cur = i === c.i, r = cur ? 31 + 2 * Math.sin(now / 90) : 27;
      b.fillStyle(done ? 0x2f7a45 : 0xf3e4c2, 1).fillCircle(x, y - 9, r).lineStyle(4, cur ? 0xffd23f : 0x1d0a05, 1).strokeCircle(x, y - 9, r);
      if (i < n - 1) b.fillStyle(0xf3e4c2, 1).fillTriangle(x + 42, y - 17, x + 42, y - 1, x + 54, y - 9);
      if (s.textures.exists(`el_${el}`) && q.im.texture.key !== `el_${el}`) q.im.setTexture(`el_${el}`);
      q.im.setPosition(x, y - 9).setScale(40 / q.im.frame.height).setAlpha(done ? 0.35 : 1);
      if (cur) q.glow.setPosition(x, y - 9).setTint(EL_COLOR[el]).setScale(1).setAlpha(0.7);
      if (done) b.lineStyle(6, 0xffffff, 1).beginPath().moveTo(x - 11, y - 9).lineTo(x - 3, y).lineTo(x + 12, y - 20).strokePath();
    });
    bar(b, 360 - w / 2 + 26, y + 66, w - 52, 9, k, urgent ? 0xff4a2a : 0xffc93a);
    const e = this.g.enemies.find((o) => o.id === c.id);                                       // Boss 身上：越來越小的聚氣圈＋吸進去的火星
    if (e) {
      const q = P(e.x, e.id), r = 60 + 130 * k;
      b.lineStyle(6, 0xff5a2a, 0.85).strokeCircle(q.x, q.y - 60, r).lineStyle(2, 0xffe36b, 0.9).strokeCircle(q.x, q.y - 60, r - 7);
      if (now - (this.sparkAt || 0) > 90) { this.sparkAt = now; const a = Math.random() * 6.28; s.fx.spr('glow', q.x + Math.cos(a) * 130, q.y - 60 + Math.sin(a) * 130, { x2: q.x, y2: q.y - 60, w: 34, w2: 10, dur: 0.4, a0: 0.9, a1: 0.2, tint: 0xff7a3a, add: true, depth: 24 }); }
    }
  }
}

const flash = (s, color, a, ms) => { const r = s.add.rectangle(360, 640, 720, 4000, color, 0).setDepth(88); s.tweens.add({ targets: r, alpha: { from: a, to: 0 }, duration: ms, onComplete: () => r.destroy() }); };
function big(s, text, color, y, size = 72) {
  const t = s.add.text(360, y, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#3a0f08', strokeThickness: 12 }).setOrigin(0.5).setDepth(89).setScale(1.8);
  if (t.width > 660) t.setFontSize(size * 660 / t.width);
  s.tweens.add({ targets: t, scale: 1, duration: 170, ease: 'Back.easeOut' });
  s.tweens.add({ targets: t, alpha: 0, y: y - 50, delay: 750, duration: 300, onComplete: () => t.destroy() });
}

// 回傳 true＝這個事件由這裡處理
export function bossEvent(s, ev) {
  const fx = s.fx, q = ev.x === undefined ? null : P(ev.x, ev.id);
  switch (ev.type) {
    case 'charge': fx.glow(q.x, q.y - 60, 340, 0xff5a2a, 0.5, 0.9, 25); s._shake(260, 0.004); sfx.boss(); return true;
    case 'charge_step': fx.boom(ev.el, q.x, q.y - 50, 170); fx.text(360, Y() + 120, '對了！下一個', EL_CSS[ev.el], 28); sfx.merge(); return true;
    case 'charge_break':
      flash(s, 0xffffff, 0.45, 300); rays(fx, q.x, q.y - 60, 620, 0.9, 24.5); fx.glow(q.x, q.y - 60, 420, 0xffd23f, 0.6, 1, 25); fx.burst(q.x, q.y - 60, 0xffd23f, 26); fx.coins(q.x, q.y - 40, 8);
      big(s, '打斷！', '#ffd23f', Y() + 20); fx.text(360, Y() + 95, `金幣 +${ev.v}`, '#ffe9a8', 30);
      s._shake(260, 0.007); s.hitstop = Math.max(s.hitstop, 0.16); sfx.crit(); sfx.level(); return true;
    case 'charge_hit':
      flash(s, 0xd81f0c, 0.5, 480); fx.boom('earth', s.heroX ?? 360, HERO_POS.y - 20, 340);
      big(s, `${ev.name}！`, '#ff8a6a', 560); s._shake(520, 0.013); s.hitstop = Math.max(s.hitstop, 0.12); sfx.boss(); sfx.hurt(); return true;
    default: return false;
  }
}
