// 語音開關（2027-01-02 Steve：語音要可以隨時開關）：放在會自動唸的每一頁右上角；戰場上的那顆在 render/hud.js。
// 關掉＝不自動唸，喇叭照樣點得出聲音（聽聲音選注音才答得出來）。英文版沒有語音，不放。
import { h } from './dom.js?v=c60eae1c';
import { EN } from '../i18n/index.js?v=c60eae1c';
import { voiceOn, setVoice, initAudio } from '../render/audio.js?v=c60eae1c';

export function voiceBtn(onChange) {
  if (EN) return h('span', {});
  const b = h('button', { class: 'voicebtn', onpointerdown: () => { initAudio(); setVoice(!voiceOn()); paint(); if (onChange) onChange(voiceOn()); } });
  const paint = () => { const on = voiceOn(); b.textContent = on ? '語音 開' : '語音 關'; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? '語音開著，按一下關掉' : '語音關著，按一下打開'); };
  paint(); return b;
}
