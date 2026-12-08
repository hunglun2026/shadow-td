// 啟動與畫面切換：首頁 → 遊戲 → 結算 → 修煉。存檔只寫在 localStorage（沒有登入）。
import { newGame, runResult } from './core/game.js?v=3e905f2f';
import { CFG } from './core/config.js?v=3e905f2f';
import { BattleScene } from './render/scene.js?v=3e905f2f';
import { loadProfile, saveProfile, settleRun } from './meta/profile.js?v=3e905f2f';
import { renderHome } from './ui/home.js?v=3e905f2f';
import { renderUpgrade } from './ui/upgrade.js?v=3e905f2f';
import { renderHero } from './ui/hero.js?v=3e905f2f';
import { renderRank } from './ui/rank.js?v=3e905f2f';
import { renderShop } from './ui/shop.js?v=3e905f2f';
import { submitScore, ERR_TEXT } from './net/rank.js?v=3e905f2f';
import { renderBackup } from './ui/backup.js?v=3e905f2f';
import { renderCodex } from './ui/codex.js?v=3e905f2f';
import { initAudio } from './render/audio.js?v=3e905f2f';
import { renderOver } from './ui/over.js?v=3e905f2f';
import { showPick } from './ui/pick.js?v=3e905f2f';

const $ = (id) => document.getElementById(id);
const ui = $('ui'), pickUi = $('pickui');
let phaser = null;

// localStorage 在無痕或被擋時會丟錯，退回記憶體（關掉分頁就沒了，但至少不會壞）
const storage = (() => {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return localStorage; } catch (e) {
    const m = {};
    return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } };
  }
})();
let profile = loadProfile(storage);
let stage = Math.min(CFG.MAX_STAGE, profile.cleared + 1);      // 這次要打第幾關（預設是下一個還沒通關的）
const save = () => saveProfile(storage, profile);

const ctx = () => ({
  profile, stage,
  onStage: (n) => { stage = n; showHome(); },
  onName: (n) => { profile.name = n; save(); },
  onStart: startRun,
  onUpgrade: showUpgrade,
  onHero: showHero,
  onRank: showRank,
  onShop: showShop,
  onBackup: showBackup,
  onCodex: showCodex,
  onHome: showHome,
});

function showHome() { stopGame(); ui.classList.add('show'); renderHome(ui, ctx()); }
function showUpgrade() {
  stopGame(); ui.classList.add('show');
  renderUpgrade(ui, { profile, onBack: showHome, onHero: showHero, onChange: save });
}
function showHero() {
  stopGame(); ui.classList.add('show');
  renderHero(ui, { profile, onBack: showHome, onUpgrade: showUpgrade, onShop: showShop, onChange: save });
}
function showRank() {
  stopGame(); ui.classList.add('show');
  renderRank(ui, { onBack: showHome });
}
function showShop() {
  stopGame(); ui.classList.add('show');
  renderShop(ui, { profile, onBack: showHero, onChange: save });
}
function showCodex() {
  ui.classList.add('show');
  renderCodex(ui, { onBack: showHome });
}
function showBackup() {
  ui.classList.add('show');
  renderBackup(ui, { profile, onBack: showHome, onRestore: (p) => { profile = p; save(); } });
}

function stopGame() {
  if (phaser) { phaser.destroy(true); phaser = null; }
  pickUi.classList.remove('show');
}

function startRun() {
  stopGame();
  ui.classList.remove('show');
  stage = Math.min(stage, profile.cleared + 1, CFG.MAX_STAGE);
  const g = newGame((Math.random() * 1e9) | 0, { stage }, profile);
  if (/[?&]debug/.test(location.search)) window.__g = g;      // 測試與除錯用：網址要帶 ?debug，一般玩家的主控台拿不到
  phaser = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: 720, height: 1280, backgroundColor: '#8fd8ff',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    fps: { target: 60, smoothStep: true },
    input: { activePointers: 2 },
    scene: [],
  });
  phaser.scene.add('battle', BattleScene, true, {
    game: g,
    onPick: (game, done) => showPick(pickUi, game, done),
    onOver: (game) => {
      const sum = settleRun(profile, runResult(game));
      save();
      ui.classList.add('show');
      submitScore(profile).then((r) => {                       // 送排行榜（背景進行，連不上也不影響）
        const el = document.getElementById('rankline');
        if (!el || r.skipped) { if (el && r.skipped) el.textContent = profile.name ? '' : '取個綽號、通關後就能上排行榜'; return; }
        el.textContent = r.ok ? (r.rank ? `排行榜第 ${r.rank} 名（已通關第 ${r.cleared} 關）` : '已送出成績') : (ERR_TEXT[r.error] || '');
      });
      renderOver(ui, { ...ctx(), g: game, sum, onAgain: startRun, onNext: () => { stage = Math.min(CFG.MAX_STAGE, game.stage + 1); startRun(); } });
    },
  });
}

document.addEventListener('pointerdown', initAudio);          // 瀏覽器要等第一次點擊才能發聲

async function boot() {
  const wait = new Promise((r) => setTimeout(r, 2500));
  try { await Promise.race([document.fonts.load('900 24px "Noto Sans TC"', '火水土風'), wait]); } catch (e) { /* 字型載不到就用系統字 */ }
  showHome();
}

boot();
