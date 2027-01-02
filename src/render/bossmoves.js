// 魔王放大招的動作（2027-01-02 重做，Steve 第二次說「還是只有圈圈」）。這裡不准再畫任何圈圈、法陣。
// 一開始蓄力：走到場地中間、身體變大，頭上舉出一個越長越大的東西（巨岩、火焰巨棒、巨蟲、大貓爪），多大＝蓄力多久。
// 出手：整個砸到城牆上。被冰符打斷：東西掉下來砸在牠自己頭上。所以打不打斷都看得到完整的戲。
// 規則在 core/boss.js：蓄力時間到的那一刻主角受傷，出手從「蓄力剩 LEAP 秒」開始演，打到城牆剛好對上。時間一律看 g.t（暫停、停格時跟著停）。
// state() 回傳 { f 哪一格, x, y 離原位多少, z 離地多高, rot, sx, sy, k 放大幾倍 }，由 foeview.js 套到圖上；道具圖 bp_*（tools/boss_props.py）。
import { CROUCH, WIND, HIT, BITE, HURT } from './foeframes.js?v=9e013b1a';
import { HERO_POS, WALL_Y } from './layout.js?v=9e013b1a';
import { SUCKED } from './zones.js?v=9e013b1a';
import { chargeLeft } from '../core/boss.js?v=9e013b1a';
import { rockImpact } from './rockfx.js?v=9e013b1a';
import { poof, rays } from './inkfx.js?v=9e013b1a';
import { landDust } from './beastfx.js?v=9e013b1a';
import { sfx } from './audio.js?v=9e013b1a';
import { big } from './bossfx.js?v=9e013b1a';

const R = (a, b) => a + Math.random() * (b - a), cl = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k);
const LEAP = 1.25, BACK = 1.3, HANG = 0.28, DROP = 0.58, DAZE = 1.7;       // 出手幾秒、砸完站多久加跳回去幾秒、打斷後東西先停在半空多久、幾秒砸到頭、暈多久
// k 蓄滿時身體放大幾倍；prop 道具、多高（蓄滿）、飛到城牆時多高
const SET = {
  general: { k: 1.3, prop: 'bp_rock', h: 265, h2: 330 },
  warlord: { k: 1.3, prop: 'bp_club', h: 370, h2: 450 },
  summoner: { k: 1.3, prop: 'bp_bug', h: 290, h2: 430 },
  cat: { k: 1.6, prop: 'bp_paw', h: 270, h2: 430 },
};
const kind = (t) => (SET[t] ? t : 'general');

export class BossMoves {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.cur = null; this.back = null; this.last = null; this.ghosts = []; this.tick = 0;
    this.prop = scene.add.image(0, 0, '__DEFAULT').setDepth(12.95).setVisible(false);
    this.dark = scene.add.rectangle(360, 640, 900, 2600, 0x1a0b12).setDepth(12.85).setAlpha(0).setVisible(false);
  }
  // 正在放招或剛打完：這時不跳一般傷害數字，也先不罩冰塊（冰塊會把東西砸頭整段蓋掉，2027-01-02 Muse 第 25 輪）
  busy() { const t = this.sc.time.now; if (this.cur || this.back) this.calm = t + 1000; return t < (this.calm || 0); }      // 收招後再安靜 1 秒（Muse 第 27 輪）
  dazed(e) { const b = this.back; if (b && !b.hit && b.id === e.id) return true; if (this.noIce !== e.id) return false; if (e.freeze > this.g.t) return true; this.noIce = 0; return false; }      // 打斷的那一次凍住，從頭到尾都是頭暈冒星星，不要過一會兒又變冰塊
  // 道具擺在哪：h 幾像素高，oy 圖的哪裡對準 (x,y)
  put(x, y, h, rot = 0, oy = 0.5, a = 1) {
    const o = this.prop, key = SET[this.kd].prop; if (!this.sc.textures.exists(key)) return;
    if (o.texture.key !== key) o.setTexture(key);
    o.setVisible(true).setOrigin(0.5, oy).setPosition(x, y).setScale(h / o.frame.height).setRotation(rot).setAlpha(a).setFlipX(false); this.at = { x, y, h, rot, oy };
  }
  // 每一幀問一次：這隻現在該擺什麼姿勢（沒有在放招就回 null）。q＝牠原本站的位置
  state(e, s, q) {
    const g = this.g, c = g.charge;
    if (c && c.id === e.id) {
      const left = chargeLeft(g);
      if (!this.cur || this.cur.c !== c) { this.cur = { id: e.id, c, total: Math.max(left, LEAP + 0.5), t0: g.t, once: {} }; this.back = null; this.landed = false; this.kd = kind(e.type); }
      const S = SET[this.kd], t = g.t - this.cur.t0, go = out(cl(t / 0.7)), home = { x: mix(q.x, 360, 0.75), y: Math.max(q.y, WALL_Y - 165) };
      const u = cl(1 - (left - LEAP) / (this.cur.total - LEAP)), p = left > LEAP ? -1 : 1 - left / LEAP, k = mix(1, S.k, Math.min(1, go * 0.45 + u * 0.55));
      const c0 = { x: mix(q.x, home.x, go), y: mix(q.y, home.y, go), k, H: s.m.bh, dir: s.face || 1, hx: this.sc.heroX ?? 360, hy: WALL_Y + 8, t, u };
      this.prop.setDepth(12.95); this.dark.setVisible(true).setAlpha(go * (0.3 + 0.2 * u));
      const r = p < 0 ? this.wind(c0, s) : this[this.kd](p, c0, s);
      this.last = { f: r.f, x: c0.x + (r.x || 0) - q.x, y: c0.y + (r.y || 0) - q.y, z: r.z || 0, rot: r.rot || 0, sx: r.sx || 1, sy: r.sy || 1, k: r.k || k };
      SUCKED.set(e.id, { x: q.x + this.last.x, y: q.y + this.last.y });
      return this.last;
    }
    if (this.cur && this.cur.id === e.id) { this.back = { id: e.id, t0: g.t, from: this.last, hit: this.landed, at: this.at, once: {} }; this.noIce = this.landed ? 0 : e.id; this.cur = null; this.landed = false; }
    const b = this.back; if (!b || b.id !== e.id) return null;
    const t = g.t - b.t0, o = b.from, hold = b.hit ? 0.5 : DAZE, D = b.hit ? BACK : DAZE + 0.45, p = cl((t - hold) / (D - hold));
    if (t >= D || !o) { this.stop(); SUCKED.delete(e.id); return null; }
    this.dark.setAlpha(0.45 * (1 - cl((t - (b.hit ? 0 : DROP)) / 0.4)));
    let sx = 1, sy = 1;
    if (!b.hit) {                                                                    // 打斷：手上的東西掉下來砸到自己頭上，壓扁再彈回來
      const hx = q.x + o.x, hy = q.y + o.y - s.m.bh * o.k * 0.92, d = cl((t - HANG) / (DROP - HANG)), a = b.at;
      if (a && d < 1 && this.kd === 'warlord') {      /* 巨棒脫手：翻到頭頂上、棒頭朝下，整支砸下來 */ const j = out(cl(t / HANG)), L = Math.max(a.h, 300), dir = s.face || 1; this.prop.setDepth(27); this.put(mix(a.x, hx, j), mix(a.y, hy - L * 0.72, j) + L * 0.3 * d * d, L, mix(a.rot, Math.PI * dir, j), mix(a.oy, 0.5, j)); }
      else if (a && d < 1) { this.prop.setDepth(27); this.put(mix(a.x, hx, d), mix(a.y, hy, d * d) + (d ? 0 : Math.sin(t * 70) * 5), Math.max(a.h, 190) * (1 - 0.12 * d), a.rot + d * 1.6 * (s.face || 1), mix(a.oy, 0.5, d)); }
      else { this.prop.setVisible(false); if (!b.once.hit) { b.once.hit = 1; this.crash(hx, hy); } const w = cl((t - DROP) / 0.4), v = Math.cos(w * 9) * (1 - w); sx = 1 + 0.26 * v; sy = 1 - 0.3 * v; }
    } else { const w = cl(t / 0.3), v = Math.cos(w * 8) * (1 - w); sx = 1 + 0.12 * v; sy = 1 - 0.12 * v; }
    const e2 = out(p), r = { f: !b.hit ? HURT : p === 0 ? BITE : p < 0.5 ? CROUCH : null, x: o.x * (1 - e2), y: o.y * (1 - e2), z: o.z * (1 - cl(t / 0.2)) + Math.sin(p * Math.PI) * 70, rot: o.rot * (1 - cl(t / 0.2)), sx, sy, k: mix(o.k, 1, p) };
    SUCKED.set(e.id, { x: q.x + r.x, y: q.y + r.y }); return r;
  }
  stop() { this.cur = this.back = this.at = null; this.prop.setVisible(false); this.dark.setVisible(false).setAlpha(0); }
  // foeview 每幀最後叫一次：放到一半就被打倒的，道具要收掉
  end(seen) { const c = this.cur || this.back; if (c && !seen.has(c.id)) { if (this.at && this.prop.visible) this.crash(this.at.x, this.at.y); this.stop(); } }
  once(k, f) { if (this.cur && !this.cur.once[k]) { this.cur.once[k] = 1; f(); } }
  every(ms, f) { const n = this.sc.time.now; if (n - this.tick > ms) { this.tick = n; f(); } }
  onBeat(t, beat, f) { const n = Math.floor(t / beat); if (this.cur && this.cur.n !== n) { this.cur.n = n; f(); } }

  // ---- 預備：身體變大、東西越長越大（u 0→1），越接近出手抖得越兇 ----
  wind(c, s) {
    const fx = this.sc.fx, S = SET[this.kd], { t, u, x, y, k, H, dir } = c, top = y - H * k, grow = out(cl(t / 0.45)) * mix(this.kd === 'warlord' ? 0.5 : 0.62, 1, u), h = S.h * grow, shake = Math.sin(t * 60) * 5 * u * u, rise = cl(t / 0.5);
    if (this.kd === 'general') {                                                     // 石將軍：把整塊地挖起來舉過頭，石頭一直從地上飛上去黏成一大顆
      const beat = mix(0.6, 0.3, u), push = Math.abs(Math.sin(t / beat * 3.14)) * 12;
      this.onBeat(t, beat, () => { this.sc._shake(80, 0.002 + 0.003 * u); landDust(fx, x, y, 1); for (let i = 0; i < 4; i++) { const a = x + R(-150, 150); fx.spr(`rock_chunk_${i}`, a, y + R(-10, 10), { x2: x + R(-30, 30), y2: top - h * 0.3, w: R(22, 40), w2: 18, dur: 0.36, a0: 1, a1: 1, spin: R(-8, 8), depth: 13 }); } });
      this.put(x + shake, top - h * 0.3 - push, h, Math.sin(t * 3) * 0.08);
      return { f: WIND, x: shake * 0.5, z: push * 0.5, sx: 1 + 0.03 * Math.sin(t * 9), sy: 1 - 0.03 * Math.sin(t * 9) };
    }
    if (this.kd === 'warlord') {                                                     // 狂戰將：狼牙棒燒起來越變越長，在頭上甩
      const a = -0.5 * dir + Math.sin(t * mix(5, 16, u)) * mix(0.12, 0.2, u), px = x - dir * 44 * k, py = y - H * k * 0.4;      /* 疊在手上那根的位置，看起來就是同一根燒起來變大 */
      this.put(px, py, h, a, 0.94);
      this.every(mix(80, 35, u), () => { const r = h * R(0.55, 0.95); fx.part(`ink_flame_${Math.random() < 0.5 ? 0 : 1}`, px + Math.sin(a) * r, py - Math.cos(a) * r, { w: R(26, 48), w2: 6, vy: -R(60, 160), vx: R(-50, 50), dur: R(0.35, 0.6), depth: 13, fadeAt: 0.6 }); });
      return { f: WIND, x: shake, rot: -0.06 * dir };
    }
    if (this.kd === 'summoner') {                                                    // 蟲巫師：法杖舉高，紫煙從四周吸進來，捏出一隻越長越大的巨蟲
      const bx = x + shake, by = top - h * 0.28 + Math.sin(t * 4) * 8;
      this.put(bx, by, h * (1 + 0.05 * Math.sin(t * 11)), Math.sin(t * 5) * 0.1);
      this.every(mix(75, 40, u), () => { const a = R(0, 6.28), r = R(150, 260); fx.spr('ink_curl', bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.7, { x2: bx, y2: by, w: 44, w2: 14, dur: 0.42, a0: 1, a1: 0.5, ease: 'in', tint: 0xb46bff, spin: 6, depth: 12.94 }); });
      return { f: u > 0.45 ? HIT : WIND, z: 18 * rise + Math.sin(t * 4) * 8, rot: Math.sin(t * 3) * 0.05 };
    }
    this.put(x - dir * 20 + Math.sin(t * 7) * 14, top - h * 0.3, h, Math.sin(t * 7) * 0.22);      /* 大貓：壓低身體扭屁股，頭上的大貓爪一張一合 */
    this.every(170, () => fx.part(`dust_puff_${Math.floor(R(0, 3))}`, x - dir * 90, y - 4, { w: 30, w2: 70, vx: -dir * R(80, 150), vy: -25, drag: 3, dur: 0.5, a: 0.7, depth: 12 }));
    const w = Math.sin(t * mix(10, 22, u)); return { f: CROUCH, x: w * 8, rot: w * 0.05, sx: 1.05, sy: 0.9 + 0.03 * w };
  }

  // ---- 出手：p 0→1，到 1 就是砸到城牆的那一刻。c.hx、c.hy＝落點 ----
  general(p, c) {                                                                    // 抱著巨岩跳起來，用力往城牆丟
    const S = SET.general, J = 0.45, top = c.y - c.H * c.k; this.once('up', () => { landDust(this.sc.fx, c.x, c.y, 3); sfx.cast('wind'); });
    const z = Math.sin(Math.min(1, p / 0.9) * Math.PI) * 130;
    if (p < J) { this.put(c.x, top - S.h * 0.3 - z, S.h, 0); return { f: WIND, z, sy: 1.08, sx: 0.95 }; }
    this.once('throw', () => { sfx.cast('thunder'); this.sc._shake(150, 0.006); });
    const k = (p - J) / (1 - J); this.put(mix(c.x, c.hx, k), mix(top - S.h * 0.3 - 128, c.hy - S.h2 * 0.35, k * k), mix(S.h, S.h2, k), k * 4 * c.dir);
    return { f: HIT, z, rot: 0.16 * c.dir };
  }
  warlord(p, c, s) {                                                                 // 往前衝一大步，巨棒從背後整圈掄過頭頂，砸在城牆上
    const S = SET.warlord, D = 0.42, fx = this.sc.fx, k = cl(p / D), side = c.dir; this.once('go', () => { landDust(fx, c.x, c.y, 3); sfx.cast('fire'); }); this.ghost(s, 45, 0xff8a5a);
    const w = cl((p - D) / (1 - D)), dx = Math.max(-200, Math.min(200, c.hx - side * 165 - c.x)) * k, px = c.x + dx - side * 44 * c.k * (1 - k * 0.6), py = c.y - c.H * c.k * 0.42, a = p < D ? mix(-0.5, -1.1, k) * side : mix(-1.1, 2.75, w * w) * side;
    this.put(px, py, mix(S.h, S.h2, p), a, 0.94);
    if (p > D) { this.once('swing', () => sfx.cast('wind')); const r = S.h2 * 0.75; this.every(14, () => fx.part(`ink_flame_${Math.random() < 0.5 ? 0 : 1}`, px + Math.sin(a) * r, py - Math.cos(a) * r, { w: R(50, 84), w2: 10, dur: 0.34, depth: 12.94, rot: a, fadeAt: 0.5 })); }
    return { f: p < D ? WIND : HIT, x: dx, z: Math.sin(p * 3.14) * 60, rot: (p < D ? -0.12 : 0.18 * w) * side };
  }
  summoner(p, c) {                                                                   // 法杖往前一指，巨蟲張著嘴撲到城牆上，越撲越大，旁邊跟著一群小蟲
    const S = SET.summoner, fx = this.sc.fx, top = c.y - c.H * c.k, J = 0.3; if (p < J) { const k = p / J; this.put(c.x, top - S.h * 0.28 - 40 * k, S.h * (1 + 0.15 * Math.sin(k * 20)), 0); return { f: WIND, z: 18 + 30 * k }; }
    this.once('go', () => { sfx.cast('thunder'); this.sc._shake(200, 0.006); for (let i = 0; i < 9; i++) fx.spr('boss_bug', c.x + R(-90, 90), top + R(0, 60), { x2: c.hx + (i - 4) * 66, y2: c.hy - R(0, 40), w: 34, w2: 62, dur: LEAP * (1 - J) * R(0.75, 1), a0: 1, a1: 1, ease: 'in', depth: 12.94, rot: 0 }); });
    const k = (p - J) / (1 - J), q = k * k; this.put(mix(c.x, c.hx, k) + Math.sin(k * 9) * 46 * (1 - k), mix(top - S.h * 0.28 - 40, c.hy - S.h2 * 0.4, q), mix(S.h, S.h2, q), Math.sin(k * 14) * 0.14);
    return { f: HIT, z: 48 * (1 - k), rot: 0.14 * c.dir, sx: 1.05 };
  }
  cat(p, c, s) {                                                                     // 整隻跳起來，大貓爪從天上拍下來
    const S = SET.cat, top = c.y - c.H * c.k, J = 0.45, z = Math.sin(p * Math.PI) * 150; this.ghost(s, 40, 0xffc27a); this.once('go', () => { landDust(this.sc.fx, c.x, c.y, 2); sfx.cast('wind'); });
    if (p < J) { const k = out(p / J); this.put(mix(c.x, c.hx, k), mix(top - S.h * 0.3, WALL_Y - 500, k), mix(S.h, S.h2, k), -0.35 * k * c.dir); return { f: WIND, z, rot: -0.14 * c.dir }; }
    const k = (p - J) / (1 - J); this.put(c.hx, mix(WALL_Y - 500, c.hy - S.h2 * 0.4, k * k * k), S.h2, -0.35 * (1 - k) * c.dir);
    return { f: HIT, y: 30 * k, z, rot: 0.16 * c.dir };
  }

  // 砸到城牆的那一刻（規則的 charge_hit）：東西碎開，四隻不一樣
  hit(ev) {
    const sc = this.sc, fx = sc.fx, k = this.kd, x = sc.heroX ?? 360, y = WALL_Y - 6; this.landed = true; this.prop.setVisible(false);
    if (!ev.blocked) for (let i = -1; i < 2; i++) fx.part('rock_crack', x + i * 105, WALL_Y + 34 + (i ? 8 : 0), { w: i ? 130 : 190, dur: 7, fadeIn: 0.02, fadeAt: 0.8, a: 1, depth: 5, rot: R(-0.5, 0.5) });      // 城牆留下裂痕，好幾秒才補好
    if (!ev.blocked) for (let i = 0; i < 12; i++) fx.part(`rock_chunk_${i % 5}`, x + R(-120, 120), y, { w: R(20, 44), vx: R(-420, 420), vy: -R(320, 720), gy: 1500, floor: HERO_POS.y + 20, dur: R(0.8, 1.2), spin: R(-12, 12), depth: 27 });      // 城牆的石塊會飛；護盾全擋就不裂
    if (k === 'cat') { for (let i = -1.5; i < 2; i++) fx.spr('boss_claw', x + i * 62, y - 30, { w: 64, w2: 84, dur: 0.75, a0: 1, a1: 0, rot: 0.3, depth: 27 }); poof(fx, x, y - 40, 200); }
    else if (k === 'warlord') { fx.boom('fire', x, y - 20, 330); rays(fx, x, y - 30, 560, 0.5, 24.6); for (let i = 0; i < 14; i++) fx.part(`ink_flame_${i % 2}`, x, y - 20, { w: R(34, 62), w2: 8, vx: R(-460, 460), vy: -R(120, 520), gy: 700, dur: 0.7, depth: 27 }); }
    else if (k === 'summoner') { fx.boom('thunder', x, y - 20, 330); rays(fx, x, y - 60, 560, 0.5, 24.6); poof(fx, x, y - 60, 240); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; fx.part(i % 2 ? 'ink_curl' : 'boss_bug', x, y - 70, { w: 54, w2: 20, vx: Math.cos(a) * 420, vy: Math.sin(a) * 340, drag: 1.6, dur: 0.8, tint: i % 2 ? 0xb46bff : null, spin: 7, depth: 27 }); } }
    else rockImpact(fx, x, y - 20, 380);
  }
  // 打斷：東西在牠頭上碎掉
  crash(x, y) {
    const fx = this.sc.fx, k = this.kd; this.sc._shake(220, 0.009); sfx.hit('boss');
    if (k === 'general') for (let i = 0; i < 14; i++) fx.part(`rock_chunk_${i % 5}`, x + (i % 2 ? 1 : -1) * R(50, 120), y - R(0, 50), { w: R(36, 62), vx: R(-380, 380), vy: -R(120, 460), gy: 1300, floor: y + 300, dur: 1, spin: R(-12, 12), depth: 27 });
    else if (k === 'warlord') for (let i = 0; i < 16; i++) fx.part(i % 2 ? 'ink_flame_0' : 'ink_flame_1', x + (i % 4 < 2 ? 1 : -1) * R(50, 120), y - R(0, 50), { w: R(48, 78), w2: 20, vx: R(-360, 360), vy: -R(80, 420), gy: 620, dur: 1.1, depth: 27 });
    else if (k === 'summoner') for (let i = 0; i < 14; i++) { const a = i * 0.449; fx.part(i % 2 ? 'ink_curl' : 'boss_bug', x + Math.cos(a) * 100, y - 30 + Math.sin(a) * 40, { w: 74, w2: 46, vx: Math.cos(a) * 380, vy: Math.sin(a) * 290 - 80, drag: 1.4, dur: 1.2, tint: i % 2 ? 0xb46bff : null, spin: 6, depth: 27 }); }
    big(this.sc, '咚！', '#ffe36b', y - 90, 96);      /* 砸到頭的那一下 */ for (let i = 0; i < 6; i++) { const a = i * 1.047; fx.spr('toon_star', x, y, { x2: x + Math.cos(a) * 170, y2: y + Math.sin(a) * 120, w: 46, w2: 30, dur: 0.55, a0: 1, a1: 0, spin: 9, depth: 27 }); }
    poof(fx, x, y, k === 'cat' ? 190 : 130); fx.burst(x, y, 0xffd23f, 12);
  }

  // 殘影：把當下那一格留在原地淡掉（最多 7 張輪流用）
  ghost(s, ms, tint) {
    const sc = this.sc, now = sc.time.now; if (now - (this.gAt || 0) < ms || sc.fx.busy(0.85)) return; this.gAt = now;
    const o = this.ghosts.length < 7 ? sc.add.image(0, 0, s.texture.key) : this.ghosts.shift(); this.ghosts.push(o); sc.tweens.killTweensOf(o);
    o.setTexture(s.texture.key, s.f).setVisible(true).setOrigin(s.face < 0 ? 1 - s.m.ax : s.m.ax, s.m.ay).setFlipX(s.face < 0).setPosition(s.x, s.y).setScale(Math.abs(s.scaleX), s.scaleY).setRotation(s.rotation).setDepth(s.depth - 0.001).setTint(tint).setAlpha(0.5);
    sc.tweens.add({ targets: o, alpha: 0, duration: 260, onComplete: () => o.setVisible(false) });
  }
}
