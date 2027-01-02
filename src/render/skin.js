// 戰場介面的外觀（2026-12-30 Steve：提升整個遊戲質感）：上方羊皮紙資訊欄、下方木頭牌桌、按鈕、進度條、符咒牌的貼圖與共用做法。
// 為什麼集中在這裡：原本文字、圓點、色塊按鈕各畫各的，四種按鈕四種長相。現在全部用同一套墨線、同一個光源（左上亮、右下暗）。
// 貼圖用 canvas 畫成 2～3 倍解析度再縮小顯示，手機上才不會糊。位置由 hud.js、hand-ui.js 決定，這裡不管版面。
import { ELEMENTS, EL_COLOR } from '../data/spells.js?v=87a4204d';

export const fit = (t, max, k = 1) => t.setScale(Math.min(k, max * k / Math.max(1, t.width * k)));      // 字太長就縮到框內（英文比中文長）
export const FONT = '"Noto Sans TC", sans-serif';
const INK = '#34241a';
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const shade = (c, k) => { const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

function canvas(scene, key, w, h, k, draw) {
  if (scene.textures.exists(key)) return key;
  const cv = scene.textures.createCanvas(key, w * k, h * k), x = cv.getContext();
  x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
  draw(x, w, h); cv.refresh();
  return key;
}

// ---- 按鈕：面、側邊厚度、上緣亮線、墨框；[面上色, 面下色, 側邊色, 字色] ----
const BTN = { paper: ['#fbf1da', '#e6d2a8', '#a98652', '#3a2a1c'], red: ['#e8573f', '#bf3324', '#7c1c12', '#fff3dc'], green: ['#5cb878', '#358a55', '#1f5a36', '#f4fff2'], blue: ['#5a86bd', '#35598c', '#1e3658', '#f0f6ff'], dark: ['#7c6c59', '#5a4c3e', '#372c22', '#efe2c8'] };
function btnTex(scene, w, h, color) {
  const [c0, c1, side] = BTN[color];
  return canvas(scene, `btn_${color}_${w}x${h}`, w + 6, h + 10, 2, (x) => {
    x.fillStyle = 'rgba(30,18,8,.28)'; rr(x, 4, 7, w, h, 11); x.fill();                 // 落在底下的影子
    x.fillStyle = side; rr(x, 3, 3, w, h + 2, 11); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();      // 側邊厚度
    const g = x.createLinearGradient(0, 3, 0, h - 2); g.addColorStop(0, c0); g.addColorStop(1, c1);
    x.fillStyle = g; rr(x, 3, 3, w, h - 4, 11); x.fill(); x.stroke();
    x.save(); rr(x, 3, 3, w, h - 4, 11); x.clip();
    x.strokeStyle = 'rgba(60,34,14,.13)'; x.lineWidth = 1.3; const r = rnd(w * 7 + h);              // 木紋
    for (let i = 0; i < 4; i++) { const y = 10 + r() * (h - 18), a = r() * w * 0.5; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + w * 0.25, y + 3 - r() * 6, a + w * (0.3 + r() * 0.3), y); x.stroke(); }
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(14, 6.6); x.lineTo(w - 8, 6.6); x.stroke();
  });
}
// 圖示：暫停、聲音開關、快轉
const ICONS = {
  voice: (x) => { x.beginPath(); x.roundRect(3, 6, 26, 17, 6); x.fill(); x.beginPath(); x.moveTo(9, 21); x.lineTo(8, 28); x.lineTo(16, 22); x.closePath(); x.fill(); x.fillStyle = '#fff3dc'; for (const i of [10, 16, 22]) { x.beginPath(); x.arc(i, 14.5, 2, 0, 6.3); x.fill(); } },
  novoice: (x) => { ICONS.voice(x); x.lineCap = 'round'; x.strokeStyle = '#fff3dc'; x.lineWidth = 7; x.beginPath(); x.moveTo(5, 28); x.lineTo(27, 4); x.stroke(); x.strokeStyle = '#c0392b'; x.lineWidth = 3.4; x.stroke(); },
  pause: (x) => { rr(x, 9, 7, 6, 18, 2); x.fill(); rr(x, 18, 7, 6, 18, 2); x.fill(); },
  sound: (x) => { x.beginPath(); x.moveTo(5, 13); x.lineTo(10, 13); x.lineTo(17, 7); x.lineTo(17, 25); x.lineTo(10, 19); x.lineTo(5, 19); x.closePath(); x.fill(); x.lineWidth = 2.6; x.beginPath(); x.arc(17, 16, 6, -0.9, 0.9); x.stroke(); x.beginPath(); x.arc(17, 16, 11, -0.9, 0.9); x.stroke(); },
  mute: (x) => { x.beginPath(); x.moveTo(5, 13); x.lineTo(10, 13); x.lineTo(17, 7); x.lineTo(17, 25); x.lineTo(10, 19); x.lineTo(5, 19); x.closePath(); x.fill(); x.lineWidth = 3; x.beginPath(); x.moveTo(21, 12); x.lineTo(29, 20); x.moveTo(29, 12); x.lineTo(21, 20); x.stroke(); },
};
const iconTex = (scene, name) => canvas(scene, `ico_${name}`, 32, 32, 3, (x) => { x.fillStyle = x.strokeStyle = '#3a2a1c'; ICONS[name](x); });

// 一顆按鈕。回傳 { box, label(字), color(名稱), icon(名稱), move(x,y), show(on) }；按下去會往下沉一點。pad：四周多留的可點範圍（畫布縮在手機上很小）
export function makeBtn(scene, { x, y, w, h, color = 'paper', text = '', size = 20, icon = '', depth = 60, pad = 9, onDown }) {
  const bg = scene.add.image(0, 2, btnTex(scene, w, h, color)).setScale(0.5);
  const txt = scene.add.text(0, -1, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: BTN[color][3] }).setOrigin(0.5).setResolution(2);
  const box = scene.add.container(x, y, [bg, txt]).setDepth(depth);
  let ic = null, cur = color;
  const api = {
    box, bg, txt,
    label(s) { if (s !== api.s) { api.s = s; fit(txt.setText(s), w - 14); } return api; },
    color(c) { if (c !== cur) { cur = c; bg.setTexture(btnTex(scene, w, h, c)); txt.setColor(BTN[c][3]); } return api; },
    icon(n) { const k = iconTex(scene, n); if (!ic) box.add(ic = scene.add.image(0, -1, k).setScale(1 / 3 * Math.min(1.1, h / 40))); else if (ic.texture.key !== k) ic.setTexture(k); return api; },
    move(a, b) { api.y = b; box.setPosition(a, b); return api; },
    sit(b) { if (b !== api.y) { api.y = b; box.y = b; } return api; },            // 只在高度真的變了才動，不蓋掉按下去的回彈
    show(on) { box.setVisible(on); return api; },
  };
  api.y = y; fit(txt, w - 14);
  if (icon) api.icon(icon);
  bg.setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Rectangle(-pad * 2, -pad * 2, (w + 6 + pad * 2) * 2, (h + 10 + pad * 2) * 2), hitAreaCallback: Phaser.Geom.Rectangle.Contains });
  bg.on('pointerdown', () => { scene.tweens.killTweensOf(box); box.y = api.y + 4; scene.tweens.add({ targets: box, y: api.y, duration: 160, ease: 'Back.easeOut' }); if (onDown) onDown(); });
  return api;
}

// ---- 進度條：墨框、凹槽、亮面 ----
export function bar(g, x, y, w, h, k, color, light = shade(color, 0.45)) {
  const r = h / 2, f = Math.max(0, Math.min(1, k)) * w;
  g.fillStyle(0x34241a, 1).fillRoundedRect(x - 2.5, y - 2.5, w + 5, h + 5, r + 2.5).fillStyle(0x6b5743, 1).fillRoundedRect(x, y, w, h, r);
  if (f < 2) return;
  const rf = Math.min(r, f / 2);
  g.fillStyle(color, 1).fillRoundedRect(x, y, f, h, rf);
  if (f > h) g.fillStyle(light, 0.85).fillRoundedRect(x + r * 0.6, y + h * 0.16, f - r * 1.2, h * 0.28, h * 0.14);
}

// ---- 上方羊皮紙、下方木頭牌桌、牌的發亮框、符能小牌 ----
export const skinSteps = (scene) => ELEMENTS.map((el) => () => { for (let t = 0; t < 4; t++) cardTex(scene, el, t); });      // 首頁分批畫用
export function buildSkin(scene) {
  canvas(scene, 'hud_head', 720, 420, 1, (x, w, h) => {
    const b = h - 16, r = rnd(77), edge = () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, b); const q = rnd(31); for (let a = w; a >= 0; a -= 12) x.lineTo(a, b - 3 + q() * 5); x.lineTo(0, b); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(40,24,8,.55)'; x.shadowBlur = 11; x.shadowOffsetY = 4; edge(); x.fillStyle = '#efdfbb'; x.fill(); x.restore();
    x.save(); edge(); x.clip();
    const g = x.createLinearGradient(0, b - 260, 0, b); g.addColorStop(0, '#f8eed6'); g.addColorStop(0.7, '#f1e2c0'); g.addColorStop(1, '#dcc394'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(110,78,40,${0.03 + r() * 0.07})`; x.beginPath(); x.ellipse(r() * w, r() * h, 1 + r() * 5, 0.6 + r() * 1.6, r() * 3, 0, 7); x.fill(); }        // 紙的斑點與纖維
    x.restore();
    edge(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
  });
  canvas(scene, 'hud_tray', 720, 640, 1, (x, w, h) => {
    const r = rnd(911), g = x.createLinearGradient(0, 0, 0, 460); g.addColorStop(0, '#7a5433'); g.addColorStop(0.25, '#694628'); g.addColorStop(1, '#4b311c');
    x.fillStyle = g; x.fillRect(0, 8, w, h);
    for (let row = 0, y = 8; y < h; row++, y += 74) {                                              // 木板：每塊深淺不同、板縫、木紋、釘子
      x.fillStyle = `rgba(${row % 2 ? '255,214,150' : '20,8,0'},${0.05 + r() * 0.05})`; x.fillRect(0, y, w, 74);
      for (let i = 0; i < 9; i++) { const yy = y + 8 + r() * 60, a = r() * w; x.strokeStyle = `rgba(${r() < 0.5 ? '30,14,4' : '255,205,140'},${0.08 + r() * 0.1})`; x.lineWidth = 1 + r() * 1.4; x.beginPath(); x.moveTo(a - 170, yy); x.bezierCurveTo(a - 60, yy + r() * 9 - 4, a + 60, yy - r() * 9 + 4, a + 170, yy); x.stroke(); }
      x.fillStyle = 'rgba(20,9,2,.55)'; x.fillRect(0, y + 72, w, 2.5); x.fillStyle = 'rgba(255,220,170,.10)'; x.fillRect(0, y + 74.5, w, 1.5);
      for (const n of [16, w - 16]) { x.fillStyle = '#2a190c'; x.beginPath(); x.arc(n, y + 38, 4.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,225,170,.55)'; x.beginPath(); x.arc(n - 1.3, y + 36.6, 1.5, 0, 7); x.fill(); }
    }
    const s = x.createLinearGradient(0, 8, 0, 60); s.addColorStop(0, 'rgba(15,6,0,.5)'); s.addColorStop(1, 'rgba(15,6,0,0)'); x.fillStyle = s; x.fillRect(0, 8, w, 60);
    x.fillStyle = '#a77a45'; x.fillRect(0, 1, w, 11); x.fillStyle = 'rgba(255,236,190,.65)'; x.fillRect(0, 2.5, w, 2.5); x.fillStyle = INK; x.fillRect(0, 0, w, 2.5); x.fillRect(0, 11, w, 3);      // 桌緣
  });
  canvas(scene, 'chip', 108, 34, 2, (x, w, h) => { rr(x, 2, 2, w - 4, h - 4, 15); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9c497'); g.addColorStop(1, '#f6e9c8'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(52,36,26,.8)'; x.lineWidth = 2; x.stroke(); });
  canvas(scene, 'socket', 44, 44, 2, (x) => { x.beginPath(); x.arc(22, 22, 18, 0, 7); const g = x.createRadialGradient(22, 26, 3, 22, 22, 18); g.addColorStop(0, '#4b3420'); g.addColorStop(1, '#23150a'); x.fillStyle = g; x.fill(); x.strokeStyle = '#c99a55'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(22, 22, 20, 0, 7); x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke(); });
  canvas(scene, 'card_glow', 124, 160, 2, (x, w, h) => { x.shadowColor = '#fff'; x.fillStyle = '#fff'; for (const b of [30, 18, 9]) { x.shadowBlur = b; rr(x, 21, 21, w - 42, h - 42, 10); x.fill(); } });
  for (const el of ELEMENTS) for (let t = 0; t < 4; t++) cardTex(scene, el, t);
}

// ---- 符咒牌（80x116 的 3 倍圖）：外框材質＝稀有度（木、銀藍、紫晶、金），圖窗有元素色的光，底部一排寶石標階級 ----
const FRAME = [['#c9a873', '#8c6a3c'], ['#a9c6e6', '#3f6ea6'], ['#cfa4ee', '#73409f'], ['#ffe594', '#c98a17']];
function cardTex(scene, el, t) {
  canvas(scene, `card_${el}_${t}`, 80, 116, 3, (x) => {
    const c = EL_COLOR[el], [f0, f1] = FRAME[t];
    x.save(); x.shadowColor = 'rgba(12,5,0,.6)'; x.shadowBlur = 12; x.shadowOffsetY = 7; x.fillStyle = f1; rr(x, 4, 3, 72, 108, 8); x.fill(); x.restore();
    let g = x.createLinearGradient(4, 3, 76, 111); g.addColorStop(0, f0); g.addColorStop(0.5, f1); g.addColorStop(1, f0); x.fillStyle = g; rr(x, 4, 3, 72, 108, 8); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#f7ecd2'; rr(x, 8.5, 7.5, 63, 99, 5); x.fill(); x.lineWidth = 1.3; x.stroke();
    x.save(); rr(x, 10.5, 9.5, 59, 53, 3.5); x.clip();                                                  // 圖窗：中心亮、四角深，加放射光
    g = x.createRadialGradient(40, 34, 3, 40, 36, 44); g.addColorStop(0, hex(shade(c, 0.78))); g.addColorStop(0.55, hex(shade(c, 0.25))); g.addColorStop(1, hex(shade(c, -0.42))); x.fillStyle = g; x.fillRect(8, 7, 66, 58);
    x.translate(40, 36); x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); x.beginPath(); x.moveTo(0, 0); x.lineTo(-6, -60); x.lineTo(6, -60); x.closePath(); x.fill(); }
    x.restore();
    rr(x, 10.5, 9.5, 59, 53, 3.5); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(11, 5.3); x.lineTo(68, 5.3); x.stroke();                      // 外框上緣亮線
    if (t > 0) for (const [a, b] of [[8, 7], [72, 7], [8, 107], [72, 107]]) { x.beginPath(); x.moveTo(a, b - 5); x.lineTo(a + 5, b); x.lineTo(a, b + 5); x.lineTo(a - 5, b); x.closePath(); x.fillStyle = f0; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.3; x.stroke(); }      // 稀有以上：四角鑲菱形
  });
}
