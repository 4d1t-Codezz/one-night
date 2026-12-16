// Everything you see during a show: building, stage, crowd, performer, lights, effects and cameras. No rules or scoring in here.
import * as THREE from 'three';
import { U } from '../core/rig.js';
import { studio } from '../core/engine.js';
import { Body, Crowd } from '../core/people.js';
import { OUTFITS } from '../data/wardrobe.js';
import { buildVenue } from './venue.js';
import { STAGES } from './stages.js';
import { Desk, MOODS } from './lights.js';
import { FX, FIRE } from './fx.js';
import { Director } from './director.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3(), f = new THREE.Vector3(), lerp = (a, b, k) => a + (b - a) * k;
export class ShowWorld {
  constructor(eng, { stage = 'saint-pablo', building = 'arena', outfit = 'pablo', mood = 'amber', soft = false } = {}) {
    this.eng = eng; const scene = this.scene = new THREE.Scene(); eng.rig.clear(); this.cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.08, 1400); this.desk = new Desk(eng.rig); this.desk.soft = soft; this.soft = soft;
    this.liveRT = new THREE.WebGLRenderTarget(640, 640, { type: THREE.HalfFloatType, generateMipmaps: false }); this.liveCam = new THREE.PerspectiveCamera(30, 1, 0.2, 200); this.hemi = new THREE.HemisphereLight(0xffffff, 0x332a22, 0.02); scene.add(this.hemi); scene.environment = studio(eng.r, { c: MOODS[mood].b, d: MOODS[mood].a }); scene.environmentIntensity = 0.16;
    const def = this.def = STAGES[stage]; const venueOpt = def.venue?.(building) || { round: def.round }; this.stage = def.make({ rig: eng.rig, scene, desk: this.desk, live: this.liveRT.texture, building }); Object.assign(venueOpt, { round: this.stage.round, hole: this.stage.hole, frontZ: this.stage.frontZ, backZ: this.stage.backZ, floorMat: this.stage.floorMat, noFloor: this.stage.noFloor }); this.venue = buildVenue(building, venueOpt); scene.add(this.venue.group);
    this.crowd = new Crowd(eng, new Float32Array(this.venue.people), {}); scene.add(this.crowd.group); this.fx = new FX(eng.rig, scene); this.man = new Body(OUTFITS[outfit].parts); scene.add(this.man.group); this.man.micTo = 1; this.fill = eng.rig.add({ light: true, beam: 0, angle: 0.3, range: 11, k: 1, lightK: 0.6, soft: 0.8 }); this.rim = eng.rig.add({ light: true, beam: 0, angle: 0.34, range: 11, k: 1, lightK: 2.6, soft: 0.8 });
    this.local = this.stage.home.clone(); this.face = this.stage.face0 || 0; this.vel = new THREE.Vector2(); this.act = null; this.actT = 0; this.sing = 0; this.beat = 0; this.lastBeat = -1; this.pulse = 0; this.energy = 0.45; this.t = 0; this.kick = 0; this.smokeT = 0; this.effects = { haze: 1 }; this.setMood(mood); this.makeLasers(); this.dir = new Director(this); this.frame = 0; this.ui = {}; eng.mirror = this.stage.mirror ?? null; this.tele = 0;
  }
  setMood(id) { const m = this.desk.mood = MOODS[id]; this.mood = id; this.eng.fog = { c: m.fog, k: 0.0105 }; this.crowd && this.crowd.u.uAmb.value.setRGB(...m.amb); this.hemi.color.setRGB(...m.a); for (const r of this.venue?.ribbons || []) r.uniforms.uCol.value.setRGB(...m.a).multiplyScalar(0.16); }
  makeLasers() { this.las = []; this.lasK = 0; this.lasTo = 0; for (const [i, o] of (this.stage.lasers || []).entries()) for (let j = 0; j < 14; j++) this.las.push(this.fx.laser({ p: new THREE.Vector3(...o), d: new THREE.Vector3(0, 0, 1), c: [0.2, 4.5, 0.6], k: 0, i, j, len: 110 })); }
  // ---- effects the player can fire
  fire(name, o = {}) {
    const P = this.stage.pyro || {}, F = this.fx, snd = (n, x = 0, k = 1) => this.sound?.(n, x, k);
    if (name === 'fireworks') { const s = P.shells || [], c = FIRE[(Math.random() * 3) | 0]; s.forEach(([x, z], i) => F.later((i % 3) * 0.14, () => F.shell(x + (Math.random() - 0.5) * 4, z, lerp(P.shellH[0], P.shellH[1], Math.random()), { y0: P.shellY || 1, c: i % 4 === 3 ? FIRE[2] : c, size: P.shellSize || 0.6 }))); }
    else if (name === 'flames') { (P.flames || []).forEach(([x, y, z], i) => F.flame(x, y, z, o.h || 0.8, 0.5)); snd('flame'); }
    else if (name === 'sparks') { (typeof P.gerbs === 'function' ? P.gerbs() : P.gerbs || []).forEach(g => F.gerb(g[0], g[1], g[2], 2.6, Math.abs(g[3] ?? 1), undefined, Math.sign(g[3] ?? 1))); snd('sparks'); }
    else if (name === 'smoke') { (P.jets || []).forEach(([x, y, z]) => F.jet(x, y, z, 0.9)); (P.fog || []).forEach(([x, y, z, r, n]) => F.fog(x, y, z, n, r)); snd('co2'); }
    else if (name === 'confetti') { (P.confetti || []).forEach(([x, y, z]) => { v.set(-x, 5, -z).normalize(); F.confetti(x, y, z, 700, [v.x * 0.5, 0.75, v.z * 0.3]); }); snd('pop'); }
    else if (name === 'strobe') { this.desk.strobe = o.sec || 1.8; } else if (name === 'lasers') { this.lasTo = this.lasTo ? 0 : 1; } else if (name === 'blackout') { this.desk.darkTo = this.desk.darkTo ? 0 : 1; }
    else if (name === 'hit') { this.desk.hit = 1; }
  }
  doMove(name, o = {}) { const m = { spin: ['spin', 1.6, 2.2], jump: ['jump', 0.8, 1], hands: ['hands', 4.2, 0], dance: ['dance1', 5, 0] }[name]; if (!m) return; this.act = m[0]; this.actT = m[1]; this.man.play(m[0], { fade: 0.18, rate: m[2] || 1, once: name === 'spin' || name === 'jump' }); if (name === 'jump') this.hop = 1; }
  /** c: {beat, pulse (0..1 kick level), energy, voice, move:{x,y}, lift:{x,y,tilt}} */
  update(dt, c) {
    this.t += dt; const t = this.t, S = this.stage, M = this.man; this.beat = c.beat; this.pulse = lerp(this.pulse, c.pulse, 1 - Math.exp(-dt * 40)); this.energy = lerp(this.energy, c.energy, 1 - Math.exp(-dt * 1.2)); U.uBeat.value = c.beat; U.uPulse.value = this.pulse; U.uHaze.value = this.desk.mood.haze * this.effects.haze * 1.0; this.kick = lerp(this.kick, c.pulse, 1 - Math.exp(-dt * 18));
    const bar = Math.floor(c.beat / 4), sec = Math.floor(c.beat / 32); if (sec !== this.sec) { this.sec = sec; this.desk.section(sec, c.energy); if (S.secs) S.form = ['flat', 'wave', 'tilt', 'low', 'arch'][Math.abs(sec * 3) % 5]; } this.desk.update(dt, t, c.beat, this.pulse, this.energy);
    // moving about the stage, relative to the camera
    const mv = c.move || { x: 0, y: 0 }, sp = Math.hypot(mv.x, mv.y), run = sp > 0.15 && !this.frozen; this.cam.getWorldDirection(f); const yaw = this.dir.mode === 'eyes' ? this.face : Math.atan2(f.x, f.z); if (run) { const a = yaw + Math.atan2(-mv.x, mv.y), want = { x: Math.sin(a) * 1.55, y: Math.cos(a) * 1.55 }; this.vel.x = lerp(this.vel.x, want.x, 1 - Math.exp(-dt * 6)); this.vel.y = lerp(this.vel.y, want.y, 1 - Math.exp(-dt * 6)); let d = a - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * (1 - Math.exp(-dt * 7)); this.still = 0; } else { this.vel.multiplyScalar(Math.exp(-dt * 8)); this.still = (this.still || 0) + dt; if (this.still > 1.1 && this.dir.mode !== 'eyes') { const to = S.faceTo ? S.faceTo(this.local, t) : this.dir.faceTo(); let d = to - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * (1 - Math.exp(-dt * 1.3)); } }
    this.local.x += this.vel.x * dt; this.local.z += this.vel.y * dt; if (S.limit) S.limit(this.local); else if (S.area) { this.local.x = Math.min(S.area[0], Math.max(-S.area[0], this.local.x)); this.local.z = Math.min(S.area[1], Math.max(-S.area[1], this.local.z)); } if (S.height) this.local.y = S.height(this.local.x, this.local.z);
    S.update(dt, t, { beat: c.beat, pulse: this.pulse, energy: this.energy, lift: c.lift, waist: this.waist, man: this.worldPos, desk: this.desk, dt });
    // body language
    this.actT -= dt; if (this.act && this.actT <= 0) this.act = null; if (!this.act) { if (run) M.play('strut', { rate: 1.55 * Math.min(1, sp + 0.3), fade: 0.25 }); else { const big = this.energy > 0.62, seq = big ? ['hype', 'hands', 'dance1', 'hype', 'dance4'] : this.energy > 0.35 ? ['nod', 'talk', 'dance4', 'nod'] : ['idle', 'listen', 'nod']; const n = this.frozen ? 'idle' : seq[Math.abs(Math.floor(c.beat / 8)) % seq.length]; M.play(n, { fade: 0.5, beats: { hype: 1, nod: 1, hands: 4 }[n] || 0 }); } }
    M.micTo = this.act === 'hands' || this.act === 'spin' ? 0.15 : c.voice > 0.02 || this.energy > 0.3 ? 1 : 0.75; if (this.noMic) M.micTo = 0; M.headPitch = -0.05 - 0.10 * this.kick; M.lean = this.act ? 0 : 0.05 + 0.04 * this.kick; M.update(dt, c.beat); if (this.hop) { this.hop += dt; M.group.userData.y = Math.max(0, Math.sin(Math.min(1, (this.hop - 1.1) / 0.5) * Math.PI)) * 0.34; if (this.hop > 1.7) { this.hop = 0; M.group.userData.y = 0; } }
    S.toWorld(v.copy(this.local), v2); v2.y += M.group.userData.y || 0; M.group.position.copy(v2); if (S.plat && !S.noTilt) M.group.quaternion.copy(S.plat.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.face)); else M.group.rotation.set(0, this.face, 0); M.group.updateMatrixWorld(true); this.worldPos = v2.clone(); this.waist = M.bones[0].getWorldPosition(new THREE.Vector3()).addScaledVector(new THREE.Vector3(-Math.sin(this.face), 0, -Math.cos(this.face)), 0.17); U.uMan.value.set(v2.x, v2.y, v2.z, 1.82);
    for (const g of this.desk.groups) if (g.col === 'key') for (const l of g.lamps) l.aim(v2.x, v2.y + 1.05, v2.z);
    { const c0 = this.cam.position, a = Math.atan2(c0.x - v2.x, c0.z - v2.z), m = this.desk.mood, k = 1 - this.desk.dark * 0.93; this.fill.p.set(v2.x + Math.sin(a + 0.6) * 5, v2.y + 3, v2.z + Math.cos(a + 0.6) * 5); this.fill.aim(v2.x, v2.y + 0.95, v2.z); this.fill.c.setRGB(...m.key); this.fill.k = k; this.rim.p.set(v2.x - Math.sin(a + 0.5) * 4.6, v2.y + 4.2, v2.z - Math.cos(a + 0.5) * 4.6); this.rim.aim(v2.x, v2.y + 1, v2.z); this.rim.c.setRGB(...m.a); this.rim.k = k * (0.7 + this.kick * 0.6); for (const s of S.screens || []) { const q = s.material?.uniforms; if (q?.uDark) { q.uDark.value = this.desk.dark; q.uA.value.setRGB(...m.a); q.uB.value.setRGB(...m.b); } } }
    // lasers: fans that open, sweep and cross
    this.lasK = lerp(this.lasK, this.lasTo * (1 - this.desk.dark), 1 - Math.exp(-dt * 8)); if (this.lasK > 0.01) { const md = Math.abs(bar >> 1) % 3, col = this.mood === 'red' ? [4.5, 0.15, 0.1] : this.mood === 'cold' ? [0.2, 1.2, 5] : [0.25, 4.2, 0.7]; for (const l of this.las) { const u = l.j / 13 - 0.5, yw = Math.atan2(-l.p.x, -l.p.z), a = yw + u * (md === 1 ? 2.1 : 1.1) * (0.6 + 0.4 * Math.sin(c.beat * 0.39)), e = md === 2 ? 0.25 * Math.sin(c.beat * 0.785 + l.j * 0.9) : -0.16 + 0.30 * Math.sin(c.beat * 0.39 + l.i); l.d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); l.c = col; l.k = this.lasK * (md === 1 && (l.j + Math.floor(c.beat * 2)) % 3 ? 0.12 : 1); } } else for (const l of this.las) l.k = 0;
    this.smokeT -= dt; if (this.smokeT < 0) { this.smokeT = 0.8; (S.pyro?.fog || []).forEach(([x, y, z, r]) => this.fx.fog(x, y, z, 5, r, 0.10)); }
    for (const r of this.venue.ribbons) r.uniforms.uK.value = 1 - this.desk.dark * 0.9; this.fx.update(t, dt); this.crowd.update(dt, this.cam, c.beat); this.dir.update(dt, c); const L = this.eng.look; L.blur = 0; L.near = 0; L.expo = 1.5 + this.kick * 0.08; this.eng.look.ca = 0.0012 + this.kick * 0.001 * (this.soft ? 0 : 1);
  }
  render() {
    const e = this.eng; if (this.stage.imag && (this.frame++ & 1) === 0) { const p = this.worldPos, a = this.face + Math.sin(this.t * 0.17) * 0.5; this.liveCam.position.set(p.x + Math.sin(a) * 4.2, p.y + 1.35, p.z + Math.cos(a) * 4.2); this.liveCam.lookAt(p.x, p.y + 1.42, p.z); const scr = this.stage.screens || []; scr.forEach(m => { m.visible = false; }); this.crowd.group.visible = false; this.fx.group.visible = false; U.uMirOn.value = 0; e.rig.upload(); e.r.setRenderTarget(this.liveRT); e.r.clear(); e.r.render(this.scene, this.liveCam); scr.forEach(m => { m.visible = true; }); this.crowd.group.visible = true; this.fx.group.visible = true; }
    e.render(this.scene, this.cam, this.t);
  }
  resize() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  dispose() { this.crowd.dispose(); this.liveRT.dispose(); this.scene.traverse(o => { if (o.isMesh || o.isPoints) { if (!o.geometry.attributes.skinIndex) o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); } }); this.eng.rig.clear(); this.eng.mirror = null; }
}
