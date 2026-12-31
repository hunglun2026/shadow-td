// 靈獸出手的特效與登場演出（動作在 beastview.js，規則在 core/beasts.js）。每一隻的攻擊都不一樣：狐噴火柱、虎爪撕裂加落雷、龜震地推浪、鹿角頂出藤蔓、鷹俯衝颳風、熊砸地噴岩。
// v＝那隻靈獸的畫面狀態（x、y 腳底、mx、my 嘴巴或爪子、dir 朝哪），q＝打中的位置。
import { WALL_Y } from './layout.js?v=135258d7';
import { poof, rays } from './inkfx.js?v=135258d7';
import { rockImpact } from './rockfx.js?v=135258d7';
import { sfx } from './audio.js?v=135258d7';
const R = (a, b) => a + Math.random() * (b - a), INK = '#34241a';
export const EL = { spirit: 'wood', fox: 'fire', turtle: 'water', deer: 'wood', tiger: 'thunder', eagle: 'wind', bear: 'earth' };
export const TINT = { spirit: 0x9fe8dc, fox: 0xff7a2a, turtle: 0x4aa8ff, deer: 0x9bd84a, tiger: 0x62c8ff, eagle: 0x7fe0d8, bear: 0xffb23a };

export function buildBeastTextures(scene) {
  const tex = (key, w, h, draw) => { if (scene.textures.exists(key)) return; const cv = scene.textures.createCanvas(key, w, h), x = cv.getContext(); x.lineJoin = x.lineCap = 'round'; draw(x); cv.refresh(); };
  // 爪痕：四道兩頭尖、中間寬的弧，墨線包淡藍、中間白
  tex('claw', 260, 220, (x) => {
    const cut = (i, k) => { const ox = 26 + i * 50, L = i === 0 || i === 3 ? 0.8 : 1, w = 15 * k; x.beginPath(); x.moveTo(ox + 66, 110 - 98 * L); x.quadraticCurveTo(ox + 34 + w, 110, ox - 14, 110 + 98 * L); x.quadraticCurveTo(ox + 34 - w, 100, ox + 66, 110 - 98 * L); x.closePath(); };
    for (let i = 0; i < 4; i++) { cut(i, 1.5); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 5; x.stroke(); x.fill(); cut(i, 1.35); x.fillStyle = '#6fd0ff'; x.fill(); cut(i, 0.6); x.fillStyle = '#fff'; x.fill(); }
  });
  // 貼地的震波：外粗內細的扁環（白色，用 tint 上色）
  tex('ground_ring', 420, 150, (x) => { for (const [r, w, a] of [[196, 12, 0.95], [168, 5, 0.6]]) { x.beginPath(); x.ellipse(210, 75, r, r * 0.33, 0, 0, 7); x.lineWidth = w; x.strokeStyle = `rgba(255,255,255,${a})`; x.stroke(); } });
  // 召喚法陣：三圈環、八卦短線、中間八芒星，已經壓扁成貼地的角度
  tex('summon_seal', 640, 240, (x) => {
    x.translate(320, 120); x.scale(1, 0.36); x.strokeStyle = '#fff';
    for (const [r, w] of [[300, 9], [272, 4], [176, 5]]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.lineWidth = w; x.stroke(); }
    for (let i = 0; i < 8; i++) { x.save(); x.rotate((i * Math.PI) / 4); for (let j = 0; j < 3; j++) { x.lineWidth = 9; x.beginPath(); if ((i >> j) & 1) { x.moveTo(-34, -200 - j * 24); x.lineTo(34, -200 - j * 24); } else { x.moveTo(-34, -200 - j * 24); x.lineTo(-9, -200 - j * 24); x.moveTo(9, -200 - j * 24); x.lineTo(34, -200 - j * 24); } x.stroke(); } x.restore(); }
    for (const o of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 4; i++) x.lineTo(Math.cos(o + (i * Math.PI) / 2) * 174, Math.sin(o + (i * Math.PI) / 2) * 174); x.closePath(); x.lineWidth = 5; x.stroke(); }
  });
}

const dust = (fx, x, y, n, v, w) => { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; fx.part(`dust_puff_${i % 3}`, x + s * R(4, 26), y - R(0, 8), { w: w * 0.45, w2: w * R(0.8, 1.2), vx: s * R(v * 0.5, v), vy: -R(5, 45), drag: 3, dur: R(0.4, 0.7), fadeAt: 0.3, a: 0.7, depth: 11 + y / 1000, rot: R(0, 6), spin: R(-1, 1) }); } };
const ring = (fx, x, y, w, tint, dur = 0.45) => fx.spr('ground_ring', x, Math.min(y, WALL_Y - 4), { w: w * 0.25, w2: w, dur, a0: 1, a1: 0, tint, depth: 9.6 });
export const landDust = (fx, x, y, lv) => dust(fx, x, y, 2 + lv, 90 + lv * 50, 26 + lv * 12);

// 蓄力：元素往嘴邊或爪邊聚集
export function windFx(fx, v, id, lv, sec) {
  if (lv < 2 || fx.busy(0.5)) return;
  const key = { fox: 'ink_flame_0', turtle: 'ink_drop', deer: 'ink_leaf_0', tiger: 'ink_spark_0', eagle: 'ink_curl', bear: 'rock_chunk_1' }[id];
  if (!key) return;
  for (let i = 0; i < 3 + lv; i++) { const a = R(0, 6.28), d = R(60, 80 + lv * 22), T = sec * 0.85; fx.part(key, v.mx + Math.cos(a) * d, v.my + Math.sin(a) * d * 0.7, { w: 12 + lv * 4, w2: 5, vx: -Math.cos(a) * d / T, vy: -Math.sin(a) * d * 0.7 / T, dur: T, fadeAt: 0.95, depth: 12.6, rot: a, spin: 3 }); }
}

// 打中的那一刻
export function strikeFx(sc, v, id, lv, q, rage) {
  const fx = sc.fx, k = lv + (rage ? 0.6 : 0), y = Math.min(q.y, WALL_Y - 8), god = lv === 3, calm = fx.busy(0.6), X = (dx) => Math.max(50, Math.min(670, q.x + dx));
  const el = EL[id];
  sfx.cast(el);
  if (id === 'spirit') { fx.hit(q.x, q.y - 22); return; }
  if (id === 'fox') {                                     // 從嘴巴噴出一道火柱，沿路燒到目標
    const n = calm ? 6 : 10 + lv * 5, dx = q.x - v.mx, dy = y - 24 - v.my, rot = Math.atan2(dy, dx) - Math.PI / 2;      // 火舌的尖端朝後，像一條往前衝的火
    for (let i = 0; i < n; i++) { const T = R(0.17, 0.27), j = R(-1, 1) * (12 + lv * 9); fx.part(`ink_flame_${i % 2}`, v.mx, v.my, { w: 9 + lv * 2, w2: 22 + lv * 11, vx: (dx + j) / T, vy: (dy + j * 0.7) / T, dur: T, delay: i * 0.014, fadeIn: 0.02, fadeAt: 0.85, depth: 12.7, rot: rot + R(-0.25, 0.25) }); }
    sc.time.delayedCall(130, () => { if (sc.g.over) return; fx.boom(el, q.x, y, 80 + k * 38); if (god) for (const d of [-130, 130]) fx.boom(el, X(d), y + 8, 125, true); });
  } else if (id === 'tiger') {                            // 爪痕撕過去，二階起召落雷
    fx.spr('claw', q.x, y - 34, { w: 80 + k * 34, w2: 110 + k * 48, dur: 0.26, a0: 1, a1: 0.1, flip: v.dir < 0, rot: v.dir * 0.12, depth: 24.5 });
    if (lv > 1) fx.bolt(q.x + R(-60, 60), y - 420, q.x, y - 14, 0.5 + lv * 0.42);
    if (!calm) for (let i = 0; i < 2 + lv * 2; i++) fx.part(`ink_spark_${i % 2}`, q.x, y - 26, { w: 13, w2: 6, vx: R(-320, 320), vy: R(-320, 40), drag: 3, dur: 0.4, depth: 24, rot: R(0, 6), spin: R(-8, 8) });
  } else if (id === 'turtle') {                           // 踏地震波，水牆往前推
    ring(fx, v.ax, v.py, 200 + k * 110, 0xbfeaff); landDust(fx, v.ax + v.dir * 40, v.py, lv);
    for (let i = 0; i < lv; i++) sc.time.delayedCall(i * 80, () => { if (!sc.g.over) fx.boom(el, X((i - (lv - 1) / 2) * 130), y - (i % 2) * 24, 95 + lv * 22, i > 0); });
  } else if (id === 'deer') {                             // 角頂出去，地上竄出藤蔓，花葉往上飄（回血）
    fx.boom(el, q.x, y, 90 + k * 34); ring(fx, v.ax, v.py, 160 + k * 90, 0xd8ff9a, 0.6);
    if (!calm) for (let i = 0; i < 4 + lv * 3; i++) fx.part(`ink_leaf_${i % 2}`, v.ax + R(-70, 70), v.py - R(10, 120), { w: 22, w2: 12, vx: v.dir * R(40, 200), vy: -R(60, 190), drag: 1.2, gy: 60, dur: R(0.7, 1.1), depth: 12.6, rot: R(0, 6), spin: R(-5, 5), fadeAt: 0.8 });
  } else if (id === 'eagle') {                            // 俯衝撞上去，風刃往遠處捲
    fx.boom(el, q.x, y, 95 + k * 40);
    if (!calm) for (let i = 0; i < 3 + lv * 2; i++) fx.part('ink_curl', X(R(-60, 60)), y - R(0, 40), { w: 40 + lv * 12, w2: 70 + lv * 24, vx: R(-90, 90), vy: -R(260, 420), drag: 1.4, dur: R(0.4, 0.65), delay: i * 0.03, depth: 12.7, flip: i % 2, fadeAt: 0.6 });
  } else if (id === 'bear') {                             // 雙掌砸地，岩塊噴起來
    ring(fx, q.x, y + 10, 220 + k * 120, 0xffdf9a); rockImpact(fx, q.x, y, 130 + lv * 50, lv < 2 || calm);
    if (god) for (const d of [-150, 150]) sc.time.delayedCall(90, () => { if (!sc.g.over) fx.boom(el, X(d), y - 12, 130, true); });
  }
  if (lv > 1) sc._shake(70 + lv * 40, (id === 'bear' || id === 'turtle' ? 0.0022 : 0.0012) * lv);
}

// 登場與進化：法陣亮起 → 從天而降 → 落地震波。神獸多一段：全場變暗、光柱、名字
export function arriveFx(sc, v, id, lv, name) {
  const fx = sc.fx, w = 150 + lv * 95, t = TINT[id], god = lv === 3;
  fx.spr('summon_seal', v.x, v.y - 2, { w: w * 0.5, w2: w, dur: god ? 1.35 : 0.75, a0: 1, a1: 0, tint: t, depth: god ? 13.1 : 9.7, ease: 'out' });
  sfx.cast(EL[id]);
  if (god) {
    if (!sc._dim) sc._dim = sc.add.rectangle(360, 640, 900, 2600, 0x120a1c).setDepth(13).setAlpha(0);
    sc.tweens.killTweensOf(sc._dim);
    sc.tweens.add({ targets: sc._dim, alpha: 0.68, duration: 140, yoyo: true, hold: 820, onComplete: () => sc._dim.setAlpha(0) });
    fx.spr('glow', v.x, v.y - 280, { w: 220, w2: 90, h: 900, dur: 0.6, a0: 0.95, a1: 0, tint: t, add: true, depth: 13.05 });
    sc.hitstop = Math.max(sc.hitstop, 0.95);
    fx.text(360, 330, `${name}　降臨`, '#ffe9a8', 50);
  }
}
export function landFx(sc, v, id, lv) {
  const fx = sc.fx, y = Math.min(v.y, WALL_Y - 4);
  ring(fx, v.x, y, 140 + lv * 120, TINT[id], 0.5); landDust(fx, v.x, y, lv); poof(fx, v.x, y - 10, 40 + lv * 26);
  if (lv > 1) sc._shake(120 + lv * 70, 0.0022 * lv);
  if (lv === 3) { sfx.boss(); rays(fx, v.x, y - 110, 640, 0.9, 13.06); fx.spr('ground_ring', v.x, y, { w: 120, w2: 900, dur: 0.6, a0: 1, a1: 0, tint: TINT[id], depth: 13.07 }); }
}
// 神獸身上一直有的元素氣息
export function auraFx(fx, v, id, h) {
  if (fx.busy(0.4)) return;
  const key = { fox: 'ink_ember', turtle: 'ink_drop', deer: 'ink_leaf_1', tiger: 'ink_spark_1', eagle: 'ink_curl', bear: 'ink_ember' }[id];
  if (key) fx.part(key, v.px + R(-0.6, 0.6) * h, v.py - R(0.2, 0.9) * h, { w: id === 'eagle' ? 34 : 13, w2: 5, vx: R(-20, 20), vy: -R(30, 90), dur: R(0.5, 0.9), a: 0.9, fadeAt: 0.6, depth: 11.9, rot: id === 'eagle' ? 0 : R(0, 6), spin: id === 'eagle' ? 0 : R(-3, 3) });
}
