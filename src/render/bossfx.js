// Boss 蓄力大招的畫面（規則在 core/boss.js）：上方警告牌（招式名、要出的元素、剩多少時間）、Boss 身上聚氣、打斷與吃招的演出
import { knowsBreak } from './charm-ui.js?v=9e013b1a';
import { iceIcon } from './ice-icon.js?v=9e013b1a';
import { EL_CSS, EL_COLOR, EL_NAME } from '../data/spells.js?v=9e013b1a';
import { FONT, bar, fit } from './skin.js?v=9e013b1a';
import { rays, poof } from './inkfx.js?v=9e013b1a';
import { P, TOP } from './layout.js?v=9e013b1a';
import { SUCKED } from './zones.js?v=9e013b1a';
import { landDust } from './beastfx.js?v=9e013b1a';
import { CLUTCH, chargeLeft, inGold as isGold } from '../core/boss.js?v=9e013b1a';
import { markOn, marksOf } from '../core/marks.js?v=9e013b1a';
import { sfx } from './audio.js?v=9e013b1a';
import { WIND, HIT, HURT } from './foeframes.js?v=9e013b1a';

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

  // 簡單模式的警告牌：Boss 正上方一小條。Boss 走到中間放招，冰符也在中間那格，三樣排成一直線，眼睛不用左右跳（2027-01-02 Muse 第 27 輪）
  _tiny(c, k, urgent, now) {
    const g = this.g, b = this.b, w = 400, h = 84, x = 360, y = TOP + 184, cd = g.charms.cd.ice, left = x - w / 2 + 54, mid = x + 40;
    b.fillStyle(0x34140c, 0.9).fillRoundedRect(x - w / 2, y - h / 2, w, h, 14).lineStyle(4, urgent && now % 240 < 120 ? 0xffe36b : 0xe8573f, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 14);
    const line = cd > g.charge.until - g.t ? '冰符還沒好，撐住！' : cd > 0 ? `冰符再 ${Math.ceil(cd)} 秒就好！` : '快點冰符打斷牠！', title = `${c.name}：${line}`;
    if (this.ti !== title) { this.ti = title; fit(this.title.setText(title), w - 112); }
    this.title.setPosition(mid, y - 12); this.hint.setVisible(false);
    this.ic.forEach((q, i) => { q.im.setVisible(i === 0); q.glow.setVisible(false); });
    b.fillStyle(0xf3e4c2, 1).fillCircle(left, y, 30).lineStyle(4, 0xffd23f, 1).strokeCircle(left, y, 30);
    this.ic[0].im.setTexture(iceIcon(this.scene)); this.ic[0].im.setPosition(left, y).setScale(40 / this.ic[0].im.frame.height).setAlpha(1);
    bar(b, left + 42, y + 16, w - 112, 13, k, 0xe8573f);
  }

  sync() {
    const c = this.g.charge, s = this.scene, now = s.time.now, on = !!c && !this.g.over;
    this.b.clear();
    if (!on) {
      if (this.shown) { this.shown = false; for (const o of [this.red, this.title, this.hint]) o.setVisible(false); for (const q of this.ic) { q.im.setVisible(false); q.glow.setVisible(false); } }
      return;
    }
    const sp = this.g.speed || 1, k = Math.min(1, chargeLeft(this.g) * sp / c.dur), y = Y(), n = c.need.length, urgent = k < 0.35;
    if (!this.shown) { this.shown = true; for (const o of [this.red, this.title, this.hint]) o.setVisible(true); }
    this.red.setAlpha(0.07 + (1 - k) * 0.1 + 0.05 * Math.sin(now / (urgent ? 60 : 130)));
    const b = this.b, tiny = !!this.g.charms; if (tiny) return this._tiny(c, k, urgent, now); const w = 404, h = 172;                                                        // 警告牌：深紅底、墨框、金邊，跟羊皮紙介面明顯不同，一眼知道是危險
    b.fillStyle(0x34140c, 0.78).fillRoundedRect(360 - w / 2, y - h / 2, w, h, 16).lineStyle(5, 0x1d0a05, 1).strokeRoundedRect(360 - w / 2, y - h / 2, w, h, 16).lineStyle(3, urgent && now % 240 < 120 ? 0xffe36b : 0xe8573f, 1).strokeRoundedRect(360 - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 12);
    const title = `Boss 蓄力：${c.name}`, hint = this.g.charms ? (this.g.charms.cd.ice > this.g.charge.until - this.g.t ? '冰符還沒好，撐住！' : this.g.charms.cd.ice > 0 ? `冰符再 ${Math.ceil(this.g.charms.cd.ice)} 秒就好！` : knowsBreak(this.g) || (this.g.stage > 2 && !this.g.cfg.STUDY) ? ' ' : '快點冰符打斷牠！') : `${n > 1 ? '依序打出' : '打出'}「${c.need.map((e) => EL_NAME[e]).join(' → ')}」打斷牠！`, late = isGold(this.g);
    if (this.ti !== title) { this.ti = title; fit(this.title.setText(title), w - 34); }
    const line = late ? '就是現在！壓秒打斷多補兩張牌' : hint; if (this.hi !== line) { this.hi = line; fit(this.hint.setText(line).setColor(late ? '#ffe36b' : '#fff3d6'), w - 34); }
    this.title.setPosition(360, y - 60); this.hint.setPosition(360, y + 44);
    this.ic.forEach((q, i) => {
      const el = c.need[i], show = i < n;
      q.im.setVisible(show); q.glow.setVisible(show && i === c.i);
      if (!show) return;
      const x = 360 + (i - (n - 1) / 2) * 96, done = i < c.i, cur = i === c.i, r = cur ? 31 + 2 * Math.sin(now / 90) : 27;
      b.fillStyle(done ? 0x2f7a45 : 0xf3e4c2, 1).fillCircle(x, y - 9, r).lineStyle(4, cur ? 0xffd23f : 0x1d0a05, 1).strokeCircle(x, y - 9, r);
      if (i < n - 1) b.fillStyle(0xf3e4c2, 1).fillTriangle(x + 42, y - 17, x + 42, y - 1, x + 54, y - 9);
      if (this.g.charms) q.im.setTexture(iceIcon(s));
      else if (s.textures.exists(`el_${el}`) && q.im.texture.key !== `el_${el}`) q.im.setTexture(`el_${el}`);
      q.im.setPosition(x, y - 9).setScale(40 / q.im.frame.height).setAlpha(done ? 0.35 : 1);
      if (cur) q.glow.setPosition(x, y - 9).setTint(EL_COLOR[el]).setScale(1).setAlpha(0.7);
      if (done) b.lineStyle(6, 0xffffff, 1).beginPath().moveTo(x - 11, y - 9).lineTo(x - 3, y).lineTo(x + 12, y - 20).strokePath();
    });
    const gold = this.g.f ? Math.min(1, CLUTCH * sp / c.dur) : 0, inGold = late, bx = 360 - w / 2 + 26, bw = w - 52;
    bar(b, bx, y + 64, bw, 13, k, inGold ? (now % 200 < 100 ? 0xfff3a0 : 0xffc21a) : 0xe8573f);
    if (gold) b.fillStyle(0xffd23f, inGold ? 0 : 0.55).fillRect(bx, y + 64, bw * gold, 13).fillStyle(0xfff3d6, 1).fillRect(bx + bw * gold - 2, y + 58, 4, 25);      // 金色段：走進這裡才打斷，多補兩張牌
    // 魔王身上的動作與特效在 bossmoves.js（以前這裡只畫一個越縮越小的圈）
  }
}

const flash = (s, color, a, ms) => { const r = s.add.rectangle(360, 640, 720, 4000, color, 0).setDepth(88); s.tweens.add({ targets: r, alpha: { from: a, to: 0 }, duration: ms, onComplete: () => r.destroy() }); };
export function big(s, text, color, y, size = 72, stay = 750) {
  s.bigTill = s.time.now + 1100;
  const t = s.add.text(360, y, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#3a0f08', strokeThickness: 12 }).setOrigin(0.5).setDepth(89).setScale(1.8);
  if (t.width > 660) t.setFontSize(size * 660 / t.width);
  s.tweens.add({ targets: t, scale: 1, duration: 170, ease: 'Back.easeOut' });
  s.tweens.add({ targets: t, alpha: 0, y: y - 50, delay: stay, duration: 300, onComplete: () => t.destroy() });
}

function dim(s, a, hold) {                                 // 背景壓暗，只留怪物與特效；畫在怪的後面
  if (!s._bossDim) s._bossDim = s.add.rectangle(360, 640, 900, 2600, 0x140608).setDepth(10.95).setAlpha(0);
  s.tweens.killTweensOf(s._bossDim); s.tweens.add({ targets: s._bossDim, alpha: a, duration: 150, yoyo: true, hold, onComplete: () => s._bossDim.setAlpha(0) });
}

// 登場：整隻走進畫面的那一刻全場停下，舉起武器、砸地示威、報上名字。中型 Boss 只有短版
export function bossEnter(s, foes, im, e) {
  const boss = !!e.def.boss, up = boss ? 420 : 200, y = im.y + (im.m.air ? im.m.bh * 0.5 : 0), fx = s.fx;
  s.hitstop = Math.max(s.hitstop, boss ? 1.25 : 0.55); dim(s, boss ? 0.62 : 0.4, boss ? 900 : 320);
  foes.pose(e.id, WIND, up); sfx.boss();
  s.time.delayedCall(up, () => {
    if (s.g.over || !foes.get(e.id)) return;
    foes.pose(e.id, HIT, boss ? 620 : 300); s._shake(boss ? 420 : 200, boss ? 0.011 : 0.005); sfx.hit('boss');
    if (boss) { rays(fx, im.x, y - 90, 700, 0.9, 10.97); }
    landDust(fx, im.x, y, boss ? 3 : 2); big(s, e.def.name, boss ? '#ffb08a' : '#ffe0b0', y + 90, boss ? 84 : 54);
  });
}

// 倒下：先僵住、身上連爆幾下，再往後倒、炸開。done 要在最後呼叫（圖才會收回去）
export function bossFall(s, im, done) {
  const fx = s.fx, boss = im.boss, x = im.x, y = im.y, T = boss ? 820 : 320, H = im.m.bh, mid = im.m.air ? y : y - H * 0.5;
  s.falling = (s.falling || 0) + 1;
  im.setFrame(HURT, false, false).clearTint(); flash(s, 0xffffff, boss ? 0.5 : 0.25, 260); s._shake(T, boss ? 0.006 : 0.003); if (boss) dim(s, 0.5, T);
  s.tweens.add({ targets: im, x: x + 7, duration: 34, yoyo: true, repeat: Math.floor(T / 68) });
  for (let i = 0; i < (boss ? 5 : 2); i++) s.time.delayedCall(i * T / 5, () => { const a = x + (Math.random() - 0.5) * H * 0.7, b = mid + (Math.random() - 0.5) * H * 0.7; poof(fx, a, b, 54); fx.burst(a, b, 0xffd23f, 7); im.setTintFill(0xfff3d6); s.time.delayedCall(50, () => im.clearTint()); sfx.hit('boss'); });
  s.time.delayedCall(T, () => {
    s.tweens.killTweensOf(im); rays(fx, x, mid, boss ? 760 : 360, 0.9, 24.5); poof(fx, x, mid, boss ? 260 : 120, boss); fx.coins(x, mid, boss ? 16 : 6); fx.burst(x, mid, 0xffd23f, boss ? 30 : 10); s._shake(300, boss ? 0.012 : 0.004); sfx.boss();
    s.tweens.add({ targets: im, rotation: -im.dir * 0.55, y: y + 14, alpha: 0, duration: 300, ease: 'Quad.easeIn', onComplete: () => { done(); if (s.g.over && s.g.won) big(s, '通關！', '#ffd23f', 480, 96); s.time.delayedCall(s.g.over ? 850 : 0, () => { s.falling--; }); } });       // 打贏的那一刻留給玩家看，再進結算
  });
}

// 回傳 true＝這個事件由這裡處理
export function bossEvent(s, ev) {
  const fx = s.fx, q = ev.x === undefined ? null : SUCKED.get(ev.id) || P(ev.x, ev.id);
  switch (ev.type) {
    case 'charge': rays(fx, q.x, q.y - 90, 560, 0.6, 10.96); landDust(fx, q.x, q.y, 3); s._shake(260, 0.006); sfx.boss(); return true;
    case 'charge_step': fx.boom(ev.el, q.x, q.y - 50, 170); fx.text(360, Y() + 120, '對了！下一個', EL_CSS[ev.el], 28); sfx.merge(); return true;
    case 'charge_late': fx.text(360, Y() + 120, '牌對了，慢了一步！', '#ffd9c2', 28); sfx.hit('shell'); return true;
    case 'charge_wrong': fx.text(360, Y() + 120, `不是這張，要打「${EL_NAME[ev.need]}」`, '#d8d2c4', 26); sfx.hit('shell'); return true;
    case 'charge_break':
      s.foes.pose(ev.id, HURT, 900);
      flash(s, 0xffffff, 0.45, 300); rays(fx, q.x, q.y - 120, 620, 0.9, 10.96); fx.burst(q.x, q.y - 60, 0xffd23f, 26); fx.coins(q.x, q.y - 40, 8);
      big(s, '打斷！', '#ffd23f', 668); fx.text(360, 738, `金幣 +${ev.v}`, '#ffe9a8', 30); if (ev.clutch) { const m = markOn(s.g) && marksOf(s.g.stage).find((x) => x.id === 'clutch'); big(s, m && m.v(s.g) <= m.n ? `壓秒打斷 ${m.v(s.g)}/${m.n}！補兩張牌` : '壓秒打斷！補兩張牌', '#9ff0ff', Y() + 160, 50); }
      s._shake(260, 0.007); s.hitstop = Math.max(s.hitstop, 0.16); s.slowTill = s.time.now + 900; sfx.crit(); sfx.level(); return true;
    case 'charge_hit': s.bigHit = { at: s.time.now };      // 扣多少血由 hero_hit 那邊寫成全場最大的字
      s.foes.moves.hit(ev); flash(s, 0xd81f0c, 0.4, 420);
      big(s, `${ev.name}！`, '#ff8a6a', 300, 60); fx.text(360, 365, s.g.charms ? '下次蓄力時，點冰符打斷' : '沒打斷！看紅框的牌', '#ffd9c2', 30); s._shake(520, 0.013); s.hitstop = Math.max(s.hitstop, 0.12); sfx.boss(); sfx.hurt(); return true;
    case 'summon_call': s.foes.pose(ev.id, HIT, 420); for (let i = 0; i < 5; i++) fx.part('ink_curl', q.x + (i - 2) * 40, q.y - 20, { w: 34, w2: 10, vy: -160, vx: (i - 2) * 50, dur: 0.6, tint: 0xb46bff, spin: 5, depth: 13 }); return true;      // 平常叫小蟲：舉杖、冒紫煙（以前完全沒畫面）
    default: return false;
  }
}
