// 符石的存檔操作（純函式，Node 可測）：p.runes { 'fire1': 顆數 }、p.sock [每個部位鑲的符石或 '']
import { RUNE, RUNE_MAX, RUNE_MERGE, parseRune, runeKey, runeVal } from '../data/runes.js?v=92f4a881';

const NONE = 255;
export const normRunes = (p) => {
  const bag = {};
  for (const [k, n] of Object.entries(p.runes || {})) if (parseRune(k) && n > 0) bag[k] = n | 0;
  p.runes = bag;
  p.sock = Array.from({ length: 4 }, (_, i) => (p.sock && parseRune(p.sock[i]) ? p.sock[i] : ''));
  return p;
};

// 鑲著的符石加成（該部位有穿裝備才算）：{ 欄位: 數值 }，跟裝備加成合在一起用
export function runeStats(p) {
  const s = {};
  (p.sock || []).forEach((k, slot) => {
    const r = parseRune(k);
    if (!r || !p.gear || p.gear.eq[slot] === NONE) return;
    const st = RUNE[r.el].stat;
    s[st] = (s[st] || 0) + runeVal(k);
  });
  return s;
}

// 鑲上：從背包拿一顆，原本孔裡的放回背包
export function socketRune(p, slot, k) {
  if (!parseRune(k) || !(p.runes[k] > 0) || slot < 0 || slot > 3) return false;
  if (p.sock[slot]) p.runes[p.sock[slot]] = (p.runes[p.sock[slot]] || 0) + 1;
  p.runes[k]--; if (!p.runes[k]) delete p.runes[k];
  p.sock[slot] = k;
  return true;
}
export function unsocketRune(p, slot) {
  const k = p.sock[slot];
  if (!k) return false;
  p.runes[k] = (p.runes[k] || 0) + 1;
  p.sock[slot] = '';
  return true;
}
// 合成：三顆同種同級 → 高一級一顆
export function mergeRune(p, k) {
  const r = parseRune(k);
  if (!r || r.lv >= RUNE_MAX || !(p.runes[k] >= RUNE_MERGE)) return null;
  p.runes[k] -= RUNE_MERGE; if (!p.runes[k]) delete p.runes[k];
  const up = runeKey(r.el, r.lv + 1);
  p.runes[up] = (p.runes[up] || 0) + 1;
  return up;
}
