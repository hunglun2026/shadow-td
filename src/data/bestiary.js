// 怪物圖鑑的內容：每種怪第幾關起出現（跟 data/waves.js 一致）、特色、怎麼對付。名字與數值來源是 data/enemies.js。
// 文字給國小到國中學生看，一句話講完；「怎麼打」只寫遊戲裡真的成立的事。
export const BESTIARY = [
  { type: 'beetle', from: 1, trait: '最常見的小怪，成群出現，血很少。', tip: '一箭一隻，擠在一起時點火符最划算。' },
  { type: 'crow', from: 1, trait: '會飛、速度快，血很少。', tip: '別讓牠們靠近城牆，箭和雷都打得到。' },
  { type: 'big', from: 1, trait: '又大又硬的甲蟲，走得慢，血很多。', tip: '點雷符劈牠，或用冰符拖住牠。' },
  { type: 'cat', from: 1, trait: '中型頭目貓妖，血厚、攻擊高。', tip: '點雷符劈牠，蓄力時點冰符打斷。' },
  { type: 'runner', from: 1, trait: '衝得非常快，血很少。', tip: '來不及射，直接點冰符或火符。' },
  { type: 'turtle', from: 3, trait: '走得很慢，但血量非常多。', tip: '點冰符凍住，再點雷符最痛。' },
  { type: 'splitter', from: 5, trait: '被打倒會分裂成 2 隻小甲蟲。', tip: '分裂後點火符，一次收拾。' },
  { type: 'healer', from: 8, trait: '每 3 秒幫附近的怪補血。', tip: '優先打掉牠，不然怪群越打越多血。' },
  { type: 'bomber', from: 12, trait: '衝到城牆前自爆，一次造成大傷害。', tip: '在牠靠近之前就打倒。' },
  { type: 'shielder', from: 15, trait: '外面有一層護盾，大約是血量的九成。', tip: '點冰符凍住牠，再打就破盾。' },
  { type: 'ghost', from: 20, trait: '每隔幾秒就隱形。', tip: '隱形時打不到，等牠現身再點符咒。' },
  { type: 'archer', from: 25, trait: '停在遠處射主角，不會走近。', tip: '點冰符凍住牠，牠就不能射你。' },
  { type: 'treasure', from: 1, trait: '偶爾出現的金色老鼠，衝進來晃一下就掉頭逃跑，不會攻擊。', tip: '牠一出現，主角的箭會優先射牠；被打會噴金幣，打倒有一大筆金幣，還可能掉裝備。用冰凍或暈眩把牠留住。' },
  { type: 'general', from: 1, trait: '血最厚的 Boss，蓄力後重擊城牆。', tip: '蓄力時點冰符打斷，趁牠凍住再點雷符。' },
  { type: 'summoner', from: 2, trait: '一直叫小怪出來，蓄力成功會叫更多並回血。', tip: '火符清小怪，雷符留給牠。' },
  { type: 'warlord', from: 3, trait: '血量低於一半就狂暴，走得更快、打得更痛。', tip: '血剩一半前把冰符、雷符留好，狂暴後一起用。' },
];
