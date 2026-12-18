// 隊友：魔法師與召喚師（2026-12-17 Steve：單一主角變三人團隊）。弓箭手＝g.hero，仍由 hero.js 管。
// 兩個隊友都是自動出手，不吃玩家操作；攻擊力用整隊共用的 atkOf(g)（成長只有一套，見 筆記/三人團隊規格-v1.md）。
// 規則層，不碰畫面；畫面看 g.events（orb、summon_call）。
import { atkOf, enemiesNear } from './damage.js?v=d0f27f84';
import { hitWith } from './reactions.js?v=d0f27f84';
import { ELEMENTS } from '../data/spells.js?v=d0f27f84';

const T = {
  MAGE_EVERY: 1.0,        // 魔法師每幾秒射一顆法球（吃整隊攻速）
  MAGE_PCT: 2.6,          // 法球傷害＝攻擊 x 這個倍率
  MAGE_RANGE: 900,
  MAGE_BIG_EVERY: 5,      // 每第幾顆法球是大法球（2026-12-17 魔法師存在感：威力 x2.2 並炸傷周圍的怪，畫面有大字與震動）
  MAGE_BIG_MUL: 2.2, MAGE_BIG_SPLASH: 0.7, MAGE_BIG_R: 150,
  SUMMON_EVERY: 7,        // 召喚師每幾秒召喚一次
  SUMMON_DUR: 7,          // 每隻召喚獸存在幾秒
  SUMMON_PCT: 1.0,       // 召喚獸每次出手傷害倍率
  SUMMON_HIT_EVERY: 0.8,
  SUMMON_RANGE: 160,
};
export const TEAM_CFG = T;

export const MEMBERS = ['archer', 'mage', 'summoner'];

// 這一局誰在場：解鎖條件在 data/progression.js 的 UNLOCK（mage、summoner），開局時 newGame 依存檔算好放進 g.team
export function hasMember(g, id) { return g.team.includes(id); }

// 魔法師的元素：手牌裡最多的那種；沒牌就輪流用六元素，讓畫面有變化。反應用的是同一套 hitWith
function mageElement(g) {
  const n = {};
  for (const c of g.hand) n[c.el] = (n[c.el] || 0) + 1;
  let best = null;
  for (const el of ELEMENTS) if (n[el] && (!best || n[el] > n[best])) best = el;
  return best || ELEMENTS[Math.floor(g.t / 4) % ELEMENTS.length];
}

function pickTarget(g) {
  let best = null;
  for (const e of g.enemies) {
    if (e.dead || e.cloaked || e.x > g.cfg.ENTER_X) continue;            // 還在出生區的怪不打（同弓箭手）
    if (e.x - g.cfg.HERO_X > T.MAGE_RANGE) continue;
    if (!best || e.x < best.x) best = e;                                  // 最靠近城牆的
  }
  return best;
}

export function updateTeam(g, dt) {
  if (g.over || g.pick) return;
  const speed = 1 + g.meta.spd + g.mods.spd;
  if (hasMember(g, 'mage')) {
    g.mageT -= dt * speed;
    if (g.mageT <= 0) {
      const t = pickTarget(g);
      if (t) {
        g.mageT = T.MAGE_EVERY;
        const el = mageElement(g);
        g.src = 'mage';
        g.mageN = (g.mageN | 0) + 1;
        const big = g.mageN % T.MAGE_BIG_EVERY === 0, base = atkOf(g) * T.MAGE_PCT * (1 + g.mods.power);
        hitWith(g, t, el, base * (big ? T.MAGE_BIG_MUL : 1));
        if (big) for (const o of enemiesNear(g, t.x, T.MAGE_BIG_R)) if (o !== t && !o.dead) hitWith(g, o, el, base * T.MAGE_BIG_SPLASH);
        g.events.push({ type: 'orb', el, tx: t.x, tid: t.id, big });
      } else g.mageT = 0.2;                                               // 沒目標就快點再看
    }
  }
  if (hasMember(g, 'summoner')) {
    g.summonT -= dt * speed;
    if (g.summonT <= 0) {
      const t = pickTarget(g);
      if (t) {
        g.summonT = T.SUMMON_EVERY;
        const lvBonus = Math.min(3, Math.floor(g.lv / 15));               // 人物等級每 15 級多召喚一隻，最多再多 3 隻
        const n = 1 + lvBonus;
        for (let i = 0; i < n; i++) {
          const x = t.x + (i - (n - 1) / 2) * 90;
          g.summons.push({ x, el: 'wood', until: g.t + T.SUMMON_DUR, every: T.SUMMON_HIT_EVERY, range: T.SUMMON_RANGE, pct: T.SUMMON_PCT,
            mul: 1 + g.mods.power, atkT: 0.3 + 0.12 * i, dur: T.SUMMON_DUR, heal: null, healT: 0, team: true });
        }
        g.events.push({ type: 'summon_call', x: t.x, id: t.id, n, team: true });
      } else g.summonT = 0.3;
    }
  }
}
