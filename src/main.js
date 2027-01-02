// 啟動與畫面切換：首頁 → 遊戲 → 結算 → 修煉。存檔寫在 localStorage；登入帳號後另外同步到雲端（net/account.js）。
import { HARD } from './core/boss.js?v=9e013b1a';
import { EN, initLang } from './i18n/index.js?v=9e013b1a';
import { heroIdOf } from './data/heroes.js?v=9e013b1a';
import { renderHeroes } from './ui/hero-select.js?v=9e013b1a';
import { newGame, runResult, snapshot } from './core/game.js?v=9e013b1a';
import { CFG } from './core/config.js?v=9e013b1a';
import { engine, warmUp, startBattle, stopBattle } from './render/engine.js?v=9e013b1a';
import { loadProfile, saveProfile, settleRun, parseProfile, autoGrow } from './meta/profile.js?v=9e013b1a';
import { loggedIn, user, pushSave, syncOnLogin, dropSession, ERR_TEXT as ACCT_ERR } from './net/account.js?v=9e013b1a';
import { enterAccount, leaveAccount } from './net/switch.js?v=9e013b1a';
import { OWNER_KEY, ownerOf, low } from './meta/slots.js?v=9e013b1a';
import { renderAccount } from './ui/account.js?v=9e013b1a';
import { renderLearn } from './ui/learn.js?v=9e013b1a';
import { renderZhuyin } from './ui/zhuyin.js?v=9e013b1a';
import { renderAchieve } from './ui/achieve.js?v=9e013b1a';
import { claimable } from './meta/achieve.js?v=9e013b1a';
import { TOPIC_BY_ID } from './data/topics.js?v=9e013b1a';
import { renderHome } from './ui/home.js?v=9e013b1a';
import { h, tapHook } from './ui/dom.js?v=9e013b1a';
import { renderGrow } from './ui/grow.js?v=9e013b1a';
import { renderQuest } from './ui/quest.js?v=9e013b1a';
import { renderBag } from './ui/bag.js?v=9e013b1a';
import { trackQuests, questClaimable, loginState } from './meta/quest.js?v=9e013b1a';
import { renderRank } from './ui/rank.js?v=9e013b1a';
import { submitScore, ERR_TEXT } from './net/rank.js?v=9e013b1a';
import { renderBackup } from './ui/backup.js?v=9e013b1a';
import { renderCodex } from './ui/codex.js?v=9e013b1a';
import { renderAbout } from './ui/about.js?v=9e013b1a';
import { renderSound } from './ui/sound.js?v=9e013b1a';
import { startQuizBar } from './ui/quiz-bar.js?v=9e013b1a';
import { startCoach } from './ui/coach.js?v=9e013b1a';
import { renderStages } from './ui/stages.js?v=9e013b1a';
import { initAudio, music, sfx, audioStatus, say } from './render/audio.js?v=9e013b1a';
import { renderOver } from './ui/over.js?v=9e013b1a';
import { showArtPick } from './ui/art-pick.js?v=9e013b1a';
import { artUrl, hasArt } from './data/icons.js?v=9e013b1a';
import { THEMES } from './data/stages.js?v=9e013b1a';
import { ruleOf, seedOf, stageOf, DAILY_WAVES } from './data/daily.js?v=9e013b1a';
import { claimDaily, doneToday, daysThisWeek } from './meta/daily.js?v=9e013b1a';

const $ = (id) => document.getElementById(id);
const ui = $('ui'), pickUi = $('pickui'), loadingEl = $('loading');

// localStorage 在無痕或被擋時會丟錯，退回記憶體（關掉分頁就沒了，但至少不會壞）
let storageBroken = false;
const storage = (() => {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return localStorage; } catch (e) {
    storageBroken = true;
    const m = {};
    return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } };
  }
})();
let profile = loadProfile(storage);
let owner = ownerOf(storage, user());                         // 這份進度是誰的（''＝沒登入）。登入的人跟主人不同就不上傳，免得蓋到別人的
const mine = () => loggedIn() && owner === low(user());
const sameSeat = () => (storage.getItem(OWNER_KEY) ?? owner) === owner;  // 別的分頁換人了：這一頁不再寫存檔，重新載入
addEventListener('storage', (e) => { if (e.key === OWNER_KEY && !sameSeat()) location.reload(); });
const MODE_KEY = 'shadow-td-fun', PENDING_KEY = 'shadow-td-pending';
// 完全娛樂模式（不用答題）。2026-12-17 Steve：先以完全娛樂為主，所以全新玩家（還沒選過模式、也沒打過任何一局）預設娛樂；已經選過或打過的人維持原樣
const savedMode = storage.getItem(MODE_KEY);
let fun = savedMode === null ? !(profile.cleared > profile.funCleared || (profile.learn && profile.learn.done)) : savedMode === '1';   // 沒選過模式：真的打過答題模式的人才維持答題（2026-12-31 修：新玩家玩完第一場回來會被丟去選年級）
if (EN) fun = true;                                          // 英文版只有完全娛樂（題目是中文課綱）
const HARD_KEY = 'shadow-td-hard';                            // 自選難度（完全娛樂的一般關卡），記住上次選的
let hard = Math.max(0, Math.min(HARD.length - 1, storage.getItem(HARD_KEY) | 0));
const clearedOf = () => (fun ? profile.funCleared : profile.cleared);
const nextStage = () => Math.min(CFG.MAX_STAGE, clearedOf() + 1);
let stage = nextStage();                                        // 這次要打第幾關（預設是下一個還沒通關的）
let notice = '';
// 存檔：先寫這台電腦，有登入就排一次雲端上傳（4 秒內的多次存檔合併成一次，離開頁面時立刻傳）
let cloudTimer = 0, cloudDirty = false;
const cloudPush = async () => {
  clearTimeout(cloudTimer); cloudTimer = 0;
  if (!cloudDirty || !mine()) return;
  cloudDirty = false;
  const r = await pushSave(profile);
  if (r.error === 'stale') await cloudSync();                // 別台電腦玩得比較多：重新挑進度多的那份
};
const save = () => {
  if (!sameSeat()) return;
  saveProfile(storage, profile);
  if (mine()) { cloudDirty = true; if (!cloudTimer) cloudTimer = setTimeout(cloudPush, 4000); }
};
// 換成剛登入的那個帳號的進度；讀不到就當作沒登入，不動原本的進度
async function enter(move = false) {
  const s = await enterAccount(storage, user(), { owner, profile }, move);
  if (!s.ok) { dropSession(); return s; }
  ({ profile, owner } = s); cloudDirty = false; stage = nextStage();
  return s;
}
// 登出與刪帳號：回到沒登入時的進度
function leave(keep) { ({ profile, owner } = leaveAccount(storage, { profile, owner }, keep)); cloudDirty = false; stage = nextStage(); }
async function cloudSync() {
  if (!mine()) return { profile, from: 'local', note: '' };
  const s = await syncOnLogin(profile, parseProfile);
  if (s.profile !== profile && !liveGame) { profile = s.profile; saveProfile(storage, profile); stage = nextStage(); }
  return s;
}

const ctx = () => ({
  profile, stage, fun, notice, hard,
  onHard: (v) => { hard = v; storage.setItem(HARD_KEY, String(v)); showHome(); },
  onStages: showStages,
  onMode: (v) => { fun = v; storage.setItem(MODE_KEY, v ? '1' : '0'); stage = nextStage(); if (!v) showLearn('set', true); else showHome(); },   // 切到答題模式就直接選題目（2027-01-02 Steve），每次都是，不是只有第一次
  onName: (n) => { if (n !== profile.name) { profile.name = n; profile.renames = (profile.renames | 0) + 1; } save(); showHome(); },
  onStart: () => chooseHero(),
  onDaily: () => chooseHero('daily'),
  onTower: () => chooseHero('tower'),
  daily: { rule: ruleOf(todayStr()), done: doneToday(profile, todayStr()), days: daysThisWeek(profile, todayStr()), stage: stageOf(clearedOf()) },
  onUpgrade: showGrow,
  onQuest: showQuest,
  onSkills: showSkills,
  questDot: questClaimable(profile, todayStr()) || !loginState(profile, todayStr()).signed,
  onHero: showGrow,
  onRank: showRank,
  onBackup: showBackup,
  onCodex: showCodex,
  onAbout: showAbout,
  onSound: showSound,
  onHome: showHome,
  onAccount: () => showAccount(),
  onLearn: () => showLearn(),
  onZhuyin: () => showZhuyin(),
  onHowto: () => { howto = true; startRun(); },
  onAchieve: () => showAchieve(),
  achReady: claimable(profile),
  topics: profile.learn.grade || profile.learn.pick.map((id) => TOPIC_BY_ID[id].name).slice(0, 2).join('、') + (profile.learn.pick.length > 2 ? ` 等 ${profile.learn.pick.length} 種` : ''),
  account: mine() ? user() : '',
});

function showHome() {
  if (profile.refund) {                                          // 舊的永久強化與技能書剛換成金幣：告訴玩家一次
    notice = `改版：每一關的神通都從零開始，等級和裝備照舊累積。你以前的永久強化和技能書，已經換成 ${profile.refund} 金幣。${notice}`;
    delete profile.refund; save();
  }
  stopGame(); ui.classList.add('show'); renderHome(ui, ctx()); music.play('bgm_home'); }
function showStages() {
  stopGame(); ui.classList.add('show');
  renderStages(ui, { profile, stage, fun, onBack: showHome, onPickStage: (n) => { stage = n; showHome(); } });
}
function showSkills() {
  stopGame(); ui.classList.add('show');
  renderBag(ui, { profile, onBack: showHome, onChange: save });
}
function showQuest() {
  stopGame(); ui.classList.add('show');
  renderQuest(ui, { profile, today: todayStr(), onBack: showHome, onChange: save });
}
function showGrow() {                                           // 變強頁：取代舊的修煉、角色狀態與裝備、商店三頁（2026-12-17 簡化）
  stopGame(); ui.classList.add('show');
  renderGrow(ui, { profile, onBack: showHome, onChange: save });
}
function showRank() {
  stopGame(); ui.classList.add('show');
  renderRank(ui, { onBack: showHome, fun });
}
function showSound() {
  ui.classList.add('show');
  renderSound(ui, { onBack: showHome });
}
function showAbout() {
  ui.classList.add('show');
  renderAbout(ui, { onBack: showHome });
}
function showCodex() {
  ui.classList.add('show');
  renderCodex(ui, { onBack: showHome, profile });
}
function showAchieve() {
  stopGame(); ui.classList.add('show');
  renderAchieve(ui, { profile, fun, onBack: showHome, onChange: save });
}
function showLearn(tab, guide = false, kind = '') {
  stopGame(); ui.classList.add('show'); if (guide) guideSay('g_learn');
  renderLearn(ui, { profile, tab, guide, onBack: showHome, onChange: save, onStart: () => startRun(kind), onSwap: () => chooseHero(kind, true), onZhuyin: () => showZhuyin(() => showLearn(tab, guide, kind)) });   // 選完題目直接開打，主角用上次那位
}
function showZhuyin(back = showHome) {
  stopGame(); ui.classList.add('show');
  renderZhuyin(ui, { profile, today: todayStr(), onBack: back, onChange: save });
}
function showAccount(note = '') {
  stopGame(); claimPending();                                   // 打到一半的獎勵先算給現在這個人，再換人
  if (loggedIn() && !mine()) dropSession();
  ui.classList.add('show');
  renderAccount(ui, {
    note, onBack: showHome, sync: cloudSync, enter,
    guestLv: () => (owner === '' && profile.runs > 0 ? profile.lv : 0),       // 沒登入時有玩過才問要不要搬
    onLoggedIn: (s) => { notice = s.ok ? `已登入 ${user()}。${s.note}` : `帳號建好了，但是${ACCT_ERR[s.error] || '出了點問題，等一下再試'}`; showHome(); },
    onSynced: () => {},
    flush: async () => (await pushSave(profile)).ok,
    onLoggedOut: (keep) => { leave(keep); notice = '已登出。現在是沒登入時的進度'; showHome(); },
    onDeleted: () => { leave(false); notice = '帳號已刪除。現在是沒登入時的進度'; showHome(); },
  });
}
function showBackup() {
  ui.classList.add('show');
  renderBackup(ui, { profile, onBack: showHome, onRestore: (p) => { profile = p; save(); } });
}

// 局內拿到的東西隨時暫存（Steve 2026-12-09：重新整理、關分頁都不能讓東西不見）：
// 撿到東西當下、每 3 秒、切走或關掉分頁時各存一次，下次開遊戲由 claimPending 補發
let liveGame = null, liveTimer = 0;
const savePending = () => { if (liveGame && !liveGame.over && sameSeat()) storage.setItem(PENDING_KEY, JSON.stringify(snapshot(liveGame))); };
addEventListener('pagehide', () => { savePending(); cloudPush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { savePending(); cloudPush(); } });

let clearLoad = () => {}, stopCoach = () => {}, stopQuiz = () => {};
function stopGame() {
  stopCoach(); stopCoach = () => {}; stopQuiz(); stopQuiz = () => {};
  savePending();
  liveGame = null;
  clearInterval(liveTimer);
  stopBattle();
  clearLoad(); clearLoad = () => {};
  pickUi.classList.remove('show');
}

// 前幾場在選主角、選題目的頁面也唸一句（等這一下點擊把聲音打開後再唸）
const guideSay = (id) => { if (profile.runs < 3) setTimeout(() => say(id), 200); };
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// kind：''＝一般關卡、'daily'＝每日挑戰、'tower'＝試煉塔（完全娛樂玩法，一層一波往上爬，倒下為止）
const TOWER_CFG = { TOWER: { floorsPerStage: 2 }, WAVE_LEN: 16, FUN: true, SIMPLE: true };
// 開局前選主角
function chooseHero(kind = '', direct = false) {
  if (!fun && kind !== 'tower' && !direct) {      // 答題模式：先選題目，選完就開打；主角用上次那位，要換按「換主角」
    showLearn('set', true, kind); return; }
  stopGame(); ui.classList.add('show'); guideSay('g_hero');
  renderHeroes(ui, { profile, onBack: showHome, onPick: (id) => { profile.who = id; save(); startRun(kind); } });
}
let howto = false;
function startRun(kind = '') {
  const daily = kind === 'daily', tower = kind === 'tower';
  if (!fun && !tower && !profile.learn.done) { showLearn('set', true, kind); return; }             // 答題模式還沒選過題目：先去選，選完就直接開打
  stopGame();
  claimPending();                                               // 開新局前先領掉還沒補發的暫存，不讓新局蓋掉
  if (autoGrow(profile)) save();                                  // 還有沒用的點數就先幫他用掉
  music.stop();                                                // 戰場音樂等第 1 波才放（scene.js）：先把網路讓給圖，開場快一點
  ui.classList.remove('show');
  if (!daily && !tower) stage = Math.min(stage, nextStage());
  notice = '';
  const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;   // 學習紀錄的「每天練習量」用學生電腦的日期
  // 每日挑戰：5 波短局、當天規則、日期當種子；關卡＝自己的下一關。進度（通關關數）不受影響，只領每日獎勵
  const rule = ruleOf(today), dStage = stageOf(Math.max(clearedOf(), 0));
  const g = daily
    ? newGame(seedOf(today), { stage: dStage, FUN: true, SIMPLE: true, STUDY: !fun, today, STAGE_WAVES: DAILY_WAVES, DAILY: rule.id, ...rule.cfg }, profile)
    : tower ? newGame((Math.random() * 1e9) | 0, { stage: 1, today, ...TOWER_CFG }, profile)
    : newGame((Math.random() * 1e9) | 0, { stage, FUN: true, SIMPLE: true, STUDY: !fun, EASE: fun ? 0 : lostAt(stage), today, HARD: fun && profile.funCleared > 0 ? hard : 0 }, profile);
  if (/[?&]debug/.test(location.search)) window.__g = g;      // 測試與除錯用：網址要帶 ?debug，一般玩家的主控台拿不到
  const bgKey = `bg_${g.look ? g.look.theme : (g.stage - 1) % THEMES.length}`;                          // 畫面兩側與上下露出的邊：用這關背景的模糊放大版，像畫面延伸出去
  if (hasArt(bgKey)) document.documentElement.style.setProperty('--sidebg', `url("${artUrl(bgKey)}")`);
  liveGame = g;
  const loadT = setTimeout(() => loadingEl.classList.add('show'), 180);      // 圖已經備好的話馬上就開打，不要閃一下「準備中」
  const fill = $('ldfill'); fill.style.width = '0%';
  const hideLoading = () => { clearTimeout(loadT); loadingEl.classList.remove('show'); clearTimeout(slowT); clearTimeout(failT); const t = document.querySelector('#loading .ldtext'); if (t) t.textContent = '準備中…'; const rb = document.getElementById('ldretry'); if (rb) rb.remove(); };
  // 2026-12-17：以前 8 秒就強制拿掉「準備中」。手機網路慢時遊戲還沒載好，畫面空白什麼都點不到（Steve 回報每日挑戰手機完全無法點）。
  // 現在載入畫面一直留到戰場真的畫好；12 秒後改說明「網路比較慢」，60 秒還沒好才出現「重新載入」按鈕
  const slowT = setTimeout(() => { const t = document.querySelector('#loading .ldtext'); if (t) t.textContent = '網路比較慢，還在載入，請稍等…'; }, 12000);
  const failT = setTimeout(() => {
    if (document.getElementById('ldretry')) return;
    loadingEl.append(h('button', { class: 'go', id: 'ldretry', onpointerdown: () => location.reload() }, '載入失敗，按這裡重新載入'));
  }, 60000);
  clearLoad = hideLoading;
  liveTimer = setInterval(savePending, 3000);
  // 新手帶路：兩種模式各帶一次（答題模式看有沒有答過題）；首頁「怎麼玩」可以再看一次
  const ck = g.cfg.STUDY ? 'shadow-td-coach-q' : 'shadow-td-coach', fresh = g.cfg.STUDY ? !Object.keys(profile.learn.t || {}).length : profile.runs === 0;
  if (howto || (fresh && !daily && !tower && storage.getItem(ck) !== '1')) stopCoach = startCoach(g, engine, () => storage.setItem(ck, '1'), howto);
  howto = false;
  if (g.cfg.STUDY) stopQuiz = startQuizBar(g, engine);
  startBattle({
    game: g,
    onProgress: (v) => { fill.style.width = Math.round(v * 100) + '%'; fill.parentNode.setAttribute('aria-valuenow', Math.round(v * 100)); },
    onReady: hideLoading,                                        // 戰場第一幀畫好才拿掉「準備中」
    onWave: savePending,                                         // 每過一波暫存
    onLoot: savePending,                                         // 撿到符片、裝備、卷軸、打倒 Boss 當下暫存
    onPick: (game, done, missed) => showArtPick(pickUi, game, done, missed),
    onLeave: () => setTimeout(() => { stopGame(); claimPending(); showHome(); }, 0),     // 中途離開：暫存的獎勵立刻結算，回首頁會顯示補發了什麼
    onOver: (game) => {
      stopQuiz(); stopQuiz = () => {};
      liveGame = null;
      clearInterval(liveTimer);
      if (game.cfg.STUDY && !game.cfg.DAILY && !game.cfg.TOWER) noteLost(game.stage, game.won);
      const sum = settleRun(profile, runResult(game));
      trackQuests(profile, { kills: game.kills, waves: sum.cleared, won: game.won, streak: game.maxStreak || 0 }, todayStr());
      if (game.cfg.DAILY) sum.daily = claimDaily(profile, { won: game.won, stage: game.stage }, todayStr());
      sum.grow = autoGrow(profile);
      save();
      storage.setItem(PENDING_KEY, '');
      ui.classList.add('show'); if (game.cfg.STUDY) setTimeout(() => say(game.won ? 'win_1' : 'lose_1'), 500);
      const board = game.cfg.TOWER ? 'tower' : !game.cfg.STUDY ? 'fun' : 'normal';
      submitScore(profile, board).then((r) => {                       // 送排行榜（背景進行，連不上也不影響）
        const el = document.getElementById('rankline');
        if (!el || r.skipped) { if (el && r.skipped) el.textContent = profile.name ? '' : '取個綽號、通關後就能上排行榜'; return; }
        el.textContent = r.ok ? (r.rank ? (board === 'tower' ? `試煉塔榜第 ${r.rank} 名（最高第 ${r.cleared} 層）` : `${board === 'fun' ? '娛樂榜' : '排行榜'}第 ${r.rank} 名（已通關第 ${r.cleared} 關）`) : '已送出成績') : (ERR_TEXT[r.error] || '');
      });
      renderOver(ui, { ...ctx(), g: game, sum, onAgain: () => startRun(game.cfg.DAILY ? 'daily' : game.cfg.TOWER ? 'tower' : ''), onNext: () => { stage = Math.min(CFG.MAX_STAGE, game.stage + 1); startRun(); }, onSwap: () => { if (game.won && !game.cfg.DAILY && !game.cfg.TOWER) stage = Math.min(CFG.MAX_STAGE, game.stage + 1); chooseHero(game.cfg.DAILY ? 'daily' : game.cfg.TOWER ? 'tower' : '', true); } });
    },
  });
}

// 聲音被系統停住或音檔沒載到時，畫面上方給一行小提示（點一下畫面會叫醒）；正常或靜音時不顯示
const sndNote = document.createElement('div');
sndNote.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:50;padding:4px 10px;border-radius:12px;background:#5a3b1f;color:#fff3d6;font-size:13px;display:none;pointer-events:none';
document.body.appendChild(sndNote);
setInterval(() => {
  const st = audioStatus(), msg = st === 'stopped' ? '聲音被系統停住，點一下畫面' : st === 'nofile' ? '音效檔沒載到，請重新整理' : '';
  sndNote.textContent = msg; sndNote.style.display = msg ? 'block' : 'none';
}, 1500);
document.addEventListener('pointerdown', initAudio);          // 瀏覽器要等第一次點擊才能發聲
document.addEventListener('pointerup', initAudio);            // iPhone 要放開手指才算數
tapHook.fn = (el) => { if (el.closest('#ui, #pickui')) sfx.click(); };   // 介面按鈕：木頭輕敲聲，真的按到才響
// 手機誤觸：長按不跳選單、不選字；兩指不縮放；按到「上一頁」不會直接關掉遊戲（打到一半先暫停，別的頁面回首頁，首頁才真的離開）
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea, .codeshow')) e.preventDefault(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());
const holdBack = () => { if (!history.state?.stay) history.pushState({ stay: 1 }, ''); };
document.addEventListener('pointerup', holdBack);
addEventListener('popstate', () => {
  if (liveGame && !liveGame.over) { holdBack(); const ph = engine(), s = ph && ph.scene.getScene('battle'); if (s && s.pauseBox && !s.paused && !liveGame.pick) s.askPause(); }
  else if (!ui.querySelector('.home')) { holdBack(); showHome(); }
  else history.back();
});

// 上次打到一半就離開：把已經過關的波數獎勵補發
function claimPending() {
  try {
    const run = JSON.parse(storage.getItem(PENDING_KEY) || 'null');
    const got = run && (run.wave > 1 || run.correct > 0 || run.scrolls > 0 || run.treasure > 0 || (run.gear || []).length > 0
      || (run.boss?.mini || 0) + (run.boss?.big || 0) > 0
      || (run.lv && (run.lv !== profile.lv || run.xp !== profile.xp)));      // 等級或經驗有變也要補
    if (!got) return;                                            // 第 1 波什麼都還沒拿到就離開：沒東西可補
    const sum = settleRun(profile, run);
    save();
    const extra = [sum.gear.length && `裝備 ${sum.gear.length} 件`].filter(Boolean);
    notice = `上次第 ${run.stage} 關${run.wave > 0 ? `打到第 ${run.wave} 波` : '剛開始'}就離開了，進度已保留（人物 Lv${profile.lv}），補發金幣 ${sum.ling}${extra.length ? '、' + extra.join('、') : ''}`;
  } catch (e) { /* 暫存壞掉就丟掉 */ }
  storage.setItem(PENDING_KEY, '');
}

// 答題模式同一關連輸幾次：下一次怪輕一點，過關就歸零（只存這台，規則在 core/config.js 的 EASE）
const LOST_KEY = 'shadow-td-lost';
function lostAt(st) { try { const a = JSON.parse(storage.getItem(LOST_KEY) || '{}'); return a.st === st ? a.n | 0 : 0; } catch (e) { return 0; } }
function noteLost(st, won) { try { storage.setItem(LOST_KEY, JSON.stringify({ st, n: won ? 0 : Math.min(3, lostAt(st) + 1) })); } catch (e) { /* 存不了就不調 */ } }

async function boot() {
  try { await initLang(); } catch (e) { /* 字典載不到就維持中文，遊戲照玩 */ }
  claimPending();
  if (storageBroken) notice = notice || '這個瀏覽器無法存檔（可能是無痕模式），關掉分頁進度就會消失。請登入帳號，進度才會存在雲端。';
  stage = nextStage();
  const wait = new Promise((r) => setTimeout(r, 2500));
  // 有登入：跟字型一起等雲端同步（最多 3 秒；比較慢就在背景同步完，下一個畫面就會用新進度）
  if (loggedIn() && !mine()) { const s = await enter(); if (s.ok) notice = `已登入 ${user()}。${s.note}`; }      // 剛建好帳號、還沒按完就重新整理
  const sync = mine() ? cloudSync().then((s) => { if (s.from === 'cloud') notice = notice || s.note; }).catch(() => {}) : null;
  try { await Promise.race([Promise.all([document.fonts.load('900 24px "Noto Sans TC"', '火水土風'), sync]), wait.then(() => new Promise((r) => setTimeout(r, 500)))]); } catch (e) { /* 字型載不到就用系統字 */ }
  showHome();
  let poke = 0; document.addEventListener('pointerdown', () => { poke = performance.now(); }, true);
  const prep = () => { if (liveGame) return; if (performance.now() - poke < 600) return setTimeout(prep, 200); warmUp({ who: heroIdOf(profile), stage }); };      // 手指剛碰過就再等一下，不搶
  setTimeout(prep, 500);      // 首頁畫好後，背景把戰場的圖備好，按開始就不用等
}

boot();
