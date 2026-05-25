export const MEDIA_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const MEDIA_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform sampler2D tMap;
  uniform float uBorderRadius;
  uniform float uTime;
  uniform float uShimmer;
  varying vec2 vUv;

  float squircleSDF(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b;
    vec2 ad = max(d, vec2(0.0));
    float l = pow(pow(ad.x, 5.0) + pow(ad.y, 5.0), 0.2);
    return l + min(max(d.x, d.y), 0.0) - r;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
    vec4 color = texture2D(tMap, uv);

    if (uShimmer > 0.5) {
      vec3 feltBase = vec3(0.18, 0.41, 0.26);
      color.rgb = mix(color.rgb * 0.85, feltBase, 0.96);

      vec2 grainGrid = floor(vUv * vec2(2200.0, 1240.0));
      float grain1 = fract(sin(dot(grainGrid, vec2(127.1, 311.7))) * 43758.5453);
      vec2 driftGrid = floor(vUv * vec2(1100.0, 620.0) + uTime * 0.4);
      float grain2 = fract(sin(dot(driftGrid, vec2(269.5, 183.3))) * 43758.5453);
      float grain = (grain1 * 0.65 + grain2 * 0.35) - 0.5;
      color.rgb += grain * 0.055;

      float weaveX = sin(vUv.x * 760.0) * 0.5 + 0.5;
      float weaveY = sin(vUv.y * 760.0 + 1.5708) * 0.5 + 0.5;
      float fiber = mix(weaveX, weaveY, 0.5);
      color.rgb *= 0.965 + fiber * 0.045;

      float flowDist = (vUv.x * 0.85 + vUv.y * 0.55) * 0.7071;
      float flowCenter = mod(uTime * 0.045, 1.55) - 0.25;
      float dx = flowDist - flowCenter;
      float envelope = exp(-pow(dx * 1.85, 2.0));
      float phaseR = sin(dx * 14.0) * 0.5 + 0.5;
      float phaseG = sin(dx * 14.0 + 1.3) * 0.5 + 0.5;
      float phaseB = sin(dx * 14.0 + 2.6) * 0.5 + 0.5;
      vec3 sheen = vec3(
        0.82 + 0.18 * phaseR,
        0.92 + 0.08 * phaseG,
        0.78 + 0.22 * phaseB
      );
      color.rgb += sheen * envelope * 0.07;

      vec2 centered = vUv - 0.5;
      float vign = 1.0 - dot(centered, centered) * 0.55;
      color.rgb *= vign;
    }

    float d = squircleSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
    float edgeSmooth = 0.002;
    float alpha = 1.0 - smoothstep(-edgeSmooth, edgeSmooth, d);
    gl_FragColor = vec4(color.rgb, alpha);
  }
`;

export const LABEL_VERTEX = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LABEL_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(tMap, vUv);
    if (color.a < 0.1) discard;
    gl_FragColor = color;
  }
`;
