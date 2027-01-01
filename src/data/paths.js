// 二選一定型（2027-01-02 Muse 第 21、22 輪：選卡都是數值變大，沒有「選了就不能回頭」的重量）：一般關卡第三次升級時出現一次，
// 每位主角三條路抽兩條，只能選一條，另一條這場不再出現。不是第二套技能：同一個選卡畫面、過關歸零、不加按鈕。三位不共用。
// mul：atk 攻擊力、spd 射擊、beast 靈獸出手、cd 符咒與法術等待、charm 符咒傷害，各乘幾倍。卡片寫數字（大人算得出來），語音講白話。改數字時 t、bad 要一起改
export const PATHS = [
  { id: 'p_quick', who: 'archer', name: '連射手', icon: 'art_swift', t: '射箭速度 x2', bad: '每一箭 -13%', say: '連射手，射箭快一倍，可是每一箭輕一點', mul: { spd: 2, atk: 0.87 } },
  { id: 'p_sniper', who: 'archer', name: '重箭手', icon: 'ic_power', t: '每一箭 x1.9', bad: '射箭速度 -25%', say: '重箭手，每一箭痛兩倍，可是射得慢一點', mul: { atk: 1.9, spd: 0.75 } },
  { id: 'p_charm', who: 'archer', name: '符箭手', icon: 'art_spark', t: '符咒等待 -45%，威力 x1.5', bad: '射箭速度 -10%', say: '符箭手，符咒快很多，可是射得慢一點', mul: { cd: 0.55, spd: 0.9, charm: 1.5 } },
  { id: 'p_rapid', who: 'mage', name: '快手法師', icon: 'art_mcd', t: '符咒和法術等待 -45%', bad: '威力 -5%', say: '快手法師，符咒和法術快很多，可是威力小一點', mul: { cd: 0.55, charm: 0.95, atk: 0.95 } },
  { id: 'p_grand', who: 'mage', name: '大法師', icon: 'art_mpow', t: '符咒威力 x2.5', bad: '等待 +15%', say: '大法師，符咒和法術超級痛，可是要多等一下', mul: { charm: 1.7, atk: 1.5, cd: 1.15 } },
  { id: 'p_orb', who: 'mage', name: '法球手', icon: 'art_star', t: '法球速度 x2.5', bad: '符咒威力 -10%', say: '法球手，法球丟得超快，可是符咒輕一點', mul: { spd: 2.5, atk: 1.15, charm: 0.78 } },
  { id: 'p_pack', who: 'summoner', name: '快攻獸群', icon: 'art_bfast', t: '靈獸出手 x2', bad: '每一下 -13%', say: '快攻獸群，靈獸出手快一倍，可是每一下輕一點', mul: { beast: 2, atk: 0.87 } },
  { id: 'p_king', who: 'summoner', name: '重擊獸王', icon: 'art_bpow', t: '靈獸每一下 x1.9', bad: '出手 -25%', say: '重擊獸王，靈獸每一下痛兩倍，可是出手慢一點', mul: { atk: 1.9, beast: 0.75 } },
  { id: 'p_call', who: 'summoner', name: '符獸使', icon: 'art_roar', t: '符咒等待 -45%，威力 x1.6', bad: '靈獸出手 -10%', say: '符獸使，符咒快很多，可是靈獸出手慢一點', mul: { cd: 0.55, beast: 0.9, charm: 1.6 } },
];
export const PATH_BY_ID = Object.fromEntries(PATHS.map((p) => [p.id, p]));
export const pathsOf = (who) => PATHS.filter((p) => p.who === who).map((p) => p.id);
export const rollPaths = (g) => { const a = pathsOf(g.who); a.splice(g.rng.int(a.length), 1); return a; };      // 三條抽掉一條
export const pathMul = (g, k) => (g.arts && g.arts.path && PATH_BY_ID[g.arts.path].mul[k]) || 1;
// 該不該跳：只有一般關卡（短版波次），已經選過兩張卡、還沒定型
export const pathDue = (g) => !!(g.charms && g.plan && g.arts && !g.arts.path && g.runPicks >= 2);
