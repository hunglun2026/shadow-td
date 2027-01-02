// 語音引導與鼓勵的句子（2027-01-01 Steve：擔心小朋友不知道怎麼玩，要引導加語音；答題要有成就感）。
// tools/build_voice.py 照這份錄成 assets/voice/<名>.mp3；改了句子要重錄。畫面文字與語音用同一句，不認識字的用聽的。
export const GUIDE = {
  g_learn: '想練什麼？選一張卡，再按確定！',
  g_hero: '選一個主角，再按確定！',
  g_hi: '怪物來了！主角會自己射箭，你來幫忙！',
  g_him: '怪物來了！主角會自己攻擊，你來幫忙！',
  g_quiz: '聽題目，點正確的答案！',
  g_good: '答對了！得到一顆星星，集滿五顆就放大招！',
  g_fire: '怪物好多！點火符，炸牠們！',
  g_ice: '怪物靠近了！點冰符，凍住牠們！',
  g_bolt: '大隻的來了！點雷符，劈牠！',
  g_pick: '升級了！選一張你喜歡的卡！',
  g_boss: '魔王要放大招了！快點冰符！',
  g_go: '你學會了！守住城牆，打倒大魔王！',
};
export const PRAISE = { ok_1: '答對了！', ok_2: '好棒！', ok_3: '真厲害！', ok_4: '太棒了！' };
export const CHEER = { star_all: '五顆星！大招來了！', bad_1: '沒關係，綠色的才對！', again_1: '剛剛不會，這次答對了！好厲害！', win_1: '過關了！你真棒！', lose_1: '好可惜！再玩一次，一定會贏！' };
export const guideVoiceList = () => Object.entries({ ...GUIDE, ...PRAISE, ...CHEER });
