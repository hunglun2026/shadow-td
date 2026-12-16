// 天書技能：符能夠了按一下啟動，之後自動循環施放（原版：「天書激活後會自動循環釋放」）
import { dealDamage, gainEnergy, atkOf } from './damage.js?v=14a2a073';

export const TIANSHU = [
  {
    id: 'sword', name: '飛劍', req: { fire: 2 }, every: 9,
    run(g) {                                   // 隨機 4 隻怪各吃 150%
      const alive = g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);
      for (let i = 0; i < 4 && alive.length; i++) {
        const e = g.rng.pick(alive);
        dealDamage(g, e, 1.5 * atkOf(g));
        g.events.push({ type: 'sword', x: e.x, id: e.id });
      }
    },
  },
  {
    id: 'quake', name: '震地', req: { earth: 2 }, every: 13,
    run(g) {                                   // 高台前 700 範圍的地面怪 100% 並眩暈 1.2 秒
      for (const e of g.enemies) {
        if (e.dead || e.def.flying || e.x - g.cfg.HERO_X > 700) continue;
        dealDamage(g, e, 1.0 * atkOf(g));
        e.stun = Math.max(e.stun, g.t + 1.2);
      }
      g.events.push({ type: 'quake' });
    },
  },
];

export function newTianshu() {
  return TIANSHU.map((def) => ({ def, on: false, t: 0 }));
}

export function canActivate(g, i) {
  const s = g.tianshu[i];
  if (!s || s.on || g.over) return false;
  return Object.entries(s.def.req).every(([el, n]) => g.energy[el] >= n);
}

export function activateTianshu(g, i) {
  if (!canActivate(g, i)) return false;
  const s = g.tianshu[i];
  for (const [el, n] of Object.entries(s.def.req)) gainEnergy(g, el, -n);
  s.on = true;
  s.t = 0;
  g.events.push({ type: 'tianshu_on', id: s.def.id });
  return true;
}

export function updateTianshu(g, dt) {
  for (const s of g.tianshu) {
    if (!s.on) continue;
    s.t -= dt;
    if (s.t <= 0) {
      s.def.run(g);
      s.t = s.def.every;
    }
  }
}
