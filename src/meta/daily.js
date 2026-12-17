// 每日挑戰的領獎與存檔（純函式，Node 可測）。規則與資料在 data/daily.js。
import { SCROLL } from '../data/progression.js?v=7850d11f';
import { DAILY_REWARD, WEEKLY_REWARD, weekStart, dateNum, newDaily } from '../data/daily.js?v=7850d11f';
import { ELEMENTS } from '../data/spells.js?v=7850d11f';

// 舊存檔沒有這欄、或被改壞：補成預設
export function normDaily(d) {
  const b = newDaily();
  if (!d || typeof d !== 'object') return b;
  return { last: typeof d.last === 'string' ? d.last.slice(0, 10) : '', wk: typeof d.wk === 'string' ? d.wk.slice(0, 10) : '', n: Math.max(0, Math.min(7, d.n | 0)), wkDone: !!d.wkDone };
}

// 今天已經領過獎勵了嗎
export const doneToday = (p, today) => !!p.daily && p.daily.last === today;
// 這週已經通關幾天
export function daysThisWeek(p, today) { return p.daily && p.daily.wk === weekStart(today) ? p.daily.n : 0; }

// 打完一局每日挑戰：贏了且今天還沒領，就發每日獎勵；週累計夠了再發週大獎。輸了或已領過不發。
// 回傳 { won, again, ling, scrolls, week:{ n, need, bonus:{ ling, shards, rune } | null } }，畫面照著顯示
export function claimDaily(p, run, today) {
  p.daily = normDaily(p.daily);
  const d = p.daily, wk = weekStart(today);
  if (d.wk !== wk) { d.wk = wk; d.n = 0; d.wkDone = false; }                // 新的一週：重算，不倒扣
  const out = { won: !!run.won, again: false, ling: 0, scrolls: 0, week: { n: d.n, need: WEEKLY_REWARD.days, bonus: null } };
  if (!run.won) return out;
  if (d.last === today) { out.again = true; return out; }                   // 今天領過了，這一局只是玩爽的
  d.last = today; d.n = Math.min(7, d.n + 1);
  out.ling = DAILY_REWARD.ling + DAILY_REWARD.lingPerStage * (run.stage | 0);
  out.scrolls = DAILY_REWARD.scrolls;
  p.ling += out.ling + out.scrolls * SCROLL.gold;                           // 卷軸改成直接換金幣（out.scrolls 保留給畫面顯示）
  out.week.n = d.n;
  if (d.n >= WEEKLY_REWARD.days && !d.wkDone) {
    d.wkDone = true;
    const el = ELEMENTS[dateNum(today) % ELEMENTS.length];
    const b = { ling: WEEKLY_REWARD.ling, shards: WEEKLY_REWARD.shards, rune: WEEKLY_REWARD.rune ? el + '2' : null };
    p.ling += b.ling;
    for (const e of ELEMENTS) p.shards[e] = (p.shards[e] || 0) + b.shards;
    if (b.rune) p.runes[b.rune] = (p.runes[b.rune] || 0) + 1;
    out.week.bonus = b;
  }
  return out;
}
