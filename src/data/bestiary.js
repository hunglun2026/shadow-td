// 怪物圖鑑的內容：每種怪第幾關起出現（跟 data/waves.js 一致）、特色、怎麼對付。名字與數值來源是 data/enemies.js。
// 文字給國小到國中學生看，一句話講完；「怎麼打」只寫遊戲裡真的成立的事。
export const BESTIARY = [
  { type: 'beetle', from: 1, trait: '最常見的小怪，成群出現，血很少。', tip: '一箭一隻，用範圍技能最划算。' },
  { type: 'crow', from: 1, trait: '會飛、速度快，血很少。', tip: '別讓牠們靠近城牆，箭和雷都打得到。' },
  { type: 'big', from: 1, trait: '又大又硬的甲蟲，走得慢，血很多。', tip: '集中火力打同一隻，或用控制技拖住牠。' },
  { type: 'cat', from: 2, trait: '中型頭目貓妖，血厚、攻擊高。', tip: '看到牠先開大招，再補單體技能。' },
  { type: 'runner', from: 2, trait: '衝得非常快，血很少。', tip: '來不及瞄準，直接用範圍技清掉。' },
  { type: 'turtle', from: 3, trait: '走得很慢，但血量非常多。', tip: '用冰凍或眩暈拖住，慢慢磨。' },
  { type: 'splitter', from: 5, trait: '被打倒會分裂成 2 隻小甲蟲。', tip: '用範圍技能，分裂出來的一起收拾。' },
  { type: 'healer', from: 8, trait: '每 3 秒幫附近的怪補血。', tip: '優先打掉牠，不然怪群越打越多血。' },
  { type: 'bomber', from: 12, trait: '衝到城牆前自爆，一次造成大傷害。', tip: '在牠靠近之前就打倒。' },
  { type: 'shielder', from: 15, trait: '外面有一層護盾，大約是血量的九成。', tip: '眩暈或冰凍可以把護盾打破。' },
  { type: 'ghost', from: 20, trait: '每隔幾秒就隱形。', tip: '隱形時箭和單體技打不到，範圍技可以。' },
  { type: 'archer', from: 25, trait: '停在遠處射主角，不會走近。', tip: '射程夠遠的箭和技能才打得到牠。' },
  { type: 'treasure', from: 1, trait: '偶爾出現的金色老鼠，衝進來晃一下就掉頭逃跑，不會攻擊。', tip: '牠一出現，主角的箭會優先射牠；被打會噴金幣，打倒有一大筆金幣，還可能掉技能書。用冰凍或暈眩把牠留住。' },
  { type: 'general', from: 1, trait: '第 1 到 24 關的大頭目，堅不可摧。', tip: '沒被控制時只吃一半傷害，眩暈或冰凍時吃 1.5 倍，用控制牌破防。' },
  { type: 'summoner', from: 25, trait: '第 25 到 59 關的大頭目，每 6 秒召喚 3 隻甲蟲。', tip: '一邊清小怪，一邊集中打牠。' },
  { type: 'warlord', from: 60, trait: '第 60 關起的大頭目，血量低於一半就狂暴。', tip: '狂暴後變快又更痛，先把血量磨下去再開大招。' },
];
