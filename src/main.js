// 啟動與畫面切換：首頁 → 遊戲 → 結算 → 修煉。存檔只寫在 localStorage（沒有登入）。
import { newGame, runResult, snapshot } from './core/game.js?v=2812231f';
import { CFG } from './core/config.js?v=2812231f';
import { BattleScene } from './render/scene.js?v=2812231f';
import { loadProfile, saveProfile, settleRun } from './meta/profile.js?v=2812231f';
import { renderHome } from './ui/home.js?v=2812231f';
import { renderUpgrade } from './ui/upgrade.js?v=2812231f';
import { renderHero } from './ui/hero.js?v=2812231f';
import { renderRank } from './ui/rank.js?v=2812231f';
import { renderShop } from './ui/shop.js?v=2812231f';
import { submitScore, ERR_TEXT } from './net/rank.js?v=2812231f';
import { renderBackup } from './ui/backup.js?v=2812231f';
import { renderCodex } from './ui/codex.js?v=2812231f';
import { renderStages } from './ui/stages.js?v=2812231f';
import { initAudio } from './render/audio.js?v=2812231f';
import { renderOver } from './ui/over.js?v=2812231f';
import { showPick } from './ui/pick.js?v=2812231f';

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
const MODE_KEY = 'shadow-td-fun', PENDING_KEY = 'shadow-td-pending';
let fun = storage.getItem(MODE_KEY) === '1';                    // 完全娛樂模式（不用答題）
const clearedOf = () => (fun ? profile.funCleared : profile.cleared);
const nextStage = () => Math.min(CFG.MAX_STAGE, clearedOf() + 1);
let stage = nextStage();                                        // 這次要打第幾關（預設是下一個還沒通關的）
let notice = '';
const save = () => saveProfile(storage, profile);

const ctx = () => ({
  profile, stage, fun, notice,
  onStages: showStages,
  onMode: (v) => { fun = v; storage.setItem(MODE_KEY, v ? '1' : '0'); stage = nextStage(); showHome(); },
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
function showStages() {
  stopGame(); ui.classList.add('show');
  renderStages(ui, { profile, stage, fun, onBack: showHome, onPickStage: (n) => { stage = n; showHome(); } });
}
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
  stage = Math.min(stage, nextStage());
  notice = '';
  const g = newGame((Math.random() * 1e9) | 0, { stage, FUN: fun }, profile);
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
    onWave: (game) => storage.setItem(PENDING_KEY, JSON.stringify(snapshot(game))),     // 每過一波暫存
    onPick: (game, done) => showPick(pickUi, game, done),
    onOver: (game) => {
      const sum = settleRun(profile, runResult(game));
      save();
      storage.setItem(PENDING_KEY, '');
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

// 上次打到一半就離開：把已經過關的波數獎勵補發
function claimPending() {
  try {
    const run = JSON.parse(storage.getItem(PENDING_KEY) || 'null');
    if (!run || !(run.wave > 1)) return;
    const sum = settleRun(profile, run);
    save();
    notice = `上次第 ${run.stage} 關打到第 ${run.wave} 波就離開了，補發金幣 ${sum.ling}`;
  } catch (e) { /* 暫存壞掉就丟掉 */ }
  storage.setItem(PENDING_KEY, '');
}

async function boot() {
  claimPending();
  stage = nextStage();
  const wait = new Promise((r) => setTimeout(r, 2500));
  try { await Promise.race([document.fonts.load('900 24px "Noto Sans TC"', '火水土風'), wait]); } catch (e) { /* 字型載不到就用系統字 */ }
  showHome();
}

boot();
