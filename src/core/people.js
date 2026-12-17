// Bodies and movement: one detailed performer (or party guest) at a time, and crowds of thousands drawn in a few calls.
import * as THREE from 'three';
import { U, LIGHT, lit } from './rig.js';
import { loadHands, handData, Hand } from './hands.js';

export let PD = null; // people data, filled by loadPeople
const NB = 21, B = {};
export const SKIN = [0x3a2318, 0x5a3a28, 0x7a5038, 0x9c6b4c, 0xbd8a66, 0xd8ab86, 0xe6c2a0];
const TY = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array, u4: Uint32Array, i2: Int16Array };

export async function loadPeople(base = './') {
  if (PD) return PD; await loadHands(base); const [m, b] = await Promise.all([fetch(base + 'people.json').then(r => r.json()), fetch(base + 'people.bin').then(r => r.arrayBuffer())]);
  const get = ([o, n, t]) => new TY[t](b, o, n), geo = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(get(m.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(m.n), 3, true)); g.setIndex(new THREE.BufferAttribute(get(m.i), 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(get(m.j), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(m.w), 4, true)); g.setAttribute('ao', new THREE.BufferAttribute(get(m.a), 1, true)); if (m.part) g.setAttribute('part', new THREE.BufferAttribute(get(m.part), 1)); return g; };
  m.bones.forEach((n, i) => { B[n] = i; }); const clips = {}; for (const [n, c] of Object.entries(m.clips)) { const q = get(c.q), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / 32767; clips[n] = { n: c.n, q: f, r: get(c.r), speed: c.speed }; }
  const ye = {}; for (const [n, p] of Object.entries(m.bodies.ye.parts)) ye[n] = geo(p); const crowd = {}; for (const [n, c] of Object.entries(m.crowd)) crowd[n] = { J: c.joints, lod: c.lod.map(geo) };
  return PD = { parent: m.parent, J: m.bodies.ye.joints, ye, crowd, clips };
}
const e0 = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
const L = { RArm: 10, RFore: 11, RHand: 12 };

/** One animated skeleton. Clips cross-fade; the right hand can be held at the mouth with a microphone. */
export class Actor {
  constructor(J) {
    this.J = J.map(p => new THREE.Vector3(...p)); this.G = Array.from({ length: NB }, () => new THREE.Quaternion()); this.P = this.J.map(p => p.clone()); this.group = new THREE.Group(); this.bones = this.J.map((p, i) => { const b = new THREE.Bone(); b.position.copy(p); this.group.add(b); return b; });
    this.skel = new THREE.Skeleton(this.bones, this.J.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))); this.layers = []; this.mic = 0; this.micTo = 0; this.headYaw = 0; this.headPitch = 0; this.lean = 0; this.bob = 0; this.stand = 0; this.sk = 0; this.side = Math.random() < 0.5 ? 1 : -1; this.sway = Math.random() * 9; this.play('idle', { fade: 0 });
  }
  /** beats: how many beats one loop should last (keeps the move on the music) */
  play(name, { fade = 0.3, rate = 1, beats = 0, once = false, at = 0 } = {}) { const c = this.layers[0]; if (c && c.name === name && !once) { c.rate = rate; c.beats = beats; return c; } const l = { name, c: PD.clips[name], t: at, rate, beats, w: fade ? 0 : 1, fade, once }; this.layers.unshift(l); if (this.layers.length > 4) this.layers.pop(); return l; }
  get clip() { return this.layers[0].name; }
  update(dt, beat = 0) {
    const a = this.layers; for (const l of a) { l.w = Math.min(1, l.w + (l.fade ? dt / l.fade : 1)); if (l.beats) l.f = ((beat / l.beats) % 1 + 1) % 1 * l.c.n; else { l.t += dt * l.rate; l.f = l.once ? Math.min(l.t * 30, l.c.n - 1.01) : ((l.t * 30) % l.c.n + l.c.n) % l.c.n; } }
    const k = a.findIndex(l => l.w >= 1); if (k >= 0) a.length = k + 1; this.done = a[0].once && a[0].t * 30 >= a[0].c.n - 2;
    const loc = this.loc ||= Array.from({ length: NB }, () => new THREE.Quaternion()); let rx = 0, ry = 0, rz = 0;
    for (let i = a.length - 1; i >= 0; i--) { const l = a[i], c = l.c, f = Math.floor(l.f) % c.n, g = l.once ? Math.min(f + 1, c.n - 1) : (f + 1) % c.n, u = l.f - Math.floor(l.f), w = i === a.length - 1 ? 1 : l.w * l.w * (3 - 2 * l.w); for (let b = 0; b < NB; b++) { q0.fromArray(c.q, (f * NB + b) * 4); q1.fromArray(c.q, (g * NB + b) * 4); if (q0.dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q0.slerp(q1, u); if (w === 1) loc[b].copy(q0); else loc[b].slerp(q0, w); } const r = n => c.r[f * 3 + n] * (1 - u) + c.r[g * 3 + n] * u; rx = rx * (1 - w) + r(0) * w; ry = ry * (1 - w) + r(1) * w; rz = rz * (1 - w) + r(2) * w; }
    this.sk += (this.stand - this.sk) * Math.min(1, dt * 6); if (this.sk > 0.002) { this.sway += dt; const s = this.sk * this.sk * (3 - 2 * this.sk), w = this.side * (1 + 0.25 * Math.sin(this.sway * 0.31)), X = (b, a, z = 0) => loc[b].slerp(q0.setFromEuler(e0.set(a, 0, z)), s); rx = rx * (1 - s) + 0.022 * w * s; ry = ry * (1 - s) - 0.006 * s; rz *= 1 - s; X(0, 0, -0.02 * w); X(1, 0.02 + 0.008 * Math.sin(this.sway * 1.7), 0.035 * w); for (const [b, k] of [[13, w > 0 ? 0 : 1], [17, w > 0 ? 1 : 0]]) { X(b, -0.16 * k, (b === 13 ? 0.03 : -0.03) + 0.02 * w); X(b + 1, 0.25 * k + 0.02); X(b + 2, -0.09 * k - 0.02); X(b + 3, 0); } if (this.arms === undefined) this.arms = 0; this.arms += ((this.clip === 'idle' ? 1 : 0) - this.arms) * Math.min(1, dt * 5); const ak = s * this.arms; if (ak > 0.01) for (const [sh, g] of [[5, 1], [9, -1]]) { const J0 = this.J; loc[sh].slerp(q1.identity(), ak * 0.7); v1.copy(J0[sh + 2]).sub(J0[sh + 1]).normalize(); q0.setFromUnitVectors(v1, v2.set(g * 0.16, -1, 0.02 + 0.015 * Math.sin(this.sway * 1.1 + sh)).normalize()); loc[sh + 1].slerp(q0, ak); v1.copy(J0[sh + 3]).sub(J0[sh + 2]).normalize(); v2.copy(J0[sh + 2]).sub(J0[sh + 1]).normalize(); q0.setFromUnitVectors(v1, v2); e0.set(-0.28, 0, 0); q1.setFromEuler(e0).multiply(q0); loc[sh + 2].slerp(q1, ak); loc[sh + 3].slerp(q1.identity(), ak * 0.8); } }
    const G = this.G, P = this.P, J = this.J; if (this.lean) loc[1].premultiply(q0.setFromAxisAngle(v0.set(1, 0, 0), this.lean)); if (this.headYaw || this.headPitch) { loc[4].premultiply(q0.setFromEuler(new THREE.Euler(this.headPitch, this.headYaw * 0.6, 0))); loc[3].premultiply(q0.setFromAxisAngle(v0.set(0, 1, 0), this.headYaw * 0.4)); }
    for (let b = 0; b < NB; b++) { const p = PD.parent[b]; if (p < 0) { G[b].copy(loc[b]); P[b].copy(J[b]); P[b].x += rx; P[b].y += ry + this.bob; P[b].z += rz; } else { G[b].copy(G[p]).multiply(loc[b]); P[b].copy(J[b]).sub(J[p]).applyQuaternion(G[p]).add(P[p]); } }
    this.mic += (this.micTo - this.mic) * Math.min(1, dt * 7); if (this.mic > 0.01) this.holdMic(this.mic);
    this.writeBones();
  }
  writeBones() { const { G, P } = this; for (let b = 0; b < NB; b++) { this.bones[b].position.copy(P[b]); this.bones[b].quaternion.copy(G[b]); } }
  holdMic(w) { // two-bone reach: wrist goes where the microphone needs it, elbow stays low
    const { G, P, J } = this, h = G[4], mouth = v0.set(...(this.micAt || [0, -0.03, 0.125])).applyQuaternion(h).add(P[4]), Z = new THREE.Vector3(0.10, 0.66, -0.74).applyQuaternion(h).normalize(), F = new THREE.Vector3(0.86, 0.42, 0.28).applyQuaternion(h); F.addScaledVector(Z, -F.dot(Z)).normalize();
    const X = F.clone().negate(), Y = new THREE.Vector3().crossVectors(Z, X), Q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(X, Y, Z)), T = mouth.clone().addScaledVector(Z, -0.135).sub(v1.set(-0.092, -0.028, 0.005).applyQuaternion(Q));
    const S = P[L.RArm], l1 = J[10].distanceTo(J[11]), l2 = J[11].distanceTo(J[12]), d = T.clone().sub(S), D = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize(); const pole = new THREE.Vector3(-0.55, -0.9, 0.12).applyQuaternion(G[2]); pole.addScaledVector(d, -pole.dot(d)).normalize(); const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), e = S.clone().addScaledVector(d, a).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
    const aim = (from, to, up) => { const x = v2.copy(from).sub(to).normalize().clone(), y = up.clone().addScaledVector(x, -up.dot(x)).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, z)); };
    const qa = aim(S, e, new THREE.Vector3(0, 0.3, -1).applyQuaternion(G[2])), W = S.clone().addScaledVector(d, D), qf = aim(e, W, v3.set(0, 1, 0).applyQuaternion(Q).lerp(new THREE.Vector3(0, 0, -1).applyQuaternion(G[2]), 0.45).clone());
    G[10].slerp(qa, w); P[11].copy(J[11]).sub(J[10]).applyQuaternion(G[10]).add(P[10]); G[11].slerp(qf, w); P[12].copy(J[12]).sub(J[11]).applyQuaternion(G[11]).add(P[11]); G[12].slerp(Q, w);
  }
}
const aoHead = { vHead: 'attribute float ao;varying float vAo;', vs: 'vAo=ao;', fHead: `varying float vAo;
float n3(vec3 p){return textureLod(uNoise,p,0.).r;} vec3 bump(vec3 n,float h,float k){vec3 a=dFdx(vWp),b=dFdy(vWp);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-k*g);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yxz+19.19);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}` };
/** cloth, leather, skin, rubber and the jewelled/mirrored masks */
export function stuff(o) {
  const { c = 0x111111, r = 0.8, m = 0, kind = 'cloth', sheen = 0 } = o, mat = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: o.two ? THREE.DoubleSide : THREE.FrontSide }); mat.envMapIntensity = 1;
  const weave = { cloth: 'diffuseColor.rgb*=.86+.28*n3(vOp*6.);', denim: 'float tf=(vOp.x+vOp.y*1.6+vOp.z)*900.;float tw=sin(tf)*smoothstep(1.6,.4,fwidth(tf));diffuseColor.rgb*=(.8+.4*n3(vOp*5.))*(1.+.12*tw)*mix(1.25,.8,smoothstep(.2,.9,n3(vOp*2.3+.4)));', leather: 'diffuseColor.rgb*=.85+.3*n3(vOp*9.);', skin: 'diffuseColor.rgb*=.92+.16*n3(vOp*11.);', rubber: '', tiles: '', puffer: '' }[kind];
  const seam = { denim: 1, leather: 1, puffer: 0, cloth: 0 }[kind] && o.zip; const line = 'float zx=vOp.x,zz=vOp.z;float zip=zz>0.?smoothstep(.0035,.0015,abs(zx)):0.;float st=zz>0.?smoothstep(.0016,.0006,abs(abs(zx)-.016))*step(.35,fract(vOp.y*110.)):0.;float yk=smoothstep(.003,.001,abs(vOp.y-1.335-abs(zx)*.12))*step(abs(zx),.19);diffuseColor.rgb*=1.-.75*zip-.45*yk;diffuseColor.rgb+=vec3(.10,.085,.06)*st;'; const normal = { cloth: 'normal=bump(normal,n3(vOp*9.)*.0012,1.);', denim: 'normal=bump(normal,n3(vOp*8.)*.0016,1.);', leather: 'normal=bump(normal,n3(vOp*14.)*.0006+n3(vOp*5.)*.003,1.);', skin: 'normal=bump(normal,n3(vOp*40.)*.0007,1.);', rubber: '', tiles: 'vec3 cq=vOp*vec3(95.,95.,95.),ci=floor(cq),cf=abs(fract(cq)-.5);normal=normalize(normal+h33(ci)*.42);float gr=smoothstep(.5,.42,max(min(cf.x,max(cf.y,cf.z)),min(cf.y,cf.z)));', puffer: 'normal=bump(normal,abs(sin(vOp.y*46.+n3(vOp*2.)*1.5))*.022+n3(vOp*6.)*.006,1.);' }[kind];
  return lit(mat, { ...aoHead, key: kind + (seam ? 'z' : ''), color: `diffuseColor.rgb*=mix(.28,1.,vAo*vAo);\n${weave}${seam ? line : ''}`, normal, end: `outgoingLight*=mix(.55,1.,vAo);${sheen ? `outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*${sheen.toFixed(2)};` : ''}` });
}
export class Body extends Actor {
  /** parts: {partName: materialOptions} from the performer wardrobe */
  constructor(parts) { super(PD.J); this.loc = Array.from({ length: NB }, () => new THREE.Quaternion()); this.meshes = {}; this.wear(parts); }
  update(dt, beat) { super.update(dt, beat); this.hands(dt); }
  /** the detailed hands follow the wrist bones */
  hands(dt) { if (!this.handR) return; const D = handData(), q = D.rest; for (const [h, b, s] of [[this.handR, 12, 1], [this.handL, 8, -1]]) { h.group.position.copy(this.P[b]); h.group.quaternion.copy(this.G[b]).multiply(q0.set(q.x, s * q.y, s * q.z, q.w)); h.update(dt); } }
  wear(parts) {
    for (const m of Object.values(this.meshes)) { this.group.remove(m); m.material.dispose(); } this.meshes = {};
    const ho = parts.hands; if (!this.handR) { this.handR = new Hand('R'); this.handL = new Hand('L'); this.handR.pose('grip'); this.group.add(this.handR.group, this.handL.group); } for (const x of [this.handR, this.handL]) { x.group.visible = !!ho; if (ho) { x.mesh.material.color.set(ho.c); } } for (const [n, o] of Object.entries(parts)) { const g = PD.ye[n]; if (!g || n === 'hands') continue; const s = new THREE.SkinnedMesh(g, stuff(o)); s.frustumCulled = false; s.bind(this.skel, new THREE.Matrix4()); this.group.add(s); this.meshes[n] = s; } if (!this.micM) this.makeMic(); return this;
  }
  makeMic() { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.011, 0.17, 20), lit(new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.42, metalness: 0.5 }))), b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 24, 18), lit(new THREE.MeshStandardMaterial({ color: 0x8a8a8c, roughness: 0.32, metalness: 1 }), { key: 'grille', fHead: 'float gx(vec3 p){return step(.35,fract(p.x*260.+p.y*260.))*step(.35,fract(p.y*260.-p.x*260.));}', color: 'diffuseColor.rgb*=.35+.65*gx(vOp);' })), c = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.003, 8, 28), a.material); a.rotation.x = Math.PI / 2; a.position.z = 0.01; b.position.z = 0.118; b.scale.set(1, 1, 1.12); c.position.z = 0.108; g.add(a, b, c); const M = handData().mic, d = new THREE.Vector3(...M.d); g.position.set(...M.p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); this.handR.group.add(g); this.micM = g; }
}
/** a guest built from the crowd bodies, full detail */
export class Guest extends Actor {
  constructor(combo, look) {
    super(PD.crowd[combo].J); const c = look, cols = [c.skin, c.top, c.legs, c.hair, c.shoe, c.sole, 0x111111].map(x => new THREE.Color(x)), mat = lit(new THREE.MeshStandardMaterial({ roughness: 0.8 }), { key: 'guest', vHead: aoHead.vHead + 'attribute float part;flat varying float vPart;', vs: 'vAo=ao;vPart=part;', fHead: aoHead.fHead + 'uniform vec3 uCol[7];flat varying float vPart;', uniforms: { uCol: { value: cols } }, color: 'int pi=int(vPart+.5);diffuseColor.rgb=uCol[pi]*mix(.28,1.,vAo*vAo)*(.88+.24*n3(vOp*7.));', rough: 'if(vPart<.5)roughnessFactor=.55;if(vPart>3.5&&vPart<4.5)roughnessFactor=.6;', normal: 'normal=bump(normal,n3(vOp*32.)*.0014+n3(vOp*9.)*.003,1.);', end: 'outgoingLight*=mix(.6,1.,vAo);' });
    const s = new THREE.SkinnedMesh(PD.crowd[combo].lod[0], mat); s.frustumCulled = false; s.bind(this.skel, new THREE.Matrix4()); this.group.add(s); this.mesh = s;
  }
}
// ---- crowd ----
const CALM = ['idle', 'listen', 'nod', 'nod'], WILD = ['jump', 'hands', 'clap', 'hype', 'jump', 'dance3', 'hands', 'nod'], USED = [...new Set([...CALM, ...WILD, 'phone', 'dance2', 'dance4', 'talk'])], BEATS = { jump: 1, hands: 4, clap: 1, hype: 1, nod: 1, phone: 8 };
let shared = null;
function setup() {
  if (shared) return shared; let rows = 0; const info = {}; for (const n of USED) { info[n] = [rows, PD.clips[n].n, BEATS[n] || 0, 0]; rows += PD.clips[n].n; } const W = 64, d = new Float32Array(W * rows * 4), a = new Actor(PD.J), T = new THREE.Vector3(), M = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  for (const n of USED) for (let f = 0; f < PD.clips[n].n; f++) { a.layers = []; a.play(n, { fade: 0, at: f / 30 + 1e-4 }); a.update(0); for (let b = 0; b < NB; b++) { M.compose(a.P[b], a.G[b], one); T.copy(a.J[b]).negate(); M.multiply(m4.makeTranslation(T.x, T.y, T.z)); const e = M.elements, o = ((info[n][0] + f) * W + b * 3) * 4; for (let r = 0; r < 3; r++) { d[o + r * 4] = e[r]; d[o + r * 4 + 1] = e[4 + r]; d[o + r * 4 + 2] = e[8 + r]; d[o + r * 4 + 3] = e[12 + r]; } } }
  const t = new THREE.DataTexture(d, W, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
  // the far-away figure: a dozen flat-sided blocks, still moving with the same bones
  const p = [], nn = [], ix = [], j = [], w = [], ao = [], part = [], J = PD.J, prism = (a, b, ra, rb, n, bone, pt, sq = 1) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), x = new THREE.Vector3(1, 0, 0); if (Math.abs(D.clone().normalize().x) > 0.8) x.set(0, 1, 0); const z = new THREE.Vector3().crossVectors(x, D).normalize(); x.crossVectors(D, z).normalize(); const s = p.length / 3; for (let i = 0; i < n; i++) for (const [u, r] of [[0, ra], [1, rb]]) { const g = i / n * Math.PI * 2, o = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(z, Math.sin(g) * sq), q = A.clone().addScaledVector(D, u).addScaledVector(o, r); p.push(q.x, q.y, q.z); nn.push(o.x * 127, o.y * 127, o.z * 127); j.push(bone, 0, 0, 0); w.push(255, 0, 0, 0); ao.push(220); part.push(pt); } for (let i = 0; i < n; i++) { const k = (i + 1) % n; ix.push(s + i * 2, s + i * 2 + 1, s + k * 2, s + k * 2, s + i * 2 + 1, s + k * 2 + 1); } for (let i = 1; i < n - 1; i++) ix.push(s + 1, s + i * 2 + 1 + 2, s + i * 2 + 1); };
  prism([0, 0.95, 0], [0, 1.5, 0], 0.2, 0.215, 6, 2, 1, 0.62); prism([0, 1.5, 0.02], [0, 1.6, 0.03], 0.2, 0.06, 6, 2, 1, 0.6); prism([0, 1.57, 0.05], [0, 1.7, 0.05], 0.065, 0.095, 6, 4, 0); prism([0, 1.7, 0.04], [0, 1.83, 0.03], 0.1, 0.05, 6, 4, 3); for (const [s, i] of [[1, 6], [-1, 10]]) { prism(J[i], J[i + 1], 0.07, 0.06, 4, i, 1); prism(J[i + 1], [J[i + 2][0] + s * 0.1, J[i + 2][1], J[i + 2][2]], 0.05, 0.045, 4, i + 1, 0); } for (const i of [13, 17]) { prism(J[i], J[i + 1], 0.12, 0.1, 4, i, 2); prism(J[i + 1], [J[i + 2][0], 0, J[i + 2][2]], 0.1, 0.1, 4, i + 1, 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nn), 3, true)); g.setIndex(ix); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(j), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(w), 4, true)); g.setAttribute('ao', new THREE.BufferAttribute(new Uint8Array(ao), 1, true)); g.setAttribute('part', new THREE.BufferAttribute(new Uint8Array(part), 1));
  return shared = { tex: t, info, far: g };
}
const POSE = /* glsl */`
uniform sampler2D uBones,uWho,uWho2; uniform float uT,uBeatN,uEn,uPh,uWave; uniform vec4 uCalm[4],uWild[8],uPhone; in float id;
vec4 row(vec4 c,float s,int b,int r){float n=c.z>0.?(uBeatN/c.z+(c.z>1.5?floor(s*2.)*.5:0.)+(s-.5)*.09):(uT*30./c.y+s*7.3);float f=floor(fract(n)*c.y);return texelFetch(uBones,ivec2(b*3+r,int(c.x+f)),0);}
mat4 boneM(vec4 A,vec4 C,float w,float s,int b){mat4 m=mat4(0.);m[3][3]=1.;for(int r=0;r<3;r++){vec4 v=w<.99?row(A,s,b,r):vec4(0);if(w>.01){vec4 q=row(C,s,b,r);v=mix(v,q,w);}m[0][r]=v.x;m[1][r]=v.y;m[2][r]=v.z;m[3][r]=v.w;}return m;}
void who(out vec4 P,out vec4 Q,out vec4 A,out vec4 C,out float w,out float ph){ivec2 t=ivec2(int(id+.5)&255,int(id+.5)>>8);P=texelFetch(uWho,t,0);Q=texelFetch(uWho2,t,0);A=uCalm[int(Q.x*3.999)];C=uWild[int(Q.y*7.999)];ph=step(1.-uPh,fract(Q.x*7.7+Q.y*3.1));float wv=uWave>0.?.35*smoothstep(.75,1.,sin(atan(P.x,P.z)*1.+uT*1.6)):0.;w=smoothstep(fract(Q.y*5.3)-.12,fract(Q.y*5.3)+.12,uEn+wv);if(ph>.5){C=uPhone;w=1.;}
#ifdef FAR
w=step(.5,w);
#endif
}`;
export class Crowd {
  /** people: flat list [x, y, z, yaw, ...] */
  constructor(e, people, { bright = 1, share = 1 } = {}) {
    this.e = e; const S = setup(), n = this.n = people.length / 4, H = Math.ceil(n / 256), a = new Float32Array(256 * H * 4), b = new Float32Array(256 * H * 4); a.set(people); let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; this.kind = new Uint8Array(n); this.keep = new Float32Array(n);
    for (let i = 0; i < n; i++) { b[i * 4] = rnd(); b[i * 4 + 1] = rnd(); b[i * 4 + 2] = 0.92 + rnd() * 0.14; b[i * 4 + 3] = rnd(); this.kind[i] = rnd() * 4; this.keep[i] = rnd(); } const tx = d => { const t = new THREE.DataTexture(d, 256, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }; this.pos = a; this.tA = tx(a); this.tB = tx(b); this.share = share; this.energy = 0.3; this.phones = 0; this.wave = 0; this.group = new THREE.Group();
    const I = S.info; this.u = { ...U, uBones: { value: S.tex }, uWho: { value: this.tA }, uWho2: { value: this.tB }, uBeatN: { value: 0 }, uEn: { value: 0.3 }, uPh: { value: 0 }, uWave: { value: 0 }, uAmb: { value: new THREE.Color(0.012, 0.012, 0.016) }, uBright: { value: bright }, uCalm: { value: CALM.map(k => new THREE.Vector4(...I[k])) }, uWild: { value: WILD.map(k => new THREE.Vector4(...I[k])) }, uPhone: { value: new THREE.Vector4(...I.phone) } };
    const mk = far => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: far ? { FAR: 1 } : {}, uniforms: this.u, vertexShader: `${LIGHT}\n${POSE}\nin vec4 skinIndex,skinWeight;in float ao,part;uniform vec3 uAmb;out vec3 col;
vec3 pal(float h,float p){if(p<.5){vec3 a=mix(vec3(.045,.024,.015),vec3(.11,.055,.033),smoothstep(0.,.4,h));return mix(a,vec3(.50,.32,.22),smoothstep(.35,1.,h));}if(p<1.5){float k=fract(h*9.7);if(k<.46)return vec3(.012,.012,.014);if(k<.60)return vec3(.42,.38,.32);if(k<.72)return vec3(.09,.085,.08);if(k<.80)return vec3(.14,.10,.06);if(k<.86)return vec3(.22,.03,.02);if(k<.92)return vec3(.05,.07,.12);if(k<.97)return vec3(.06,.075,.04);return vec3(.5,.24,.05);}if(p<2.5){float k=fract(h*5.3);return k<.5?vec3(.016,.017,.02):k<.8?vec3(.045,.06,.10):vec3(.15,.12,.09);}if(p<3.5)return fract(h*3.9)<.82?vec3(.008,.006,.005):vec3(.14,.08,.035);if(p<4.5)return vec3(.05,.045,.04);return vec3(.3,.28,.25);}
void main(){vec4 P,Q,A,C;float w,ph;who(P,Q,A,C,w,ph);mat4 M=mat4(0.);float W=0.;
#ifdef FAR
M=boneM(A,C,w,Q.w,int(skinIndex.x));
#else
for(int i=0;i<${'3'};i++){if(skinWeight[i]<.06)continue;M+=boneM(A,C,w,Q.w,int(skinIndex[i]))*skinWeight[i];W+=skinWeight[i];}M/=max(W,.01);
#endif
vec3 p=(M*vec4(position,1.)).xyz*Q.z,n=mat3(M)*normal;float c=cos(P.w),s=sin(P.w);mat3 R=mat3(c,0,-s,0,1,0,s,0,c);p=R*p+P.xyz;n=normalize(R*n);
vec3 L=uAmb;for(int i=0;i<uLn;i++){vec3 d,k=rigAt(i,p,d);if(k.r+k.g+k.b<.0008)continue;float nl=max(dot(n,d)*.75+.25,0.);vec3 v=normalize(cameraPosition-p);float rim=pow(1.-abs(dot(n,v)),3.)*max(dot(-v,d),0.);k*=nl*nl+rim*1.6;k*=blocked(p+n*.05,uLp[i].xyz);L+=k;}
col=pal(fract(Q.w*13.7+Q.x),part)*L*mix(.35,1.,ao)*(part<.5?1.25:1.);if(ph>.5&&part<.5)col+=vec3(.05,.055,.065)*smoothstep(1.5,1.75,position.y)*.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'precision highp float;in vec3 col;layout(location=0) out highp vec4 o;uniform float uBright;void main(){o=vec4(col*uBright,1.);}' });
    const near = mk(false), far = mk(true); this.sets = []; const names = ['mTee', 'mCoat', 'fTee', 'fCoat'];
    const inst = (g0, mat, cap) => { const g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); const at = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('id', at); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.group.add(m); return { g, at, n: 0, cap }; };
    names.forEach((k, i) => [0, 1, 2].forEach(l => { this.sets[i * 3 + l] = inst(PD.crowd[k].lod[l], near, Math.min(n, [40, 500, 3200][l])); })); this.far = inst(S.far, far, n);
    const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); const pid = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); pid.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('id', pid); pg.instanceCount = 0;
    const pm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `${POSE}\nout vec2 q;out float k;uniform vec2 uRes;void main(){vec4 P,Q,A,C;float w,ph;who(P,Q,A,C,w,ph);q=position.xy;if(ph<.5){gl_Position=vec4(2.,2.,2.,1.);return;}mat4 M=boneM(A,C,w,Q.w,12);vec3 p=(M*vec4(-.87,1.48,.06,1.)).xyz*Q.z;float c=cos(P.w),s=sin(P.w);p=mat3(c,0,-s,0,1,0,s,0,c)*p+P.xyz;p.y+=.34*smoothstep(8.,20.,distance(p,cameraPosition));vec3 f=vec3(s,0.,c),v=normalize(cameraPosition-p);k=.5+1.1*pow(max(dot(f,v),0.),1.5);vec4 g=projectionMatrix*viewMatrix*vec4(p,1.);float r=max(.075*projectionMatrix[1][1]/g.w*uRes.y*.5,2.3);r=min(r,uRes.y*.013);gl_Position=g;gl_Position.xy+=position.xy*r*2./uRes*g.w;k*=smoothstep(.6,3.2,g.w)*min(1.,2.6/r+.35)*(.35+.65*fract(Q.w*31.7));}`, fragmentShader: 'precision highp float;in vec2 q;in float k;layout(location=0) out highp vec4 o;void main(){float d=dot(q,q);if(d>1.)discard;o=vec4(vec3(.85,.93,1.)*(exp(-d*5.)*5.+.25*(1.-d))*k,1.);}' });
    const ph = new THREE.Mesh(pg, pm); ph.frustumCulled = false; ph.renderOrder = 5; this.group.add(ph); this.ph = { g: pg, at: pid, m: ph }; this.fr = new THREE.Frustum(); this.last = new THREE.Vector3(1e9, 0, 0); this.tick = 0;
  }
  update(dt, cam, beat) {
    const u = this.u; u.uBeatN.value = beat; u.uEn.value += (this.energy - u.uEn.value) * Math.min(1, dt * 2.2); u.uPh.value += (this.phones - u.uPh.value) * Math.min(1, dt * 0.9); u.uWave.value = this.wave; this.fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const c = cam.getWorldPosition(v0), P = this.fr.planes, a = this.pos, zoom = Math.tan(cam.fov * Math.PI / 360) / 0.45, sh = this.share * this.e.conf[5]; for (const s of this.sets) s.n = 0; this.far.n = 0; let np = 0; const pid = this.ph.at.array, showP = u.uPh.value > 0.004;
    for (let i = 0, o = 0; i < this.n; i++, o += 4) { const x = a[o], y = a[o + 1] + 1, z = a[o + 2]; let out = false; for (let k = 0; k < 5; k++) { const p = P[k]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -1.3) { out = true; break; } } if (out) continue; const dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) * zoom; if (d > 14 && this.keep[i] > sh) continue; const l = d < 5.5 ? 0 : d < 15 ? 1 : d < 34 ? 2 : 3; let s = l === 3 ? this.far : this.sets[this.kind[i] * 3 + l]; if (s.n >= s.cap) s = this.far; s.at.array[s.n++] = i; if (showP && d < 400) pid[np++] = i; }
    const up = (g, at, n) => { g.instanceCount = n; at.clearUpdateRanges(); if (n) { at.addUpdateRange(0, n); at.needsUpdate = true; } }; for (const s of this.sets) up(s.g, s.at, s.n); up(this.far.g, this.far.at, this.far.n); up(this.ph.g, this.ph.at, np); this.ph.m.visible = np > 0;
  }
  dispose() { this.group.traverse(o => { if (o.geometry && o !== this.ph.m) o.geometry.dispose(); }); this.tA.dispose(); this.tB.dispose(); }
}
