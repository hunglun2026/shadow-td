// 經驗升級與神通三選一的開關。升級只給配點（永久），神通只在這一關有效；兩件事分開，玩家才看得懂。
import { XP_NEED } from '../data/progression.js?v=87a4204d';
import { CFG } from './config.js?v=87a4204d';
import { rollStyles, STYLE_BY_ID } from './styles.js?v=87a4204d';
import { rollArts, takeArt } from './arts.js?v=87a4204d';
import { pathDue, rollPaths, PATH_BY_ID } from '../data/paths.js?v=87a4204d';

export function xpNeed(lv, q = CFG.XP_Q) { return XP_NEED(lv, q); }

export function addXp(g, n = 1) {
  g.xp += n * (1 + g.meta.xpPct) * (g.plan ? g.cfg.SIMPLE_MODE.planXp : 1);
  while (g.xp >= xpNeed(g.lv, g.cfg.XP_Q)) {
    g.xp -= xpNeed(g.lv, g.cfg.XP_Q);
    g.lv++;
    g.events.push({ type: 'levelup', lv: g.lv });
  }
}

// 簡單模式：場上還很熱鬧、或才剛點完符咒，先不跳三選一，免得把玩家正要點的那一下吃掉（2027-01-02 Muse：至少三次點符咒被彈窗吃掉）
function busyOk(g) {
  const S = g.cfg.SIMPLE_MODE, k = g.speed || 1; g.pickDue ??= g.t;
  if (g.t - (g.castAt ?? -9) < 0.9 * k) return false;
  if (!g.cfg.STUDY && g.enemies.filter((e) => !e.dead && e.x < g.cfg.ENTER_X).length > S.calm && g.t - g.pickDue < S.hold * k) return false;
  g.pickDue = undefined; return true;
}
// 有待選的神通就開一個選擇（遊戲會暫停到玩家選完）
export function openPickIfAny(g) {
  if (g.f && ((!g.arts?.styleDue && g.t < (g.f.pickAt || 0)) || g.dangers.length || g.t < (g.f.safeAt || 0) || (g.f.chase && g.f.chase.length) || (g.ultReady && !g.f.ultHeld))) { if (g.ultReady && g.f.ultAt && g.t - g.f.ultAt > 9) g.f.ultHeld = true; return; }      // 親手守牆：選完至少打 8 秒才再跳、紅圈預警中不跳、大招剛存好先給 9 秒放
  if (g.pick || !g.arts || (g.arts.due <= 0 && !g.arts.styleDue) || g.charge || g.t < (g.quiet || 0) || g.enemies.some((e) => !e.dead && e.def.boss && e.x > g.cfg.ENTER_X - 40)) return;      // Boss 蓄力中不跳三選一：正在限時找牌打斷，不能被面板蓋住（2027-01-01 Muse 試玩抓到）
  if (g.charms && !busyOk(g)) return;
  if (g.cfg.STUDY && g.charms) {                                       // 答題模式：題目正在唸、正在想，不拿三選一蓋掉。等這題答完、看完對錯再跳；題目條會寫「答完就升級」，都不答最多等 16 秒（9 秒太短，聽力題還在聽就被蓋掉）
    const q = g.quiz; g.pickWait ??= g.t;
    if (q.done ? g.t - q.doneAt < (q.burst ? 2.2 : q.ok ? 0.9 : 3) * (g.speed || 1) : g.t - g.pickWait < 16) return;
    g.pickWait = undefined;
  }
  const style = g.arts.styleDue; if (style) g.arts.styleDue = false; else g.arts.due--; if (g.f) { g.f.pickAt = g.t + 8; g.f.dangerCd = Math.max(g.f.dangerCd, 2.5); for (const e of g.enemies) if (e.def.boss) e.throwT = Math.max(e.throwT ?? 0, 2); }      // 選完先讓人看清楚場面，再出紅圈
  g.pick = style ? { choices: rollStyles(g), style: true, asked: true } : pathDue(g) ? { choices: rollPaths(g), path: true } : { choices: rollArts(g) };
  g.events.push({ type: 'pick' });
}

export function choosePick(g, i) {
  const id = g.pick && g.pick.choices[i];
  if (!id) return false;
  if (g.pick.style) { g.arts.style = id; g.pick = null; g.events.push({ type: 'art', id, lv: 3, name: STYLE_BY_ID[id]?.name || '', style: true }); return true; }
  if (g.pick.path) { g.arts.path = id; g.runPicks++; g.pick = null; g.events.push({ type: 'art', id, lv: 3, name: PATH_BY_ID[id].name, style: true }); return true; }
  takeArt(g, id);
  g.runPicks++;
  g.pick = null;
  return true;
}

export function rerollPick(g) {
  if (g.pick && g.pick.style) { if (!g.styleAgain) return false; g.styleAgain = false; g.pick.choices = rollStyles(g, g.pick.choices); return true; }
  if (!g.pick || g.pick.path || g.rerolls <= 0) return false;
  g.rerolls--;
  g.pick.choices = rollArts(g);
  return true;
}
