// 全部可調的數字集中在這裡。平衡只改這個檔與 src/data/*。
export const CFG = {
  W: 1280, H: 720,
  GROUND_Y: 490,        // 怪走的地面線
  HERO_X: 170, HERO_Y: 262,
  ENTER_X: 1080,        // 怪走過這條線才算進場、才能被打也才會被技能選中（出生區在畫面最上面還在淡入；不然範圍技能在出生點把整群清光）
  SPAWN_X: 1340,        // 怪從畫面右外側出現
  STOP_X: 255,          // 怪走到這裡停下打主角（再依編號錯開）
  HAND_MAX: 5,          // 手牌上限（2026-12-31 簡化：8→5，一排大牌看得清楚）；滿了之後的補給改成讓最低階的牌升一階
  DRAW_EVERY: 7.0,      // 時間補牌的保底秒數
  WAVE_LEN: 22,         // 每波秒數，一波接一波
  SWARM: 1.5,             // 群聚小怪（甲蟲、跑者、烏鴉）：隻數 x SWARM，每隻血量、傷害、經驗與掉落 / SWARM，總強度不變但畫面更密；1＝關閉
  // 寶藏怪（2026-12-18 Steve 同意的娛樂功能）：每波（第 2 波到 Boss 前）有機率出現一隻，衝進來、停一下、掉頭逃跑，跑回出怪處就消失。
  // 被打每掉 10% 血噴一次金幣，打死給一大筆金幣、有機會掉裝備。不會攻擊主角。主角的箭優先射牠
  TREASURE: { chance: 0.3, perStage: 2, dash: 150, stopAt: 520, taunt: 1.2, flee: 150, gold: (stage) => 300 + 40 * stage, coin: 0.04, gear: 0.3 },
  TOWER: null,          // 試煉塔模式（main.js 開塔時給 { floorsPerStage }）；null＝一般關卡
  SWARM_WEAK: 1.3,      // 群聚小怪再弱一點的補償：血少的怪被一箭打死會浪費溢出的傷害，總強度要再降才打得平
  SPAWN_SPREAD: 15,     // 一波的怪在前幾秒內陸續出現
  RARITY_W: [55, 30, 15],// 抽到每個元素第 1、2、3 種牌的機率
  HERO: { hp: 120, atk: 100, shotEvery: 0.8, shotPct: 0.5, range: 900 },
  MAX_ATTACKERS: 4,     // 同時最多幾隻怪能打高台（其餘排隊），血量才會慢慢掉而不是瞬間被圍死
  HP: { base: 1, wave: 1.03, ramp: 0.055, atkK: 0.95, atkQ: 0.46, hard: 0.27, over: 0.3 },   // 怪血量（公式在 data/waves.js 的 hpMulOf 與 core/game.js）：wave 每波乘多少、ramp 神通變強時怪跟著硬多少、atkK/atkQ 正常玩家各關的攻擊力、hard 每關比玩家多長多少、over 練太高時補多少
  MAX_STAGE: 200,       // 最後一關，通關這一關就是全破
  STAGE_WAVES: 10,      // 一關幾波：前 9 波一般波，最後一波是 Boss 波（Boss 打倒就通關）
  BOSS_SCALE: { general: 1, summoner: 2.9, warlord: 1.3, solo: 1.75, pair: 1 },   // 三種 Boss 各自再乘的血量（守衛將軍沒被控制時只吃一半傷害，所以基準最低）；solo：第 3～24 關只來一隻，pair：第 25 關起兩隻各自再乘
  BOSS_HP_MUL: 0.3,    // 守衛將軍的血量再乘多少（他是 Boss 波的牆；2026-12-17 Steve：Boss 關過不了，0.3→0.24）
  FUN_DMG: 0.04, FUN_DMG_MAX: 0.8,   // 娛樂與答題模式：第 6 關起怪再痛一點（2026-12-31 拿掉「隊友越多怪越痛」後補回來，不然後期放著不管也會贏）
  STAGE_DMG: 0.012,      // 每多一關，怪打主角的傷害多幾（0.02 = 每關 +2%）
  ENRAGE_AT: 100,       // Boss 波打超過幾秒怪開始狂暴，傷害逐步變高（不讓一關拖半小時）
  ENRAGE_EVERY: 20,     // 狂暴後每過幾秒傷害再 +100%
  XP_Q: 0.3,              // 升級經驗的二次項，見 data/progression.js 的 XP_NEED
  SHIELD: { from: 3, boss: 2, bossLate: 3, lateStage: 25, elite: 1, cut: 0.4, bonusPct: 0.12, stun: 1.5 },   // 元素護盾（2026-12-17 耐玩度討論）：第 3 關起，第 5 波大甲蟲 1 層、Boss 2 層（第 25 關起 3 層）。護盾在時，普通傷害只剩 cut 倍；每觸發一次元素反應就破 1 層，破完暈眩 stun 秒並吃 bonusPct 最大血量的爆傷
  ENEMY_HP_MUL: 2.2, ENEMY_DMG_MUL: 0.25,   // 平衡總旋鈕（2.5→2.0：2026-12-15 加群聚小怪後補回難度；2.0→3.2：2026-12-17 技能書、狂熱時間讓玩家變強，campaign 娛樂 30 局卡關從第 18 關拉回 12~16 關）
  MERGE_NEED: 3,        // 幾張相同自動合成
  QUIZ: { starNeed: 5, burst: { fall: 0.8, mob: 1, mini: 0.3, boss: 0.08 }, bonusDraw: 1, pick: 'low', overEvery: 5, overSecs: 4, charmCut: 4, shot: 2.2 },   // bonusDraw：每次自動補給幾張；pick：升階挑哪張；overEvery：連對幾題三張符咒馬上好；charmCut：答對一題，符咒少等幾秒；shot：答對補的那記強攻是平常幾倍
  EASE: 0,              // 答題模式：同一關連輸幾次（0～3），每次怪的攻擊少 EASE_STEP；過關就歸零（main.js 記）
  EASE_STEP: 0.15,
  STUDY: false,         // 答題模式：玩法同 FUN（要一起開），題目一直擺在符咒上面，遊戲不停
  HANDS: false,         // 親手守牆：玩家左右拖主角、普攻只打正前方（規則 core/field.js）。遊戲裡都開，只有舊的單元測試不開
  // 親手守牆時：every 補牌幾秒一次（撿珠子會加快）；ultSwarm／ultPct 手動大招打小怪、大怪幾成血；cardW 符咒打主角正前方左右各多寬；
  // src 各種傷害的倍率（站對位置的普攻是主力，其他是幫手）；hp 怪血量、dmg 怪傷害、swarmDmg 小怪啃牆再幾倍（漏掉一群要會痛）、bossStop Boss 停在哪（不走到牆邊揮拳，改成一直砸紅區，躲得掉才公平）、swarm 小怪隻數、speed 走多快、ease 第 1、2 關怪血打幾折（還在學操作）
  HANDS_MODE: { refill: [9, 5, 2, 1], every: 7, ultSwarm: 0.8, ultPct: 0.12, cardW: 175, src: { arrow: 1, spell: 0.92, chain: 1, brk: 1, mage: 0.7, beast: 0.8, other: 0.7 }, hp: 1.06, ease: [0.82, 0.78, 0.9, 0.95], dmg: 1.5, swarmDmg: 5, bossStop: 470, swarm: 1.25, speed: 1.55 },
  // next 場上剩幾隻就叫下一團（不留空檔）、crowd 前六波小怪再幾倍、early 前幾波怪的數量幾成、walk 前幾波走多快、soft 每關怪傷害幾成（越後面越接近原本）、study 答題模式怪的傷害再打幾折（孩子要分心答題）
  // 簡單模式（core/charms.js）：every 主角多久射一次（各主角倍率在 data/heroes.js 的 slow）；atkUp／spdUp 每選一次「更痛」「更快」加多少；cdUp 法師的快念咒每級少等幾成、magePow 法師的法力每級讓符咒多痛幾成；hp 怪血量（每關少 hpDrop、最低 hpMin：原本的曲線後面太陡）、dmg 怪傷害；ease 前幾關怪血打幾折；swarm 小怪隻數倍率；speed 怪走多快；shot 普攻威力倍率、pct 普攻另外照怪血量算的那份
  SIMPLE: false,
  // plan：一般關卡只打 6 波，每一波用原本第幾波的怪（5＝怪潮、7＝大貓、9＝狂熱、10＝Boss）。2027-01-01 Steve：一場希望 3 分鐘結束
  // planStudy：答題模式要唸題目、唸卡片，再少一波
  // planHp：短局變強的次數少，每一波怪的血量打幾折；planXp：怪少，經驗給多一點
  // 簡單模式 2027-01-02 對照熱門塔防重調（Muse：血都不掉、場上空、彈窗太多）：怪走得快、咬得輕，會真的壓到牆前。pace＝三選一在第一波打倒幾成時第一次跳、娛樂與答題之後各隔幾波、太久沒跳幾秒補一次（一場約 5 次）；
  // calm＝場上剩幾隻以下才跳三選一、hold＝最多等幾秒；escort＝Boss 身邊沒有小怪時叫幾隻來、隔幾秒（只剩 Boss 一隻站著挨打很空）
  SIMPLE_MODE: { plan: [1, 3, 5, 7, 9, 10], planHp: [0.9, 0.68, 0.5, 0.42, 0.35, 0.27], planStudy: [1, 3, 5, 7, 10], planHpStudy: [0.9, 0.68, 0.48, 0.4, 0.29], planXp: 1.4, early: [1.3, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.85], crowd: { mage: 1.4, summoner: 3.6 }, next: 4, walk: [1.1, 1.15, 1.2, 1.15, 1.1], study: 0.47, soft: [0.34, 0.46, 0.53, 0.57, 0.6, 0.63, 0.66, 0.69, 0.72, 0.75, 0.78, 0.81, 0.84, 0.87, 0.9, 0.93, 0.96], every: 1.45, shot: 1.5, pct: 1.5, atkUp: 0.5, spdUp: 0.4, cdUp: 0.08, magePow: 0.18, hp: 2, hpDrop: 0.035, hpMin: 1.25, dmg: 1, mid: 1.5, orb: 0.55, combo: 10, gate: [18, 16], ease: [0.25, 0.34, 0.37, 0.41, 0.41, 0.44, 0.5, 0.56, 0.61, 0.64, 0.67, 0.7, 0.73, 0.76, 0.79, 0.82, 0.85, 0.88, 0.91, 0.94, 0.97], swarm: 3.2, speed: 1.5, pace: [0.7, 1.25, 1.05, 40], calm: 4, hold: 5, escort: [6, 7], xpEvery: 5, boss: { general: 1.5, summoner: 2.2, warlord: 1.1 } },
  FUN: false,           // 完全娛樂模式：不用答題，系統定時自動給「答對」的獎勵
  AUTO_CAST_EVERY: 1.5, // 快轉自動出牌：幾個遊戲秒出一張（約等於一般學生一倍速的出牌節奏）
  // 五行連招（core/chain.js，只在 FUN）：assist＝連招進行中，補牌補到「接得上」的機率（不幫的話只會點亮牌的人幾乎放不出大招）；need 張接滿放大招；mul＝第 1~5 連的傷害倍率；swarmPct／pct／bossPct＝大招打小怪群、大型怪、Boss 最大血量的幾成（大型怪調高會變必勝，2026-12-30 用 agency_sim 量過）
  CHAIN: { assist: 0.5, need: 5, window: 8, mul: [1, 1.4, 1.9, 2.5, 3.5], swarmPct: 0.4, pct: 0.05, bossPct: 0.015, stun: 1 },
  // Boss 蓄力大招（core/boss.js，只在 FUN）：first／every＝進場後幾秒、之後每幾秒蓄力；time＋perStep＝打斷時間；dmg＋dmgPer x 關（上限 dmgMax）＝沒打斷時扣最大血量幾成（減傷與護盾照算）；breakPct、stun、gold＝打斷的回報
  BOSS: { first: 3, every: 12, time: 5.5, perStep: 1.5, dmg: 0.08, dmgPer: 0.004, dmgMax: 0.2, breakPct: 0.015, stun: 0.3, gold: (stage) => 15 + 5 * stage, horde: 10, heal: 0.05 },
  HARD: 0,              // 自選難度 0~3（倍率在 core/boss.js 的 HARD）
  FUN_SWARM: (stage) => Math.max(3.2, 9.5 - 0.9 * stage), FUN_CLUMPS: [0, 3.6, 7.2, 10.8], FUN_SPREAD: 13, FUN_RUSH: 4.5, FUN_ENTER_X: 840, FUN_TOWER_FADE: 15, FUN_CARD_PCT: 0.1, FUN_PCT: 0.12, FUN_SPEED: 1.3,   // 娛樂模式節奏（tools/pace_sim.mjs 量）：群聚倍率、一波的怪幾秒內出完、進場前跑多快、每波怪再硬多少、符咒照最大血量算的那份
  FUN_START: { cards: 4, wait: 1 },      // 娛樂模式開局：先發幾張牌、第一波幾秒後來（原本空手等 8 秒）
  EARLY: { wait: 0.8, left: 2, gold: (stage) => 3 + stage },   // 娛樂模式提早清場：場上清空就只等 wait 秒，省下的每一秒給 gold 金幣
  FUN_EVERY: 3,        // 娛樂模式幾秒自動給一次（用 campaign.mjs --fun 對照答題模式調過）
  STEP: 1 / 60,
};
