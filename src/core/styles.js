// 打法（2026-12-31 後的新規則，2027-01-01 v0.65.0）：親手守牆時，第一次把一種神通升到圓滿，就選一種打法，一局只選一次。
// 為什麼要有：Muse 說三選一只是數字變大，同一關打第二次還是一樣的操作。打法有好處也有代價，選了就要換一種玩法。
// 不是第二套技能：用同一個三選一面板、不加按鈕、過關就歸零。數值全在這裡，畫面只讀 g.arts.style。
export const STYLES = [
  { id: 'st_stand', name: '站樁流', icon: 'art_eye', t: '站穩時，射擊傷害多六成', bad: '跑動時射得慢三成' },
  { id: 'st_run', name: '遊走流', icon: 'art_swift', t: '跑動時，射擊快一倍', bad: '站著不動時傷害少兩成' },
  { id: 'st_risk', name: '險招流', icon: 'art_shade', t: '完美閃開會炸翻全場小怪', bad: '被砸中時痛六成' },
  { id: 'st_full', name: '滿手流', icon: 'art_refill', t: '手牌三張以上，符咒威力多六成', bad: '剩兩張以下，威力少一成' },
  { id: 'st_ult', name: '連環流', icon: 'art_ult', t: '少接一張牌就能放大招', bad: '大招傷害少兩成' },
];
export const STYLE_BY_ID = Object.fromEntries(STYLES.map((s) => [s.id, s]));
const is = (g, id) => !!(g.arts && g.arts.style === id);
const moving = (g) => Math.abs(g.f.v) > 60;

export function rollStyles(g, old = []) {                    // old：換一批時，剛才沒出現的兩種一定會出
  const p = STYLES.filter((s) => old.includes(s.id)), out = STYLES.filter((s) => old.length && !old.includes(s.id)).map((s) => s.id);
  if (!old.length) p.push(...STYLES);
  while (out.length < 3) out.push(p.splice(g.rng.int(p.length), 1)[0].id);
  return out;
}
export const styleRate = (g) => (!moving(g) ? 1 : is(g, 'st_run') ? 2 : is(g, 'st_stand') ? 0.7 : 1);
export const styleShot = (g) => (is(g, 'st_stand') && g.f.still >= 0.4 ? 1.6 : is(g, 'st_run') && g.f.still >= 0.6 ? 0.8 : 1);
export const styleSpell = (g, left) => (is(g, 'st_full') ? (left >= 2 ? 1.6 : 0.9) : 1);      // left：打出這張之後手上剩幾張
export const styleRed = (g) => (is(g, 'st_risk') ? 1.6 : 1);
export const styleUltNeed = (g) => (is(g, 'st_ult') ? 1 : 0);
export const styleUlt = (g) => (is(g, 'st_ult') ? 0.8 : 1);
export const riskOn = (g) => is(g, 'st_risk');
