// 裝備頁（像天堂的人物裝備欄）：主角站中間，五格照身體位置擺，點一格看詳情與強化，點兩下直接強化一次。
// 2026-12-31 簡化：永久累積只剩等級與裝備，原本的技能書、技能分頁、組合技都拿掉了。規則在 meta/profile.js。
import { h, remount } from './dom.js?v=eb690d77';
import { GEAR, GEAR_SLOTS, gearName, gearTier, gearEff, fmtStat } from '../data/gear.js?v=eb690d77';
import { GEAR_ICON, hasArt, artUrl } from '../data/icons.js?v=eb690d77';
import { power, gearCost, enhanceGear } from '../meta/profile.js?v=eb690d77';

export const STAT_NAME = { atkPct: '攻擊力', hpPct: '最大血量', xpPct: '經驗獲得', skillDmg: '神通傷害', cdr: '神通間隔縮短' };
const DBL_MS = 380;                                      // 兩次點擊的間隔；不用 dblclick 事件：手機不可靠，而且每點一下就重畫，第二下落在新的元素上
const icon = (key) => (hasArt(key) ? h('img', { src: artUrl(key), alt: '' }) : null);

export function renderBag(root, ctx) {
  const p = ctx.profile;
  const worn = (s) => { const id = p.gear.eq[s]; return id !== 255 && p.gear.lv[id] > 0 ? id : null; };
  let sel = Math.max(0, GEAR_SLOTS.findIndex((_, s) => worn(s) !== null)), last = { s: -1, t: 0 }, toast = { msg: '', until: 0 };

  function enhance(s) {
    const id = worn(s);
    if (id === null) return say(`${GEAR_SLOTS[s]}欄還是空的`);
    const c = gearCost(p, id);
    if (c === null) return say('已經強化到最高');
    if (!enhanceGear(p, id).ok) return say(`金幣不夠，強化要 ${c}`);
    ctx.onChange();
    say(`${GEAR[id].name} 強化成功 ${gearName(p.gear.lv[id])}`);
  }
  function say(msg) { toast = { msg, until: performance.now() + 1800 }; redraw(); }

  const cell = (s) => {
    const id = worn(s), lv = id === null ? 0 : p.gear.lv[id];
    const c = h('button', { class: `lw-cell lw-eq lw-eq${s}${lv ? '' : ' empty'}${sel === s ? ' sel' : ''}`, 'data-slot': String(s), onpointerdown: () => {
      const now = performance.now(), dbl = last.s === s && now - last.t < DBL_MS;
      last = dbl ? { s: -1, t: 0 } : { s, t: now };
      sel = s;
      if (dbl) enhance(s); else redraw();
    } }, lv ? icon(GEAR_ICON[s]) : h('em', {}, GEAR_SLOTS[s]), lv ? h('small', {}, gearName(lv)) : null);
    if (lv) { const col = gearTier(lv).color; c.style.borderColor = col; if (lv > 10) c.style.boxShadow = `0 0 ${Math.min(18, 6 + (lv - 1) / 5)}px ${col}`; }      // 品階顏色框；+10 起發光
    return c;
  };

  function detail() {
    const id = worn(sel);
    if (id === null) return h('div', {}, h('b', {}, `${GEAR_SLOTS[sel]}欄是空的`), h('p', { class: 'tip' }, '打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。'));
    const it = GEAR[id], lv = p.gear.lv[id], c = gearCost(p, id), stat = (l) => `${STAT_NAME[it.stat]} +${fmtStat(it, it.per * gearEff(l))}`;
    return h('div', {}, h('b', { style: `color:${gearTier(lv).color}` }, `${it.name} ${gearName(lv)}　${gearTier(lv).name}`),
      h('p', { class: 'tip' }, `${it.desc}。${stat(lv)}`),
      c === null ? h('span', { class: 'maxed' }, '+99 已滿')
        : h('div', {}, h('p', { class: 'tip' }, `強化到 ${gearName(lv + 1)}：${stat(lv + 1)}（一定成功，不會壞）`),
          h('button', { class: 'buy', disabled: p.ling < c, onpointerdown: () => enhance(sel) }, `強化　${c} 金幣`)));
  }

  function redraw() {
    remount(root, 'bag', h('div', { class: 'lw' },
      h('div', { class: 'lw-bar' }, h('b', {}, '裝備'), h('span', {}, `戰力 ${power(p)}`), h('button', { class: 'lw-x', 'aria-label': '關閉', onpointerdown: ctx.onBack }, '✕')),
      h('div', { class: 'lw-body' }, h('div', { class: 'lw-doll' }, h('div', { class: 'lw-me' }, icon('hero')), ...[4, 3, 0, 1, 2].map(cell),
        h('div', { class: 'lw-name' }, p.name ? h('span', { 'data-raw': true }, p.name) : '無名勇者', `　Lv ${p.lv}`))),
      h('div', { class: 'lw-foot' }, icon('ic_coin'), h('b', {}, String(p.ling)), h('span', {}, '點一下看說明，點兩下強化一次')),
      h('div', { class: 'lw-detail' }, detail()),
      toast.until > performance.now() ? h('div', { class: 'lw-toast' }, toast.msg) : null));
  }
  redraw();
}
