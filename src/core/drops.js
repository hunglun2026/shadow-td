// 打怪掉落：局內珠（當局有效）與元素符片（結算時帶回存檔）。掉出後立刻自動吸收，不用玩家去點。
import { ELEMENTS } from '../data/spells.js?v=caebc897';
import { DROP } from '../data/progression.js?v=caebc897';
import { gainEnergy } from './damage.js?v=caebc897';
import { upgradeCard } from './hand.js?v=caebc897';
import { addXp } from './buffs.js?v=caebc897';
import { artsKill } from './arts.js?v=caebc897';
import { XP_KILL } from '../data/progression.js?v=caebc897';
import { GEAR } from '../data/gear.js?v=caebc897';
import { SCROLL, SKILL_IDS, BOOK_DROP } from '../data/progression.js?v=caebc897';

function shard(g, e, n) {
  for (let i = 0; i < n; i++) {
    const el = g.rng.pick(ELEMENTS);
    g.run.shards[el]++;
    g.events.push({ type: 'drop', kind: 'shard', el, x: e.x, id: e.id });
  }
}

// 幸運卷軸：機率很低，掉到畫面上有特別提示
// 技能書：掉哪種完全隨機；超級魔法書另外算（2026-12-17）
function bookDrop(g, e, p, pSuper) {
  const id = g.rng.chance(p) ? SKILL_IDS[g.rng.int(SKILL_IDS.length)] : g.rng.chance(pSuper) ? 'super' : '';
  if (!id) return;
  const crit = id !== 'super' && g.rng.chance(BOOK_DROP.crit);                 // 金光暴擊：一次噴出 3 本（隨機種類）
  g.run.books.push(id);
  if (crit) for (let i = 0; i < 2; i++) g.run.books.push(SKILL_IDS[g.rng.int(SKILL_IDS.length)]);
  g.events.push({ type: 'drop', kind: id === 'super' ? 'superbook' : crit ? 'bookcrit' : 'book', x: e.x, id: e.id });
}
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
  if (h.hp < h.max) h.hp = Math.min(h.max, h.hp + DROP.woodHeal);
  else h.shield = Math.min(h.max * 0.75, h.shield + DROP.woodHeal);
  g.events.push({ type: 'drop', kind: 'wood', x: e.x, id: e.id });
}

function purpleOrb(g, e) {
  gainEnergy(g, g.rng.pick(ELEMENTS), 1);
  upgradeCard(g);
  g.events.push({ type: 'drop', kind: 'purple', x: e.x, id: e.id });
}

export function onKill(g, e) {
  const def = e.def;
  artsKill(g, e);
  addXp(g, (XP_KILL[e.type] || 1) / (e.swarm ? g.cfg.SWARM : 1));
  if (g.ovl.spd_up && ++g.ovKills % 5 === 0) g.ovHasteUntil = g.t + 3;               // 超載「疾風連射」
  if (g.mods.killHeal) g.hero.hp = Math.min(g.hero.max, g.hero.hp + g.mods.killHeal);   // 嗜血
  if (def.treasure) {                                   // 寶藏怪：一大筆金幣，有機會掉技能書
    const T = g.cfg.TREASURE, v = T.gold(g.stage);
    g.run.treasure += v; g.run.tKilled++;
    g.events.push({ type: 'treasure_kill', x: e.x, id: e.id, v });
    bookDrop(g, e, T.book, 0);
    return;
  }
  if (def.mini || def.boss) {
    const big = !!def.boss;
    shard(g, e, big ? DROP.bigShards : DROP.miniShards);
    gearDrop(g, e);                                     // Boss 必掉一件裝備
    for (let i = 0; i < (big ? 2 : 1); i++) { purpleOrb(g, e); woodOrb(g, e); }
    g.run.boss[big ? 'big' : 'mini']++;
    scrollDrop(g, e, big ? SCROLL.drop.big : SCROLL.drop.mini);
    bookDrop(g, e, big ? BOOK_DROP.big : BOOK_DROP.mini, BOOK_DROP.superBoss);
    return;
  }
  if (e.swarm && (e.id % 10) / 10 >= 1 / g.cfg.SWARM) return;              // 群聚小怪：只有每 SWARM 隻裡的一隻會掉東西，總掉落不變
  g.run.sinceShard++;
  scrollDrop(g, e, SCROLL.drop.small);
  bookDrop(g, e, BOOK_DROP.small, BOOK_DROP.superSmall);
  if (g.rng.chance(0.01)) gearDrop(g, e);
  if (g.run.sinceShard >= DROP.pity || g.rng.chance(DROP.shard * (1 + g.meta.shardPct))) { shard(g, e, 1); g.run.sinceShard = 0; }
  if (g.rng.chance(DROP.fireOrb)) fireOrb(g, e);
  if (g.rng.chance(DROP.woodOrb)) woodOrb(g, e);
}
