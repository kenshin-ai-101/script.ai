import{a as r,j as on}from"./mdx-alternatives-en-celtx-DeSbAe0w.js";import{R as sn,P as ln,M as cn}from"./Mesh-C6toGJzi.js";import{T as un}from"./Texture-C4yHUItP.js";import{T as fn}from"./Triangle-CEajlzwM.js";const $=`#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
}
`,nn=`#version 300 es
precision highp float;
precision highp int;

out vec4 fragColor;

uniform vec2  uResolution;
uniform float uTime;

uniform float uIntensity;
uniform float uSpeed;
uniform int   uAnimType;
uniform vec2  uMouse;
uniform int   uColorCount;
uniform float uDistort;
uniform vec2  uOffset;
uniform sampler2D uGradient;
uniform float uNoiseAmount;
uniform int   uRayCount;

float hash21(vec2 p){
    p = floor(p);
    float f = 52.9829189 * fract(dot(p, vec2(0.065, 0.005)));
    return fract(f);
}

mat2 rot30(){ return mat2(0.8, -0.5, 0.5, 0.8); }

float layeredNoise(vec2 fragPx){
    vec2 p = mod(fragPx + vec2(uTime * 30.0, -uTime * 21.0), 1024.0);
    vec2 q = rot30() * p;
    float n = 0.0;
    n += 0.40 * hash21(q);
    n += 0.25 * hash21(q * 2.0 + 17.0);
    n += 0.20 * hash21(q * 4.0 + 47.0);
    n += 0.10 * hash21(q * 8.0 + 113.0);
    n += 0.05 * hash21(q * 16.0 + 191.0);
    return n;
}

vec3 rayDir(vec2 frag, vec2 res, vec2 offset, float dist){
    float focal = res.y * max(dist, 1e-3);
    return normalize(vec3(2.0 * (frag - offset) - res, focal));
}

float edgeFade(vec2 frag, vec2 res, vec2 offset){
    vec2 toC = frag - 0.5 * res - offset;
    float r = length(toC) / (0.5 * min(res.x, res.y));
    float x = clamp(r, 0.0, 1.0);
    float q = x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
    float s = q * 0.5;
    s = pow(s, 1.5);
    float tail = 1.0 - pow(1.0 - s, 2.0);
    s = mix(s, tail, 0.2);
    float dn = (layeredNoise(frag * 0.15) - 0.5) * 0.0015 * s;
    return clamp(s + dn, 0.0, 1.0);
}

mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,-s, 0.0,s,c); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,s, 0.0,1.0,0.0, -s,0.0,c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c,-s,0.0, s,c,0.0, 0.0,0.0,1.0); }

vec3 sampleGradient(float t){
    t = clamp(t, 0.0, 1.0);
    return texture(uGradient, vec2(t, 0.5)).rgb;
}

vec2 rot2(vec2 v, float a){
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c) * v;
}

float bendAngle(vec3 q, float t){
    float a = 0.8 * sin(q.x * 0.55 + t * 0.6)
            + 0.7 * sin(q.y * 0.50 - t * 0.5)
            + 0.6 * sin(q.z * 0.60 + t * 0.7);
    return a;
}

void main(){
    vec2 frag = gl_FragCoord.xy;
    float t = uTime * uSpeed;
    float jitterAmp = 0.1 * clamp(uNoiseAmount, 0.0, 1.0);
    vec3 dir = rayDir(frag, uResolution, uOffset, 1.0);
    float marchT = 0.0;
    vec3 col = vec3(0.0);
    float n = layeredNoise(frag);
    vec4 c = cos(t * 0.2 + vec4(0.0, 33.0, 11.0, 0.0));
    mat2 M2 = mat2(c.x, c.y, c.z, c.w);
    float amp = clamp(uDistort, 0.0, 50.0) * 0.15;

    mat3 rot3dMat = mat3(1.0);
    if(uAnimType == 1){
      vec3 ang = vec3(t * 0.31, t * 0.21, t * 0.17);
      rot3dMat = rotZ(ang.z) * rotY(ang.y) * rotX(ang.x);
    }
    mat3 hoverMat = mat3(1.0);
    if(uAnimType == 2){
      vec2 m = uMouse * 2.0 - 1.0;
      vec3 ang = vec3(m.y * 0.6, m.x * 0.6, 0.0);
      hoverMat = rotY(ang.y) * rotX(ang.x);
    }

    for (int i = 0; i < 6; ++i) {
        vec3 P = marchT * dir;
        P.z -= 2.0;
        float rad = length(P);
        vec3 Pl = P * (10.0 / max(rad, 1e-6));

        if(uAnimType == 0){
            Pl.xz *= M2;
        } else if(uAnimType == 1){
      Pl = rot3dMat * Pl;
        } else {
      Pl = hoverMat * Pl;
        }

        float stepLen = min(rad - 0.3, n * jitterAmp) + 0.1;

        float grow = smoothstep(0.35, 3.0, marchT);
        float a1 = amp * grow * bendAngle(Pl * 0.6, t);
        float a2 = 0.5 * amp * grow * bendAngle(Pl.zyx * 0.5 + 3.1, t * 0.9);
        vec3 Pb = Pl;
        Pb.xz = rot2(Pb.xz, a1);
        Pb.xy = rot2(Pb.xy, a2);

        float rayPattern = smoothstep(
            0.5, 0.7,
            sin(Pb.x + cos(Pb.y) * cos(Pb.z)) *
            sin(Pb.z + sin(Pb.y) * cos(Pb.x + t))
        );

        if (uRayCount > 0) {
            float ang = atan(Pb.y, Pb.x);
            float comb = 0.5 + 0.5 * cos(float(uRayCount) * ang);
            comb = pow(comb, 3.0);
            rayPattern *= smoothstep(0.15, 0.95, comb);
        }

        vec3 spectralDefault = 1.0 + vec3(
            cos(marchT * 3.0 + 0.0),
            cos(marchT * 3.0 + 1.0),
            cos(marchT * 3.0 + 2.0)
        );

        float tRay = fract(marchT * 0.8);
        vec3 userGradient = 2.0 * sampleGradient(tRay);
        vec3 spectral = (uColorCount > 0) ? userGradient : spectralDefault;
        vec3 base = (0.05 / (0.4 + stepLen))
                  * smoothstep(5.0, 0.0, rad)
                  * spectral;

        col += base * rayPattern;
        marchT += stepLen;
    }

    col *= edgeFade(frag, uResolution, uOffset);
    col *= uIntensity;

    float luminance = dot(col, vec3(0.299, 0.587, 0.114));
    float alpha = clamp(luminance, 0.0, 1.0);

    fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}`,en=`#version 300 es
precision highp float;
precision highp int;

out vec4 fragColor;

uniform vec2  uResolution;
uniform float uTime;

uniform float uIntensity;
uniform float uSpeed;
uniform int   uAnimType;
uniform vec2  uMouse;
uniform int   uColorCount;
uniform float uDistort;
uniform vec2  uOffset;
uniform sampler2D uGradient;
uniform float uNoiseAmount;
uniform int   uRayCount;

float hash21(vec2 p){
    p = floor(p);
    float f = 52.9829189 * fract(dot(p, vec2(0.065, 0.005)));
    return fract(f);
}

mat2 rot30(){ return mat2(0.8, -0.5, 0.5, 0.8); }

float layeredNoise(vec2 fragPx){
    vec2 p = mod(fragPx + vec2(uTime * 30.0, -uTime * 21.0), 1024.0);
    vec2 q = rot30() * p;
    float n = 0.0;
    n += 0.40 * hash21(q);
    n += 0.25 * hash21(q * 2.0 + 17.0);
    n += 0.20 * hash21(q * 4.0 + 47.0);
    n += 0.10 * hash21(q * 8.0 + 113.0);
    n += 0.05 * hash21(q * 16.0 + 191.0);
    return n;
}

vec3 rayDir(vec2 frag, vec2 res, vec2 offset, float dist){
    float focal = res.y * max(dist, 1e-3);
    return normalize(vec3(2.0 * (frag - offset) - res, focal));
}

float edgeFade(vec2 frag, vec2 res, vec2 offset){
    vec2 toC = frag - 0.5 * res - offset;
    float r = length(toC) / (0.5 * min(res.x, res.y));
    float x = clamp(r, 0.0, 1.0);
    float q = x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
    float s = q * 0.5;
    s = pow(s, 1.5);
    float tail = 1.0 - pow(1.0 - s, 2.0);
    s = mix(s, tail, 0.2);
    float dn = (layeredNoise(frag * 0.15) - 0.5) * 0.0015 * s;
    return clamp(s + dn, 0.0, 1.0);
}

mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,-s, 0.0,s,c); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,s, 0.0,1.0,0.0, -s,0.0,c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c,-s,0.0, s,c,0.0, 0.0,0.0,1.0); }

vec3 sampleGradient(float t){
    t = clamp(t, 0.0, 1.0);
    return texture(uGradient, vec2(t, 0.5)).rgb;
}

vec2 rot2(vec2 v, float a){
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c) * v;
}

float bendAngle(vec3 q, float t){
    float a = 0.8 * sin(q.x * 0.55 + t * 0.6)
            + 0.7 * sin(q.y * 0.50 - t * 0.5)
            + 0.6 * sin(q.z * 0.60 + t * 0.7);
    return a;
}

void main(){
    vec2 frag = gl_FragCoord.xy;
    float t = uTime * uSpeed;
    float jitterAmp = 0.1 * clamp(uNoiseAmount, 0.0, 1.0);
    vec3 dir = rayDir(frag, uResolution, uOffset, 1.0);
    float marchT = 0.0;
    vec3 col = vec3(0.0);
    float n = layeredNoise(frag);
    vec4 c = cos(t * 0.2 + vec4(0.0, 33.0, 11.0, 0.0));
    mat2 M2 = mat2(c.x, c.y, c.z, c.w);
    float amp = clamp(uDistort, 0.0, 50.0) * 0.15;

    mat3 rot3dMat = mat3(1.0);
    if(uAnimType == 1){
      vec3 ang = vec3(t * 0.31, t * 0.21, t * 0.17);
      rot3dMat = rotZ(ang.z) * rotY(ang.y) * rotX(ang.x);
    }
    mat3 hoverMat = mat3(1.0);
    if(uAnimType == 2){
      vec2 m = uMouse * 2.0 - 1.0;
      vec3 ang = vec3(m.y * 0.6, m.x * 0.6, 0.0);
      hoverMat = rotY(ang.y) * rotX(ang.x);
    }

    for (int i = 0; i < 12; ++i) {
        vec3 P = marchT * dir;
        P.z -= 2.0;
        float rad = length(P);
        vec3 Pl = P * (10.0 / max(rad, 1e-6));

        if(uAnimType == 0){
            Pl.xz *= M2;
        } else if(uAnimType == 1){
      Pl = rot3dMat * Pl;
        } else {
      Pl = hoverMat * Pl;
        }

        float stepLen = min(rad - 0.3, n * jitterAmp) + 0.1;

        float grow = smoothstep(0.35, 3.0, marchT);
        float a1 = amp * grow * bendAngle(Pl * 0.6, t);
        float a2 = 0.5 * amp * grow * bendAngle(Pl.zyx * 0.5 + 3.1, t * 0.9);
        vec3 Pb = Pl;
        Pb.xz = rot2(Pb.xz, a1);
        Pb.xy = rot2(Pb.xy, a2);

        float rayPattern = smoothstep(
            0.5, 0.7,
            sin(Pb.x + cos(Pb.y) * cos(Pb.z)) *
            sin(Pb.z + sin(Pb.y) * cos(Pb.x + t))
        );

        if (uRayCount > 0) {
            float ang = atan(Pb.y, Pb.x);
            float comb = 0.5 + 0.5 * cos(float(uRayCount) * ang);
            comb = pow(comb, 3.0);
            rayPattern *= smoothstep(0.15, 0.95, comb);
        }

        vec3 spectralDefault = 1.0 + vec3(
            cos(marchT * 3.0 + 0.0),
            cos(marchT * 3.0 + 1.0),
            cos(marchT * 3.0 + 2.0)
        );

        float tRay = fract(marchT * 0.8);
        vec3 userGradient = 2.0 * sampleGradient(tRay);
        vec3 spectral = (uColorCount > 0) ? userGradient : spectralDefault;
        vec3 base = (0.05 / (0.4 + stepLen))
                  * smoothstep(5.0, 0.0, rad)
                  * spectral;

        col += base * rayPattern;
        marchT += stepLen;
    }

    col *= edgeFade(frag, uResolution, uOffset);
    col *= uIntensity;

    float luminance = dot(col, vec3(0.299, 0.587, 0.114));
    float alpha = clamp(luminance, 0.0, 1.0);

    fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}`,tn=u=>{let o=u.trim();if(o.startsWith("#")&&(o=o.slice(1)),o.length===3){const h=o[0],w=o[1],M=o[2];o=h+h+w+w+M+M}const c=parseInt(o,16);return isNaN(c)||o.length!==6&&o.length!==8?[1,1,1]:[(c>>16&255)/255,(c>>8&255)/255,(255&c)/255]},F=u=>{if(u==null)return 0;if(typeof u=="number")return u;const o=String(u).trim(),c=parseFloat(o.replace("px",""));return isNaN(c)?0:c},an={alpha:!0,depth:!0,stencil:!1,antialias:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1,powerPreference:"default"},B=r.memo(({intensity:u=2,speed:o=.5,animationType:c="rotate3d",colors:h,distort:w=0,paused:M=!1,offset:g={x:0,y:0},hoverDampness:O=0,rayCount:j,mixBlendMode:y="lighten",performanceMode:S="normal"})=>{const U=r.useRef(null),N=r.useRef(null),T=r.useRef(null),X=r.useRef([.5,.5]),rn=r.useRef([.5,.5]),H=r.useRef(M),E=r.useRef(null),Z=r.useRef(O),W=r.useRef(!0),D=r.useRef(null),I=r.useRef(null);return r.useEffect(()=>{H.current=M},[M]),r.useEffect(()=>{Z.current=O},[O]),r.useEffect(()=>{const e=U.current;if(!e)return;const P=S==="high"?.5:1,a=S==="high"?nn:en,L=(function(){const t=document.createElement("canvas");try{return t.getContext("webgl2",an)||t.getContext("webgl",an)?t:null}catch{return null}})();if(!L)return;let x;try{x=new sn({canvas:L,dpr:P,alpha:!0,antialias:!1})}catch{return}T.current=x;const n=x.gl;if(!n)return;n.enable(n.BLEND),n.blendFunc(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA),n.clearColor(0,0,0,0),n.canvas.style.position="absolute",n.canvas.style.inset="0",n.canvas.style.width="100%",n.canvas.style.height="100%",n.canvas.style.mixBlendMode=y&&y!=="none"?y:"",e.appendChild(n.canvas);const m=new Uint8Array([255,255,255,255]),f=new un(n,{image:m,width:1,height:1,generateMipmaps:!1,flipY:!1});f.minFilter=n.LINEAR,f.magFilter=n.LINEAR,f.wrapS=n.CLAMP_TO_EDGE,f.wrapT=n.CLAMP_TO_EDGE,E.current=f;const l=new ln(n,{vertex:$,fragment:a,uniforms:{uResolution:{value:[1,1]},uTime:{value:0},uIntensity:{value:1},uSpeed:{value:1},uAnimType:{value:0},uMouse:{value:[.5,.5]},uColorCount:{value:0},uDistort:{value:0},uOffset:{value:[0,0]},uGradient:{value:f},uNoiseAmount:{value:.8},uRayCount:{value:0}}});N.current=l;const i=new fn(n),_=new cn(n,{geometry:i,program:l});I.current=i,D.current=_;const C=()=>{const t=e.clientWidth||1,s=e.clientHeight||1;x.setSize(t,s),l.uniforms.uResolution.value=[n.drawingBufferWidth,n.drawingBufferHeight]};let v=null;"ResizeObserver"in window?(v=new ResizeObserver(C),v.observe(e)):window.addEventListener("resize",C),C();const k=t=>{const s=e.getBoundingClientRect(),p=(t.clientX-s.left)/Math.max(s.width,1),R=(t.clientY-s.top)/Math.max(s.height,1);X.current=[Math.min(Math.max(p,0),1),Math.min(Math.max(R,0),1)]};e.addEventListener("pointermove",k,{passive:!0});let q=null;"IntersectionObserver"in window&&(q=new IntersectionObserver(t=>{t[0]&&(W.current=t[0].isIntersecting)},{root:null,threshold:.01}),q.observe(e));const J=()=>{};document.addEventListener("visibilitychange",J);let G=0,K=performance.now(),Q=0;const Y=t=>{const s=.001*Math.max(0,t-K);K=t;const p=W.current&&!document.hidden;if(H.current||(Q+=s),!p)return void(G=requestAnimationFrame(Y));const R=.02+.5*Math.max(0,Math.min(1,Z.current)),b=1-Math.exp(-s/R),z=X.current,d=rn.current;d[0]+=(z[0]-d[0])*b,d[1]+=(z[1]-d[1])*b,l.uniforms.uMouse.value=d,l.uniforms.uTime.value=Q,x.render({scene:D.current}),G=requestAnimationFrame(Y)};return G=requestAnimationFrame(Y),()=>{var t,s,p,R,b,z,d,V;cancelAnimationFrame(G),e.removeEventListener("pointermove",k),v==null||v.disconnect(),v||window.removeEventListener("resize",C),q==null||q.disconnect(),document.removeEventListener("visibilitychange",J);try{e.removeChild(n.canvas)}catch{}try{(s=(t=D.current)==null?void 0:t.remove)==null||s.call(t)}catch{}try{(R=(p=I.current)==null?void 0:p.remove)==null||R.call(p)}catch{}try{(z=(b=N.current)==null?void 0:b.remove)==null||z.call(b)}catch{}try{const A=(d=T.current)==null?void 0:d.gl;A&&((V=E.current)!=null&&V.texture)&&A.deleteTexture(E.current.texture)}catch{}N.current=null,T.current=null,E.current=null,D.current=null,I.current=null}},[S]),r.useEffect(()=>{var P,a;const e=(a=(P=T.current)==null?void 0:P.gl)==null?void 0:a.canvas;e&&(e.style.mixBlendMode=y&&y!=="none"?y:"")},[y]),r.useEffect(()=>{const e=N.current,P=T.current,a=E.current;if(!e||!P||!a)return;e.uniforms.uIntensity.value=u??1,e.uniforms.uSpeed.value=o??1,e.uniforms.uAnimType.value={rotate:0,rotate3d:1,hover:2}[c??"rotate"],e.uniforms.uDistort.value=typeof w=="number"?w:0;const L=F(g==null?void 0:g.x),x=F(g==null?void 0:g.y);e.uniforms.uOffset.value=[L,x],e.uniforms.uRayCount.value=Math.max(0,Math.floor(j??0));let n=0;if(Array.isArray(h)&&h.length>0){const m=P.gl,f=h.slice(0,64);n=f.length;const l=new Uint8Array(4*n);for(let i=0;i<n;i++){const[_,C,v]=tn(f[i]);l[4*i+0]=Math.round(255*_),l[4*i+1]=Math.round(255*C),l[4*i+2]=Math.round(255*v),l[4*i+3]=255}a.image=l,a.width=n,a.height=1,a.minFilter=m.LINEAR,a.magFilter=m.LINEAR,a.wrapS=m.CLAMP_TO_EDGE,a.wrapT=m.CLAMP_TO_EDGE,a.flipY=!1,a.generateMipmaps=!1,a.format=m.RGBA,a.type=m.UNSIGNED_BYTE,a.needsUpdate=!0}else n=0;e.uniforms.uColorCount.value=n},[u,o,c,h,w,g,j]),on.jsx("div",{className:"w-full h-full relative overflow-hidden",ref:U})});B.displayName="PrismaticBurst";export{B as PrismaticBurst,B as default,nn as fragmentShaderHigh,en as fragmentShaderNormal,tn as hexToRgb01,F as toPx,$ as vertexShader};
