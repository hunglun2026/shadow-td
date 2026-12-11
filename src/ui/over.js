// 結算頁：輸了也有獎勵。第一局結束後引導去修煉。
import { h, mount } from './dom.js?v=92f4a881';
import { RUNE } from '../data/runes.js?v=92f4a881';
import { gate } from './gate.js?v=92f4a881';
import { ELEMENTS, EL_NAME } from '../data/spells.js?v=92f4a881';
import { GEAR, gearName } from '../data/gear.js?v=92f4a881';
import { CFG } from '../core/config.js?v=92f4a881';
import { SRC_INFO } from '../data/buffs.js?v=92f4a881';

// 各來源傷害：橫條長度＝占總傷害的比例，右邊是總傷害與每秒傷害
function statRows(stats, secs) {
  const rows = Object.entries(stats).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, v]) => a + v, 0) || 1;
  const fmt = (n) => (n >= 10000 ? (n / 10000).toFixed(1) + '萬' : String(Math.round(n)));
  return rows.map(([k, v]) => {
    const [name, color] = SRC_INFO[k] || [k, '#999'];
    return h('div', { class: 'statline' },
      h('span', { class: 'sname' }, name),
      h('span', { class: 'sbar' }, h('i', { style: `width:${Math.max(3, (v / total) * 100)}%;background:${color}` })),
      h('span', { class: 'snum' }, `${fmt(v)}　${Math.round(v / Math.max(1, secs))}/秒`));
  });
}

// 這局的學習成果（娛樂模式沒有答題，不顯示）
function studyLine(g, st) {
  if (g.cfg.FUN || !st) return null;
  const n = st.right + st.wrong;
  if (!n) return null;
  return h('div', { class: 'small study' }, `這局答了 ${n} 題，答對 ${st.right} 題（${Math.round(100 * st.right / n)}%）${st.added ? `，${st.added} 題放進錯題本` : ''}`);
}

export function renderOver(root, ctx) {
  const { g, sum, profile } = ctx;
  const shardTxt = ELEMENTS.filter((el) => sum.shards[el] > 0).map((el) => `${EL_NAME[el]}符片 +${sum.shards[el]}`).join('　') || '這局沒有掉符片';
  const gearRows = sum.gear.map((x) => h('div', { class: 'gearget' },
    `獲得　${GEAR[x.id].name}`, x.refund ? `　已經到安定值，換成 ${x.refund} 金幣` : (x.isNew ? '　新裝備！' : `　升到 ${gearName(x.lv)}`)));
  mount(root, h('div', { class: 'card over' },
    h('h1', {}, g.won ? `第 ${g.stage} 關通關！` : `第 ${g.stage} 關：撐到第 ${g.wave} 波`),
    g.won ? h('div', { class: 'newbest' }, g.stage >= CFG.MAX_STAGE ? `${CFG.MAX_STAGE} 關全破！恭喜你` : sum.newStage ? '新關卡解鎖！' : '再次通關') : (sum.newBest ? h('div', { class: 'newbest' }, '新紀錄！') : null),
    g.won ? h('div', { class: 'overstars' }, '★'.repeat(sum.stars) + '☆'.repeat(3 - sum.stars)) : null,
    h('div', { class: 'rewards' },
      sum.chest ? h('div', { class: 'gearget' }, `星級寶箱　金幣 +${sum.chest}`) : null,
      g.won && sum.stars < 3 ? h('div', { class: 'small' }, '過關時血量保留越多，星星越多，寶箱只能領一次') : null,
      h('div', { class: 'big' }, `金幣 +${sum.ling}`),
      h('div', { class: 'small' }, `撐過 ${sum.cleared} 波 ${sum.parts.waves}　Boss ${sum.parts.boss}　${g.cfg.FUN ? '自動補給' : `答對 ${g.quiz.correct} 題`} ${sum.parts.quiz}${g.won ? `　通關 ${sum.parts.clear}` : ''}`),
      h('div', { class: 'small' }, shardTxt),
      studyLine(g, sum.study),
      sum.scrolls ? h('div', { class: 'gearget' }, `掉到 ${sum.scrolls} 張幸運卷軸！`) : null,
      gearRows.length ? h('div', { class: 'gears' }, gearRows) : null,
      sum.runes && sum.runes.length ? h('div', { class: 'gearget' }, `獲得符石　${sum.runes.map((el) => RUNE[el].name).join('、')}（Lv1，到角色頁鑲嵌）`) : null),
    h('div', { class: 'small', id: 'rankline' }, ''),
    h('div', { class: 'stats' }, h('div', { class: 'small' }, '各來源傷害'), statRows(g.stats, g.t)),
    h('p', {}, `現在有金幣 ${profile.ling}，可以去修煉變強`),
    h('button', { class: 'go', onpointerdown: ctx.onUpgrade }, '去修煉變強'),
    gate(profile, 'hero', '角色狀態與裝備', ctx.onHero),
    g.won && g.stage < CFG.MAX_STAGE ? h('button', { class: 'go', onpointerdown: ctx.onNext }, `挑戰第 ${g.stage + 1} 關`) : null,
    h('button', { class: 'go alt', onpointerdown: ctx.onAgain }, g.won ? '再打這一關' : '再玩一次'),
    h('button', { class: 'link', onpointerdown: ctx.onHome }, '回首頁')));
}
