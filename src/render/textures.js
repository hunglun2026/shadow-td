// 用程式畫的佔位美術。正式美術在 assets/art（tools/build_art.py 產生），同名的會先載入，這裡就跳過不畫。
import { SHIFT } from './layout.js?v=87a4204d';
import { THEMES } from '../data/stages.js?v=87a4204d';
import { buildVfxTextures } from './vfxtex.js?v=87a4204d';
import { buildInkTextures } from './inkfx.js?v=87a4204d';
import { buildToon, TOON } from './toon.js?v=87a4204d';
import { buildAmbienceTextures } from './ambience.js?v=87a4204d';
import { buildSkin, skinSteps } from './skin.js?v=87a4204d';
import { ART_H } from '../../assets/art/list.js?v=87a4204d';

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

// 首頁分批畫（engine.js 一幀畫一點）：最重的逐格動畫一種一步，最後一步補齊其他
export const warmSteps = (scene) => [...TOON.map((n) => () => buildToon(scene, [n])), ...skinSteps(scene), () => buildSkin(scene), () => buildInkTextures(scene), () => buildAmbienceTextures(scene), () => buildVfxTextures(scene), () => buildTextures(scene)];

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
  // ---- 小靈獸（怪物一律用姿勢表，foeview.js）----
  bake(scene, 'beast', 64, 56, (g) => { blob(g, 64, 56, 0xc9a35a, 0xf1dca0); eyes(g, 32, 22, 9, 6); });
  // ---- 特效用的基本形 ----
  bake(scene, 'ring', 256, 256, (g) => { g.lineStyle(10, 0xffffff, 1).strokeCircle(128, 128, 120); });
  bake(scene, 'disc', 256, 256, (g) => { g.fillStyle(0xffffff, 1).fillCircle(128, 128, 126); });
  if (!scene.textures.exists('glow')) {                  // 柔光團：中心亮、邊緣淡出（疊加混合用，做發光、閃光、尾焰）
    const c = scene.textures.createCanvas('glow', 128, 128), x = c.getContext(), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); c.refresh();
  }
  buildSkin(scene);                                       // 介面與符咒牌（skin.js）
  buildInkTextures(scene); buildToon(scene); buildAmbienceTextures(scene);  // 手繪粒子、影子與氣氛
  buildVfxTextures(scene);                                // 巨岩特效的碎石、塵土、地裂（vfxtex.js）
  bake(scene, 'dot', 14, 14, (g) => { g.fillStyle(0xffffff, 1).fillCircle(7, 7, 7); });
  bake(scene, 'arrow', 38, 8, (g) => {
    g.fillStyle(0x8a5a2b, 1).fillRect(0, 3, 30, 2).fillStyle(0xdddddd, 1).fillTriangle(38, 4, 28, 0, 28, 8);
  });
}
