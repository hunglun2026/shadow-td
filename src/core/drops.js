// 打怪掉落：攻擊珠、回血、升階（當局有效）、金幣與裝備（帶回家）。掉出後立刻自動吸收，不用玩家去點。
import { shieldCap } from './damage.js?v=e5074199';
import { DROP } from '../data/progression.js?v=e5074199';
import { upgradeCard } from './hand.js?v=e5074199';
import { addXp } from './picks.js?v=e5074199';
import { artsKill } from './arts.js?v=e5074199';
import { XP_KILL, SHARD_EXCHANGE } from '../data/progression.js?v=e5074199';
import { GEAR } from '../data/gear.js?v=e5074199';
import { SCROLL } from '../data/progression.js?v=e5074199';

// 小怪偶爾掉金幣（以前是符片，結算再換成一樣多的金幣）
function coin(g, e, n) {
  const v = n * SHARD_EXCHANGE.lingEach;
  g.run.treasure += v;
  g.events.push({ type: 'drop', kind: 'coin', v, x: e.x, id: e.id });
}

// 幸運卷軸：機率很低，掉到畫面上有特別提示
function scrollDrop(g, e, p) {
  if (!g.rng.chance(p)) return;
  g.run.scrolls++;
  g.events.push({ type: 'drop', kind: 'scroll', x: e.x, id: e.id });
}

// 掉一件裝備（16 件裡隨機一件；重複會升級，結算時處理）
function gearDrop(g, e) {
  g.run.gear.push(g.rng.int(GEAR.length));
  g.events.push({ type: 'drop', kind: 'gear', x: e.x, id: e.id });
}

function fireOrb(g, e) {
  if (g.run.fireOrbs >= DROP.fireOrbMax) return;
  g.run.fireOrbs++;
  g.atkMul = 1 + DROP.fireOrbAtk * g.run.fireOrbs;
  g.events.push({ type: 'drop', kind: 'fire', x: e.x, id: e.id });
}

function woodOrb(g, e) {
  const h = g.hero;
  if (h.hp < h.max) h.hp = Math.min(h.max, h.hp + DROP.woodHeal * (g.plan ? g.cfg.SIMPLE_MODE.orb : 1));
  else h.shield = Math.min(shieldCap(g), h.shield + DROP.woodHeal * (g.plan ? g.cfg.SIMPLE_MODE.orb : 1));
  g.events.push({ type: 'drop', kind: 'wood', x: e.x, id: e.id });
}

function purpleOrb(g, e) {
  upgradeCard(g);
  g.events.push({ type: 'drop', kind: 'purple', x: e.x, id: e.id });
}

export function onKill(g, e) {
  const def = e.def;
  artsKill(g, e);
  addXp(g, (XP_KILL[e.type] || 1) / (e.swarm ? g.cfg.SWARM : 1));
  if (def.treasure) {                                   // 寶藏怪：一大筆金幣，有機會掉裝備
    const T = g.cfg.TREASURE, v = T.gold(g.stage);
    g.run.treasure += v; g.run.tKilled++;
    g.events.push({ type: 'treasure_kill', x: e.x, id: e.id, v });
    if (g.rng.chance(T.gear)) gearDrop(g, e);
    return;
  }
  if (def.mini || def.boss) {
    const big = !!def.boss;
    coin(g, e, big ? DROP.bigShards : DROP.miniShards);
    gearDrop(g, e);                                     // Boss 必掉一件裝備
    for (let i = 0; i < (big ? 2 : 1); i++) { purpleOrb(g, e); woodOrb(g, e); }
    g.run.boss[big ? 'big' : 'mini']++;
    scrollDrop(g, e, big ? SCROLL.drop.big : SCROLL.drop.mini);
    return;
  }
  if (e.swarm && (e.id % 10) / 10 >= 1 / g.cfg.SWARM) return;              // 群聚小怪：只有每 SWARM 隻裡的一隻會掉東西，總掉落不變
  g.run.sinceShard++;
  scrollDrop(g, e, SCROLL.drop.small);
  if (g.rng.chance(0.01)) gearDrop(g, e);
  if (g.run.sinceShard >= DROP.pity || g.rng.chance(DROP.shard * (1 + g.meta.shardPct))) { coin(g, e, 1); g.run.sinceShard = 0; }
  if (g.rng.chance(DROP.fireOrb)) fireOrb(g, e);
  if (g.rng.chance(DROP.woodOrb)) woodOrb(g, e);
}
