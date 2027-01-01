// 遊戲引擎（2027-01-02 Steve：整個遊戲要更順暢）：整個網頁只開一次，圖在首頁就先載好、分批送進顯示卡。
// 以前每打一場都把 Phaser 整個拆掉重建，一百多張圖重新解碼上傳，慢的手機每場要等三四秒。現在每場只換一個新的戰場場景，貼圖留著。
import { BattleScene } from './scene.js?v=7e9d90de';
import { battleArt, needOf, restArt } from './needs.js?v=7e9d90de';
import { warmSteps } from './textures.js?v=7e9d90de';
import { ART_V } from '../../assets/art/list.js?v=7e9d90de';

let game = null, warm = null, hurry = false, want = null, frac = 0, token = 0;
export const engine = () => game;
// 滿版：遊戲設計是 720x1280（9:16）。比 9:16 更瘦長的螢幕（現在的 iPhone 約 9:19.5）把畫布加高到剛好填滿，scene._fillScreen 負責補背景；
// 比 9:16 寬的（電腦、平板）維持 1280，兩側由 CSS 的模糊背景補。
function gameHeight() {
  const box = document.getElementById('game'), w = (box && box.clientWidth) || innerWidth, h = (box && box.clientHeight) || innerHeight;
  const a = w / h;
  return a < 720 / 1280 ? Math.min(1760, Math.round(720 / a)) : 1280;
}
const refit = () => { const h = gameHeight(); if (game && game.scale && game.scale.height !== h) game.scale.setGameSize(720, h); };
window.addEventListener('resize', () => setTimeout(refit, 60));      // 手機網址列收起、轉向時畫布跟著換高度
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(refit, 60));

const tell = (v) => { frac = v; if (want && want.onProgress) want.onProgress(v); };

// 預備場景：載圖，再把程式畫的貼圖一幀畫一點（不然首頁會頓一下）
class Warm extends Phaser.Scene {
  constructor() { super('warm'); }
  init(d) { this.need = d.need; this.done = d.done; }
  preload() {
    this.load.on('progress', (v) => tell(v * 0.9));
    for (const k of battleArt(this.need)) if (!this.textures.exists(k)) this.load.image(k, `assets/art/${k}.webp?v=${ART_V}`);
  }
  create() { this.steps = warmSteps(this); this.total = this.steps.length; }
  update() {
    const t = performance.now();
    while (this.steps.length && performance.now() - t < (hurry ? 60 : 6)) this.steps.shift()();
    tell(0.9 + 0.1 * (1 - this.steps.length / this.total));
    if (!this.steps.length && this.done) { const f = this.done; this.done = null; f(); }
  }
}

// 其他關卡、其他主角的圖：一次一張抓進瀏覽器暫存（不解碼、不進顯示卡），換關卡時就不用等網路。開打中也繼續，但只用最低的優先順序
let resting = false;
async function fetchRest() {
  if (resting || (navigator.connection && navigator.connection.saveData)) return;      // 開了省流量就不偷抓
  resting = true;
  for (const k of restArt()) { if (game && game.textures.exists(k)) continue; try { await (await fetch(`assets/art/${k}.webp?v=${ART_V}`, { priority: 'low' })).blob(); } catch (e) { return; } }
}

function open(need) {
  game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: 720, height: gameHeight(), backgroundColor: '#8fd8ff',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    fps: { target: 60, smoothStep: true },
    input: { activePointers: 2 },
    loader: { maxParallelDownloads: 12 },
    scene: [],
  });
  if (/[?&]debug/.test(location.search)) window.__phaser = game;      // 測試量幀數與特效數用
  warm = new Promise((ok) => game.scene.add('warm', Warm, true, { need, done: () => { ok(); } })).then(() => { game.scene.remove('warm'); rest(); setTimeout(fetchRest, 1500); });
  return warm;
}
// 沒有在打的時候讓引擎睡著，首頁不耗電
const rest = () => { if (game && !want) setTimeout(() => { if (game && !want) game.loop.sleep(); }, 60); };
const show = (on) => { if (game && game.canvas) game.canvas.style.visibility = on ? '' : 'hidden'; };

export function warmUp(need) { if (!game) { open(need); show(false); } }

// 開一場。data 交給 BattleScene；引擎還沒備好就等它（data.onProgress 會收到進度）
export async function startBattle(data) {
  const my = ++token; want = data; hurry = true;
  const gl = game && game.renderer && game.renderer.gl;
  if (gl && gl.isContextLost()) { game.destroy(true); game = null; }      // 手機把顯示卡收回去過（放背景太久）：整個重開最保險
  if (!game) open(needOf(data.game));
  tell(frac); game.loop.wake(); await warm;
  while (my === token && game.scene.getScene('battle')) await new Promise((r) => requestAnimationFrame(r));
  if (my !== token) return;                                               // 等的時候已經離開或又開了一場
  refit(); show(true); game.loop.wake();
  game.scene.add('battle', BattleScene, true, data);
}
export function stopBattle() {
  token++; want = null;
  if (!game) return;
  show(false);
  if (game.scene.getScene('battle')) { game.scene.stop('battle'); game.scene.remove('battle'); }      // 先 stop 再 remove：各檔登記的收尾（shutdown）才會跑到
  if (warm) warm.then(rest);
}
