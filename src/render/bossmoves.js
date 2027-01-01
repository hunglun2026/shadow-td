// 魔王放大招的動作（2027-01-02 Steve：放招沒有動畫，只有一個圈圈）。四隻各一套：預備 → 出手 → 收招，都有換姿勢、位移、地面效果。
// 規則在 core/boss.js：蓄力時間到的那一刻主角受傷。所以出手的動作從「蓄力剩 LEAP 秒」開始演，打到主角的瞬間剛好對上規則；
// 中途被冰符打斷就從半空掉回原位。時間一律看 g.t（遊戲暫停、停格時動作跟著停）。
// state() 回傳 { f 哪一格, x, y 離原位多少, z 離地多高, rot, sx, sy }，由 foeview.js 套到圖上；貼圖在 vfxtex.js 的 buildBossTextures。
import { CROUCH, WIND, HIT, BITE, HURT } from './foeframes.js?v=6494b256';
import { HERO_POS, WALL_Y, P } from './layout.js?v=6494b256';
import { chargeLeft } from '../core/boss.js?v=6494b256';
import { rockImpact } from './rockfx.js?v=6494b256';
import { poof, rays } from './inkfx.js?v=6494b256';
import { landDust } from './beastfx.js?v=6494b256';
import { sfx } from './audio.js?v=6494b256';

const R = (a, b) => a + Math.random() * (b - a), cl = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const LEAP = { general: 0.95, warlord: 0.7, summoner: 0.8, cat: 0.62 }, BACK = { general: 0.75, warlord: 0.85, summoner: 0.8, cat: 0.8 };
const kind = (t) => (LEAP[t] ? t : 'general');

export class BossMoves {
  constructor(scene, g) { this.sc = scene; this.g = g; this.cur = null; this.back = null; this.last = { x: 0, y: 0, z: 0, rot: 0 }; this.ghosts = []; this.tick = 0; }
  // 每一幀問一次：這隻現在該擺什麼姿勢（沒有在放招就回 null）。q＝牠原本站的位置
  state(e, s, q) {
    const g = this.g, c = g.charge;
    if (c && c.id === e.id) {
      if (!this.cur || this.cur.id !== e.id || this.cur.c !== c) { this.cur = { id: e.id, c, t0: g.t, once: {} }; this.back = null; }
      const k = kind(e.type), left = chargeLeft(g), L = LEAP[k], hx = (this.sc.heroX ?? 360) - q.x, hy = Math.min(WALL_Y - 14, HERO_POS.y) - q.y, near = Math.max(0, hy);
      const st = left > L ? this.wind(k, g.t - this.cur.t0, cl(1 - (left - L) / 2.2), q, s) : this[k](1 - left / L, hx, near, q, s);
      return (this.last = st);
    }
    if (this.cur && this.cur.id === e.id) { this.back = { id: e.id, t0: g.t, from: this.last, k: kind(e.type), hit: !!this.landed }; this.cur = null; this.landed = false; }
    const b = this.back; if (!b || b.id !== e.id) return null;
    const t = g.t - b.t0, D = b.hit ? BACK[b.k] : 0.3, hold = b.hit ? 0.26 : 0, p = cl((t - hold) / (D - hold)), o = b.from;
    if (t >= D) { this.back = null; return null; }
    const hop = b.hit && (b.k === 'cat' || b.k === 'warlord') ? Math.sin(p * Math.PI) * 46 : 0, ease = 1 - (1 - p) * (1 - p);
    return { f: !b.hit ? HURT : p === 0 ? BITE : p < 0.5 ? CROUCH : null, x: o.x * (1 - ease), y: o.y * (1 - ease), z: o.z * (1 - cl(p * 2)) + hop, rot: (o.rot || 0) * (1 - ease), sx: 1, sy: 1 };
  }
  once(k, f) { if (this.cur && !this.cur.once[k]) { this.cur.once[k] = 1; f(); } }
  every(ms, f) { const n = this.sc.time.now; if (n - this.tick > ms) { this.tick = n; f(); } }

  // ---- 預備：每隻不一樣，越接近出手越急（u 0→1）----
  wind(k, t, u, q, s) {
    const fx = this.sc.fx, H = s.m.bh, beat = mix(0.95, 0.42, u), ph = (t / beat) % 1;
    if (k === 'general') {                                                          // 石將軍：一次次把大錘舉高再頓地，地上開始掉石頭
      const up = ph < 0.55;
      if (!up) this.onBeat(t, beat, () => { landDust(fx, q.x, q.y, 1); this.sc._shake(90, 0.002 + 0.003 * u); for (let i = 0; i < 3; i++) fx.part(`rock_chunk_${i}`, q.x + R(-60, 60), q.y - 8, { w: R(12, 22), vx: R(-90, 90), vy: -R(150, 260), gy: 700, floor: q.y + 6, dur: 0.7, spin: R(-7, 7), depth: 24 }); });
      return { f: up ? WIND : CROUCH, x: up ? Math.sin(t * 70) * 2.5 * u : 0, y: 0, z: up ? Math.sin(ph / 0.55 * Math.PI) * 14 : 0, rot: up ? -0.06 * s.face * u : 0.03 * s.face, sx: up ? 0.97 : 1.07, sy: up ? 1.06 + 0.04 * u : 0.92 };
    }
    if (k === 'warlord') {                                                          // 狂戰將：往後退一步壓低身體，狼牙棒越掄越快，腳邊冒火
      this.every(mix(120, 50, u), () => fx.part(`ink_flame_${Math.random() < 0.5 ? 0 : 1}`, q.x + R(-0.5, 0.5) * s.m.bw, q.y + R(-8, 6), { w: R(20, 34) * (1 + u * 0.5), w2: 6, vy: -R(70, 150), dur: R(0.35, 0.6), depth: 12.5, fadeAt: 0.6 }));
      const a = Math.sin(t * mix(7, 17, u));
      return { f: a > 0 ? WIND : CROUCH, x: a * 9 - s.face * 10 * u, y: -22 * u, z: 0, rot: a * 0.09 - 0.1 * s.face * u, sx: 1 + 0.03 * a, sy: 1 - 0.03 * a };
    }
    if (k === 'summoner') {                                                         // 蟲巫師：飄起來舉杖，腳下法陣轉動，四周地面冒出紫煙
      this.every(90, () => { const a = R(0, 6.28), r = R(70, 130); fx.part('ink_curl', q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.36, { w: 26, w2: 8, vx: -Math.cos(a) * 90, vy: -R(50, 130), dur: 0.7, tint: 0xb46bff, depth: 12.6, spin: 5 }); });
      this.onBeat(t, 0.55, () => this.sc.fx.spr('boss_seal', q.x, q.y + 2, { w: 120, w2: 250 + 50 * u, dur: 0.75, a0: 0.95, a1: 0, depth: 9.8 }));
      return { f: ph < 0.7 ? WIND : CROUCH, x: 0, y: 0, z: 14 + 22 * u + Math.sin(t * 5) * 6, rot: Math.sin(t * 3) * 0.05, sx: 1, sy: 1 };
    }
    const w = Math.sin(t * mix(12, 30, u));                                         // 大貓：壓低身體、屁股左右扭，準備撲
    if (w > 0.9) this.every(160, () => fx.part(`dust_puff_${Math.floor(R(0, 3))}`, q.x - s.face * 40, q.y - 4, { w: 22, w2: 46, vx: -s.face * R(60, 120), vy: -20, drag: 3, dur: 0.5, a: 0.7, depth: 12 }));
    return { f: u > 0.75 && ph < 0.4 ? WIND : CROUCH, x: w * 7, y: 0, z: 0, rot: w * 0.05, sx: 1.07 + 0.02 * w, sy: 0.84 - 0.04 * u + (H > 0 ? 0.01 * w : 0) };
  }
  onBeat(t, beat, f) { const n = Math.floor(t / beat); if (this.cur && this.cur.n !== n) { this.cur.n = n; f(); } }

  // ---- 出手：p 0→1，到 1 就是打中主角的那一刻 ----
  general(p, hx, hy, q) {                                                           // 跳到半空、全身砸下來，地裂一路衝到主角腳下
    const J = 0.5, sc = this.sc, fx = sc.fx;
    if (p < J) { const k = p / J; this.once('up', () => { landDust(fx, q.x, q.y, 2); sfx.cast('wind'); }); return { f: k < 0.62 ? WIND : HIT, x: hx * 0.12 * k, y: hy * 0.1 * k, z: 115 * 4 * k * (1 - k), rot: 0, sx: 1 - 0.06 * Math.sin(k * 3.14), sy: 1 + 0.1 * Math.sin(k * 3.14) }; }
    const x0 = q.x + hx * 0.12, y0 = q.y + hy * 0.1;
    this.once('slam', () => { rockImpact(fx, x0, y0, 250); sc._shake(300, 0.012); sc.hitstop = Math.max(sc.hitstop, 0.05); sfx.hit('boss'); });
    const k = (p - J) / (1 - J), N = 6;
    for (let i = 0; i < N; i++) if (k > i / N) this.once('c' + i, () => {
      const m = (i + 1) / N, x = mix(x0, q.x + hx, m), y = Math.min(WALL_Y - 12, mix(y0, q.y + hy, m));
      fx.part('rock_crack', x, y, { w: 110, w2: 130, dur: 1.5, fadeIn: 0.03, fadeAt: 0.6, a: 0.95, depth: 3.6, rot: R(-0.3, 0.3) }); fx.spr('boss_spike', x, y - 30, { w: 40, w2: 74 + 7 * i, dur: 0.42, a0: 1, a1: 0.85, depth: 12 + i * 0.01, flip: i % 2 > 0 });
      for (let j = 0; j < 4; j++) fx.part(`rock_chunk_${j}`, x, y - 10, { w: R(14, 26), vx: R(-130, 130), vy: -R(180, 330), gy: 800, floor: y + 4, dur: 0.75, spin: R(-8, 8), depth: 25 });
    });
    return { f: HIT, x: hx * 0.12, y: hy * 0.1, z: 0, rot: 0, sx: 1.12 - 0.1 * k, sy: 0.86 + 0.12 * k };
  }
  warlord(p, hx, hy, q, s) {                                                        // 拖著殘影衝上前，狼牙棒橫掃，一道火色刀氣飛向主角
    const D = 0.5, fx = this.sc.fx, far = 0.55, k = cl(p / D), e = k * k;
    if (p < D) { this.ghost(s, 45, 0xff8a5a); this.once('go', () => { landDust(fx, q.x, q.y, 2); sfx.cast('fire'); }); return { f: WIND, x: hx * far * e, y: hy * far * e, z: Math.sin(k * 3.14) * 30, rot: 0.12 * s.face, sx: 1.05, sy: 0.96 }; }
    const x = q.x + hx * far, y = q.y + hy * far;
    this.once('cut', () => { const ty = HERO_POS.y - 20, tx = q.x + hx, ang = Math.atan2(ty - y + 50, tx - x); this.sc._shake(200, 0.009); sfx.hit('boss');
      fx.spr('boss_slash', x, y - 50, { x2: tx, y2: ty, w: 130, w2: 330, dur: LEAP.warlord * (1 - D) + 0.06, a0: 1, a1: 0.9, rot: ang, depth: 26, ease: 'lin' }); fx.spr('boss_slash', x, y - 60, { w: 150, w2: 260, dur: 0.24, a0: 1, a1: 0, rot: ang - 0.9, spin: 5, depth: 25 }); });
    return { f: HIT, x: hx * far, y: hy * far, z: 0, rot: -0.1 * s.face, sx: 1.08, sy: 0.97 };
  }
  summoner(p, hx, hy, q) {                                                          // 飄到最高、往下一揮：地上開出蟲洞，一群蟲影撲向主角
    const fx = this.sc.fx;
    if (p < 0.4) { this.once('seal', () => { fx.spr('boss_seal', q.x, q.y + 2, { w: 160, w2: 380, dur: 0.95, a0: 1, a1: 0.2, depth: 9.8 }); sfx.cast('thunder'); }); return { f: WIND, x: 0, y: 0, z: 36 + 24 * (p / 0.4), rot: 0, sx: 0.97, sy: 1.05 }; }
    const k = (p - 0.4) / 0.6, N = 7;
    for (let i = 0; i < N; i++) if (k > i / N * 0.55) this.once('b' + i, () => { const a = (i / N) * 6.28, x = q.x + Math.cos(a) * 120, y = Math.min(WALL_Y - 10, q.y + 14 + Math.sin(a) * 42);
      fx.spr('boss_hole', x, y, { w: 30, w2: 84, dur: 0.7, a0: 1, a1: 0, depth: 9.9 }); poof(fx, x, y - 8, 30); fx.spr('boss_bug', x, y - 12, { x2: q.x + hx + R(-60, 60), y2: HERO_POS.y - 30 + R(-30, 30), w: 30, w2: 56, dur: Math.max(0.16, (1 - p) * LEAP.summoner), a0: 1, a1: 1, ease: 'in', depth: 26, rot: Math.atan2(hy + 30, hx) - 1.57 }); });
    return { f: k < 0.5 ? HIT : BITE, x: 0, y: 0, z: 60 * (1 - k * k), rot: 0, sx: 1.05, sy: 0.98 };
  }
  cat(p, hx, hy, q, s) {                                                            // 大貓整隻撲到城牆前，留下殘影，三道爪痕抓在主角身上
    const k = p * p * 0.35 + p * 0.65; this.ghost(s, 40, 0xffc27a); this.once('go', () => { landDust(this.sc.fx, q.x, q.y, 2); sfx.cast('wind'); });
    return { f: p < 0.55 ? WIND : HIT, x: hx * k, y: hy * k, z: 110 * 4 * k * (1 - k), rot: (p < 0.5 ? -0.14 : 0.16) * s.face, sx: 1.08 - 0.1 * p, sy: 1 + 0.06 * p };
  }

  // 打中主角的那一刻（規則的 charge_hit）：每一招在主角身上留下不一樣的痕跡
  hit(ev) {
    const sc = this.sc, fx = sc.fx, k = kind((sc.g.enemies.find((e) => e.id === ev.id) || {}).type), x = sc.heroX ?? 360, y = HERO_POS.y - 20; this.landed = true;
    if (k === 'cat') for (let i = -1; i < 2; i++) fx.spr('boss_claw', x + i * 46, y - 14 + i * 8, { w: 40, w2: 62, dur: 0.5, a0: 1, a1: 0, rot: 0.35, depth: 27 });
    else if (k === 'warlord') { fx.boom('fire', x, y, 260); rays(fx, x, y - 30, 420, 0.5, 24.6); fx.burst(x, y - 30, 0xffb23a, 18); }
    else if (k === 'summoner') { fx.boom('thunder', x, y, 210); for (let i = 0; i < 6; i++) fx.part('ink_curl', x, y - 20, { w: 34, w2: 10, vx: R(-220, 220), vy: -R(60, 220), drag: 2, dur: 0.7, tint: 0xb46bff, spin: 6, depth: 27 });
      for (const b of sc.g.enemies.slice(-14)) if (b.type === 'beetle' && !b.seenPop) { b.seenPop = 1; const q = P(b.x, b.id); fx.spr('boss_hole', q.x, q.y, { w: 24, w2: 70, dur: 0.9, a0: 1, a1: 0, depth: 9.9 }); poof(fx, q.x, q.y - 10, 36); } }
    else rockImpact(fx, x, Math.min(y, WALL_Y - 24), 300);
  }

  // 殘影：把當下那一格留在原地淡掉（最多 7 張輪流用）
  ghost(s, ms, tint) {
    const sc = this.sc, now = sc.time.now; if (now - (this.gAt || 0) < ms || sc.fx.busy(0.85)) return; this.gAt = now;
    const o = this.ghosts.length < 7 ? sc.add.image(0, 0, s.texture.key) : this.ghosts.shift(); this.ghosts.push(o); sc.tweens.killTweensOf(o);
    o.setTexture(s.texture.key, s.f).setVisible(true).setOrigin(s.face < 0 ? 1 - s.m.ax : s.m.ax, s.m.ay).setFlipX(s.face < 0).setPosition(s.x, s.y).setScale(Math.abs(s.scaleX), s.scaleY).setRotation(s.rotation).setDepth(s.depth - 0.001).setTint(tint).setAlpha(0.5);
    sc.tweens.add({ targets: o, alpha: 0, duration: 260, onComplete: () => o.setVisible(false) });
  }
}
