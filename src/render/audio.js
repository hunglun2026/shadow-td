// 音效與背景音樂（2026-12-12 改版，Steve：「音效超難聽、一點都不成熟」）
import { EN } from '../i18n/index.js?v=45f1218d';
// 原本即時用方波、鋸齒波嗶一聲；改成播放 tools/build_sfx.py 離線合成的音檔（assets/sfx，每種 3 個變化版），
// 背景音樂是 Gemini Lyria 生的樂曲（assets/music）。做法照 audio-design 技能：
//   - 兩條音量線路：音效 → sfxBus、音樂 → musicBus → duck（Boss 出現時把音樂壓低一下），最後過壓縮器防爆音
//   - 每次播放隨機挑一個變化版、音高隨機 ±4%，連續打擊才不會像機關槍
//   - 同時最多 14 個聲音；同一種音效有最短間隔，怪多時不會吵成一團（也省效能）
// 瀏覽器要等使用者第一次點擊才能發聲（main.js 的 pointerdown 呼叫 initAudio）。
// 我聽不到聲音：音量比例只用量測（響度、頻譜）決定，請 Steve 實際聽過再調。
import { SFX, SFX_N, MUSIC, AUDIO_V } from '../../assets/sfx/list.js?v=45f1218d';
import { VOICE_V } from '../../assets/voice/list.js?v=45f1218d';

const KEY = 'shadow-td-mute';
let ctx = null, master = null, sfxBus = null, musicBus = null, duck = null;
let muted = false;
let loaded = false;          // 音效檔都下載完（成功或失敗）才會是 true，audioStatus 用它避免剛開啟就誤報
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 沒有儲存空間就預設有聲 */ }
const bufs = {};            // 名稱 → [AudioBuffer x3]
const lastAt = {}, lastV = {};
const voiceEnds = [];                              // 每個正在播的聲音「最晚該結束的時間」；用時間判斷，不靠 onended（鎖屏或停住時它不會觸發，計數會卡死、之後整個靜音）
const MAX_VOICES = 7;
const SFX_VOL = 0.9, MUSIC_VOL = 0.42;            // 滑桿在 100% 時的音量（等於 2026-12-12 的舊音量）
// 玩家可調的音量（0~1），存在瀏覽器。預設：音樂 40%（Steve 2026-12-14：背景音樂太大聲，比舊的小約 8 dB）、音效 80%
const LS_M = 'shadow-td-vol-music', LS_S = 'shadow-td-vol-sfx', LS_V = 'shadow-td-vol-voice', LS_VON = 'shadow-td-voice';
const loadVol = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return v >= 0 && v <= 1 ? v : d; } catch (e) { return d; } };
let volM = loadVol(LS_M, 0.4), volS = loadVol(LS_S, 0.8), volV = loadVol(LS_V, 0.9), vOn = true;
try { vOn = localStorage.getItem(LS_VON) !== '0'; } catch (e) { /* 沒有儲存空間就預設開 */ }
const recent = [];                                  // 最近 0.4 秒內播過的音效時間，怪多時用來限制連發
const LOW = new Set(['hit', 'arrow', 'kill', 'click']);   // 高頻率的小聲音：太密就直接省略（不是大事件）

// 每種音效的音量與最短間隔（毫秒）：常出現的（射箭、打中）小聲、間隔長；大事件（Boss、升級）大聲
const MIXV = {
  arrow: [0.36, 180], hit: [0.3, 160], crit: [0.5, 140], kill: [0.36, 160], hurt: [0.6, 150],
  fire: [0.62, 120], water: [0.62, 120], earth: [0.7, 120], wind: [0.6, 120], thunder: [0.62, 120], wood: [0.58, 120],
  merge: [0.6, 100], react: [0.7, 120], level: [0.75, 300], right: [0.6, 80], wrong: [0.5, 120],
  wave: [0.65, 400], boss: [0.85, 800], heal: [0.55, 200], click: [0.45, 50],
};

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();               // 很多聲音疊在一起時壓住峰值，不爆音
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL * volS;
  musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL * volM;
  const soft = ctx.createBiquadFilter();                       // 音效輕輕柔化高頻（刺耳的部分），不影響音樂
  soft.type = 'lowpass'; soft.frequency.value = 6000; soft.Q.value = 0.5;
  duck = ctx.createGain();
  sfxBus.connect(soft).connect(comp); musicBus.connect(duck).connect(comp); comp.connect(master).connect(ctx.destination);
  let pending = SFX.length * SFX_N;
  const settle = () => { if (--pending <= 0) loaded = true; };
  for (const name of SFX) {                                  // 背景下載解碼，載好的才會響（沒載好就安靜，不退回嗶聲）
    bufs[name] = [];
    for (let v = 0; v < SFX_N; v++) {
      fetch(`assets/sfx/${name}_${v}.mp3?v=${AUDIO_V}`).then((r) => r.arrayBuffer())
        .then((a) => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no)))
        .then((b) => { bufs[name][v] = b; }).catch(() => { /* 單一檔案失敗就少一個變化版 */ }).finally(settle);
    }
  }
}

export function initAudio() {
  if (!ctx) { try { build(); } catch (e) { ctx = null; return; } }
  if (ctx.state === 'suspended') ctx.resume();
  if (want && !el) music.play(want);                         // 第一次點擊前就要求的音樂，現在才放得出來
}
// 給畫面提示用：'ok' 正常、'idle' 還沒點過畫面、'stopped' 被系統停住、'nofile' 音檔一個都沒載到
export function audioStatus() {
  if (muted) return 'ok';
  if (!ctx) return 'idle';
  if (ctx.state !== 'running') return 'stopped';
  if (!loaded) return 'ok';                                              // 還在下載不算失敗（剛開啟時別誤報）
  return Object.values(bufs).some((l) => l.some(Boolean)) ? 'ok' : 'nofile';
}
export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  if (el) { if (muted) el.pause(); else el.play().catch(() => {}); }
}

function play(name, vol = 1, force = false, rate = 1) {          // rate：額外的音高倍率（連擊遞增、依材質調整）
  if (!ctx || muted) return;
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return; }      // 被系統停住（鎖屏、切分頁回來）就順手叫醒，下一聲就會響
  const [mv, gap] = MIXV[name] || [0.5, 60];
  const now = performance.now();
  while (recent.length && now - recent[0] > 400) recent.shift();
  if (!force) {
    while (voiceEnds.length && voiceEnds[0] < now) voiceEnds.shift();
    if (now - (lastAt[name] || 0) < gap || voiceEnds.length >= MAX_VOICES) return;
    if (LOW.has(name) && recent.length >= 3) return;            // 0.4 秒內已經響過 4 個，小聲音先不播，不要堆成一團
  }
  recent.push(now);
  const list = (bufs[name] || []).filter(Boolean);
  if (!list.length) return;
  let v = (Math.random() * list.length) | 0;
  if (list.length > 1 && v === lastV[name]) v = (v + 1) % list.length;   // 不連續用同一版
  lastAt[name] = now; lastV[name] = v;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = list[v];
  src.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.08);   // 音高隨機 ±4%，再乘上呼叫端給的倍率
  g.gain.value = mv * vol;
  src.connect(g).connect(sfxBus);
  voiceEnds.push(now + (list[v].duration / src.playbackRate.value) * 1000 + 200); voiceEnds.sort((a, b) => a - b);
  src.start();
}

// 音量設定（聲音設定頁用）：kind 是 'music'、'sfx'、'voice'，v 是 0~1
export const getVol = (kind) => (kind === 'music' ? volM : kind === 'voice' ? volV : volS);
export function setVol(kind, v) {
  v = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(kind === 'music' ? LS_M : kind === 'voice' ? LS_V : LS_S, String(v)); } catch (e) { /* 沒有儲存空間就這次有效 */ }
  if (kind === 'music') { volM = v; if (musicBus) musicBus.gain.setTargetAtTime(MUSIC_VOL * v, ctx.currentTime, 0.03); }
  else if (kind === 'voice') volV = v;
  else { volS = v; if (sfxBus) sfxBus.gain.setTargetAtTime(SFX_VOL * v, ctx.currentTime, 0.03); }
}
export const SFX_NAMES = Object.keys(MIXV);
export function testSfx(name) { initAudio(); play(name, 1, true); }    // 聲音設定頁的「試聽」：忽略最短間隔與連發限制

// 大事件時把音樂壓低一下再回來（ducking）
function duckMusic(depth = 0.35, hold = 1.2) {
  if (!duck) return;
  const t = ctx.currentTime;
  duck.gain.cancelScheduledValues(t);
  duck.gain.setTargetAtTime(depth, t, 0.04);
  duck.gain.setTargetAtTime(1, t + hold, 0.4);
}

// 唸題目（答題模式）：同一時間只唸一句，唸的時候音樂壓低。按喇叭與自動唸都走這裡；全部靜音時不出聲
// 語音開關（2027-01-02 Steve：要可以隨時開關）：關掉＝不自動唸；自己點喇叭（force）照樣會唸，聽力題才答得出來
export const voiceOn = () => vOn;
export function setVoice(v) { vOn = !!v; try { localStorage.setItem(LS_VON, vOn ? '1' : '0'); } catch (e) { /* 這次有效 */ } if (!vOn) stopSay(); }
const voices = new Map(), VOICE_KEEP = 48; let talking = null, talkN = 0;      // 解碼後的聲音很占記憶體，只留最近用過的幾句
function voiceOf(file) {
  let p = voices.get(file); if (p) voices.delete(file);
  p = p || new Promise((ok, no) => fetch(`assets/voice/${file}.mp3?v=${VOICE_V}`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a, ok, no)).catch(no));
  voices.set(file, p); p.catch(() => voices.delete(file));
  if (voices.size > VOICE_KEEP) voices.delete(voices.keys().next().value);
  return p;
}
export function preSay(files) { if (ctx && !muted && vOn && !EN) for (const f of files) if (f) voiceOf(f).catch(() => {}); }      // 先載好，要唸的時候才不會慢半拍
export async function say(file, force = false) {
  stopSay();
  if (!ctx || muted || !file || EN || (!vOn && !force)) return false;      // 語音只有中文，英文版不唸
  const my = ++talkN;
  let b;
  try { b = await voiceOf(file); } catch (e) { return false; }
  if (my !== talkN || muted) return false;                     // 載入途中已經換題
  const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; v.gain.value = 1.3 * volV;
  s.connect(v).connect(master); duckMusic(0.3, b.duration); s.start(); talking = s; say.last = file;
  return b.duration;
}
export function stopSay() { talkN++; if (talking) { try { talking.stop(); } catch (e) { /* 已經唸完 */ } talking = null; } }

let combo = 0, comboAt = 0;
const comboMax = 3;
export const sfx = {
  // 命中：0.8 秒內連續命中音高一階一階往上（最多 +3 個半音，停手後回落）；怪種不同聲音不同（硬殼悶、軟身脆、Boss 厚）
  hit(kind = 'shell') {
    const now = performance.now();
    combo = now - comboAt < 800 ? Math.min(comboMax, combo + 1) : 0; comboAt = now;
    const mat = { shell: 0.88, soft: 1.12, ghost: 1.25, boss: 0.7 }[kind] || 1;
    play('hit', kind === 'boss' ? 1.3 : 1, false, mat * Math.pow(2, combo / 12));
  },
  crit() { play('crit'); },
  shoot(n = 1) { play('arrow', n > 1 ? Math.max(0.55, 1 - 0.15 * (n - 1)) : 1, n > 1, n > 1 ? 1 + 0.06 * (n - 1) : 1); },   // 連珠：第 n 支略小聲、略高音，連成「噠噠噠」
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
  // 停掉現在的音樂，連下載也一起停
  stop() {
    want = cur = ''; if (!el) return;
    const old = el; elSrc.gain.setTargetAtTime(0, ctx.currentTime, 0.15); el = elSrc = null; setTimeout(() => { old.pause(); old.removeAttribute('src'); old.load(); }, 500);
  },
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

// 鎖屏、切分頁、接電話回來：手機會把 AudioContext 停住（iOS 的狀態叫 interrupted）、音樂也會被暫停。
// 回到畫面時恢復；等下一次點擊也試一次（瀏覽器有時要使用者手勢才肯放）。沒實機測過，只能確認邏輯與沒有 JS 錯誤。
function revive() {
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => { /* 等下次點擊 */ });
  if (el && el.paused && !muted) el.play().catch(() => { /* 等下次點擊 */ });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });
window.addEventListener('pageshow', revive);
document.addEventListener('pointerdown', revive, { passive: true });
