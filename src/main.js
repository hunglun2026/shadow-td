// 啟動與畫面切換：首頁 → 遊戲 → 結算 → 修煉。存檔只寫在 localStorage（沒有登入）。
import { newGame, runResult } from './core/game.js?v=9f016b10';
import { CFG } from './core/config.js?v=9f016b10';
import { BattleScene } from './render/scene.js?v=9f016b10';
import { loadProfile, saveProfile, settleRun } from './meta/profile.js?v=9f016b10';
import { renderHome } from './ui/home.js?v=9f016b10';
import { renderUpgrade } from './ui/upgrade.js?v=9f016b10';
import { renderHero } from './ui/hero.js?v=9f016b10';
import { renderBackup } from './ui/backup.js?v=9f016b10';
import { renderCodex } from './ui/codex.js?v=9f016b10';
import { initAudio } from './render/audio.js?v=9f016b10';
import { renderOver } from './ui/over.js?v=9f016b10';
import { showPick } from './ui/pick.js?v=9f016b10';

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
  renderHero(ui, { profile, onBack: showHome, onUpgrade: showUpgrade, onChange: save });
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
  window.__g = g;                                        // 測試與除錯用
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
