// Draws a frame: optional mirror for wet floors, the scene, light beams in the haze, glow, motion blur, then film-like colour.
import * as THREE from 'three';
import { Rig, U } from './rig.js';

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const V = 'out vec2 u; void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const M = (f, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: 'precision highp float; in vec2 u; layout(location=0) out highp vec4 o;\n' + f, uniforms: un });
const v2 = () => ({ value: new THREE.Vector2() }), tx = () => ({ value: null }), fl = (v = 0) => ({ value: v });

// picture quality steps: [pixel ratio cap, beam buffer scale, beam samples, mirror scale, samples per pixel, crowd share]
export const TIERS = [[1.5, 0.5, 12, 0.6, 4, 1], [1.15, 0.5, 10, 0.5, 4, 1], [1, 0.5, 8, 0.5, 2, 0.8], [0.8, 0.4, 6, 0.35, 2, 0.6], [0.65, 0.34, 5, 0.25, 0, 0.4], [0.5, 0.3, 4, 0, 0, 0.28]];

export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = false; r.setPixelRatio(1); r.autoClear = true; r.setClearColor(0, 1); r.info.autoReset = false;
    this.maxDpr = 2; this.tier = 1; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(tri, null); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const H = { type: THREE.HalfFloatType, depthBuffer: false };
    this.mainRT(4); this.hdr = new THREE.WebGLRenderTarget(4, 4, H); this.vol = new THREE.WebGLRenderTarget(4, 4, H); this.vol2 = new THREE.WebGLRenderTarget(4, 4, H); this.mir = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.b = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, H)); this.c = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, H)); this.st = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, H));
    this.rig = new Rig(this); this.mcam = new THREE.PerspectiveCamera(); this.look = { expo: 1, bloom: 0.085, streak: 0.05, tint: new THREE.Vector3(1, 1, 1), lift: new THREE.Vector3(0, 0, 0), sat: 1, vig: 0.6, grain: 0.016, ca: 0.0012, blur: 0, near: 0, warp: 0 }; this.fade = 1; this.flash = 0; this.prev = new THREE.Matrix4(); this.shots = 0;
    this.mBlur = M(`uniform sampler2D t; uniform vec2 px; void main(){vec4 s=vec4(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)s+=textureLod(t,u+vec2(x,y)*px,0.)*float((2-abs(x))*(2-abs(y)));o=s/16.;}`, { t: tx(), px: v2() });
    // scene + beams, smeared along the camera's own movement
    this.mComb = M(`uniform sampler2D t,v; uniform highp sampler2D d; uniform mat4 now,was; uniform float amt,nearK; uniform vec4 keep; uniform vec2 px; uniform vec4 fog; uniform vec3 eye;
float own(vec2 a,float z){if(keep.z==0.&&keep.w==0.)return 0.;vec4 w=now*vec4(vec3(a,z)*2.-1.,1.);vec3 p=w.xyz/w.w;vec2 q=p.xz-keep.xy;q=vec2(q.x*keep.w-q.y*keep.z,q.x*keep.z+q.y*keep.w);return step(abs(q.x),1.16)*step(abs(q.y),2.55)*step(.05,p.y)*step(p.y,1.4);}
void main(){vec3 c;if(amt>.001){float z=textureLod(d,u,0.).r;vec4 w=now*vec4(vec3(u,z)*2.-1.,1.);w/=w.w;vec4 p=was*w;vec2 q=p.xy/p.w*.5+.5,m=(u-q)*amt;float l=length(m);m*=min(1.,.045/max(l,1e-5));float lin=1./max(1.-z,1e-5);m*=smoothstep(nearK,nearK*1.7+.001,lin)*(1.-own(u,z));
float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 s=vec3(0);float W=0.;for(int i=0;i<9;i++){vec2 a=u-m*((float(i)+n)/9.-.35);float za=textureLod(d,a,0.).r,la=1./max(1.-za,1e-5);float k=smoothstep(nearK,nearK*1.7+.001,la)+.0001;if(nearK<.01)k=1.;k*=1.-.9999*own(a,za);s+=min(textureLod(t,a,0.).rgb,vec3(60.))*k;W+=k;}c=s/W;}else c=min(textureLod(t,u,0.).rgb,vec3(60.));
if(fog.a>0.){float z=textureLod(d,u,0.).r;vec4 w=now*vec4(vec3(u,z)*2.-1.,1.);float L=min(length(w.xyz/w.w-eye),400.);c=mix(c,fog.rgb,1.-exp(-L*fog.a));}
o=vec4(c+textureLod(v,u,0.).rgb,1.);}`, { t: tx(), v: tx(), d: tx(), fog: { value: new THREE.Vector4() }, eye: { value: new THREE.Vector3() }, now: { value: new THREE.Matrix4() }, was: { value: new THREE.Matrix4() }, amt: fl(), nearK: fl(), keep: { value: new THREE.Vector4() }, px: v2() });
    this.mDn = M(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 g(vec2 q){vec3 c=min(textureLod(t,u+q*px,0.).rgb,vec3(30.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.5,1.8,l);}return c;} void main(){vec3 c=g(vec2(0))*.125;for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=g(vec2(x,y))*.125+g(vec2(x,y)*2.)*.03125;c+=(g(vec2(2,0))+g(vec2(-2,0))+g(vec2(0,2))+g(vec2(0,-2)))*.0625;o=vec4(c,1);}`, { t: tx(), px: v2(), first: fl() });
    this.mUp = M(`uniform sampler2D t,k; uniform vec2 px; uniform float w; void main(){vec3 c=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)c+=textureLod(t,u+vec2(x,y)*px,0.).rgb*float((2-abs(x))*(2-abs(y)))/16.;o=vec4(textureLod(k,u,0.).rgb+c*w,1);}`, { t: tx(), k: tx(), px: v2(), w: fl(0.92) });
    this.mSt = M(`uniform sampler2D t; uniform vec2 px; uniform float k; void main(){vec3 c=vec3(0);float W=0.;for(int i=-7;i<8;i++){float w=exp(-float(i*i)*.045);c+=textureLod(t,u+vec2(float(i)*px.x*k,0),0.).rgb*w;W+=w;}o=vec4(c/W,1);}`, { t: tx(), px: v2(), k: fl(1) });
    this.mOut = M(`uniform sampler2D t,b,s; uniform float T,fade,expo,bloom,streak,sat,vig,grain,ca,flash; uniform vec3 tint,lift; uniform vec2 px;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec2 q=u-.5;float e=dot(q,q);vec2 k=q*e*ca*8.;vec3 c=vec3(textureLod(t,u+k,0.).r,textureLod(t,u,0.).g,textureLod(t,u-k,0.).b);c+=textureLod(b,u,0.).rgb*bloom+textureLod(s,u,0.).rgb*streak*vec3(.75,.9,1.2);c+=flash;c*=expo;c*=1.-e*vig;c=c*tint+lift;float l=dot(c,vec3(.25,.65,.1));c=max(mix(vec3(l),c,sat),0.);c=aces(c*1.9);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
float g=fract(sin(dot(gl_FragCoord.xy+T*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*grain*(1.-.6*l)+g/255.;o=vec4(c*fade,1.);}`, { t: { value: this.hdr.texture }, b: tx(), s: { value: this.st[1].texture }, T: fl(), fade: fl(1), expo: fl(1), bloom: fl(), streak: fl(), sat: fl(1), vig: fl(), grain: fl(), ca: fl(), flash: fl(), tint: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3() }, px: v2() });
    this.mirror = null; this.size(innerWidth, innerHeight);
  }
  mainRT(samples) { this.main?.dispose(); this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.samples = samples; }
  get conf() { return TIERS[this.tier]; }
  size(w, h) {
    const [cap, vs, n, ms, sm] = this.conf, d = Math.min(devicePixelRatio || 1, cap, this.maxDpr), W = this.w = Math.max(2, Math.round(w * d)), H = this.h = Math.max(2, Math.round(h * d)); this.cw = w; this.ch = h;
    if (sm !== this.samples) this.mainRT(sm); this.r.setSize(W, H, false); this.main.setSize(W, H); this.hdr.setSize(W, H); this.vol.setSize(Math.max(2, W * vs | 0), Math.max(2, H * vs | 0)); this.vol2.setSize(this.vol.width, this.vol.height); this.mir.setSize(Math.max(2, W * ms | 0), Math.max(2, H * ms | 0));
    const f = (k, t) => t.setSize(Math.max(2, W >> k), Math.max(2, H >> k)); this.b.forEach((t, i) => f(i + 1, t)); this.c.forEach((t, i) => f(i + 1, t)); this.st.forEach(t => t.setSize(Math.max(2, W >> 3), Math.max(2, H >> 2))); this.rig.steps(n); U.uRes.value.set(W, H);
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  /** mirror: null or {y, n} - a flat floor to reflect in */
  render(scene, cam, t) {
    const r = this.r, L = this.look, P = (m, s) => m.uniforms.px.value.set(1 / s.width, 1 / s.height); r.info.reset(); U.uT.value = t; cam.updateMatrixWorld(); this.rig.upload();
    if (this.mirror && this.conf[3] > 0) this.drawMirror(scene, cam); U.uMirOn.value = this.mirror && this.conf[3] > 0 ? 1 : 0;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    this.rig.draw(cam, this.main.depthTexture, this.vol); this.mBlur.uniforms.t.value = this.vol.texture; P(this.mBlur, this.vol); this.pass(this.mBlur, this.vol2);
    const C = this.mComb.uniforms; C.t.value = this.main.texture; C.v.value = this.vol2.texture; C.d.value = this.main.depthTexture; const vp = (this.vp ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.cut) { this.prev.copy(vp); this.cut = false; } C.now.value.copy(vp).invert(); C.was.value.copy(this.prev); C.amt.value = L.blur; C.fog.value.set(...(this.fog?.c || [0, 0, 0]), this.fog?.k || 0); C.eye.value.setFromMatrixPosition(cam.matrixWorld); C.nearK.value = L.near; C.keep.value.set(...(this.keep || [0, 0, 0, 0])); this.pass(this.mComb, this.hdr); this.prev.copy(vp);
    let src = this.hdr; this.b.forEach((b, i) => { const d = this.mDn.uniforms; d.t.value = src.texture; d.first.value = i ? 0 : 1; P(this.mDn, src); this.pass(this.mDn, b); src = b; });
    for (let i = 4; i >= 0; i--) { const d = this.mUp.uniforms; d.t.value = src.texture; d.k.value = this.b[i].texture; P(this.mUp, src); this.pass(this.mUp, this.c[i]); src = this.c[i]; }
    const S = this.mSt.uniforms; S.t.value = this.b[2].texture; S.k.value = 1; P(this.mSt, this.st[0]); this.pass(this.mSt, this.st[0]); S.t.value = this.st[0].texture; S.k.value = 5; this.pass(this.mSt, this.st[1]);
    const O = this.mOut.uniforms; O.b.value = src.texture; O.T.value = t % 10; O.fade.value = this.fade; O.flash.value = this.flash; for (const k of ['expo', 'bloom', 'streak', 'sat', 'vig', 'grain', 'ca']) O[k].value = L[k]; O.tint.value.copy(L.tint); O.lift.value.copy(L.lift); this.pass(this.mOut, null);
  }
  drawMirror(scene, cam) {
    const { y = 0 } = this.mirror, m = this.mcam, n = new THREE.Vector3(0, 1, 0), p = cam.getWorldPosition(new THREE.Vector3()), d = cam.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())); if (p.y < y + 0.01) return;
    m.projectionMatrix.copy(cam.projectionMatrix); m.near = cam.near; m.far = cam.far; m.position.set(p.x, 2 * y - p.y, p.z); m.up.set(up.x, -up.y, up.z).multiplyScalar(-1); m.up.set(-up.x, up.y, -up.z); m.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); m.up.set(0, 1, 0); m.updateMatrixWorld(); m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // cut away everything below the floor
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(0, y - 0.02, 0)).applyMatrix4(m.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements, qx = (Math.sign(c.x) + e[8]) / e[0], qy = (Math.sign(c.y) + e[9]) / e[5], qw = (1 + e[10]) / e[14]; c.multiplyScalar(2 / (c.x * qx + c.y * qy - c.z + c.w * qw)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    const hide = this.mirror.hide || []; hide.forEach(o => { o.visible = false; }); U.uMirPass.value = 1; U.uMirT.value = null; this.r.setRenderTarget(this.mir); this.r.clear(); this.r.render(scene, m); U.uMirPass.value = 0; U.uMirT.value = this.mir.texture; hide.forEach(o => { o.visible = true; });
  }
}
/** soft light shapes for leather, metal and paint to reflect: a few glowing panels in a dark room */
export function studio(r, { c = [1, 0.9, 0.8], d = [0.35, 0.5, 1], k = 1, floor = 0.02 } = {}) {
  const s = new THREE.Scene(), g = new THREE.PMREMGenerator(r), B = (w, h, x, y, z, col, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...col).multiplyScalar(m * k), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }; s.add(new THREE.Mesh(new THREE.SphereGeometry(40), new THREE.MeshBasicMaterial({ color: new THREE.Color(floor, floor, floor), side: 1 })));
  B(14, 2.2, 0, 14, 6, c, 9); B(14, 2.2, 0, 13, -8, c, 7); B(2, 12, 15, 5, 3, d, 4); B(2, 12, -15, 5, -2, c, 4); B(1.2, 9, 9, 4, -13, c, 8); B(1.2, 9, -9, 4, 13, d, 4); for (let i = 0; i < 7; i++) B(0.9, 0.9, -12 + i * 4, 10, 12, c, 22); const t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}
// lowers the picture quality by itself if the computer cannot keep up, and raises it again if there is room
export class Pacer {
  constructor(e) { this.e = e; this.slow = 0; this.n = 0; this.ms = 16; this.lock = false; }
  tick(ms) {
    this.ms = this.ms * 0.95 + ms * 0.05; if (this.lock || document.visibilityState !== 'visible' || ms > 250) return; if (++this.n < 60) return; this.slow = this.slow * 0.96 + (ms > 21.5 ? 0.04 : 0);
    if (this.slow > 0.45 && this.e.tier < TIERS.length - 1) { this.e.tier++; this.slow = 0; this.n = 0; this.e.size(innerWidth, innerHeight); this.onchange?.(); }
  }
}
