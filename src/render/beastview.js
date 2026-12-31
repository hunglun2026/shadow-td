// 召喚師的靈獸在戰場上的動作（規則在 core/beasts.js，這裡只讀 g.beasts 與事件；特效在 beastfx.js）。
// 2026-12-31 Steve：太像圖畫、沒攻擊動作、沒威嚴。每隻每階一張六格姿勢表（tools/beast_sheets.py：站、吼、跑、蓄力、爆發、收招），
// 格與格之間由 warp.js 變形補上：呼吸、甩尾、傾斜回彈。攻擊照動畫原則分四段：蓄力往後縮 → 瞬間撲出 → 命中停一下 → 收招走回來。
import { distY, WALL_Y, GROUND_Y } from './layout.js?v=73661d1c';
import { BEAST_SHEET } from '../../assets/art/list.js?v=73661d1c';
import { ART_BY_ID } from '../data/arts.js?v=73661d1c';
import { WarpSprite } from './warp.js?v=73661d1c';
import { EL, TINT, buildBeastTextures, windFx, strikeFx, arriveFx, landFx, landDust, auraFx } from './beastfx.js?v=73661d1c';
import { sfx } from './audio.js?v=73661d1c';

const IDLE = 0, ROAR = 1, RUN = 2, WIND = 3, HIT = 4, REST = 5;
const SIZE = [1, 1, 1, 0.9];                               // 神獸略小於 Boss：Boss 才是全場第一眼（2027-01-01）
const PX = 1 / 1.7;                                        // 動作表是遊戲座標的 1.7 倍
// 左右站位與前後錯開：先來的站前排，神獸體型大，錯開才不會疊成一團
const SLOT = [[140, 0], [580, -14], [262, -172], [478, -190], [110, -300]];
// 出手方式：reach 撲到目標的幾成距離、hop 跳多高、hold 命中後定住幾秒、back 收招幾秒
const MOVE = { spirit: [0.9, 26, 0.08, 0.22], fox: [0.3, 14, 0.24, 0.3], turtle: [0.3, 0, 0.2, 0.4], deer: [0.72, 12, 0.14, 0.38], tiger: [0.92, 62, 0.15, 0.32], eagle: [0.94, 0, 0.12, 0.42], bear: [0.55, 34, 0.24, 0.42] };
const SNAP = 0.1, DROP = 0.3;                              // 蓄力最後 0.1 秒撲出去；登場落下 0.3 秒
const GAP = { fox: 105, turtle: 50 };                          // 打的時候嘴巴離目標多遠：噴火要留距離，其他都貼上去
const sheetOf = (b) => `bm_${b.id}_${b.lv || 1}`;
const out = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k;

export class BeastView {
  constructor(scene, g) { this.sc = scene; this.g = g; this.map = new Map(); this.stopAt = 0; buildBeastTextures(scene); for (const [k, m] of Object.entries(BEAST_SHEET)) this._cut(k, m); }
  _cut(key, m) { const t = this.sc.textures.exists(key) && this.sc.textures.get(key); if (t && !t.has(1)) for (let i = 0; i < 6; i++) t.add(i, 0, (i % 3) * m.w, Math.floor(i / 3) * m.h, m.w, m.h); }

  _make(b, i) {
    const sc = this.sc, s = SLOT[i % SLOT.length];
    const v = { sh: sc.add.image(0, 0, 'glow').setDepth(9.5).setTint(0x1c1426), au: sc.add.image(0, 0, 'glow').setDepth(9.55).setTint(TINT[b.id]).setBlendMode(Phaser.BlendModes.ADD), img: new WarpSprite(sc, sheetOf(b)),
      ghost: [0, 1].map(() => new WarpSprite(sc, sheetOf(b)).setVisible(false)), slot: s, x: s[0], y: WALL_Y - 10, px: s[0], py: WALL_Y, mx: s[0], my: WALL_Y - 60, dir: s[0] > 360 ? -1 : 1, st: 'idle', t: 0, tx: 0, ty: 0, lean: 0, lv: 0, key: '', ph: i * 1.9, seed: i, auraT: 0, stepT: 0 };
    this.map.set(b.id, v);
    return v;
  }
  // 這隻怪的血條會不會壓在前面靈獸的身上（怪站在後面就不畫，不然血條會貼在神獸臉上）
  covers(x, top, foot) { for (const v of this.map.values()) if (foot < v.py - 4 && Math.abs(x - v.px) < v.H * 0.62 && top > v.py - v.H) return true; return false; }
  clear() { for (const v of this.map.values()) [v.sh, v.au, v.img, ...v.ghost].forEach((o) => o.destroy()); this.map.clear(); }
  // 出手時身體該在哪：頭或爪子剛好碰到目標；那一側沒空間就繞到另一邊
  _aim(v, id, H) {
    const off = H * (id === 'eagle' ? 0.3 : 0.6) + (GAP[id] || 0), room = (d) => (d > 0 ? v.tx - off >= 40 : v.tx + off <= 680);
    let d = v.tx >= v.x ? 1 : -1; if (!room(d) && room(-d)) d = -d;
    v.dir = d; v.ax = Math.max(70, Math.min(650, v.tx - d * off));
  }
  _go(v, st) { v.st = st; v.t = 0; v.fx = v.px; v.fy = v.py; }

  sync(now, dt) {
    const sc = this.sc;
    if (sc.paused) return;
    this.g.beasts.forEach((b, i) => {
      const key = sheetOf(b), m = BEAST_SHEET[key]; if (!m || !sc.textures.exists(key)) return;
      const v = this.map.get(b.id) || this._make(b, i), fly = b.id === 'eagle', stop = sc.hitstop > 0 && v.st !== 'drop' && v.st !== 'roar', d = dt * (v.st === 'drop' || v.st === 'roar' ? 1 : Math.min(2, sc.speed)) * (stop ? 0.12 : 1);
      if (v.key !== key) { v.key = key; for (const o of [v.img, ...v.ghost]) o.setTexture(key, 0).setOrigin(m.ax, m.ay); }
      const lv = b.lv || 1, H = v.H = m.h * PX * SIZE[lv], [reach, hop, hold, back] = MOVE[b.id];
      v.t += d;
      // 站位：跟著規則的距離走，左右固定在自己的位子
      const near = WALL_Y - 10, gy = Math.max(GROUND_Y + 170, Math.min(near, distY(b.x) + 26 + v.slot[1])), half = m.w * PX * 0.4, hx = Math.max(half, Math.min(720 - half, v.slot[0])) + Math.sin(now / 1700 + v.seed * 2) * 16;   // 體型大的往內站，不讓半個身體在畫面外
      const run = Math.abs(gy - v.y); v.y += (gy - v.y) * Math.min(1, d * 5); v.x += (hx - v.x) * Math.min(1, d * 3);
      let x = v.x, y = v.y, f = IDLE, z = 0, big = 1, long = 0, wob = 1, rot = 0, lunge = 0;
      if (v.st === 'idle') {
        if (run > 26) { const p = Math.floor(v.t / 0.13) % 2; f = p ? WIND : RUN; z = p ? 3 : 13; v.t %= 0.52; long = p ? -0.04 : 0.05; if ((v.stepT -= d) < 0 && lv > 1 && !fly) { v.stepT = 0.26; if (!sc.fx.busy(0.4)) landDust(sc.fx, v.x - v.dir * 30, v.y, 0); } }
        else if (fly) f = Math.sin(v.ph * 1.5) > 0.3 ? ROAR : IDLE;
      } else if (v.st === 'wind') {
        const k = Math.min(1, v.t / Math.max(0.05, v.sec - SNAP));
        f = WIND; x = mix(v.fx, mix(v.x, v.ax, 0.5) - v.dir * 26, out(k)); y = mix(v.fy, v.y + 5, out(k)); long = -0.07 * out(k); wob = 2.4; big = 1 + 0.03 * k; z = fly ? 46 * out(k) : 0; if (fly) z += 0;
        if (v.t >= v.sec - SNAP) { const p = { z }; this._go(v, 'snap'); v.fx = x; v.fy = y; v.z0 = p.z; }
      } else if (v.st === 'snap' || v.st === 'hold') {
        const k = v.st === 'hold' ? 1 : Math.min(1, v.t / SNAP), e = k * k;
        const gx = v.ax, gy2 = mix(v.y, Math.min(near, v.ty + 6), reach);
        f = HIT; x = mix(v.fx, gx, e); y = mix(v.fy, gy2, e); z = v.st === 'hold' ? 0 : hop * Math.sin(Math.PI * k) + (v.z0 || 0) * (1 - e); long = v.st === 'hold' ? 0.1 * Math.max(0, 1 - v.t / 0.1) : 0.16 * k; big = 1 + 0.1 * e; lunge = 1;
        rot = -v.dir * 0.1 * Math.min(1, Math.max(0, v.fy - gy2) / 160);
        if (v.st === 'hold' && v.t > hold) this._go(v, 'back'); else if (v.st === 'snap' && v.t > 0.3) this._go(v, 'back');
      } else if (v.st === 'back') {
        const k = Math.min(1, v.t / back); f = k < 0.55 ? REST : IDLE; x = mix(v.fx, v.x, k * k * (3 - 2 * k)); y = mix(v.fy, v.y, k * k * (3 - 2 * k)); z = fly ? 0 : 10 * Math.sin(Math.PI * k) * (reach > 0.5 ? 1 : 0); if (k >= 1) this._go(v, 'idle');
      } else if (v.st === 'drop') {
        const k = Math.min(1, v.t / DROP); f = HIT; z = 620 * (1 - k * k); big = 1 + 0.25 * (1 - k); long = 0.1;
        if (k >= 1) { this._go(v, 'roar'); landFx(sc, v, b.id, lv); v.lean = -0.2; }
      } else if (v.st === 'roar') {
        const T = lv === 3 ? 0.75 : 0.4; f = v.t < 0.1 ? WIND : ROAR; big = 1 + 0.12 * Math.sin(Math.PI * Math.min(1, v.t / T)); wob = 3; if (v.t > T) this._go(v, 'idle');
      }
      // 身體的慣性：移動多快就往後拖多少，停下來會彈回去
      const vx = d > 0 ? (x - v.px) / Math.max(d, 0.004) * v.dir : 0, want = Math.max(-0.22, Math.min(0.22, -vx / 5200)); v.lv2 = (v.lv2 || 0) + ((want - v.lean) * 170 - (v.lv2 || 0) * 13) * Math.min(d, 0.03); v.lean += v.lv2 * Math.min(d, 0.03);
      v.ph += d * (f === RUN ? 11 : 3.1 + (wob > 1 ? 7 : 0)); v.px = x; v.py = y;
      const beat = Math.sin(v.ph), hov = fly ? 34 + lv * 8 + beat * 7 : 0, s = PX * big * (b.rage ? 1.1 : 1) * SIZE[lv];
      v.img.dir = v.dir; v.img.setFrame(f, false, false).setPosition(x, y - z - hov - (fly ? H * 0.42 : 0)).setScale(s).setRotation(rot).setDepth(v.st === 'drop' || v.st === 'roar' ? (lv === 3 ? 13.2 : 12.8) : 11 + (y + (lunge ? 30 : 0)) / 1000);
      Object.assign(v.img.bend, { breath: 0.016 * (1 + beat) * Math.min(2, wob), tail: 0.05 * wob, tailPh: v.ph * 1.25, head: 0.012 * Math.sin(v.ph - 0.8), lean: v.lean, flap: fly ? 0.1 * beat * (lunge ? 0.3 : 1) : 0, long });
      if (b.rage && beat > 0.2) v.img.setTint(0xffe2a0); else v.img.clearTint();
      // 撲出去時後面拖兩道殘影
      v.ghost.forEach((o, n) => { const on = v.st === 'snap' && lv > 1; o.setVisible(on); if (!on) return; const k = 0.3 + n * 0.28; o.dir = v.dir; o.setFrame(HIT, false, false).setPosition(mix(v.img.x, v.fx, k), mix(v.img.y, v.fy - hov - (fly ? H * 0.42 : 0), k)).setScale(s).setRotation(rot).setDepth(v.img.depth - 0.001 * (n + 1)).setAlpha(0.42 - n * 0.17).setTint(TINT[b.id]); Object.assign(o.bend, v.img.bend); });
      const high = Math.max(0.35, 1 - (z + hov) / 420), W = H * (b.id === 'eagle' ? 0.9 : 1.15);
      v.sh.setPosition(x, y - 3).setDisplaySize(W * 1.25 * high, H * 0.3 * high).setAlpha(0.6 * high);
      v.au.setPosition(x, y - 4).setDisplaySize(W * 1.5, H * 0.42).setAlpha((0.1 + 0.1 * lv) * (0.85 + 0.15 * beat));   // 腳下一圈元素微光：自己人
      v.mx = x + v.dir * H * 0.62; v.my = v.img.y - H * (fly ? -0.05 : f === WIND ? 0.3 : 0.52);
      if (lv === 3 && (v.auraT -= d) < 0) { v.auraT = 0.22; auraFx(sc.fx, v, b.id, H); }
    });
  }

  event(ev, P, now) {
    const sc = this.sc, fx = sc.fx, v = ev.id && this.map.get(ev.id);
    switch (ev.type) {
      case 'beast_wind': {
        if (!v || v.st === 'drop' || v.st === 'roar') return true;
        const q = P(ev.tx, ev.tid); this._go(v, 'wind'); v.sec = ev.sec; v.tx = q.x; v.ty = q.y;
        this._aim(v, ev.id, v.H || 120);
        windFx(fx, v, ev.id, ev.lv, ev.sec);
        return true;
      }
      case 'beast_hit': {
        const q = P(ev.tx, ev.tid);
        if (v && v.st !== 'drop' && v.st !== 'roar') { if (v.st !== 'snap') { v.fx = v.px; v.fy = v.py; } v.tx = q.x; v.ty = q.y; if (v.st !== 'snap') this._aim(v, ev.id, v.H); v.st = 'hold'; v.t = 0; v.mx = v.ax + v.dir * v.H * 0.62; }
        if (v) strikeFx(sc, v, ev.id, ev.lv, q, ev.rage);
        if (ev.lv === 3 && now > this.stopAt) { this.stopAt = now + 1400; sc.hitstop = Math.max(sc.hitstop, 0.055); }     // 神獸打中停一下；不能每次都停，四隻一起會變慢動作
        return true;
      }
      case 'beast_up': {
        sc.time.delayedCall(20, () => {
          const w = this.map.get(ev.id); if (!w || sc.g.over) return;
          this._go(w, 'drop'); w.t = ev.lv === 3 ? -0.22 : 0;                                  // 神獸：先亮法陣、停一拍再落下
          const a = ART_BY_ID[ev.id]; arriveFx(sc, w, ev.id, ev.lv, a && a.names ? a.names[ev.lv - 1] : '');
        });
        return true;
      }
      case 'beast_rage': { for (const w of this.map.values()) if (w.st === 'idle' || w.st === 'back') this._go(w, 'roar'); if (this.map.size > 1) sfx.merge(); return true; }
      case 'pack': {                                         // 獸群狂奔：一群靈狐從左右兩側斜著衝過全場，跑過去帶起塵土
        const n = Math.min(16, ev.n), top = GROUND_Y + 90, run = Array.from({ length: 10 }, (_, i) => `beast_run${i % 2}`);
        sfx.merge(); sc._shake(420, 0.0025);
        for (let i = 0; i < n; i++) sc.time.delayedCall(i * 60, () => {
          if (sc.g.over) return;
          const l = i % 2, x = l ? -60 : 780, y = WALL_Y - 40 - ((i * 0.618) % 1) * 170, w = 104 + ev.lv * 16;
          fx.spr(run[0], x, y, { x2: 720 - x, y2: Math.max(top, y - 250), w, w2: w * 0.8, dur: 0.95, a0: 1, a1: 1, seq: run, flip: !l, depth: 12.4, ease: 'lin' });
          for (let k = 0; k < 3; k++) sc.time.delayedCall(k * 230, () => { if (!fx.busy(0.5)) landDust(fx, x + (720 - 2 * x) * (k * 0.25 + 0.1), y - k * 55, 0); });
        });
        return true;
      }
      default: return false;
    }
  }
}
export { EL };
