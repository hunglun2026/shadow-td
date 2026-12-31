// 經驗升級與神通三選一的開關。升級只給配點（永久），神通只在這一關有效；兩件事分開，玩家才看得懂。
import { XP_NEED } from '../data/progression.js?v=00d86492';
import { CFG } from './config.js?v=00d86492';
import { rollArts, takeArt, PILL_IDS } from './arts.js?v=00d86492';

export function xpNeed(lv, q = CFG.XP_Q) { return XP_NEED(lv, q); }

export function addXp(g, n = 1) {
  g.xp += n * (1 + g.meta.xpPct);
  while (g.xp >= xpNeed(g.lv, g.cfg.XP_Q)) {
    g.xp -= xpNeed(g.lv, g.cfg.XP_Q);
    g.lv++;
    g.events.push({ type: 'levelup', lv: g.lv });
  }
}

// 有待選的神通就開一個選擇（遊戲會暫停到玩家選完）
export function openPickIfAny(g) {
  if (g.f && (g.t < (g.f.pickAt || 0) || g.dangers.length || g.t < (g.f.safeAt || 0) || (g.f.chase && g.f.chase.length) || (g.ultReady && !g.f.ultHeld))) { if (g.ultReady && g.f.ultAt && g.t - g.f.ultAt > 9) g.f.ultHeld = true; return; }      // 親手守牆：選完至少打 8 秒才再跳、紅圈預警中不跳、大招剛存好先給 9 秒放
  if (g.pick || !g.arts || g.arts.due <= 0 || g.charge || g.t < (g.quiet || 0) || g.enemies.some((e) => !e.dead && e.def.boss && e.x > g.cfg.ENTER_X - 40)) return;      // Boss 蓄力中不跳三選一：正在限時找牌打斷，不能被面板蓋住（2027-01-01 Muse 試玩抓到）
  g.arts.due--; if (g.f) { g.f.pickAt = g.t + 8; g.f.dangerCd = Math.max(g.f.dangerCd, 2.5); for (const e of g.enemies) if (e.def.boss) e.throwT = Math.max(e.throwT ?? 0, 2); }      // 選完先讓人看清楚場面，再出紅圈
  g.pick = { choices: rollArts(g) };
  g.events.push({ type: 'pick' });
}

export function choosePick(g, i) {
  const id = g.pick && g.pick.choices[i];
  if (!id) return false;
  takeArt(g, id);
  if (g.pick.boost && (PILL_IDS.includes(id) || g.arts.have[id] < 3)) takeArt(g, id);      // 答題模式答對：高一階（丹藥就吃兩份）
  g.runPicks++;
  g.pick = null;
  return true;
}

export function rerollPick(g) {
  if (!g.pick || g.rerolls <= 0) return false;
  g.rerolls--;
  g.pick.choices = rollArts(g);
  return true;
}
