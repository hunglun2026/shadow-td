// 聲音與畫面：音樂與音效各一條音量滑桿、靜音開關，和逐一試聽（覺得哪個聲音難聽就能直接說出名字）。
// 規則與播放在 render/audio.js；這裡只管畫面。
import { h, mount } from './dom.js?v=96ba706a';
import { EN } from '../i18n/index.js?v=96ba706a';
import { voiceBtn } from './voice-btn.js?v=96ba706a';
import { shakeOn, setShake } from '../render/prefs.js?v=96ba706a';
import { getVol, setVol, isMuted, setMuted, initAudio, testSfx, SFX_NAMES, say } from '../render/audio.js?v=96ba706a';

const NAME = {
  arrow: '射箭', hit: '打中怪', crit: '暴擊', kill: '擊倒怪', hurt: '主角受傷', heal: '回血',
  fire: '火系', water: '水系', earth: '土系', wind: '風系', thunder: '雷系', wood: '木系',
  merge: '合成', react: '元素反應', level: '升級', right: '答對', wrong: '答錯', wave: '新一波', boss: 'Boss 出現', click: '按鈕',
};

const shakeLabel = () => (shakeOn() ? '畫面震動：開（按一下關閉）' : '畫面震動：關（按一下打開）');

export function renderSound(root, ctx) {
  const pct = (v) => `${Math.round(v * 100)}%`;
  const slider = (label, kind, hint) => {
    const out = h('b', { class: 'volpct' }, pct(getVol(kind)));
    const input = h('input', {
      type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(getVol(kind) * 100)), class: 'volrange', 'aria-label': label,
      oninput: (e) => { initAudio(); setVol(kind, e.target.value / 100); out.textContent = pct(getVol(kind)); },
      onchange: () => { if (kind === 'sfx') testSfx('hit'); if (kind === 'voice') say('ok_2', true); },                      // 放開滑桿時響一聲，才知道現在多大聲
    });
    return h('div', { class: 'volrow' }, h('div', { class: 'volhead' }, h('span', {}, label), out), input, h('small', {}, hint));
  };
  const muteBtn = h('button', { class: 'go sm2 mutebtn', onpointerdown: () => { setMuted(!isMuted()); initAudio(); muteBtn.textContent = isMuted() ? '目前：全部靜音（按一下打開）' : '目前：有聲音（按一下靜音）'; } },
    isMuted() ? '目前：全部靜音（按一下打開）' : '目前：有聲音（按一下靜音）');
  const shakeBtn = h('button', { class: 'go sm2 mutebtn', onpointerdown: () => { setShake(!shakeOn()); shakeBtn.textContent = shakeLabel(); } }, shakeLabel());
  mount(root, h('div', { class: 'card wide about' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回')),
    h('h1', {}, '聲音與畫面'),
    slider('背景音樂', 'music', '覺得太吵就往左拉。'),
    slider('音效', 'sfx', '放開滑桿會響一聲打中的聲音。'),
    EN ? null : slider('語音', 'voice', '放開滑桿會說一句。關掉語音後，點題目上的喇叭還是會唸。'),
    voiceBtn(),
    muteBtn,
    h('h2', {}, '畫面'),
    shakeBtn,
    h('h2', {}, '逐一試聽'),
    h('p', { class: 'abtext' }, '按下去會響一次。哪個聽起來怪，告訴我它的名字就好。'),
    h('div', { class: 'sfxgrid' }, SFX_NAMES.filter((n) => NAME[n]).map((n) => h('button', { class: 'go sm2', onpointerdown: () => testSfx(n) }, NAME[n])))));
}
