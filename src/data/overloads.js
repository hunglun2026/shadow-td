// 局內三選一「雙軌」（2026-12-17 耐玩度討論）：
//   永久收益＝原本的 buff（選了永遠保留，不動）；
//   本局超載＝這裡的額外規則，只在這一局生效，出關歸零，用來讓每一局的玩法手感不一樣。
// 規則的實作在 core 各處讀 g.ovl[buffId]（hero.js、damage.js、skills.js、enemies.js、game.js、drops.js）；這裡只放文字與流派標籤。

// 沒列在這裡的 buff 就只有永久收益
export const OVERLOAD = {
  multi_shot: { name: '箭雨', desc: '本局每次射擊有 20% 機率再多射 3 支' },
  spd_up: { name: '疾風連射', desc: '本局每打倒 5 隻怪，射速 +50% 持續 3 秒' },
  arrow_up: { name: '重箭', desc: '本局每第 5 次射擊，箭傷害 x3' },
  crit_up: { name: '暴擊落雷', desc: '本局箭暴擊時 25% 在目標降下落雷' },
  tornado_skill: { name: '雙生龍捲', desc: '本局龍捲風每次召喚兩個' },
  bolt_skill: { name: '連環雷', desc: '本局落雷每次多劈 2 道' },
  ice_skill: { name: '冰封大地', desc: '本局冰柱範圍 +50%' },
  meteor_skill: { name: '隕石雨', desc: '本局流星火雨每次多 2 顆' },
  thorn_skill: { name: '荊棘蔓延', desc: '本局荊棘範圍 +40%、時間 +50%' },
  rock_skill: { name: '連環巨岩', desc: '本局巨岩冷卻縮短 40%' },
  iron_wall: { name: '反震', desc: '本局受傷時 20% 機率反擊最近的怪' },
  vamp: { name: '血怒', desc: '本局血量低於一半時，攻擊 +25%' },
  hp_up: { name: '大肚量', desc: '本局立刻獲得 40 點護盾' },
  wave_shield: { name: '重整旗鼓', desc: '本局每波開始回復 10% 血量' },
};

// 流派（標籤）：同一個 buff 可以屬於多個流派。第一次三選一從不同流派各抽一張「定調牌」，之後依本局已選的流派加重相同流派的出現機率
export const TAGS = {
  archer: ['multi_shot', 'pierce_arrow', 'blast_arrow', 'spd_up', 'arrow_up', 'crit_up', 'bolt_skill', 'meteor_skill'],
  element: ['tornado_skill', 'meteor_skill', 'bolt_skill', 'fire_arrow', 'thunder_arrow', 'poison_arrow', 'ice_arrow'],
  icerock: ['ice_skill', 'rock_skill', 'ice_arrow', 'crit_up', 'iron_wall'],
  swarm: ['thorn_skill', 'poison_arrow', 'tornado_skill', 'hp_up', 'wave_shield', 'vamp'],
};
export const TAG_NAME = { archer: '箭雨暴擊流', element: '元素連鎖流', icerock: '冰岩控場流', swarm: '毒霧人海流' };
// 每個流派的定調牌（第一次三選一用）
export const DEFINING = {
  archer: ['multi_shot', 'spd_up', 'crit_up'],
  element: ['tornado_skill', 'fire_arrow', 'thunder_arrow'],
  icerock: ['ice_skill', 'rock_skill', 'ice_arrow'],
  swarm: ['thorn_skill', 'poison_arrow', 'wave_shield'],
};

export const tagsOf = (id) => Object.keys(TAGS).filter((t) => TAGS[t].includes(id));
