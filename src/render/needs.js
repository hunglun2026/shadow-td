// 這一局用得到哪些圖（2027-01-02）：只先載這一關的背景、會出來的怪、這位主角的東西，第一次開啟少載一半；
// 其他的等首頁閒著再慢慢抓到瀏覽器暫存（engine.js 的 fetchRest），之後換關卡就不用等。
import { ART } from '../../assets/art/list.js?v=9e013b1a';
import { waveSpec } from '../data/waves.js?v=9e013b1a';
import { ENEMIES } from '../data/enemies.js?v=9e013b1a';
import { ARTS, artIcon } from '../data/arts.js?v=9e013b1a';
import { THEMES } from '../data/stages.js?v=9e013b1a';
import { CFG } from '../core/config.js?v=9e013b1a';
import { makeRng } from '../core/rng.js?v=9e013b1a';

const ALL = ART.filter((k) => k !== 'title' && !/^(e_|hero|mage_|summoner_)/.test(k) && (!k.startsWith('ui_') || k === 'ui_btn2' || k === 'ui_ribbon' || k === 'ui_panel'));

const PROP = { bp_rock: 'general', bp_club: 'warlord', bp_bug: 'summoner', bp_paw: 'cat' };      // 哪隻魔王的大招道具
// 這一關會出現的怪：把每一波的名單真的排一次，再加上牠們會叫出來的、寶藏鼠、Boss 輪替。多列沒關係，少列會看到空白的怪
export function foesOf(stage) {
  const s = new Set(['beetle', 'treasure', 'runner', 'big', 'cat']), rng = makeRng(7);
  for (let n = 1; n <= CFG.STAGE_WAVES; n++) for (const e of waveSpec(n, rng, stage, CFG.STAGE_WAVES, CFG.FUN_SWARM(stage))) s.add(e.type);
  for (const t of [...s]) if (ENEMIES[t].summon) s.add(ENEMIES[t].summon.type);
  return s;
}
// o：{ who, stage, look（每日挑戰的場地）, all（試煉塔：什麼怪都會來） }
export function battleArt(o) {
  const foes = o.all ? null : foesOf(o.stage || 1), bg = `bg_${o.look ? o.look.theme : ((o.stage || 1) - 1) % THEMES.length}`;
  const arts = new Set(ARTS.filter((a) => !a.who || a.who === o.who).flatMap((a) => [1, 2, 3].map((n) => artIcon(a, n)))), other = new Set(ARTS.flatMap((a) => [1, 2, 3].map((n) => artIcon(a, n))).filter((k) => !arts.has(k)));
  return ALL.filter((k) => k.startsWith('bp_') ? !foes || foes.has(PROP[k]) : /^f[mf]_/.test(k) ? !foes || foes.has(k.slice(3)) : k.startsWith('bg_') ? k === bg : k.startsWith('hm_') ? k === 'hm_' + o.who
    : k.startsWith('bm_') ? (o.who === 'summoner' && k.endsWith('_1')) ||      /* 二、三階的動作圖很大，帶著那隻時才補載（beastview.js） */ (o.old && (k === 'bm_bear_1' || k === 'bm_deer_1')) : !/^(art|beast|sk)_/.test(k) || !other.has(k));
}
export const needOf = (g) => ({ who: g.who, stage: g.stage, look: g.look, all: !!g.cfg.TOWER, old: !g.cfg.SIMPLE });
export const restArt = () => ALL;
