// 召喚師的靈獸在戰場上的動作（規則在 core/beasts.js，這裡只讀 g.beasts 與事件；特效在 beastfx.js）。
// 2027-01-02 Steve：召喚的怪物超不流暢。以前每隻只有六張靜止圖，靠變形硬撐；現在每隻每階 30 格，從影片抽（tools/beast_frames.py）：
// 跑 12 格、呼吸 6 格、出手 9 格、吼 3 格。出手分五段：真的跑過去 → 壓低蓄力 → 撲 → 打中停一下 → 轉身小跑回來。平常會自己走動、看著最近的怪。
import { distY, WALL_Y, GROUND_Y } from './layout.js?v=9e013b1a';
import { BEAST_SHEET } from '../../assets/art/list.js?v=9e013b1a';
import { ART_BY_ID } from '../data/arts.js?v=9e013b1a';
import { WarpSprite } from './warp.js?v=9e013b1a';
import { EL, TINT, buildBeastTextures, windFx, strikeFx, arriveFx, landFx, landDust, auraFx } from './beastfx.js?v=9e013b1a';
import { sfx } from './audio.js?v=9e013b1a';
import { pull } from './pull.js?v=9e013b1a';
import { RUN_N, IDLE, IDLE_N, COIL, LEAP, HIT, BACK, ROAR, cut, pingpong } from './beastframes.js?v=9e013b1a';

const SIZE = [1, 1, 1, 0.9];                               // 神獸略小於 Boss：Boss 才是全場第一眼（2027-01-01）
// 左右站位與前後錯開：先來的站前排，神獸體型大，錯開才不會疊成一團
const SLOT = [[140, 0], [580, -14], [262, -172], [478, -190], [110, -300]];
// 出手方式：reach 撲到目標的幾成距離、hop 跳多高、hold 命中後定住幾秒、back 收招幾秒
const MOVE = { spirit: [0.9, 26, 0.08, 0.22], fox: [0.3, 14, 0.24, 0.3], turtle: [0.3, 0, 0.2, 0.4], deer: [0.72, 12, 0.14, 0.38], tiger: [0.92, 62, 0.15, 0.32], eagle: [0.94, 0, 0.12, 0.42], bear: [0.55, 34, 0.24, 0.42] };
const SNAP = 0.12, COIL_S = 0.2, DROP = 0.3;                              // 蓄力最後 0.1 秒撲出去；登場落下 0.3 秒
const FRONT = { spirit: 0.9, fox: 0.85, turtle: 0.75, deer: 0.63, tiger: 0.93, eagle: 0.55, bear: 0.66 };      // 打中那一格，身體中心到爪子或嘴巴是身高的幾成（量圖得來）：停在怪身前，不穿進去
const GAP = { fox: 70, turtle: 30 };                          // 打的時候嘴巴離目標多遠：噴火要留距離，其他都貼上去
const out = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k;

export class BeastView {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.map = new Map(); this.stopAt = 0; this.wait = new Set(); this.dead = false; buildBeastTextures(scene);
    for (const [k, m] of Object.entries(BEAST_SHEET)) cut(scene, k, m);
    scene.events.once('shutdown', () => { this.dead = true; for (const k of Object.keys(BEAST_SHEET)) if (!k.endsWith('_1') && scene.textures.exists(k)) scene.textures.remove(k); });      // 二、三階的圖很大，打完就還給手機
  }
  // 這一階的圖還沒載：先用低一階的頂著，背景去抓
  _sheet(b) {
    for (let lv = b.lv || 1; lv > 0; lv--) { const k = `bm_${b.id}_${lv}`; if (this.sc.textures.exists(k) && BEAST_SHEET[k]) return k; this._get(k); }
    return null;
  }
  _get(k) {
    if (!BEAST_SHEET[k] || this.wait.has(k) || this.sc.textures.exists(k)) return;
    this.wait.add(k);
    pull(k).then((im) => { if (!this.dead && !this.sc.textures.exists(k)) { this.sc.textures.addImage(k, im); cut(this.sc, k, BEAST_SHEET[k]); } }).catch(() => setTimeout(() => this.wait.delete(k), 3000));
  }

  _make(b, i, key) {
    const sc = this.sc, s = SLOT[i % SLOT.length];
    const v = { sh: sc.add.image(0, 0, 'glow').setDepth(9.5).setTint(0x1c1426), au: sc.add.image(0, 0, 'glow').setDepth(9.55).setTint(TINT[b.id]).setBlendMode(Phaser.BlendModes.ADD), img: new WarpSprite(sc, key),
      ghost: [0, 1].map(() => new WarpSprite(sc, key).setVisible(false)), slot: s, x: s[0], y: WALL_Y - 10, px: s[0], py: WALL_Y, mx: s[0], my: WALL_Y - 60, dir: s[0] > 360 ? -1 : 1, st: 'idle', t: 0, tx: 0, ty: 0, lean: 0, lv: 0, key: '', ph: i * 0.31, seed: i, roam: 1, rx: 0, ry: 0, sp: 0, lookT: 0, going: false, auraT: 0, stepT: 0 };
    this.map.set(b.id, v);
    return v;
  }
  // 這隻怪的血條會不會壓在前面靈獸的身上（怪站在後面就不畫，不然血條會貼在神獸臉上）
  covers(x, top, foot) { for (const v of this.map.values()) if (foot < v.py - 4 && Math.abs(x - v.px) < v.H * 0.62 && top > v.py - v.H) return true; return false; }
  clear() { for (const v of this.map.values()) [v.sh, v.au, v.img, ...v.ghost].forEach((o) => o.destroy()); this.map.clear(); }
  // 出手時身體該在哪：頭或爪子剛好碰到目標；那一側沒空間就繞到另一邊
  _aim(v, id, H) {
    const off = H * FRONT[id] + 12 + (GAP[id] || 0), room = (d) => (d > 0 ? v.tx - off >= 40 : v.tx + off <= 680);
    let d = v.tx >= v.x ? 1 : -1; if (!room(d) && room(-d)) d = -d;
    if (d !== v.dir) v.turn = 1; v.dir = d; const edge = Math.max(70, Math.min(150, H * 0.55)); v.ax = Math.max(edge, Math.min(720 - edge, v.tx - d * off));
  }
  _go(v, st) { v.st = st; v.t = 0; v.fx = v.px; v.fy = v.py; }

  // 走到那一點：有最高速度，快到了會慢下來。回傳這一步走多遠
  _walk(v, hx, hy, top, d) {
    const dx = hx - v.x, dy = hy - v.y, L = Math.hypot(dx, dy); if (L < 1) return 0;
    const want = Math.min(top, L * 6); v.sp += (want - v.sp) * Math.min(1, d * 9); const go = Math.min(L, v.sp * d); v.x += dx / L * go; v.y += dy / L * go; return go;
  }
  // 最近的怪在左邊還右邊（站著時看著牠）
  _look(v) { let b = null, n = 1e9; for (const e of this.g.enemies) { const s = this.sc.foes && this.sc.foes.get(e.id); if (!s || e.dead) continue; const k = Math.hypot(s.x - v.x, s.y - v.y); if (k < n) { n = k; b = s; } } return b && Math.abs(b.x - v.x) > 30 ? (b.x > v.x ? 1 : -1) : 0; }

  sync(now, dt) {
    const sc = this.sc;
    if (sc.paused) return;
    this.g.beasts.forEach((b, i) => {
      if (b.lv && b.lv < 3) this._get(`bm_${b.id}_${b.lv + 1}`);                              // 下一階先備著，進化那一刻不用等
      const key = this._sheet(b); if (!key) return;
      const m = BEAST_SHEET[key], v = this.map.get(b.id) || this._make(b, i, key), fly = b.id === 'eagle', show = v.st === 'drop' || v.st === 'roar', stop = sc.hitstop > 0 && !show, d = dt * (show ? 1 : Math.min(2, sc.speed)) * (stop ? 0.12 : 1);
      if (v.key !== key) { v.key = key; for (const o of [v.img, ...v.ghost]) o.setTexture(key, 0).setOrigin(m.ax, m.ay); }
      const lv = b.lv || 1, H = v.H = m.bh * 1.15 * SIZE[lv], [reach, hop, hold] = MOVE[b.id];
      v.t += d;
      // 站位：跟著規則的距離走；沒事的時候在自己附近走動
      const near = WALL_Y - 10, half = Math.min(150, m.w / m.sc * 0.36);
      if ((v.roam -= d) < 0) { v.roam = 1.6 + Math.random() * 2.2; v.rx = (Math.random() - 0.5) * 120; v.ry = (Math.random() - 0.5) * 34; }
      const gy = Math.max(GROUND_Y + 170, Math.min(near, distY(b.x) + 26 + v.slot[1] + v.ry)), hx = Math.max(half, Math.min(720 - half, v.slot[0] + v.rx));
      let x = v.x, y = v.y, f = IDLE, z = 0, big = 1, rot = 0, lunge = 0, long = 0, run = 0, face = v.dir;
      if (v.st === 'idle') {
        const far = Math.hypot(hx - v.x, gy - v.y); if (!v.going && far > 34) v.going = true; else if (far < 5) v.going = false;
        if (v.going) { run = this._walk(v, hx, gy, far > 150 ? 420 : 170, d); if (Math.abs(hx - v.x) > 6) face = hx > v.x ? 1 : -1; } else { v.sp = 0; if ((v.lookT -= d) < 0) { v.lookT = 0.35; face = this._look(v) || face; } }
        x = v.x; y = v.y;
      } else if (v.st === 'wind') {                           // 先跑過去，最後 0.2 秒壓低身體蓄力
        const T = Math.max(0.05, v.sec - SNAP), A = Math.max(0, T - COIL_S), k = A ? Math.min(1, v.t / A) : 1, gx = mix(v.fx, v.ax - v.dir * 74, 0.86), gy2 = mix(v.fy, mix(v.y, Math.min(near, v.ty + 6), reach), 0.72), e = k * (1.6 - 0.6 * k);
        x = mix(v.fx, gx, e); y = mix(v.fy, gy2, e); run = k < 1 ? Math.hypot(x - v.px, y - v.py) : 0;
        if (k >= 1) { const c = Math.min(1, (v.t - A) / Math.max(0.04, T - A)); f = COIL + Math.min(2, Math.floor(c * 3)); x -= v.dir * 12 * out(c); big = 1 + 0.03 * c; if (fly) z = 46 * out(c); }
        if (v.t >= T) { v.z0 = z; this._go(v, 'snap'); v.fx = x; v.fy = y; }
      } else if (v.st === 'snap' || v.st === 'hold') {
        const k = v.st === 'hold' ? 1 : Math.min(1, v.t / SNAP), e = k * k, gy2 = mix(v.y, Math.min(near, v.ty + 6), reach);
        f = v.st === 'hold' || k > 0.85 ? HIT : LEAP + (k > 0.45 ? 1 : 0); x = mix(v.fx, v.ax, e); y = mix(v.fy, gy2, e); z = v.st === 'hold' ? 0 : hop * Math.sin(Math.PI * k) + (v.z0 || 0) * (1 - e); big = 1 + 0.07 * e; long = v.st === 'hold' ? 0.02 * Math.max(0, 1 - v.t / 0.1) : 0.03 * k; lunge = 1;
        if (v.st === 'hold' && v.t > hold) this._go(v, 'back'); else if (v.st === 'snap' && v.t > 0.3) this._go(v, 'back');
      } else if (v.st === 'back') {                           // 收招三格，再轉身小跑回自己的位子
        const k = Math.min(1, v.t / 0.24); f = BACK + Math.min(2, Math.floor(k * 3)); x = v.fx - v.dir * 14 * k; y = v.fy; big = 1 + 0.07 * (1 - k); lunge = 1 - k;
        if (k >= 1) { v.x = x; v.y = y; v.sp = 0; v.going = true; this._go(v, 'idle'); }
      } else if (v.st === 'drop') {
        const k = Math.min(1, v.t / DROP); f = k < 0.8 ? LEAP + 1 : HIT; z = 620 * (1 - k * k); big = 1 + 0.25 * (1 - k);
        if (k >= 1) { this._go(v, 'roar'); landFx(sc, v, b.id, lv); v.lean = -0.14; }
      } else if (v.st === 'roar') {
        const T = lv === 3 ? 0.85 : 0.5, k = v.t / T; f = ROAR + (k < 0.15 ? 0 : k < 0.28 ? 1 : k < 0.85 ? 1 + Math.floor(v.t * 9) % 2 : 0); big = 1 + 0.08 * Math.sin(Math.PI * Math.min(1, k)); if (k > 1) this._go(v, 'idle');
      }
      // 腳步照實際走多遠播，不會溜冰；飛的一直拍翅膀
      const sp = d > 0 ? run / d : 0, moving = sp > 24 && (v.st === 'idle' || v.st === 'wind');
      if (fly && (v.st === 'idle' || moving)) { v.ph += d / 0.62 * (moving ? 1.35 : 1); f = Math.floor((v.ph % 1) * RUN_N); }
      else if (moving) { v.ph += d * Math.max(1.1, Math.min(2.5, sp / (H * 1.5))); f = Math.floor((v.ph % 1) * RUN_N); if ((v.stepT -= d) < 0 && lv > 1 && !fly) { v.stepT = 0.28; if (!sc.fx.busy(0.4)) landDust(sc.fx, x - face * 30, y, 0); } }
      else if (v.st === 'idle') { v.bt = (v.bt || v.seed * 2) + d * (b.rage ? 13 : 7.5); f = IDLE + pingpong(v.bt, IDLE_N); }
      // 轉身：先壓扁再翻過去，不會一格跳成反方向
      if (face !== v.dir && v.st === 'idle') { v.dir = face; v.turn = 1; } v.turn = Math.max(0, (v.turn || 0) - d / 0.2); const bow = Math.sin(Math.PI * v.turn), thin = 1 - 0.24 * bow; if (!fly) z += 16 * bow;      // 轉身：縮身小跳一下就轉過去，不再壓成一條
      const vx = d > 0 ? (x - v.px) / Math.max(d, 0.004) * v.dir : 0, want = Math.max(-0.1, Math.min(0.1, -vx / 9000)); v.lv2 = (v.lv2 || 0) + ((want - v.lean) * 170 - (v.lv2 || 0) * 15) * Math.min(d, 0.03); v.lean += v.lv2 * Math.min(d, 0.03);
      v.px = x; v.py = y;
      const beat = Math.sin(now / 320 + v.seed), hov = fly ? 34 + lv * 8 + beat * 6 : 0, s = big * (b.rage ? 1.1 : 1) * SIZE[lv] / m.sc, top = y - z - hov - (fly ? H * 0.42 : 0);
      if (v.f !== f) { v.f = f; v.img.setFrame(f, false, false); }
      v.img.dir = v.dir; v.img.setPosition(x, top).setScale(s * thin, s).setRotation(rot).setDepth(show ? (lv === 3 ? 13.2 : 12.8) : 11 + (y + (lunge ? 30 : 0)) / 1000);
      Object.assign(v.img.bend, { breath: 0, tail: 0, tailPh: 0, head: 0, lean: v.lean, flap: 0, long });
      if (b.rage && beat > 0.2) v.img.setTint(0xffe2a0); else v.img.clearTint();
      // 撲出去時後面拖兩道殘影
      v.ghost.forEach((o, n) => { const on = v.st === 'snap' && lv > 1; o.setVisible(on); if (!on) return; const k = 0.3 + n * 0.28; o.dir = v.dir; o.setFrame(f, false, false).setPosition(mix(x, v.fx, k), mix(top, v.fy - hov - (fly ? H * 0.42 : 0), k)).setScale(s).setDepth(v.img.depth - 0.001 * (n + 1)).setAlpha(0.42 - n * 0.17).setTint(TINT[b.id]); Object.assign(o.bend, v.img.bend); });
      const high = Math.max(0.35, 1 - (z + hov) / 420), W = H * (fly ? 0.9 : 1.15);
      v.sh.setPosition(x, y - 3).setDisplaySize(W * 1.25 * high, H * 0.3 * high).setAlpha(0.6 * high);
      v.au.setPosition(x, y - 4).setDisplaySize(W * 1.5, H * 0.42).setAlpha((0.1 + 0.1 * lv) * (0.85 + 0.15 * beat));   // 腳下一圈元素微光：自己人
      v.mx = x + v.dir * H * 0.62; v.my = top - H * (fly ? -0.05 : f >= COIL && f < LEAP ? 0.3 : 0.52);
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
