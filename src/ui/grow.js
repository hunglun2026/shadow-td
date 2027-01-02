// 變強頁（2026-12-17 Steve：像天堂，人物每升 1 級給 5 點，自己配到 5 種能力；金幣只拿來強化裝備，裝備可到 +99）。
// 取代舊的修煉、角色狀態與裝備、商店三頁；技能書、符石、幸運卷軸都已取消。
// 玩家只需要懂：①上面有「可用點數」②每種能力按 +1 或 +5 ③不知道怎麼配就按「一鍵變強」。規則在 meta/profile.js（addPoints、autoUpgrade…）。
import { h, remount } from './dom.js?v=e5074199';
import { HERO_GROUPS, HERO_UP, PTS_PER_LV, heroVal } from '../data/progression.js?v=e5074199';
import { GEAR, GEAR_SLOTS, gearName, gearTier, gearEff, fmtStat } from '../data/gear.js?v=e5074199';
import { GEAR_ICON, hasArt, artUrl } from '../data/icons.js?v=e5074199';
import { power, derive, ptsFree, ptsEarned, groupLv, groupMax, addPoints, resetPoints, autoUpgrade, gearCost, enhanceGear } from '../meta/profile.js?v=e5074199';

const SLOT_ICON = ['弓', '甲', '戒', '符', '冠'];
import { STAT_NAME } from './bag.js?v=e5074199';
const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const num = (v) => String(Math.round(v));
const fmtVal = (u, v) => (u.fmt === 'pct' ? pct(v) : num(v));

export function renderGrow(root, ctx) {
  const p = ctx.profile;
  let flash = '', advOpen = false;
  const redraw = () => {
    const free = ptsFree(p), d = derive(p);
    const nothingToDo = free <= 0 && !p.gear.eq.some((id, s) => id !== 255 && gearCost(p, id) !== null && p.ling >= gearCost(p, id));

    const rows = HERO_GROUPS.map((g) => {
      const lv = groupLv(p, g.id), full = lv >= groupMax(g.id);
      const now = g.keys.map((k) => `${HERO_UP[k].unit} ${fmtVal(HERO_UP[k], heroVal(k, p.hero[k]))}`).join('　');
      return h('div', { class: 'prow' },
        h('div', { class: 'pname' }, g.name, h('small', {}, `${lv} 點`)),
        h('div', { class: 'pnow' }, now, h('small', {}, g.tip)),
        full ? h('span', { class: 'maxed' }, '滿')
          : h('div', { class: 'pbtns' },
            h('button', { class: 'buy', disabled: free < 1, onpointerdown: () => act(() => { p.manual = true; return addPoints(p, g.id, 1); }) }, '+1'),
            h('button', { class: 'buy', disabled: free < 5, onpointerdown: () => act(() => { p.manual = true; return addPoints(p, g.id, 5); }) }, '+5')));
    });

    const slotView = GEAR_SLOTS.map((name, s) => {
      const id = p.gear.eq[s] === 255 ? null : p.gear.eq[s], lv = id === null ? 0 : p.gear.lv[id], c = id === null ? null : gearCost(p, id);
      return h('div', { class: 'gslot' + (lv ? '' : ' empty'), style: lv ? `border-color:${gearTier(lv).color}` : '' },
        h('div', { class: 'eqicon' }, lv && hasArt(GEAR_ICON[s]) ? h('img', { src: artUrl(GEAR_ICON[s]), alt: '' }) : SLOT_ICON[s]),
        h('div', { class: 'eqname' }, lv ? GEAR[id].name : name),
        h('div', { class: 'eqlv', style: lv ? `color:${gearTier(lv).color}` : '' }, lv ? `${gearName(lv)} ${gearTier(lv).name}` : '打 Boss 掉'),
        lv ? h('div', { class: 'eqeff' }, `${STAT_NAME[GEAR[id].stat]} +${fmtStat(GEAR[id], GEAR[id].per * gearEff(lv))}`) : null,
        lv ? (c === null ? h('span', { class: 'maxed' }, '+99 滿')
          : h('button', { class: 'buy', disabled: p.ling < c, onpointerdown: () => act(() => enhanceGear(p, id).ok) }, `強化 ${c}`)) : null);
    });

    const stats = [['攻擊', num(d.atk)], ['血量', num(d.hp)], ['攻擊速度', `+${pct(d.spd)}`], ['暴擊率', pct(d.crit)], ['暴擊傷害', `x${Math.round(d.cdmg * 100) / 100}`],
      ['防禦', pct(d.def)], ['每波回血', num(d.regen)], ['每 3 波護盾', num(d.shield)], ['神通傷害', `+${pct(d.skillDmg)}`], ['經驗加成', `+${pct(d.xpPct)}`]];

    remount(root, 'grow', h('div', { class: 'card wide upg grow' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`))),
      h('div', { class: 'ptsbar' }, h('b', {}, `可用點數 ${free}`), h('small', {}, `人物 Lv${p.lv}　每升 1 級 +${PTS_PER_LV} 點（共 ${ptsEarned(p)} 點）`)),
      h('button', { class: 'chip autochip' + (p.manual ? '' : ' on'), 'aria-pressed': String(!p.manual), onclick: () => { p.manual = !p.manual; if (!p.manual) act(() => autoUpgrade(p) > 0); ctx.onChange(); redraw(); } }, p.manual ? '自動變強：關' : '✓ 每局結束自動變強'),
      nothingToDo && !p.manual ? null : h('button', { class: 'go gauto', disabled: nothingToDo, onpointerdown: () => act(() => autoUpgrade(p) > 0) }, nothingToDo ? '沒有可以變強的了，去打幾場' : '一鍵變強'),
      h('p', { class: 'tip' }, '點數平均分配，金幣用來強化裝備。想自己配，先把上面的自動變強關掉。'),
      h('h2', {}, '能力（點數）'), h('div', { class: 'prows' }, rows),
      h('button', { class: 'link', onpointerdown: () => act(() => { const had = Object.values(p.hero).some((v) => v > 0); if (had) { resetPoints(p); p.manual = true; } return had; }) }, '全部洗掉重配（免費）'),
      h('h2', {}, '裝備（金幣強化，一定成功，最高 +99）'), h('div', { class: 'gslots' }, slotView),
      h('p', { class: 'tip' }, '打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。'),
      h('details', { class: 'adv', open: advOpen ? true : null, ontoggle: (e) => { advOpen = e.target.open; } },
        h('summary', {}, '進階：詳細數值（可以不看）'),
        h('div', { class: 'statgrid' }, stats.map(([k, v]) => h('div', { class: 'stcell' }, h('span', {}, k), h('b', {}, v)))))));
  };
  function act(fn) {
    const before = power(p);
    if (!fn()) return;
    const gain = power(p) - before;
    flash = gain > 0 ? `戰力 +${gain}` : '';
    ctx.onChange();
    redraw();
    if (flash) setTimeout(() => { flash = ''; redraw(); }, 1600);
  }
  redraw();
}
