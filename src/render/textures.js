// 用程式畫的佔位美術（明亮卡通）。之後換成正式圖集，只要把這裡的 key 對到圖就行。
import { ELEMENTS, EL_COLOR, RARITY_COLOR, MAX_RARITY } from '../data/spells.js?v=c0587c82';

const css = (n) => n;   // 顏色一律用 0xRRGGBB 數字

function makeG(scene) { return scene.make.graphics({ x: 0, y: 0, add: false }); }

function bake(scene, key, w, h, draw) {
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
  g.fillStyle(0x3a2a52, 0.18).fillEllipse(w / 2, h - 4, w * 0.8, 10);       // 影子
  g.fillStyle(body, 1).fillEllipse(w / 2, h / 2 + 2, w * 0.92, h * 0.8);
  g.fillStyle(belly, 1).fillEllipse(w / 2, h * 0.62, w * 0.6, h * 0.4);
  g.lineStyle(3, 0x3a2a52, 0.7).strokeEllipse(w / 2, h / 2 + 2, w * 0.92, h * 0.8);
}

export function buildTextures(scene) {
  // ---- 背景：天空、遠山、草地 ----
  bake(scene, 'bg', 1280, 720, (g) => {
    g.fillGradientStyle(0x8fd8ff, 0x8fd8ff, 0xe6f8ff, 0xe6f8ff, 1).fillRect(0, 0, 1280, 500);
    g.fillStyle(0xfff3b0, 1).fillCircle(1080, 110, 54);
    g.fillStyle(0xffffff, 0.9);
    for (const [x, y, s] of [[260, 90, 1], [640, 150, 0.8], [900, 70, 0.7]]) {
      g.fillEllipse(x, y, 160 * s, 46 * s).fillEllipse(x + 40 * s, y - 16 * s, 110 * s, 40 * s);
    }
    g.fillStyle(0xa5dfa0, 1).fillEllipse(300, 500, 760, 200).fillEllipse(900, 510, 880, 230);
    g.fillStyle(0x7fcf7a, 1).fillRect(0, 484, 1280, 236);                                 // 草地
    g.fillStyle(0xb98b5a, 1).fillRect(0, 520, 1280, 200);                                // 泥土
    g.fillStyle(0xa57747, 1).fillRect(0, 520, 1280, 8);
    g.fillStyle(0x6bbf66, 1).fillRect(0, 484, 1280, 10);
    g.fillStyle(0xd9b07a, 1).fillRect(0, 286, 215, 200).fillStyle(0x7fcf7a, 1).fillRect(0, 280, 215, 14);   // 左側高台
    g.lineStyle(3, 0x8a6035, 0.6).strokeRect(0, 286, 215, 200);
  });
  // ---- 主角（弓箭手）----
  bake(scene, 'hero', 64, 92, (g) => {
    g.fillStyle(0x3a2a52, 0.18).fillEllipse(32, 88, 44, 8);
    g.fillStyle(0x4a7de0, 1).fillRoundedRect(14, 38, 36, 46, 10);
    g.fillStyle(0xffd9b0, 1).fillCircle(32, 26, 18);
    g.fillStyle(0x2f4aa0, 1).fillEllipse(32, 12, 44, 20);
    g.fillStyle(0x2b2140, 1).fillCircle(26, 28, 2.5).fillCircle(38, 28, 2.5);
    g.lineStyle(4, 0x8a5a2b, 1).beginPath().arc(50, 52, 24, -1.3, 1.3).strokePath();
    g.lineStyle(2, 0xffffff, 1).lineBetween(54, 31, 54, 73);
  });
  // ---- 怪 ----
  bake(scene, 'e_beetle', 56, 44, (g) => { blob(g, 56, 44, 0xff9a4d, 0xffd9a8); eyes(g, 28, 18, 8, 6); });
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
    g.fillStyle(0x3a2a52, 0.2).fillEllipse(85, 184, 110, 12);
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
  bake(scene, 'dot', 14, 14, (g) => { g.fillStyle(0xffffff, 1).fillCircle(7, 7, 7); });
  bake(scene, 'arrow', 38, 8, (g) => {
    g.fillStyle(0x8a5a2b, 1).fillRect(0, 3, 30, 2).fillStyle(0xdddddd, 1).fillTriangle(38, 4, 28, 0, 28, 8);
  });
  // ---- 牌：元素底色 + 稀有度外框 ----
  for (const el of ELEMENTS) {
    for (let r = 0; r <= MAX_RARITY; r++) {
      bake(scene, `card_${el}_${r}`, 78, 114, (g) => {
        g.fillStyle(0x3a2a52, 0.25).fillRoundedRect(3, 5, 74, 108, 12);
        g.fillStyle(RARITY_COLOR[r], 1).fillRoundedRect(0, 0, 74, 108, 12);
        g.fillStyle(EL_COLOR[el], 1).fillRoundedRect(5, 5, 64, 98, 9);
        g.fillStyle(0xffffff, 0.35).fillRoundedRect(5, 5, 64, 34, { tl: 9, tr: 9, bl: 0, br: 0 });
      });
    }
  }
}
