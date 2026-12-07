// 簡單音效：用 WebAudio 合成（不用音檔，載入零成本）。瀏覽器要等使用者第一次點擊才能發聲。
// 我聽不到聲音，所以這裡的音高與長度只能照一般遊戲經驗設，請 Steve 實際聽過再調。
const KEY = 'shadow-td-mute';
let ctx = null;
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 沒有儲存空間就預設有聲 */ }
const last = {};

export function initAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

// 同一種音效 60 毫秒內只放一次，怪多的時候才不會吵成一團
function gate(name, ms = 60) {
  const now = performance.now();
  if (now - (last[name] || 0) < ms) return false;
  last[name] = now;
  return true;
}

const CAST_PITCH = { fire: 180, water: 330, earth: 110, wind: 520, thunder: 740, wood: 280 };

export const sfx = {
  hit() { if (gate('hit', 70)) tone(200, 0.05, 'square', 0.04, -80); },
  crit() { if (gate('crit', 90)) { tone(520, 0.08, 'square', 0.08, 300); tone(880, 0.1, 'triangle', 0.06, 0, 0.04); } },
  cast(el) { tone(CAST_PITCH[el] || 300, 0.18, 'sawtooth', 0.07, -CAST_PITCH[el] * 0.5); },
  merge() { [440, 554, 659].forEach((f, i) => tone(f, 0.12, 'triangle', 0.09, 0, i * 0.07)); },
  react() { if (gate('react', 120)) { tone(660, 0.1, 'square', 0.08, 440); tone(990, 0.16, 'triangle', 0.07, 0, 0.08); } },
  kill() { if (gate('kill', 50)) tone(300, 0.08, 'triangle', 0.05, -150); },
  boss() { tone(120, 0.5, 'sawtooth', 0.12, -60); tone(240, 0.4, 'square', 0.08, -100, 0.05); },
  hurt() { if (gate('hurt', 150)) tone(140, 0.14, 'sawtooth', 0.09, -70); },
  heal() { tone(523, 0.12, 'sine', 0.08); tone(784, 0.18, 'sine', 0.07, 0, 0.09); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, 0, i * 0.08)); },
  right() { tone(660, 0.1, 'sine', 0.09); tone(880, 0.14, 'sine', 0.08, 0, 0.08); },
  wrong() { tone(160, 0.18, 'square', 0.07, -40); },
  wave() { tone(392, 0.2, 'triangle', 0.08); tone(523, 0.25, 'triangle', 0.08, 0, 0.15); },
};
