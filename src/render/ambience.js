// 戰場的光影與氣氛（2026-12-30 Steve：提升整個遊戲質感）：角色與怪腳下的影子、慢慢飄過的雲影、依場景不同的飄浮物、四周壓暗。
// 只畫，不碰規則。全部物件開局建好、每幀只搬位置（防卡頓）；換主題只改這裡的 AIR 表。
import { THEMES } from '../data/stages.js?v=00d86492';
import { W } from './layout.js?v=00d86492';

// 每個場景飄什麼：k 貼圖、tint、n 幾個、w 寬度範圍、vx vy 每秒移動、sway 左右擺幅、a 透明度、add 疊加發光
const AIR = {
  草原: { k: 'ink_leaf_1', tint: 0xffffff, n: 7, w: [9, 16], vx: 26, vy: 20, sway: 26, a: 0.75, spin: 0.9 },
  沙漠: { k: 'glow', tint: 0xfff0c4, n: 16, w: [8, 20], vx: 85, vy: 8, sway: 10, a: 0.55, spin: 0 },
  雪原: { k: 'glow', tint: 0xffffff, n: 26, w: [9, 20], vx: -16, vy: 58, sway: 22, a: 0.95, spin: 0 },
  火山: { k: 'ink_ember', tint: 0xffa040, n: 16, w: [4, 8], vx: 10, vy: -62, sway: 18, a: 0.9, spin: 0 },
};
const mod = (v, m) => ((v % m) + m) % m;

export function buildAmbienceTextures(scene) {
  const canvas = (key, w, h, draw) => { if (scene.textures.exists(key)) return; const c = scene.textures.createCanvas(key, w, h); draw(c.getContext(), w, h); c.refresh(); };
  const soft = (x, cx, cy, r, c, a, sy = 1) => { x.save(); x.translate(cx, cy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.55, `rgba(${c},${a * 0.72})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); };
  canvas('shade', 96, 36, (x) => soft(x, 48, 18, 47, '40,28,18', 0.62, 0.36));
  canvas('cloud_shade', 512, 256, (x) => [[170, 130, 130], [290, 110, 140], [380, 145, 110], [240, 160, 120]].forEach(([a, b, r]) => soft(x, a, b, r, '30,40,60', 0.4, 0.55)));
  canvas('vignette', 180, 320, (x, w, h) => {
    x.save(); x.scale(1, h / w); const g = x.createRadialGradient(w / 2, w / 2, w * 0.36, w / 2, w / 2, w * 0.74); g.addColorStop(0, 'rgba(40,24,10,0)'); g.addColorStop(1, 'rgba(40,24,10,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.restore();
  });
}

export class Ambience {
  constructor(scene, game) {
    this.scene = scene;
    const theme = THEMES[game.look ? game.look.theme : ((game.stage || 1) - 1) % THEMES.length].name, A = this.A = AIR[theme] || AIR.草原;
    this.clouds = [0, 1].map((i) => scene.add.image(0, 0, 'cloud_shade').setDepth(3).setAlpha(0.32).setScale(1.5 + i * 0.5, 1.2 + i * 0.3));
    this.bits = Array.from({ length: A.n }, (_, i) => {
      const im = scene.add.image(0, 0, A.k).setTint(A.tint).setDepth(i % 3 ? 12.6 : 4), w = A.w[0] + Math.random() * (A.w[1] - A.w[0]);
      im.setScale(w / im.frame.width).setAlpha(A.a * (0.55 + 0.45 * Math.random()));
      return { im, x: Math.random() * 900, y: Math.random() * 860, k: 0.7 + Math.random() * 0.6, p: Math.random() * 6.28 };
    });
    this.vig = scene.add.image(W / 2, 640, 'vignette').setDepth(13.5);
    this.shades = [];                                      // 影子池：每幀依序拿，剩下的藏起來
    this.nShade = 0;
  }

  // 每幀：先 begin，畫怪與角色時各呼叫一次 shade，最後 end
  begin() { this.nShade = 0; }
  shade(x, y, w, a = 1) {
    let s = this.shades[this.nShade];
    if (!s) this.shades.push(s = this.scene.add.image(0, 0, 'shade').setDepth(9.5));
    s.setVisible(true).setPosition(x, y).setScale(w / 96).setAlpha(a);
    this.nShade++;
  }
  end(now, camH) {
    for (let i = this.nShade; i < this.shades.length; i++) this.shades[i].setVisible(false);
    const t = now / 1000, A = this.A;
    this.clouds.forEach((c, i) => c.setPosition(mod(t * (11 + i * 5) + i * 760, 1700) - 480, 330 + i * 300));
    for (const b of this.bits) b.im.setPosition(mod(b.x + t * A.vx * b.k, 780) - 30 + Math.sin(t * 1.1 * b.k + b.p) * A.sway, 100 + mod(b.y + t * A.vy * b.k, 860)).setRotation(b.p + t * A.spin * b.k);
    this.vig.setDisplaySize(W, camH);
  }
}
