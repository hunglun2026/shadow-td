// 神通的戰場畫面（規則在 core/arts.js）：箭雨、小怪爆炸、斬妖、護盾，還有拿到神通與湊成相生的提示。只讀事件，不改規則。
import { WALL_Y } from './layout.js?v=db2bdeb8';
import { arrowSec } from './fx.js?v=db2bdeb8';
import { rays, poof } from './inkfx.js?v=db2bdeb8';
import { ribbon } from './panels.js?v=db2bdeb8';
import { sfx } from './audio.js?v=db2bdeb8';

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
    case 'cull': { const q = P(ev.x, ev.id); fx.burst(q.x, q.y - 24, 0xe0402a, 6); return true; }
    case 'guard': fx.ring(360, WALL_Y + 40, 380, 0xffd86b, 60); fx.text(360, WALL_Y + 6, '護城罡氣', '#ffe9a0', 24); return true;
    case 'art': {
      const full = ev.lv >= 3;
      rays(fx, s.heroX ?? 360, WALL_Y + 20, full ? 560 : 380, full ? 1.1 : 0.7, 9.8);
      fx.text(360, 330, full ? `${ev.name}　圓滿！` : ev.name, full ? '#ffd23f' : '#fff3dc', full ? 48 : 36);
      sfx.level(); s.hero.cheer(s.time.now - 300);
      if (full) s._shake(180, 0.004);
      return true;
    }
    case 'art_pair': s.time.delayedCall(700, () => { if (!s.g.over) { ribbon(s, `相生：${ev.name}`, ev.t, false, 1300); sfx.merge(); } }); return true;
    default: return false;
  }
}
