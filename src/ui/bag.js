// 背包頁（2026-12-18 Steve：整個要像天堂，打開背包就有裝備欄和物品）。深色遊戲視窗：
// 左（手機在上）：人物裝備欄，主角站中間、五格照身體位置擺；點一格看詳情與強化。
// 右（手機在下）：分頁「物品」（金幣、技能書、超級魔法書，6x4 格）／「技能」（已學會的技能，點一個帶進戰鬥或卸下；天罰固定帶著）。
// 所有操作的詳情都出現在最下面同一個說明框。規則在 meta/skillbook.js、meta/profile.js。
import { h, remount } from './dom.js?v=f9fc22c5';
import { SKILL_IDS, SKILL_CAP, SKILL_SLOTS, SKILL_CONVERT, SUPER_ID, SKILL_MILES, skillDmgMul, skillTitle, skillTier } from '../data/progression.js?v=f9fc22c5';
import { GEAR, GEAR_SLOTS, gearName, gearTier, gearEff, fmtStat } from '../data/gear.js?v=f9fc22c5';
import { EL_INK, EL_NAME } from '../data/spells.js?v=f9fc22c5';
import { COMBOS } from '../data/combos.js?v=f9fc22c5';
import { GEAR_ICON, hasArt, artUrl } from '../data/icons.js?v=f9fc22c5';
import { equip, useBook, useSuper, convertBook } from '../meta/skillbook.js?v=f9fc22c5';
import { power, gearCost, enhanceGear } from '../meta/profile.js?v=f9fc22c5';

const INFO = {
  tornado: ['龍捲風', 'wind', '在整個戰場遊走，吸住怪並持續傷害'], bolt: ['落雷', 'thunder', '從天上劈下好幾道雷'], ice: ['冰柱', 'water', '砸下冰柱，凍住一整片怪'],
  meteor: ['流星火雨', 'fire', '落下火球，小範圍爆炸'], thorn: ['荊棘叢', 'wood', '長出荊棘，讓怪變慢、中毒'], rock: ['巨岩', 'earth', '砸下巨石，擊退並暈眩'],
  [SUPER_ID]: ['天罰', 'thunder', '每 18 秒降下天雷，全場所有怪同時挨一記重雷並暈眩'],
};
const STAT_NAME = { atkPct: '攻擊力', hpPct: '最大血量', xpPct: '經驗獲得', skillDmg: '技能傷害', cdr: '技能冷卻縮短' };
const SLOT_ICON = ['弓', '甲', '戒', '符', '冠'];
const fmtN = (n) => (n >= 10000 ? `${Math.floor(n / 1000) / 10}萬` : String(n));     // 格子右下角的數量，太長就縮成「1.2萬」
const icon = (key, fallback) => (hasArt(key) ? h('img', { src: artUrl(key), alt: '' }) : h('b', {}, fallback));

const INV_SLOTS = 24;                                  // 物品格 6 x 4，空格也畫出來（像天堂的背包格）

export function renderBag(root, ctx) {
  const p = ctx.profile;
  let sel = { t: 'gear', id: 0 }, note = '', conv = false, tab = 'item', toDetail = false;
  // 點兩下（2026-12-18 Steve：像天堂，左鍵點兩下直接使用／裝備；手機一樣連點兩下）：用兩次 pointerdown 的間隔判斷，不用 dblclick 事件
  // （手機瀏覽器的 dblclick 不可靠，而且格子每點一下就重畫，第二下落在新的元素上）
  let last = { k: '', t: 0 }, toast = { msg: '', until: 0 }, scrollT = 0;
  const DBL_MS = 380;
  const redraw = () => {
    const sk = p.sk;
    // 一格：t／id 決定點了選哪個、選取框、滑鼠移上去的說明小框（2026-12-18 Steve：點技能書或滑鼠移到要有說明）
    const cell = (cls, inner, t, id, badge) => h('button', { class: `lw-cell ${cls}${sel.t === t && sel.id === id ? ' sel' : ''}`,
      onpointerdown: (ev) => {
        const now = performance.now(), key = `${t}:${id}`, dbl = last.k === key && now - last.t < DBL_MS;
        last = dbl ? { k: '', t: 0 } : { k: key, t: now };
        sel = { t, id }; conv = false; note = '';
        if (dbl) { quick(t, id); return; }
        toDetail = ev.pointerType !== 'mouse'; redraw();
      },
      onpointerenter: (ev) => { if (ev.pointerType === 'mouse') showTip(ev.currentTarget, tipOf(t, id)); }, onpointerleave: hideTip },
      inner, badge ? h('i', { class: 'lw-n' }, String(badge)) : null);

    // 人物裝備欄（2026-12-18 Steve：要像天堂）：主角站在中間，五格照身體位置擺：冠在頭、符在頸、弓在左手、衣在身、戒在右手
    const eq = (s) => {
      const id = p.gear.eq[s] === 255 ? null : p.gear.eq[s], lv = id === null ? 0 : p.gear.lv[id];
      const c = cell(`lw-eq lw-eq${s}` + (lv ? '' : ' empty'), [lv ? icon(GEAR_ICON[s], SLOT_ICON[s]) : h('em', {}, GEAR_SLOTS[s]), lv ? h('small', {}, gearName(lv)) : null], 'gear', s);
      if (lv) { const col = gearTier(lv).color; c.style.borderColor = col; if (lv - 1 >= 10) c.style.boxShadow = `0 0 ${Math.min(18, 6 + (lv - 1) / 5)}px ${col}`; }      // 品階顏色框；+10 起發光（越高越亮）
      return c;
    };
    const doll = h('div', { class: 'lw-doll' }, h('div', { class: 'lw-me' }, icon('hero', '人')), ...[4, 3, 0, 1, 2].map(eq),
      h('div', { class: 'lw-name' }, p.name ? h('span', { 'data-raw': true }, p.name) : '無名勇者', `　Lv ${p.lv}`));

    // 物品格：金幣一疊、各種技能書、超級魔法書，其餘是空格
    const items = [cell('coin', icon('ic_coin', '金'), 'coin', '', p.ling > 0 ? fmtN(p.ling) : 0),
      ...SKILL_IDS.filter((id) => sk.bag[id] > 0).map((id) => cell('book', icon('sk_' + id, '書'), 'book', id, sk.bag[id])),
      sk.sup > 0 ? cell('book super', icon('ic_trophy', '超'), 'super', '', sk.sup) : null].filter(Boolean);
    while (items.length < INV_SLOTS) items.push(h('div', { class: 'lw-cell blank' }));

    // 技能分頁：已學會的技能，綠框是帶進戰鬥的；天罰固定帶著
    const known = SKILL_IDS.filter((id) => sk.lv[id] > 0);
    const skills = [...known.map((id) => cell('skill' + (sk.slot.includes(id) ? ' worn' : '') + ' tier' + skillTier(sk.lv[id]), [icon('sk_' + id, INFO[id][0][0]), h('small', {}, `Lv${sk.lv[id]}`)], 'skill', id)),
      sk.lv[SUPER_ID] ? cell('skill worn super', [icon('ic_trophy', '罰'), h('small', {}, `Lv${sk.lv[SUPER_ID]}`)], 'skill', SUPER_ID) : null].filter(Boolean);
    while (skills.length < 12) skills.push(h('div', { class: 'lw-cell blank' }));

    const tabBtn = (id, label) => h('button', { class: 'lw-tab' + (tab === id ? ' on' : ''), onpointerdown: () => { tab = id; redraw(); } }, label);
    remount(root, 'bag', h('div', { class: 'lw' },
      h('div', { class: 'lw-bar' }, h('b', {}, '背包'), h('span', {}, `戰力 ${power(p)}`), h('button', { class: 'lw-x', 'aria-label': '關閉', onpointerdown: ctx.onBack }, '✕')),
      h('div', { class: 'lw-body' }, doll,
        h('div', { class: 'lw-inv' },
          h('div', { class: 'lw-tabs' }, tabBtn('item', '物品'), tabBtn('skill', `技能 ${sk.slot.length}/${SKILL_SLOTS}`)),
          h('div', { class: 'lw-grid' }, tab === 'item' ? items : skills),
          tab === 'skill' ? comboList() : null,
          h('div', { class: 'lw-foot' }, icon('ic_coin', '金'), h('b', {}, `${p.ling}`), h('span', {}, tab === 'item' ? '點一下看說明，點兩下使用' : '綠框＝帶進戰鬥，點兩下裝備或卸下')))),
      h('div', { class: 'lw-detail' }, note ? h('div', { class: 'lw-note' }, note) : null, detail()), h('div', { class: 'lw-tip' })));
    if (toast.until > performance.now()) root.querySelector('.lw').append(h('div', { class: 'lw-toast' }, toast.msg));            // 操作結果的提示（手機的說明框在畫面外）
    if (toDetail) {                                                                                   // 手機點了格子：說明框在下面看不到，捲過去。等一下再捲：0.4 秒內若點第二下就是在操作，捲走會點不到
      toDetail = false; clearTimeout(scrollT);
      scrollT = setTimeout(() => { const d = root.querySelector('.lw-detail'); if (last.k && d) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, DBL_MS + 20);
    }
  };

  // 點兩下的快速操作：書＝使用（學會或升級）、超級魔法書＝使用、技能＝裝備或卸下、裝備＝強化一次。做不到時用提示說明原因
  function say(msg) { note = msg; toast = { msg, until: performance.now() + 1800 }; redraw(); }
  function quick(t, id) {
    const sk = p.sk;
    if (t === 'book') {
      const [name] = INFO[id], lv = sk.lv[id] | 0;
      if (!(sk.bag[id] > 0)) return say('這種書用完了');
      if (lv >= SKILL_CAP) return say(`${name}已經是最高等級`);
      return act(() => useBook(p, id), lv ? `${name} 升到 Lv${lv + 1}` : `學會了${name}`);
    }
    if (t === 'super') { const lv = sk.lv[SUPER_ID] | 0; return act(() => useSuper(p), lv ? `天罰升到 Lv${lv + 1}` : '學會了超級技能：天罰！') || say('沒有超級魔法書'); }
    if (t === 'skill') {
      if (id === SUPER_ID) return say('天罰固定帶著，不用裝備');
      const on = sk.slot.includes(id), name = INFO[id][0];
      if (!on && sk.slot.length >= SKILL_SLOTS) return say('技能欄已滿，先卸下一個');
      return act(() => equip(p, id), on ? `${name} 卸下` : `${name} 已裝備`);
    }
    if (t === 'gear') {
      const gid = p.gear.eq[id] === 255 ? null : p.gear.eq[id];
      if (gid === null || !(p.gear.lv[gid] > 0)) return say(`${GEAR_SLOTS[id]}欄還是空的`);
      const c = gearCost(p, gid), it = GEAR[gid], lv = p.gear.lv[gid];
      if (c === null) return say('已經強化到最高');
      if (p.ling < c) return say(`金幣不夠，強化要 ${c}`);
      return act(() => enhanceGear(p, gid).ok, `${it.name} 強化成功 ${gearName(lv + 1)}`);
    }
    redraw();                                                                                           // 金幣：沒有可以做的事，只是選取
  }

  // 組合技清單（技能分頁）：帶進戰鬥的技能湊得出的亮起來，其他寫還缺哪個
  function comboList() {
    const on = (id) => p.sk.slot.includes(id), nm = (id) => INFO[id][0];
    return h('div', { class: 'lw-combos' }, h('b', {}, '組合技（兩個技能都帶進戰鬥就自動發動）'),
      COMBOS.map((c) => {
        const ok = on(c.a) && on(c.b), miss = [c.a, c.b].filter((x) => !on(x)).map(nm);
        return h('div', { class: 'lw-combo' + (ok ? ' on' : '') }, h('span', {}, `${nm(c.a)}＋${nm(c.b)}`), h('b', {}, c.name),
          h('small', {}, ok ? c.desc : `還要帶：${miss.join('、')}`));
      }));
  }

  // 滑鼠移到格子上的說明小框（天堂式），放在格子下方，超出視窗就改放上方
  function showTip(el, [title, ...lines]) {
    const box = root.querySelector('.lw-tip'), win = root.querySelector('.lw');
    if (!box || !win) return;
    box.replaceChildren(h('b', {}, title), ...lines.filter(Boolean).map((t) => h('p', {}, t)));
    box.style.display = 'block';
    const r = el.getBoundingClientRect(), w = win.getBoundingClientRect();
    const left = Math.max(4, Math.min(r.left - w.left + r.width / 2 - box.offsetWidth / 2, w.width - box.offsetWidth - 4));
    const below = r.bottom - w.top + 6, above = r.top - w.top - box.offsetHeight - 6;
    box.style.left = `${left}px`; box.style.top = `${below + box.offsetHeight > w.height && above > 0 ? above : below}px`;
  }
  function hideTip() { const box = root.querySelector('.lw-tip'); if (box) box.style.display = 'none'; }

  // 每一格的說明：標題＋幾行字（滑鼠小框用；點了之後下方說明框有更完整的內容與按鈕）
  function tipOf(t, id) {
    const sk = p.sk;
    if (t === 'gear') {
      const gid = p.gear.eq[id] === 255 ? null : p.gear.eq[id], lv = gid === null ? 0 : p.gear.lv[gid];
      if (!lv) return [`${GEAR_SLOTS[id]}（空）`, '打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。'];
      const it = GEAR[gid];
      return [`${it.name} ${gearName(lv)}（${gearTier(lv).name}）`, `${it.desc}：${STAT_NAME[it.stat]} +${fmtStat(it, it.per * gearEff(lv))}`, '點兩下強化一次（花金幣，一定成功）'];
    }
    if (t === 'coin') return ['金幣', `持有 ${p.ling}`, '用來強化裝備、把技能書轉換成別種。'];
    if (t === 'super') return [`超級魔法書 x${sk.sup}`, '學會超強技能「天罰」：每 18 秒全場落雷並暈眩，不佔技能欄。', sk.lv[SUPER_ID] ? `已學會天罰 Lv${sk.lv[SUPER_ID]}，再用一本升 1 級` : '點兩下使用'];
    const [name, el, tip] = INFO[id], lv = sk.lv[id] | 0;
    if (t === 'book') return [`${name}書 x${sk.bag[id]}`, `${EL_NAME[el] || ''}系技能：${tip}。`, lv ? `你的${name}目前 Lv${lv}，用 1 本升到 Lv${lv + 1}` : `還沒學會，用 1 本就學會${name}`, '點兩下使用'];
    const cb = COMBOS.filter((c) => c.a === id || c.b === id).map((c) => `${c.name}（配${INFO[c.a === id ? c.b : c.a][0]}）`);
    return [`${skillTitle(id, lv)} Lv${lv}`, `${tip}。傷害 +${Math.round(skillDmgMul(lv) * 100)}%`, cb.length ? `組合技：${cb.join('、')}` : '', id === SUPER_ID ? '超級技能，一直帶著' : sk.slot.includes(id) ? '帶進戰鬥中（點兩下卸下）' : '沒帶進戰鬥（點兩下帶上）'];
  }

  function detail() {
    const sk = p.sk;
    if (sel.t === 'gear') {
      const s = sel.id, id = p.gear.eq[s] === 255 ? null : p.gear.eq[s];
      if (id === null || !(p.gear.lv[id] > 0)) return h('div', {}, h('b', {}, `${GEAR_SLOTS[s]}欄是空的`), h('p', { class: 'tip' }, '打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。'));
      const it = GEAR[id], lv = p.gear.lv[id], c = gearCost(p, id);
      return h('div', {}, h('b', { style: `color:${gearTier(lv).color}` }, `${it.name} ${gearName(lv)}　${gearTier(lv).name}`),
        h('p', { class: 'tip' }, `${it.desc}。${STAT_NAME[it.stat]} +${fmtStat(it, it.per * gearEff(lv))}`),
        c === null ? h('span', { class: 'maxed' }, '+99 已滿')
          : h('div', {}, h('p', { class: 'tip' }, `強化到 ${gearName(lv + 1)}：${STAT_NAME[it.stat]} +${fmtStat(it, it.per * gearEff(lv + 1))}（一定成功，不會壞）`),
            h('button', { class: 'buy', disabled: p.ling < c, onpointerdown: () => act(() => enhanceGear(p, id).ok, `${it.name} 強化成功`) }, `強化　${c} 金幣`)));
    }
    if (sel.t === 'skill') {
      const id = sel.id, [name, el, tip] = INFO[id], lv = sk.lv[id] | 0;
      const isSuper = id === SUPER_ID, on = sk.slot.includes(id);
      const nextMile = SKILL_MILES.find((m) => lv < m), shown = skillTitle(id, lv);
      return h('div', { style: `border-left:6px solid ${EL_INK[el]};padding-left:8px` }, h('b', {}, `${shown === name ? name : `${shown}（${name}）`}　Lv ${lv}${isSuper ? '（超級技能，不佔技能欄）' : on ? '（裝備中）' : ''}`),
        !isSuper && nextMile ? h('p', { class: 'tip' }, `再升到 Lv${nextMile} 會進化成「${skillTitle(id, nextMile)}」，招式變更大`) : null,
        h('p', { class: 'tip' }, `${tip}。傷害 +${Math.round(skillDmgMul(lv) * 100)}%`),
        isSuper ? null : h('button', { class: 'buy ' + (on ? 'danger' : ''), disabled: !on && sk.slot.length >= SKILL_SLOTS, onpointerdown: () => act(() => equip(p, id), on ? `${name} 卸下` : `${name} 已裝備`) }, on ? '卸下' : (sk.slot.length >= SKILL_SLOTS ? '技能欄已滿，先卸下一個' : '裝備')));
    }
    if (sel.t === 'book') {
      const id = sel.id, [name] = INFO[id], n = sk.bag[id] | 0, lv = sk.lv[id] | 0;
      if (n < 1) return h('p', { class: 'tip' }, '這種書用完了。');
      if (conv) {
        return h('div', {}, h('b', {}, `把「${name}書」換成哪一種？（每本 ${SKILL_CONVERT} 金幣）`),
          h('div', { class: 'sacts' }, SKILL_IDS.filter((x) => x !== id).map((x) => h('button', { class: 'buy', disabled: p.ling < SKILL_CONVERT, onpointerdown: () => act(() => { const ok = convertBook(p, id, x); conv = false; if (!(p.sk.bag[id] > 0)) sel = { t: 'book', id: x }; return ok; }, `${name}書 → ${INFO[x][0]}書`) }, INFO[x][0]))),
          h('button', { class: 'link', onpointerdown: () => { conv = false; redraw(); } }, '取消'));
      }
      const [, el, tip] = INFO[id];
      return h('div', { style: `border-left:6px solid ${EL_INK[el]};padding-left:8px` }, h('b', {}, `${name}書　x${n}`),
        h('p', { class: 'tip' }, `${EL_NAME[el] || ''}系技能：${tip}。`),
        h('p', { class: 'tip' }, lv ? `使用 1 本：${name} 從 Lv${lv} 升到 Lv${lv + 1}，傷害 +${Math.round(skillDmgMul(lv) * 100)}% → +${Math.round(skillDmgMul(lv + 1) * 100)}%（最高 ${SKILL_CAP}）` : `使用 1 本：學會${name}，學會後到「技能」分頁把它帶進戰鬥`),
        h('div', { class: 'sacts' },
          h('button', { class: 'buy', disabled: lv >= SKILL_CAP, onpointerdown: () => act(() => useBook(p, id), lv ? `${name} 升到 Lv${lv + 1}` : `學會了${name}`) }, lv ? '使用書升級' : '使用書學習'),
          h('button', { class: 'buy gray', onpointerdown: () => { conv = true; redraw(); } }, '轉換成別種')));
    }
    if (sel.t === 'coin') return h('div', {}, h('b', {}, `金幣　${p.ling}`), h('p', { class: 'tip' }, '打怪、通關會得到。用來強化裝備（點左邊的裝備格），或把技能書轉換成別種。'));
    if (sel.t === 'super') {
      const lv = sk.lv[SUPER_ID] | 0;
      return h('div', {}, h('b', {}, `超級魔法書　x${sk.sup}`),
        h('p', { class: 'tip' }, `全屬性，極稀有。${lv ? `使用 1 本讓「天罰」升到 Lv${lv + 1}` : '使用 1 本學會超強技能「天罰」：每 18 秒降下天雷，全場所有怪同時挨一記重雷並暈眩，不佔技能欄'}`),
        h('button', { class: 'buy', disabled: sk.sup < 1, onpointerdown: () => act(() => useSuper(p), lv ? `天罰升到 Lv${lv + 1}` : '學會了超級技能：天罰！') }, lv ? '使用書升級天罰' : '使用書學習天罰'));
    }
    return h('p', { class: 'tip' }, '點上面任何一格，這裡會出現詳情與操作。');
  }
  function act(fn, msg) {
    if (!fn()) return false;
    note = msg; toast = { msg, until: performance.now() + 1800 }; ctx.onChange(); redraw();
    return true;
  }
  redraw();
}
