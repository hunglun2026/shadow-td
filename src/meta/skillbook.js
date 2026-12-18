// 技能書（2026-12-17，像天堂）：怪物隨機掉「書」進背包，不會自動升級。玩家自己決定：
//   使用 1 本＝學會或升 1 級（每級固定 1 本，最高 999 級）；花金幣把書轉成別種技能的書；已學會的技能最多裝備 3 個帶進戰鬥。
//   「超級魔法書」（全屬性，極稀有）使用時讓任一技能一次升 10 級。純函式，不碰畫面。
// 存檔 p.sk = { lv:{技能:等級}, bag:{技能:本數}, slot:[已裝備的技能 id], sup:超級魔法書本數 }
import { SKILL_IDS, SKILL_CAP, SKILL_SLOTS, SKILL_CONVERT, SUPER_ID } from '../data/progression.js?v=fa688a7b';

export const newSk = () => ({ lv: { tornado: 1 }, bag: { bolt: 1, ice: 1 }, slot: ['tornado'], sup: 0 });   // 新玩家：龍捲風 1 級（已裝備）＋落雷、冰柱各 1 本書，開局就能玩、也有東西可以學

export function normSk(sk) {
  const out = { lv: {}, bag: {}, slot: [], sup: 0 };
  if (!sk || typeof sk !== 'object') return newSk();
  for (const id of SKILL_IDS) {
    const l = Math.max(0, Math.min(SKILL_CAP, (sk.lv && sk.lv[id]) | 0)), n = Math.max(0, (sk.bag && sk.bag[id]) | 0);
    if (l) out.lv[id] = l; if (n) out.bag[id] = n;
  }
  const dl = Math.max(0, Math.min(SKILL_CAP, (sk.lv && sk.lv[SUPER_ID]) | 0)); if (dl) out.lv[SUPER_ID] = dl;       // 超級技能：學會就生效，不佔欄位
  out.slot = (Array.isArray(sk.slot) ? sk.slot : []).filter((id, i, a) => SKILL_IDS.includes(id) && out.lv[id] > 0 && a.indexOf(id) === i).slice(0, SKILL_SLOTS);
  out.sup = Math.max(0, sk.sup | 0);
  return out;
}
// 舊存檔：以前在三選一學的技能（buffs 裡的 xxx_skill，1~5 層）變成同等級的技能，最多帶 3 個；舊的技能書等級不管
export function migrateSkills(p) {
  if (p.sk) { p.sk = normSk(p.sk); } else {
    const sk = { lv: {}, bag: {}, slot: [], sup: 0 };
    for (const id of SKILL_IDS) { const n = (p.buffs && p.buffs[id + '_skill']) | 0; if (n > 0) { sk.lv[id] = Math.min(5, n); sk.slot.push(id); } }
    p.sk = sk.slot.length ? normSk(sk) : newSk();
    if (sk.slot.length) p.sk.bag = { ...p.sk.bag, bolt: (p.sk.bag.bolt | 0) + 1 };
  }
  if (p.buffs) for (const id of SKILL_IDS) delete p.buffs[id + '_skill'];
  return p;
}

export const bagTotal = (p) => SKILL_IDS.reduce((a, id) => a + (p.sk.bag[id] | 0), 0) + (p.sk.sup | 0);
// 結算：把這局掉的書放進背包（list 裡的 'super' 是超級魔法書）
export function addBooks(p, list) {
  for (const id of list || []) { if (id === 'super') p.sk.sup++; else if (SKILL_IDS.includes(id)) p.sk.bag[id] = (p.sk.bag[id] | 0) + 1; }
}
export function equip(p, id) {
  const sl = p.sk.slot;
  if (!(p.sk.lv[id] > 0)) return false;
  if (sl.includes(id)) { p.sk.slot = sl.filter((x) => x !== id); return true; }
  if (sl.length >= SKILL_SLOTS) return false;
  sl.push(id); return true;
}
export function useBook(p, id) {
  if (!SKILL_IDS.includes(id) || !(p.sk.bag[id] > 0) || (p.sk.lv[id] | 0) >= SKILL_CAP) return false;
  p.sk.bag[id]--; if (!p.sk.bag[id]) delete p.sk.bag[id];
  p.sk.lv[id] = (p.sk.lv[id] | 0) + 1;
  if (p.sk.lv[id] === 1 && p.sk.slot.length < SKILL_SLOTS) p.sk.slot.push(id);       // 第一次學會，有空位就自動裝備
  return true;
}
export function useSuper(p) {                                         // 第一本學會「天罰」，之後每本升 1 級
  if (!(p.sk.sup > 0) || (p.sk.lv[SUPER_ID] | 0) >= SKILL_CAP) return false;
  p.sk.sup--;
  p.sk.lv[SUPER_ID] = (p.sk.lv[SUPER_ID] | 0) + 1;
  return true;
}
export function convertBook(p, from, to) {
  if (from === to || !SKILL_IDS.includes(from) || !SKILL_IDS.includes(to) || !(p.sk.bag[from] > 0) || p.ling < SKILL_CONVERT) return false;
  p.ling -= SKILL_CONVERT;
  p.sk.bag[from]--; if (!p.sk.bag[from]) delete p.sk.bag[from];
  p.sk.bag[to] = (p.sk.bag[to] | 0) + 1;
  return true;
}
// 模擬與「一鍵」用：背包的書全部用掉（集中在已學會裡等級最高的前幾個，沒學會的先學），超級書加在最高的那個
export function autoSkills(p) {
  for (const id of SKILL_IDS) while (p.sk.bag[id] > 0 && (p.sk.lv[id] | 0) < SKILL_CAP) useBook(p, id);
  while (p.sk.sup > 0) if (!useSuper(p)) break;
  p.sk.slot = SKILL_IDS.filter((id) => p.sk.lv[id] > 0).sort((a, b) => p.sk.lv[b] - p.sk.lv[a]).slice(0, SKILL_SLOTS);
}
