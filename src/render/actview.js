// 親手守牆的畫面（規則在 core/field.js）：主角正前方的攻擊帶、飛行中的箭與法球、落在城牆後面的珠子、紅色危險區、
// 怪在啃牆的警示、五行大招按鈕。全部用物件池與一張畫布，遊戲中途不建新物件。
import { distY, HERO_POS, WALL_Y } from './layout.js?v=ce26e547';
import { ACT } from '../core/field.js?v=ce26e547';
import { useUlt } from '../core/game.js?v=ce26e547';
import { EL_COLOR, ELEMENTS } from '../data/spells.js?v=ce26e547';
import { CFG } from '../core/config.js?v=ce26e547';
import { makeBtn } from './skin.js?v=ce26e547';
import { inkBoom, rays } from './inkfx.js?v=ce26e547';
import { markOn, markDone, marksOf } from '../core/marks.js?v=ce26e547';
import { big } from './bossfx.js?v=ce26e547';
import { sfx } from './audio.js?v=ce26e547';

const INK = '#34241a', FLOOR = 40, BALL = 12;                          // 珠子落地的高度：主角腳邊往上一點
const mk = (sc, key, w, h, k, draw) => { if (sc.textures.exists(key)) return; const c = sc.textures.createCanvas(key, w * k, h * k), x = c.getContext(); x.scale(k, k); x.lineJoin = x.lineCap = 'round'; draw(x, w, h); c.refresh(); };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

function buildTextures(sc) {
  // 箭：箭頭朝上，墨線木桿、紅尾羽；穿透箭是金色
  for (const [key, head, feather] of [['act_arrow', '#eef2f5', '#d8452f'], ['act_arrow_gold', '#ffe27a', '#ff9a2a']]) mk(sc, key, 26, 78, 2, (x) => {
    x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.moveTo(13, 18); x.lineTo(13, 70); x.stroke(); x.strokeStyle = '#c08a4c'; x.lineWidth = 3.4; x.stroke();
    x.beginPath(); x.moveTo(13, 2); x.lineTo(23, 24); x.lineTo(13, 19); x.lineTo(3, 24); x.closePath(); x.fillStyle = head; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(13, 54); x.lineTo(13 + s * 9, 62); x.lineTo(13 + s * 9, 76); x.lineTo(13, 69); x.closePath(); x.fillStyle = feather; x.fill(); x.lineWidth = 2; x.stroke(); }
  });
  // 元素法球：墨線圓球、亮核心、往下拖的尾巴
  for (const el of ELEMENTS) mk(sc, `act_orb_${el}`, 52, 96, 2, (x) => {
    const c = hex(EL_COLOR[el]);
    x.beginPath(); x.moveTo(6, 28); x.quadraticCurveTo(12, 66, 26, 94); x.quadraticCurveTo(40, 66, 46, 28); x.closePath(); let g = x.createLinearGradient(0, 28, 0, 94); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill();
    x.beginPath(); x.arc(26, 26, 20, 0, 7); g = x.createRadialGradient(20, 18, 2, 26, 26, 21); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff6d8'); g.addColorStop(0.62, c); g.addColorStop(1, c); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
  });
  // 珠子三種：藍（補牌）、火（連射）、心（回血）
  const ball = (key, c0, c1, sign) => mk(sc, key, 56, 56, 2, (x) => {
    x.beginPath(); x.arc(28, 28, 21, 0, 7); const g = x.createRadialGradient(20, 18, 2, 28, 28, 22); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = 3.4; x.stroke();
    sign(x); x.beginPath(); x.ellipse(19, 16, 5, 3, -0.7, 0, 7); x.fillStyle = 'rgba(255,255,255,.95)'; x.fill();
  });
  ball('act_pearl', '#9fe4ff', '#2a86d6', (x) => { x.fillStyle = '#fff7e0'; x.strokeStyle = INK; x.lineWidth = 2.2; x.beginPath(); x.roundRect(21, 19, 14, 19, 3); x.fill(); x.stroke(); });
  ball('act_rage', '#ffe07a', '#e8451c', (x) => { x.beginPath(); x.moveTo(29, 14); x.bezierCurveTo(30, 22, 40, 26, 38, 35); x.bezierCurveTo(36, 43, 20, 43, 18, 35); x.bezierCurveTo(17, 28, 25, 26, 29, 14); x.fillStyle = '#fff0b0'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); });
  ball('act_heart', '#ffc0c8', '#e0405a', (x) => { x.beginPath(); x.moveTo(28, 40); x.bezierCurveTo(10, 28, 18, 14, 28, 22); x.bezierCurveTo(38, 14, 46, 28, 28, 40); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); });
  // 落石預警：地上一圈手繪紅墨圈加斜線筆觸；填滿的那層另外一張，從中間長到跟外圈一樣大就是落地
  mk(sc, 'act_zone', 200, 92, 2, (x) => {
    x.save(); x.beginPath(); x.ellipse(100, 46, 88, 36, 0, 0, 7); x.fillStyle = 'rgba(196,40,22,.34)'; x.fill(); x.clip();
    x.strokeStyle = 'rgba(150,24,12,.55)'; x.lineWidth = 5; for (let i = -2; i < 14; i++) { x.beginPath(); x.moveTo(i * 18, 90); x.lineTo(i * 18 + 46 + (i % 3) * 5, 2); x.stroke(); } x.restore();
    for (const [w, c] of [[11, INK], [6, '#e8412a']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, k = 1 + 0.025 * Math.sin(a * 5) + 0.018 * Math.sin(a * 11 + 1); x[i ? 'lineTo' : 'moveTo'](100 + Math.cos(a) * 88 * k, 46 + Math.sin(a) * 36 * k); } x.closePath(); x.stroke(); }
  });
  mk(sc, 'act_zone_in', 200, 92, 2, (x) => { const g = x.createRadialGradient(100, 46, 10, 100, 46, 92); g.addColorStop(0, 'rgba(60,14,8,.85)'); g.addColorStop(0.7, 'rgba(150,26,12,.7)'); g.addColorStop(1, 'rgba(220,60,30,.55)'); x.fillStyle = g; x.beginPath(); x.ellipse(100, 46, 88, 36, 0, 0, 7); x.fill(); });
  mk(sc, 'act_lane', 100, 256, 1, (x) => { const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,.05)'); x.fillStyle = g; x.fillRect(0, 0, 100, 256); x.fillStyle = 'rgba(255,250,225,.55)'; x.fillRect(0, 0, 3, 256); x.fillRect(97, 0, 3, 256); });
}

export class ActView {
  constructor(scene, g) {
    this.sc = scene; this.g = g; buildTextures(scene);
    this.lane = scene.add.image(360, HERO_POS.y - 60, 'act_lane').setOrigin(0.5, 1).setDepth(6);
    this.gr = scene.add.graphics().setDepth(9.8);
    this.zoneA = [0, 1, 2, 3, 4].map(() => scene.add.image(0, 0, 'act_zone').setDepth(13.4).setVisible(false));
    this.zoneB = [0, 1, 2, 3, 4].map(() => scene.add.image(0, 0, 'act_zone_in').setDepth(9.8).setVisible(false));
    this.marks = [0, 1, 2, 3, 4].map(() => scene.add.text(0, 0, '！', { fontFamily: '"Noto Sans TC", sans-serif', fontSize: '58px', fontStyle: '900', color: '#fff3dc', stroke: '#8c1408', strokeThickness: 9 }).setOrigin(0.5).setDepth(13).setVisible(false));
    this.rocks = [0, 1, 2, 3, 4].map(() => scene.add.image(0, 0, scene.textures.exists('toon_boulder') ? 'toon_boulder' : 'act_rage').setDepth(26).setVisible(false));
    this.shots = []; this.balls = [];
    this.btn = makeBtn(scene, { x: 552, y: 1026, w: 300, h: 56, color: 'red', size: 28, text: '放五行大招！', onDown: () => useUlt(g) }).show(false);
    this.rage = scene.add.image(0, 0, 'glow').setTint(0xff7a2a).setBlendMode(Phaser.BlendModes.ADD).setDepth(9.9).setVisible(false);
  }
  _pool(list, i, depth) { return list[i] || (list[i] = this.sc.add.image(0, 0, 'act_pearl').setDepth(depth)); }
  floor() { return HERO_POS.y + FLOOR; }

  // 印記：做到次數的那一刻講一聲（不能失手的那種結算才算）
  tellMarks(g) {
    if (!markOn(g) || g.over) return;
    if (!this.mk) this.mk = marksOf(g.stage).filter((m) => m.n);
    const m = this.mk.find((q) => markDone(g, q)); if (!m) return;
    this.mk = this.mk.filter((q) => q !== m); this.sc.fx.text(360, 385, `◆ 印記達成：${m.name}`, '#ffd23f', 34); sfx.level();
  }

  sync(now, x) {
    this.tellMarks(this.g);
    const g = this.g, f = g.f, gr = this.gr, H = ACT.HERO[g.who], y1 = HERO_POS.y + 74, y0 = WALL_Y + 34;
    // 攻擊帶：有怪在裡面就亮一點，看得出「站這裡打得到」
    const hot = g.enemies.some((e) => !e.dead && Math.abs(e.lx - x) < H.r + e.def.size * 0.72 && e.x < g.cfg.ENTER_X);
    this.la = (this.la || 0) + ((g.over ? 0 : hot ? 0.62 : 0.26) - (this.la || 0)) * 0.12;
    this.lane.setPosition(x, WALL_Y + 6).setDisplaySize(H.r * 2 + 34, WALL_Y - 160).setAlpha(this.la);
    // 飛行中的箭與法球
    let n = 0; const m = this.sc.hero.muzzle(), a = this.sc.alpha ?? 1;
    for (const s of g.shots) {
      const im = this._pool(this.shots, n++, 15), d = s.d - s.v * CFG.STEP * (1 - a), k = Math.min(1, (d - CFG.HERO_X) / 150), y = m.y + (distY(d) - 10 - m.y) * k, key = s.el ? `act_orb_${s.el}` : s.still || s.big ? 'act_arrow_gold' : 'act_arrow';
      if (im.texture.key !== key) im.setTexture(key);
      im.setVisible(true).setPosition(s.x, y).setScale((s.el ? (g.who === 'mage' ? 0.5 : 0.4) * (s.still ? 1.2 : 1) : s.big ? 1.7 : 0.62)).setAlpha(s.shade ? 0.55 : 1).setRotation(s.vx ? Math.atan2(s.vx, s.v * 0.52) : 0);
    }
    for (; n < this.shots.length; n++) this.shots[n].setVisible(false);
    // 珠子：從怪身上彈出來，落在城牆後面；快消失時閃爍
    n = 0;
    for (const p of g.pearls) {
      const im = this._pool(this.balls, n++, 9.95), k = Math.min(1, (g.t - p.t0) / (p.land - p.t0)), ys = distY(p.d) - 20, left = p.until - g.t, key = `act_${p.kind}`;
      if (im.texture.key !== key) im.setTexture(key);
      const y = ys + ((HERO_POS.y + BALL) - ys) * k - Math.sin(Math.PI * k) * 130 + (k >= 1 ? -Math.abs(Math.sin((g.t - p.land) * 4 + p.id)) * 9 : 0), big = p.kind === 'pearl' ? 0.74 : p.save ? 1.15 : 0.86;
      im.setVisible(k < 1 || left > 1.3 || Math.sin(now / 45) > -0.2).setPosition(p.from + (p.x - p.from) * k, y).setScale(big);
      if (k >= 1) this.sc.air.shade(p.x, (HERO_POS.y + BALL) + 20, 46, 0.9);
    }
    for (; n < this.balls.length; n++) this.balls[n].setVisible(false);
    // 紅色危險區：從中間往外填滿，填滿的那一刻砸下來
    gr.clear();
    // 要跑去哪：腳邊一排小箭頭指向目的地，看得出「有吃到指令」
    const gap = f.to - x, dir = Math.sign(gap); if (Math.abs(gap) > 26 && !g.over && !g.autoCast) for (let i = 0; i < 3; i++) { const ax = x + dir * (44 + i * 20 + (now / 22) % 20), ay = this.floor() + 14; if (Math.abs(ax - x) < Math.abs(gap) + 40) gr.lineStyle(6, 0x34241a, 0.85).beginPath().moveTo(ax - dir * 6, ay - 9).lineTo(ax + dir * 4, ay).lineTo(ax - dir * 6, ay + 9).strokePath(); }
    this.marks.forEach((t) => t.setVisible(false)); for (const l of [this.rocks, this.zoneA, this.zoneB]) l.forEach((r) => r.setVisible(false));
    g.dangers.slice(0, 5).forEach((z, i) => {
      const k = Math.min(1, (g.t - z.t0) / (z.at - z.t0)), w = z.w, pulse = 0.5 + 0.5 * Math.sin(now / (90 - 50 * k)), cx = z.x;
      this.zoneA[i].setVisible(true).setPosition(cx, y1 - 22).setDisplaySize(w * 1.12, 84).setAlpha(0.62 + 0.3 * pulse);
      this.zoneB[i].setVisible(true).setPosition(cx, y1 - 22).setDisplaySize(w * 1.12 * k, 84 * k);
      this.marks[i].setVisible(true).setPosition(cx, y0 - 8).setScale(1 + 0.12 * pulse);
      const t = Math.max(0, (k - 0.25) / 0.75), ys = distY(z.d) - 90;
      if (t > 0) this.rocks[i].setVisible(true).setPosition(z.from + (cx - z.from) * t, ys + (y1 - 60 - ys) * t - Math.sin(Math.PI * t) * 230).setDisplaySize(84, 84).setRotation(g.t * 7);
    });
    // 怪在啃牆：那一段城牆亮紅光，越快要扣血越亮
    for (const e of g.enemies) if (!e.dead && e.x <= e.stop + 2 && e.atkT < 1.2 && !(e.def.atkEvery >= 50)) gr.fillStyle(0xff2a12, 0.1 + 0.3 * (1 - Math.max(0, e.atkT) / 1.2)).fillEllipse(e.lx, WALL_Y + 12, 96, 34);
    // 啃牆倒數：每一段牆上最快要扣血的那隻，頭上一個慢慢填滿的小圓，填滿就扣血
    const bite = {}; for (const e of g.enemies) if (!e.dead && e.x <= e.stop + 2 && !e.def.boss && !(e.stun > g.t || e.freeze > g.t)) { const k = Math.floor(e.lx / 120); if (!bite[k] || e.atkT < bite[k].atkT) bite[k] = e; }
    const worst = Object.values(bite).sort((a, b) => a.atkT - b.atkT).slice(0, 3);
    if (worst[0] && g.stage <= 2 && (this.tipN | 0) < 3 && g.t > (this.tipAt || 0)) { this.tipN = (this.tipN | 0) + 1; this.tipAt = g.t + 9; this.sc.fx.text(Math.max(170, Math.min(550, worst[0].lx)), WALL_Y - 118, '圓圈滿了就扣血，快打！', '#ffd9a0', 30); }
    for (const e of worst) { const k = 1 - Math.min(1, Math.max(0, e.atkT) / 2), y = WALL_Y - 74; gr.fillStyle(0x2b1208, 0.8).fillCircle(e.lx, y, 23).fillStyle(k > 0.6 ? 0xff3a1c : 0xffb03a, 1).slice(e.lx, y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, k)).fillPath(); }
    const ready = !!g.ultReady && !g.over; this.btn.show(ready); if (ready) this.btn.box.setScale(1 + 0.035 * Math.sin(now / 110));
    const r = f.rage > g.t; this.rage.setVisible(r); if (r) this.rage.setPosition(x, HERO_POS.y + 10).setDisplaySize(230, 260).setAlpha(0.55 + 0.2 * Math.sin(now / 60));
  }

  event(ev, P, now) {
    const sc = this.sc, fx = sc.fx, y = this.floor();
    switch (ev.type) {
      case 'fire': sc.hero.shoot(now); if (now - (this.sndAt || 0) > 230) { this.sndAt = now; if (this.g.who === 'archer') sfx.shoot(2); else sfx.cast(this.g.shots.length ? this.g.shots[this.g.shots.length - 1].el : 'wind'); } return true;
      case 'spark': { const q = P(ev.x, ev.id); if (!fx.busy(0.5)) fx.spr('fx_hit', ev.lx, q.y - 26, { w: 14, w2: 40, dur: 0.12, a0: 0.9, a1: 0, rot: Math.random() * 6, depth: 27 }); return true; }
      case 'pop': if (!fx.busy(0.6)) inkBoom(fx, ev.el, ev.lx, distY(ev.x), Math.min(150, ev.r * 1.25), { lite: true }); return true;
      case 'grab': {
        const [txt, c] = { pearl: ['補牌', 0x7fd4ff], rage: ['連射！', 0xff9a3a], heart: ['回血', 0xff8a9a] }[ev.kind];
        fx.glow(ev.lx, y, 130, c, 0.28, 0.9, 25); fx.burst(ev.lx, y, c, 7);
        if (ev.kind === 'pearl') { fx.spr('act_pearl', ev.lx, y, { x2: 180, y2: 1027, w: 26, w2: 16, dur: 0.32, a1: 0.9, ease: 'in', depth: 57 }); fx.text(ev.lx, y - 100, txt, '#a8e4ff', 28); sfx.right(); } else { fx.text(ev.lx, y - 110, txt, ev.kind === 'rage' ? '#ffc23a' : '#ffb0b8', 32); sfx.level(); }
        return true;
      }
      case 'danger': sfx.wrong(); return true;
      case 'danger_hit': case 'danger_miss': {
        const hit = ev.type === 'danger_hit', yy = HERO_POS.y + 50;
        fx.flip('earth', ev.lx, yy + 8, 190, { free: true, dur: 0.6, depth: 12.4 });
        for (let i = 0; i < 6; i++) fx.part(`rock_chunk_${i % 5}`, ev.lx + (Math.random() - 0.5) * 90, yy - 20, { w: 20, w2: 12, vx: (Math.random() - 0.5) * 420, vy: -200 - Math.random() * 240, gy: 1100, dur: 0.7, spin: 8 });
        sc._shake(hit ? 260 : 120, hit ? 0.009 : 0.004); sfx.hit('boss');
        if (hit) { sc.hitstop = Math.max(sc.hitstop, 0.07); fx.text(ev.lx, yy - 150, '被砸中！', '#ff8a7a', 34); }
        return true;
      }
      case 'flank': fx.text(ev.lx, WALL_Y - 40, ev.big ? '大怪衝著你來了！' : '小怪從另一側來了！', '#ffb23a', 28); return true;
      case 'dodge':
        if (!ev.close) { fx.text(ev.lx, HERO_POS.y - 110, '閃開！', '#9ff0ff', 44); sfx.merge(); return true; }
        big(sc, '完美閃開！', '#9ff0ff', WALL_Y - 60, 62); fx.text(ev.lx, HERO_POS.y - 96, '補一張牌', '#fff3d6', 32); rays(fx, ev.lx, HERO_POS.y, 300, 0.7, 12.3); sfx.crit(); return true;
      case 'ult_ready': fx.text(360, HERO_POS.y - 130, '五行大招準備好了！', '#ffd23f', 38); fx.glow(552, 1026, 420, 0xffd23f, 0.5, 0.9, 58); sfx.level(); return true;
      default: return false;
    }
  }
}
