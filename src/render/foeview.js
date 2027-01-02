// 怪物在戰場上的樣子（2027-01-01 從 scene.js 搬出來）。只讀 g.enemies，不放規則；Boss 的登場、倒下在 bossfx.js。
// 每種怪一張 18 格動作表（tools/cute_frames.py 從影片抽：走路循環 12 格、縮身、蓄力、咬出去、咬住、被打暈兩格）。
// 走路照實際走多快播：被拖慢的怪腳步也慢，停下來啃牆時原地踏步。
// Boss 與中型 Boss 用 warp.js 變形（呼吸、披風、慣性）；小怪數量多，只換姿勢加壓扁回彈，省下效能。
import { CFG } from '../core/config.js?v=9e013b1a';
import { EL_COLOR } from '../data/spells.js?v=9e013b1a';
import { FOE_SHEET } from '../../assets/art/list.js?v=9e013b1a';
import { P as P0, BIG_HALF, BIG_TOP, TOP, GROUND_Y, WALL_Y } from './layout.js?v=9e013b1a';
import { WarpSprite } from './warp.js?v=9e013b1a';
import { COLS, CELLS, WALK_N, CROUCH, WIND, HIT, BITE, HURT, DIZZY } from './foeframes.js?v=9e013b1a';
import { poof } from './inkfx.js?v=9e013b1a';
import { Spread } from './spread.js?v=9e013b1a';
import { bossEnter, bossFall } from './bossfx.js?v=9e013b1a';
import { WeakView } from './weakview.js?v=9e013b1a';
import { BossMoves } from './bossmoves.js?v=9e013b1a';

// 遠的小、近的大：從上面走下來會越來越大隻，整片場地才有深度（2027-01-02 對照熱門塔防：怪一直一樣大，下半部又空）
const sizeAt = (y) => 1 + 0.34 * Math.max(0, Math.min(1, (y - GROUND_Y) / (WALL_Y - GROUND_Y)));
const PX = 1 / 1.7, SQUASH_MS = 150, WIND_S = 0.36, HIT_S = 0.3;
export const squash = (t) => (t >= 1 ? 0 : Math.sin(t * Math.PI) * (1 - t * 0.3));         // 0→峰值→0，尾巴略回彈
const STATUS_DOT = { wet: 0x4aa8ff, burn: 0xff7a45, poison: 0x6fcf4a };
const SIDE_IN = 0.8, SIDE_OUT = 0.45, TURN_S = 0.2;            // 橫向比縱向快多少就轉側面、慢到多少轉回正面、轉身幾秒
const isBig = (e) => !!(e.def.boss || e.def.mini);

export class FoeView {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.moves = new BossMoves(scene, g); this.weak = new WeakView(scene, g); this.spread = new Spread();
    this.hp = scene.add.graphics().setDepth(12);           // 怪的血條與狀態點
    this.map = new Map();                                 // 怪 id → 圖
    this.flash = new Map(); this.hitAt = new Map(); this.flashAt = new Map();       // 怪 id → 閃白到什麼時候、最近一次被打的時間（毫秒）
    this.holdUntil = new Map();                           // 怪 id → 畫面上的屍體留到什麼時候（箭還在飛，不能先消失）
    this.act = new Map();                                 // Boss id → { f: 哪一格, until }：吃招、登場時指定姿勢
    this.held = new Map(); this.heldPool = []; this.pool = []; this.bigPool = []; this.falling = 0; BIG_HALF.clear(); BIG_TOP.clear();
    for (const [k, m] of Object.entries(FOE_SHEET)) { const t = scene.textures.exists(k) && scene.textures.get(k); if (t && !t.has(1)) for (let i = 0; i < CELLS; i++) t.add(i, 0, (i % COLS) * m.w, Math.floor(i / COLS) * m.h, m.w, m.h); }
  }
  flinch(id, r, t) { if (r >= 0.07 && t - (this.flashAt.get(id) ?? -1e9) > 220) { this.flashAt.set(id, t); this.flash.set(id, t + 80); } }      // 打到有感的那一下整隻閃白；持續燒傷那種小傷害不閃，免得一直閃
  pose(id, f, ms) { this.act.set(id, { f, until: this.sc.time.now + ms }); }
  get(id) { return this.map.get(id); }

  _sprite(e) {
    let s = this.map.get(e.id);
    if (s) return s;
    const k0 = 'fm_' + e.type, key = this.sc.textures.exists(k0) ? k0 : 'fm_beetle', m = FOE_SHEET[key], big = isBig(e);      // 名單漏掉的怪先用甲蟲頂著，不要空白（名單在 needs.js）
    if (big) { BIG_HALF.set(e.id, m.w * PX * 0.5); BIG_TOP.set(e.id, 96 + TOP + m.bh + (m.air ? 20 : 0)); }
    s = (big ? this.bigPool : this.pool).pop() || (big ? new WarpSprite(this.sc, key) : this.sc.add.image(0, 0, key));
    s.setTexture(key, 0).setVisible(true).setAlpha(1).clearTint(); s.m = m; s.f = 0; s.big = big; s.boss = !!e.def.boss; s.seen = false; s.born = this.sc.time.now; s.face = 0; s.lx = undefined; s.lean = s.lv2 = 0; s.step = e.id * 0.37 % 1; s.ox = s.hx = undefined; s.vx = s.vy = s.turn = s.dwell = s.way = 0; s.front = false; this._use(s, e.type, true);
    this.map.set(e.id, s);
    return s;
  }
  // 換成正面（ff_）或側面（fm_）那張動作表；格序一樣，所以動作接得起來
  _use(s, type, front) {
    const k = (front ? 'ff_' : 'fm_') + type, m = FOE_SHEET[k]; if (!m || !this.sc.textures.exists(k) || s.m === m) return false;
    s.m = m; s.front = front; s.setTexture(k, s.f); s.face = 0; return true;
  }
  // 往哪走就看哪：往下走正面朝玩家，走斜的、繞彎時轉側面；轉身先壓扁再打開，不會一格就翻過去
  _head(e, s, q, dt) {
    const go = e.x > e.stop; if (s.hx !== undefined && dt > 0) { const k = Math.min(1, dt * 7); s.vx = (s.vx || 0) + ((q.x - s.hx) / dt - (s.vx || 0)) * k; s.vy = (s.vy || 0) + (Math.abs(q.y - s.hy) / dt - (s.vy || 0)) * k; } s.hx = q.x; s.hy = q.y;
    s.turn = Math.max(0, (s.turn || 0) - dt / TURN_S); s.dwell = (s.dwell ?? 0) - dt;
    if (s.big || s.dwell > 0) return;
    const r = Math.abs(s.vx || 0) / Math.max(12, s.vy || 0), side = go && r > (s.front ? SIDE_IN : SIDE_OUT), way = s.vx > 0 ? 1 : -1;
    if (side === !s.front && (!side || way === s.way)) return;
    if (this._use(s, e.type, !side) || side) { s.way = way; s.turn = 1; s.dwell = 1.3; }
  }
  // 側面圖朝右下畫：照走的方向翻面；正面圖每隻固定左右其中一種，同一種怪排在一起也不會一模一樣
  _face(s, x, id) {
    const want = s.front ? (id % 2 ? 1 : -1) : !s.big && s.way ? s.way : Math.abs(x - 360) < 40 ? s.face || (id % 2 ? 1 : -1) : x < 360 ? 1 : -1;
    if (want === s.face) return;
    s.face = want;
    if (s.big) { s.dir = want; s.setOrigin(s.m.ax, s.m.ay); } else s.setFlipX(want < 0).setOrigin(want < 0 ? 1 - s.m.ax : s.m.ax, s.m.ay);
  }
  // 這一刻該擺哪個姿勢。atk：出手的力道 0~1（撲出去用）
  _frame(e, s, now, held) {
    const g = this.g, a = this.act.get(e.id);
    if (a) { if (a.until > now) return [a.f, a.f === HIT ? 1 : 0]; this.act.delete(e.id); }
    if (e.freeze > g.t) return [s.f, 0];                      // 凍住：定在那一刻的動作
    if (held) return [Math.floor(now / 220) % 2 ? DIZZY : HURT, 0];
    if (now - (this.hitAt.get(e.id) ?? -1e9) < 90 && !isBig(e)) return [HURT, 0];
    const step = Math.floor(s.step * WALK_N) % WALK_N; if (e.x > e.stop) return [step, 0];
    const past = e.def.atkEvery - e.atkT;
    if (past < HIT_S && e.def.atkEvery < 50) return [past < HIT_S * 0.5 ? HIT : BITE, 1 - Math.max(0, past) / HIT_S];
    if (e.atkT < WIND_S) return [e.atkT < WIND_S * 0.65 ? WIND : CROUCH, 0];
    if (isBig(e) || e.def.atkEvery >= 50) return [step, 0];
    const nib = (g.t * 2 + e.id * 0.37) % 1; return [nib < 0.5 ? BITE : HIT, nib < 0.5 ? 0.55 * Math.sin(nib * Math.PI * 2) : 0];      // 貼著牆：半秒啃一口，頭往前頂再縮回來（以前兩次出手中間只在原地踏步，看不出在咬）
  }

  // 走路循環往前推：一圈 0.45~0.95 秒（走得快的怪腳步快），再乘上這一刻實際走多快
  _step(e, s, ex, dt) {
    const sp = e.def.speed, v = s.ox === undefined || dt <= 0 ? sp : Math.abs(s.ox - ex) / dt, going = e.x > e.stop; s.ox = ex;
    s.step = (s.step + dt / (e.def.flying ? 0.7 : Math.max(0.45, Math.min(0.95, s.m.T * 55 / sp)) * (0.88 + 0.24 * (e.id * 0.618 % 1))) * (going ? Math.max(0.35, Math.min(1.5, v / sp)) : 0.55)) % 1;
  }

  sync() {
    const sc = this.sc, g = this.g, seen = new Set(), hp = this.hp, now = sc.time.now, a = sc.alpha ?? 1;
    hp.clear(); this.weak.begin();
    const torn = sc.zv.tornadoes(), dt = Math.min(0.05, sc.game.loop.delta / 1000);
    for (const e of g.enemies) {
      seen.add(e.id);
      const s = this._sprite(e), ex = e.px === undefined ? e.x : e.px + (e.x - e.px) * a;   // 新生的怪還沒有上一步位置
      let q = P0(ex, e.id);
      const gt = g.t - (1 - a) * CFG.STEP, sk = sc.zv.suckPos(e, q, gt, torn, dt);
      if (sk) q = sk;
      const own = e.id * 2.399; if (!sk && !isBig(e) && e.x > e.stop && !(e.freeze > g.t || e.stun > g.t)) s.sway = Math.min(1, (s.sway || 0) + dt * 2); else s.sway = Math.max(0, (s.sway || 0) - dt * 3);
      if (s.sway > 0 && !sk) q = { ...q, x: q.x + Math.sin(gt * 1.1 + own) * 7 * s.sway, y: q.y + Math.sin(gt * 1.7 + own * 1.7) * 11 * s.sway };      // 每隻各走各的：忽快忽慢、左右偏一點，成群時不會像一整排在滑（只是畫面，規則位置不變）
      const held = e.freeze > g.t || e.stun > g.t; let [f, atk] = (held || this._step(e, s, ex, dt), this._frame(e, s, now, held)); const walking = !held && e.x > e.stop, ph = gt * 7 + e.id, rage = e.def.rage && e.hp < e.maxHp / 2;
      const mv = s.big && !sk ? this.moves.state(e, s, q) : null; if (mv) { q = { x: q.x + mv.x, y: q.y + mv.y }; if (mv.f != null && !this.act.has(e.id)) f = mv.f; }      // 魔王放大招：姿勢、位移、跳起來
      if (s.f !== f) { s.f = f; s.setFrame(f, false, false); }
      if (!sk) this._head(e, s, q, dt); if (e.type === 'warlord') this._use(s, e.type, !mv);      /* 狂戰將放大招用側面圖：正面圖手上還有一支棒子 */ this._face(s, q.x, e.id);
      if (!sk && !s.big) { const o = this.spread.at(e.id); if (o) q = { ...q, x: q.x + o.x, y: q.y + o.y }; this.spread.add(e.id, q.x, q.y, s.m.bw * 0.5 * sizeAt(q.y), e.x <= e.stop); }      // 靠太近的互相推開，每一隻都看得清楚
      const m = s.m, skip = walking && !s.big && !e.def.flying ? ((gt * 0.21 + e.id * 0.618) % 1) / 0.1 : 2, leap = (skip < 1 ? 30 * Math.sin(Math.PI * skip) : 0) + 12 * Math.sin(Math.PI * (s.turn || 0));      // 走著走著自己蹦一下，每隻時間不同
      const lift = leap + (e.def.flying ? 64 - Math.cos(s.step * Math.PI * 4) * 11 : m.air ? 12 + Math.sin(gt * 2.6 + e.id) * 5 : 0), hk = squash((now - (this.hitAt.get(e.id) ?? -1e9)) / SQUASH_MS) * (s.big ? 0.35 : 1);
      const low = m.bh <= 62 && !m.air;      // 又矮又圓的小蟲：腳很短，靠身體一顛一顛、左右搖才看得出在走
      const sz = s.sz = s.big ? (mv ? mv.k : 1) : sizeAt(q.y), hop = walking && !s.big && !e.def.flying ? Math.abs(Math.sin(s.step * Math.PI * 2)) : 0, foot = q.y - lift - (low ? 13 : 7) * hop - (mv ? mv.z : 0) - 20 * hk + (s.big ? 16 : 11) * atk, top = foot - m.bh * sz - 10;
      const fade = s.big ? Math.min(1, (now - s.born) / 450) : Math.max(0, Math.min(1, (q.y - 135 - 0.45 * m.bh) / 55));             // 從畫面上緣慢慢浮現，不要疊在資源列與技能列上
      s.setPosition(q.x, m.air ? foot - m.bh * 0.5 * sz : foot).setDepth(sk ? sk.depth : mv ? 12.9 : 11 + q.y / 1000).setAlpha((e.cloaked ? 0.22 : 1) * fade);
      if ((this.flash.get(e.id) || 0) > now) s.setTintFill(0xfff6dc); else if (rage && Math.sin(now / 90) > 0.2) s.setTint(0xffb08a); else s.clearTint();
      if (e.def.treasure && Math.random() < 0.3) sc.fx.burst(q.x + (Math.random() - 0.5) * 40, q.y - 10 - Math.random() * 40, 0xffd23f, 1);   // 寶藏鼠身上一直冒金光
      sc.air.shade(q.x, (sk ? P0(ex, e.id).y : q.y) - 1, m.bw * sz * (e.def.flying ? 0.6 : 0.9), (e.cloaked ? 0.3 : 1) * fade * (e.def.flying ? 0.6 : sk ? 0.5 : 1));   // 飛行與被捲起的怪：影子留在地上、淡一點小一點
      const st = s.big ? 0 : walking ? (low ? 0.15 : 0.07) * (hop - 0.5) : Math.sin(gt * 2.4 + e.id) * 0.018, pop = f === WIND ? -0.05 : 0.07 * atk;   // 走路壓縮再伸展；蓄力縮、出手放大
      const k = PX * (s.big ? (1 + 0.06 * atk) * sz : sz);
      s.setScale(k * (1 - 0.2 * Math.sin(Math.PI * s.turn)) * (1 + 0.3 * hk - st * 0.6 - pop * 0.4), k * (1 - 0.26 * hk + st + pop));
      if (mv) s.setScale(s.scaleX * mv.sx, s.scaleY * mv.sy);
      s.setRotation((walking && !s.big ? (low ? Math.sin(s.step * Math.PI * 2) * 0.1 : Math.sin(ph) * 0.035) : 0) + (!s.big && !walking && !held && atk > 0 ? s.face * 0.14 * atk : 0) + (sk ? sk.spin : 0) + (mv ? mv.rot || 0 : 0));
      if (s.big) this._bend(s, e, q.x, f, atk, gt, dt, rage);
      if (!s.big && !walking && !held && f === BITE && s.pf !== BITE && now - (this.chipAt || 0) > 90) { this.chipAt = now; sc.fx.burst(q.x + s.face * 10, WALL_Y - 6, Math.random() < 0.5 ? 0xb9a98c : 0x8d7f68, 3); } s.pf = f;      // 啃下來的石屑
      if (s.big && !s.seen && fade >= 1) { s.seen = true; bossEnter(sc, this, s, e); }
      this._hold(e, s, q, foot, fade); this.weak.draw(e, this.hp, q.x, top, fade, now, m.bw * sz, m.bh * sz);
      if (fade < 0.6 || (e.swarm && !e.rs && !(e.sh > 0)) || sc.bv.covers(q.x, top, q.y)) continue;                                                      // 還在浮現中的怪不畫血條與狀態點
      this._bars(e, m, q, top, foot, now);
    }
    this.spread.solve(dt); this.weak.end(); this.moves.end(seen);
    for (const [id, s] of this.map) if (!seen.has(id) && !((this.holdUntil.get(id) || 0) > now)) this._drop(id, s);
  }

  // Boss 的身體變形：呼吸、披風飄、走路左右重心、蓄力時全身發抖
  _bend(s, e, x, f, atk, gt, dt, rage) {
    const vx = s.lx === undefined || dt <= 0 ? 0 : (x - s.lx) / Math.max(dt, 0.004), want = f === WIND ? -0.05 : f === HIT ? 0.07 * atk : Math.sin(gt * 3.5 + e.id) * (e.x > e.stop ? 0.022 : 0); s.lx = x;
    s.lv2 += ((want - vx / 9000 - s.lean) * 170 - s.lv2 * 13) * Math.min(dt, 0.03); s.lean += s.lv2 * Math.min(dt, 0.03);
    const quick = f === WIND ? 3 : rage ? 1.8 : 1;
    Object.assign(s.bend, { breath: 0.011 * (1 + Math.sin(gt * 2.6 * quick)), tail: 0.03 * quick, tailPh: gt * 3.2 * quick, head: 0.008 * Math.sin(gt * 2.6 - 0.8), lean: s.lean + (f === WIND ? 0.006 * Math.sin(gt * 70) : 0), flap: 0, long: 0.06 * atk });
  }

  _bars(e, m, q, top, foot, now) {
    const hp = this.hp, w = e.def.boss ? 200 : Math.max(34, e.def.size * 1.4);
    if (e.rs > 0) {                                                                // 元素護盾：元素色的光環＋層數小圓點，Boss 與大怪一眼看得出「要用反應打」
      const c = EL_COLOR[e.rsEl] ?? 0xffffff, rad = Math.max(30, m.bh * 0.56), cy = foot - m.bh * 0.5, pulse = 0.55 + 0.25 * Math.sin(now / 160 + e.id);
      hp.lineStyle(5, c, pulse).strokeCircle(q.x, cy, rad).lineStyle(2, 0xffffff, pulse * 0.8).strokeCircle(q.x, cy, rad - 4);
      for (let i = 0; i < e.rs; i++) hp.fillStyle(c, 1).fillCircle(q.x - (e.rs - 1) * 9 + i * 18, cy - rad - 8, 6).lineStyle(2, 0xffffff, 1).strokeCircle(q.x - (e.rs - 1) * 9 + i * 18, cy - rad - 8, 6);
    }
    if (e.hp < e.maxHp) hp.fillStyle(0x2b2622, 0.7).fillRect(q.x - w / 2, top - (e.def.boss ? 8 : 0), w, e.def.boss ? 18 : 6).fillStyle(e.def.boss ? 0xc06bff : 0xff6b6b, 1).fillRect(q.x - w / 2, top - (e.def.boss ? 8 : 0), w * e.hp / e.maxHp, e.def.boss ? 18 : 6);
    if (e.sh > 0) hp.fillStyle(0x2b2622, 0.7).fillRect(q.x - w / 2, top - 8, w, 5).fillStyle(0x6bb8ff, 1).fillRect(q.x - w / 2, top - 8, w * Math.min(1, e.sh / (e.def.armor * e.maxHp)), 5);
    let dx = 0;                                                                     // 元素狀態小圓點：濕、燃燒、中毒
    for (const [k, color] of Object.entries(STATUS_DOT)) if (e.st[k] > this.g.t) { hp.fillStyle(color, 1).fillCircle(q.x - 16 + dx, top - 8, 5).lineStyle(2, 0xffffff, 1).strokeCircle(q.x - 16 + dx, top - 8, 5); dx += 13; }
  }

  // 被凍住罩一塊冰、被暈眩頭上繞星星（以前是整隻染色，褐色的怪會變成一團黑）
  _hold(e, s, q, foot, fade) {
    const t = this.g.t, dz = this.moves.dazed(e), ice = !dz && e.freeze > t, st = dz || (!ice && e.stun > t), sc = this.sc; let h = this.held.get(e.id);
    if (!ice && !st) { if (h) this._unhold(e.id); return; }
    if (!h && sc.time.now < (sc.lagUntil || 0)) return;
    if (!h) { h = this.heldPool.pop() || { ice: sc.add.image(0, 0, 'ice_block').setOrigin(0.5, 1), st: [0, 1, 2].map(() => sc.add.image(0, 0, 'toon_star')) }; h.at = t; this.held.set(e.id, h); }
    const pop = Math.min(1, (t - h.at) / 0.12), w = Math.min(s.m.bw, s.m.bh * 1.3) * s.sz, hh = s.m.bh * s.sz;
    h.ice.setVisible(ice).setPosition(q.x, foot + 5).setDepth(s.depth + 0.0004).setAlpha(fade).setDisplaySize(w * 1.18 * (0.8 + 0.2 * pop), hh * 1.14 * pop);
    h.st.forEach((im, i) => { const a = t * 5 + i * 2.09; im.setVisible(st).setPosition(q.x + Math.cos(a) * w * 0.36, foot - hh - 3 + Math.sin(a) * w * 0.1).setDepth(s.depth + (Math.sin(a) > 0 ? 0.0004 : -0.0004)).setScale((s.big ? 0.8 : 0.5) + 0.12 * Math.sin(a)).setAlpha(fade); });
  }
  _unhold(id) { const h = this.held.get(id); if (!h) return; h.ice.setVisible(false); h.st.forEach((im) => im.setVisible(false)); this.held.delete(id); this.heldPool.push(h); }

  // 倒下：小怪往後翻一下再消失（太多隻就直接收掉）；Boss 由 bossfx.js 的 bossFall 接手
  _drop(id, s) {
    const back = () => { s.setVisible(false); (s.big ? this.bigPool : this.pool).push(s); };
    for (const k of [this.holdUntil, this.map, this.flash, this.flashAt, this.hitAt, this.act]) k.delete(id);
    this.sc.zv.forget(id); this._unhold(id);
    if (s.big) { bossFall(this.sc, s, back); return; }
    if (this.falling >= 18 || s.alpha < 0.5) { back(); return; }
    this.falling++; s.setFrame(HURT, false, false).clearTint().setDepth(12.6);
    s.setTintFill(0xffffff); this.sc.time.delayedCall(70, () => s.clearTint());
    const o = { t: 0 }, x0 = s.x, y0 = s.y, kx = s.scaleX, ky = s.scaleY, dir = -s.face, up = 84 + Math.random() * 44, far = 50 + Math.random() * 60, turn = dir * (4.2 + Math.random() * 1.6);   // 頭昏眼花地往上彈、翻一圈再縮小不見
    this.sc.tweens.add({ targets: o, t: 1, duration: 520, onUpdate: () => { const t = o.t, k = t < 0.15 ? 1 + t * 2 : 1.3 - (t - 0.15) * 0.45;      /* 往鏡頭方向彈一下，別的怪擋不到 */ s.setPosition(x0 + dir * far * t, y0 - 4 * up * t * (1 - t) + 18 * t * t).setRotation(turn * t).setScale(kx * k, ky * k).setAlpha(t < 0.85 ? 1 : (1 - t) / 0.15); }, onComplete: () => { this.falling--; if (this.falling < 6) poof(this.sc.fx, s.x, s.y - 10, 58); back(); } });
  }
}
