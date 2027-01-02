// 簡單模式的三張大符咒（規則在 core/charms.js）：點一下就放，不用拖、不用瞄準；還沒好的蓋一層暗色往下退，中間寫還剩幾秒。
// 也負責放符咒時的大演出：火＝整排火牆，冰＝全場結冰，雷＝畫面一暗、粗雷劈下。電腦可以按 1、2、3
import { W, HERO_POS, WALL_Y, BOT, GROUND_Y, distY, PX_PER, charmTop } from './layout.js?v=9e013b1a';
import { CHARMS, charmReady, charmWanted, charmTier } from '../core/charms.js?v=9e013b1a';
import { useCharm } from '../core/game.js?v=9e013b1a';
import { EL_COLOR, EL_CSS } from '../data/spells.js?v=9e013b1a';
import { inkBoom, castSpread, throwCharm, rays } from './inkfx.js?v=9e013b1a';
import { FONT, fit } from './skin.js?v=9e013b1a';
import { sfx } from './audio.js?v=9e013b1a';
import { iceIcon } from './ice-icon.js?v=9e013b1a';
import { T } from '../i18n/index.js?v=9e013b1a';

const FLY = 0.38;
export const CHARM_LAG = { fire: FLY + 0.12, ice: 0.3, bolt: 0.28 };      // 傷害數字要等特效到才跳（scene.js 用）
const CW = 232;

// 會打斷 Boss 了沒：成功過一次就記著，以後任何關都不再寫「點我打斷」（2027-01-02 Muse 第 22 輪：換一關又出現）。測試用的全新進度只記在這一頁
let broke = false; const LS_BRK = 'shadow-td-broke', fresh = typeof location !== 'undefined' && /[?&]new=1/.test(location.search);
try { broke = !fresh && localStorage.getItem(LS_BRK) === '1'; } catch (e) { /* 讀不到就再教一次 */ }
export function knowsBreak(g) { if (g.breaks && !broke) { broke = true; if (!fresh) try { localStorage.setItem(LS_BRK, '1'); } catch (e) { /* 這次有效 */ } } return broke; }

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
      return { c, glow, bg, icon, name, sub, num, key, tag, at: -1e9, readyAt: -1e9, was: true, tier: 0 };
    });
    this.onKey = (e) => { const i = ['1', '2', '3'].indexOf((e.code || '').replace(/^(Digit|Numpad)/, '')); if (i >= 0 && !e.repeat && !scene.picking && !scene.paused && scene.time.now - (scene.pickEnd || -1e9) > 300) this.press(i); };
    window.addEventListener('keydown', this.onKey);
    // 點符咒直接聽瀏覽器的觸控（2027-01-02 Steve：手機點不到符咒），不靠引擎判斷：整格都點得到，別的手指碰著螢幕、網址列縮放也不影響
    this.onTouch = (e) => {
      if (e.button || game.over || game.pick || scene.paused || scene.picking || !scene.game || (e.target.closest && e.target.closest('button, a, input, #ui.show, #pickui.show, #loading.show'))) return;
      const id = this.slotAt(e.clientX, e.clientY, game.cfg.STUDY ? 18 : 0); if (id) this.press(CHARMS.findIndex((c) => c.id === id));      // 答題模式：最上緣一小條緊貼答案鈕，不算
    };
    window.addEventListener('pointerdown', this.onTouch, true);
    const off = () => { window.removeEventListener('keydown', this.onKey); window.removeEventListener('pointerdown', this.onTouch, true); };
    scene.events.once('shutdown', off); scene.events.once('destroy', off);
  }

  press(i) {
    const s = this.slots[i], g = this.g, now = this.scene.time.now;
    if (g.over || g.pick || this.scene.paused) return;
    s.at = now;
    if (useCharm(g, s.c.id)) return;
    sfx.click(); const wait = charmReady(g, s.c.id) ? 0 : g.charms.cd[s.c.id];
    if (wait <= 3) { (this.pend ||= new Map()).set(s.c.id, now + 8000); this.fx.text(W / 2 + (i - 1) * CW, charmTop(g.cfg.STUDY) + (g.cfg.STUDY ? 46 : -34), wait ? '好了就放！' : '怪一來就放！', '#ffffff', 34); return; }      // 場上沒怪、或再 3 秒內就好：記著，時間到就放，點了一定有用，不叫玩家再點一次
    this.fx.text(W / 2 + (i - 1) * CW, charmTop(g.cfg.STUDY) + (g.cfg.STUDY ? 46 : -34), `還要 ${Math.ceil(wait)} 秒`, '#ffffff', 34);
  }

  // 螢幕上這一點是哪張符咒（三選一剛跳出來時，把玩家本來要點的那一下留著）
  slotAt(cx, cy, skip = 0) {
    const r = this.scene.game.canvas.getBoundingClientRect(), k = r.width / 720, x = (cx - r.left) / k, y = (cy - r.top) / k + this.scene.cameras.main.scrollY, Y0 = charmTop(this.g.cfg.STUDY);
    return y < Y0 + skip || y > 1300 + BOT || x < 0 || x > W ? null : (this.slots.find((s, i) => Math.abs(x - (W / 2 + (i - 1) * CW)) < CW / 2) || {}).c?.id ?? null;
  }

  // 答對一題：三張符咒一起跳一下，還在等的寫「快 4 秒」，看得懂答題幫到什麼
  cheer(ev) {
    const now = this.scene.time.now, y = charmTop(this.g.cfg.STUDY) + 40;
    this.slots.forEach((s, i) => { s.readyAt = now; if (!ev.ids.includes(s.c.id)) return; s.cheerTill = now + 1250;
      const t = this.scene.add.text(W / 2 + (i - 1) * CW, y, s.c.id === ev.now ? '好了！' : `快 ${ev.cut} 秒！`, { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#b6ff7a', stroke: '#1d3a12', strokeThickness: 9 }).setOrigin(0.5).setDepth(47).setScale(0.5);      // 要在符咒卡（40～46）前面
      this.scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); this.scene.tweens.add({ targets: t, y: y - 26, alpha: 0, delay: 950, duration: 300, onComplete: () => t.destroy() }); });
  }

  ready(id) { const s = this.slots.find((x) => x.c.id === id); if (s) s.readyAt = this.scene.time.now; }

  sync() {
    const g = this.g, m = g.charms, now = this.scene.time.now, Y0 = charmTop(g.cfg.STUDY), h = Math.min(262, 1274 + BOT - Y0), k = Math.min(2.16, h / 116), cy = Y0 + (1274 + BOT - Y0) / 2, b = this.cover;
    b.clear(); if (this.pend) for (const [id, till] of this.pend) if (now > till || useCharm(g, id)) this.pend.delete(id);
    this.slots.forEach((s, i) => {
      const { c } = s, ok = charmReady(g, c.id), want = ok && charmWanted(g, c.id), brk = (!!g.charge && c.id === 'ice' && ok) || want, x = W / 2 + (i - 1) * CW, press = Math.max(0, 1 - (now - s.at) / 150), pop = Math.max(0, 1 - (now - s.readyAt) / 320);
      const y = cy - (brk ? 10 * Math.abs(Math.sin(now / 110)) : 0) + press * 7, q = k * (1 - 0.05 * press + 0.12 * Math.sin(pop * Math.PI)), t = charmTier(g, c.id);
      if (s.tier !== t) { s.tier = t; s.bg.setTexture(`card_${c.el}_${t}`); s.readyAt = now; }
      s.bg.setPosition(x, y).setScale(q / 3); s.icon.setPosition(x, y - 21 * q).setScale(46 * q / s.icon.frame.height);
      fit(s.name.setPosition(x, y + 17 * q), 60 * q); fit(s.sub.setPosition(x, y + 36 * q), 58 * q);
      s.glow.setVisible(ok).setPosition(x, y).setScale(q * 0.5).setAlpha(brk ? 1 : 0.45 + 0.3 * Math.sin(now / 260 + i)).setTint(brk ? 0xff4a2a : EL_COLOR[c.el]);
      s.key.setPosition(x, y + 53 * q); s.num.setVisible(!ok).setPosition(x, y - 4 * q); s.sub.setVisible(!(s.tag.visible && this.g.cfg.STUDY)); s.tag.setVisible(!(s.cheerTill > now) && (want || (brk && !knowsBreak(g) && (g.stage <= 2 || !!g.cfg.STUDY)))).setPosition(x, y + (this.g.cfg.STUDY ? 32 : -62) * q); if (brk) s.tag.setText(g.charge && c.id === 'ice' ? '點我打斷！' : '點我破殼！');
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

// 技能名稱一個字一個字從天上掉下來、彈一下（2027-01-02 Steve：集滿星星不要喊大招，要掉技能名稱）
function fallName(s, name, ms) {
  const cs = [...T(name)], w = Math.min(128, 640 / cs.length);
  cs.forEach((c, i) => { const t = s.add.text(360 + (i - (cs.length - 1) / 2) * w, -160, c, { fontFamily: FONT, fontSize: Math.min(126, w * 1.05) + 'px', fontStyle: '900', color: '#ffe36b', stroke: '#8a3a00', strokeThickness: 16 }).setOrigin(0.5).setDepth(89).setRotation(i % 2 ? 0.3 : -0.3);
    s.tweens.add({ targets: t, y: 410, rotation: 0, delay: i * 90, duration: Math.max(260, ms - 200), ease: 'Bounce.easeOut' }); s.tweens.add({ targets: t, alpha: 0, scale: 1.25, delay: ms + 850 + i * 40, duration: 260, onComplete: () => t.destroy() }); });
}
// 星星砸到地上碎成幾顆小星星彈開（跟火符分得出來，不用火焰）
function starPop(s, x, y, k) {
  s.fx.glow(x, y, 300 * k, 0xffd23f, 0.7, 0.35, 25);
  for (let j = 0; j < 5; j++) { const a = -0.4 - j * 0.58, d = 90 * k + (j % 2) * 40, p = s.add.text(x, y, '★', { fontFamily: FONT, fontSize: '40px', color: '#ffe36b', stroke: '#8a4a00', strokeThickness: 6 }).setOrigin(0.5).setDepth(61).setScale(k);
    s.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, rotation: a * 2, scale: 0.2, duration: 460, ease: 'Quad.easeOut', onComplete: () => p.destroy() }); }
}
// 回傳 true＝這個事件由這裡處理
export function charmEvent(s, ev, P, now) {
  const fx = s.fx, g = s.g;
  if (ev.type === 'charm_ready') { s.hand.ready(ev.id); return true; }
  if (ev.type === 'charm_all') { fx.text(360, 360, '連對 5 題！三張符咒馬上可以用', '#ffe36b', 32); sfx.level(); return true; }
  if (ev.type === 'star_burst') {                                         // 集滿五顆星：星星從天上砸到每隻怪身上
    tint(s, 0xfff1a8, 0.6, 420); fallName(s, '流星雨！', ev.secs * 1000); s.hero.cast(now, true); sfx.level(); s._shake(420, 0.011);
    for (let i = 0; i < 18; i++) {                                         // 星星雨：散在整片場地，跟規則同一刻落地
      const x = 60 + (i * 233) % 600, y = GROUND_Y + 60 + (i * 149) % (WALL_Y - GROUND_Y - 140), wait = (i % 6) * 45, k = 0.6 + (i % 4) * 0.2, st = s.add.text(x + 190, y - 900, '★', { fontFamily: FONT, fontSize: '92px', color: '#ffd23f', stroke: '#8a4a00', strokeThickness: 9 }).setOrigin(0.5).setDepth(60).setScale(k);
      s.tweens.add({ targets: st, x, y, rotation: 6, delay: wait, duration: Math.max(120, ev.secs * 1000 - wait), ease: 'Quad.easeIn', onComplete: () => { st.destroy(); if (i % 2 === 0) starPop(s, x, y, k); } });
    }
    return true;
  }
  if (ev.type === 'star_land') {
    tint(s, 0xffffff, 0.5, 260); s.hitstop = Math.max(s.hitstop, 0.12); s._shake(520, 0.016); sfx.crit();
    ev.at.slice(0, 14).forEach(([x, id], i) => { const q = P(x, id); rays(fx, q.x, q.y - 20, 260, 0.5, 24.5); if (i < 6) starPop(s, q.x, q.y - 20, 1); });
    return true;
  }
  if (ev.type === 'quiz_ok') { s.hand.cheer(ev); return true; }
  if (ev.type === 'shell_hold') { s.foes.weak.hold(ev.at.map((a) => a[1]), now); s.bigTill = now + 1500; const t = s.add.text(360, 300, `殼還在！要點${CHARMS.find((c) => c.id === ev.need).name}！`, { fontFamily: FONT, fontSize: '48px', fontStyle: '900', color: '#cfe6ff', stroke: '#16283a', strokeThickness: 10 }).setOrigin(0.5).setDepth(88).setScale(0.6); s.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); s.tweens.add({ targets: t, alpha: 0, delay: 1250, duration: 250, onComplete: () => t.destroy() }); /* 放在爆炸上面、停 1.25 秒，點錯了一定看得到 */ sfx.hit('shell'); return true; }
  if (ev.type === 'combo_ready') { s.hand.cheer({ ids: [ev.id], now: ev.id, cut: 0 }); return true; }
  if (ev.type === 'crack') { s.foes.weak.pop(ev.id, ev.at.map((a) => a[1]), now + (ev.id === 'fire' ? 320 : 200)); s.slowTill = Math.max(s.slowTill || 0, now + 450); ev.at.slice(0, 12).forEach(([x, id]) => s.time.delayedCall(ev.id === 'fire' ? 320 : 200, () => { const q = P(x, id); fx.burst(q.x, q.y - 40, 0xffffff, 9); fx.hit(q.x, q.y - 30); })); s.bigTill = s.time.now + 900; fx.text(360, 390, `破殼 x${ev.at.length}！`, '#ffd23f', 44); sfx.react(); return true; }
  if (ev.type !== 'charm') return false;
  s.hero.cast(now, true);
  const hx = s.heroX ?? HERO_POS.x, hy = HERO_POS.y - 50;
  if (ev.id === 'fire') {
    sfx.cast('fire');
    for (const [n, x] of ev.at.entries()) {
      const y = Math.max(GROUND_Y + 60, Math.min(WALL_Y - 60, distY(x))), ry = ev.r * PX_PER * 0.8;
      throwCharm(fx, 'fire', hx, hy, 360, y, FLY, () => {
        if (!n) { tint(s, 0xff6a1a, 0.3, 380); s.hitstop = Math.max(s.hitstop, 0.08); }
        s._shake(320, 0.009); fx.glow(360, y, 640, 0xff8a2a, 0.45, 0.9, 25); sfx.crit();
        castSpread(fx, 'fire', 360, y - ry * 0.55, ry * 0.7, { lite: true, delay: 0.08 }); castSpread(fx, 'fire', 360, y + ry * 0.35, ry); 
      });
    }
  } else if (ev.id === 'ice') {
    sfx.cast('water'); const brk = g.events.some((e) => e.type === 'charge_break' || e.type === 'crack');      // 打斷 Boss 時大字只留「打斷！」，不要跟「全場凍住！」疊在一起
    s.time.delayedCall(200, () => {
      tint(s, 0xbfeaff, 0.6, 420); if (!brk) title(s, '全場凍住！', '#e6fbff', '#1d5f96'); s._shake(240, 0.006); s.hitstop = Math.max(s.hitstop, 0.1); sfx.react();
      const on = g.enemies.filter((e) => !e.dead).slice(0, 9);
      on.forEach((e, i) => { const q = P(e.x, e.id); inkBoom(fx, 'ice', q.x, q.y, e.def.size > 40 ? 150 : 96, { lite: i > 3 }); });
      const secs = 2.6, frost = s.add.rectangle(360, (GROUND_Y + WALL_Y) / 2, 720, WALL_Y - GROUND_Y + 60, 0x9fdcff, 0.3).setDepth(4.9);      // 地面泛一層冰藍，凍住多久就留多久
      s.tweens.add({ targets: frost, alpha: 0, delay: secs * 700, duration: 500, onComplete: () => frost.destroy() });
    });
  } else {
    const d = s.add.rectangle(360, 640, 720, 4000, 0x0e0820, 0.55).setDepth(10.5);
    s.tweens.add({ targets: d, alpha: 0, delay: 420, duration: 300, onComplete: () => d.destroy() });
    s.time.delayedCall(190, () => {
      tint(s, 0xe6ccff, 0.5, 200); s._shake(300, 0.011); s.hitstop = Math.max(s.hitstop, 0.1); sfx.cast('thunder'); sfx.crit();
      ev.at.forEach(([x, id]) => {
        const q = P(x, id);
        for (let k = 0; k < 2; k++) s.time.delayedCall(k * 110, () => fx.bolt(q.x + (Math.random() - 0.5) * 120, -40, q.x, q.y - 10, 3));
        fx.boom('thunder', q.x, q.y - 10, 190); rays(fx, q.x, q.y - 40, 420, 0.5, 24.5); fx.glow(q.x, q.y - 30, 300, 0xc78bff, 0.4, 1, 25);
      });
    });
  }
  return true;
}
