// 神通的戰場畫面（規則在 core/arts.js）：箭雨、小怪爆炸、斬妖、護盾，還有拿到神通與湊成相生的提示。只讀事件，不改規則。
import { ART_BY_ID } from '../data/arts.js?v=90b5a3bf';
import { WALL_Y } from './layout.js?v=90b5a3bf';
import { arrowSec } from './fx.js?v=90b5a3bf';
import { rays, poof } from './inkfx.js?v=90b5a3bf';
import { ribbon } from './panels.js?v=90b5a3bf';
import { sfx } from './audio.js?v=90b5a3bf';

const RAIN_H = 430, RAIN_MAX = 14;                                // 箭從多高落下；同一波最多畫幾支（其餘只出命中）
export const rainMs = (i) => arrowSec(RAIN_H) * 1000 + Math.min(i, RAIN_MAX) * 28;   // 傷害字要等這麼久才出

export function artEvent(s, ev, P, once) {
  const fx = s.fx;
  switch (ev.type) {
    case 'rain': {
      if (ev.i >= RAIN_MAX) return true;
      const q = P(ev.x, ev.id), dx = 90 + Math.random() * 60;
      if (!once.rain) { once.rain = 1; sfx.shoot(5); }
      s.time.delayedCall(ev.i * 28, () => { if (!s.g.over) fx.arrow(q.x - dx, q.y - RAIN_H, q.x, q.y - 20); });
      return true;
    }
    case 'corpse': {
      const q = P(ev.x, ev.id), n = (once.corpse = (once.corpse || 0) + 1);
      if (n > 2 || fx.busy(0.5)) { poof(fx, q.x, q.y - 20, 96); return true; }
      fx.boom('fire', q.x, Math.min(q.y, WALL_Y - 20) - 10, 78);
      if (n === 1) s._shake(70, 0.002);
      return true;
    }
    case 'hunt': { const q = P(ev.x, ev.id); fx.boom('earth', q.x, Math.min(q.y, WALL_Y - 20) - 10, 110 + ev.lv * 40); fx.spr('fx_hit', q.x, q.y - 40, { w: 60, w2: 170, dur: 0.18, a0: 1, a1: 0, depth: 27 }); fx.text(q.x, q.y - 130, '獵王一擊！', '#ffb23a', 32); s._shake(110, 0.004); sfx.hit('boss'); return true; }
    case 'push': fx.spr('ground_ring', ev.lx, WALL_Y - 30, { w: 90, w2: ev.r * 2.3, dur: 0.38, a0: 1, a1: 0, tint: 0x9fe4ff, depth: 13.2 }); fx.glow(ev.lx, WALL_Y - 40, ev.r * 2, 0x9fe4ff, 0.3, 0.6, 13); return true;
    case 'risk': fx.spr('ground_ring', ev.lx, WALL_Y - 40, { w: 120, w2: 1100, dur: 0.5, a0: 1, a1: 0, tint: 0x9fd8ff, depth: 13.2 }); s._shake(200, 0.009); s.hitstop = Math.max(s.hitstop, 0.1); fx.text(360, 470, '險招爆發！', '#ffb23a', 56); for (let i = 0; i < 4; i++) fx.boom('thunder', 120 + i * 160, 520 + (i % 2) * 90, 150); sfx.hit('boss'); return true;
    case 'cull': { const q = P(ev.x, ev.id); fx.burst(q.x, q.y - 24, 0xe0402a, 6); return true; }
    case 'guard': fx.ring(360, WALL_Y + 40, 380, 0xffd86b, 60); fx.text(360, WALL_Y + 6, '護身結界', '#ffe9a0', 24); return true;
    case 'beast_roar': fx.spr('ground_ring', 360, WALL_Y - 20, { w: 120, w2: 1000, dur: 0.5, a0: 1, a1: 0, tint: 0xffb84a, depth: 13.2 }); fx.spr('art_roar', 360, WALL_Y - 120, { w: 90, w2: 210, dur: 0.55, a0: 1, a1: 0, depth: 26 }); fx.text(360, WALL_Y - 250, '吼！！', '#ffb23a', 46); s._shake(200, 0.006); sfx.boss(); return true;
    case 'art': {
      const full = ev.lv >= 3;
      rays(fx, s.heroX ?? 360, WALL_Y + 20, full ? 560 : 380, full ? 1.1 : 0.7, 9.8);
      if (!(full && ART_BY_ID[ev.id]?.beast)) fx.text(360, 330, full && !ev.style ? `${ev.name}　圓滿！` : ev.name, full ? '#ffd23f' : '#fff3dc', full ? 48 : 36);
      sfx.level(); s.hero.cheer(s.time.now - 300);
      if (full) s._shake(180, 0.004);
      return true;
    }
    case 'art_pair': s.time.delayedCall(700, () => { if (!s.g.over) { ribbon(s, `好搭檔：${ev.name}`, ev.t, false, 1300); sfx.merge(); } }); return true;
    default: return false;
  }
}
