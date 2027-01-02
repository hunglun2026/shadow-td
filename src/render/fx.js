import { ART_ADD } from '../../assets/art/list.js?v=a0b07eb4';
// 特效與飄字。全部用物件池，遊戲中途不建新物件，避免卡頓。
const FONT = '"Noto Sans TC", sans-serif';
import { WALL_Y } from './layout.js?v=a0b07eb4';
import { inkBoom } from './inkfx.js?v=a0b07eb4';
import { FW, FH, GY, NF } from './toon.js?v=a0b07eb4';
const ADD_SET = new Set(ART_ADD || []);                  // 真實感黑底特效用疊加混合（build_art 產生清單）
// 飛行時間（秒）：Steve 2026-12-17「發射的弓箭或技能慢一點，一點都不寫實」。核心傷害是當下算好的，
// scene.js 會依這些時間把飄字、受擊閃光、死亡延到彈體真的抵達才出，所以慢飛不會變成「先死再中箭」
export const CAST_FLY_SEC = 0.45;                          // 主角丟出的符咒飛多久（2026-12-17 Steve：法術要從主角身上發射出去）
export const arrowSec = (dist) => Math.max(0.3, Math.min(0.6, dist / 900));        // 約每秒 900 像素，近的 0.3 秒、遠的 0.6 秒（實測近距離多半在 200 像素內）
export const orbSec = (dist) => Math.max(0.45, Math.min(0.9, dist / 500));        // 法球比箭慢，看得到它飄過去
export const BIG_ARROW_SEC = 0.4;
export const FALL_SEC = 0.6;                                                        // 流星、冰柱、巨岩從天上落下
const TEXT_TOP = 190;
const EL_RGB = { fire: 0xff7a45, water: 0x4aa8ff, earth: 0xe0b23a, wind: 0x42c8d8, thunder: 0xd16bff, wood: 0x6fcf4a };                                  // 上方資訊列（技能列底在 y=134）＋飄字往上 38px 的空間

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.live = [];
    this.rings = scene.add.group({ defaultKey: 'ring', maxSize: 40 });
    this.texts = scene.add.group({ classType: Phaser.GameObjects.Text, maxSize: 60 });
    this.arrows = scene.add.group({ defaultKey: 'arrow', maxSize: 20 });
    this.dots = scene.add.group({ defaultKey: 'dot', maxSize: 120 });
    this.sprs = scene.add.group({ classType: Phaser.GameObjects.Image, maxSize: 150 });   // 美術 v2 圖片特效（箭、爆炸、流星…）
    this.boltG = scene.add.graphics().setDepth(24);
    this.trailG = scene.add.graphics().setDepth(14);          // 箭的拖尾（一張畫布每幀重畫，不另外建物件）
    this.trails = [];
    this.bolts = [];
    this.cap = 150;
    this.nText = 0;                                    // 畫面上的飄字數：文字每次換內容都要重畫一張圖，最吃效能，所以單獨限量                                    // 同時存在的特效上限；掉幀時 scene 會降到 80（busy 時先省掉不重要的）
  }

  // 畫面太忙：碎粒子、小傷害字、次要爆炸先不畫（暴擊、反應、Boss、大招照畫）
  busy(level = 0.6) { return this.live.length > this.cap * level; }

  _take(group, create) {
    let o = group.getFirstDead(false);
    if (!o) o = create ? create() : group.get();
    if (!o) return null;
    o.setActive(true).setVisible(true);
    return o;
  }

  // ---- 美術 v2 圖片特效（手繪特效圖，assets/art/fx_*）----
  has(key) { return this.scene.textures.exists(key); }
  // 一張圖從 (x,y) 動到 (x2,y2)、寬度 w→w2、透明度 1→a1、旋轉 rot＋spin。then：結束後要接的下一段（例：流星落地爆炸）
  spr(key, x, y, o = {}) {
    if (!this.has(key)) return false;
    const img = this._take(this.sprs, () => { const t = this.scene.add.image(0, 0, key); this.sprs.add(t); return t; });
    if (!img) return false;
    img.setTexture(key).setOrigin(0.5).setPosition(x, y).setAlpha(o.a0 ?? 1).setRotation(o.rot || 0).setDepth(o.depth ?? 22).setFlipX(!!o.flip)
    if (o.tint != null) img.setTint(o.tint); else img.clearTint()
    img
      .setBlendMode((o.add ?? ADD_SET.has(key)) ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);      // add：火焰、閃電、爆炸用疊加發光
    const fw = img.frame.width, fh = img.frame.height;
    const sy = o.h ? o.h / fh : null;
    this.live.push({ o: img, g: this.sprs, t: 0, dur: o.dur ?? 0.4, kind: 'spr', x, y, x2: o.x2 ?? x, y2: o.y2 ?? y,
      s0: (o.w ?? fw) / fw, s1: (o.w2 ?? o.w ?? fw) / fw, sy, a0: o.a0 ?? 1, a1: o.a1 ?? 0, rot: o.rot || 0, spin: o.spin || 0, ease: o.ease || 'out', then: o.then, seq: o.seq || null });   // seq：依時間換的階段圖（點火→高峰→消散）
    return true;
  }
  // 元素爆發：從小炸開到 size 寬、淡出
  // 技能動畫（每個技能 15 格，build_art 產生 fxs_<技能>_01~15）：從頭播到尾，格子本身已含淡出，所以不再整體淡出。
  // anchor：'c' 以圖中心對準 (x,y)；'b' 以接近圖底（落點）對準，閃電這種從上往下的用。回傳 false＝圖還沒載入，呼叫端退回舊做法
  has15(skill) { return this.has(`fxs_${skill}_15`); }
  seq(skill, x, y, size, dur = 0.85, o = {}) {
    if (!this.has15(skill)) return false;
    const keys = Array.from({ length: 15 }, (_, i) => `fxs_${skill}_${String(i + 1).padStart(2, '0')}`);
    const cy = o.anchor === 'b' ? y - size * 0.4 : o.anchor === 'g' ? y - size * 0.15 : y;      // g：落點在圖的中下方（爆炸、碎裂類）
    return this.spr(keys[0], x, cy, { w: size, w2: size * (o.grow ?? 1.08), dur, a0: 1, a1: 1, seq: keys, depth: o.depth ?? 23, rot: o.rot || 0, flip: o.flip, then: o.then });
  }
  // 柔光閃一下：疊加混合的光團，從小擴大、淡出（爆炸中心、落點、出手點用）
  glow(x, y, size, color, dur = 0.3, a0 = 0.9, depth = 22) {
    return this.spr('glow', x, y, { w: size * 0.4, w2: size, dur, a0, a1: 0, tint: color, add: true, depth });
  }
  // 元素爆發：逐格手繪動畫（toon.js 的圖、inkfx.js 的編排）
  boom(el, x, y, size = 160, low = false) { if (!(low && this.busy())) inkBoom(this, el, x, y, size); return true; }
  // 逐格動畫：以地面線對準 (x,y)，大小不變、不淡出（形狀自己會收）。o.delay 秒後才開始；深度依 y，站在前面的怪會擋住它
  flip(name, x, y, w, o = {}) {
    const key = `toon_${name}`;
    if (!this.has(key)) return false;
    const img = this._take(this.sprs, () => { const t = this.scene.add.image(0, 0, key); this.sprs.add(t); return t; });
    if (!img) return false;
    if (!o.free) y = Math.min(y, WALL_Y - w * 0.12);                                     // 所有技能圖案都從這裡畫：底部不越過城牆（free＝主角身上的回血）
    const v = o.v ?? Math.floor(Math.random() * 2);
    img.setTexture(key, v * NF).setOrigin(0.5, GY / FH).setPosition(x, y).setScale(w / FW, (w / FW) * (o.tall ?? 1)).setRotation(0).setAlpha(o.a ?? 1).setFlipX(o.flip ?? Math.random() < 0.5)
      .setBlendMode(Phaser.BlendModes.NORMAL).setDepth(o.depth ?? 11 + (y + 6) / 1000).setVisible(!o.delay);
    if (o.tint != null) img.setTint(o.tint); else img.clearTint();
    this.live.push({ o: img, g: this.sprs, t: -(o.delay || 0), dur: o.dur ?? 0.78, kind: 'flip', v });
    return true;
  }
  // 有物理的粒子（2026-12-18 Steve：特效要有質感）：初速、重力 gy、空氣阻力 drag、落地彈跳（floor、bounce）、旋轉、縮放曲線與淡入淡出。
  // 碎石、塵土、火花都用這個；delay 秒後才出現。w→w2 是寬度，fadeAt 是壽命的幾成起開始淡出
  part(key, x, y, o = {}) {
    if (!this.has(key)) return false;
    const img = this._take(this.sprs, () => { const t = this.scene.add.image(0, 0, key); this.sprs.add(t); return t; });
    if (!img) return false;
    img.setTexture(key).setOrigin(0.5).setPosition(x, y).setAlpha(0).setDepth(o.depth ?? 25).setBlendMode(Phaser.BlendModes.NORMAL).setFlipX(!!o.flip);
    if (o.tint != null) img.setTint(o.tint); else img.clearTint();
    const fw = img.frame.width, w = o.w ?? fw;
    img.setScale(w / fw);
    this.live.push({ o: img, g: this.sprs, t: -(o.delay || 0), dur: o.dur ?? 0.8, kind: 'part', vx: o.vx || 0, vy: o.vy || 0, gy: o.gy || 0, drag: o.drag || 0, floor: y < WALL_Y && o.gy > 0 ? Math.min(o.floor ?? WALL_Y, WALL_Y) : o.floor, bounce: o.bounce ?? 0.38,
      s0: w / fw, s1: (o.w2 ?? w) / fw, a: o.a ?? 1, fadeIn: o.fadeIn ?? 0.06, fadeAt: o.fadeAt ?? 0.55, rot: o.rot || 0, spin: o.spin || 0 });
    return true;
  }
  // 從天上掉下來（流星、冰柱、巨岩），落地接 then
  fall(key, x, y, w, then, from = { dx: 140, dy: -420 }) {
    if (key === 'toon_boulder') this.spr('glow', x, y + 4, { w: w * 2, w2: w * 4.2, h: w * 1.5, dur: FALL_SEC, a0: 0.05, a1: 0.5, ease: 'in', tint: 0x2a1c10, add: false, depth: 4 });   // 地上的影子：越落越近、越大越深，看得出會砸在哪
    const rot = Math.atan2(-from.dy, -from.dx) - Math.PI / 2;
    if (key.includes('meteor') && !this.busy(0.7)) for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, e = k * k; this.part(`ink_flame_${i % 2}`, x + from.dx * (1 - e) + (Math.random() - 0.5) * 16, y + from.dy * (1 - e), { w: w * 0.34, w2: 4, dur: 0.38, delay: FALL_SEC * k, fadeAt: 0.95, vy: -30, rot: Math.atan2(from.dx, -from.dy) * 0.6, depth: 25 }); }      // 流星沿路掉下小火舌
    return this.spr(key, x + from.dx, y + from.dy, { x2: x, y2: y, w, dur: FALL_SEC, a1: 1, ease: 'in', rot: key === 'toon_boulder' ? 0 : rot, spin: key === 'toon_boulder' ? 6 : 0, depth: 26, then });
  }
  hit(x, y) { if (this.busy(0.8)) return; this.spr('fx_hit', x, y, { w: 30, w2: 70, dur: 0.22, a1: 0, rot: Math.random() * 6, depth: 27 }); }

  // 橢圓環（直式戰場上，範圍是橫跨三路的一條帶）：rx 橫向半徑、ry 縱向半徑
  ring(x, y, rx, color, ry = rx) {
    const o = this._take(this.rings);
    if (!o) return;
    o.setPosition(x, y).setTint(color).setAlpha(0.9).setScale(0.2).setDepth(20);
    this.live.push({ o, g: this.rings, t: 0, dur: 0.38, kind: 'ring', s1: rx / 120, s2: ry / 120 });
  }

  text(x, y, str, color = '#ffffff', size = 22, low = false) {
    if (low && this.busy()) return;
    if (size < 30 && this.nText >= (low ? 2 : 4)) return;   // 30 以上是波次、反應、合成這類重要提示，照出；一般傷害字最多 4 個、全部最多 7 個（後期一出手就是一整排，疊在一起也看不清）
    y = Math.max(y, TEXT_TOP);                           // 怪從上方出來，傷害數字會飄進上方資訊列：最高只到這裡
    const o = this._take(this.texts, () => {
      const t = this.scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '900' });
      this.texts.add(t);
      return t;
    });
    if (!o) return;
    o.setText(str).setPosition(x, y).setOrigin(0.5).setAlpha(1).setDepth(size >= 30 && !low ? 86 : 30)
      .setStyle({ fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b2622', strokeThickness: 4 });
    if (o.width > 680) o.setFontSize(Math.floor(size * 680 / o.width));                       // 英文比較長：縮到畫面內，並且不超出左右邊
    o.x = Math.max(o.width / 2 + 8, Math.min(712 - o.width / 2, x));
    for (const p of this.live) if (p.kind === 'text' && p.o !== o && p.t < 0.45 && Math.abs(p.o.y - o.y) < (size + 24) * 0.6 && Math.abs(p.o.x - o.x) < (p.o.width + o.width) / 2) { if (low) o.setText(''); else y = o.y = Math.max(TEXT_TOP, p.o.y - (size + 24) * 0.65); }      // 跟還在的字重疊：傷害數字不出，重要的字往上讓
    this.nText++;
    this.live.push({ o, g: this.texts, t: 0, dur: 0.7, kind: 'text', y0: y });
  }

  // 破軍大箭：一支大箭飛過去，到了炸一下（有附魔就是該元素的爆炸）
  bigArrow(x1, y1, x2, y2, el) {
    this.spr('fx_arrow_big', x1, y1, { x2, y2, w: 210, dur: BIG_ARROW_SEC, a1: 1, ease: 'lin', rot: Math.atan2(y2 - y1, x2 - x1), depth: 16,
      then: () => (el ? this.boom(el, x2, y2, 110, true) : this.hit(x2, y2)) });
  }

  // 命中：閃光＋幾點火花（箭真的飛到才出，不是射出就出）
  impact(x, y) {
    if (!this.busy(0.8)) this.spr('fx_hit', x, y, { w: 12, w2: 34, dur: 0.13, a0: 0.85, a1: 0, rot: Math.random() * 6, depth: 27 });   // 小閃光；大星星留給暴擊（fx.hit）
    this.glow(x, y, 56, 0xffe9a8, 0.18, 0.7, 26);
    this.burst(x, y, 0xffe9a8, 4);
  }

  // 出弓：弓的位置閃一下、往射擊方向噴幾點火花。力度小（一直在射，不能吵）
  muzzle(x, y, dx, dy) {
    if (this.busy(0.7)) return;
    const d = Math.hypot(dx, dy) || 1;                                   // 放在往目標方向的前面一點，不要蓋住主角的臉
    this.spr('fx_hit', x + (dx / d) * 34, y + (dy / d) * 34, { w: 12, w2: 36, dur: 0.1, a0: 0.8, a1: 0, rot: Math.random() * 6, depth: 16 });
  }

  // 箭：速度依距離（近的快到不用等、遠的也不超過 0.13 秒）、飛行時拉長、後面拖一條尾跡、到了才出命中
  arrow(x1, y1, x2, y2, hero = 0) {          // hero：主角射的箭畫大一些（攻擊力每升一級再大一點，看得出變強），連珠時才分得出一支一支
    const ang = Math.atan2(y2 - y1, x2 - x1), dist = Math.hypot(x2 - x1, y2 - y1), dur = arrowSec(dist);
    if (this.trails.length < 24) this.trails.push({ x1, y1, x2, y2, t: 0, dur, len: Math.min(dist, 90) });
    // 普通箭＝樸素木箭 fx_arrow（2026-12-14 重生；舊圖是火球）；破軍大箭才用金箭 fx_arrow_big
    if (this.spr('fx_arrow', x1, y1, { x2, y2, w: hero ? 104 * hero : 76, w2: hero ? 150 * hero : 110, dur, a1: 1, ease: 'lin', rot: ang, depth: 15, then: () => this.impact(x2, y2) })) return;   // 手繪木箭
    const o = this._take(this.arrows);
    if (!o) return;
    o.setPosition(x1, y1).setRotation(Math.atan2(y2 - y1, x2 - x1)).setAlpha(1).setDepth(15);
    this.live.push({ o, g: this.arrows, t: 0, dur: 0.14, kind: 'arrow', x1, y1, x2, y2 });
  }

  // 魔法師的元素法球：用該元素爆炸的第一階段圖當彈體，飛過去、沿途縮成一點，落地炸出完整的元素爆發
  orb(x1, y1, x2, y2, el) {
    this.glow(x1, y1, 90, EL_RGB[el] ?? 0xffffff, 0.3, 0.9, 25);                                // 法杖水晶亮一下
    const dist = Math.hypot(x2 - x1, y2 - y1), dur = orbSec(dist);
    this.shot(el, x1, y1, x2, y2, dur, () => this.boom(el, x2, y2, 150, true));
    this._orbTail(el, x1, y1, x2, y2, dur);
  }
  // 一顆元素彈體飛過去，到了呼叫 then（魔法師法球與主角丟出的符咒共用）
  shot(el, x1, y1, x2, y2, dur, then, w = 58) {
    const key = this.has(`el_${el}`) ? `el_${el}` : 'disc';                            // 彈體用元素圖本身（火苗、水滴、葉子…），看得出丟出去的是哪一張
    return this.spr(key, x1, y1, { x2, y2, w: w * 0.8, w2: w * 0.65, dur, a0: 1, a1: 1, ease: 'in', spin: el === 'wind' || el === 'earth' ? 9 : 0, rot: el === 'fire' || el === 'water' ? Math.atan2(y2 - y1, x2 - x1) - (el === 'fire' ? Math.PI / 2 : -Math.PI / 2) : 0, depth: 25, then });
  }
  _orbTail(el, x1, y1, x2, y2, dur) {
    const key = `el_${el}`;
    this.spr('glow', x1, y1, { x2, y2, w: 96, w2: 70, dur, a0: 0.8, a1: 0.8, ease: 'in', tint: EL_RGB[el] ?? 0xffffff, add: true, depth: 24 });   // 法球外圍的光暈跟著飛
    if (!this.busy(0.7)) this.spr(key, x1, y1, { x2: x1 + (x2 - x1) * 0.5, y2: y1 + (y2 - y1) * 0.5, w: 30, w2: 12, dur: dur * 0.7, a0: 0.6, a1: 0, ease: 'in', depth: 24 });   // 尾巴
  }

  // 閃電：從 (x1,y1) 到 (x2,y2)。每 0.05 秒重畫一次折線，墨線包黃、中間白，收尾變細；落點炸開扁星。k 粗細
  bolt(x1, y1, x2, y2, k = 1) {
    this.flip('thunder', x2, y2 + 20, 130 * k, { dur: 0.42, depth: 24.1 });
    if (this.bolts.length < 14) this.bolts.push({ x1, y1, x2, y2, k, t: 0, dur: 0.3, n: -1, pts: null });
  }
  _drawBolts(dt) {
    const g = this.boltG; g.clear();
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.t += dt;
      if (b.t >= b.dur) { this.bolts.splice(i, 1); continue; }
      const len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1) || 1, nx = -(b.y2 - b.y1) / len, ny = (b.x2 - b.x1) / len, n = Math.floor(b.t / 0.05), N = Math.max(3, Math.min(9, Math.round(len / 62)));
      if (n !== b.n) { b.n = n; b.pts = Array.from({ length: N + 1 }, (_, j) => { const u = j / N, z = j && j < N ? (j % 2 ? 1 : -1) * (9 + Math.random() * 20) : 0; return [b.x1 + (b.x2 - b.x1) * u + nx * z, b.y1 + (b.y2 - b.y1) * u + ny * z]; }); }
      const s = b.k * (1 - Math.max(0, b.t / b.dur - 0.45) / 0.55), P = b.pts;
      for (const [w, c] of [[17, 0x3a291d], [10.5, 0xf2c53d], [4, 0xfffbe6]]) for (let j = 0; j < N; j++) {       // 上粗下細；接點補圓才不會有缺口
        const ww = w * s * (1.1 - 0.5 * (j / N)); if (ww < 0.8) continue;
        g.lineStyle(ww, c, 1).lineBetween(P[j][0], P[j][1], P[j + 1][0], P[j + 1][1]).fillStyle(c, 1).fillCircle(P[j + 1][0], P[j + 1][1], ww / 2);
      }
    }
  }

  // 噴金幣（寶藏鼠）：金幣圖示往上四散、邊轉邊淡出
  coins(x, y, n = 4) {
    if (this.busy(0.8)) n = Math.min(n, 2);
    for (let i = 0; i < n; i++) {
      const dx = (Math.random() - 0.5) * 160, up = 50 + Math.random() * 90;
      this.spr('ic_coin', x, y, { w: 26, w2: 20, x2: x + dx, y2: y - up, dur: 0.55 + Math.random() * 0.3, a1: 0, spin: (Math.random() - 0.5) * 10, depth: 26, add: false });
    }
  }

  burst(x, y, color, n = 8) {
    if (this.busy()) n = Math.min(n, 2);
    for (let i = 0; i < n; i++) {
      const o = this._take(this.dots);
      if (!o) return;
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 120;
      o.setPosition(x, y).setTint(color).setAlpha(1).setScale(0.8).setDepth(25);
      this.live.push({ o, g: this.dots, t: 0, dur: 0.45, kind: 'dot', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40 });
    }
  }

  _drawTrails(dt) {
    const g = this.trailG;
    g.clear();
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const r = this.trails[i];
      r.t += dt;
      if (r.t >= r.dur + 0.1) { this.trails.splice(i, 1); continue; }
      const k = Math.min(1, r.t / r.dur), dx = r.x2 - r.x1, dy = r.y2 - r.y1, d = Math.hypot(dx, dy) || 1;
      const hx = r.x1 + dx * k, hy = r.y1 + dy * k;                     // 箭頭位置
      const back = Math.min(r.len, d * k + (r.t > r.dur ? 0 : 0));      // 尾巴最長 r.len，剛出手時還沒那麼長
      const fade = r.t > r.dur ? Math.max(0, 1 - (r.t - r.dur) / 0.1) : 1;   // 到了之後尾巴 0.1 秒淡掉
      const ux = dx / d, uy = dy / d, n = 6;
      for (let s = 0; s < n; s++) {                                      // 分段畫，越靠箭頭越亮越粗
        const a0 = s / n, a1 = (s + 1) / n, w = 1 + 4 * a1, al = 0.55 * a1 * fade;
        g.lineStyle(w, 0xffe08a, al).beginPath().moveTo(hx - ux * back * (1 - a0), hy - uy * back * (1 - a0)).lineTo(hx - ux * back * (1 - a1), hy - uy * back * (1 - a1)).strokePath();
      }
    }
  }

  update(dt) {
    this._drawTrails(dt);
    this._drawBolts(dt);
    for (let i = this.live.length - 1; i >= 0; i--) {
      const f = this.live[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const o = f.o;
      if (f.kind === 'ring') { o.setScale(0.2 + (f.s1 - 0.2) * k, 0.2 + (f.s2 - 0.2) * k).setAlpha(0.9 * (1 - k)); }
      else if (f.kind === 'text') { o.y = f.y0 - 38 * (1 - (1 - k) * (1 - k)); o.setAlpha(k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45).setScale(f.t < 0.12 ? 0.55 + 0.8 * Math.sin(f.t / 0.12 * 2.2) * 0.8 : 1 + 0.1 * Math.max(0, 1 - (f.t - 0.12) / 0.08)); }      // 先彈大再回正常大小，停住看清楚才淡出
      else if (f.kind === 'arrow') { o.setPosition(f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k); }
      else if (f.kind === 'spr') {
        const kb = Math.min(1, k * 1.9) - 1, e = f.ease === 'back' ? 1 + 2.7 * kb * kb * kb + 1.7 * kb * kb : f.ease === 'in' ? k * k : f.ease === 'lin' ? k : 1 - (1 - k) * (1 - k);
        const sc = f.s0 + (f.s1 - f.s0) * e;
        if (f.seq) { const kk = f.seq[Math.min(f.seq.length - 1, Math.floor(k * f.seq.length))]; if (o.texture.key !== kk) o.setTexture(kk); }
        o.setPosition(f.x + (f.x2 - f.x) * e, f.y + (f.y2 - f.y) * e).setScale(sc, f.sy ?? sc).setRotation(f.rot + f.spin * f.t);
        o.setAlpha(f.a0 + (f.a1 - f.a0) * (f.a1 < f.a0 ? Math.max(0, (k - 0.35) / 0.65) : k));   // 淡出從 35% 才開始，前段看得清楚
        if (k >= 1 && f.then) { const fn = f.then; f.then = null; fn(); }
      }
      else if (f.kind === 'flip') { if (f.t >= 0) o.setVisible(true).setFrame(f.v * NF + Math.min(NF - 1, Math.floor(k * NF))); }
      else if (f.kind === 'part') {
        if (f.t < 0) o.setAlpha(0);
        else {
          const air = Math.max(0, 1 - f.drag * dt);
          f.vy += f.gy * dt; f.vx *= air; f.vy *= f.floor === undefined ? air : 1 - f.drag * 0.25 * dt;
          o.x += f.vx * dt; o.y += f.vy * dt;
          if (f.floor !== undefined && o.y >= f.floor && f.vy > 0) {                          // 落地：夠快就彈起（損失速度、轉得慢一點），不夠快就停住
            o.y = f.floor;
            if (f.vy > 110) { f.vy *= -f.bounce; f.vx *= 0.7; f.spin *= 0.55; } else { f.vy = 0; f.gy = 0; f.vx *= 0.8; f.spin *= 0.4; }
          }
          const e = 1 - (1 - k) * (1 - k), fin = Math.min(1, f.t / Math.max(0.001, f.fadeIn * f.dur)), fout = k < f.fadeAt ? 1 : 1 - (k - f.fadeAt) / (1 - f.fadeAt);
          f.rot += f.spin * dt;
          o.setScale(f.s0 + (f.s1 - f.s0) * e).setRotation(f.rot).setAlpha(f.a * fin * fout);
        }
      }
      else if (f.kind === 'dot') { o.x += f.vx * dt; o.y += f.vy * dt; f.vy += 300 * dt; o.setAlpha(1 - k); }
      if (k >= 1) {
        if (f.kind === 'text') this.nText--;
        f.g.killAndHide(o);
        o.setActive(false);
        this.live[i] = this.live[this.live.length - 1];
        this.live.pop();
      }
    }
  }
}
