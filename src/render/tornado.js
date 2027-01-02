// 龍捲風：WebGL 片段著色器。2026-12-18 是照片質感；2026-12-31 Steve 說技能跟畫面有違和感，改成手繪感：三層平塗、墨線輪廓、一秒 14 格，轉動與吸怪的動態照舊。
// 漏斗表面的雲紋用柱面角度取雜訊，角度隨時間增加＝真的在繞圈；高度往上捲＝風在往上吸。只畫不管規則（規則在 core/skills.js）。
// Shader 每建一個就編譯一次程式，手機會頓，所以用物件池重複使用；Canvas 模式（canShader 為 false）由 scene.js 退回舊畫法。

import { TOP } from './layout.js?v=87a4204d';

const VERT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform mat4 uProjectionMatrix;
uniform mat4 uViewMatrix;
uniform vec2 uSize;
attribute vec2 inPosition;
varying vec2 vUv;
void main () {
  gl_Position = uProjectionMatrix * uViewMatrix * vec4(inPosition, 1.0, 1.0);
  vUv = vec2(inPosition.x / uSize.x, 1.0 - inPosition.y / uSize.y);
}`;

// vUv.y：0 是地面、1 是頂端。座標單位是「整個高度＝1」
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uSize;
uniform float uTime;
uniform float uLean;
uniform float uAlpha;
uniform float uThick;
uniform float uSeed;
uniform vec3 uTint;
uniform vec3 uEmit;
varying vec2 vUv;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}
// 墨線：離邊界 e（正的在裡面）不到 w 就是線
const vec3 INK = vec3(0.227, 0.161, 0.114);

void main () {
  float aspect = uSize.x / uSize.y, t = floor(uTime * 14.0) / 14.0, g = clamp(uAlpha, 0.0, 1.0);   // 一秒 14 格，跟其他手繪特效同一個節奏
  float x = (vUv.x - 0.5) * aspect, y = vUv.y, aa = 1.4 / uSize.y, lw = 5.0 / uSize.y;
  vec3 col = vec3(0.0); float a = 0.0; vec3 tone = vec3(1.0);
  // 柱子中心線：像蛇一樣慢慢扭，越高擺越大；移動時上半身往前傾
  #define CX(Y) (sin((Y) * 3.6 + t * 1.3 + uSeed) * 0.045 * (Y) + uLean * 0.16 * (Y) * (Y))
  const float TOP = 0.88;
  float rt = 0.155 * uThick * g, mouth = rt * 0.27;
  float yy = min(y, TOP), cx = CX(yy);
  float rad = (0.022 + 0.133 * pow(yy / TOP, 1.5)) * uThick * g * (1.0 + 0.10 * sin(y * 34.0 - t * 9.0 + uSeed));     // 邊緣一圈圈鼓起，像捲起來的布
  float d = (x - cx) / max(rad, 0.001);
  // 漏斗：三層平塗加斜斜繞上去的墨線
  float inside = (1.0 - abs(d)) * rad;
  if (inside > -lw && y > 0.035 && y < TOP) {
    float an = asin(clamp(d, -1.0, 1.0)), u = an + t * mix(8.0, 4.0, y) + y * 13.0;
    float band = fract(u / 1.5708), shade = -d * 0.55 + 0.35 * sin(u) + (noise(vec2(u * 1.5, y * 10.0) + uSeed) - 0.5) * 0.5;
    tone = shade > 0.38 ? vec3(0.95, 0.96, 0.91) : shade > -0.12 ? vec3(0.74, 0.83, 0.81) : vec3(0.50, 0.63, 0.64);
    tone = mix(tone, vec3(0.78, 0.68, 0.51), step(y + 0.05 * noise(vec2(u, y * 8.0)), 0.17) * 0.8);
    float line = step(abs(band - 0.5), 0.045 + 0.05 * noise(vec2(y * 12.0, u))) * step(0.35, noise(vec2(u * 0.7, y * 6.0 + uSeed)));
    col = mix(tone, INK, line * 0.62); a = 1.0;
    tone = mix(tone, tone * uTint, 0.45) + uEmit * 0.16; col = mix(tone, INK, max(line * 0.62, smoothstep(aa, 0.0, inside)));
    a = smoothstep(-lw, -lw + aa, inside);
  }
  // 頂端開口：看得到裡面的漩渦
  vec2 q = vec2((x - CX(TOP)) / max(rt, 0.001), (y - TOP) / max(mouth, 0.001));
  float qa = atan(q.y, q.x), r = length(q) * (1.0 + 0.045 * sin(qa * 5.0 + t * 7.0) + 0.03 * sin(qa * 3.0 - t * 5.0));      // 開口邊緣要不規則，太圓會像杯子
  if (r < 1.0 + lw / max(mouth, 0.001)) {
    float sw = fract((atan(q.y, q.x) + t * 6.0) / 6.2832 + r * 1.3);
    vec3 c = sw > 0.55 ? vec3(0.50, 0.63, 0.64) : vec3(0.42, 0.54, 0.56);
    c = mix(c, c * uTint, 0.45) + uEmit * 0.12;
    float e = (1.0 - r) * mouth; { vec3 lip = vec3(0.74, 0.83, 0.81); c = mix(c, mix(lip, lip * uTint, 0.45) + uEmit * 0.16, step(0.84, r)); } c = mix(c, INK, max(step(abs(r - 0.84), 0.03) * 0.6, smoothstep(aa, 0.0, e)));
    float m = smoothstep(-lw, -lw + aa, e); col = mix(col, c, m); a = max(a, m);
  }
  // 腳下捲起的土塵：幾顆圓雲繞著柱腳轉，合在一起描邊
  if (y < 0.2) {
    float sd = 1.0, hi = 1.0; vec2 p = vec2(x - CX(0.05), y);
    for (int i = 0; i < 8; i++) {
      float fi = float(i), an = fi * 0.785 + t * 4.2, rr = (0.027 + 0.011 * sin(fi * 2.4 + t * 3.0)) * uThick * g; vec2 c = vec2(cos(an) * 0.088 * uThick, 0.075 + sin(an) * 0.020);
      sd = min(sd, length(p - c) - rr); hi = min(hi, length(p - c - vec2(-0.25, 0.3) * rr) - rr * 0.6);
    }
    vec3 c = hi < 0.0 ? vec3(0.90, 0.82, 0.65) : vec3(0.70, 0.59, 0.43); c = mix(c, c * uTint, 0.5); c = mix(c, INK, smoothstep(-aa, 0.0, sd));
    float m = smoothstep(lw, lw - aa, sd) * step(0.05, g); col = mix(col, c, m); a = max(a, m);
  }
  gl_FragColor = vec4(col * a, a);
}`;

const KEY = 'toon_tornado';
export const canShader = (scene) => scene.sys.game.renderer.type === Phaser.WEBGL;

// 拿一個龍捲風（池子裡有就重用）。h：漏斗高度（像素），tier：1~3（進化越粗越暗），combo：組合技（有 tint／emit 就換顏色）
export function makeTornado(scene, h, tier, combo = null) {
  if (!scene.cache.shader.exists(KEY)) {
    scene.cache.shader.add(KEY, new Phaser.Display.BaseShader(KEY, FRAG, VERT, {
      uSize: { type: '2f', value: { x: 1, y: 1 } }, uTime: { type: '1f', value: 0 }, uLean: { type: '1f', value: 0 },
      uAlpha: { type: '1f', value: 1 }, uThick: { type: '1f', value: 1 }, uSeed: { type: '1f', value: 0 },
      uTint: { type: '3f', value: { x: 1, y: 1, z: 1 } }, uEmit: { type: '3f', value: { x: 0, y: 0, z: 0 } },
    }));
  }
  const pool = scene._tornPool || (scene._tornPool = []);
  const w = Math.round(h * 0.82);
  const sh = pool.pop() || scene.add.shader(KEY, 0, 0, w, h);
  sh.setSize(w, h).setOrigin(0.5, 1).setVisible(true);
  sh.setUniform('uSize.value.x', w); sh.setUniform('uSize.value.y', h);
  sh.setUniform('uThick.value', [1, 1.25, 1.55][tier - 1] || 1);
  sh.setUniform('uSeed.value', Math.random() * 20);
  const [tr, tg, tb] = (combo && combo.tint) || [1, 1, 1], [er, eg, eb] = (combo && combo.emit) || [0, 0, 0];
  sh.setUniform('uTint.value.x', tr); sh.setUniform('uTint.value.y', tg); sh.setUniform('uTint.value.z', tb);
  sh.setUniform('uEmit.value.x', er); sh.setUniform('uEmit.value.y', eg); sh.setUniform('uEmit.value.z', eb);
  sh.born = null; sh.h0 = h;
  return sh;
}

// 每幀更新：t 是遊戲時間（秒），lean -1~1 是移動方向的傾斜，alpha 淡入淡出
export function updateTornado(sh, x, y, depth, t, lean, alpha) {
  if (sh.born === null) sh.born = t;
  const h = Math.round(Math.min(sh.h0, (y - TOP - 132) / 0.93));                        // 頂端開口要露在資訊列下面，不能被切掉
  if (Math.abs(sh.height - h) > 3) { const w = Math.round(h * 0.82); sh.setSize(w, h).setOrigin(0.5, 1); sh.setUniform('uSize.value.x', w); sh.setUniform('uSize.value.y', h); }
  sh.setPosition(x, y).setDepth(depth);
  sh.setUniform('uTime.value', t - sh.born);
  sh.setUniform('uLean.value', lean);
  sh.setUniform('uAlpha.value', alpha);
}

// 用完收回池子（不 destroy，下次不用重新編譯）
export function releaseTornado(scene, sh) {
  sh.setVisible(false);
  (scene._tornPool || (scene._tornPool = [])).push(sh);
}
