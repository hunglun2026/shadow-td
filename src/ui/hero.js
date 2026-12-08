// 角色狀態頁：關卡徽章、4 件裝備（點一格看詳情與強化）、所有屬性數值、技能書等級。
import { h, mount } from './dom.js?v=d440627a';
import { GEAR, GEAR_SLOTS, GEAR_MAX, GEAR_LV_NAME, fmtStat } from '../data/gear.js?v=d440627a';
import { BOOK, BADGE } from '../data/progression.js?v=d440627a';
import { power, derive, gearCost, upgradeGear } from '../meta/profile.js?v=d440627a';

const SLOT_COLOR = ['#e05a8a', '#3fb86a', '#d9a52a', '#8a6bd8'];
const SLOT_ICON = ['🏹', '🛡️', '💍', '📜'];
const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };
const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const num = (v) => String(Math.round(v));

export function renderHero(root, ctx) {
  const p = ctx.profile;
  let sel = 0, flash = '';
  const redraw = () => {
    const d = derive(p);
    const badgeAtk = BADGE.atk * p.cleared, badgeHp = BADGE.hp * p.cleared;
    const stats = [
      ['攻擊', num(d.atk)], ['血量', num(d.hp)], ['攻擊速度', `+${pct(d.spd)}`], ['暴擊率', pct(d.crit)],
      ['暴擊傷害', `x${Math.round(d.cdmg * 100) / 100}`], ['防禦（減傷）', pct(d.def)], ['每波回血', num(d.regen)], ['每 3 波護盾', num(d.shield)],
      ['技能傷害', `+${pct(d.skillDmg)}`], ['經驗加成', `+${pct(d.xpPct)}`],
    ];
    const slots = GEAR_SLOTS.map((name, s) => {
      const it = GEAR[s], lv = p.gear.lv[s];
      return h('button', { class: `eqslot${sel === s ? ' sel' : ''}${lv ? '' : ' empty'}`, style: `border-color:${SLOT_COLOR[s]}`, onpointerdown: () => { sel = s; redraw(); } },
        h('div', { class: 'eqicon' }, SLOT_ICON[s]), h('div', { class: 'eqname' }, lv ? it.name : name), h('div', { class: 'eqlv' }, lv ? `Lv ${lv}` : '未獲得'));
    });
    const it = GEAR[sel], lv = p.gear.lv[sel], cost = gearCost(p, sel);
    const detail = h('div', { class: 'eqdetail', style: `border-color:${SLOT_COLOR[sel]}` },
      h('div', { class: 'eqtitle' }, `${GEAR_SLOTS[sel]}　${it.name}`, h('small', {}, lv ? `${GEAR_LV_NAME[lv]}　Lv ${lv}/${GEAR_MAX}` : '尚未獲得')),
      h('div', { class: 'eqdesc' }, it.desc),
      lv ? h('div', { class: 'eqnow' }, `現在 ${fmtStat(it, it.per * lv)}`, lv < GEAR_MAX ? `　→　下一級 ${fmtStat(it, it.per * (lv + 1))}` : '　（已滿級）')
        : h('div', { class: 'eqnow' }, '打倒中型或大型 Boss 必掉一件，拿到重複的會升級'),
      lv ? (cost === null ? h('span', { class: 'maxed' }, '滿級')
        : h('button', { class: 'buy', disabled: p.ling < cost, onpointerdown: () => buy(() => upgradeGear(p, sel)) }, `強化　${cost} 靈玉`)) : null);
    mount(root, h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, `靈玉 ${p.ling}`)),
      h('div', { class: 'herocard' },
        h('div', { class: 'heroname' }, p.name || '無名勇者'),
        h('div', { class: 'herosub' }, `已通關第 ${p.cleared} 關　玩過 ${p.runs} 局　答對 ${p.correct} 題`),
        h('div', { class: 'herosub' }, `關卡徽章：攻擊 +${pct(badgeAtk)}　血量 +${pct(badgeHp)}（每通關一關永久增加）`)),
      h('h2', {}, '裝備（點一格看詳情）'), h('div', { class: 'eqrow' }, slots), detail,
      h('h2', {}, '角色屬性'), h('div', { class: 'statgrid' }, stats.map(([k, v]) => h('div', { class: 'stcell' }, h('span', {}, k), h('b', {}, v)))),
      h('h2', {}, '技能書'), h('div', { class: 'statgrid' }, Object.keys(BOOK.skills).map((id) => h('div', { class: 'stcell' }, h('span', {}, SKILL_NAME[id]), h('b', {}, `Lv ${p.book[id]}/${BOOK.max}`)))),
      h('div', { class: 'herobtns' }, h('button', { class: 'go', onpointerdown: ctx.onUpgrade }, '去修煉（人物屬性與技能書）'))));
  };
  function buy(fn) {
    const before = power(p);
    if (!fn()) return;
    flash = `戰力 +${power(p) - before}`;
    ctx.onChange();
    redraw();
    setTimeout(() => { flash = ''; redraw(); }, 1400);
  }
  redraw();
}
