// 英文版字典：一行一條「中文|英文」，{} 是會變的部分（英文要換順序就寫 {1} {2}）。只有英文介面才會載入這個檔。
// 新增畫面文字後跑 tools/test_i18n.mjs，會列出還沒翻的。答題相關的不翻（英文版只有完全娛樂）
export default `
等 {} 種|and {} more
已登入 {}。{}|Signed in as {}. {}
已登出。現在是沒登入時的進度|Signed out. This is your progress without an account.
準備中…|Loading…
網路比較慢，還在載入，請稍等…|Slow connection, still loading…
載入失敗，按這裡重新載入|Loading failed. Tap to reload.
取個綽號、通關後就能上排行榜|Set a nickname and clear a stage to join the ranking
試煉塔榜第 {} 名（最高第 {} 層）|Tower rank #{} (best floor {})
娛樂榜第 {} 名（已通關第 {} 關）|Rank #{} (cleared stage {})
排行榜第 {} 名（已通關第 {} 關）|Rank #{} (cleared stage {})
已送出成績|Score submitted
聲音被系統停住，點一下畫面|Sound was paused by the system. Tap the screen.
音效檔沒載到，請重新整理|Sound files did not load. Please refresh.
裝備 {} 件|{} gear
卷軸 {}|{} scrolls
符片 {}|{} shards
打到第 {} 波|at wave {}
剛開始|just started
上次第 {} 關{}就離開了，進度已保留（人物 Lv{}），補發金幣 {}{}|You left stage {} ({}). Progress saved (hero Lv{}), +{} gold {}
這個瀏覽器無法存檔（可能是無痕模式），關掉分頁進度就會消失。請登入帳號，進度才會存在雲端。|This browser cannot save (private mode?). Sign in to keep your progress in the cloud.
普通|Normal
困難|Hard
惡夢|Nightmare
地獄|Hell
震地重擊|Ground Slam
狂暴重斬|Berserk Slash
蟲群召喚|Swarm Call
飛撲|Pounce
大招|Ultimate
感電|Shock
滋養|Nourish
木生火|Kindle
飄毒|Spores
擴散|Spread
火生土|Forge
湧泉|Spring
引雷|Conduct
風助火勢|Fan Flames
呼風喚雨|Storm
震裂|Shatter
春雷|Spring Bolt
融化|Melt
蒸發|Vaporize
毒爆|Toxic Blast
碎冰|Ice Break
龍捲風|Tornado
天罰|Judgment
落雷|Lightning
冰柱|Ice Pillar
流星火雨|Meteor Rain
荊棘叢|Briar Patch
巨岩|Boulder
飛劍|Sword
震地|Quake
初次守護|First Watch
通過第 1 關|Clear stage 1
村子的英雄|Village Hero
通過第 10 關|Clear stage 10
鎮守一方|Local Legend
通過第 30 關|Clear stage 30
守護者傳說|Guardian Legend
通過第 60 關|Clear stage 60
百關守護|Hundred Gates
通過第 100 關|Clear stage 100
全破|All Clear
通過第 200 關|Clear stage 200
修行有成|Seasoned
人物等級 20|Reach hero level 20
身經百戰|Veteran
人物等級 60|Reach hero level 60
一代宗師|Grandmaster
人物等級 120|Reach hero level 120
完美守護|Perfect Watch
5 個關卡拿到三星|Get 3 stars on 5 stages
星星收藏家|Star Collector
30 個關卡拿到三星|Get 3 stars on 30 stages
Boss 獵人|Boss Hunter
累計打倒 10 隻 Boss（含中型）|Defeat 10 bosses (mini-bosses count)
Boss 剋星|Boss Slayer
累計打倒 100 隻 Boss|Defeat 100 bosses
傳說裝備|Legendary Gear
任一件裝備強化到 +9|Upgrade any gear to +9
修為精進|Mastery
修為累積 10 層|Reach 10 Mastery stacks
連珠箭|Multishot
每次多射一支箭|Fire one more arrow
破軍大箭|Siege Arrow
主角每次射擊多射 1 支箭，優先打不同的怪；疊滿 4 層（一次 5 支）進化成破軍大箭：一支大箭射穿前面 5 隻怪|+1 arrow per shot, aimed at different foes. At 4 stacks (5 arrows) it evolves into Siege Arrow, one huge arrow that pierces 5 foes.
穿透箭|Pierce
箭會射穿後面的怪|Arrows pierce foes
每層讓箭多穿透 1 隻怪，傷害 60%|Each stack pierces 1 more foe for 60% damage
爆裂箭|Blast Arrow
箭會爆炸|Arrows explode
每射 5 次（2 層時每 3 次），目標爆炸傷害周圍的怪|Every 5th shot (3rd at 2 stacks) explodes and hits nearby foes
疾風|Swift
射箭變更快|Shoot faster
射箭速度 +25%|+25% attack speed
強弓硬弩|Strong Bow
箭的傷害變高|Stronger arrows
箭的傷害 +30%|+30% arrow damage
鷹眼|Eagle Eye
更容易暴擊|More crits
暴擊率 +8%，暴擊傷害 +20%（箭和符咒都有效）|+8% crit chance, +20% crit damage (arrows and cards)
火焰箭|Fire Arrow
箭會燃燒|Arrows burn
箭帶火：點燃怪，打到凍住的怪會融化|Arrows ignite foes and Melt frozen ones
寒冰箭|Frost Arrow
箭會弄濕和冰凍|Arrows soak and freeze
箭帶水：弄濕怪（雷會感電），12% 機率凍住 1 秒|Arrows soak foes (Bolt will Shock them). 12% chance to freeze for 1s
雷電箭|Bolt Arrow
箭會連鎖閃電|Arrows chain lightning
箭帶雷：電到旁邊一隻怪；打到濕的怪會感電|Arrows zap 1 nearby foe and Shock wet foes
毒藤箭|Venom Arrow
箭會讓怪中毒|Arrows poison
箭帶木：怪中毒，再被火打會毒爆|Arrows poison foes. Fire then triggers Toxic Blast
自動召喚龍捲風|Auto-summon a tornado
主角每 7 秒在怪最多的地方召喚龍捲風，吸住怪並持續傷害；再拿一次升一級，冷卻變短；Lv5 進化成「天柱風暴」|Every 7s summons a tornado on the biggest crowd. Take it again for a shorter cooldown. Evolves at Lv5.
自動從天劈雷|Auto-cast lightning
每 5 秒劈下 3 道雷打隨機的怪（濕的怪會感電）；再拿一次多一道雷、傷害更高；Lv5 進化成「雷柱」|Every 5s strikes 3 random foes. Take it again for more bolts and damage. Evolves at Lv5.
自動砸下冰柱|Auto-drop ice
每 8 秒在怪群上砸冰柱，傷害並凍住範圍內的怪，同時弄濕牠們；再拿一次凍更久；Lv5 進化成「冰川」|Every 8s drops ice that damages, soaks and freezes a crowd. Evolves at Lv5.
自動落下火球|Auto-drop fireballs
每 9 秒落下幾顆火球，小範圍爆炸；再拿一次火球更多、傷害更高；Lv5 進化成「天火隕石」|Every 9s drops exploding fireballs. Take it again for more. Evolves at Lv5.
腳下長出荊棘|Grow thorns
每 10 秒在最靠近的怪腳下長出荊棘，讓怪變慢、中毒；再拿一次持續更久；Lv5 進化成「巨藤」|Every 10s grows thorns under the nearest foe, slowing and poisoning. Evolves at Lv5.
砸下大石頭|Drop a huge rock
每 11 秒用巨岩砸怪群，高傷害、擊退、暈眩；再拿一次傷害更高；Lv5 進化成「崩山巨岩」|Every 11s a boulder smashes a crowd: big damage, knockback, stun. Evolves at Lv5.
鐵壁|Iron Wall
受到的傷害變少|Take less damage
受到的傷害 -8%|-8% damage taken
嗜血|Bloodthirst
打倒怪會回血|Heal on kill
每打倒一隻怪回復 2 點血|Restore 2 HP per kill
強健體魄|Toughness
血量上限變高|More max HP
最大血量 +20%，並立刻回復那些血|+20% max HP, healed at once
金鐘護體|Golden Bell
每波自動加護盾|Shield every wave
立刻回血 25，之後每波開始加 15 護盾|Heal 25 now, then +15 shield each wave
文武雙全|Focus
答對後射得更快|Faster shots after supply
答對後 4 秒內，主角射箭速度 +40%|+40% attack speed for 4s after each supply
以智化盾|Wise Shield
答對就加護盾|Supply grants shield
每答對 1 題，主角護盾 +5（最多 80）|+5 shield on each supply (max 80)
一箭雙鵰|Piercing Supply
答對射出穿透箭|Supply fires a big arrow
答對時射出一支大箭，打最近的 3 隻怪（每層多 3 隻），各 160% 傷害|Each supply fires a big arrow at the 3 nearest foes (+3 per stack) for 160%
大龍捲|Wide Tornado
龍捲風範圍變大|Bigger tornado
龍捲風範圍 +40%，吸到更多怪|+40% tornado radius
雙龍捲|Twin Tornado
一次召喚兩個龍捲風|Two tornadoes at once
每次召喚兩個龍捲風，第二個出現在另一群怪身上|Summons a second tornado on another crowd
暈眩風暴|Dizzy Storm
龍捲風暈眩怪、傷害變高|Tornado stuns and hurts more
被吸住的怪持續暈眩，龍捲風傷害 +50%|Caught foes stay stunned. +50% tornado damage
雷群|Bolt Cluster
一次多劈三道雷|3 more bolts
落雷多 3 道|+3 lightning bolts
麻痺雷|Numbing Bolt
雷會麻痺怪、傷害變高|Bolts paralyze and hurt more
被劈中的怪麻痺 1.5 秒，落雷傷害 +25%|Struck foes are stunned 1.5s. +25% lightning damage
連鎖雷|Chain Bolt
每道雷會連鎖到旁邊|Bolts jump to others
每道落雷再電到附近 3 隻怪，各 80% 傷害|Each bolt jumps to 3 nearby foes for 80%
大冰柱|Great Ice
冰柱範圍變大|Bigger ice
冰柱範圍 +50%|+50% ice radius
冰原|Ice Field
冰柱砸下留下冰面|Leaves an icy field
冰柱砸下後留下 5 秒冰原，裡面的怪變慢一半並持續受傷|Leaves ice for 5s: foes inside are slowed by half and take damage
碎冰擊|Ice Crush
打碎凍住的怪會四濺|Shatter frozen foes
冰柱對已凍住的怪傷害 x2.5，碎冰再傷害旁邊的怪|x2.5 damage to frozen foes, and shards hit neighbours
密集火雨|Dense Meteors
多落兩顆火球|2 more fireballs
流星火雨多 2 顆|+2 meteors
焦土|Scorched Earth
砸下留下火海|Leaves burning ground
火球砸下後燃燒 3 秒|Ground burns for 3s
蔓延|Overgrowth
荊棘範圍變大|Bigger thorns
荊棘叢範圍 +50%|+50% briar radius
生命之藤|Vine of Life
長荊棘時回血|Thorns heal you
每次長出荊棘，主角回一點血|Heal a little whenever thorns grow
山崩|Landslide
把怪推得更遠|More knockback
巨岩的擊退距離大幅增加|Boulders push foes much farther
震昏|Concussion
暈眩更久|Longer stun
被巨岩砸中的怪暈眩 2 秒|Boulders stun for 2s
修為|Mastery
全部傷害 +2%|+2% all damage
全部傷害 +2%（其他強化都疊滿才會出現，沒有上限）|+2% all damage (appears once everything else is maxed, no limit)
{}（第 1 層解鎖上面的效果；第 2 層起每層加全部傷害 +1%，最高 {} 層）|{} (Stack 1 unlocks it. Later stacks give +1% all damage, max {}.)
{}（第 1 到 {} 層是上面的效果；第 {} 層起每層只加全部傷害 +1%，最高 {} 層）|{} (Stacks 1 to {} as above. From stack {} on: +1% all damage, max {}.)
主角箭矢|Hero arrows
魔法師|Mage
召喚師|Summoner
符咒|Cards
五行大招|Ultimates
天書|Tome
召喚獸|Summons
答題穿透箭|Supply arrow
天柱風暴|Sky Pillar Storm
雷柱|Thunder Pillar
冰川|Glacier
天火隕石|Skyfire Meteor
巨藤|Giant Vine
崩山巨岩|Mountain Breaker
火焰龍捲|Fire Tornado
龍捲風著火：點燃捲進去的怪，傷害 x1.5|The tornado burns: ignites foes inside, x1.5 damage
雷暴龍捲|Thunder Tornado
龍捲風變成雷雲：裡面不停劈雷打捲進去的怪|The tornado becomes a thundercloud that keeps striking foes inside
冰霜龍捲|Frost Tornado
龍捲風結冰：捲進去的怪會被凍住、弄濕|The tornado freezes and soaks foes inside
毒霧龍捲|Venom Tornado
龍捲風帶毒：讓捲進去的怪中毒，傷害 x1.3|The tornado poisons foes inside, x1.3 damage
沙暴龍捲|Sand Tornado
龍捲風捲起沙石：範圍變大 30%，捲進去的怪會暈眩|+30% tornado radius, foes inside are stunned
冰火兩重天|Ice and Fire
冰柱砸下後，同一處馬上落下兩顆火球（凍住的怪被火打會融化，兩倍傷害）|After the ice lands, two fireballs hit the same spot and Melt frozen foes for double damage
雷霆巨岩|Thunder Boulder
巨石落地放出連鎖閃電，電到周圍 5 隻怪|The boulder releases lightning at 5 nearby foes
荊棘火海|Burning Briar
荊棘著火：又毒又燒，傷害 x1.4|Thorns burn and poison, x1.4 damage
兩張就合成|Easy Merge
相同的符咒只要 2 張就會合成升階|Only 2 matching cards needed to merge
補給加倍|Double Supply
符咒補給的速度快一倍|Cards arrive twice as fast
雷暴之夜|Night of Storms
雷系傷害 +35%|+35% Bolt damage
元素過載|Overload
元素反應 +40%、箭變弱|+40% reactions, weaker arrows
狂暴之日|Berserk Day
殘血的怪會加速衝刺|Wounded foes charge
分裂潮|Split Tide
第 5 波多出一群分裂蟲|A pack of splitters joins wave 5
開局三強化|Head Start
一開始就能選 3 次強化|Pick 3 upgrades at the start
小甲蟲|Beetle
大甲蟲|Big Beetle
烏鴉|Crow
疾衝鼠|Dash Rat
岩龜|Rock Turtle
分裂蟲|Splitter
補師|Healer
自爆蟲|Bomber
護盾蟲|Shield Bug
隱形怪|Phantom
遠程怪|Archer
寶藏鼠|Treasure Rat
貓妖|Cat Demon
召喚領主|Brood Lord
狂戰將|Warlord
守衛將軍|Stone General
弓|Bow
衣|Armor
戒|Ring
符|Charm
冠|Crown
甲|Armor
未獲得|Not found
精良|Fine
稀有|Rare
安定|Solid
傳說|Legendary
神話|Mythic
究極|Ultimate
烈陽弓|Sunfire Bow
攻擊力提高|More attack
鐵甲|Iron Armor
最大血量提高|More max HP
經驗戒|Ring of Wisdom
局內經驗獲得提高（升級更快）|More XP in battle (level up faster)
靈符|Spirit Charm
自動技能傷害提高|More auto-skill damage
法冠|Mage Crown
自動技能冷卻縮短（所有來源合計最多縮短 50%）|Shorter auto-skill cooldowns (50% cap in total)
雷傷 +35%|Bolt damage +35%
雷系傷害（符咒、落雷、感電）+35%|+35% Bolt damage (cards, lightning, Shock)
反應強、箭變弱|Strong reactions, weak arrows
元素反應傷害 +40%，但箭的普通傷害 -20%|+40% reaction damage, -20% arrow damage
疾風補給|Tailwind
補牌快、怪也快|Fast cards, fast foes
符咒補給快 20%，但怪跑得快 10%|Cards arrive 20% faster, foes move 10% faster
狂暴|Berserk
殘血加速|Wounded foes speed up
血量低於 30% 的怪移動快 40%|Foes below 30% HP move 40% faster
亡語護盾|Last Gift
死亡給鄰居盾|Dying foes shield others
怪死亡時，附近 3 隻怪得到自己 10% 血量的護盾|When a foe dies, 3 nearby foes gain a 10% HP shield
分裂蟲變多|More splitters
第 5 波多出 6 隻分裂蟲|6 extra splitters in wave 5
箭雨|Arrow Rain
本局每次射擊有 20% 機率再多射 3 支|This run: 20% chance to fire 3 more arrows
疾風連射|Rapid Fire
本局每打倒 5 隻怪，射速 +50% 持續 3 秒|This run: every 5 kills, +50% attack speed for 3s
重箭|Heavy Arrow
本局每第 5 次射擊，箭傷害 x3|This run: every 5th shot deals x3
暴擊落雷|Crit Bolt
本局箭暴擊時 25% 在目標降下落雷|This run: arrow crits have 25% chance to call lightning
雙生龍捲|Twin Winds
本局龍捲風每次召喚兩個|This run: tornadoes come in pairs
連環雷|Bolt Barrage
本局落雷每次多劈 2 道|This run: +2 lightning bolts
冰封大地|Frozen Land
本局冰柱範圍 +50%|This run: +50% ice radius
隕石雨|Meteor Storm
本局流星火雨每次多 2 顆|This run: +2 meteors
荊棘蔓延|Wild Briar
本局荊棘範圍 +40%、時間 +50%|This run: thorns +40% radius, +50% duration
連環巨岩|Rolling Rocks
本局巨岩冷卻縮短 40%|This run: -40% boulder cooldown
反震|Recoil
本局受傷時 20% 機率反擊最近的怪|This run: 20% chance to strike back when hit
血怒|Blood Rage
本局血量低於一半時，攻擊 +25%|This run: +25% attack below half HP
大肚量|Big Heart
本局立刻獲得 40 點護盾|This run: gain 40 shield now
重整旗鼓|Second Wind
本局每波開始回復 10% 血量|This run: heal 10% HP each wave
箭雨暴擊流|Arrow and Crit
元素連鎖流|Elemental Chain
冰岩控場流|Ice and Rock
毒霧人海流|Venom Swarm
箭術|Archery
攻擊|Attack
主角攻擊力，所有符咒傷害都是它的倍數|Hero attack. All card damage scales with it.
攻速|Speed
出手速度|Attack speed
射箭、法術、靈獸都更快|Arrows, spells and beasts all get faster
暴擊|Crit
暴擊率|Crit chance
打出暴擊的機率（箭和符咒都會暴擊，最高 100%）|Chance to crit (arrows and cards, max 100%)
暴傷|Crit dmg
暴擊傷害|Crit damage
暴擊時的傷害倍數|Damage multiplier on crits
體魄|Body
血量|HP
主角最大血量|Hero max HP
防禦|Defense
減傷|Reduction
怪打到主角的傷害減少（最高 60%）|Less damage taken (max 60%)
回復|Regen
每波回血|Heal per wave
每一波開始時主角回復血量|Heal at the start of each wave
護心鏡|Heart Mirror
每 3 波護盾|Shield every 3 waves
每 3 波自動獲得護盾|Gain a shield every 3 waves
射箭、符咒、靈獸都更痛|Arrows, charms and beasts hit harder
比較耐打|Survive longer
速度|Speed
射箭更快|Shoot faster
更常暴擊，暴擊更痛|Crit more often and harder
守護|Guard
減傷、每波回血、定時護盾|Damage reduction, healing and shields
颶風|Hurricane
滅世龍捲|Doom Tornado
九天颶神|Hurricane God
轟雷|Thunderclap
紫霄神雷|Violet Thunder
天雷滅世|Doom Thunder
九霄雷帝|Thunder Emperor
寒冰刺|Frost Spike
萬年玄冰|Eternal Ice
絕對零度|Absolute Zero
焚世流星|World Burner
星墜滅世|Starfall Doom
毒藤|Venom Vine
世界之樹|World Tree
萬木之王|King of Trees
崩岩|Rockfall
大地之怒|Wrath of Earth
山河崩裂|World Breaker
火|Fire
水|Water
土|Earth
風|Wind
雷|Bolt
木|Wood
白|White
藍|Blue
紫|Purple
火球|Fireball
傷害|Damage
爆炸打傷範圍內的怪，並把牠們點燃。|Explodes and ignites foes in the area.
火打到被凍住的怪＝融化（傷害 x2）；打到濕的怪＝蒸發（x1.5）|Fire on frozen foes = Melt (x2). On wet foes = Vaporize (x1.5).
烈焰|Blaze
地上燒起火焰 3 秒，站在裡面的怪會持續受傷。|Burns the ground for 3s.
火打到中毒的怪＝毒爆（爆炸傷害周圍的怪）|Fire on poisoned foes = Toxic Blast (hits foes around).
熔岩|Lava
一大片熔岩燃燒 6 秒，是最強的持續傷害。|A lava field for 6s. The strongest damage over time.
風吹過燃燒的怪，火會擴散給旁邊的怪|Wind spreads fire from burning foes.
冰錐|Icicle
控場|Control
凍住最近的一隻怪 2 秒，牠也會變濕。|Freezes and soaks the nearest foe for 2s.
凍住的怪被火打＝融化（x2）、被土打＝碎冰（x2.5）|Frozen foes: Fire = Melt (x2), Earth = Ice Break (x2.5).
水牢|Mire
水潭讓怪變慢 30% 並弄濕牠們，持續 6 秒。|A pool that slows by 30% and soaks foes for 6s.
濕的怪被雷打＝感電（電流跳到旁邊的怪）|Bolt on wet foes = Shock (jumps to neighbours).
漩渦|Vortex
把怪吸到中間聚成一團，持續 8 秒。|Pulls foes together for 8s.
聚在一起再放範圍牌最划算；濕的怪怕雷|Group them, then use area cards. Wet foes fear Bolt.
石突|Spike
石頭從地面冒出，打傷並眩暈怪 1 秒。|Rocks burst out, damaging and stunning for 1s.
土打到凍住的怪＝碎冰（傷害 x2.5）|Earth on frozen foes = Ice Break (x2.5).
岩刺|Crag
一大片岩刺打傷範圍內的怪，眩暈 2 秒。|A field of spikes: damage and a 2s stun.
對守衛將軍先眩暈再輸出，傷害變 1.5 倍|Stun the Stone General first, then deal x1.5 damage.
石獸|Golem
召喚石獸幫忙打怪 12 秒。|Summons a golem for 12s.
石獸的攻擊也算土系，打凍住的怪會碎冰|Golem hits count as Earth and break frozen foes.
微風|Breeze
把怪往後吹一小段，給你多一點時間。|Pushes foes back a little to buy time.
風吹過燃燒或中毒的怪，狀態會擴散給旁邊的怪|Wind spreads burn and poison to neighbours.
強風|Gale
把怪往後吹很遠，大怪也推得動（守衛將軍除外）。|Pushes foes far back, even big ones (not the Stone General).
先放火或毒，再放風，讓傷害擴散|Use Fire or poison first, then Wind to spread it.
龍捲|Twister
龍捲風造成很高傷害，有機會把怪吹飛並眩暈。|High damage. May launch and stun foes.
風吹過燃燒或中毒的怪，狀態會擴散|Wind spreads burn and poison.
閃電|Spark
劈中一隻怪，電流再跳到附近 2 隻。|Hits one foe and jumps to 2 more.
濕的怪被雷打＝感電（跳 3 隻，每隻 80% 傷害）|Bolt on wet foes = Shock (jumps to 3 for 80%).
雷網|Static
電網罩住範圍內的怪，麻痺 1.2 秒。|An electric net that stuns for 1.2s.
先用水再用雷，效果最好|Best after Water.
雷霆|Thunder
從天上落下 5 道閃電，隨機劈中場上的怪。|5 bolts strike random foes.
不用瞄準，場上怪多的時候最強|No aiming needed. Best against crowds.
回春|Renew
輔助|Support
主角回復 12% 血量，並獲得 10 點護盾。|Heals 12% HP and gives 10 shield.
血量快沒了再放，放在哪裡都可以|Save it for when HP is low.
荊棘|Thorns
長出荊棘困住怪（減速 40%），讓牠們中毒。|Thorns slow by 40% and poison foes.
火打到中毒的怪＝毒爆；風會把毒擴散|Fire on poisoned foes = Toxic Blast. Wind spreads poison.
樹靈|Treant
召喚樹靈幫忙打怪 12 秒，還會替主角回血。|Summons a treant for 12s that fights and heals you.
想撐久一點，就放樹靈|Use it to hold out longer.
史詩|Epic
凍住的怪被火打|Fire hits a frozen foe
傷害 x2，解除冰凍|x2 damage, ends freeze
濕的怪被火打|Fire hits a wet foe
傷害 x1.5|x1.5 damage
凍住的怪被土打|Earth hits a frozen foe
傷害 x2.5，解除冰凍|x2.5 damage, ends freeze
濕的怪被雷打|Bolt hits a wet foe
電流再跳 3 隻，各 80% 傷害|Jumps to 3 foes for 80%
中毒的怪被火打|Fire hits a poisoned foe
爆炸傷害周圍的怪|Explodes on nearby foes
燃燒或中毒的怪被風吹|Wind hits a burning or poisoned foe
狀態傳給旁邊的怪|Spreads the status
草原|Meadow
沙漠|Desert
雪原|Snowfield
火山|Volcano
Boss 蓄力：{}|Boss charging: {}
依序打出「{}」打斷牠！|Play {} to interrupt!
打出「{}」打斷牠！|Play {} to interrupt!
對了！下一個|Good! Next one
打斷！|BREAK!
咚！|BONK!
護盾擋住了！|Shield blocked it!
不是這張，要打「{}」|Wrong card! Play {}
牌對了，慢了一步！|Right card, a bit too late!
沒打斷！看紅框的牌|Missed! Play the red-framed card
通關！|VICTORY!
金幣 +{}|Gold +{}
{} 連|x{}
{}！{} 連|{}! x{}
五行大招！|ULTIMATE!
提早清場！金幣 +{}|Early clear! Gold +{}
點發亮的牌接連招，5 連放大招！|Tap glowing cards to combo. 5 in a row = ultimate!
場上沒有怪|No foes yet
{}系・{}　{} 階（{}）　威力 x{}　{}|{} · {}  Lv{} ({})  Power x{}  {}
提示：{}|Tip: {}
{}階|Lv{}
{} 階|Lv{}
放大招|Ultimate
手牌滿了，再來的牌會讓牌升階|Hand full: new cards upgrade old ones
下一張符咒|Next card
準備|Ready
{} +{}盾|{} +{} shield
自動 {}秒|Auto {}s
點我啟動|Tap to use
需要 {}|Need {}
遊戲暫停|Paused
已經拿到的獎勵和經驗都會保留|You keep all rewards and XP earned so far
繼續|Resume
離開本局|Leave battle
選一個主角，再按確定！|Pick a hero, then tap OK!
真的要離開？再按一次|Leave? Tap again
快轉 x{}|Speed x{}
自動 {}|Auto {}
自動 開|Auto on
自動 關|Auto off
開|On
關|Off
天罰！|JUDGMENT!
連殺 x{}|Streak x{}
橫掃千軍 x20！！|Rampage x20!!
無雙 x40！！！|Unstoppable x40!!!
魔法師・{}系爆發！|Mage: {} Burst!
召喚！|Summon!
護盾 {}|Shield {}
破盾！|Shield broken!
合成！{} 階|Merged! Lv{}
符片+1|Shard +1
攻擊上升|Attack up
符能＋手牌升級|Energy + card upgrade
獲得裝備！|Gear found!
掉到技能書！|Skill book!
金光暴擊！技能書 x3|Jackpot! Skill book x3
超級魔法書！！|SUPER SPELLBOOK!!
組合技：{}！|Skill combo: {}!
寶藏鼠出現了！快打牠！|A Treasure Rat! Get it!
要逃跑了！|It is running away!
寶藏 +{} 金幣！|Treasure +{} gold!
寶藏鼠逃走了⋯|The rat got away…
強化升級！|Level up!
升到 {} 階！|Card up! Lv{}
天象　{}|Weather: {}
詞綴　{}|Curse: {}
共鳴覺醒：{}超頻！|Resonance: {} overcharged!
怪潮來襲！|The horde is here!
狂熱時間！補牌加速|FRENZY! Cards rush in
超載！{} 階牌＋免費 +2 階|Overload! Lv{} card and a free +2
+2 階施放！|+2 level cast!
大 Boss 出現！|The boss appears!
中型 Boss！|Mini-boss!
試煉塔 第 {} 層|Tower Floor {}
試煉塔 {} 層{}|Tower F{} {}
每日挑戰 {}/{}{}|Daily {}/{}{}
元素箭|Elemental arrows
{}（共 {} 項）|{} ({} total)
{}　已進化：{}|{}  Evolved: {}
已滿級|Max level
{}加入戰鬥！|{} joins the fight!
擊敗 80 隻怪|Defeat 80 foes
擊敗 200 隻怪|Defeat 200 foes
總共撐過 20 波|Survive 20 waves in total
通關 1 關|Clear 1 stage
通關 2 關|Clear 2 stages
一口氣連殺 10 隻|Get a 10-kill streak
一口氣連殺 20 隻|Get a 20-kill streak
最常見的小怪，成群出現，血很少。|The most common foe. Comes in swarms, low HP.
一箭一隻，用範圍技能最划算。|One arrow each. Area skills work best.
會飛、速度快，血很少。|Flies fast, low HP.
別讓牠們靠近城牆，箭和雷都打得到。|Keep them off the wall. Arrows and bolts reach them.
又大又硬的甲蟲，走得慢，血很多。|A big tough beetle. Slow, lots of HP.
集中火力打同一隻，或用控制技拖住牠。|Focus one at a time, or hold it with control cards.
中型頭目貓妖，血厚、攻擊高。|A mini-boss with high HP and attack.
看到牠先開大招，再補單體技能。|Open with an ultimate, then finish it.
衝得非常快，血很少。|Very fast, low HP.
來不及瞄準，直接用範圍技清掉。|Clear them with area skills.
走得很慢，但血量非常多。|Very slow, huge HP.
用冰凍或眩暈拖住，慢慢磨。|Freeze or stun it and grind it down.
被打倒會分裂成 2 隻小甲蟲。|Splits into 2 beetles when defeated.
用範圍技能，分裂出來的一起收拾。|Use area skills to clear the babies too.
每 3 秒幫附近的怪補血。|Heals nearby foes every 3s.
優先打掉牠，不然怪群越打越多血。|Take it down first.
衝到城牆前自爆，一次造成大傷害。|Runs to the wall and explodes for big damage.
在牠靠近之前就打倒。|Defeat it before it gets close.
外面有一層護盾，大約是血量的九成。|Has a shield worth 90% of its HP.
眩暈或冰凍可以把護盾打破。|Stun or freeze breaks the shield.
每隔幾秒就隱形。|Turns invisible every few seconds.
隱形時箭和單體技打不到，範圍技可以。|Only area skills hit it while invisible.
停在遠處射主角，不會走近。|Stays back and shoots you.
射程夠遠的箭和技能才打得到牠。|Use long-range arrows and skills.
偶爾出現的金色老鼠，衝進來晃一下就掉頭逃跑，不會攻擊。|A golden rat that runs in, taunts you and flees. Never attacks.
牠一出現，主角的箭會優先射牠；被打會噴金幣，打倒有一大筆金幣，還可能掉技能書。用冰凍或暈眩把牠留住。|Your arrows target it first. It drops gold when hit, and a big pile when defeated. Freeze or stun it so it cannot flee.
堅不可摧，會砸掉你站的那半邊，血越少範圍越大。|Nearly unbreakable. Smashes your whole half of the wall.
沒被控制時只吃一半傷害，眩暈或冰凍時吃 1.5 倍，用控制牌破防。|Takes half damage normally, x1.5 when stunned or frozen.
把小怪叫到你沒守的那一側，或把大怪叫到你面前。|Calls swarms to the side you left, or a big one right at you.
先清掉另一側的小怪，再回來打牠。|Clear the far side first, then come back.
追著你連砸好幾下，血量低於一半就狂暴。|Chases you with several smashes. Berserk below half HP.
追砸時往同一邊一直跑；兩旁先落石時，忍住等它落地再跑。|When rings chase you, keep running one way. When both sides fall first, wait, then run.
圓圈滿了就扣血，快打！|Full ring = damage. Hit them!
大怪衝著你來了！|A big one is coming for you!
小怪從另一側來了！|Foes on the other side!
上一局沒過，這局守住了！|You held the wall this time!
比上一局多守住 {}% 的血|{}% more HP kept than last run
比上一局快 {} 秒|{} s faster than last run
比上一局多撐 {} 波|{} more waves than last run
下一關：{}，Boss 是{}|Next: {}. Boss: {}
返回|Back
關於與隱私|About & privacy
符咒守護者　版本 v{}|Talisman Guardian  v{}
我們收集什麼|What we collect
不登入也能玩：進度只存在你這台裝置的瀏覽器裡，我們收不到。|You can play without an account. Progress stays in your browser and never reaches us.
排行榜：只公開「綽號」和「通關關數」（試煉塔榜是「最高層數」）。綽號請不要放真名、電話、網址或帳號。綽號建好之後不能修改。|Ranking: only your nickname and stages cleared (or best tower floor) are public. Do not use your real name, phone, links or account in your nickname.
建立帳號：會存帳號名稱、加密後的密碼、加密後的救援碼，和你的遊戲進度。密碼與救援碼我們自己也看不到原文。|Account: we store the account name, a hashed password, a hashed rescue code and your game progress. We cannot read your password or rescue code.
識別碼：隨機字串，存在瀏覽器裡。一組讓排行榜認得你（每個帳號各一組），一組用來限制每台電腦最多建 2 個帳號。裡面沒有任何個人資料。|IDs: random strings kept in your browser. One lets the ranking recognise you (one per account), one limits each device to 2 accounts. They hold no personal data.
防止亂來：為了擋亂猜密碼和亂建帳號，伺服器會短時間記下連線位址的次數，最久一小時就自動消失。排行榜的檢舉只留下連線位址「單向轉換」後的代碼，看不出原本的位址，用來避免同一個網路重複檢舉。|Abuse protection: to block password guessing and mass sign-ups, the server briefly counts requests per IP address, for at most one hour. Ranking reports keep only a one-way hash of the address to prevent duplicate reports.
我們不收集什麼|What we do not collect
不收真名、電子郵件、電話、學校、班級、位置。|No real name, email, phone, school, class or location.
沒有廣告、沒有行為追蹤，也不會賣資料。|No ads, no behaviour tracking, and we never sell data.
字型、圖片、音樂都放在我們自己的網站上，不會向 Google 等其他公司載入東西。|Fonts, images and music are hosted on our own site. Nothing is loaded from Google or others.
網站由 Cloudflare 提供。它的流量統計只看頁面瀏覽與速度，依 Cloudflare 官方說明不收集訪客的個人資料；連線紀錄由該公司依其規定處理。|The site runs on Cloudflare. Its analytics only cover page views and speed and, according to Cloudflare, collect no personal data. Connection logs are handled under their own policy.
怎麼刪除|How to delete your data
有建帳號：到首頁的「帳號」，登入後按「刪除帳號」。雲端進度和排行榜上的綽號會一起刪掉。|With an account: open Account on the home screen, sign in and press Delete account. Cloud progress and your ranking nickname are removed too.
只在這台裝置玩：清除瀏覽器的網站資料，進度就沒了。進度很重要的話，請先登入帳號，進度會存在雲端。|Without an account: clear this site's data in your browser. Sign in first if you want to keep your progress.
內容來源與授權|Credits and licences
美術：用 AI（Google Gemini）生成，再由我們挑選整理。|Art: generated with AI (Google Gemini), then selected and edited by us.
背景音樂：用 AI（Google Lyria）生成。|Music: generated with AI (Google Lyria).
音效：一部分是我們自己合成的，一部分使用 CC0（公眾領域，可商用）的錄音：Kenney（kenney.nl）的 RPG Audio 與 Impact Sounds，以及 OpenGameArt.org 上 remaxim、supergamez2014、joaquinton、HaelDB 分享的音效包。謝謝他們。|Sound effects: partly our own, partly CC0 recordings from Kenney (kenney.nl, RPG Audio and Impact Sounds) and from remaxim, supergamez2014, joaquinton and HaelDB on OpenGameArt.org. Thank you!
遊戲引擎：Phaser 3（MIT 授權）。|Engine: Phaser 3 (MIT licence).
字型：Noto Sans TC（SIL Open Font License 1.1）。|Font: Noto Sans TC (SIL Open Font License 1.1).
遇到問題|Need help?
請先告訴你的老師，或到 hunglun.com 找我們。回報時請附上上面的版本號。|Contact us at hunglun.com and include the version number above.
出了點問題，等一下再試|Something went wrong. Try again later.
帳號|Account
有帳號，進度就存在雲端，換電腦也能接著玩。|With an account your progress is saved in the cloud and works on any device.
不登入也可以玩，進度只存在這台電腦。|You can play without one. Progress then stays on this device.
建立新帳號|Create account
我有帳號，登入|I have an account
忘記密碼|Forgot password
處理中…|Working…
帳號（英文字母或數字，3～16 個字）|Account (3 to 16 letters or digits)
密碼（至少 4 個字）|Password (4+ characters)
再打一次密碼|Repeat password
新帳號從第 1 關開始。不用填真名或 email，建好後不能改名，每台電腦最多建 2 個帳號。|A new account starts from stage 1. No real name or email needed. Names cannot be changed. Max 2 accounts per device.
建立帳號|Create account
帳號建立好了！|Account created!
請把下面這組「救援碼」抄在聯絡簿或拍照存起來。|Write down this rescue code or take a photo of it.
忘記密碼時，要用它才能重設。|You need it to reset a forgotten password.
這組碼只會出現這一次。|It is shown only once.
我抄好了|I saved it
從哪裡開始？|Where to start?
從頭開始|Start fresh
從 Lv1、第 1 關開始。沒登入時的進度會留著，登出就會回來。|Level 1, stage 1. Your progress without an account is kept and comes back when you sign out.
搬進原本的進度|Move in my progress
沒登入時玩到 Lv{}，等級和裝備整份搬進這個帳號。|Your Lv{} progress and gear from playing without an account move into this account.
登入後會換成這個帳號的進度。|You will switch to this account's progress.
進度已經搬進這個帳號|Your progress was moved into this account
從第 1 關開始|Starting from stage 1
帳號建好了，但是{}|Account created, but: {}
密碼|Password
登入|Sign in
救援碼（例：K7QM-3PXA-9TRE）|Rescue code (e.g. K7QM-3PXA-9TRE)
新密碼（至少 4 個字）|New password (4+ characters)
用救援碼重設密碼|Reset with rescue code
救援碼是建立帳號時抄下來的那組。真的找不到，請找老師幫忙重設。|The rescue code was shown when you created the account. If you lost it, contact us at hunglun.com.
重設密碼並登入|Reset and sign in
我的帳號|My account
帳號 {}|Account {}
雲端存檔：開啟|Cloud save: on
每打完一局、升級之後都會自動存到雲端。|Saved after every battle and upgrade.
同步中…|Syncing…
已同步|Synced
立刻同步|Sync now
登出|Sign out
刪除帳號|Delete account
輸入密碼確認|Enter password to confirm
確定刪除帳號|Yes, delete it
帳號已刪除。現在是沒登入時的進度|Account deleted. This is your progress without an account.
這個帳號的等級、裝備和雲端存檔會一起刪掉，不能復原。|This account's level, gear and cloud save are all deleted. This cannot be undone.
沒登入時玩的進度不受影響。|Progress made without an account is not affected.
已領取|Claimed
領到金幣 {}！|Got {} gold!
領取 {}|Claim {}
金幣 {}|{} gold
成就 {} / {}|Achievements {} / {}
學習成就|Learning
守護成就|Guardian
在整個戰場遊走，吸住怪並持續傷害|Roams the field, pulling foes in and hurting them
從天上劈下好幾道雷|Strikes several foes from the sky
砸下冰柱，凍住一整片怪|Drops ice and freezes a whole area
落下火球，小範圍爆炸|Drops exploding fireballs
長出荊棘，讓怪變慢、中毒|Grows thorns that slow and poison
砸下巨石，擊退並暈眩|Drops a boulder: knockback and stun
每 18 秒降下天雷，全場所有怪同時挨一記重雷並暈眩|Every 18s heavy lightning hits and stuns every foe
攻擊力|Attack
最大血量|Max HP
經驗獲得|XP gain
技能傷害|Skill damage
技能冷卻縮短|Skill cooldown
無名勇者|Nameless Hero
背包|Bag
戰力 {}|Power {}
戰力 +{}|Power +{}
關閉|Close
物品|Items
技能 {}/{}|Skills {}/{}
點一下看說明，點兩下使用|Tap for details, double-tap to use
綠框＝帶進戰鬥，點兩下裝備或卸下|Green = equipped. Double-tap to equip or remove
這種書用完了|No more of these books
這種書用完了。|No more of these books.
{}已經是最高等級|{} is already max level
{} 升到 Lv{}|{} is now Lv{}
學會了{}|Learned {}
學會了超級技能：天罰！|Learned the super skill: Judgment!
沒有超級魔法書|No Super Spellbook
天罰固定帶著，不用裝備|Judgment is always active
技能欄已滿，先卸下一個|Skill slots full. Remove one first
{} 卸下|{} removed
{} 已裝備|{} equipped
{}欄還是空的|{} slot is empty
{}欄是空的|{} slot is empty
已經強化到最高|Already at max
金幣不夠，強化要 {}|Not enough gold. You need {}
{} 強化成功 {}|{} upgraded {}
{} 強化成功|{} upgraded
組合技（兩個技能都帶進戰鬥就自動發動）|Skill combos (equip both skills to activate)
還要帶：{}|Also equip: {}
{}（空）|{} (empty)
打倒中型或大型 Boss 會掉裝備，掉到會自動穿上。|Bosses drop gear. It is equipped automatically.
點兩下強化一次（花金幣，一定成功）|Double-tap to upgrade once (costs gold, never fails)
金幣|Gold
持有 {}|You have {}
用來強化裝備、把技能書轉換成別種。|Upgrades gear and converts skill books.
超級魔法書|Super Spellbook
學會超強技能「天罰」：每 18 秒全場落雷並暈眩，不佔技能欄。|Teaches Judgment: every 18s lightning stuns the whole field. Uses no slot.
已學會天罰 Lv{}，再用一本升 1 級|Judgment Lv{}. Use another for +1 level
點兩下使用|Double-tap to use
{}書 x{}|{} Book x{}
{}書　x{}|{} Book  x{}
{}系技能：{}。|{} skill: {}.
你的{}目前 Lv{}，用 1 本升到 Lv{}|Your {} is Lv{}. One book raises it to Lv{}
還沒學會，用 1 本就學會{}|Not learned yet. One book teaches {}
{}（配{}）|{} (with {})
{}。傷害 +{}%|{}. Damage +{}%
組合技：{}|Skill combo: {}
超級技能，一直帶著|Super skill, always active
帶進戰鬥中（點兩下卸下）|Equipped (double-tap to remove)
沒帶進戰鬥（點兩下帶上）|Not equipped (double-tap to equip)
+99 已滿|+99 max
強化到 {}：{} +{}（一定成功，不會壞）|Upgrade to {}: {} +{} (never fails)
強化　{} 金幣|Upgrade  {} gold
（超級技能，不佔技能欄）|(super skill, uses no slot)
（裝備中）|(equipped)
再升到 Lv{} 會進化成「{}」，招式變更大|At Lv{} it evolves into {}
卸下|Remove
裝備|Equip
把「{}書」換成哪一種？（每本 {} 金幣）|Convert the {} Book into which one? ({} gold each)
{}書 → {}書|{} Book → {} Book
取消|Cancel
使用 1 本：{} 從 Lv{} 升到 Lv{}，傷害 +{}% → +{}%（最高 {}）|Use 1: {} Lv{} to Lv{}, damage +{}% → +{}% (max {})
使用 1 本：學會{}，學會後到「技能」分頁把它帶進戰鬥|Use 1: learn {}, then equip it in the Skills tab
使用書升級|Use to level up
使用書學習|Use to learn
轉換成別種|Convert
打怪、通關會得到。用來強化裝備（點左邊的裝備格），或把技能書轉換成別種。|Earned in battle. Use it to upgrade gear or convert skill books.
使用 1 本讓「天罰」升到 Lv{}|Use 1 to raise Judgment to Lv{}
使用 1 本學會超強技能「天罰」：每 18 秒降下天雷，全場所有怪同時挨一記重雷並暈眩，不佔技能欄|Use 1 to learn Judgment: every 18s heavy lightning hits and stuns every foe. Uses no slot
全屬性，極稀有。{}|All elements, very rare. {}
使用書升級天罰|Use to level up Judgment
使用書學習天罰|Use to learn Judgment
點上面任何一格，這裡會出現詳情與操作。|Tap any slot above to see details here.
略過引導|Skip tutorial
符咒牌會定時守城，看下面的倒數條|New cards arrive automatically. Watch the bar below
▼ 點一下下面的符咒牌，就會施放|▼ Tap a card below to cast it
打中了！|Nice hit!
三張一樣的牌會自動合成，階數越高越強|3 matching cards merge into a stronger one
點「發亮」的牌可以接連招，越接越痛，連 5 張放大招！|Tap GLOWING cards to combo. Each hit is stronger, and 5 in a row unleashes an ultimate!
擊敗怪會升級，升級時選一個強化，選的會永遠留著|Defeat foes to level up. Upgrades you pick are kept forever
第 {} 關起出現|Appears from stage {}
打到第 {} 關就會認識牠|Reach stage {} to meet it
怎麼打：{}|How to beat it: {}
怪物圖鑑　已認識 {} / {}|Monsters  {} / {} met
{}系|{}
{}色牌　{}|{} card  {}
圖鑑|Guide
符咒牌|Cards
怪物|Monsters
元素反應：先上狀態，再用對的元素打，傷害更高|Reactions: apply a status, then hit with the right element
狀態來源：水弄濕、火燃燒、木中毒、水冰凍。每個反應用完狀態就消失，所以要換招。|Water soaks or freezes, Fire burns, Wood poisons. A reaction uses up the status, so mix your cards.
{}之後|After {}
六種元素 x 每種 3 張牌|6 elements x 3 cards each
每張牌有 1~10 階：手牌最多 5 張，滿了之後的補給，會讓最低階的牌升一階；湊三張一樣的也會合成升階。階數越高威力越大（10 階是 1 階的 12.5 倍）。手牌點一下就會自動施放在最划算的位置。|Cards go from Lv1 to Lv10. Your hand holds 5. When it is full, new supply upgrades your lowest card. 3 matching cards merge. Lv10 is 12.5 times as strong as Lv1. Tap a card and it aims itself.
{}（第 {} 關開放）|{} (opens at stage {})
{} 點|{} pts
滿|Max
打 Boss 掉|Boss drop
+99 滿|+99 max
強化 {}|Upgrade {}
攻擊速度|Attack speed
經驗加成|XP bonus
可用點數 {}|Points left: {}
人物 Lv{}　每升 1 級 +{} 點（共 {} 點）|Hero Lv{}  +{} pts per level ({} total)
沒有可以變強的了，去打幾場|Nothing to upgrade. Go fight!
一鍵變強|Auto upgrade
點數平均分配，金幣用來強化裝備。想自己配，先把上面的自動變強關掉。|Spreads points evenly and spends gold on gear. Turn off auto upgrade above to do it yourself.
✓ 每局結束自動變強|✓ Auto upgrade after every run
自動變強：關|Auto upgrade: off
自動變強！|Upgraded!
戰力 {} → {}|Power {} → {}
換主角|Change hero
能力（點數）|Stats (points)
全部洗掉重配（免費）|Reset points (free)
裝備（金幣強化，一定成功，最高 +99）|Gear (gold, never fails, max +99)
進階：詳細數值、永久強化清單（可以不看）|Advanced: full stats and permanent upgrades
局內升級選過的永久強化|Permanent upgrades you have picked
第 {} 關|Stage {}
取一個遊戲綽號|Pick a nickname
遊戲綽號|Nickname
修改（剩 {} 次）|Edit ({} left)
請先打綽號|Type a nickname first
確定|OK
跟現在的綽號一樣|Same as your current nickname
再按一次|Press again
要改成「{}」，之後只剩 {} 次可改|Change to {}? {} changes left after this
綽號已經改了 {} 次，不能再改|Nickname changed {} times. No more changes
選關|Stages
變強|Upgrade
任務|Quests
成就|Awards
試煉塔|Tower
排行|Ranking
符咒守護者|Talisman Guardian
施放符咒，守住村子的大門|Cast talismans. Hold the village gate.
難度|Difficulty
金幣 x{}|Gold x{}
不用答題，符咒守城（進度與排行榜另算）|Cards arrive automatically. Just play!
開始守護|Play
第 {} 關　{}　Boss：{}|Stage {1} · {3}
守衛將軍、召喚領主|Stone General & Swarm Lord
召喚領主、狂戰將|Swarm Lord & Berserker
狂戰將、守衛將軍|Berserker & Stone General
每日挑戰：{}（已領獎）|Daily: {} (done)
每日挑戰：{}|Daily: {}
本週 {}/3 天　{}|{}/3 days · {}
已經有帳號？按這裡登入|Have an account? Sign in
聲音|Sound
{}　{}/秒|{}  {}/s
怪物掉的符片換成金幣 +{}|Shards converted to gold +{}
獲得　{}{}|Got {}{}
　已經到安定值，換成 {} 金幣| (converted to {} gold)
　新裝備！| (new!)
　升到 {}| (now {})
試煉塔：到達第 {} 層|Tower: floor {}
每日挑戰通關！|Daily cleared!
每日挑戰：撐到第 {} 波|Daily: reached wave {}
第 {} 關通關！|Stage {} cleared!
第 {} 關：撐到第 {} 波|Stage {}: wave {}
新紀錄！最高第 {} 層|New record! Floor {}
最高紀錄第 {} 層|Best: floor {}
今日挑戰完成|Today's challenge done
{} 關全破！恭喜你|All {} stages cleared! Congratulations!
新關卡解鎖！|New stage unlocked!
再次通關|Cleared again
新紀錄！|New record!
{}難度：金幣 x{}　首次通關獎金 +{}|{}: gold x{}, first clear bonus +{}
{}難度：金幣 x{}|{}: gold x{}
星級寶箱　金幣 +{}|Star chest: gold +{}
過關時剩 {}% 的血，剩 {}% 以上就有 {} 顆星|Won with {}% HP. Finish with {}%+ for {} stars
過關時剩 {}% 的血，{}% 以上就是 3 顆星|Won with {}% HP. {}%+ earns 3 stars
金幣 +|Gold +
本局金幣 +|Gold this run +
難度與裝備加成 +{}|Difficulty and gear bonus +{}
守城|Defense
金幣來源|Where the gold came from
守住 {} 波 +{}|{} waves +{}
打倒 Boss +{}|Boss +{}
答對 {} 題 +{}|{} correct +{}
守城 +{}|Defense +{}
通關 +{}|Clear +{}
寶藏與提早清場 +{}|Treasure and early clears +{}
下一次怪會輕一點打，再試試看！|Monsters will hit a little softer next time. Try again!
一箭一隻，擠在一起時點火符最划算。|One arrow each. Use Fire when they bunch up.
點雷符劈牠，或用冰符拖住牠。|Zap it with Thunder, or hold it with Ice.
點冰符凍住，再點雷符最痛。|Freeze it with Ice, then hit it with Thunder.
分裂後點火符，一次收拾。|Use Fire after it splits to clear them all.
點冰符凍住牠，再打就破盾。|Freeze it with Ice and the next hit breaks the shield.
隱形時打不到，等牠現身再點符咒。|You cannot hit it while invisible. Wait until it shows up.
點冰符凍住牠，牠就不能射你。|Freeze it with Ice and it cannot shoot you.
不用答題，點符咒、選升級就好|No quiz. Just tap charms and pick upgrades
，下次會再考|, they will come back
看這局的詳細數字|Show the numbers
每日挑戰：今天的獎勵已經領過了|Daily: reward already claimed today
每日挑戰獎勵　金幣 +{}（本週 {}/{} 天）|Daily reward: gold +{} ({}/{} days this week)
每日挑戰：這次沒通關，再試一次就能領獎勵|Daily: not cleared yet. Try again for the reward
本週大獎！金幣 +{}|Weekly prize! Gold +{}
掉到幸運寶袋！金幣 +{}|Lucky bag! Gold +{}
試煉塔里程碑：第一次爬過第 {} 層，送技能書 {} 本|Tower milestone: floor {}, {} skill book(s)
獲得技能書　{}（到「背包」使用）|Skill books: {} (use them in Bag)
擊敗 {} 隻　最高連殺 {}　用時 {} 分 {} 秒|{} kills · best streak {} · {}m {}s
擊敗 {} 隻　用時 {} 分 {} 秒|{} kills · {}m {}s
五行大招 {} 次　最高 {} 連（點發亮的牌，接滿 5 張就放大招）|Ultimates {} · best combo x{} (tap glowing cards, 5 in a row = ultimate)
五行大招 {} 次　最高 {} 連|Ultimates {} · best combo x{}
打斷 Boss 蓄力 {} 次　被打中 {} 次（亮紅光的牌可以打斷）|Interrupts {} · hits taken {} (cards glowing red interrupt)
打斷 Boss 蓄力 {} 次　被打中 {} 次|Interrupts {} · hits taken {}
各來源傷害|Damage by source
現在有金幣 {}，可以去變強|You have {} gold to spend
去變強|Upgrade
挑戰第 {} 關|Next: stage {}
再爬一次試煉塔|Climb again
再玩一次每日挑戰|Replay daily
再打這一關|Replay stage
再玩一次|Try again
這個瀏覽器存不了圖|This browser cannot save images
分享戰績|Share result
回首頁|Home
首頁|Home
火箭|Fire arrow
水箭|Water arrow
雷箭|Bolt arrow
木箭|Wood arrow
生存|Survival
答題|Supply
主角|Hero
自動技能|Auto skill
技能分支|Skill branch
進化！{}|Evolved! {}
已有 {} 層|{} stacks
{}　已有 {} 層|{}  {} stacks
本局超載：{}|Run boost: {}
選一個強化|Pick an upgrade
重抽（剩 {} 次）|Reroll ({} left)
第 {} 天|Day {}
每日任務|Daily quests
連續簽到|Login streak
簽到成功，金幣 +{}|Checked in! Gold +{}
今天已簽到（連續 {} 天）|Checked in today ({}-day streak)
簽到領 {} 金幣|Check in: {} gold
每天簽一次，連續越久越多，第 7 天有大獎。斷一天就從第 1 天重來。|Check in daily for bigger rewards. Big prize on day 7. Miss a day and it restarts.
今天的任務|Today's quests
{} / {}　獎勵 {} 金幣|{} / {} · {} gold
已領|Claimed
任務完成，金幣 +{}（三個都完成，多送一份）|Quest done! Gold +{} (all three done, bonus included)
任務完成，金幣 +{}|Quest done! Gold +{}
領取|Claim
進行中|In progress
三個任務都領完，再多送 {} 金幣。每天凌晨換新任務，進度跨局累計，每日挑戰也算。|Finish all three for {} bonus gold. New quests every midnight. Daily challenge counts.
髒話或不雅的綽號|Offensive nickname
有電話、網址或帳號|Contains phone, link or account
其他不適合的綽號|Other
完全娛樂模式的榜，依「已通關關數」排名，同分先到的在前面。要先取一個綽號才會上榜。|Ranked by stages cleared. Ties go to whoever got there first. You need a nickname to appear.
試煉塔的榜，依「最高到達層數」排名，同分先到的在前面。要先取一個綽號才會上榜。|Ranked by best tower floor. Ties go to whoever got there first. You need a nickname to appear.
（你）|(you)
第 {} 層|Floor {}
層|F
檢舉|Report
排行榜　前 50 名|Ranking  Top 50
完全娛樂榜|Stages
試煉塔榜|Tower
載入中…|Loading…
連不上排行榜，晚點再試|Cannot reach the ranking. Try later
還沒有人上榜，你可能是第一個！|Nobody here yet. You could be the first!
檢舉「{}」|Report {}
請選一個原因。請不要亂檢舉：被判定不實的檢舉會被記警告，累積 2 次就不能再檢舉。|Pick a reason. False reports earn a warning, and 2 warnings disable reporting.
送出中…|Sending…
謝謝你，這個綽號已經先隱藏，等大人複查|Thank you. The nickname is hidden until we review it
已收到你的檢舉，需要多位玩家一起檢舉才會處理|Report received. Several reports are needed before action is taken
送出失敗，晚點再試|Could not send. Try later
試煉塔第 {} 層|Tower Floor {}
每日挑戰|Daily Challenge
第 {} 關 通關|Stage {} Clear
第 {} 關 第 {} 波|Stage {} Wave {}
第 {} 波|Wave {}
{}・{}難度|{} · {}
{}　{}・{}難度|{}  {} · {}
擊敗|Kills
最高連招|Best combo
打斷 Boss|Interrupts
你過得了這關嗎？|Can you beat this stage?
換你來守看看|Your turn to hold the gate
分享完成|Shared
戰績圖已經存到下載資料夾|Image saved to Downloads
射箭|Shoot
打中怪|Hit
擊倒怪|Kill
主角受傷|Hurt
回血|Heal
火系|Fire
水系|Water
土系|Earth
風系|Wind
雷系|Bolt
木系|Wood
合成|Merge
元素反應|Reaction
升級|Level up
答對|Supply
答錯|Error
新一波|New wave
Boss 出現|Boss
按鈕|Button
畫面震動：開（按一下關閉）|Screen shake: on (tap to turn off)
畫面震動：關（按一下打開）|Screen shake: off (tap to turn on)
目前：全部靜音（按一下打開）|Muted (tap to unmute)
目前：有聲音（按一下靜音）|Sound on (tap to mute)
聲音與畫面|Settings
背景音樂|Music
覺得太吵就往左拉。|Drag left to lower it.
音效|Sound effects
放開滑桿會響一聲打中的聲音。|Release the slider to hear a sample.
畫面|Display
逐一試聽|Sound test
按下去會響一次。哪個聽起來怪，告訴我它的名字就好。|Tap to hear each sound.
未開放|Locked
到第 {} 波|Wave {}
挑戰|Play
選擇關卡（完全娛樂模式）|Choose a stage
目前選的第 {} 關：{}，Boss {}|Stage {}: {}, Boss {}
◀ 前 20 關|◀ Prev
後 20 關 ▶|Next ▶
帳號要 3～16 個英文字母、數字或底線|Account must be 3 to 16 letters, digits or underscores
密碼至少 4 個字|Password needs at least 4 characters
這個帳號已經有人用了，換一個|That account name is taken
這台電腦最多只能建 2 個帳號，請用已經建好的帳號登入|Max 2 accounts per device. Please sign in with an existing one
帳號或密碼不對|Wrong account or password
試太多次了，等 10 分鐘再試|Too many tries. Wait 10 minutes
連不上網路，等一下再試|No connection. Try again later
連不上網路，晚點再試|No connection. Try again later
登入過期了，請重新登入|Session expired. Please sign in again
兩次密碼不一樣|Passwords do not match
存檔太大，傳不上去|Save file too large to upload
存檔格式不對|Invalid save file
伺服器忙不過來，等一下再試|Server is busy. Try again later
資料格式不對|Invalid data
已載入雲端進度|Cloud progress loaded
這台電腦的進度比較多，已存到雲端|This device was further ahead. Saved to the cloud
已把這台電腦的進度存到雲端|This device's progress was saved to the cloud
要通關 3 關、而且帳號建立滿 1 天，才能檢舉|Clear 3 stages and have a day-old account to report
今天的檢舉次數用完了（一天 3 次）|No reports left today (3 per day)
你已經檢舉過這位了|You already reported this player
不能檢舉自己|You cannot report yourself
這位已經不在榜上了|This player is no longer listed
你之前的檢舉被判定不實，暫時不能檢舉|Reporting is disabled because of earlier false reports
這個綽號已經有人看過，沒有問題|This nickname was reviewed and is fine
操作太快了，等一下再試|Too fast. Try again in a moment
綽號不能用，換一個才能上榜|This nickname is not allowed. Pick another to appear
這個帳號不能上榜|This account cannot be ranked
{}！|{}!
天罰升到 Lv{}|Judgment is now Lv{}
超級魔法書 x{}|Super Spellbook x{}
超級魔法書　x{}|Super Spellbook  x{}
符咒守護者戰績.jpg|talisman-guardian.jpg
通關|Clear
進|★
自動|Auto
神通|Powers
補給|Supply
新　{}|New  {}
進階　{}|Lv 2  {}
圓滿　{}|MAX  {}
好搭檔：{}|Synergy: {}
永久　{} +1|Forever: {} +1
永久升級 +1|Permanent upgrade +1
選一種神通|Choose a power
只在這一關有效，同一種拿三次就圓滿|This stage only. Take 3 of a kind to max
{}　圓滿！|{} MAX!
下一種神通|Next power
初學|Novice
進階|Adept
圓滿|MAX
連招|Combo
掃怪|Area
護身|Defense
分身符|Echo
大字符|Giant Script
生生不息|Endless Hand
引雷訣|Thunder Call
五行歸一|Unity
萬箭齊發|Arrow Storm
彈射箭|Ricochet
爆爆妖|Pop Goes the Foe
御劍術|Flying Blades
天降隕石|Meteor
斬妖令|Executioner
寒霜印|Frostmark
護城罡氣|Aegis
吸血符|Bloodleaf
獵王|Kingslayer
仙丹|Elixir
每張符咒再放一次，威力一半|Every card casts again at half power
再放的那次也是全力|The repeat cast is full power
再放兩次，一牌變三牌|Casts twice more. One card, three spells
符咒範圍加大三成|Card area +30%
符咒範圍加大六成|Card area +60%
符咒範圍變成兩倍|Card area doubled
每出 5 張牌，補一張|Draw 1 for every 5 cards played
每出 4 張牌，補一張|Draw 1 for every 4 cards played
每出 3 張牌就補一張|Draw 1 for every 3 cards played
連招接上就劈 2 道雷|Each combo link calls 2 bolts
連招接上就劈 4 道雷|Each combo link calls 4 bolts
連招接上就劈 7 道雷|Each combo link calls 7 bolts
五行大招威力 x1.6|Ultimate power x1.6
五行大招威力 x2.2|Ultimate power x2.2
只要四連就放大招|Ultimate fires at 4 links
每射 5 次，落下 8 支箭|Every 5 shots, 8 arrows rain down
每射 5 次，落下 14 支箭|Every 5 shots, 14 arrows rain down
每射 4 次，落下 24 支箭|Every 4 shots, 24 arrows rain down
箭會再彈到 1 隻怪|Arrows bounce to 1 more foe
箭會再彈到 2 隻怪|Arrows bounce to 2 more foes
箭會再彈到 4 隻怪|Arrows bounce to 4 more foes
小怪倒下會爆炸|Small foes explode when beaten
爆炸威力更大|Bigger explosions
爆炸會一路連環炸|Explosions chain on and on
每 4 秒飛出 3 把劍|3 flying swords every 4s
每 4 秒飛出 5 把劍|5 flying swords every 4s
每 4 秒飛出 9 把劍|9 flying swords every 4s
每 7 秒砸下一顆隕石|A meteor every 7s
每 5 秒砸下一顆隕石|A meteor every 5s
每 5 秒砸下三顆隕石|3 meteors every 5s
小怪剩一成血就倒下|Small foes fall at 10% HP
小怪剩三成血就倒下|Small foes fall at 30% HP
被打到的怪走慢一點|Hit foes move 25% slower
被打到的怪慢四成|Hit foes move 40% slower
走慢的怪多痛三成|Slowed foes take +30% damage
每 9 秒長出護盾|Gain a shield every 9s
每 7 秒長出更厚的護盾|Gain a thicker shield every 7s
每 5 秒長盾，順便推開怪|Shield every 5s, and push foes back
每打倒 12 隻回一次血|Heal once per 12 foes beaten
每打倒 8 隻回一次血|Heal once per 8 foes beaten
每打倒 5 隻回一次血|Heal once per 5 foes beaten
打大怪和 Boss 多兩成|+20% damage to big foes and bosses
打大怪和 Boss 多四成|+40% damage to big foes and bosses
打大怪和 Boss 多七成|+70% damage to big foes and bosses
立刻回復四成血|Heal 40% now
冰爆|Ice Blast
爆炸會凍住旁邊的怪|Explosions freeze nearby foes
雙重引雷|Double Thunder
引雷訣多劈一倍的雷|Thunder Call strikes twice the bolts
劍斬|Blade Verdict
飛劍傷害變兩倍|Flying swords deal double damage
滅世|Cataclysm
隕石範圍加大六成|Meteor area +60%
血盾|Blood Shield
滿血時，回血變成護盾|At full HP, healing becomes shield
箭海|Sea of Arrows
落下的箭多一半|50% more falling arrows
周而復始|Full Circle
放完大招補 2 張牌|Draw 2 after an ultimate
重複的裝備 {} 件換成金幣 +{}|{} duplicate items sold for +{} gold
神通：每關約 12 次三選一，出關歸零，每次都能換一種打法|Powers: about 12 choices per stage, reset every run
好搭檔：兩種都有，多一個效果|Synergies: own both for a bonus
打倒怪會出現「神通」三選一，同一種拿三次最強|Beat foes to choose Powers. Take one three times to max it
弓箭手|Archer
最好上手|Easiest
射箭又快又準|Fast, accurate arrows
自己會清掉靠近的怪|Clears nearby enemies alone
連招高手|Combo master
符咒威力 +25%，普攻較慢|Cards deal +25%, slower attacks
連招每接上一次，多射一顆大法球|Every combo link fires a big orb
靈獸擋怪|Spirit beasts
每出一張牌，叫出一隻靈獸|Every card calls a spirit beast
靈獸會攻擊，還會拖慢身邊的怪|Beasts attack and slow enemies nearby
注音符號的發音：教育部《國語注音符號手冊》真人發音，採創用 CC 姓名標示 4.0 授權（我們只剪掉前後空白並調整音量）。題目唸的句子是電腦語音，事先錄好放在我們網站上，遊玩時不會連到別的公司。|Zhuyin pronunciation: recorded speech from the Ministry of Education (Taiwan) Zhuyin handbook, licensed CC BY 4.0 (we only trimmed silence and adjusted volume). Question sentences are computer speech recorded in advance and hosted on our site, so nothing is loaded from other companies while you play.
綠色才對。{}|The green one is right. {}
正解是綠色那個，看懂了再按|The green one is right. Tap when ready
去選神通|Choose a power
選主角|Pick your hero
這一局誰上場？|Pick your hero
鴻綸科技製作。施放符咒、答題變強，守住村子的大門。|Made by Hunglun Technology. Cast cards, grow stronger and hold the village gate.
改版：每一關的神通都從零開始，等級和裝備照舊累積。你以前的永久強化和技能書，已經換成 {} 金幣。{}|New rules: powers now start fresh every stage, while levels and gear still carry over. Your old boosts and skill books were turned into {} gold. {}
爬塔高手|Tower climber
試煉塔到過第 30 層|Reach floor 30 of the Trial Tower
每次多射 1 發|Shoot 1 more each time
每次多射 2 發|Shoot 2 more each time
變成一發射穿整排的大箭|One huge shot through the whole row
每 7 秒一道龍捲風捲住怪|A tornado traps foes every 7s
龍捲風更大、更痛|Bigger, stronger tornado
一次兩道，來回交叉掃|Two tornadoes sweep back and forth
每 5 秒劈 3 道落雷|3 lightning bolts every 5s
每 5 秒劈 6 道落雷|6 lightning bolts every 5s
落雷還會跳到旁邊的怪|Bolts also jump to nearby foes
每 8 秒砸冰柱，凍住怪|Ice pillars freeze foes every 8s
冰柱範圍加大五成|Ice pillars hit a 50% wider area
落地後留下一片冰原|Leaves a field of ice behind
每 10 秒長出荊棘拖慢怪|Thorns slow foes every 10s
荊棘範圍加大五成|Thorns cover a 50% wider area
荊棘長出來還會回血|Growing thorns also heal you
每 11 秒砸巨岩，擊退怪|A boulder knocks foes back every 11s
砸得更快，還會砸暈怪|Faster boulders that also stun
普攻|Basic attack
法術|Spells
龍捲風著火，傷害多五成|Burning tornado, 50% more damage
龍捲風裡不停劈雷|Lightning keeps striking inside
冰柱之後馬上落兩顆火球|Two fireballs follow the ice
巨岩落地放出閃電|Boulders burst into lightning
荊棘又毒又燒，多痛四成|Thorns poison and burn, 40% stronger
虎力丹|Tiger pill
這一關攻擊多 8%|8% more attack this stage
金剛丹|Iron pill
立刻得到三成血的護盾|Gain a shield worth 30% health
其他神通|Other powers
牠一出現，主角的箭會優先射牠；被打會噴金幣，打倒有一大筆金幣，還可能掉裝備。用冰凍或暈眩把牠留住。|Your hero aims at it first. It drops gold when hit, a big pile when beaten, and sometimes gear. Freeze or stun it to stop it from running.
開局三神通|Three powers to start
一開始就能選 3 次神通|Pick 3 powers right at the start
神通傷害提高|More power damage
神通更快再放一次（最多快 50%）|Powers recharge faster (up to 50%)
丹藥　吃兩份|Pill, double dose
丹藥|Pill
讓神通更強|Makes your powers stronger
神通間隔縮短|Faster powers
強化到 {}：{}（一定成功，不會壞）|Upgrade to {}: {} (never fails)
點一下看說明，點兩下強化一次|Tap for details, double-tap to upgrade
進階：詳細數值（可以不看）|Advanced: all the numbers (optional)
試煉塔里程碑：第一次爬過第 {} 層，送裝備 {} 件|Tower milestone: first time past floor {}, {} gear earned
升到 Lv{}，點數 +{}|Level {}! +{} points
好搭檔 {}：{}|Bond {}: {}
神通：每關約 12 次三選一，最多帶 {} 種，出關歸零|Powers: about 12 picks a stage, up to {} kinds, reset after each stage
中箭的怪走慢一點|Arrows slow enemies a little
中箭的怪慢四成|Arrows slow enemies by 40%
箭的暴擊率多 {}%|+{}% arrow crit chance
百步穿楊|Bullseye
箭的暴擊傷害多五成|Arrow crits deal 50% more damage
火狐|Fire Fox
小火狐|Fire Kit
烈焰狐|Blaze Fox
九尾火神狐|Nine-Tail Fox God
噴火燒前面一排怪|Breathes fire on a group of foes
長大了，火噴得更遠|Bigger, and its fire reaches farther
九條尾巴，燒遍大片怪|Nine tails that burn a huge area
水龜|Water Turtle
小水龜|Turtle Hatchling
鐵甲水龜|Spiked Turtle
玄武神龜|Fortress Turtle God
擋在前面拖慢怪|Stands in front and slows foes
長大了，怪更走不動|Bigger, and slows foes even more
像一座城，怪幾乎停住|A living castle. Foes barely move
靈鹿|Forest Deer
小靈鹿|Little Fawn
森林靈鹿|Woodland Stag
百花神鹿|Blossom Deer God
每 5 秒幫你回血|Heals you every 5 seconds
長大了，回更多血|Bigger, and heals more
回很多血，還長出護盾|Big heals, plus a shield
雷虎|Thunder Tiger
小雷虎|Thunder Cub
閃電虎|Lightning Tiger
雷霆神虎|Storm Tiger God
專門撲咬最硬的怪|Pounces on the toughest foe
長大了，咬得更痛|Bigger, with a harder bite
每次撲咬都放出閃電|Every pounce sparks lightning
風鷹|Wind Eagle
小風鷹|Windy Chick
疾風鷹|Gale Eagle
天空神鷹|Sky Eagle God
搧風把怪吹回去|Its wings blow foes back
長大了，吹得更遠|Bigger, and blows foes farther
一搧就吹退整片怪|One flap pushes back a whole crowd
石熊|Stone Bear
小石熊|Pebble Cub
岩甲熊|Rockplate Bear
山岳神熊|Mountain Bear God
重踏地面，震暈怪|Stomps the ground and stuns foes
長大了，震得更廣|Bigger, with a wider stomp
山搖地動，震暈一大片|An earthquake that stuns a crowd
每一箭更痛 +50%|Arrows hit harder +50%
射箭更快 +40%|Shoot faster +40%
法力|Magic Power
符咒和法術更痛|Charms and spells hit harder
快念咒|Quick Cast
符咒和法術更快好|Charms and spells recharge faster
獸力|Beast Power
靈獸打得更痛 +50%|Beasts hit harder +50%
獸速|Beast Speed
靈獸出手更快 +40%|Beasts attack faster +40%
弓箭基本功|Archer basics
法術基本功|Mage basics
靈獸基本功|Beast basics
吸血箭|Leech Arrow
護身結界|Ward
血盾|Blood Shield
每 8 秒大吼，把怪嚇退|Roars every 8s and scares foes back
吼得更響，怪會嚇呆|Louder roar that stuns foes
一吼，靈獸馬上再出手|Each roar makes beasts strike again
吼！！|ROAR!!
{}升級！選一個|{} levels up! Pick one
三選一：三位主角的升級完全不同，神通最多帶 {} 種，出關歸零|Each hero has their own upgrades. Up to {} powers, reset each stage
一開始射得很慢。打倒怪會升級，選一張卡變強，只在這一關有效。|You start slow. Defeat foes to level up and pick a card. It lasts for this stage.
「{}」也要選，光靠神通打不動後面的怪|Pick "{}" too. Powers alone are not enough later
⏱ 用時 {}|⏱ Time {}
最快紀錄！快了 {} 秒|New best! {}s faster
最快 {}|Best {}
擊敗 {} 隻{}|Defeated {}{}
獸王吼|Beast Roar
靈獸出手快三成|Beasts attack 30% faster
靈獸出手快六成|Beasts attack 60% faster
獸群狂奔|Stampede
每 9 秒一群靈狐衝過戰場|Every 9s a fox pack charges through
靈狐更多、更痛|More foxes, more damage
獸群踏過，還會撞暈怪|The stampede also stuns foes
萬獸奔騰|Great Stampede
獸群一次多來一倍|Twice as many foxes each time
火狐的火範圍加大六成|Fire Fox burns a 60% larger area
生命之泉|Spring of Life
靈鹿回血變成兩倍|Forest Deer heals twice as much
猛獸搭檔|Wild Partners
打暈的怪被雷虎咬兩倍痛|Tiger bites stunned foes twice as hard
武藝|Combat
靈獸|Beast
獸群|Pack
神通全是箭與劍，越射越猛|All powers are arrows and blades
神通全是法術，連招還會多射大法球|All powers are spells. Chains fire a big orb
養出神獸|Raise a beast god
帶著靈獸打仗，出牌就是下令|Fight with beasts. Cards are commands
神通選靈獸，進化三次變神獸|Pick a beast, grow it into a god
進化|Evolve
讓靈獸更強|Make your beasts stronger
召喚靈獸|Call a spirit beast
同一隻再選就進化，三次變神獸|Pick the same beast again to evolve it
專屬神通|Own powers
三位都有|Shared by all heroes
每出一張牌，連射三箭把怪射退|Each card fires 3 arrows that knock foes back
{}　降臨|{} descends
這局血量最低掉到 {}%，守在 {}% 以上就有 {} 顆星|Lowest HP was {}%. Stay above {}% to earn {} stars
小怪剩兩成血就倒下|Small foes below 20% HP fall
小怪剩三成多就倒下|Small foes below 35% HP fall
小怪剩一半血就倒下|Small foes below half HP fall
撿珠子時，震退牆邊的怪|Pearls push back foes at the wall
珠子吸更遠，震得更廣|Longer pull, wider shockwave
震退之外，還會震暈怪|The shockwave also stuns
跑動時，射擊和補牌都變快|Shoot and draw faster while running
跑動時，射得更快、補得更快|Even faster shots and cards while running
跑動時，射擊快一倍|Shoot twice as fast while running
獵王一擊！|King Shot!
站穩射箭，三成會暴擊|Standing still: 30% of arrows crit
站穩射箭，六成會暴擊|Standing still: 60% of arrows crit
站穩射箭，每箭都暴擊|Standing still: every arrow crits
大怪每中 12 箭，炸一次|Every 12 hits on a big foe, it explodes
大怪每中 9 箭，炸更大|Every 9 hits, a bigger explosion
每中 6 箭就炸，波及全團|Every 6 hits, blasting the whole group
跑得更快，邊跑邊射也更快|Run faster and shoot faster on the move
跑動時，出手再快一截|Shoot even faster while running
跑動時，出手快一倍|Shoot twice as fast while running
召喚第 {} 隻靈獸|Call beast no. {}
選第 {} 種神通|Pick power no. {}
大招 {}/{}|Ult {}/{}
補牌|Card!
閃開落石 {} 次　被砸中 {} 次　珠子 {}/{}|Rocks dodged {} · Hit {} · Pearls {}/{}
再撐 {} 波就是最後一波！|{} more waves to the final wave!
三選一選了 {} 次|Upgrades picked: {}
{}記下了，選完就放！|{} saved. It fires after you pick!
圓滿！選這一局的打法|Mastered! Pick a playstyle
一局只選一次，選了就換一種玩法|One pick per run. It changes how you play
打法|Style
代價|Cost
站樁流|Rooted
遊走流|Runner
險招流|Daredevil
滿手流|Full Hand
連環流|Chainer
站穩時，射擊傷害多六成|Standing still: +60% shot damage
跑動時射得慢三成|Shoot 30% slower while running
站著不動時傷害少兩成|-20% damage while standing still
完美閃開會炸翻全場小怪|Perfect dodges blast every small foe
被砸中時痛六成|Rocks hurt 60% more
手牌三張以上，符咒威力多六成|3+ cards in hand: +60% card power
剩兩張以下，威力少一成|2 or fewer: -10% card power
少接一張牌就能放大招|Ultimate needs one less link
大招傷害少兩成|-20% ultimate damage
這局的打法：{}|Playstyle this run: {}
完美閃開！|Perfect dodge!
補一張牌|+1 card
險招爆發！|Daredevil blast!
就是現在！壓秒打斷多補兩張牌|NOW! Clutch break gives +2 cards
換一批|Reroll
這關的印記|Marks for this stage
這關的印記（過關才算）|Marks (you must clear the stage)
這關的印記，每個金幣 +{}|Marks this stage, +{} gold each
拿到印記！金幣 +{}|Mark earned! +{} gold
集滿 {} 個，選打法時可以換一批（{}/{}）|Earn {} to reroll playstyles ({}/{})
集滿了！以後選打法可以換一批|Done! You can now reroll playstyles
這局 {}/{}|This run {}/{}
這局有守住|Kept this run
這局失手了|Missed this run
◆ 印記達成：{}|◆ Mark: {}
完美閃開 3 次|3 perfect dodges
放 4 次五行大招|Use 4 ultimates
現在！|NOW!
壓秒打斷 {}/{}！補兩張牌|Clutch break {}/{}! +2 cards
沒被落石砸中|Never hit by a rock
壓秒打斷 2 次|2 clutch breaks
血量沒掉到一半以下|Never drop below half HP
沒被 Boss 蓄力打中|Never hit by a charged move
最驚險的一次閃開，落石前 {} 秒|Closest dodge: {}s before impact
最晚的一次打斷，只剩 {} 秒|Latest break: {}s left
壓秒打斷！補兩張牌|Clutch break! +2 cards
完美閃開 {} 次　壓秒打斷 {} 次|Perfect dodges {} · Clutch breaks {}
閃開！|Dodged!
Boss 只剩 {}% 的血！|Boss had {}% HP left!
血多半是被落石砸掉的，看到紅圈先跑開|Falling rocks did most of the damage. Leave red circles first
有一顆五行大招存著沒放，下次危險時就按|You still had an ultimate stored. Use it when in danger
珠子漏掉一半，多撿幾顆藍珠，牌會來得更快|You missed half the pearls. Blue pearls bring cards faster
左邊的牆漏掉最多怪，下次早點往左跑|Most foes got through on the left. Run left sooner
右邊的牆漏掉最多怪，下次早點往右跑|Most foes got through on the right. Run right sooner
中間的牆漏掉最多怪，跑去兩邊後要記得回來|Most foes got through the middle. Come back after going wide
先救怪貼著牆、亮紅光的那一邊，再撿珠子|Save the glowing red part of the wall first, then grab pearls
兩面夾擊|Pincer
長蛇陣|Column
鐵桶陣|Iron Wall
蛇行陣|Snake
左右都有怪，來回跑|Foes on both sides, run between them
排成一直線，站好對準射|One long line, stand still and shoot
橫著一整排，用符咒炸開|A full row, blast it with cards
左右扭著走，追著打|They weave, chase them
兩面夾擊：左右都有怪，來回跑|Pincer: foes on both sides, run between them
長蛇陣：排成一直線，站好對準射|Column: one long line, stand still and shoot
鐵桶陣：橫著一整排，用符咒炸開|Iron Wall: a full row, blast it with cards
蛇行陣：左右扭著走，追著打|Snake: they weave, chase them
跑位：只打得到正前方，所以要一直跑|Footwork: you only hit what is in front, so keep running
手指左右拖就能跑。珠子要自己去撿，藍珠補牌、火珠連射、紅心回血。地上出現紅圈就快離開。|Drag to run. Pick up pearls yourself: blue draws cards, fire speeds up shots, hearts heal. Leave red circles fast.
五行連招：點發亮的牌，連 5 張存一顆大招|Combos: tap glowing cards, 5 in a row stores an ultimate
8 秒內接下一張才算。先把牌存著、想好順序，再一口氣打完最厲害。打開「自動」不會接連招。|Play the next card within 8s. Save cards, plan the order, then play them all at once. Auto does not combo.
射得最快，站穩了箭會穿過整排怪|Fastest shots. Stand still to pierce a whole line
出牌時順手灑出一大片箭|Every card also sprays a fan of arrows
法球會炸開，打一整群最划算|Orbs explode, best against crowds
符咒最痛，連招還會多射大法球|Strongest cards. Chains fire a big orb
靈獸跟著你跑，先打你正前方的怪|Beasts follow you and hit what you face
疾風步|Swift Feet
跑得快兩成五|Run 25% faster
跑得快五成|Run 50% faster
跑得快八成|Run 80% faster
引靈訣|Pearl Magnet
珠子離遠一點也撿得到|Grab pearls from a bit farther away
吸珠子的範圍更大|Grab pearls from much farther
半個戰場的珠子自己飛來|Pearls fly to you from half the field
影分身|Shadow Twin
身後多一個影子跟著射|A shadow behind you shoots too
影子的威力變大|Your shadow hits harder
影子比本人還厲害|Your shadow hits harder than you
身法|Footwork
放五行大招！|Use Ultimate!
連射！|Rapid fire!
被砸中！|Smashed!
五行大招準備好了！|Ultimate ready!
正前方沒有怪，跑過去再放|No foes in front. Move first
手指左右拖，主角就跟著跑|Drag left and right to run
怪在正前方才打得到，對準牠們|You only hit what is in front. Line up
藍色珠子掉下來了，跑過去撿，補牌會變快|Grab blue pearls to draw cards faster
地上出現紅圈就快跑開，會被砸|Red circle? Run out before it lands
點發亮的牌接連招，接滿 5 張就存一顆大招|Tap glowing cards. A 5-chain stores an ultimate
大招存好了！等怪最多的時候再按|Ultimate stored! Save it for a big crowd
▼ 點符咒牌，打正前方一大片|▼ Tap a card to blast what is in front
攻擊力 +35%|Attack +35%
射得更快 +25%|Shoot 25% faster
{} {} 級|{} Lv {}
{} 級|Lv {}
基本功|Basics
火符|Fire
冰符|Ice
雷符|Bolt
炸傷一大片|Blast a crowd
凍住全場|Freeze all
劈最硬的|Hit toughest
天雷地火|Storm of Fire
寒氣逼人|Deep Chill
三成的箭會暴擊|30% of arrows crit
六成的箭會暴擊|60% of arrows crit
每一箭都暴擊|Every arrow crits
大怪每中 5 箭，炸一次|Big foes blow up every 5 hits
大怪每中 4 箭，炸更大|Every 4 hits, a bigger blast
每中 3 箭就炸，波及旁邊|Every 3 hits, hurting all nearby
火符精通|Fire Mastery
火符的爆炸更痛五成|Fire hits 50% harder
火海燒得更久、更痛|The fire burns longer and hotter
一次炸兩個地方|Blasts two spots at once
冰符精通|Ice Mastery
冰符多凍 1.5 秒|Ice freezes 1.5s longer
凍住的怪一直掉血|Frozen foes keep losing HP
冰符等的時間少四成|Ice is ready 40% sooner
雷符精通|Bolt Mastery
雷符多劈 2 隻|Bolt hits 2 more foes
雷符更痛五成|Bolt hits 50% harder
雷會再跳到旁邊的怪|Bolts jump to nearby foes
符咒等的時間少兩成|Charms ready 20% sooner
符咒等的時間少三成|Charms ready 33% sooner
符咒等的時間快少一半|Charms ready 45% sooner
點火符時，再劈兩道雷|Fire also drops two bolts
點冰符時，火符、雷符少等 3 秒|Ice takes 3s off Fire and Bolt
點雷符劈牠，蓄力時點冰符打斷。|Hit it with Bolt. Use Ice to stop its charge.
來不及射，直接點冰符或火符。|Too fast to shoot. Use Ice or Fire.
血最厚的 Boss，蓄力後重擊城牆。|The toughest boss. Charges up, then smashes the wall.
蓄力時點冰符打斷，趁牠凍住再點雷符。|Use Ice to stop its charge, then Bolt while it is frozen.
一直叫小怪出來，蓄力成功會叫更多並回血。|Keeps calling minions. A full charge calls more and heals it.
火符清小怪，雷符留給牠。|Fire for the minions, Bolt for the boss.
血量低於一半就狂暴，走得更快、打得更痛。|Goes berserk below half HP: faster and stronger.
血剩一半前把冰符、雷符留好，狂暴後一起用。|Save Ice and Bolt for when it goes berserk.
符咒大補|Mighty Charms
三張符咒的威力多五成|All charms are 50% stronger
符咒連發|Rapid Charms
符咒冷卻快一倍|Charms recharge twice as fast
打雷的傷害 +35%|Lightning damage +35%
符咒過載|Charm Overload
符咒傷害 +40%，箭變弱|Charms +40%, arrows weaker
一箭一箭射，越升級越快、越多支|Starts slow. Upgrades add speed and arrows
自己會瞄準，你只管點符咒|Aims alone. You just tap charms
符咒最強|Best charms
法球會炸開，打到旁邊的怪|Orbs burst and hit nearby foes
三張符咒最痛，還能再升級|Strongest charms, and they level up
靈獸自己會打，點符咒時一起撲上去|Beasts fight alone and pounce on every charm
三選一選靈獸，進化三次變神獸|Pick a beast 3 times to evolve it fully
打雷的傷害（雷符、落雷）+35%|Lightning damage +35%
符咒強、箭變弱|Strong charms, weak arrows
符咒傷害 +40%，但箭的傷害 -20%|Charms +40%, arrows -20%
符咒快、怪也快|Fast charms, fast foes
符咒冷卻快 20%，但怪跑得快 10%|Charms 20% faster, foes 10% faster
升級！選一個|Level up! Pick one
同一種可以一直選，越選越強|Pick the same one again to make it stronger
怪物來了！主角會自己射箭，你來幫忙！|Monsters! Your hero shoots alone. Help out!
怪物來了！主角會自己攻擊，你來幫忙！|Monsters! Your hero attacks alone. Help out!
怪物好多！點火符，炸牠們！|So many! Tap Fire!
怪物靠近了！點冰符，凍住牠們！|Too close! Tap Ice to freeze them!
大隻的來了！點雷符，劈牠！|A big one! Tap Bolt!
選一個主角，一起出發！|Pick a hero and go!
升級了！選一張你喜歡的卡！|Level up! Pick a card you like!
你學會了！守住城牆，打倒大魔王！|You got it! Hold the wall and beat the boss!
怎麼玩|How to play
魔王要放大招了！快點冰符！|The boss is charging! Tap Ice!
每選一次　|Each pick  
三選一：每關約 14 次，神通最多帶 {} 種，出關歸零|About 14 picks a stage, up to {} powers, reset each stage
丟到怪最多的地方，炸傷一大片，地上再燒 3 秒。|Blasts the biggest crowd and burns the ground for 3s.
怪擠在一起的時候用。|Use it on a crowd.
場上所有的怪都凍住 3 秒。凍住的怪，受傷多五成。|Freezes every foe for 3s. Frozen foes take 50% more damage.
快擋不住的時候用。Boss 蓄力時點它，就能打斷。|Use it in danger, or to stop a charging boss.
劈血最多的 3 隻怪，傷害最高，還會暈住 1 秒。|Hits the 3 toughest foes for huge damage and stuns them 1s.
大隻的怪、Boss 來的時候用。|Use it on big foes and bosses.
　冷卻 {} 秒|  {}s cooldown
三張符咒，點一下就放|Three charms, one tap each
主角會自己瞄準射擊，不用管他。符咒放完要等一下才能再放，先點冰符凍住，再點火符或雷符最痛。|Your hero aims and shoots alone. Each charm needs time to recharge. Ice first, then Fire or Bolt, hurts the most.
三選一，慢慢變強|Pick one of three and grow
一開始射得很慢。打倒怪會升級，從攻擊力、攻擊速度、神通裡選一個，只在這一關有效。|You start slow. Defeat foes to pick attack, attack speed or a power. It lasts for this stage only.
Boss 蓄力時點冰符，就能打斷牠的大招|Tap Ice while the boss charges to stop its attack
這局放了 {} 次符咒。亮起來就點，可以放更多次|You used {} charms. Tap them as soon as they glow
怪擠在一起時點它|use it on a crowd
怪靠到牆邊時點它|use it when foes reach the wall
大隻的怪來時點它|use it on big foes
{}只用了 {} 次，{}|{} was used only {} times: {}
攻擊力和攻擊速度也要選，光靠神通打不動後面的怪|Pick attack and attack speed too. Powers alone are not enough later
火符 {} 次　冰符 {} 次　雷符 {} 次|Fire {} · Ice {} · Bolt {}
打斷 Boss 蓄力 {} 次　被 Boss 大招打中 {} 次（留著冰符打斷牠）|Interrupts {} · Boss hits taken {} (save Ice to interrupt)
打斷 Boss 蓄力 {} 次　被 Boss 大招打中 {} 次|Interrupts {} · Boss hits taken {}
打斷 Boss 蓄力 {} 次　被 Boss 大招打中 {} 次{}|Interrupts {} · Boss hits taken {}{}
（留著冰符打斷牠）| (save Ice to interrupt)
Boss 快來了就把冰符留著，牠蓄力時點下去，大招就放不出來|Save Ice for the Boss. Tap it while the Boss charges to cancel the big move
冰符還沒好，撐住！|Ice is not ready. Hold on!
冰符再 {} 秒就好！|Ice ready in {} s!
攻擊力 {} 級　攻擊速度 {} 級|Attack Lv {}  Attack speed Lv {}
（點冰符可以打斷）| (tap Ice to interrupt)
放符咒|Charms
最高連殺|Best streak
快點冰符打斷牠！|Tap Ice to stop it!
下次蓄力時，點冰符打斷|Next time it charges, tap Ice
場上還沒有怪|No foes yet
還要 {} 秒|{}s to go
點我破殼！|Break it!
破殼 x{}！|Shell break x{}!
好了！|Ready!
怪一來就放！|Fires when foes arrive!
好了就放！|Queued!
流星雨！|METEORS!
下了 {} 次流星雨|Meteor showers: {}
流星雨|Meteor shower
怪走近就放！|Fires when they get close!
頭上有圖案的怪有硬殼，點{}破殼！|Marked monsters have hard shells. Tap {} to break them!
大決定！只能選一條路|Big choice! Pick only one path
選了這條，另一條這場就不會再出現|The other path will not appear again this run
定型|Path
可是|But
這場的定型：{}|Path this run: {}
用對符咒破殼 {} 隻|Shells broken with the right charm: {}
連射手|Rapid Archer
射箭速度 x2|Fire rate x2
每一箭 -13%|Arrow damage -13%
每一箭 x1.9|Arrow damage x1.9
射箭速度 -25%|Fire rate -25%
符箭手|Charm Archer
符咒等待 -45%，威力 x1.5|Charm wait -45%, power x1.5
符咒等待 -45%，威力 x1.6|Charm wait -45%, power x1.6
射箭速度 -10%|Fire rate -10%
符咒和法術等待 -45%|Charm and spell wait -45%
威力 -5%|Power -5%
符咒威力 x2.5|Charm power x2.5
等待 +15%|Wait +15%
法球手|Orb Mage
法球速度 x2.5|Orb rate x2.5
符咒威力 -10%|Charm power -10%
靈獸出手 x2|Beast attack rate x2
每一下 -13%|Hit damage -13%
靈獸每一下 x1.9|Beast damage x1.9
出手 -25%|Attack rate -25%
符獸使|Charm Summoner
靈獸出手 -10%|Beast attack rate -10%
殼還在！要點{}！|Shell still on! Use {}!
{}：冰符還沒好，撐住！|{}: Ice not ready, hold on!
{}：冰符再 {} 秒就好！|{}: Ice ready in {}s!
{}：快點冰符打斷牠！|{}: Tap Ice to stop it!
重箭手|Heavy Archer
快手法師|Quick Mage
大法師|Grand Mage
快攻獸群|Swift Pack
靈獸出手快一倍|Beasts attack twice as fast
重擊獸王|Mighty King
點我打斷！|Tap me!
連對 5 題！三張符咒馬上可以用|5 in a row! All charms ready
全場凍住！|FROZEN!

下次三選一|Next pick
狂熱時間！符咒冷卻加速|Frenzy! Charms recharge faster
`;
