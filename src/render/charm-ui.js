// 簡單模式的三張大符咒（規則在 core/charms.js）：點一下就放，不用拖、不用瞄準；還沒好的蓋一層暗色往下退，中間寫還剩幾秒。
// 也負責放符咒時的大演出：火＝整排火牆，冰＝全場結冰，雷＝畫面一暗、粗雷劈下。電腦可以按 1、2、3
import { W, HERO_POS, WALL_Y, BOT, GROUND_Y, distY, PX_PER, charmTop } from './layout.js?v=18c21ca4';
import { CHARMS, charmReady, charmTier } from '../core/charms.js?v=18c21ca4';
import { useCharm } from '../core/game.js?v=18c21ca4';
import { EL_COLOR, EL_CSS } from '../data/spells.js?v=18c21ca4';
import { inkBoom, castSpread, throwCharm, rays } from './inkfx.js?v=18c21ca4';
import { FONT, fit } from './skin.js?v=18c21ca4';
import { sfx } from './audio.js?v=18c21ca4';
import { iceIcon } from './ice-icon.js?v=18c21ca4';

const FLY = 0.38;
export const CHARM_LAG = { fire: FLY + 0.12, ice: 0.3, bolt: 0.28 };      // 傷害數字要等特效到才跳（scene.js 用）
const CW = 232;

export class CharmUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    const T = (size, color, stroke) => scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b1c10', strokeThickness: stroke }).setOrigin(0.5).setResolution(2);
    this.cover = scene.add.graphics().setDepth(44);
    this.touch = scene.sys.game.device.input.touch;
    this.slots = CHARMS.map((c, i) => {
      const glow = scene.add.image(0, 0, 'card_glow').setDepth(39).setTint(EL_COLOR[c.el]), bg = scene.add.image(0, 0, `card_${c.el}_0`).setDepth(40).setInteractive({ useHandCursor: true });
      const icon = scene.add.image(0, 0, c.id === 'ice' ? iceIcon(scene) : `el_${c.el}`).setDepth(41), name = T(33, '#34241a', 0).setDepth(41).setText(c.name), sub = T(20, '#5a4634', 0).setDepth(41).setText(c.t);
      const num = T(74, '#ffffff', 10).setDepth(45), key = T(20, '#ffe9b8', 5).setDepth(45).setText(this.touch ? '' : String(i + 1)), tag = T(28, '#fff3a0', 7).setDepth(46);
      bg.on('pointerdown', () => this.press(i));
      return { c, glow, bg, icon, name, sub, num, key, tag, at: -1e9, readyAt: -1e9, was: true, tier: 0 };
    });
    this.onKey = (e) => { const i = ['1', '2', '3'].indexOf((e.code || '').replace(/^(Digit|Numpad)/, '')); if (i >= 0 && !e.repeat && !scene.picking && !scene.paused && scene.time.now - (scene.pickEnd || -1e9) > 300) this.press(i); };
    window.addEventListener('keydown', this.onKey);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', this.onKey));
    scene.events.once('destroy', () => window.removeEventListener('keydown', this.onKey));
  }

  press(i) {
    const s = this.slots[i], g = this.g, now = this.scene.time.now;
    if (g.over || g.pick || this.scene.paused) return;
    s.at = now;
    if (useCharm(g, s.c.id)) return;
    this.fx.text(W / 2 + (i - 1) * CW, charmTop(g.cfg.STUDY) - 34, charmReady(g, s.c.id) ? '場上還沒有怪' : `還要 ${Math.ceil(g.charms.cd[s.c.id])} 秒`, '#ffffff', 34);
  }

  // 答對一題：三張符咒一起跳一下，還在等的寫「快 4 秒」，看得懂答題幫到什麼
  cheer(ev) {
    const now = this.scene.time.now, y = charmTop(true) + 40;
    this.slots.forEach((s, i) => { s.readyAt = now; if (!ev.ids.includes(s.c.id)) return;
      const t = this.scene.add.text(W / 2 + (i - 1) * CW, y, `快 ${ev.cut} 秒！`, { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#b6ff7a', stroke: '#1d3a12', strokeThickness: 9 }).setOrigin(0.5).setDepth(47).setScale(0.5);      // 要在符咒卡（40～46）前面
      this.scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); this.scene.tweens.add({ targets: t, y: y - 26, alpha: 0, delay: 950, duration: 300, onComplete: () => t.destroy() }); });
  }

  ready(id) { const s = this.slots.find((x) => x.c.id === id); if (s) s.readyAt = this.scene.time.now; }

  sync() {
    const g = this.g, m = g.charms, now = this.scene.time.now, Y0 = charmTop(g.cfg.STUDY), h = Math.min(262, 1274 + BOT - Y0), k = Math.min(2.16, h / 116), cy = Y0 + (1274 + BOT - Y0) / 2, b = this.cover;
    b.clear();
    this.slots.forEach((s, i) => {
      const { c } = s, ok = charmReady(g, c.id), brk = !!g.charge && c.id === 'ice', x = W / 2 + (i - 1) * CW, press = Math.max(0, 1 - (now - s.at) / 150), pop = Math.max(0, 1 - (now - s.readyAt) / 320);
      const y = cy - (brk ? 10 * Math.abs(Math.sin(now / 110)) : 0) + press * 7, q = k * (1 - 0.05 * press + 0.12 * Math.sin(pop * Math.PI)), t = charmTier(g, c.id);
      if (s.tier !== t) { s.tier = t; s.bg.setTexture(`card_${c.el}_${t}`); s.readyAt = now; }
      s.bg.setPosition(x, y).setScale(q / 3); s.icon.setPosition(x, y - 21 * q).setScale(46 * q / s.icon.frame.height);
      fit(s.name.setPosition(x, y + 17 * q), 60 * q); fit(s.sub.setPosition(x, y + 36 * q), 58 * q);
      s.glow.setVisible(ok).setPosition(x, y).setScale(q * 0.5).setAlpha(brk ? 1 : 0.45 + 0.3 * Math.sin(now / 260 + i)).setTint(brk ? 0xff4a2a : EL_COLOR[c.el]);
      s.key.setPosition(x, y + 53 * q); s.num.setVisible(!ok).setPosition(x, y - 4 * q); s.tag.setVisible(brk).setPosition(x, y - 62 * q); if (brk) s.tag.setText('點我打斷！');
      if (!ok) {
        const r = Math.min(1, m.cd[c.id] / m.max[c.id]), H = 108 * q, top = y - 55 * q, n = String(Math.ceil(m.cd[c.id]));
        b.fillStyle(0x140a04, 0.42).fillRoundedRect(x - 36 * q, top, 72 * q, H, 8 * q).fillStyle(0x140a04, 0.42).fillRoundedRect(x - 36 * q, top, 72 * q, Math.max(18, H * r), 8 * q);
        if (s.num.text !== n) s.num.setText(n);
      }
      s.was = ok;
    });
  }
}

const tint = (s, color, a, ms, hold = 0) => { const r = s.add.rectangle(360, 640, 720, 4000, color, a).setDepth(88); s.tweens.add({ targets: r, alpha: 0, delay: hold, duration: ms, onComplete: () => r.destroy() }); };
const title = (s, text, color, el) => { const t = s.add.text(360, 400, text, { fontFamily: FONT, fontSize: '70px', fontStyle: '900', color, stroke: el, strokeThickness: 12 }).setOrigin(0.5).setDepth(87).setScale(0.4); s.tweens.add({ targets: t, scale: 1, duration: 150, ease: 'Back.easeOut' }); s.tweens.add({ targets: t, alpha: 0, y: 360, delay: 480, duration: 240, onComplete: () => t.destroy() }); };

// 回傳 true＝這個事件由這裡處理
export function charmEvent(s, ev, P, now) {
  const fx = s.fx, g = s.g;
  if (ev.type === 'charm_ready') { s.hand.ready(ev.id); return true; }
  if (ev.type === 'charm_all') { fx.text(360, 360, '連對 5 題！三張符咒馬上可以用', '#ffe36b', 32); sfx.level(); return true; }
  if (ev.type === 'star_burst') {                                         // 集滿五顆星：星星從天上砸到每隻怪身上
    tint(s, 0xfff1a8, 0.6, 420); title(s, '答題大招！', '#ffe36b', '#8a3a00'); s.hero.cast(now, true); sfx.level(); s._shake(420, 0.011);
    fx.text(360, 470, '三張符咒都好了！', '#ffffff', 36);
    ev.at.slice(0, 14).forEach(([x, id], i) => { const q = P(x, id), st = s.add.text(q.x + 160, q.y - 620, '★', { fontFamily: FONT, fontSize: '84px', color: '#ffd23f', stroke: '#8a4a00', strokeThickness: 8 }).setOrigin(0.5).setDepth(60);
      s.tweens.add({ targets: st, x: q.x, y: q.y - 20, rotation: 5, delay: i * 45, duration: 330, ease: 'Quad.easeIn', onComplete: () => { st.destroy(); inkBoom(fx, 'fire', q.x, q.y, 110, { lite: i > 3 }); rays(fx, q.x, q.y - 20, 240, 0.4, 24.5); if (i < 4) sfx.crit(); } }); });
    return true;
  }
  if (ev.type === 'quiz_ok') { s.hand.cheer(ev); return true; }
  if (ev.type !== 'charm') return false;
  s.hero.cast(now, true);
  const hx = s.heroX ?? HERO_POS.x, hy = HERO_POS.y - 50;
  if (ev.id === 'fire') {
    sfx.cast('fire');
    for (const [n, x] of ev.at.entries()) {
      const y = Math.max(GROUND_Y + 60, Math.min(WALL_Y - 60, distY(x))), ry = ev.r * PX_PER * 0.8;
      throwCharm(fx, 'fire', hx, hy, 360, y, FLY, () => {
        if (!n) { tint(s, 0xff6a1a, 0.3, 380); title(s, '火符！', '#ffd23f', '#7a1f0f'); s.hitstop = Math.max(s.hitstop, 0.08); }
        s._shake(320, 0.009); fx.glow(360, y, 640, 0xff8a2a, 0.45, 0.9, 25); sfx.crit();
        castSpread(fx, 'fire', 360, y - ry * 0.55, ry * 0.7, { lite: true, delay: 0.08 }); castSpread(fx, 'fire', 360, y + ry * 0.35, ry); 
      });
    }
  } else if (ev.id === 'ice') {
    sfx.cast('water');
    s.time.delayedCall(200, () => {
      tint(s, 0xbfeaff, 0.6, 420); title(s, '全場凍住！', '#e6fbff', '#1d5f96'); s._shake(240, 0.006); s.hitstop = Math.max(s.hitstop, 0.1); sfx.react();
      const on = g.enemies.filter((e) => !e.dead).slice(0, 9);
      on.forEach((e, i) => { const q = P(e.x, e.id); inkBoom(fx, 'ice', q.x, q.y, e.def.size > 40 ? 150 : 96, { lite: i > 3 }); });
      const secs = 2.6, frost = s.add.rectangle(360, (GROUND_Y + WALL_Y) / 2, 720, WALL_Y - GROUND_Y + 60, 0x9fdcff, 0.3).setDepth(4.9);      // 地面泛一層冰藍，凍住多久就留多久
      s.tweens.add({ targets: frost, alpha: 0, delay: secs * 700, duration: 500, onComplete: () => frost.destroy() });
    });
  } else {
    const d = s.add.rectangle(360, 640, 720, 4000, 0x0e0820, 0.55).setDepth(10.5);
    s.tweens.add({ targets: d, alpha: 0, delay: 420, duration: 300, onComplete: () => d.destroy() });
    s.time.delayedCall(190, () => {
      tint(s, 0xe6ccff, 0.5, 200); title(s, '雷符！', '#f0d9ff', '#4a1d86'); s._shake(300, 0.011); s.hitstop = Math.max(s.hitstop, 0.1); sfx.cast('thunder'); sfx.crit();
      ev.at.forEach(([x, id]) => {
        const q = P(x, id);
        for (let k = 0; k < 2; k++) s.time.delayedCall(k * 110, () => fx.bolt(q.x + (Math.random() - 0.5) * 120, -40, q.x, q.y - 10, 3));
        fx.boom('thunder', q.x, q.y - 10, 190); rays(fx, q.x, q.y - 40, 420, 0.5, 24.5); fx.glow(q.x, q.y - 30, 300, 0xc78bff, 0.4, 1, 25);
      });
    });
  }
  return true;
}
