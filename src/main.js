// 啟動：開始畫面、遊戲結束畫面、建立 Phaser
import { newGame } from './core/game.js';
import { BattleScene } from './render/scene.js';

const $ = (id) => document.getElementById(id);
let phaser = null;

function startRun() {
  const seed = (Math.random() * 1e9) | 0;
  const g = newGame(seed);
  window.__g = g;                                     // 測試與除錯用
  $('start').classList.remove('show');
  $('over').classList.remove('show');
  if (phaser) phaser.destroy(true);
  phaser = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: 1280, height: 720, backgroundColor: '#8fd8ff',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    fps: { target: 60, smoothStep: true },
    input: { activePointers: 2 },
    scene: [],
  });
  phaser.scene.add('battle', BattleScene, true, { game: g, onOver: showOver });
}

function showOver(g) {
  $('overWave').textContent = String(g.wave);
  $('overStat').textContent = `答對 ${g.quiz.correct} 題，打倒 ${g.kills} 隻怪`;
  $('over').classList.add('show');
}

async function boot() {
  try { await document.fonts.load('900 24px "Noto Sans TC"', '火水土風'); } catch (e) { /* 字型載不到就用系統字 */ }
  $('btnStart').addEventListener('pointerdown', startRun);
  $('btnAgain').addEventListener('pointerdown', startRun);
  $('start').classList.add('show');
}

boot();
