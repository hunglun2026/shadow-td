// 首頁（2026-12-12 改版，Steve：「參考別人的 UI，我們的超級 AI 感」）
// 參考手機塔防與肉鴿遊戲的首頁：頂端資源列（頭像等級、戰力、金幣）、中間留給主視覺、一顆大的開始鈕、下方圖示格（字只留兩三個）。
// 從畫面拿掉的說明（記在這裡）：「選擇關卡（目前第 N 關）」→ 關卡顯示在開始鈕；「學習設定與紀錄（目前：九九乘法）」→ 點學習進去看；
// 「登入／建立帳號（換電腦也能接著玩）」→ 帳號格，登入後右上角綠點；「最高第 N 波」不再放首頁。
// 第一次進來只有開始鈕、圖鑑、學習、帳號（降低新手負擔），第一局打完才出現其他。
import { h, mount } from './dom.js?v=323097a5';
import { power, ptsFree, unlocked, renamesLeft, NAME_CHANGES } from '../meta/profile.js?v=323097a5';
import { UNLOCK } from '../data/progression.js?v=323097a5';
import { nameProblem, NAME_MAX } from '../core/names.js?v=323097a5';
import { VERSION } from '../version.js?v=323097a5';
import { hasArt, artUrl } from '../data/icons.js?v=323097a5';
import { stageInfo } from '../data/stages.js?v=323097a5';
import { HARD } from '../core/boss.js?v=323097a5';
import { EN, switchLang } from '../i18n/index.js?v=323097a5';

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
  const editBtn = (p.name && left > 0) ? h('button', { class: 'go sm nickok', onpointerdown: unlock }, `修改（剩 ${left} 次）`) : null;
  const okBtn = (!p.name || left > 0) ? h('button', { class: 'go sm nickok', style: p.name ? 'display:none' : '', onpointerdown: () => {
    const v = nameInput.value.trim(), why = v ? nameProblem(v) : '請先打綽號';
    hint.textContent = why; hint.style.display = why ? 'block' : 'none'; hint.style.color = '';
    if (why) { armed = false; okBtn.textContent = '確定'; return; }
    if (v === p.name) { hint.textContent = '跟現在的綽號一樣'; hint.style.display = 'block'; return; }
    if (!armed) { armed = true; okBtn.textContent = '再按一次'; hint.textContent = `要改成「${v}」，之後只剩 ${Math.max(0, left - 1)} 次可改`; hint.style.display = 'block'; hint.style.color = '#5a4c3e'; return; }
    ctx.onName(v);
  } }, '確定') : null;
  nameInput.addEventListener('input', () => { armed = false; hint.style.display = 'none'; if (okBtn) okBtn.textContent = '確定'; });
  if (p.name && left === 0) hint.textContent = `綽號已經改了 ${NAME_CHANGES} 次，不能再改`, hint.style.display = 'block';
  const tiles = [
    first ? null : tile(p, 'stages', 'ic3_map', '選關', ctx.onStages),
    first ? null : tile(p, 'upgrade', 'ic3_train', '變強', ctx.onUpgrade, { badge: ptsFree(p) > 0 ? ptsFree(p) : 0 }),                    // 角色、修煉、商店合併成一頁（2026-12-17）
    first ? null : tile(p, 'skills', 'g_armor', '裝備', ctx.onSkills),
    first ? null : tile(p, 'quest', 'ic3_medal', '任務', ctx.onQuest, { dot: ctx.questDot }),
    ctx.fun ? null : tile(p, 'learn', 'ic3_learn', '學習', ctx.onLearn),                                   // 完全娛樂不用答題，沒有題目可選，也不記學習紀錄，所以不放這個入口
    ctx.fun ? null : h('button', { class: 'tile', 'data-go': 'zhuyin', title: '注音', onpointerdown: ctx.onZhuyin }, h('b', { class: 'tico zyico' }, 'ㄅ'), h('span', {}, '注音')),      // 注音符號練習，只在答題模式
    tile(p, 'codex', 'ic3_codex', '圖鑑', ctx.onCodex),
    first ? null : tile(p, 'achieve', 'ic3_medal', '成就', ctx.onAchieve, { badge: ctx.achReady }),
    first ? null : tile(p, 'tower', 'ic_trophy', '試煉塔', ctx.onTower, { gateKey: 'tower', badge: p.towerBest | 0 }),   // 試煉塔（2026-12-18）：一層一波往上爬，倒下為止
    first ? null : tile(p, 'rank', 'ic3_rank', '排行', ctx.onRank, { gateKey: 'rank' }),
    tile(p, 'account', 'ic3_key', ctx.account ? '帳號' : '登入', ctx.onAccount, { dot: !!ctx.account }),     // 沒登入時直接寫「登入」，換新裝置的人才找得到
  ];
  mount(root, h('div', { class: 'home' },
    first ? h('div') : h('div', { class: 'topbar' },
      h('span', { class: 'res lv' }, ico('hero_face', 'avatar'), h('b', {}, `Lv${p.lv}`)),
      h('span', { class: 'res' }, ico('ic_power', 'rico'), h('b', {}, String(power(p)))),
      h('span', { class: 'res' }, ico('ic_coin', 'rico'), h('b', {}, String(p.ling)))),
    h('div', { class: 'logo' }, h('h1', {}, '符咒守護者'), h('div', { class: 'tagline' }, ctx.fun ? '施放符咒，守住村子的大門' : '答對題目，神通更強，守住村子的大門')),
    h('div', { class: 'card homepanel' },
      ctx.notice ? h('div', { class: 'newbest' }, ctx.notice) : null,
      first ? null : h('div', { class: 'nickrow' }, nameInput, editBtn, okBtn), first ? null : hint,               // 新玩家先不填綽號（排行榜第 3 關才開）。輸入框與按鈕同一列，省高度
      EN ? null : h('div', { class: 'modeswitch' },
        h('button', { class: ctx.fun ? 'on' : '', onclick: () => ctx.onMode(true) }, '完全娛樂'),
        h('button', { class: ctx.fun ? '' : 'on', onclick: () => ctx.onMode(false) }, '答題模式')),
      ctx.fun && p.funCleared > 0 ? h('div', { class: 'hardrow', role: 'group', 'aria-label': '難度' },      // 自選難度：越難金幣越多；通關過的難度打勾
        HARD.map((d, i) => h('button', { class: 'hd' + i + (ctx.hard === i ? ' on' : ''), 'data-hard': String(i), 'aria-pressed': String(ctx.hard === i), onclick: () => ctx.onHard(i) },
          h('b', {}, d.name + (i && (p.hard[ctx.stage] | 0) >= i ? ' ✓' : '')), h('small', {}, `金幣 x${d.gold}`))))
      : ctx.fun ? h('div', { class: 'modehint' }, '不用答題，點符咒、選升級就好（進度與排行榜另算）') : h('button', { class: 'link modehint topicbtn', 'data-go': 'topics', onpointerdown: ctx.onLearn }, `題目：${ctx.topics}（點這裡更換）`),   // 一行：模式說明或目前題目
      h('button', { class: 'go start', onpointerdown: () => { ctx.onStart(); } }, '開始守護', h('small', {}, (() => { const i = stageInfo(ctx.stage); return `第 ${ctx.stage} 關　${i.region}　Boss：${i.boss}`; })())),
      first || !ctx.daily ? null : h('button', { class: 'go alt dailybtn' + (ctx.daily.done ? ' done' : ''), 'data-go': 'daily', onpointerdown: () => ctx.onDaily() },
        h('b', {}, `每日挑戰：${ctx.daily.rule.name}${ctx.daily.done ? '（已領獎）' : ''}`),
        h('small', {}, `本週 ${ctx.daily.days}/3 天　${ctx.daily.rule.desc}`)),
      first && !ctx.account ? h('button', { class: 'link loginhint', 'data-go': 'login', onpointerdown: ctx.onAccount }, '已經有帳號？按這裡登入') : null,   // 新玩家畫面沒有圖示格，要有一行明顯的登入入口
      h('div', { class: 'tilegrid', style: tiles.filter(Boolean).length < 5 ? `grid-template-columns: repeat(${tiles.filter(Boolean).length}, 1fr); max-width: ${tiles.filter(Boolean).length * 78}px` : tiles.filter(Boolean).length > 10 ? 'grid-template-columns: repeat(6, 1fr)' : null }, tiles),   // 5 個一排；不到 5 個（新玩家）就置中、不拉太寬
      h('div', { class: 'homefoot' },                                  // 聲音、關於、版本號併成一列；版本號固定顯示在主畫面底部（商用標準：不藏在選單裡）。備份入口已拿掉（Steve 2026-12-16：以登入帳號為主）
        h('button', { class: 'link', 'data-go': 'sound', onpointerdown: ctx.onSound }, '聲音'),
        h('button', { class: 'link', 'data-go': 'howto', onpointerdown: ctx.onHowto }, '怎麼玩'),
        h('button', { class: 'link', 'data-go': 'about', onpointerdown: ctx.onAbout }, '關於與隱私'),
        h('button', { class: 'link', 'data-go': 'lang', 'data-raw': true, onclick: switchLang }, EN ? '中文' : 'English'),
        ctx.account ? h('span', { class: 'acct' }, `帳號 ${ctx.account}`) : null,
        h('span', { class: 'ver' }, `v${VERSION}`)))));
  root.classList.add('homebg');
}
