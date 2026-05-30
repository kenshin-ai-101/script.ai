import{a as n,j as N}from"./mdx-alternatives-en-celtx-DeSbAe0w.js";import{R as H,P as W,M as j}from"./Mesh-C6toGJzi.js";import{T as k}from"./Triangle-CEajlzwM.js";import{C as q}from"./Color-DbRiNArN.js";const L=p=>p.map(d=>{const l=new q(d);return[l.r,l.g,l.b]});function D({isActive:p=!1,colorStops:d=["#0FA958","#2D6A4F","#0FA958"],amplitude:l=3,blend:C=4,intensity:y=5,fadeInTime:S=.6,fadeOutTime:F=.8,flowSpeed:U=.35}){const w=n.useRef(L(d)),x=n.useRef({amplitude:l,blend:C,intensity:y}),I=n.useRef(null),T=n.useRef(null),a=n.useRef(null),i=n.useRef(0),f=n.useRef(0),t=n.useRef(null),z=n.useRef(null),A=n.useRef(null),c=n.useRef(0),m=n.useRef(0),s=n.useCallback(()=>{if(!A.current||a.current!==null)return;const o=performance.now();c.current||(c.current=o),m.current=o,a.current=requestAnimationFrame(A.current)},[]);return n.useEffect(()=>{f.current=p?1:0,(p||i.current>0&&a.current===null)&&s()},[p,s]),n.useEffect(()=>{x.current={amplitude:l,blend:C,intensity:y},t.current&&(t.current.uniforms.uAmplitude.value=l,t.current.uniforms.uBlend.value=C,t.current.uniforms.uIntensity&&(t.current.uniforms.uIntensity.value=y)),s()},[l,C,y,s]),n.useEffect(()=>{w.current=L(d),t.current&&(t.current.uniforms.uColorStops.value=w.current),s()},[d,s]),n.useEffect(()=>{const o=I.current;if(!o)return;const h=new H({alpha:!0,premultipliedAlpha:!1,antialias:!0});T.current=h;const e=h.gl;e.clearColor(0,0,0,0),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.canvas.style.backgroundColor="transparent",e.canvas.style.isolation="isolate";const b=()=>{if(!o)return;const u=o.offsetWidth,R=o.offsetHeight;h.setSize(u,R),t.current&&(t.current.uniforms.uResolution.value=[u,R])},g=new k(e);g.attributes.uv&&delete g.attributes.uv;const r=new W(e,{vertex:`#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`,fragment:`#version 300 es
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

  // round 36 \xB7 \u6296\u52A8\u5267\u70C8\u5316 (\u54E5\u62CD\u677F)
  //   noise1 \u4E3B\u5C42: \u65F6\u95F4\u9891\u7387 0.3/0.25 \u2192 0.55/0.45 (\u4E3B\u5F8B\u52A8\u52A0\u5FEB ~80%)
  //   noise2 \u4E2D\u9891: \u65F6\u95F4\u9891\u7387 0.2/0.15 \u2192 0.5/0.35 \xB7 \u632F\u5E45 0.5 \u2192 0.8 (\u4E8C\u9636\u6E4D\u6D41\u52A0\u5F3A)
  //   noise3 \u65B0\u589E\u9AD8\u9891\u6296\u98A4: uv.x*10 + uTime*0.9 \xB7 \u632F\u5E45 0.35 (\u9897\u7C92\u7EA7\u6FC0\u70C8\u611F)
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

  // round 36 \xB7 flow \u6446\u52A8\u52A0\u5267: \u9891\u7387 2.0 \u2192 3.6 (\u66F4\u5FEB\u5F8B\u52A8) \xB7 \u632F\u5E45 0.3 \u2192 0.45 (\u66F4\u660E\u663E\u660E\u6697\u547C\u5438)
  // \u53E0\u52A0\u7B2C\u4E8C\u8C10\u6CE2 (\u9891\u7387 5.0 \xB7 \u632F\u5E45 0.15) \xB7 \u590D\u5408\u6446\u52A8\u8BA9\u6296\u52A8\u4E0D\u518D\u5355\u8C03\u6B63\u5F26, \u66F4\u50CF\u771F\u5B9E\u6781\u5149\u6E4D\u6D41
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
`,uniforms:{uTime:{value:0},uAmplitude:{value:x.current.amplitude},uColorStops:{value:w.current},uResolution:{value:[o.offsetWidth,o.offsetHeight]},uBlend:{value:x.current.blend},uIntensity:{value:x.current.intensity},uFadeAmount:{value:0}}});t.current=r;const B=new j(e,{geometry:g,program:r});z.current=B,o.appendChild(e.canvas),c.current=0,m.current=0;const E=()=>{const u=performance.now();c.current||(c.current=u),m.current||(m.current=u);const R=.001*(u-m.current);m.current=u;const M=.001*(u-c.current);r.uniforms.uTime.value=M;const O=f.current>i.current?1/S:1/F,_=f.current-i.current;if(Math.abs(_)>.001){const G=f.current>i.current?2:1;i.current+=_*O*R*G,i.current=Math.max(0,Math.min(1,i.current))}else i.current=f.current;r.uniforms.uFadeAmount.value=i.current;const v=x.current;r.uniforms.uAmplitude.value!==v.amplitude&&(r.uniforms.uAmplitude.value=v.amplitude),r.uniforms.uBlend.value!==v.blend&&(r.uniforms.uBlend.value=v.blend),r.uniforms.uIntensity&&r.uniforms.uIntensity.value!==v.intensity&&(r.uniforms.uIntensity.value=v.intensity),r.uniforms.uColorStops.value=w.current,h.render({scene:B});const P=f.current>.001||i.current>.001;a.current=P?requestAnimationFrame(E):null};return A.current=E,b(),window.addEventListener("resize",b),s(),()=>{var u;a.current&&cancelAnimationFrame(a.current),window.removeEventListener("resize",b),o&&e.canvas&&e.canvas.parentNode===o&&o.removeChild(e.canvas),(u=e.getExtension("WEBGL_lose_context"))==null||u.loseContext(),T.current=null,t.current=null,z.current=null,A.current=null,a.current=null,c.current=0,m.current=0}},[s,S,F]),N.jsx("div",{ref:I,className:"absolute inset-0 pointer-events-none"})}export{D as default};
