// 親手守牆（2027-01-01，Steve：認真覺得不夠好玩；跟 Muse 辯論後定案，cfg.HANDS 打開）。
// 以前主角自己跑、自己瞄，站哪裡都一樣。現在：玩家左右拖主角，普攻只打正前方，箭會真的飛、會射空；
// 怪成群從不同位置衝來；大怪會往主角站的地方砸東西（紅色區塊，要跑開）；怪掉的珠子要跑過去撿，撿到補牌變快。
// 左右位置用畫面同一把尺（0~720）；前後仍是 e.x（離主角的距離）。這裡只放規則，畫面在 render/actview.js。
import { atkOf, dealDamage } from './damage.js?v=90b5a3bf';
import { hitWith } from './reactions.js?v=90b5a3bf';
import { artsShot, artsVolley, multiOf, pctDmg, val, artLv } from './arts.js?v=90b5a3bf';
import { orbEl } from './heroes.js?v=90b5a3bf';
import { hurtHero, enrage, spawnEnemy } from './enemies.js?v=90b5a3bf';
import { hardOf } from './boss.js?v=90b5a3bf';
import { styleRate, styleShot, styleRed, riskOn } from './styles.js?v=90b5a3bf';
import { drawCard } from './hand.js?v=90b5a3bf';

export const ACT = {
  MIN: 76, MAX: 644, RANGE: 860,
  AIM: 66, AIM_V: 430,                                     // 箭與法球會自己稍微偏向旁邊的怪：左右差多少以內、每秒偏多少
  KEY: { tap: 104, hold: 0.15, speed: 640 },                // 鍵盤：點一下走多遠、按多久才算按住、按住時最快多快（全速會煞不住）
  // 新手寬限：前兩關怪啃牆扣得少、啃牆前等得久、落石提早一點預警（2027-01-01 Muse：四局都在第 2～4 波就輸，還沒學會就沒了）
  GRACE: { bite: [[0.35, 0.35, 0.4, 0.5, 0.6, 0.75], [0.32, 0.35, 0.4, 0.5, 0.6, 0.75, 0.95], [0.4, 0.42, 0.48, 0.6, 0.7, 0.8, 0.85, 0.9, 0.9, 0.9]], wait: [2.4, 2.1, 1.8], warn: 1.4 },
  // speed 跑多快；every 幾秒一發；dmg 攻擊力幾倍；pct 小怪血量幾成；r 半寬；v 飛多快；still 站穩幾秒後變強（弓箭手穿透、魔法師炸更大）
  HERO: {
    archer: { speed: 1050, every: 0.13, dmg: 0.29, pct: 0.084, r: 17, v: 1750, still: 0.4, pierce: 3 },
    mage: { speed: 820, every: 0.28, dmg: 0.49, pct: 0.105, r: 24, v: 1200, still: 0.4, splash: [95, 92], splashStill: [130, 128] },
    summoner: { speed: 900, every: 0.21, dmg: 0.41, pct: 0.112, r: 24, v: 1350, still: 0.4 },
  },
  LATE: 0.04,                                              // 第 6 波起每波啃牆多痛幾成：後段角色成形，要有壓力
  AUTO: 0.42,                                              // 自動出牌開著時主角自己跑，速度只有幾成（看得過去，但比不上親手跑）
  WALL_WAIT: 1.1,                                          // 規則用 wallWait()； 怪到牆邊先啃幾秒才扣血：跑過去救得回來
  KNOCK: 16,                                               // 小怪中箭退多少
  PEARL: { gap: [1.7, 3], fall: 0.65, stay: 4.6, grab: 88, supply: 1.5, bounce: 0.4, side: 210 },
  RAGE: { secs: 5, rate: 2, elite: 0.3 }, HEART: { p: 0.3, under: 0.6, heal: 0.08, low: 0.38, every: 13, save: 0.16 },
  DANGER: { from: 2, wait: 1.15, w: 150, dmg: 0.13, stun: 0.45, gap: (w) => Math.max(2.4, 6.4 - 0.4 * w), every: 9, boss: 4.4, close: 0.45 },
};
const clampX = (x) => Math.max(ACT.MIN, Math.min(ACT.MAX, x));
export const halfOf = (def) => def.size * 0.72;

export const wallWait = (g) => ACT.GRACE.wait[g.stage - 1] ?? ACT.WALL_WAIT;
export const biteOf = (g) => (g.cfg.TOWER || g.cfg.DAILY ? 1 : ((ACT.GRACE.bite[g.stage - 1] || [])[g.wave - 1] ?? 1) * (1 + ACT.LATE * Math.max(0, g.wave - 5)));
// 連續被砸就把預警拉長，躲得掉之後慢慢變回來：反應慢的人也學得會，不用另外選難度
const warnOf = (g) => (g.stage <= 3 && !g.cfg.TOWER ? ACT.GRACE.warn : ACT.DANGER.wait) + Math.min(1.2, 0.3 * (g.f.miss || 0));
export const newField = () => ({ x: 360, to: 360, v: 0, still: 0, stun: 0, cd: 0.4, vol: 0, dangerCd: 5, pearlAt: 3, rage: 0, dodged: 0, hit: 0, got: 0, lost: 0, reds: 0, shot: 0, land: 0, moved: 0, by: {} });
// 輸了之後一句話講原因：血多半在哪裡掉的、珠子撿了多少（結算頁用）
export function lossTip(g) {
  const f = g.f; if (!f || g.won) return null;
  const b = f.by, sum = Object.values(b).reduce((a, n) => a + n, 0) || 1, top = Object.keys(b).sort((x, y) => b[y] - b[x])[0], pearls = f.got + f.lost;
  if ((b.red || 0) / sum > 0.4) return '血多半是被落石砸掉的，看到紅圈先跑開';
  if (g.ultReady && g.t - (f.ultAt || 0) > 5) return '有一顆五行大招存著沒放，下次危險時就按';
  if (pearls >= 8 && f.got / pearls < 0.55) return '珠子漏掉一半，多撿幾顆藍珠，牌會來得更快';
  if (top && b[top] / sum > 0.45) return { L: '左邊的牆漏掉最多怪，下次早點往左跑', R: '右邊的牆漏掉最多怪，下次早點往右跑', M: '中間的牆漏掉最多怪，跑去兩邊後要記得回來' }[top] || null;
  return '先救怪貼著牆、亮紅光的那一邊，再撿珠子';
}
export const moveTo = (g, x) => { g.f.to = clampX(x); };

// 陣形：每一波怪換一種排法，要用不同的跑法對付（2027-01-01：原本每一波都是四團亂跑，打起來沒有差別）
export const FORMS = {
  pincer: { name: '兩面夾擊', tip: '左右都有怪，來回跑' },
  column: { name: '長蛇陣', tip: '排成一直線，站好對準射' },
  front: { name: '鐵桶陣', tip: '橫著一整排，用符咒炸開' },
  snake: { name: '蛇行陣', tip: '左右扭著走，追著打' },
};
const FORM_IDS = Object.keys(FORMS);
function pickForm(g) {
  const f = g.f; f.form = null; if (g.wn < 2 || oneSide(g) || g.bossWave || g.wn % 5 === 0) return;               // 第 1 波學跑位、第 5 波是怪潮、Boss 波：照舊四面八方衝
  if (!f.bag || !f.bag.length) { f.bag = FORM_IDS.slice(); for (let i = f.bag.length - 1; i > 0; i--) { const j = g.rng.int(i + 1);[f.bag[i], f.bag[j]] = [f.bag[j], f.bag[i]]; } }      // 四種輪完才重複，每局順序不同
  f.form = f.bag.pop();
}
// 陣形裡第 k 團的第 m 隻站哪裡、晚多久出來
function formAt(form, c, k, m, R) {
  if (form === 'pincer') return [(k % 2 ? 600 : 120) + R.range(-62, 62), R.range(0, 0.8)];
  if (form === 'column') return [c + (m % 2 ? 17 : -17), Math.floor(m / 2) * 0.2];
  if (form === 'front') return [66 + (m % 14) * 45 + R.range(-6, 6), Math.floor(m / 14) * 0.4];
  return [c + R.range(-20, 20), m * 0.13];
}

// 前兩關的前 3 波：同一時間只從一邊來，學會跑位之後才左右一起來
const oneSide = (g) => g.wave <= (g.stage <= 2 ? 4 : g.stage === 3 ? 3 : 0) && !g.cfg.TOWER && !g.cfg.DAILY;
// 每一波怪從哪裡來：同一團站成隊形，相鄰兩團一定換邊，玩家才需要跑位
export function assignLanes(g) {
  pickForm(g); const R = g.rng, form = g.f.form; let last = g.f.lane ?? 360;
  const centers = [0, 1, 2, 3].map(() => { let c, k = 0; do { c = R.range(110, 610); } while (Math.abs(c - last) < 190 && k++ < 20); last = c; return c; });
  if (oneSide(g)) { centers[1] = centers[0]; centers[3] = centers[2]; }                         // 兩團同一邊再換邊，中間有 7 秒可以跑
  g.f.lane = last;
  const shape = centers.map(() => R.int(3)), n = [0, 0, 0, 0]; let i = 0;
  for (const s of g.spawns) {
    if (!s.swarm) { s.lx = clampX(R.range(90, 630)); continue; }
    const k = oneSide(g) ? Math.min(3, Math.floor(s.at / 3.6)) : i++ % 4, m = n[k]++, c = centers[k];
    if (form) { const [x, late] = formAt(form, c, k, m, R); s.lx = clampX(x); s.at = Math.floor(s.at) + late; if (form === 'snake') s.weave = m * 0.42; continue; }
    if (s.type === 'runner') { s.lx = clampX(c + R.range(-26, 26)); continue; }              // 疾衝鼠排成一直線衝
    if (shape[k] === 0) s.lx = clampX(c + R.range(-62, 62));                                    // 一坨
    else if (shape[k] === 1) { s.lx = clampX(c + ((m % 9) - 4) * 38); s.at = Math.floor(s.at) + Math.floor(m / 9) * 0.35; }        // 一字排開
    else { const row = Math.floor(Math.sqrt(m)); s.lx = clampX(c + (m - row * row - row) * 30); s.at = Math.floor(s.at) + row * 0.22; }  // 箭頭
  }
  g.spawns.sort((a, b) => a.at - b.at);
}
// 怪自己的左右晃動：Boss 慢慢橫移、貓妖左右竄、烏鴉飄
export function laneMove(g, e) {
  const a = e.type === 'warlord' ? [210, 0.6] : e.def.boss ? [150, 0.32] : e.def.mini ? [170, 0.85] : e.def.flying ? [46, 2.1] : e.def.treasure ? [120, 1.3] : e.weave !== undefined ? [105, 1.5] : null;
  if (a && !(e.stun > g.t || e.freeze > g.t)) { e.lt = (e.lt ?? 0) + g.cfg.STEP; e.lx = clampX(e.lx0 + a[0] * Math.sin(e.lt * a[1] + (e.weave !== undefined ? -e.weave : e.id % 7))); }
}

function shotAt(g, H, x, o = {}) { g.shots.push({ id: g.nextId++, x, d: g.cfg.HERO_X + 26, v: H.v, r: H.r, vx: 0, hit: [], left: 1, el: g.who === 'archer' ? '' : orbEl(g), ...o }); g.f.shot++; }
// 弓箭手出牌：立刻往前灑一片扇形的箭
export function fanShot(g, n = 7) { const H = ACT.HERO[g.who]; for (let i = 0; i < n; i++) shotAt(g, H, g.f.x, { vx: (i - (n - 1) / 2) * 95, dmg: 1.3, left: 2 }); g.events.push({ type: 'fire', big: true }); }

function fire(g, H) {
  const f = g.f, n = multiOf(g), still = f.still >= H.still, base = { left: H.pierce && still ? H.pierce : 1, still };
  if (n >= 4) shotAt(g, H, f.x, { ...base, r: 62, left: 99, dmg: 2.1, big: true });
  else for (let k = 0; k <= n; k++) shotAt(g, H, clampX(f.x + (k - n / 2) * 40), { ...base, dmg: 1 });
  const sh = val(g, 'shade'); if (sh && f.trail) shotAt(g, H, f.trail, { dmg: sh, shade: true });          // 殘影：跟在後面的分身也會射
  g.events.push({ type: 'fire' });
  f.vol += H.every; if (f.vol >= 0.8) { f.vol -= 0.8; g.hero.volleys++; g.src = 'arrow'; artsVolley(g, atkOf(g) * 0.5); }
}

function land(g, s, e, H) {
  const f = g.f, sk = (s.dmg || 1) * styleShot(g), base = atkOf(g) * H.dmg * sk, amt = (o) => base + pctDmg(g, o, H.pct * sk);
  f.land++; g.src = 'arrow'; s.hit.push(e.id); s.left--;
  const mid = Math.abs(s.x - e.lx) < halfOf(e.def) * 0.45 ? 1.25 : 1;                                       // 正中央多痛一點
  if (s.el) hitWith(g, e, s.el, amt(e) * mid); else dealDamage(g, e, amt(e) * mid);
  if (!e.dead && e.swarm && !e.def.noKnock) e.x = Math.min(g.cfg.ENTER_X, e.x + ACT.KNOCK);
  if (H.splash) {
    const [rd, rl] = s.still ? H.splashStill : H.splash;
    g.events.push({ type: 'pop', x: e.x, lx: s.x, el: s.el, r: rl });
    for (const o of g.enemies) if (o !== e && !o.dead && Math.abs(o.x - e.x) < rd && Math.abs(o.lx - s.x) < rl + halfOf(o.def) * 0.5) hitWith(g, o, s.el, amt(o) * 0.6);
  } else g.events.push({ type: 'spark', x: e.x, lx: s.x, id: e.id });
  artsShot(g, e, base, H.every * 1.6);
}

function updateShots(g, dt) {
  const H = ACT.HERO[g.who];
  for (const s of g.shots) {
    const d0 = s.d; s.d += s.v * dt; s.x += s.vx * dt;
    if (!s.vx && !s.big) {                                  // 稍微偏向前面最近的怪：差一點點不會整排落空，站太遠還是打不到
      let t = null; for (const e of g.enemies) if (!e.dead && !e.cloaked && e.x > s.d && e.x <= g.cfg.ENTER_X && !s.hit.includes(e.id) && Math.abs(e.lx - s.x) < s.r + halfOf(e.def) + ACT.AIM && (!t || e.x < t.x)) t = e;
      if (t) s.x += Math.max(-ACT.AIM_V * dt, Math.min(ACT.AIM_V * dt, t.lx - s.x));
    }
    for (let k = 0; k < 4 && s.left > 0; k++) {
      let best = null;
      for (const e of g.enemies) if (!e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X && e.x >= d0 - 14 && e.x <= s.d + 6 && Math.abs(e.lx - s.x) < s.r + halfOf(e.def) && !s.hit.includes(e.id) && (!best || e.x < best.x)) best = e;
      if (!best) break;
      land(g, s, best, H);
    }
  }
  g.shots = g.shots.filter((s) => s.left > 0 && s.d < g.cfg.ENTER_X + 40 && s.x > -20 && s.x < 740);
}

// ---- 珠子：打倒怪會彈出來，落在城牆後面，過一會兒就消失 ----
export function dropPearl(g, e) {
  const f = g.f, P = ACT.PEARL, R = g.rng, big = e.def.size > 40;
  const add = (kind, x) => g.pearls.push({ id: g.nextId++, kind, x: clampX(x), from: e.lx, d: e.x, t0: g.t, land: g.t + P.fall, until: g.t + P.fall + P.stay });
  if (big && R.chance(e.def.boss || e.def.mini ? 1 : ACT.RAGE.elite) && !g.pearls.some((p) => p.kind === 'rage')) add('rage', e.lx);
  if (big && g.hero.hp < g.hero.max * ACT.HEART.under && R.chance(ACT.HEART.p)) add('heart', e.lx + R.range(-120, 120));
  if (g.hero.hp < g.hero.max * ACT.HEART.low && g.t > (f.heartAt || 0)) { f.heartAt = g.t + ACT.HEART.every; add('heart', e.lx); g.pearls[g.pearls.length - 1].save = true; }      // 快輸的時候掉一顆大紅心：撿到就有機會翻盤
  if (!big && g.t < f.pearlAt) return;
  f.pearlAt = g.t + R.range(...P.gap);
  add('pearl', R.chance(P.bounce) ? e.lx + (e.lx > 360 ? -1 : 1) * R.range(P.side * 0.6, P.side * 1.5) : e.lx);
}
function updatePearls(g) {
  const f = g.f, grab = ACT.PEARL.grab * (val(g, 'magnet') || 1);
  g.pearls = g.pearls.filter((p) => {
    if (g.t < p.land) return true;
    if (Math.abs(p.x - f.x) <= grab && f.stun <= g.t) {
      f.got++; const mg = artLv(g, 'magnet');               // 引靈訣：撿到珠子就把那一段牆邊的怪震退
      if (mg) {
        g.src = 'art'; g.events.push({ type: 'push', lx: f.x, r: 90 + mg * 50 });
        for (const e of g.enemies) if (!e.dead && e.x < e.stop + 160 && Math.abs(e.lx - f.x) < 90 + mg * 50) { if (!e.def.boss) { e.x = Math.min(g.cfg.ENTER_X, e.x + (e.def.size > 40 ? 50 : 130)); e.atkT = wallWait(g); if (mg === 3) e.stun = Math.max(e.stun, g.t + 0.8); } dealDamage(g, e, atkOf(g) * 1.5 + pctDmg(g, e, 0.2 + 0.12 * mg)); }
      }
      if (p.kind === 'rage') f.rage = g.t + ACT.RAGE.secs;
      else if (p.kind === 'heart') g.hero.hp = Math.min(g.hero.max, g.hero.hp + g.hero.max * (p.save ? ACT.HEART.save : ACT.HEART.heal));
      else g.autoT -= ACT.PEARL.supply;
      g.events.push({ type: 'grab', kind: p.kind, lx: p.x }); return false;
    }
    if (g.t >= p.until) { f.lost++; return false; }
    return true;
  });
}

// ---- 紅色危險區：大怪往主角站的地方砸，時間到還在裡面就被打 ----
export function addDanger(g, x, src, wait = warnOf(g), w = ACT.DANGER.w) { g.f.reds++; g.dangers.push({ id: g.nextId++, x: clampX(x), w, t0: g.t, at: g.t + wait * Math.min(1.5, g.speed || 1), d: src.x, from: src.lx, el: src.type, near: Math.abs(clampX(x) - g.f.x) < w ? g.t : 0 }); }
// 完美閃開：最後一刻才跑出圈，立刻補一張牌、連招時間重新算；險招流再炸翻全場小怪
function perfect(g) {
  const c = g.chain; g.f.perfect = (g.f.perfect || 0) + 1;
  if (!drawCard(g)) g.autoT -= ACT.PEARL.supply;
  if (c && c.n && g.t < c.until) c.until = g.t + g.cfg.CHAIN.window * (g.speed || 1);
  if (!riskOn(g)) return;
  g.src = 'art'; g.events.push({ type: 'risk', lx: g.f.x });
  for (const e of g.enemies) if (!e.dead && e.x <= g.cfg.ENTER_X && !e.def.boss) { dealDamage(g, e, atkOf(g) * 3 + pctDmg(g, e, 0.9)); if (!e.dead) e.stun = Math.max(e.stun, g.t + 0.6); }
}
function updateDangers(g, dt) {
  const f = g.f, D = ACT.DANGER;
  f.dangerCd -= dt; if (g.charge) f.dangerCd = Math.max(f.dangerCd, 2.5); if (g.dangers.length) f.safeAt = g.t + 1;            // 蓄力剛結束不接紅圈；落石落地後 1 秒內不跳三選一
  if (g.wn >= D.from && !g.charge) for (const e of g.enemies) {
    if (e.dead || e.def.size <= 40 || e.def.treasure || e.x > g.cfg.ENTER_X || e.stun > g.t || e.freeze > g.t) continue;
    e.throwT = (e.throwT ?? (e.def.boss ? 1.6 : g.rng.range(0.6, 3))) - dt;
    if (e.throwT > 0 || (!e.def.boss && f.dangerCd > 0)) continue;
    e.throwT = e.def.boss ? D.boss : D.every; f.dangerCd = Math.max(g.stage <= 3 ? 6 : 0, D.gap(g.wave));
    if (e.def.boss) {                                      // Boss 血越少花樣越多：一塊、兩塊夾擊、從一邊掃到另一邊
      const h = e.hp / e.maxHp, side = f.x > 360 ? 1 : -1;
      const alt = (e.mv = (e.mv | 0) + 1) % 2 === 0;        // 兩招交替出，背不起來
      if (alt && e.type === 'warlord') { addDanger(g, f.x - 150, e, undefined, 140); addDanger(g, f.x + 150, e, undefined, 140); f.chase = f.chase || []; f.chase.push({ at: g.t + warnOf(g) * 0.8, id: e.id }); }      // 先封兩旁，再砸你：忍住，等旁邊落地再跑
      else if (alt && e.type === 'summoner') { const b = spawnEnemy(g, 'big', g.hpMul * 0.7, Math.min(e.x, 640)); b.lx = b.lx0 = f.x; addDanger(g, f.x, e); g.events.push({ type: 'flank', lx: f.x, big: true }); }      // 大怪直接叫到你正前方
      else if (alt && e.type === 'general') { addDanger(g, side > 0 ? 545 : 175, e, warnOf(g) + 0.45, 370); }      // 砸掉你站的那半邊，要跑到另一邊
      else if (e.type === 'warlord') { const n = h > 0.7 ? 2 : h > 0.35 ? 3 : 4; for (let i = 0; i < n; i++) (f.chase = f.chase || []).push({ at: g.t + i * 0.55, id: e.id }); }      // 狂戰將：追著你連砸，要一直跑
      else if (e.type === 'summoner') {                      // 召喚領主：砸你一下，同時把小怪叫到另一側，要選先顧哪邊
        addDanger(g, f.x, e); const x = clampX(360 - side * 220);
        for (let i = 0; i < (h > 0.5 ? 4 : 6); i++) { const b = spawnEnemy(g, 'beetle', g.hpMul, Math.min(e.x, 620) + (i % 3) * 26, true); b.lx = b.lx0 = clampX(x + (i % 3 - 1) * 46); }
        g.events.push({ type: 'flank', lx: x });
      } else if (h > 0.7) addDanger(g, f.x, e);
      else if (h > 0.35) { addDanger(g, f.x, e); addDanger(g, f.x - side * 230, e, warnOf(g) + 0.35); }
      else for (let i = 0; i < 4; i++) addDanger(g, 360 + side * (270 - i * 180), e, warnOf(g) + i * 0.32, 168);
    } else addDanger(g, f.x + f.v * 0.12, e);
    g.events.push({ type: 'danger', id: e.id });
  }
  if (f.chase && f.chase.length) f.chase = f.chase.filter((c) => { if (g.t < c.at) return true; const e = g.enemies.find((o) => o.id === c.id && !o.dead); if (e && !(e.stun > g.t)) addDanger(g, f.x + f.v * 0.1, e, warnOf(g) * 0.85, 140); return false; });
  g.dangers = g.dangers.filter((z) => {
    const inside = Math.abs(z.x - f.x) < z.w / 2;
    if (inside) z.near = g.t;
    if (g.t < z.at) return true;
    if (inside) {
      f.hit++; f.miss = (f.miss || 0) + 1; f.stun = g.t + D.stun;
      g.events.push({ type: 'danger_hit', lx: z.x, w: z.w });
      hurtHero(g, g.hero.max * D.dmg * styleRed(g) * Math.sqrt(hardOf(g).dmg) * enrage(g), 'red');
    } else {
      g.events.push({ type: 'danger_miss', lx: z.x, w: z.w });
      if (z.near) { const close = g.t - z.near < D.close; f.dodged++; f.miss = Math.max(0, (f.miss || 0) - 1); f.bestDodge = Math.min(f.bestDodge ?? 99, g.t - z.near); if (close) perfect(g); g.events.push({ type: 'dodge', lx: f.x, close }); }      // 從圈裡跑出來就算閃開；最後一刻才閃，補牌也變快
    }
    return false;
  });
}

// 自動模式的主角：慢慢往最靠近城牆的怪那邊走，不會躲
function autoMove(g) {
  let b = null, s = -1e9;
  for (const e of g.enemies) { if (e.dead || e.cloaked || e.x > g.cfg.ENTER_X) continue; const v = -e.x - Math.abs(e.lx - g.f.x) * 0.5; if (v > s) { s = v; b = e; } }
  if (b) g.f.to = clampX(b.lx);
}

export function updateField(g, dt) {
  const f = g.f, H = ACT.HERO[g.who];
  const auto = g.autoCast && !(f.hand > g.t); if (auto) autoMove(g);
  const max = Math.min(H.speed, !auto && f.cap || 1e9) * (auto ? ACT.AUTO : 1) * (val(g, 'swift') || 1), gap = f.to - f.x, go = f.stun > g.t ? 0 : Math.max(-max * dt, Math.min(max * dt, gap));
  f.x += go; f.v = dt > 0 ? go / dt : 0; f.moved += Math.abs(go);
  f.still = Math.abs(f.v) > 60 ? 0 : f.still + dt;
  (f.hist = f.hist || []).push(f.x); if (f.hist.length > 36) f.trail = f.hist.shift();                   // 殘影：0.6 秒前的位置
  if (artLv(g, 'swift') && Math.abs(f.v) > 60) g.autoT -= dt * 0.3 * artLv(g, 'swift');
  f.cd -= dt * (f.rage > g.t ? ACT.RAGE.rate : 1) * (1 + g.meta.spd) * styleRate(g) * (Math.abs(f.v) > 60 ? [1, 1.3, 1.6, 2][artLv(g, 'swift')] : 1);      // 疾風步：邊跑邊射更快
  if (f.cd <= 0 && f.stun <= g.t && g.enemies.some((e) => !e.dead && e.x <= g.cfg.ENTER_X + 60)) { f.cd = Math.max(0, f.cd + H.every); fire(g, H); }
  updateShots(g, dt); updatePearls(g); updateDangers(g, dt);
  f.low = Math.min(f.low ?? 1, g.hero.hp / g.hero.max);                                       // 這局血量最低掉到幾成（結算與調難度用）
}
