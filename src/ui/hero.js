// 角色狀態頁：關卡徽章、4 件裝備（點一格看詳情與強化）、所有屬性數值、技能書等級。
// 裝備強化像《天堂》：+9 以內安全，之後有機率爆炸、裝備永久消失，賭之前要二次確認。
import { h, mount, remount } from './dom.js?v=234b13b8';
import { gate } from './gate.js?v=234b13b8';
import { GEAR, GEAR_SLOTS, GEAR_MAX, GEAR_SAFE, GEAR_MAX_PLUS, SCROLL_BONUS, plusOf, gearEff, gearName, gearTier, successRate, fmtStat } from '../data/gear.js?v=234b13b8';
import { BOOK, BADGE } from '../data/progression.js?v=234b13b8';
import { GEAR_ICON, hasArt, artUrl } from '../data/icons.js?v=234b13b8';
import { runeSection } from './runes.js?v=234b13b8';
import { BUFFS } from '../data/buffs.js?v=234b13b8';
import { power, derive, gearCost, enhanceGear } from '../meta/profile.js?v=234b13b8';

const SLOT_COLOR = ['#e05a8a', '#3fb86a', '#d9a52a', '#8a6bd8'];
const SLOT_ICON = ['弓', '甲', '戒', '符'];        // 沒有圖示時用字（手繪墨線風不用 emoji）
const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };
const STAT_NAME = { atkPct: '攻擊力', hpPct: '最大血量', xpPct: '經驗獲得', skillDmg: '技能傷害' };
const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const num = (v) => String(Math.round(v));

export function renderHero(root, ctx) {
  const p = ctx.profile;
  let sel = 0, flash = '', confirming = false, msg = null, useScroll = false;       // msg: { ok: true/false, text }
  const redraw = () => {
    const d = derive(p);
    const bc = Math.max(p.cleared, p.funCleared | 0), badgeAtk = BADGE.atk * bc, badgeHp = BADGE.hp * bc;
    const stats = [
      ['攻擊', num(d.atk)], ['血量', num(d.hp)], ['攻擊速度', `+${pct(d.spd)}`], ['暴擊率', pct(d.crit)],
      ['暴擊傷害', `x${Math.round(d.cdmg * 100) / 100}`], ['防禦（減傷）', pct(d.def)], ['每波回血', num(d.regen)], ['每 3 波護盾', num(d.shield)],
      ['技能傷害', `+${pct(d.skillDmg)}`], ['經驗加成', `+${pct(d.xpPct)}`],
    ];
    const slots = GEAR_SLOTS.map((name, s) => {
      const it = GEAR[s], lv = p.gear.lv[s];
      return h('button', { class: `eqslot${sel === s ? ' sel' : ''}${lv ? '' : ' empty'}`, style: `border-color:${lv ? gearTier(lv).color : SLOT_COLOR[s]}`, onpointerdown: () => { sel = s; confirming = false; msg = null; redraw(); } },
        h('div', { class: 'eqicon' }, hasArt(GEAR_ICON[s]) ? h('img', { src: artUrl(GEAR_ICON[s]), alt: '' }) : SLOT_ICON[s]), h('div', { class: 'eqname' }, lv ? it.name : name), h('div', { class: 'eqlv', style: lv ? `color:${gearTier(lv).color}` : '' }, lv ? `${gearName(lv)} ${gearTier(lv).name}` : '未獲得'));
    });
    const it = GEAR[sel], lv = p.gear.lv[sel], cost = gearCost(p, sel);
    const plus = plusOf(lv), risky = lv > 0 && plus >= GEAR_SAFE, rate = lv > 0 ? successRate(plus, useScroll && p.scrolls > 0) : 0;
    const body = [];
    if (lv) {
      body.push(h('div', { class: 'eqnow' }, `${STAT_NAME[it.stat]}：現在 +${fmtStat(it, it.per * gearEff(lv))}`, lv < GEAR_MAX ? `　→　強化到 ${gearName(lv + 1)} 後 +${fmtStat(it, it.per * gearEff(lv + 1))}` : '　（已是 +99）'));
      if (cost !== null) {
        body.push(risky ? h('div', { class: 'eqrisk' }, `這次強化成功率 ${pct(rate)}。失敗的話 ${it.name} 會爆炸、永久消失！`) : h('div', { class: 'eqsafe' }, `安定值以內（到 +${GEAR_SAFE}），一定成功`));
        if (risky) body.push(p.scrolls > 0
          ? h('button', { class: `buy ${useScroll ? '' : 'gray'}`, onpointerdown: () => { useScroll = !useScroll; confirming = false; redraw(); } }, useScroll ? `✔ 使用幸運卷軸（成功率 +${Math.round(SCROLL_BONUS * 100)}%，用掉 1 張，失敗還是會爆炸）` : `使用幸運卷軸？（有 ${p.scrolls} 張）`)
          : h('div', { class: 'eqsafe' }, '沒有幸運卷軸（打 Boss 很少掉，商店很貴）'));
        if (confirming) {
          body.push(h('div', { class: 'eqconfirm' }, `真的要賭嗎？${pct(1 - rate)} 的機率 ${it.name} 會永遠消失`,
            h('div', { class: 'gbtns' },
              h('button', { class: 'buy danger', onpointerdown: () => doEnhance() }, `確定強化　${cost} 金幣`),
              h('button', { class: 'buy gray', onpointerdown: () => { confirming = false; redraw(); } }, '取消'))));
        } else {
          body.push(h('button', { class: risky ? 'buy danger' : 'buy', disabled: p.ling < cost, onpointerdown: () => { if (risky) { confirming = true; msg = null; redraw(); } else doEnhance(); } }, `強化　${cost} 金幣`));
        }
      } else body.push(h('span', { class: 'maxed' }, '已是最高 +99'));
    } else body.push(h('div', { class: 'eqnow' }, '打倒中型或大型 Boss 必掉一件，拿到重複的在安定值以內會自動加 1 級'));
    const detail = h('div', { class: 'eqdetail', style: `border-color:${SLOT_COLOR[sel]}` },
      h('div', { class: 'eqtitle', style: lv ? `color:${gearTier(lv).color}` : '' }, `${GEAR_SLOTS[sel]}　${it.name}${lv ? ' ' + gearName(lv) + '　' + gearTier(lv).name : ''}`, h('small', {}, lv ? `最高 +${GEAR_MAX_PLUS}` : '尚未獲得')),
      h('div', { class: 'eqdesc' }, it.desc),
      msg ? h('div', { class: msg.ok ? 'eqwin' : 'eqboom' }, msg.text) : null, body);
    remount(root, 'hero', h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`), h('span', {}, `卷軸 ${p.scrolls}`))),
      h('div', { class: 'herocard' },
        h('div', { class: 'heroname' }, p.name || '無名勇者'),
        h('div', { class: 'herosub' }, `已通關第 ${p.cleared} 關　玩過 ${p.runs} 局　答對 ${p.correct} 題`),
        h('div', { class: 'herosub' }, `關卡徽章：攻擊 +${pct(badgeAtk)}　血量 +${pct(badgeHp)}（每通關一關永久增加）`)),
      h('h2', {}, '裝備（點一格看詳情）'), h('div', { class: 'eqrow' }, slots), detail,
      ...runeSection(p, sel, () => { ctx.onChange(); redraw(); }, (s) => { sel = s; confirming = false; msg = null; redraw(); }),
      h('h2', {}, '角色屬性'), h('div', { class: 'statgrid' }, stats.map(([k, v]) => h('div', { class: 'stcell' }, h('span', {}, k), h('b', {}, v)))),
      h('h2', {}, `人物 Lv${p.lv}・永久強化（每局升級選的都會留著）`),
      h('div', { class: 'statgrid' }, BUFFS.filter((b) => p.buffs[b.id]).map((b) => h('div', { class: 'stcell' }, h('span', {}, b.name), h('b', {}, b.max === Infinity ? `+${2 * p.buffs[b.id]}%` : `${p.buffs[b.id]}/${b.max}`)))),
      h('h2', {}, '技能書'), h('div', { class: 'statgrid' }, Object.keys(BOOK.skills).map((id) => h('div', { class: 'stcell' }, h('span', {}, SKILL_NAME[id]), h('b', {}, `Lv ${p.book[id]}/${BOOK.max}`)))),
      h('div', { class: 'herobtns' }, h('button', { class: 'go', onpointerdown: ctx.onUpgrade }, '去修煉（人物屬性與技能書）'), gate(p, 'shop', '商店（幸運卷軸）', ctx.onShop))));
  };
  function doEnhance() {
    const before = power(p), name = GEAR[sel].name;
    const r = enhanceGear(p, sel, Math.random, useScroll);
    if (p.scrolls <= 0) useScroll = false;
    confirming = false;
    if (!r.ok) return redraw();
    ctx.onChange();                                     // 先存檔：爆炸不能靠重新整理反悔
    if (r.result === 'boom') msg = { ok: false, text: `爆炸了！${name} 永遠消失了……` };
    else { msg = { ok: true, text: `強化成功：${name} 升到 ${gearName(r.lv)}` }; flash = `戰力 +${power(p) - before}`; setTimeout(() => { flash = ''; redraw(); }, 1400); }
    redraw();
  }
  redraw();
}
