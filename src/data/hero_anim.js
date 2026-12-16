// 主角動畫：每個動作由哪幾格組成。畫面（render/scene.js _syncHero）只依狀態挑格，不放格序列。
// 格圖都在 assets/art/，建置時（tools/build_art.py hero_sheet）統一縮放與畫布，腳底對齊，所以格與格之間可以直接換不會跳大小。
// 朝右畫的格（跑步、側身射箭）朝左時 flipX。缺的格由 pick() 自動略過，退回舊姿勢。

export const RUN = ['hero_run_c1', 'hero_run_d1', 'hero_run_p1', 'hero_run_u1', 'hero_run_c2', 'hero_run_d2', 'hero_run_p2', 'hero_run_u2'];   // 跑步循環八格：落地、下壓、交錯、騰空，左右腳各一輪
export const RUN_FPS = 14;

// 待機：呼吸（吸、吐）、轉頭、風吹、眨眼，依時間輪播；每格停留毫秒數
export const IDLE = [
  ['hero', 900], ['hero_idle_b1', 700], ['hero_idle_b2', 800], ['hero_idle_b3', 1100],
  ['hero_idle_blink', 120], ['hero_idle_b2', 700], ['hero_idle2', 1000], ['hero_idle_b4', 1100],
  ['hero_idle_blink', 120], ['hero_idle_b5', 1000], ['hero', 800], ['hero_idle3', 1300], ['hero_idle_b6', 1400],
];

// 射箭：依「距離下一箭還有多久」挑格，連射時從取箭一路演到收弓，不會每一箭都瞬間切換
// 進度 p＝已經過冷卻的比例（0 剛放完，1 要放下一箭）
export const SHOOT_PHASES = [
  [0.00, 'hero_release2'],     // 放箭瞬間
  [0.06, 'hero_shoot_ft1'],    // 手鬆開、弓往前
  [0.22, 'hero_shoot_ft2'],    // 收弓
  [0.42, 'hero_shoot_s1'],     // 取箭
  [0.62, 'hero_shoot_s2'],     // 搭箭、半拉
  [0.72, 'hero_shoot_s3'],     // 拉到四分之三
  [0.82, 'hero_shoot'],        // 拉滿前（舊格）
  [0.90, 'hero_shoot_hold'],   // 拉滿瞄準
];

// 施法：丟符咒時依時間走（毫秒，從 castAt 起算）
export const CAST_SEQ = [[0, 'hero_cast_s1'], [90, 'hero_cast_s2'], [170, 'hero_cast_s4'], [230, 'hero_cast_s3'], [350, 'hero_cast_ft'], [520, null]];
// 3 階以上大招：先聚氣再甩出
export const BIGCAST_SEQ = [[0, 'hero_cast_charge'], [200, 'hero_cast_s2'], [330, 'hero_cast_s3'], [480, 'hero_cast_ft'], [700, null]];

export const HURT = ['hero_hurt', 'hero_hurt2'];                // 受傷：交替
export const CHEER = ['hero_cheer2', 'hero_cheer3', 'hero_cheer'];  // 歡呼：跳起、落地、舉拳

// 這些格是朝右畫的（朝左要翻面）
export const FACES_RIGHT = new Set([...RUN, 'hero_aim', 'hero_release2', 'hero_shoot_s1', 'hero_shoot_s2', 'hero_shoot_hold', 'hero_shoot_ft1', 'hero_shoot_ft2', 'hero_shoot_s3']);

// 在時間序列裡找目前該用哪一格；seq 是 [[起始毫秒, 格]]，回傳 null 代表序列結束
export function atTime(seq, ms) {
  let cur = null;
  for (const [t, k] of seq) { if (ms >= t) cur = k; else break; }
  return cur;
}
export function atPhase(phases, p) {
  let cur = phases[0][1];
  for (const [t, k] of phases) { if (p >= t) cur = k; else break; }
  return cur;
}
// 待機輪播：總長一圈後從頭
const IDLE_TOTAL = IDLE.reduce((a, [, ms]) => a + ms, 0);
export function idleAt(ms) {
  let t = ms % IDLE_TOTAL;
  for (const [k, d] of IDLE) { if (t < d) return k; t -= d; }
  return IDLE[0][0];
}
