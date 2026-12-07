// 玩家存檔（局外成長）。純函式，不碰 DOM；存取靠傳進來的 storage（localStorage 或測試用假物件）。
import { HERO_UP, SPELL_UP, REWARD } from '../data/progression.js?v=a4cc6e91';
import { ELEMENTS } from '../data/spells.js?v=a4cc6e91';

export const SAVE_KEY = 'shadow-td-profile-v1';

export function newProfile() {
  const spell = {};
  for (const el of ELEMENTS) spell[el] = [1, 1, 1];
  return { v: 1, name: '', ling: 0, shards: { fire: 0, water: 0, earth: 0, wind: 0 }, hero: { atk: 0, hp: 0, shield: 0 }, spell, runs: 0, best: 0, correct: 0 };
}

// 從存檔算出實際用的數值
export function derive(p) {
  let spellAtk = 0;
  for (const el of ELEMENTS) for (const lv of p.spell[el]) for (const [at, v] of Object.entries(SPELL_UP.atkAt)) if (lv >= +at) spellAtk += v;
  return {
    atk: HERO_UP.atk.base + HERO_UP.atk.per * p.hero.atk + spellAtk,
    hp: HERO_UP.hp.base + HERO_UP.hp.per * p.hero.hp,
    shield: HERO_UP.shield.base + HERO_UP.shield.per * p.hero.shield,
    spellLv: p.spell,
  };
}

// 戰力：只是給學生看「變強了多少」的數字
export function power(p) {
  const d = derive(p);
  let sum = 0;
  for (const el of ELEMENTS) for (const lv of p.spell[el]) sum += (lv - 1) * 8;
  return Math.round(d.atk + d.hp / 2 + d.shield + sum);
}

// ---- 升級 ----
export function heroCost(p, key) {
  const u = HERO_UP[key];
  return p.hero[key] >= u.max ? null : u.cost;
}
export function upgradeHero(p, key) {
  const cost = heroCost(p, key);
  if (cost === null || p.ling < cost) return false;
  p.ling -= cost;
  p.hero[key] += 1;
  return true;
}
export function spellCost(p, el, r) {
  const lv = p.spell[el][r];
  if (lv >= SPELL_UP.max) return null;
  return { ling: SPELL_UP.ling[lv], shards: SPELL_UP.shards[lv] };       // 升到 lv+1 的費用
}
export function canSpell(p, el, r) {
  const c = spellCost(p, el, r);
  return !!c && p.ling >= c.ling && p.shards[el] >= c.shards;
}
export function upgradeSpell(p, el, r) {
  if (!canSpell(p, el, r)) return false;
  const c = spellCost(p, el, r);
  p.ling -= c.ling;
  p.shards[el] -= c.shards;
  p.spell[el][r] += 1;
  return true;
}

// ---- 結算：一局結束把獎勵寫進存檔 ----
export function settleRun(p, run) {
  const cleared = Math.max(0, run.wave - 1);
  const parts = {
    waves: cleared * REWARD.perWave,
    boss: run.boss.mini * REWARD.mini + run.boss.big * REWARD.big,
    quiz: Math.min(REWARD.correctCap, run.correct * REWARD.perCorrect),
  };
  const ling = parts.waves + parts.boss + parts.quiz;
  p.ling += ling;
  for (const el of ELEMENTS) p.shards[el] += run.shards[el];
  p.runs += 1;
  p.correct += run.correct;
  const newBest = run.wave > p.best;
  p.best = Math.max(p.best, run.wave);
  return { ling, parts, shards: { ...run.shards }, cleared, newBest };
}

// ---- 存取 ----
export function loadProfile(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return newProfile();
    const p = JSON.parse(raw);
    return validate(p) ? p : newProfile();
  } catch (e) { return newProfile(); }
}
export function saveProfile(storage, p) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(p)); return true; } catch (e) { return false; }
}
function validate(p) {
  if (!p || p.v !== 1 || typeof p.ling !== 'number' || p.ling < 0) return false;
  for (const k of Object.keys(HERO_UP)) if (!(p.hero[k] >= 0 && p.hero[k] <= HERO_UP[k].max)) return false;
  for (const el of ELEMENTS) {
    if (!(p.shards[el] >= 0) || !Array.isArray(p.spell[el]) || p.spell[el].length !== 3) return false;
    if (p.spell[el].some((lv) => !(lv >= 1 && lv <= SPELL_UP.max))) return false;
  }
  return true;
}

// ---- 備份咒語：把存檔壓成短碼（含檢查碼），換電腦或被清掉時貼回來還原 ----
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const SALT = [115, 104, 97, 100, 111, 119, 45, 116, 100];            // 檢查碼的鹽，只擋隨手亂改

function crc16(bytes) {
  let c = 0xffff;
  for (const b of [...SALT, ...bytes]) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}

export function exportCode(p) {
  const b = [p.v, p.hero.atk, p.hero.hp, p.hero.shield];
  const lvs = ELEMENTS.flatMap((el) => p.spell[el].map((lv) => lv - 1));          // 12 個 0~9
  for (let i = 0; i < 12; i += 2) b.push((lvs[i] << 4) | lvs[i + 1]);
  b.push((p.ling >>> 24) & 255, (p.ling >>> 16) & 255, (p.ling >>> 8) & 255, p.ling & 255);
  for (const el of ELEMENTS) b.push((p.shards[el] >> 8) & 255, p.shards[el] & 255);
  b.push((p.runs >> 8) & 255, p.runs & 255, Math.min(255, p.best), (p.correct >> 8) & 255, p.correct & 255);
  const c = crc16(b);
  b.push(c >> 8, c & 255);
  let bits = '';
  for (const x of b) bits += x.toString(2).padStart(8, '0');
  while (bits.length % 5) bits += '0';
  let s = '';
  for (let i = 0; i < bits.length; i += 5) s += ALPHA[parseInt(bits.slice(i, i + 5), 2)];
  return s.match(/.{1,4}/g).join('-');
}

export function importCode(text) {
  const s = String(text || '').toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!s.length || [...s].some((ch) => !ALPHA.includes(ch))) return null;
  let bits = '';
  for (const ch of s) bits += ALPHA.indexOf(ch).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  if (bytes.length < 29) return null;
  const body = bytes.slice(0, 27), crc = (bytes[27] << 8) | bytes[28];
  if (crc16(body) !== crc || body[0] !== 1) return null;
  const p = newProfile();
  p.hero = { atk: body[1], hp: body[2], shield: body[3] };
  const lvs = [];
  for (let i = 0; i < 6; i++) lvs.push((body[4 + i] >> 4) + 1, (body[4 + i] & 15) + 1);
  ELEMENTS.forEach((el, k) => { p.spell[el] = lvs.slice(k * 3, k * 3 + 3); });
  p.ling = ((body[10] << 24) | (body[11] << 16) | (body[12] << 8) | body[13]) >>> 0;
  ELEMENTS.forEach((el, k) => { p.shards[el] = (body[14 + k * 2] << 8) | body[15 + k * 2]; });
  p.runs = (body[22] << 8) | body[23];
  p.best = body[24];
  p.correct = (body[25] << 8) | body[26];
  return validate(p) ? p : null;
}
