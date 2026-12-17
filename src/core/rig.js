// The lighting rig. Every lamp lights surfaces and, if it has haze, draws a real beam: the ray through each pixel is cut against the cone and the light along it is added up.
// Two things can block light: one box (a stage platform) and one standing figure (the performer).
import * as THREE from 'three';
export const NL = 24, NB = 128; // lamps that light surfaces, beams that can be drawn
const arr = (n, f = () => new THREE.Vector4()) => Array.from({ length: n }, f);

function noise3(n = 32) { // soft tiling noise for drifting haze
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, oct = k => { const g = new Float32Array(k * k * k).map(rnd); return (x, y, z) => { x *= k; y *= k; z *= k; const i = x | 0, j = y | 0, l = z | 0, f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - l), a = (p, q, r) => g[(p % k) + (q % k) * k + (r % k) * k * k], m = (p, q, t) => p + (q - p) * t; return m(m(m(a(i, j, l), a(i + 1, j, l), u), m(a(i, j + 1, l), a(i + 1, j + 1, l), u), v), m(m(a(i, j, l + 1), a(i + 1, j, l + 1), u), m(a(i, j + 1, l + 1), a(i + 1, j + 1, l + 1), u), v), w); }; };
  const A = oct(4), B = oct(8), C = oct(16), d = new Uint16Array(n * n * n); for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[i++] = THREE.DataUtils.toHalfFloat(A(x / n, y / n, z / n) * 0.5 + B(x / n, y / n, z / n) * 0.32 + C(x / n, y / n, z / n) * 0.18);
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export const U = {
  uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uLp: { value: arr(NL) }, uLd: { value: arr(NL) }, uLc: { value: arr(NL) }, uLn: { value: 0 }, uNoise: { value: noise3() },
  uOcc: { value: new THREE.Matrix4() }, uOccH: { value: new THREE.Vector4(1, 1, 1, 0) }, uMan: { value: new THREE.Vector4(0, -99, 0, 0) },
  uMirT: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirOn: { value: 0 }, uMirPass: { value: 0 }, uHaze: { value: 1 }, uBeat: { value: 0 }, uPulse: { value: 0 }, uKick: { value: 0 },
};
/** shared light code: include in any shader that should be lit by the rig */
export const LIGHT = /* glsl */`
#ifndef RIGL
#define RIGL
uniform vec4 uLp[${NL}]; uniform vec4 uLd[${NL}]; uniform vec4 uLc[${NL}]; uniform int uLn; uniform mat4 uOcc; uniform vec4 uOccH, uMan;
float blocked(vec3 p,vec3 l){ // light blocked by the platform or the performer, 1 = clear
 float k=1.;
 if(uOccH.w>.5){vec3 a=(uOcc*vec4(p,1.)).xyz,b=(uOcc*vec4(l,1.)).xyz-a;vec3 ib=1./(b+sign(b)*1e-5+1e-6),n=ib*a,q=abs(ib)*uOccH.xyz,t1=-n-q,t2=-n+q;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn<tf&&tf>.002&&tn<1.&&tn>-.5){float e=(tf-tn)*length(b);k=1.-smoothstep(0.,.5,e);}}
 if(uMan.w>0.){vec3 d=l-p;vec3 m=uMan.xyz-p;float L=length(d.xz)+1e-4;vec2 u=d.xz/L;float s=dot(m.xz,u);if(s>.06&&s<L){float o=abs(m.x*u.y-m.z*u.x),y=p.y+d.y*s/L-uMan.y;float w=mix(.20,.10,smoothstep(.2,1.8,y))+.012*s;k*=1.-.85*(1.-smoothstep(w*.5,w*1.6,o))*smoothstep(-.05,.02,y)*(1.-smoothstep(uMan.w-.12,uMan.w,y))*(1.-smoothstep(2.,14.,s));}}
 return k;}
vec3 rigAt(int i,vec3 p,out vec3 dir){vec3 d=uLp[i].xyz-p;float r2=dot(d,d),R=uLp[i].w;dir=vec3(0,1,0);if(r2>R*R)return vec3(0);float r=sqrt(r2);dir=d/r;float f=1.-r2/(R*R);f*=f;float c=dot(-dir,uLd[i].xyz),s=uLd[i].w<-1.5?1.:smoothstep(uLd[i].w,uLc[i].w,c);return uLc[i].rgb*(f*s/(1.+r2*.012));}
#endif
`;
// Standard three.js materials, with our lamps added
export function lit(m, extra = {}) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r); for (const k of ['uLp', 'uLd', 'uLc', 'uLn', 'uOcc', 'uOccH', 'uMan', 'uT', 'uNoise', 'uMirT', 'uMirM', 'uMirOn', 'uMirPass', 'uRes', 'uBeat', 'uPulse']) s.uniforms[k] = U[k]; Object.assign(s.uniforms, extra.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vOp;\n' + (extra.vHead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;\n' + (extra.vs || '')).replace('#include <fog_vertex>', `#include <fog_vertex>\n{vec4 ww=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nww=instanceMatrix*ww;\n#endif\nvWp=(modelMatrix*ww).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vOp;uniform float uT,uMirOn,uMirPass,uBeat,uPulse;uniform vec2 uRes;uniform highp sampler3D uNoise;uniform sampler2D uMirT;uniform mat4 uMirM;\n' + LIGHT + (extra.fHead || ''));
    if (extra.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + extra.color);
    if (extra.rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + extra.rough);
    if (extra.normal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + extra.normal);
    if (extra.emissive) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + extra.emissive);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#if defined( RE_Direct )
for(int i=0;i<uLn;i++){vec3 ld;vec3 lc=rigAt(i,vWp,ld);if(lc.r+lc.g+lc.b<.0005)continue;lc*=blocked(vWp,uLp[i].xyz);IncidentLight il;il.color=lc*3.14159;il.direction=normalize((viewMatrix*vec4(ld,0.)).xyz);il.visible=true;RE_Direct(il,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
#endif
#include <lights_fragment_end>`);
    if (extra.end) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', extra.end + '\n#include <opaque_fragment>');
  }; const key = (extra.key || '') + (extra.vs || '').length + (extra.color || '').length + (extra.emissive || '').length + (extra.end || '').length; m.customProgramCacheKey = () => 'rig' + key; return m;
}
export class Lamp {
  constructor(o = {}) { this.p = new THREE.Vector3(); this.d = new THREE.Vector3(0, -1, 0); this.c = new THREE.Color(1, 1, 1); this.k = 1; this.beam = 1; this.angle = 0.09; this.range = 60; this.len = 45; this.r0 = 0.12; this.light = false; this.lightK = 1; this.on = true; this.point = false; this.soft = 0.5; Object.assign(this, o); }
  aim(x, y, z) { if (x.isVector3) this.d.copy(x); else this.d.set(x, y, z); this.d.sub(this.p).normalize(); return this; }
}
export class Rig {
  constructor(e) {
    this.e = e; this.lamps = []; const g = new THREE.InstancedBufferGeometry(), c = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false); c.translate(0, 0.5, 0); g.index = c.index; g.setAttribute('position', c.attributes.position);
    this.a = ['iP', 'iD', 'iC', 'iE'].map(n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }); g.instanceCount = 0; this.g = g;
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, defines: { STEPS: 10 }, uniforms: { ...U, uD: { value: null }, uIP: { value: new THREE.Matrix4() }, uIV: { value: new THREE.Matrix4() } },
      vertexShader: `in vec4 iP,iD,iC,iE; flat out vec4 P,D,C,E; out vec4 clip; void main(){P=iP;D=iD;C=iC;E=iE;vec3 d=iD.xyz,a=abs(d.y)<.95?vec3(0,1,0):vec3(1,0,0),x=normalize(cross(a,d)),z=cross(d,x);float y=position.y*iP.w,r=(iE.x+y*iD.w)*1.12;vec3 w=iP.xyz+d*(y-.05)+(x*position.x+z*position.z)*r;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);clip=gl_Position;}`,
      fragmentShader: `precision highp float;precision highp sampler3D; flat in vec4 P,D,C,E; in vec4 clip; layout(location=0) out highp vec4 o; uniform highp sampler2D uD; uniform sampler3D uNoise; uniform mat4 uIP,uIV; uniform float uT,uHaze; uniform vec2 uRes; ${LIGHT}
void main(){vec2 q=clip.xy/clip.w*.5+.5;float z=textureLod(uD,q,0.).r;vec4 v=uIP*vec4(vec3(q,z)*2.-1.,1.);v/=v.w;vec3 w=(uIV*v).xyz,ro=cameraPosition,rd=w-ro;float far=length(rd);rd/=far;
// where the view ray is inside the (cut-off) cone
float ta=D.w,a0=E.x/max(ta,1e-4);vec3 ap=P.xyz-D.xyz*a0,co=ro-ap;float c2=1./(1.+ta*ta),dv=dot(rd,D.xyz),cv=dot(co,D.xyz),A=dv*dv-c2,B=2.*(dv*cv-dot(rd,co)*c2),Cc=cv*cv-dot(co,co)*c2,h=B*B-4.*A*Cc,t0,t1;bool in0=Cc>0.&&cv>0.;
if(h<0.){if(!in0)discard;t0=0.;t1=far;}else{h=sqrt(h);float x=(-B-h)/(2.*A),y=(-B+h)/(2.*A);if(x>y){float s=x;x=y;y=s;}bool hx=cv+x*dv>0.,hy=cv+y*dv>0.;if(hx&&hy){if(A<0.){t0=x;t1=y;}else{if(in0){t0=0.;t1=x>0.?x:1e5;if(x<0.&&y>0.){t0=0.;t1=y;}}else{t0=y;t1=1e5;}if(A>0.&&!in0){t0=dv>0.?y:0.;t1=dv>0.?1e5:x;}}}else if(hx){t0=dv>0.?x:0.;t1=dv>0.?1e5:x;}else if(hy){t0=dv>0.?y:0.;t1=dv>0.?1e5:y;}else discard;}
t0=max(t0,0.);t1=min(t1,far);float s0=(a0-cv)/dv,s1=(a0+P.w-cv)/dv;if(s0>s1){float s=s0;s0=s1;s1=s;}t0=max(t0,s0);t1=min(t1,s1);if(t1<=t0)discard;
float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+fract(uT*7.13))),dt=(t1-t0)/float(STEPS),sum=0.;
for(int i=0;i<STEPS;i++){vec3 p=ro+rd*(t0+(float(i)+n)*dt);float y=dot(p-ap,D.xyz),r=length(p-ap-D.xyz*y)/(y*ta),l=y-a0;float e=1.-smoothstep(1.-E.y,1.,r);e*=(.35+1.1*exp(-r*r*5.));float f=1.-l/P.w;float g=e*f*f/(1.+y*y*ta*ta*E.z);vec3 k=p*.045+vec3(uT*.012,-uT*.02,uT*.008);float m=textureLod(uNoise,k,0.).r*.65+textureLod(uNoise,k*3.1+.3,0.).r*.35;g*=mix(1.,smoothstep(.25,.8,m)*2.,.62);if(E.w>.5)g*=blocked(p,P.xyz-D.xyz*a0*.2);sum+=g;}
float toward=max(dot(rd,-D.xyz),0.);float ph=.8+2.2*pow(toward,5.)+9.*pow(toward,60.);o=vec4(C.rgb*C.w*sum*dt*ph*uHaze*.21,1.);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh);
  }
  steps(n) { if (this.mat.defines.STEPS !== n) { this.mat.defines.STEPS = n; this.mat.needsUpdate = true; } }
  clear() { this.lamps = []; U.uOccH.value.w = 0; U.uMan.value.w = 0; }
  add(o) { const l = new Lamp(o); this.lamps.push(l); return l; }
  upload() {
    let n = 0, b = 0; const [P, D, C, E] = this.a.map(a => a.array);
    for (const l of this.lamps) {
      if (!l.on || l.k <= 0.002) continue; if (l.light && n < NL) { U.uLp.value[n].set(l.p.x, l.p.y, l.p.z, l.range); U.uLd.value[n].set(l.d.x, l.d.y, l.d.z, l.point ? -2 : Math.cos(Math.min(1.5, l.angle * 1.15))); const k = l.k * l.lightK; U.uLc.value[n].set(l.c.r * k, l.c.g * k, l.c.b * k, Math.cos(l.angle * (1 - l.soft))); n++; }
      if (l.beam > 0 && !l.point && b < NB) { const o = b * 4; P[o] = l.p.x; P[o + 1] = l.p.y; P[o + 2] = l.p.z; P[o + 3] = l.len; D[o] = l.d.x; D[o + 1] = l.d.y; D[o + 2] = l.d.z; D[o + 3] = Math.tan(l.angle); C[o] = l.c.r; C[o + 1] = l.c.g; C[o + 2] = l.c.b; C[o + 3] = l.k * l.beam; E[o] = l.r0; E[o + 1] = l.soft; E[o + 2] = 0.06; E[o + 3] = l.shadow ? 1 : 0; b++; }
    }
    U.uLn.value = n; this.g.instanceCount = b; this.a.forEach(a => { a.needsUpdate = true; });
  }
  draw(cam, depth, to) { const u = this.mat.uniforms; u.uD.value = depth; u.uIP.value.copy(cam.projectionMatrixInverse); u.uIV.value.copy(cam.matrixWorld); const r = this.e.r; r.setRenderTarget(to); r.clear(); if (this.g.instanceCount || this.extra) r.render(this.scene, cam); }
}
