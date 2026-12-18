// 首頁（2026-12-12 改版，Steve：「參考別人的 UI，我們的超級 AI 感」）
// 參考手機塔防與肉鴿遊戲的首頁：頂端資源列（頭像等級、戰力、金幣）、中間留給主視覺、一顆大的開始鈕、下方圖示格（字只留兩三個）。
// 從畫面拿掉的說明（記在這裡）：「選擇關卡（目前第 N 關）」→ 關卡顯示在開始鈕；「學習設定與紀錄（目前：九九乘法）」→ 點學習進去看；
// 「登入／建立帳號（換電腦也能接著玩）」→ 帳號格，登入後右上角綠點；「最高第 N 波」不再放首頁。
// 第一次進來只有開始鈕、圖鑑、學習、帳號（降低新手負擔），第一局打完才出現其他。
import { h, mount } from './dom.js?v=9397d8a4';
import { power, ptsFree, unlocked, renamesLeft, NAME_CHANGES } from '../meta/profile.js?v=9397d8a4';
import { UNLOCK } from '../data/progression.js?v=9397d8a4';
import { nameProblem, NAME_MAX } from '../core/names.js?v=9397d8a4';
import { VERSION } from '../version.js?v=9397d8a4';
import { hasArt, artUrl } from '../data/icons.js?v=9397d8a4';
import { stageInfo } from '../data/stages.js?v=9397d8a4';

const ico = (k, cls = 'tico') => (hasArt(k) ? h('img', { class: cls, src: artUrl(k), alt: '' }) : h('b', { class: cls + ' none' }, ''));

// 一格圖示按鈕；gateKey 有值時，還沒解鎖就灰掉並寫第幾關開放
function tile(p, key, icon, label, onOpen, { gateKey, badge, dot } = {}) {
  if (gateKey && !unlocked(p, gateKey)) {
    return h('button', { class: 'tile locked', 'data-go': key, disabled: true }, ico(icon), h('span', {}, label), h('small', {}, `第 ${UNLOCK[gateKey]} 關`));
  }
  return h('button', { class: 'tile', 'data-go': key, title: label, onpointerdown: onOpen }, ico(icon), h('span', {}, label),
    badge ? h('i', { class: 'badge' }, String(badge)) : null, dot ? h('i', { class: 'dot' }) : null);
}

export function renderHome(root, ctx) {
  const p = ctx.profile;
  const first = p.runs === 0;
  // 綽號最多可以設定 3 次（含第一次，Steve 2026-12-17）：平常唯讀，按「修改綽號」才能編輯；每次都要按兩次確認才存，次數用完就鎖死
  const left = renamesLeft(p);
  let editing = !p.name;                                              // 還沒取過綽號就直接可以打
  const nameInput = h('input', { class: 'nick', maxlength: String(NAME_MAX), placeholder: '取一個遊戲綽號', value: p.name || '', autocomplete: 'off', readonly: editing ? null : 'readonly', 'aria-label': '遊戲綽號' });
  const hint = h('div', { class: 'namehint' }, '');
  let armed = false;
  const unlock = () => { editing = true; nameInput.removeAttribute('readonly'); nameInput.focus(); nameInput.select(); editBtn.style.display = 'none'; okBtn.style.display = ''; };
  const editBtn = (p.name && left > 0) ? h('button', { class: 'go sm nickok', onpointerdown: unlock }, `修改綽號（還能改 ${left} 次）`) : null;
  const okBtn = (!p.name || left > 0) ? h('button', { class: 'go sm nickok', style: p.name ? 'display:none' : '', onpointerdown: () => {
    const v = nameInput.value.trim(), why = v ? nameProblem(v) : '請先打綽號';
    hint.textContent = why; hint.style.display = why ? 'block' : 'none';
    if (why) { armed = false; okBtn.textContent = '確定綽號'; return; }
    if (v === p.name) { hint.textContent = '跟現在的綽號一樣'; hint.style.display = 'block'; return; }
    if (!armed) { armed = true; okBtn.textContent = `再按一次：改成「${v}」（之後只剩 ${Math.max(0, left - 1)} 次可改）`; return; }
    ctx.onName(v);
  } }, '確定綽號') : null;
  nameInput.addEventListener('input', () => { armed = false; if (okBtn) okBtn.textContent = '確定綽號'; });
  if (p.name && left === 0) hint.textContent = `綽號已經改了 ${NAME_CHANGES} 次，不能再改`, hint.style.display = 'block';
  const tiles = [
    first ? null : tile(p, 'stages', 'ic3_map', '選關', ctx.onStages),
    first ? null : tile(p, 'upgrade', 'ic3_train', '變強', ctx.onUpgrade, { badge: ptsFree(p) > 0 ? ptsFree(p) : 0 }),                    // 角色、修煉、商店合併成一頁（2026-12-17）
    first ? null : tile(p, 'skills', 'g_armor', '背包', ctx.onSkills, { badge: ctx.skillBooks > 0 ? ctx.skillBooks : 0 }),
    first ? null : tile(p, 'quest', 'ic3_medal', '任務', ctx.onQuest, { dot: ctx.questDot }),
    ctx.fun ? null : tile(p, 'learn', 'ic3_learn', '學習', ctx.onLearn),                                   // 完全娛樂不用答題，沒有題目可選，也不記學習紀錄，所以不放這個入口
    tile(p, 'codex', 'ic3_codex', '圖鑑', ctx.onCodex),
    first ? null : tile(p, 'achieve', 'ic3_medal', '成就', ctx.onAchieve, { badge: ctx.achReady }),
    first ? null : tile(p, 'tower', 'ic_trophy', p.towerBest ? `試煉塔 ${p.towerBest}層` : '試煉塔', ctx.onTower, { gateKey: 'tower' }),   // 試煉塔（2026-12-18）：一層一波往上爬，倒下為止
    first ? null : tile(p, 'rank', 'ic3_rank', '排行', ctx.onRank, { gateKey: 'rank' }),
    tile(p, 'account', 'ic3_key', ctx.account ? '帳號' : '登入', ctx.onAccount, { dot: !!ctx.account }),     // 沒登入時直接寫「登入」，換新裝置的人才找得到
  ];
  mount(root, h('div', { class: 'home' },
    first ? h('div') : h('div', { class: 'topbar' },
      h('span', { class: 'res lv' }, ico('hero_face', 'avatar'), h('b', {}, `Lv${p.lv}`)),
      h('span', { class: 'res' }, ico('ic_power', 'rico'), h('b', {}, String(power(p)))),
      h('span', { class: 'res' }, ico('ic_coin', 'rico'), h('b', {}, String(p.ling)))),
    h('div', { class: 'logo' }, h('h1', {}, '符咒守護者'), h('div', { class: 'tagline' }, ctx.fun ? '施放符咒，守住村子的大門' : '答對題目抽符咒，守住村子的大門')),
    h('div', { class: 'card homepanel' },
      ctx.notice ? h('div', { class: 'newbest' }, ctx.notice) : null,
      first ? null : nameInput, first ? null : editBtn, first ? null : okBtn, first ? null : hint,               // 新玩家先不填綽號（排行榜第 3 關才開）
      h('div', { class: 'modeswitch' },
        h('button', { class: ctx.fun ? 'on' : '', onclick: () => ctx.onMode(true) }, '完全娛樂'),
        h('button', { class: ctx.fun ? '' : 'on', onclick: () => ctx.onMode(false) }, '答題模式')),
      ctx.fun ? h('div', { class: 'modehint' }, '不用答題，符咒定時自動補給（進度另算，有自己的娛樂排行榜）') : null,
      h('button', { class: 'go start', onpointerdown: () => { ctx.onStart(); } }, '開始守護', h('small', {}, `第 ${ctx.stage} 關`), h('small', { class: 'stageinfo' }, (() => { const i = stageInfo(ctx.stage); return `${i.region}　Boss：${i.boss}${i.bossN > 1 ? ` x${i.bossN}` : ''}`; })())),
      first || !ctx.daily ? null : h('button', { class: 'go alt dailybtn' + (ctx.daily.done ? ' done' : ''), 'data-go': 'daily', onpointerdown: () => ctx.onDaily() },
        h('b', {}, ctx.daily.done ? '每日挑戰（今天已領獎，可再玩）' : '每日挑戰'),
        h('small', {}, `今日規則：${ctx.daily.rule.name}　${ctx.daily.rule.desc}　（本週 ${ctx.daily.days}/3 天）`)),
      h('div', { class: 'subline' }, ctx.fun ? '專心放符咒、守城門' : h('button', { class: 'link', 'data-go': 'topics', onpointerdown: ctx.onLearn }, `題目：${ctx.topics}（點這裡更換）`), ctx.account ? `　帳號 ${ctx.account}` : ''),
      first && !ctx.account ? h('button', { class: 'link loginhint', 'data-go': 'login', onpointerdown: ctx.onAccount }, '已經有帳號？按這裡登入') : null,   // 新玩家畫面沒有圖示格，要有一行明顯的登入入口
      h('div', { class: 'tilegrid' }, tiles),
      h('div', { class: 'homefoot' },                                  // 聲音、關於、版本號併成一列；版本號固定顯示在主畫面底部（商用標準：不藏在選單裡）。備份入口已拿掉（Steve 2026-12-16：以登入帳號為主）
        h('button', { class: 'link', 'data-go': 'sound', onpointerdown: ctx.onSound }, '聲音'),
        h('button', { class: 'link', 'data-go': 'about', onpointerdown: ctx.onAbout }, '關於與隱私'),
        h('span', { class: 'ver' }, `v${VERSION}`)))));
  root.classList.add('homebg');
}
