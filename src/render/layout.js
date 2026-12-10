// 直式 720x1280 的版面與座標換算。核心只有「沿路徑的距離」（一維），這裡把距離換成螢幕上由上往下的位置，
// 並把怪分到左中右三路（只是視覺，不影響規則）。
export const W = 720, H = 1280;
export const HERO_D = 170, SPAWN_D = 1340;           // 核心距離：主角那端 / 怪出生那端
const Y_FAR = 130;                                   // 對應的螢幕 y
export let SHIFT = 0;                                // 娛樂模式沒有答題面板，戰場下緣往下移多少像素
let Y_NEAR = 745;
export let PX_PER = (Y_NEAR - Y_FAR) / (SPAWN_D - HERO_D);     // 每 1 單位距離等於幾像素
export const LANES = [160, 360, 560];      // 對齊美術 v2 背景圖上的三條路
export const HERO_POS = { x: 360, y: 775 };
export const CAST_LINE = 990;                        // 手指放在這條線以上才算施放
export const AIM_OFFSET = 90;                        // 準星在手指上方多少像素，拇指才不會擋住
export const HAND_TOP = 1000;

export function setLayout(fun) {
  SHIFT = fun ? 124 : 0;
  Y_NEAR = 745 + SHIFT;
  PX_PER = (Y_NEAR - Y_FAR) / (SPAWN_D - HERO_D);
  HERO_POS.y = 775 + SHIFT;
}

export const distY = (d) => Y_NEAR - (d - HERO_D) * PX_PER;
export const yDist = (y) => Math.max(HERO_D, Math.min(SPAWN_D, HERO_D + (Y_NEAR - y) / PX_PER));
export const laneX = (id) => LANES[((id || 0) % 3 + 3) % 3];
// 核心裡的 (距離, 怪編號) → 螢幕座標
export const P = (d, id) => ({ x: laneX(id), y: distY(d) });
