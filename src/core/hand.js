// 手牌：抽牌、三張相同自動合成。牌長這樣：{ id, el, r }（元素、稀有度 0 白 1 藍 2 紫）
import { ELEMENTS, MAX_RARITY } from '../data/spells.js?v=a4cc6e91';
import { gainEnergy } from './damage.js?v=a4cc6e91';

function pickRarity(g) {
  if (g.mods.blueChance && g.rng.chance(g.mods.blueChance)) return 1;
  const w = g.cfg.RARITY_W;
  let x = g.rng.next() * w.reduce((a, b) => a + b, 0);
  for (let r = 0; r < w.length; r++) {
    x -= w[r];
    if (x <= 0) return r;
  }
  return 0;
}

// 加入一張牌並檢查合成（合成後的牌可能再湊成下一級）
export function addCard(g, el, r) {
  g.hand.push({ id: g.nextId++, el, r });
  addMergeCheck(g);
}

function addMergeCheck(g) {
  let merged = true;
  while (merged) {
    merged = false;
    for (const el2 of ELEMENTS) {
      for (let r2 = 0; r2 < MAX_RARITY; r2++) {
        const idx = [];
        g.hand.forEach((c, i) => { if (c.el === el2 && c.r === r2) idx.push(i); });
        if (idx.length < g.cfg.MERGE_NEED) continue;
        const take = idx.slice(0, g.cfg.MERGE_NEED);
        const first = take[0];
        for (let k = take.length - 1; k >= 0; k--) g.hand.splice(take[k], 1);
        g.hand.splice(first, 0, { id: g.nextId++, el: el2, r: r2 + 1 });
        gainEnergy(g, el2, g.mods.mergeEnergy);
        g.events.push({ type: 'merge', el: el2, r: r2 + 1 });
        merged = true;
      }
    }
  }
}

// 抽一張隨機牌；手牌滿了就不抽，回傳 false
export function drawCard(g, ignoreCap = false) {
  if (!ignoreCap && g.hand.length >= g.mods.handCap) return false;
  const el = g.rng.pick(ELEMENTS);
  addCard(g, el, pickRarity(g));
  g.events.push({ type: 'draw' });
  return true;
}

// 把一張牌升一級（優先升最低階、同種有重複的，讓它更容易湊成合成）；全是最高階就回傳 false
export function upgradeCard(g) {
  const cand = g.hand.filter((c) => c.r < MAX_RARITY);
  if (!cand.length) return false;
  const minR = Math.min(...cand.map((c) => c.r));
  const low = cand.filter((c) => c.r === minR);
  const card = g.rng.pick(low);
  card.r += 1;
  g.events.push({ type: 'upgrade', el: card.el, r: card.r });
  addMergeCheck(g);
  return true;
}
