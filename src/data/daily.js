// 每日挑戰（2026-12-17 耐玩度討論；Steve：先以完全娛樂模式做）。
// 5 波的短局（第 5 波是 Boss），用「日期」當種子挑當天的規則，大家同一天玩到一樣的規則。
// 獎勵：每天第一次通關領「每日獎勵」；一週（週一到週日）累計通關 3 天再領一次「週大獎」。沒有連續簽到、斷了不會歸零，隔週重算。
// 不做囤積次數：想玩幾次都可以，只是獎勵每天只領一次。
export const DAILY_WAVES = 5;

// cfg 會直接合併進 newGame 的設定（只用 core 已經認得的鍵：MERGE_NEED、ENV、AFFIX、FUN_EVERY、DRAW_EVERY、START_PICKS）
// look（2026-12-18 Steve：每日挑戰要像特殊關卡，不是「目前的關卡」）：每個規則有自己的場地。theme＝用第幾張背景（data/stages.js 的 THEMES：0 草原 1 沙漠 2 雪原 3 火山），
// tint／a＝蓋在背景上的色調與濃度（只蓋背景，不蓋角色與怪）。難度仍照玩家的下一關（見下面 stageOf），只有外觀與規則是當天專屬
export const DAILY_RULES = [
  { id: 'merge2', name: '兩張就合成', desc: '相同的符咒只要 2 張就會合成升階', cfg: { MERGE_NEED: 2 }, look: { theme: 0, tint: 0xffd27a, a: 0.16 } },
  { id: 'supply', name: '補給加倍', desc: '符咒補給的速度快一倍', cfg: { FUN_EVERY: 2, DRAW_EVERY: 3.5 }, look: { theme: 1, tint: 0xffb347, a: 0.14 } },
  { id: 'storm', name: '雷暴之夜', desc: '雷系傷害 +35%', cfg: { ENV: 'storm' }, look: { theme: 2, tint: 0x1c2a66, a: 0.5 } },
  { id: 'overload', name: '元素過載', desc: '元素反應 +40%、箭變弱', cfg: { ENV: 'overload' }, look: { theme: 3, tint: 0x8a3cd0, a: 0.26 } },
  { id: 'berserk', name: '狂暴之日', desc: '殘血的怪會加速衝刺', cfg: { AFFIX: 'berserk' }, look: { theme: 1, tint: 0xc02020, a: 0.3 } },
  { id: 'split', name: '分裂潮', desc: '第 5 波多出一群分裂蟲', cfg: { AFFIX: 'splitwave' }, look: { theme: 0, tint: 0x2fb85a, a: 0.26 } },
  { id: 'picks3', name: '開局三強化', desc: '一開始就能選 3 次強化', cfg: { START_PICKS: 3 }, look: { theme: 2, tint: 0xffe9a0, a: 0.16 } },
];
// 這個規則的場地外觀（沒有就回 null）：給核心記在 g.look，畫面用來換背景、蓋色調、寫標題
export const lookOf = (id) => { const r = DAILY_RULES.find((x) => x.id === id); return r ? { ...r.look, name: r.name, desc: r.desc } : null; };

// 日期字串（YYYY-MM-DD，用玩家電腦的日期）→ 穩定的整數
export function dateNum(d) {
  let h = 0;
  for (const ch of String(d)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}
export const ruleOf = (d) => DAILY_RULES[dateNum(d) % DAILY_RULES.length];
export const seedOf = (d) => dateNum('daily|' + d);

// 當天的關卡：玩家自己的「下一關」（通關 9 → 第 10 關）。短局只有 5 波所以比主線同關容易，但 Boss 一樣強；
// 試過「通關進度 x0.8」會變 100% 過關太白送，再往上 +4 關就變 0%，因為 Boss 波組成每幾關跳一次（tools/daily_cal.mjs 量的）
export const stageOf = (cleared) => Math.max(1, Math.min(60, (cleared | 0) + 1));

// 這週的開頭（週一）日期字串：同一週的每一天會得到同一個字串
export function weekStart(d) {
  const [y, m, dd] = d.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, dd));
  const dow = (t.getUTCDay() + 6) % 7;                    // 週一 = 0
  t.setUTCDate(t.getUTCDate() - dow);
  return t.toISOString().slice(0, 10);
}

export const DAILY_REWARD = { ling: 300, lingPerStage: 25, scrolls: 1 };       // 每日首通：金幣 = 300 + 25 x 關卡，加 1 張幸運卷軸
export const WEEKLY_REWARD = { days: 3, ling: 1500 + 6 * 6 * 100, shards: 0, rune: false };     // 一週累計 3 天：金幣 1500、每種元素符片 6、1 顆 Lv2 符石

// 存檔裡的 daily 欄位：{ last: 最近一次領每日獎勵的日期, wk: 這週開頭, n: 這週已通關幾天, wkDone: 這週大獎領了沒 }
export const newDaily = () => ({ last: '', wk: '', n: 0, wkDone: false });
