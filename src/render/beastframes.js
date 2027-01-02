// 靈獸動作表的格序（tools/beast_frames.py 從影片抽，6 欄 5 列 30 格）。beastview.js、zones.js、beastsheet.js 共用
export const COLS = 6, CELLS = 30, RUN_N = 12;               // 0~11 跑一圈
export const IDLE = 12, IDLE_N = 6;                          // 12~17 站著呼吸（來回播）
export const COIL = 18, LEAP = 21, HIT = 23, BACK = 24;      // 18~20 蓄力、21~22 撲出、23 打中、24~26 收招
export const ROAR = 27;                                      // 27~29 吼
// 切成一格一格；已經切過就不再切
export const cut = (scene, key, m) => { const t = scene.textures.exists(key) && scene.textures.get(key); if (t && !t.has(1)) for (let i = 0; i < CELLS; i++) t.add(i, 0, (i % COLS) * m.w, Math.floor(i / COLS) * m.h, m.w, m.h); };
// 來回播：0 1 2 3 2 1 0…，p 每加 1 走一格
export const pingpong = (p, n) => { const k = Math.floor(p) % (2 * n - 2); return k < n ? k : 2 * n - 2 - k; };
