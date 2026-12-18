// 用程式畫的佔位美術。正式美術在 assets/art（tools/build_art.py 產生），同名的會先載入，這裡就跳過不畫。
import { SHIFT } from './layout.js?v=d7003aa8';
import { ELEMENTS, EL_COLOR, TIER_COLOR } from '../data/spells.js?v=d7003aa8';
import { THEMES } from '../data/stages.js?v=d7003aa8';
import { buildVfxTextures } from './vfxtex.js?v=d7003aa8';
import { ART_H } from '../../assets/art/list.js?v=d7003aa8';

// 正式美術是 2 倍解析度：依 ART_H 縮到遊戲裡的顯示高度，佔位圖照原尺寸（base 記下縮放倍率，動畫在這個基準上再放大縮小）
export const fitArt = (img, key) => { const k = ART_H[key] ? ART_H[key] / img.frame.height : 1; img.base = k; return img.setScale(k); };

const css = (n) => n;   // 顏色一律用 0xRRGGBB 數字

function makeG(scene) { return scene.make.graphics({ x: 0, y: 0, add: false }); }

function bake(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;              // 已經載入正式美術（assets/art）就不畫佔位圖
  const g = makeG(scene);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function eyes(g, cx, cy, gap, r) {
  for (const s of [-1, 1]) {
    g.fillStyle(0xffffff, 1).fillCircle(cx + s * gap, cy, r);
    g.fillStyle(0x2b2140, 1).fillCircle(cx + s * gap - 1, cy, r * 0.5);
  }
}

function blob(g, w, h, body, belly) {
  g.fillStyle(0x2b2622, 0.18).fillEllipse(w / 2, h - 4, w * 0.8, 10);       // 影子
  g.fillStyle(body, 1).fillEllipse(w / 2, h / 2 + 2, w * 0.92, h * 0.8);
  g.fillStyle(belly, 1).fillEllipse(w / 2, h * 0.62, w * 0.6, h * 0.4);
  g.lineStyle(3, 0x2b2622, 0.7).strokeEllipse(w / 2, h / 2 + 2, w * 0.92, h * 0.8);
}

export function buildTextures(scene) {
  const S = SHIFT;
  // ---- 背景（直式 720x1280）：天空、草地三路、城牆、下方木頭操作區 ----
  THEMES.forEach((th, i) => bake(scene, `bg_${i}`, 720, 1280, (g) => {
    g.fillGradientStyle(th.sky[0], th.sky[0], th.sky[1], th.sky[1], 1).fillRect(0, 0, 720, 150);
    g.fillStyle(th.sun, 1).fillCircle(640, 70, 36);
    g.fillStyle(0xffffff, 0.9);
    for (const [x, y, s] of [[120, 60, 0.8], [380, 100, 0.6]]) g.fillEllipse(x, y, 150 * s, 40 * s).fillEllipse(x + 36 * s, y - 14 * s, 100 * s, 36 * s);
    g.fillStyle(th.hill, 1).fillEllipse(180, 150, 520, 120).fillEllipse(560, 156, 560, 130);          // 遠山
    g.fillStyle(th.ground, 1).fillRect(0, 140, 720, 665 + S);                                              // 地面
    for (const lx of [140, 360, 580]) {                                                               // 三路
      g.fillStyle(th.lane, 1).fillRoundedRect(lx - 100, 150, 200, 650 + S, 30);
      g.fillStyle(th.path, 0.45).fillRoundedRect(lx - 60, 150, 120, 650 + S, 20);
    }
    g.fillStyle(th.edge, 1).fillRect(0, 140, 720, 8);
    g.fillStyle(0xd9b07a, 1).fillRect(0, 800 + S, 720, 72);                                            // 城牆
    g.fillStyle(0xc49a62, 1).fillRect(0, 800 + S, 720, 8);
    g.lineStyle(3, 0x8a6035, 0.6).strokeRect(0, 800 + S, 720, 72);
    g.fillStyle(0xd9b07a, 1);
    for (let x = 0; x < 720; x += 48) g.fillRect(x + 6, 786 + S, 30, 16);                                  // 城垛
    g.fillGradientStyle(0xb98b5a, 0xb98b5a, 0x9a7044, 0x9a7044, 1).fillRect(0, 872 + S, 720, 408 - S);         // 下方木頭
    g.fillStyle(0xa57747, 1).fillRect(0, 872 + S, 720, 6);
  }));
  // ---- 主角（弓箭手）----
  bake(scene, 'hero', 64, 92, (g) => {
    g.fillStyle(0x2b2622, 0.18).fillEllipse(32, 88, 44, 8);
    g.fillStyle(0x4a7de0, 1).fillRoundedRect(14, 38, 36, 46, 10);
    g.fillStyle(0xffd9b0, 1).fillCircle(32, 26, 18);
    g.fillStyle(0x2f4aa0, 1).fillEllipse(32, 12, 44, 20);
    g.fillStyle(0x2b2140, 1).fillCircle(26, 28, 2.5).fillCircle(38, 28, 2.5);
    g.lineStyle(4, 0x8a5a2b, 1).beginPath().arc(50, 52, 24, -1.3, 1.3).strokePath();
    g.lineStyle(2, 0xffffff, 1).lineBetween(54, 31, 54, 73);
  });
  // ---- 怪 ----
  bake(scene, 'e_beetle', 56, 44, (g) => { blob(g, 56, 44, 0xff9a4d, 0xffd9a8); eyes(g, 28, 18, 8, 6); });
  bake(scene, 'e_runner', 48, 36, (g) => {          // 疾衝鼠：小而尖，粉紅色，尾巴往後
    blob(g, 48, 36, 0xff7aa8, 0xffd0e0); eyes(g, 24, 15, 7, 5);
    g.fillStyle(0xff7aa8, 1).fillTriangle(8, 12, 14, 0, 20, 12).fillTriangle(40, 12, 34, 0, 28, 12);
  });
  bake(scene, 'e_turtle', 112, 84, (g) => {         // 岩龜：灰褐色大殼加岩石尖刺
    blob(g, 112, 84, 0x8a8f9c, 0xcfd3dc);
    g.fillStyle(0x6d7280, 1).fillEllipse(56, 34, 86, 50);
    g.fillStyle(0xb7bcc8, 1).fillTriangle(30, 24, 40, 4, 50, 24).fillTriangle(62, 24, 72, 2, 82, 24);
    eyes(g, 56, 52, 16, 8);
  });
  bake(scene, 'e_splitter', 80, 62, (g) => {        // 分裂蟲：黃綠色，身上有裂紋
    blob(g, 80, 62, 0xb7d94a, 0xeaf5b0); eyes(g, 40, 24, 12, 7);
    g.lineStyle(3, 0x5a7a1a, 1).lineBetween(40, 6, 36, 20).lineBetween(36, 20, 44, 30);
  });
  bake(scene, 'e_healer', 64, 66, (g) => {          // 補師：白色小圓身，頭上綠色十字
    blob(g, 64, 66, 0xf4f4ff, 0xffffff); eyes(g, 32, 34, 9, 6);
    g.fillStyle(0x3fb86a, 1).fillRect(26, 4, 12, 28).fillRect(18, 12, 28, 12);
  });
  bake(scene, 'e_bomber', 56, 52, (g) => {          // 自爆蟲：黑紅色圓球，頭上冒引線
    blob(g, 56, 52, 0x4a3a52, 0xd63a3a); eyes(g, 28, 24, 8, 6);
    g.lineStyle(3, 0xffc23a, 1).lineBetween(28, 4, 34, 0).fillStyle(0xff7a45, 1).fillCircle(35, 2, 4);
  });
  bake(scene, 'e_shielder', 84, 66, (g) => {        // 護盾蟲：藍灰色，前面一面圓盾
    blob(g, 84, 66, 0x6f8fb8, 0xc9d8ee); eyes(g, 42, 26, 12, 7);
    g.fillStyle(0xaec7e8, 1).fillCircle(42, 46, 20).lineStyle(4, 0xffffff, 1).strokeCircle(42, 46, 20);
  });
  bake(scene, 'e_ghost', 62, 64, (g) => {           // 隱形怪：白色幽靈，下擺是波浪
    g.fillStyle(0xf2f2ff, 1).fillEllipse(31, 28, 50, 52).fillRect(6, 28, 50, 26);
    g.fillStyle(0xf2f2ff, 1).fillTriangle(6, 54, 16, 54, 11, 64).fillTriangle(20, 54, 30, 54, 25, 64).fillTriangle(34, 54, 44, 54, 39, 64).fillTriangle(48, 54, 58, 54, 53, 64);
    eyes(g, 31, 26, 9, 6);
  });
  bake(scene, 'e_archer', 64, 58, (g) => {          // 遠程怪：綠色，右邊拿一張弓
    blob(g, 64, 58, 0x5fbf6a, 0xcdeccf); eyes(g, 28, 24, 9, 6);
    g.lineStyle(4, 0x8a6035, 1).beginPath().arc(52, 30, 18, -1.2, 1.2).strokePath().lineStyle(2, 0xffffff, 1).lineBetween(52 + Math.cos(-1.2) * 18, 30 + Math.sin(-1.2) * 18, 52 + Math.cos(1.2) * 18, 30 + Math.sin(1.2) * 18);
  });
  bake(scene, 'e_summoner', 170, 190, (g) => {      // 召喚領主：紫色長袍，頭上一個法陣
    g.fillStyle(0x2b2622, 0.2).fillEllipse(85, 184, 110, 12);
    g.fillStyle(0x7a4fd0, 1).fillTriangle(85, 50, 25, 175, 145, 175);
    g.fillStyle(0xb99af0, 1).fillCircle(85, 48, 30);
    g.fillStyle(0x4b2f8a, 1).fillTriangle(85, 0, 55, 30, 115, 30);
    eyes(g, 85, 52, 12, 8);
    g.lineStyle(4, 0xffd23f, 1).strokeCircle(85, 100, 20).lineBetween(85, 80, 85, 120).lineBetween(65, 100, 105, 100);
  });
  bake(scene, 'e_warlord', 180, 190, (g) => {       // 狂戰將：紅色大身軀，兩把斧
    g.fillStyle(0x2b2622, 0.2).fillEllipse(90, 184, 120, 12);
    g.fillStyle(0xc0392b, 1).fillRoundedRect(40, 56, 100, 118, 18);
    g.fillStyle(0xe8806f, 1).fillRoundedRect(54, 72, 72, 48, 12);
    g.fillStyle(0xf0c8bd, 1).fillCircle(90, 40, 32);
    g.fillStyle(0x7a1f16, 1).fillTriangle(60, 22, 52, 0, 72, 14).fillTriangle(120, 22, 128, 0, 108, 14);
    eyes(g, 90, 44, 13, 8);
    g.lineStyle(7, 0x8a6035, 1).lineBetween(14, 30, 14, 170).lineBetween(166, 30, 166, 170);
    g.fillStyle(0xdfe6ee, 1).fillTriangle(14, 30, 0, 56, 30, 56).fillTriangle(166, 30, 150, 56, 180, 56);
  });
  bake(scene, 'e_big', 100, 78, (g) => {
    blob(g, 100, 78, 0x9a6bff, 0xd9c8ff); eyes(g, 50, 30, 14, 9);
    g.fillStyle(0xffffff, 1).fillTriangle(30, 8, 38, 24, 22, 24).fillTriangle(70, 8, 78, 24, 62, 24);
  });
  bake(scene, 'e_crow', 60, 44, (g) => {
    g.fillStyle(0x3a5fb0, 1).fillEllipse(30, 24, 38, 28);
    g.fillStyle(0x2b4a8c, 1).fillTriangle(6, 14, 26, 22, 14, 36).fillTriangle(54, 14, 34, 22, 46, 36);
    g.fillStyle(0xffc23a, 1).fillTriangle(44, 22, 56, 26, 44, 30);
    eyes(g, 30, 20, 7, 5);
  });
  bake(scene, 'e_cat', 130, 106, (g) => {
    blob(g, 130, 106, 0xffb04d, 0xfff0d0);
    g.fillStyle(0xffb04d, 1).fillTriangle(16, 40, 34, 4, 50, 34).fillTriangle(114, 40, 96, 4, 80, 34);
    eyes(g, 65, 44, 20, 12);
    g.fillStyle(0xff6b8a, 1).fillTriangle(60, 62, 70, 62, 65, 70);
  });
  bake(scene, 'e_general', 170, 190, (g) => {
    g.fillStyle(0x2b2622, 0.2).fillEllipse(85, 184, 110, 12);
    g.fillStyle(0x4b6cc8, 1).fillRoundedRect(40, 60, 90, 110, 18);
    g.fillStyle(0x8fa8e8, 1).fillRoundedRect(52, 74, 66, 50, 12);
    g.fillStyle(0xd8e2ff, 1).fillCircle(85, 40, 30);
    g.fillStyle(0x4b6cc8, 1).fillRect(55, 20, 60, 16).fillTriangle(85, -2, 70, 20, 100, 20);
    eyes(g, 85, 44, 12, 8);
    g.fillStyle(0xe05a5a, 1).fillRoundedRect(0, 84, 46, 76, 10);            // 盾
    g.lineStyle(4, 0xffffff, 0.9).strokeRoundedRect(4, 88, 38, 68, 8);
    g.lineStyle(6, 0x8a6035, 1).lineBetween(150, 20, 150, 180);              // 矛
    g.fillStyle(0xe8eef8, 1).fillTriangle(150, 0, 140, 26, 160, 26);
  });
  bake(scene, 'beast', 64, 56, (g) => { blob(g, 64, 56, 0xc9a35a, 0xf1dca0); eyes(g, 32, 22, 9, 6); });
  // ---- 特效用的基本形 ----
  bake(scene, 'ring', 256, 256, (g) => { g.lineStyle(10, 0xffffff, 1).strokeCircle(128, 128, 120); });
  bake(scene, 'disc', 256, 256, (g) => { g.fillStyle(0xffffff, 1).fillCircle(128, 128, 126); });
  if (!scene.textures.exists('glow')) {                  // 柔光團：中心亮、邊緣淡出（疊加混合用，做發光、閃光、尾焰）
    const c = scene.textures.createCanvas('glow', 128, 128), x = c.getContext(), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); c.refresh();
  }
  buildVfxTextures(scene);                                // 巨岩特效的碎石、塵土、地裂（vfxtex.js）
  bake(scene, 'dot', 14, 14, (g) => { g.fillStyle(0xffffff, 1).fillCircle(7, 7, 7); });
  bake(scene, 'arrow', 38, 8, (g) => {
    g.fillStyle(0x8a5a2b, 1).fillRect(0, 3, 30, 2).fillStyle(0xdddddd, 1).fillTriangle(38, 4, 28, 0, 28, 8);
  });
  // ---- 牌（美術 v2）：紙卡＋墨框＋上方元素色帶；稀有度＝內框顏色，傳說再加一圈金框 ----
  for (const el of ELEMENTS) {
    for (let r = 0; r < TIER_COLOR.length; r++) {
      bake(scene, `card_${el}_${r}`, 80, 116, (g) => {
        g.fillStyle(0x2b2622, 0.85).fillRoundedRect(5, 6, 74, 108, 7);                 // 錯位陰影
        g.fillStyle(0xf6eedb, 1).fillRoundedRect(1, 1, 74, 108, 7);                    // 紙
        g.fillStyle(EL_COLOR[el], 0.55).fillRoundedRect(5, 5, 66, 56, { tl: 5, tr: 5, bl: 0, br: 0 });   // 元素色帶（圖示在這裡）
        g.fillStyle(EL_COLOR[el], 0.9).fillRect(5, 59, 66, 3);
        if (r > 0) g.lineStyle(3, TIER_COLOR[r], 1).strokeRoundedRect(5, 5, 66, 100, 5);  // 稀有度內框
        if (r === 3) g.lineStyle(2, TIER_COLOR[r], 1).strokeRoundedRect(9, 9, 58, 92, 4);
        g.lineStyle(3, 0x2b2622, 1).strokeRoundedRect(1, 1, 74, 108, 7);                // 墨框
      });
    }
  }
}
