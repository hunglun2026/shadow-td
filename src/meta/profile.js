// 玩家存檔（局外成長）。純函式，不碰 DOM；存取靠傳進來的 storage（localStorage 或測試用假物件）。
import { HERO_UP, HERO_KEYS, SPELL_UP, REWARD, BOOK } from '../data/progression.js?v=1c162ba0';
import { ELEMENTS } from '../data/spells.js?v=1c162ba0';

export const SAVE_KEY = 'shadow-td-profile-v1';     // 鍵名不變，內容有 v 欄位，舊存檔會自動升級
export const VERSION = 3;

export function newProfile() {
  const spell = {}, shards = {};
  for (const el of ELEMENTS) { spell[el] = [1, 1, 1]; shards[el] = 0; }
  const hero = {};
  for (const k of HERO_KEYS) hero[k] = 0;
  return { v: VERSION, name: '', ling: 0, shards, hero, spell, book: { tornado: 0, bolt: 0, ice: 0 }, runs: 0, best: 0, correct: 0 };
}

// 從存檔算出實際用的數值
export function derive(p) {
  let spellAtk = 0;
  for (const el of ELEMENTS) for (const lv of p.spell[el]) for (const [at, v] of Object.entries(SPELL_UP.atkAt)) if (lv >= +at) spellAtk += v;
  const val = (k) => HERO_UP[k].base + HERO_UP[k].per * p.hero[k];
  return {
    atk: val('atk') + spellAtk, hp: val('hp'), shield: val('shield'),
    spd: val('spd'), crit: Math.min(1, val('crit')), cdmg: val('cdmg'), def: Math.min(0.6, val('def')), regen: val('regen'),
    spellLv: p.spell, book: p.book,
  };
}

// 戰力：只是給學生看「變強了多少」的數字
export function power(p) {
  const d = derive(p);
  let sum = 0;
  for (const el of ELEMENTS) for (const lv of p.spell[el]) sum += (lv - 1) * 8;
  return Math.round(d.atk + d.hp / 2 + d.shield + d.spd * 200 + d.crit * 300 + (d.cdmg - 1.5) * 100 + d.def * 300 + d.regen * 5 + sum);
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

// ---- 技能書 ----
export function bookCost(p, id) {
  const lv = p.book[id];
  return lv >= BOOK.max ? null : { ling: BOOK.ling(lv), shards: BOOK.shards(lv), el: BOOK.skills[id] };
}
export function canBook(p, id) {
  const c = bookCost(p, id);
  return !!c && p.ling >= c.ling && p.shards[c.el] >= c.shards;
}
export function upgradeBook(p, id) {
  if (!canBook(p, id)) return false;
  const c = bookCost(p, id);
  p.ling -= c.ling; p.shards[c.el] -= c.shards; p.book[id] += 1;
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
  for (const el of ELEMENTS) p.shards[el] += run.shards[el] || 0;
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
    const p = migrate(JSON.parse(raw));
    return validate(p) ? p : newProfile();
  } catch (e) { return newProfile(); }
}
export function saveProfile(storage, p) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(p)); return true; } catch (e) { return false; }
}

// 舊存檔（v1：4 元素、3 項屬性）升級成新格式，進度不丟
function migrate(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.v === 2) { p.v = VERSION; p.book = { tornado: 0, bolt: 0, ice: 0 }; return p; }
  if (p.v === 1) {
    const n = newProfile();
    n.name = p.name || ''; n.ling = p.ling; n.runs = p.runs; n.best = p.best; n.correct = p.correct;
    for (const k of ['atk', 'hp', 'shield']) n.hero[k] = (p.hero && p.hero[k]) || 0;
    for (const el of ['fire', 'water', 'earth', 'wind']) { n.spell[el] = p.spell[el]; n.shards[el] = (p.shards && p.shards[el]) || 0; }
    return n;
  }
  return p;
}

function validate(p) {
  if (!p || p.v !== VERSION || typeof p.ling !== 'number' || p.ling < 0) return false;
  for (const k of HERO_KEYS) if (!(p.hero[k] >= 0 && p.hero[k] <= HERO_UP[k].max)) return false;
  if (!p.book || Object.keys(BOOK.skills).some((k) => !(p.book[k] >= 0 && p.book[k] <= BOOK.max))) return false;
  for (const el of ELEMENTS) {
    if (!(p.shards[el] >= 0) || !Array.isArray(p.spell[el]) || p.spell[el].length !== 3) return false;
    if (p.spell[el].some((lv) => !(lv >= 1 && lv <= SPELL_UP.max))) return false;
  }
  return true;
}

// ---- 備份咒語：把存檔壓成短碼（含檢查碼），換電腦或被清掉時貼回來還原 ----
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const SALT = [115, 104, 97, 100, 111, 119, 45, 116, 100];            // 檢查碼的鹽，只擋隨手亂改
const BODY = 1 + HERO_KEYS.length + (ELEMENTS.length * 3) / 2 + 4 + ELEMENTS.length * 2 + 2 + 1 + 2 + 3;   // 42 個位元組

function crc16(bytes) {
  let c = 0xffff;
  for (const b of [...SALT, ...bytes]) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}

export function exportCode(p) {
  const b = [p.v];
  for (const k of HERO_KEYS) b.push(p.hero[k]);
  const lvs = ELEMENTS.flatMap((el) => p.spell[el].map((lv) => lv - 1));          // 18 個 0~9
  for (let i = 0; i < lvs.length; i += 2) b.push((lvs[i] << 4) | lvs[i + 1]);
  b.push((p.ling >>> 24) & 255, (p.ling >>> 16) & 255, (p.ling >>> 8) & 255, p.ling & 255);
  for (const el of ELEMENTS) b.push((p.shards[el] >> 8) & 255, p.shards[el] & 255);
  b.push((p.runs >> 8) & 255, p.runs & 255, Math.min(255, p.best), (p.correct >> 8) & 255, p.correct & 255);
  b.push(p.book.tornado, p.book.bolt, p.book.ice);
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
  if (bytes.length !== BODY + 2 || /1/.test(bits.slice(bytes.length * 8))) return null;     // 長度要剛好，補位的位元一定是 0
  const body = bytes.slice(0, BODY), crc = (bytes[BODY] << 8) | bytes[BODY + 1];
  if (crc16(body) !== crc || body[0] !== VERSION) return null;
  const p = newProfile();
  let i = 1;
  for (const k of HERO_KEYS) p.hero[k] = body[i++];
  const lvs = [];
  for (let n = 0; n < (ELEMENTS.length * 3) / 2; n++, i++) lvs.push((body[i] >> 4) + 1, (body[i] & 15) + 1);
  ELEMENTS.forEach((el, k) => { p.spell[el] = lvs.slice(k * 3, k * 3 + 3); });
  p.ling = ((body[i] << 24) | (body[i + 1] << 16) | (body[i + 2] << 8) | body[i + 3]) >>> 0; i += 4;
  for (const el of ELEMENTS) { p.shards[el] = (body[i] << 8) | body[i + 1]; i += 2; }
  p.runs = (body[i] << 8) | body[i + 1]; i += 2;
  p.best = body[i++];
  p.correct = (body[i] << 8) | body[i + 1]; i += 2;
  p.book = { tornado: body[i], bolt: body[i + 1], ice: body[i + 2] };
  return validate(p) ? p : null;
}
