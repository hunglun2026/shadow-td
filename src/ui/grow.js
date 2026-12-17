// 變強頁（2026-12-17 Steve：角色升級與技能升級太複雜，要簡化成直覺好玩）。取代舊的「修煉」「角色狀態與裝備」「商店」三頁。
// 對標：《Vampire Survivors》的 PowerUp 店（一種貨幣、一排大按鈕、價格寫在鈕上）、《Archero》的「一鍵升級」。
// 玩家只需要懂三件事：①一種貨幣（金幣）②每個項目一顆升級鈕，價格寫在上面 ③不知道買什麼就按「一鍵變強」。
// 規則在 meta/profile.js（groupCost、bookGold、autoUpgrade…），底下的存檔與平衡數字沒變。符石、永久強化清單、詳細數值收進最下面的「進階」。
import { h, remount } from './dom.js?v=7850d11f';
import { HERO_GROUPS, HERO_UP, BOOK, bookDmg, heroVal, AUTO_ORDER } from '../data/progression.js?v=7850d11f';
import { GEAR, GEAR_SLOTS, GEAR_SAFE, gearName, gearTier, plusOf } from '../data/gear.js?v=7850d11f';
import { BUFFS } from '../data/buffs.js?v=7850d11f';
import { EL_INK } from '../data/spells.js?v=7850d11f';
import { GEAR_ICON, hasArt, artUrl } from '../data/icons.js?v=7850d11f';
import { runeSection } from './runes.js?v=7850d11f';
import { power, derive, growCost, growBuy, autoUpgrade, groupLv, gearCost, enhanceGear } from '../meta/profile.js?v=7850d11f';

const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };
const SKILL_TIP = { tornado: '把怪吸成一團', bolt: '從天上劈下閃電', ice: '凍住一整片怪' };
const SLOT_ICON = ['弓', '甲', '戒', '符'];
const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const num = (v) => String(Math.round(v));
const delta = (u, a, b) => (u.fmt === 'pct' ? `+${Math.round((b - a) * 1000) / 10}%` : `+${Math.round((b - a) * 10) / 10}`);

export function renderGrow(root, ctx) {
  const p = ctx.profile;
  let flash = '', advOpen = false;
  const redraw = () => {
    const money = p.ling;
    const afford = AUTO_ORDER.some((id) => { const c = growCost(p, id); return c !== null && money >= c; });

    const heroCards = HERO_GROUPS.map((g) => {
      const c = growCost(p, g.id), lv = groupLv(p, g.id);
      const next = g.keys.filter((k) => p.hero[k] < HERO_UP[k].max).map((k) => `${HERO_UP[k].unit} ${delta(HERO_UP[k], heroVal(k, p.hero[k]), heroVal(k, p.hero[k] + 1))}`).join('、');
      return h('div', { class: 'gcard' },
        h('div', { class: 'gname' }, g.name, h('small', {}, `Lv ${lv}`)),
        h('div', { class: 'gtip' }, g.tip),
        h('div', { class: 'gnext' }, c === null ? '已經滿級' : `升級：${next}`),
        c === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy gbuy', disabled: money < c, onpointerdown: () => buy(() => growBuy(p, g.id)) }, `升級　${c}`));
    });

    const skillCards = Object.keys(BOOK.skills).map((id) => {
      const lv = p.book[id], c = growCost(p, id), el = BOOK.skills[id];
      const nextBr = BUFFS.filter((b) => b.skill === id && b.book > lv).sort((a, b) => a.book - b.book)[0];
      return h('div', { class: 'gcard', style: `border-color:${EL_INK[el]}` },
        h('div', { class: 'gname', style: `color:${EL_INK[el]}` }, SKILL_NAME[id], h('small', {}, `Lv ${lv}`)),
        h('div', { class: 'gtip' }, `${SKILL_TIP[id]}。技能傷害 +${Math.round(bookDmg(lv) * 100)}%`),
        h('div', { class: 'gnext' }, nextBr ? `Lv${nextBr.book} 學會：${nextBr.name}` : '分支都學會了'),
        c === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy gbuy', disabled: money < c, onpointerdown: () => buy(() => growBuy(p, id)) }, `升級　${c}`));
    });

    // 裝備：四格一排，一個「全部強化」。強化到 +9 為止，一定成功，不會爆炸
    const worn = GEAR_SLOTS.map((name, s) => (p.gear.eq[s] === 255 ? null : p.gear.eq[s]));          // 每個部位現在穿的那件（強化只花在穿著的）
    const owned = worn.filter((id) => id !== null && p.gear.lv[id] > 0);
    const slotView = GEAR_SLOTS.map((name, s) => {
      const id = worn[s];
      const lv = id === null ? 0 : p.gear.lv[id];
      return h('div', { class: 'eqslot' + (lv ? '' : ' empty'), style: lv ? `border-color:${gearTier(lv).color}` : '' },
        h('div', { class: 'eqicon' }, lv && hasArt(GEAR_ICON[s]) ? h('img', { src: artUrl(GEAR_ICON[s]), alt: '' }) : SLOT_ICON[s]),
        h('div', { class: 'eqname' }, lv ? GEAR[id].name : name), h('div', { class: 'eqlv' }, lv ? gearName(lv) : '打 Boss 掉'));
    });
    const gearTodo = owned.filter((id) => gearCost(p, id) !== null);
    const gearSum = gearTodo.reduce((a, id) => a + gearCost(p, id), 0);

    const d = derive(p);
    const stats = [['攻擊', num(d.atk)], ['血量', num(d.hp)], ['攻擊速度', `+${pct(d.spd)}`], ['暴擊率', pct(d.crit)], ['暴擊傷害', `x${Math.round(d.cdmg * 100) / 100}`],
      ['防禦', pct(d.def)], ['每波回血', num(d.regen)], ['每 3 波護盾', num(d.shield)], ['技能傷害', `+${pct(d.skillDmg)}`], ['經驗加成', `+${pct(d.xpPct)}`]];

    remount(root, 'grow', h('div', { class: 'card wide upg grow' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`))),
      h('button', { class: 'go gauto', disabled: !afford, onpointerdown: () => buy(() => autoUpgrade(p) > 0) }, afford ? '一鍵變強' : '金幣不夠，去打幾場再來'),
      h('p', { class: 'tip' }, '不知道買什麼就按這個：角色和技能輪流升級，直到金幣用完。打怪、答對題目、通關都會拿到金幣。'),
      h('h2', {}, '角色'), h('div', { class: 'gcards' }, heroCards),
      h('h2', {}, '技能（等級越高，局內三選一越多分支）'), h('div', { class: 'gcards' }, skillCards),
      h('h2', {}, '裝備'), h('div', { class: 'eqrow' }, slotView),
      owned.length === 0 ? h('p', { class: 'tip' }, '打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。')
        : gearTodo.length ? h('button', { class: 'buy gbuy wide', disabled: money < gearSum || false, onpointerdown: () => buy(() => { let any = false; for (const id of gearTodo) if (enhanceGear(p, id).ok) any = true; return any; }) }, `全部強化一級　${gearSum}`)
          : h('p', { class: 'tip' }, `裝備都強化到最高了（+${GEAR_SAFE}）。`),
      owned.length ? h('p', { class: 'tip' }, `強化一定成功，不會壞掉，最高到 +${GEAR_SAFE}。`) : null,
      h('details', { class: 'adv', open: advOpen ? true : null, ontoggle: (e) => { advOpen = e.target.open; } },
        h('summary', {}, '進階：符石、永久強化、詳細數值（可以不看）'),
        ...runeSection(p, runeSel(), () => { ctx.onChange(); redraw(); }, (s) => { runeSel(s); redraw(); }),
        h('h3', {}, '詳細數值'), h('div', { class: 'statgrid' }, stats.map(([k, v]) => h('div', { class: 'stcell' }, h('span', {}, k), h('b', {}, v)))),
        h('h3', {}, `人物 Lv${p.lv}・永久強化（每局升級選的都會留著）`),
        h('div', { class: 'statgrid' }, BUFFS.filter((b) => p.buffs[b.id]).map((b) => h('div', { class: 'stcell' }, h('span', {}, b.name), h('b', {}, b.max === Infinity ? `+${2 * p.buffs[b.id]}%` : `${p.buffs[b.id]}/${b.max}`)))))));
  };
  const runeSel = (v) => { if (v !== undefined) runeSel.v = v; return runeSel.v || 0; };
  function buy(fn) {
    const before = power(p);
    if (!fn()) return;
    flash = `戰力 +${power(p) - before}`;
    ctx.onChange();
    redraw();
    setTimeout(() => { flash = ''; redraw(); }, 1600);
  }
  redraw();
}
