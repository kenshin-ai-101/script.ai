"use client";

import { Mesh, Program, Renderer, Triangle } from "ogl";
import { useCallback, useEffect, useRef } from "react";

const AURORA_FRAGMENT = `#version 300 es
precision highp float;

uniform float uTime;
uniform float uAmplitude;
uniform vec3 uColorStops[3];
uniform vec2 uResolution;
uniform float uBlend;
uniform float uIntensity;
uniform float uFadeAmount;

out vec4 fragColor;

vec3 permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

float snoise(vec2 v){
  const vec4 C = vec4(
    0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439
  );
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);

  vec3 p = permute(
    permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0)
  );

  vec3 m = max(
    0.5 - vec3(
      dot(x0, x0),
      dot(x12.xy, x12.xy),
      dot(x12.zw, x12.zw)
    ),
    0.0
  );
  m = m * m;
  m = m * m;

  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);

  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

struct ColorStop {
  vec3 color;
  float position;
};

#define COLOR_RAMP(colors, factor, finalColor) {                int index = 0;                                                for (int i = 0; i < 2; i++) {                                   ColorStop currentColor = colors[i];                           bool isInBetween = currentColor.position <= factor;           index = int(mix(float(index), float(i), float(isInBetween)));   }                                                             ColorStop currentColor = colors[index];                       ColorStop nextColor = colors[index + 1];                      float range = nextColor.position - currentColor.position;     float lerpFactor = (factor - currentColor.position) / range;   finalColor = mix(currentColor.color, nextColor.color, lerpFactor); }

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;

  ColorStop colors[3];
  colors[0] = ColorStop(uColorStops[0], 0.0);
  colors[1] = ColorStop(uColorStops[1], 0.5);
  colors[2] = ColorStop(uColorStops[2], 1.0);

  vec3 rampColor;
  COLOR_RAMP(colors, uv.x, rampColor);

  float noise1 = snoise(vec2(uv.x * 2.0 + uTime * 0.55, uTime * 0.45)) * uAmplitude;
  float noise2 = snoise(vec2(uv.x * 5.0 - uTime * 0.5, uTime * 0.35)) * uAmplitude * 0.8;
  float noise3 = snoise(vec2(uv.x * 10.0 + uTime * 0.9, uTime * 0.7)) * uAmplitude * 0.35;
  float noise = noise1 + noise2 + noise3;

  float yFade = 1.0 - uv.y;
  float bottomIntensity = pow(yFade, 1.5);

  float aurora = bottomIntensity * 3.5 + noise * bottomIntensity * 1.0;
  float intensity = smoothstep(0.0, uBlend, aurora);
  intensity = pow(intensity, 0.8);

  vec3 auroraColor = rampColor * intensity * uIntensity * uFadeAmount;

  if (uv.y < 0.25) {
    float extraGlow = pow((0.25 - uv.y) / 0.25, 2.0);
    auroraColor += rampColor * extraGlow * 2.0 * uFadeAmount;
  }
  if (uv.y < 0.45) {
    float midGlow = (0.45 - uv.y) / 0.45;
    auroraColor += rampColor * midGlow * 0.3 * uFadeAmount;
  }

  float flow = sin(uTime * 3.6 + uv.x * 3.0) * 0.45
             + sin(uTime * 5.0 + uv.x * 6.0) * 0.15
             + 0.55;
  auroraColor *= mix(1.0, flow, bottomIntensity * 0.65);

  float alpha = intensity * uFadeAmount;
  if (uv.y > 0.35) {
    alpha *= pow(1.0 - (uv.y - 0.35) / 0.65, 2.5);
  }
  alpha = min(alpha * 1.5, 1.0);

  auroraColor = clamp(auroraColor, vec3(0.0), vec3(1.0));

  fragColor = vec4(auroraColor, alpha);
}
`;

const AURORA_VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

function hexToRgbTriplet(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  return [
    Number.parseInt(normalized.slice(0, 2), 16) / 255,
    Number.parseInt(normalized.slice(2, 4), 16) / 255,
    Number.parseInt(normalized.slice(4, 6), 16) / 255,
  ];
}

export function ChatPanelRainbowAurora({
  isActive = true,
  colorStops = ["#0FA958", "#2D6A4F", "#0FA958"],
  amplitude = 2.2,
  blend = 3,
  intensity = 2.4,
  fadeInTime = 0.5,
  fadeOutTime = 0.8,
}: {
  isActive?: boolean;
  colorStops?: [string, string, string];
  amplitude?: number;
  blend?: number;
  intensity?: number;
  fadeInTime?: number;
  fadeOutTime?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const programRef = useRef<Program | null>(null);
  const meshRef = useRef<Mesh | null>(null);
  const frameRef = useRef<number | null>(null);
  const loopRef = useRef<(() => void) | null>(null);
  const targetActiveRef = useRef(isActive ? 1 : 0);
  const fadeRef = useRef(0);
  const colorStopsRef = useRef(colorStops.map(hexToRgbTriplet));
  const settingsRef = useRef({ amplitude, blend, intensity });
  const startTimeRef = useRef(0);
  const lastTimeRef = useRef(0);

  const startLoop = useCallback(() => {
    if (!loopRef.current || frameRef.current !== null) return;
    const now = performance.now();
    if (!startTimeRef.current) startTimeRef.current = now;
    lastTimeRef.current = now;
    frameRef.current = requestAnimationFrame(loopRef.current);
  }, []);

  useEffect(() => {
    targetActiveRef.current = isActive ? 1 : 0;
    if (isActive || fadeRef.current > 0) startLoop();
  }, [isActive, startLoop]);

  useEffect(() => {
    settingsRef.current = { amplitude, blend, intensity };
    const program = programRef.current;
    if (program) {
      program.uniforms.uAmplitude.value = amplitude;
      program.uniforms.uBlend.value = blend;
      program.uniforms.uIntensity.value = intensity;
    }
    startLoop();
  }, [amplitude, blend, intensity, startLoop]);

  useEffect(() => {
    colorStopsRef.current = colorStops.map(hexToRgbTriplet);
    const program = programRef.current;
    if (program) {
      program.uniforms.uColorStops.value = colorStopsRef.current;
    }
    startLoop();
  }, [colorStops, startLoop]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const renderer = new Renderer({
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
    });
    rendererRef.current = renderer;

    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.canvas.style.backgroundColor = "transparent";
    gl.canvas.style.isolation = "isolate";

    const resize = () => {
      if (!root) return;
      const width = root.offsetWidth;
      const height = root.offsetHeight;
      renderer.setSize(width, height);
      const program = programRef.current;
      if (program) {
        program.uniforms.uResolution.value = [width, height];
      }
    };

    const geometry = new Triangle(gl);
    if (geometry.attributes.uv) {
      delete geometry.attributes.uv;
    }

    const program = new Program(gl, {
      vertex: AURORA_VERTEX,
      fragment: AURORA_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: settingsRef.current.amplitude },
        uColorStops: { value: colorStopsRef.current },
        uResolution: { value: [root.offsetWidth, root.offsetHeight] },
        uBlend: { value: settingsRef.current.blend },
        uIntensity: { value: settingsRef.current.intensity },
        uFadeAmount: { value: 0 },
      },
    });
    programRef.current = program;

    const mesh = new Mesh(gl, { geometry, program });
    meshRef.current = mesh;
    root.appendChild(gl.canvas);
    startTimeRef.current = 0;
    lastTimeRef.current = 0;

    const tick = () => {
      const now = performance.now();
      if (!startTimeRef.current) startTimeRef.current = now;
      if (!lastTimeRef.current) lastTimeRef.current = now;

      const delta = 0.001 * (now - lastTimeRef.current);
      lastTimeRef.current = now;

      program.uniforms.uTime.value = 0.001 * (now - startTimeRef.current);

      const fadeRate =
        targetActiveRef.current > fadeRef.current ? 1 / fadeInTime : 1 / fadeOutTime;
      const fadeDelta = targetActiveRef.current - fadeRef.current;
      if (Math.abs(fadeDelta) > 0.001) {
        const direction = targetActiveRef.current > fadeRef.current ? 2 : 1;
        fadeRef.current += fadeDelta * fadeRate * delta * direction;
        fadeRef.current = Math.max(0, Math.min(1, fadeRef.current));
      } else {
        fadeRef.current = targetActiveRef.current;
      }
      program.uniforms.uFadeAmount.value = fadeRef.current;

      const settings = settingsRef.current;
      program.uniforms.uAmplitude.value = settings.amplitude;
      program.uniforms.uBlend.value = settings.blend;
      program.uniforms.uIntensity.value = settings.intensity;
      program.uniforms.uColorStops.value = colorStopsRef.current;

      renderer.render({ scene: mesh });

      const shouldContinue =
        targetActiveRef.current > 0.001 || fadeRef.current > 0.001;
      frameRef.current = shouldContinue ? requestAnimationFrame(tick) : null;
    };

    loopRef.current = tick;
    resize();
    window.addEventListener("resize", resize);
    startLoop();

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      window.removeEventListener("resize", resize);
      if (gl.canvas.parentNode === root) {
        root.removeChild(gl.canvas);
      }
      const loseContext = gl.getExtension("WEBGL_lose_context");
      loseContext?.loseContext();
      rendererRef.current = null;
      programRef.current = null;
      meshRef.current = null;
      loopRef.current = null;
      startTimeRef.current = 0;
      lastTimeRef.current = 0;
    };
  }, [fadeInTime, fadeOutTime, startLoop]);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0"
      aria-hidden
    />
  );
}
