// 手牌：抽牌、三張相同自動合成升階。牌長這樣：{ id, el, sp, lv }
// （元素、第幾種牌 0~2、局內階級 1~10）。答題也會讓牌升階（見 quiz.js）。
import { ELEMENTS, MAX_LV } from '../data/spells.js?v=18c21ca4';
import { assistEl } from './chain.js?v=18c21ca4';

function pickSpell(g) {
  const w = g.cfg.RARITY_W;
  let x = g.rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) {
    x -= w[i];
    if (x <= 0) return i;
  }
  return 0;
}

// 加入一張牌並檢查合成
export function addCard(g, el, sp, lv = 1) {
  g.hand.push({ id: g.nextId++, el, sp, lv });
  mergeCheck(g);
}

function mergeCheck(g) {
  let merged = true;
  while (merged) {
    merged = false;
    for (const el of ELEMENTS) {
      for (let sp = 0; sp < 3; sp++) {
        for (let lv = 1; lv < MAX_LV; lv++) {
          const idx = [];
          g.hand.forEach((c, i) => { if (c.el === el && c.sp === sp && c.lv === lv) idx.push(i); });
          if (idx.length < g.cfg.MERGE_NEED) continue;
          const take = idx.slice(0, g.cfg.MERGE_NEED);
          const first = take[0];
          for (let k = take.length - 1; k >= 0; k--) g.hand.splice(take[k], 1);
          g.hand.splice(first, 0, { id: g.nextId++, el, sp, lv: lv + 1 });
          g.nMerge = (g.nMerge | 0) + 1;                           // 新手帶路用
          g.events.push({ type: 'merge', el, lv: lv + 1 });
          merged = true;
        }
      }
    }
  }
}

// 抽一張隨機牌；手牌滿了就不抽，回傳 false
export function drawCard(g, want = '') {
  if (g.hand.length >= g.cfg.HAND_MAX) return false;
  const el = want || assistEl(g) || g.rng.pick(ELEMENTS);
  addCard(g, el, pickSpell(g));
  g.events.push({ type: 'draw' });
  return true;
}

// 讓一張牌升一階：預設選階級最低的（平均變強），模式見 config QUIZ.pick。全部滿階回傳 false
export function upgradeCard(g) {
  const cand = g.hand.filter((c) => c.lv < MAX_LV);
  if (!cand.length) return false;
  const mode = g.cfg.QUIZ.pick;                                  // top 集中最高階／low 平均（升最低階）／random 隨機
  const key = mode === 'low' ? Math.min(...cand.map((c) => c.lv)) : Math.max(...cand.map((c) => c.lv));
  const card = g.rng.pick(mode === 'random' ? cand : cand.filter((c) => c.lv === key));
  card.lv += 1;
  g.events.push({ type: 'upgrade', el: card.el, lv: card.lv });
  mergeCheck(g);
  return true;
}

// 手上一定要有這個元素（Boss 蓄力要打斷時用）：有空位就補一張，滿了就把最低階、又不是現在要用的那張換成這個元素
export function ensureCard(g, el, keep = []) {
  if (g.hand.some((c) => c.el === el) || drawCard(g, el)) return;
  const c = g.hand.filter((x) => !keep.includes(x.el)).sort((a, b) => a.lv - b.lv)[0] || g.hand[g.hand.length - 1];
  c.el = el; c.id = g.nextId++;
  mergeCheck(g);
}
