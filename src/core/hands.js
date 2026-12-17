// The performer's hands, with real fingers. Six poses (relaxed, grip, open, point, fist, cup) are blended on the graphics card.
import * as THREE from 'three';
import { lit } from './rig.js';
let D = null; const ORDER = ['relax', 'grip', 'open', 'point', 'fist', 'cup'];
export async function loadHands(base = './') {
  if (D) return D; const [m, b] = await Promise.all([fetch(base + 'hands.json').then(r => r.json()), fetch(base + 'hands.bin').then(r => r.arrayBuffer())]); const TY = { i2: Int16Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array }, get = ([o, n, t]) => new TY[t](b, o, n);
  // all poses go into one texture: one row block per pose, position+shade then normal+tone
  const n = m.n, W = 256, H = Math.ceil(n / W), tex = new Float32Array(W * H * ORDER.length * 2 * 4), tone = get(m.tone); ORDER.forEach((k, j) => { const q = m.poses[k], p = get(q.p), nn = get(q.n), a = get(q.a); for (let i = 0; i < n; i++) { const o = (j * 2 * H * W + i) * 4, r = ((j * 2 + 1) * H * W + i) * 4; for (let c = 0; c < 3; c++) { tex[o + c] = p[i * 3 + c] / 32767 * 0.25; tex[r + c] = nn[i * 3 + c] / 127; } tex[o + 3] = a[i] / 255; tex[r + 3] = tone[i] / 255; } });
  const t = new THREE.DataTexture(tex, W, H * ORDER.length * 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; const R = m.rest, rest = new THREE.Matrix4().set(R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1);
  const geo = new THREE.BufferGeometry(), open = get(m.poses.relax.p), v = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) v[i] = open[i] / 32767 * 0.25; geo.setAttribute('position', new THREE.BufferAttribute(v, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(get(m.poses.relax.n), 3, true)); geo.setIndex(new THREE.BufferAttribute(get(m.i), 1));
  const left = geo.clone(), ix = new Uint16Array(get(m.i)); for (let i = 0; i < ix.length; i += 3) { const s = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = s; } left.setIndex(new THREE.BufferAttribute(ix, 1));
  return D = { tex: t, H, geo: { R: geo, L: left }, rest: new THREE.Quaternion().setFromRotationMatrix(rest), mic: m.mic, joints: m.joints };
}
export const handData = () => D;
/** one hand. Its own axes: +Z along the fingers, +Y out of the back of the hand, thumb towards -X on the right hand and +X on the left */
export class Hand {
  constructor(side, skin = 0x3b2116) {
    this.side = side; this.w = [1, 0, 0, 0, 0, 0]; this.to = [1, 0, 0, 0, 0, 0]; const u = this.u = { uHT: { value: D.tex }, uHW: { value: new Float32Array(this.w) }, uHH: { value: D.H }, uHS: { value: side === 'L' ? -1 : 1 } };
    const m = lit(new THREE.MeshStandardMaterial({ color: skin, roughness: 0.62, envMapIntensity: 0.5 }), { key: 'hand', uniforms: u, vHead: 'uniform sampler2D uHT;uniform float uHW[6];uniform int uHH;uniform float uHS;varying float vAo;varying float vTone;varying vec3 vHp;\nvoid handAt(out vec3 p,out vec3 n,out float a,out float t){ivec2 q=ivec2(gl_VertexID&255,gl_VertexID>>8);p=vec3(0.);n=vec3(0.);a=0.;t=0.;for(int i=0;i<6;i++){float w=uHW[i];if(w<.002)continue;vec4 A=texelFetch(uHT,q+ivec2(0,i*2*uHH),0),B=texelFetch(uHT,q+ivec2(0,(i*2+1)*uHH),0);p+=A.xyz*w;a+=A.w*w;n+=B.xyz*w;t+=B.w*w;}p.x*=uHS;n.x*=uHS;n=length(n)>1e-4?normalize(n):vec3(0.,1.,0.);}',
      vs: 'vec3 hp,hn;float ha,ht;handAt(hp,hn,ha,ht);transformed=hp;vHp=hp;vAo=ha;vTone=ht;', fHead: 'varying float vAo;varying float vTone;varying vec3 vHp;float n3(vec3 p){return textureLod(uNoise,p,0.).r;}vec3 hb(vec3 n,float h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);if(abs(d)<1e-12)return n;vec3 m=abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2);float l=length(m);return l<1e-12?n:mix(n,m/l,smoothstep(.0025,.0006,length(a)+length(b)));}',
      color: 'float ao1=clamp(vAo,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(2.9,2.75,2.6)+vec3(.02,.008,.004),vTone*.62);diffuseColor.rgb*=(.84+.32*n3(vHp*17.))*mix(.22,1.,ao1*sqrt(ao1));', rough: 'roughnessFactor=mix(.60,.70,vTone)+.14*(n3(vHp*23.)-.5)+.25*(1.-vAo);', normal: '{vec3 k=vHp;normal=hb(normal,sin(k.x*610.+2.3*sin(k.z*390.))*sin(k.z*560.+1.9*sin(k.y*440.+k.x*300.))*.00005+sin(k.x*1500.+k.y*900.)*sin(k.z*1700.+sin(k.x*800.))*.00002);}', end: 'outgoingLight*=mix(.5,1.,vAo);if(!(outgoingLight.r<1e4))outgoingLight=diffuseColor.rgb;outgoingLight=min(outgoingLight,diffuseColor.rgb*5.+vec3(.05));outgoingLight+=diffuseColor.rgb*vec3(1.,.5,.35)*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.10;' });
    const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 hp0,objectNormal;float ha0,ht0;handAt(hp0,objectNormal,ha0,ht0);'); };
    this.mesh = new THREE.Mesh(D.geo[side], m); this.mesh.frustumCulled = false; this.group = new THREE.Group(); this.group.add(this.mesh);
  }
  /** pose by name, or a mix: {open: .7, relax: .3} */
  pose(p) { this.to.fill(0); if (typeof p === 'string') this.to[ORDER.indexOf(p)] = 1; else for (const [k, v] of Object.entries(p)) this.to[ORDER.indexOf(k)] = v; }
  update(dt, speed = 11) { const k = 1 - Math.exp(-dt * speed); let s = 0; for (let i = 0; i < 6; i++) { this.w[i] += (this.to[i] - this.w[i]) * k; s += this.w[i]; } for (let i = 0; i < 6; i++) this.u.uHW.value[i] = this.w[i] / s; }
}
