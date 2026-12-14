// 音效與背景音樂（2026-12-12 改版，Steve：「音效超難聽、一點都不成熟」）
// 原本即時用方波、鋸齒波嗶一聲；改成播放 tools/build_sfx.py 離線合成的音檔（assets/sfx，每種 3 個變化版），
// 背景音樂是 Gemini Lyria 生的樂曲（assets/music）。做法照 audio-design 技能：
//   - 兩條音量線路：音效 → sfxBus、音樂 → musicBus → duck（Boss 出現時把音樂壓低一下），最後過壓縮器防爆音
//   - 每次播放隨機挑一個變化版、音高隨機 ±4%，連續打擊才不會像機關槍
//   - 同時最多 14 個聲音；同一種音效有最短間隔，怪多時不會吵成一團（也省效能）
// 瀏覽器要等使用者第一次點擊才能發聲（main.js 的 pointerdown 呼叫 initAudio）。
// 我聽不到聲音：音量比例只用量測（響度、頻譜）決定，請 Steve 實際聽過再調。
import { SFX, SFX_N, MUSIC, AUDIO_V } from '../../assets/sfx/list.js?v=f1afb61a';

const KEY = 'shadow-td-mute';
let ctx = null, master = null, sfxBus = null, musicBus = null, duck = null;
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 沒有儲存空間就預設有聲 */ }
const bufs = {};            // 名稱 → [AudioBuffer x3]
const lastAt = {}, lastV = {};
let voices = 0;
const MAX_VOICES = 14;
const SFX_VOL = 0.9, MUSIC_VOL = 0.42;

// 每種音效的音量與最短間隔（毫秒）：常出現的（射箭、打中）小聲、間隔長；大事件（Boss、升級）大聲
const MIXV = {
  arrow: [0.28, 90], hit: [0.34, 70], crit: [0.55, 90], kill: [0.42, 60], hurt: [0.6, 150],
  fire: [0.62, 80], water: [0.62, 80], earth: [0.7, 80], wind: [0.6, 80], thunder: [0.62, 80], wood: [0.58, 80],
  merge: [0.6, 100], react: [0.7, 120], level: [0.75, 300], right: [0.6, 80], wrong: [0.5, 120],
  wave: [0.65, 400], boss: [0.85, 800], heal: [0.55, 200], click: [0.45, 50],
};

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();               // 很多聲音疊在一起時壓住峰值，不爆音
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL;
  musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL;
  duck = ctx.createGain();
  sfxBus.connect(comp); musicBus.connect(duck).connect(comp); comp.connect(master).connect(ctx.destination);
  for (const name of SFX) {                                  // 背景下載解碼，載好的才會響（沒載好就安靜，不退回嗶聲）
    bufs[name] = [];
    for (let v = 0; v < SFX_N; v++) {
      fetch(`assets/sfx/${name}_${v}.mp3?v=${AUDIO_V}`).then((r) => r.arrayBuffer())
        .then((a) => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no)))
        .then((b) => { bufs[name][v] = b; }).catch(() => { /* 單一檔案失敗就少一個變化版 */ });
    }
  }
}

export function initAudio() {
  if (!ctx) { try { build(); } catch (e) { ctx = null; return; } }
  if (ctx.state === 'suspended') ctx.resume();
  if (want && !el) music.play(want);                         // 第一次點擊前就要求的音樂，現在才放得出來
}
export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  if (el) { if (muted) el.pause(); else el.play().catch(() => {}); }
}

function play(name, vol = 1) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const [mv, gap] = MIXV[name] || [0.5, 60];
  const now = performance.now();
  if (now - (lastAt[name] || 0) < gap || voices >= MAX_VOICES) return;
  const list = (bufs[name] || []).filter(Boolean);
  if (!list.length) return;
  let v = (Math.random() * list.length) | 0;
  if (list.length > 1 && v === lastV[name]) v = (v + 1) % list.length;   // 不連續用同一版
  lastAt[name] = now; lastV[name] = v;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = list[v];
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.08;            // 音高隨機 ±4%
  g.gain.value = mv * vol;
  src.connect(g).connect(sfxBus);
  voices++;
  src.onended = () => { voices--; };
  src.start();
}

// 大事件時把音樂壓低一下再回來（ducking）
function duckMusic(depth = 0.35, hold = 1.2) {
  if (!duck) return;
  const t = ctx.currentTime;
  duck.gain.cancelScheduledValues(t);
  duck.gain.setTargetAtTime(depth, t, 0.04);
  duck.gain.setTargetAtTime(1, t + hold, 0.4);
}

export const sfx = {
  hit() { play('hit'); },
  crit() { play('crit'); },
  shoot() { play('arrow'); },
  cast(el) { play({ fire: 'fire', water: 'water', earth: 'earth', wind: 'wind', thunder: 'thunder', wood: 'wood' }[el] || 'wind'); },
  merge() { play('merge'); },
  react() { play('react'); },
  kill() { play('kill'); },
  boss() { play('boss'); duckMusic(0.3, 1.6); },
  hurt() { play('hurt'); },
  heal() { play('heal'); },
  level() { play('level'); duckMusic(0.5, 0.8); },
  right() { play('right'); },
  wrong() { play('wrong'); },
  wave() { play('wave'); },
  click() { play('click'); },
};

// 背景音樂：用 <audio> 串流播放（2 分鐘的曲子整首解碼會吃掉幾十 MB 記憶體，手機吃不消），接進 musicBus
let el = null, elSrc = null, want = '', cur = '';
export const music = {
  play(name) {
    want = name;
    if (!ctx || !MUSIC.includes(name) || cur === name) return;
    cur = name;
    const next = new Audio(`assets/music/${name}.mp3?v=${AUDIO_V}`);
    next.loop = true; next.crossOrigin = 'anonymous';
    const s = ctx.createMediaElementSource(next), g = ctx.createGain();
    g.gain.value = 0;
    s.connect(g).connect(musicBus);
    g.gain.setTargetAtTime(1, ctx.currentTime, 0.4);           // 新曲淡入
    if (el) {                                                   // 舊曲淡出後停掉
      const old = el, og = elSrc;
      og.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => { old.pause(); old.src = ''; }, 1500);
    }
    el = next; elSrc = g;
    if (!muted) next.play().catch(() => { /* 還沒點過畫面：initAudio 時再放 */ cur = ''; el = null; });
  },
};
