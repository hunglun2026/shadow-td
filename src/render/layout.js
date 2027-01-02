// 直式 720x1280 的版面與座標換算。核心只有「沿路徑的距離」（一維），這裡把距離換成螢幕上由上往下的位置，
// 並把怪分到左中右三路（只是視覺，不影響規則）。
export const W = 720, H = 1280;
export const HERO_D = 170, SPAWN_D = 1340;           // 核心距離：主角那端 / 怪出生那端
const Y_FAR = 130;                                   // 對應的螢幕 y
export let BG_DY = 0;                                // 背景圖往上移多少：答題模式多一塊答題面板，主角站得比較高，城牆與戰線要一起上移，不然主角會踩在牆上
export let SHIFT = 0;                                // 娛樂模式沒有答題面板，戰場下緣往下移多少像素
let Y_NEAR = 745;
export let PX_PER = (Y_NEAR - Y_FAR) / (SPAWN_D - HERO_D);     // 每 1 單位距離等於幾像素
export const LANES = [160, 360, 560];      // 對齊美術 v2 背景圖上的三條路
export const HERO_POS = { x: 360, y: 775 };
export const CAST_LINE = 990;                        // 手指放在這條線以上才算施放
export const AIM_OFFSET = 90;                        // 準星在手指上方多少像素，拇指才不會擋住
export const HAND_TOP = 1000;

// 比 9:16 瘦長的手機，畫面上下各多出 dy：上方資訊欄往上貼、手牌往下放（以前固定在中間，上面一大塊空天空、下面一大塊空地）。
// sat、sab＝手機瀏海與底部橫條的高度（遊戲座標），內容要避開
export let TOP = 0, BOT = 0;
export function setScreen(dy, sat = 0, sab = 0) { TOP = -Math.max(0, dy - sat - 4); BOT = Math.max(0, dy - Math.max(sab, 12)); }

export function setLayout(fun) {                       // fun＝false：下面多一塊題目條（答題模式）
  SHIFT = fun ? 124 : 44;                             // 答題模式的題目條變矮（2027-01-02），戰場多留 44
  BG_DY = SHIFT - 124; GROUND_Y = fun ? 230 : 180;
  Y_NEAR = 790 + BG_DY;                              // 怪停在牆前（y 約 740）；以前是 869，怪會站到牆上，技能也跟著畫到牆上
  PX_PER = (Y_NEAR - Y_FAR) / (SPAWN_D - HERO_D);
  HERO_POS.y = 775 + SHIFT;
}

// 城牆頂端的 y（草原、沙漠、雪原、火山的背景圖各不同，換背景圖要重量）。技能圖案的底部不能低於這條線
const WALL_TOP = [756, 790, 748, 772];
export let WALL_Y = WALL_TOP[0] - 4;
export const setWall = (theme) => { WALL_Y = (WALL_TOP[theme] ?? 748) - 4 + BG_DY; };

// 答題模式：主角站高一點（setLayout(false)），中間空出來放題目條，符咒往下移。回傳題目條的 [上緣, 高]
const QY = 900;
export const charmTop = (study) => (study ? 1076 + Math.min(40, BOT * 0.4) : 1004);
export const charmPos = (i, study) => { const y = charmTop(study); return [W / 2 + (i - 1) * 232, y + (1274 + BOT - y) / 2]; };      // 第 i 張符咒的中心（帶路的小手指用）
export const QUIZ = () => [QY, charmTop(true) - QY - 10];

export const distY = (d) => Y_NEAR - (d - HERO_D) * PX_PER;
export let GROUND_Y = 230;                          // 地面效果最高畫到這裡，再上去是遠山和天空
export const yDist = (y) => Math.max(HERO_D, Math.min(SPAWN_D, HERO_D + (Y_NEAR - y) / PX_PER));
export const laneX = (id) => LANES[((id || 0) % 3 + 3) % 3];
// 核心裡的 (距離, 怪編號) → 螢幕座標
// 整片場地（2026-12-15 Steve：不要單調的 3 條路）：每隻怪依編號落在左右 56~664 之間（黃金比例間隔，連續出的怪不會疊在一起），
// 走的時候輕輕左右晃，靠近城牆時稍微往中間收。只是畫面，規則仍是一維距離。
const frac = (v) => v - Math.floor(v);
export const BIG_HALF = new Map();                  // Boss 與中型 Boss 的編號 → 半身寬（foeview.js 登記）：體型大的往中間站，武器才不會跑出畫面
export const LX = new Map();                        // 親手守牆：怪的左右位置由規則決定（scene.js 每幀從 e.lx 抄過來），有登記就用它
export const fieldX = (id, d) => {
  if (LX.has(id)) return LX.get(id);
  const n = id || 0, t = Math.max(0, Math.min(1, (d - HERO_D) / (SPAWN_D - HERO_D)));
  const wide = BIG_HALF.get(n), x0 = wide ? 360 + (frac(n * 0.6180339887) - 0.5) * 2 * Math.max(40, 300 - wide) : 56 + frac(n * 0.6180339887) * 608;
  // 每隻走自己的彎路（2027-01-02 Steve：怪物都同一個方向）：有的大彎、有的小碎彎。只跟距離與編號有關，所以箭與特效永遠對得到牠
  const A = wide ? 14 : 20 + 34 * frac(n * 0.7548776662), w = wide ? 0.011 : 0.009 + 0.009 * frac(n * 0.5698402909);
  const x = 360 + (x0 - 360) * (0.8 + 0.2 * t) + Math.sin(d * w + n * 1.7) * A + (wide ? 0 : Math.sin(d * w * 2.3 + n) * A * 0.22);
  return Math.max(44, Math.min(676, x));
};
export const BIG_TOP = new Map();                   // 大怪的編號 → 腳最高可以站到哪（頭才不會被上方資訊列遮住），從那裡一路走到牆前
export const P = (d, id) => { const y = distY(d), t = BIG_TOP.get(id); return { x: fieldX(id, d), y: t > Y_FAR ? t + (y - Y_FAR) * (Y_NEAR - t) / (Y_NEAR - Y_FAR) : y }; };
export const BOOM_X = [110, 270, 450, 610];          // 範圍技能橫跨整片場地：沿寬度分幾處炸開
