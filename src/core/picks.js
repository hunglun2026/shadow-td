// 經驗升級與神通三選一的開關。升級只給配點（永久），神通只在這一關有效；兩件事分開，玩家才看得懂。
import { XP_NEED } from '../data/progression.js?v=0d8cae63';
import { ART_BY_ID, maxOf } from '../data/arts.js?v=0d8cae63';
import { CFG } from './config.js?v=0d8cae63';
import { rollStyles, STYLE_BY_ID } from './styles.js?v=0d8cae63';
import { rollArts, takeArt, PILL_IDS } from './arts.js?v=0d8cae63';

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
  if (g.f && ((!g.arts?.styleDue && g.t < (g.f.pickAt || 0)) || g.dangers.length || g.t < (g.f.safeAt || 0) || (g.f.chase && g.f.chase.length) || (g.ultReady && !g.f.ultHeld))) { if (g.ultReady && g.f.ultAt && g.t - g.f.ultAt > 9) g.f.ultHeld = true; return; }      // 親手守牆：選完至少打 8 秒才再跳、紅圈預警中不跳、大招剛存好先給 9 秒放
  if (g.pick || !g.arts || (g.arts.due <= 0 && !g.arts.styleDue) || g.charge || g.t < (g.quiet || 0) || g.enemies.some((e) => !e.dead && e.def.boss && e.x > g.cfg.ENTER_X - 40)) return;      // Boss 蓄力中不跳三選一：正在限時找牌打斷，不能被面板蓋住（2027-01-01 Muse 試玩抓到）
  const style = g.arts.styleDue; if (style) g.arts.styleDue = false; else g.arts.due--; if (g.f) { g.f.pickAt = g.t + 8; g.f.dangerCd = Math.max(g.f.dangerCd, 2.5); for (const e of g.enemies) if (e.def.boss) e.throwT = Math.max(e.throwT ?? 0, 2); }      // 選完先讓人看清楚場面，再出紅圈
  g.pick = style ? { choices: rollStyles(g), style: true, asked: true } : { choices: rollArts(g) };
  g.events.push({ type: 'pick' });
}

export function choosePick(g, i) {
  const id = g.pick && g.pick.choices[i];
  if (!id) return false;
  if (g.pick.style) { g.arts.style = id; g.pick = null; g.events.push({ type: 'art', id, lv: 3, name: STYLE_BY_ID[id]?.name || '', style: true }); return true; }
  takeArt(g, id);
  if (g.pick.boost && (PILL_IDS.includes(id) || g.arts.have[id] < maxOf(ART_BY_ID[id]))) takeArt(g, id);      // 答題模式答對：高一階（丹藥就吃兩份）
  g.runPicks++;
  g.pick = null;
  return true;
}

export function rerollPick(g) {
  if (g.pick && g.pick.style) { if (!g.styleAgain) return false; g.styleAgain = false; g.pick.choices = rollStyles(g, g.pick.choices); return true; }
  if (!g.pick || g.rerolls <= 0) return false;
  g.rerolls--;
  g.pick.choices = rollArts(g);
  return true;
}
