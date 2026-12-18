// 寫實龍捲風（2026-12-18 Steve：光點拼的很假，要像真的照片那樣）：WebGL 片段著色器畫灰白漏斗＋頂部旋轉烏雲＋底部翻滾塵土。
// 漏斗表面的雲紋用柱面角度取雜訊，角度隨時間增加＝真的在繞圈；高度往上捲＝風在往上吸。只畫不管規則（規則在 core/skills.js）。
// Shader 每建一個就編譯一次程式，手機會頓，所以用物件池重複使用；Canvas 模式（canShader 為 false）由 scene.js 退回舊畫法。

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
// 疊一層：把新的一層（顏色 c、濃度 a）畫到目前結果的後面
void under(inout vec4 acc, vec3 c, float a) { a = clamp(a, 0.0, 1.0) * (1.0 - acc.a); acc.rgb += c * a; acc.a += a; }

void main () {
  float aspect = uSize.x / uSize.y, t = uTime;
  vec2 uv = vUv;
  float x = (uv.x - 0.5) * aspect, y = uv.y;
  vec3 light = normalize(vec3(-0.65, 0.35, 0.68));
  vec4 acc = vec4(0.0);

  // 柱子中心線：像蛇一樣慢慢扭，越高擺越大；移動時上半身往前傾
  float cx = sin(y * 3.2 + t * 0.9 + uSeed) * 0.035 * y + sin(y * 7.0 - t * 1.7) * 0.008 + uLean * 0.16 * y * y;

  // 底部塵土：繞著柱腳翻滾的褐灰色雲，前面的擋住柱腳（只在下段算，省顯示卡）
  if (y < 0.2) {
    vec2 q = vec2((x - cx) / (0.25 * uThick), (y - 0.075) / 0.075);
    float r = length(q);
    float ang = atan(q.y, q.x) - t * 1.6;
    float n = fbm(vec2(ang * 1.6 + r * 2.0, r * 3.0 - t * 0.7) + uSeed) ;
    float n2 = fbm(vec2(x * 9.0 - t * 0.4, y * 14.0 - t * 1.2) + uSeed * 2.0);
    float d = smoothstep(1.05, 0.25, r + (n - 0.5) * 0.7) * (0.55 + 0.6 * n2);
        vec3 dc = mix(vec3(0.36, 0.30, 0.23), vec3(0.74, 0.66, 0.54), n2 * 0.9 + 0.1 * (1.0 - r));
    under(acc, dc, d * 0.95);
  }

  // 漏斗：底部細如繩、往上變寬，頂端散進烏雲
  float top = 0.80;
  float rad = mix(0.024, 0.14, pow(clamp(y / top, 0.0, 1.0), 1.9)) * uThick;
  rad *= 1.0 + 0.35 * (fbm(vec2(y * 9.0 - t * 2.2, t * 0.6 + uSeed)) - 0.5);           // 邊緣毛毛的、會抖
  float d = (x - cx) / rad;
  if (abs(d) < 1.0 && y < top + 0.12) {
    float a = asin(clamp(d, -1.0, 1.0));                                                  // 柱面上的角度（只看得到前半圈）
    float spin = mix(7.0, 2.6, y);                                                          // 下面轉得快、上面慢
    float u = a + t * spin + y * 4.0;                                                       // + y：雲紋斜斜地一圈圈繞上去
    float n = fbm(vec2(u * 1.3, y * 9.0 - t * 1.4) + uSeed);
    float streak = fbm(vec2(u * 3.0, y * 26.0 - t * 3.0) + uSeed * 3.0);
    vec3 nrm = vec3(d, 0.0, sqrt(1.0 - d * d));
    float lam = clamp(dot(nrm, light), 0.0, 1.0);
    vec3 dark = vec3(0.17, 0.18, 0.20), bright = vec3(0.93, 0.93, 0.92);
    vec3 c = mix(dark, bright, clamp(lam * 0.85 + (n - 0.5) * 0.9 + (streak - 0.5) * 0.5 + 0.12, 0.0, 1.0));
    c = mix(c, vec3(0.55, 0.47, 0.37), smoothstep(0.18, 0.0, y) * 0.55);                  // 下段沾了塵土
    float dens = smoothstep(1.0, 0.55, abs(d)) * (0.6 + 0.6 * n) * smoothstep(top + 0.12, top - 0.02, y);
    under(acc, c, dens);
  }

  // 頂部烏雲：繞著柱子上方慢慢旋轉的深灰雲團（只在上段算）
  if (y > 0.7 && acc.a < 0.98) {
    vec2 q = vec2((x - cx) / (0.27 * uThick), (y - 0.86) / 0.10);
    float r = length(q);
    float ang = atan(q.y, q.x) + t * 0.55;
    float n = fbm(vec2(ang * 1.2 - r * 2.5, r * 2.2) + uSeed);
    float n2 = fbm(vec2(x * 5.0 + t * 0.15, y * 7.0) + uSeed * 4.0);
    float dens = smoothstep(1.1, 0.35, r + (n - 0.5) * 0.8) * (0.55 + 0.6 * n2);
    float lam = clamp(0.5 - q.x * 0.35 + q.y * 0.3, 0.0, 1.0);
    vec3 c = mix(vec3(0.17, 0.18, 0.21), vec3(0.62, 0.63, 0.66), clamp(lam * 0.7 + (n2 - 0.5) * 1.1, 0.0, 1.0));
    under(acc, c, dens * 0.97);
  }

  float edge = smoothstep(0.0, 0.16, uv.x) * smoothstep(1.0, 0.84, uv.x) * smoothstep(1.0, 0.86, uv.y) * smoothstep(0.0, 0.05, uv.y);   // 方框四邊淡出，不留直邊
  acc.rgb = mix(acc.rgb, acc.rgb * uTint, 0.6) + uEmit * acc.a * 0.5;                   // 組合技的屬性顏色（data/combos.js）：混入六成色調＋一點自發光，保留原本雲紋的明暗
  gl_FragColor = acc * uAlpha * edge;
}`;

const KEY = 'real_tornado';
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
  sh.born = null;
  return sh;
}

// 每幀更新：t 是遊戲時間（秒），lean -1~1 是移動方向的傾斜，alpha 淡入淡出
export function updateTornado(sh, x, y, depth, t, lean, alpha) {
  if (sh.born === null) sh.born = t;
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
