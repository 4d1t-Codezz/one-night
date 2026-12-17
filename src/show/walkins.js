// The five entrances. Each runs on a clock from 0 to its length and drives the lights, the stage and the camera. Sounds here are made for the game.
const ss = (x, a = 0, b = 1) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const low = w => w.stage.yLow ?? 0.45, lift = w => w.stage.has?.rise && w.stage.st;
export const WALKINS = {
  rise: { name: 'Rise', note: 'You come up out of the fog under one light', sec: 13,
    begin(w) { const s = lift(w); if (s) { s.y = s.to.y = low(w); } w.desk.keyK = 0; w.desk.master = 0; w.crowd.phones = 0.35; w.dir.force = 'crowd'; w.dir.until = -1; w.fire('smoke'); },
    at(w, t) { const s = lift(w); if (s && t > 2) s.to.y = low(w) + (4.6 - low(w)) * ss(t, 2, 10); w.desk.keyK = ss(t, 1.5, 4) * 1.1; w.desk.master = 0.25 * ss(t, 3, 8) + 0.75 * ss(t, 11, 13); w.once(6.2, t, 'low'); w.puff(t, 2.4); } },
  lower: { name: 'From the roof', note: 'The stage comes down through golden beams', sec: 14,
    begin(w) { const s = lift(w); if (s) { s.y = 13.5; s.to.y = 13.5; } w.desk.keyK = 0.5; w.desk.master = 0.15; w.crowd.phones = 0.2; w.dir.force = 'wide'; w.dir.until = -1; },
    at(w, t) { const s = lift(w); if (s && t > 1.5) s.to.y = 13.5 - 8.9 * ss(t, 1.5, 11.5); w.desk.master = 0.2 + 0.8 * ss(t, 2, 9); w.desk.keyK = 0.5 + 0.5 * ss(t, 6, 10); w.once(5.4, t, 'crowd'); w.once(9.8, t, 'front'); w.puff(t, 3.5); } },
  dark: { name: 'One light', note: 'Total darkness, then a single spot finds you', sec: 11,
    begin(w) { w.desk.keyK = 0; w.desk.master = 0; w.crowd.phones = 0.06; w.dir.force = 'crowd'; w.dir.until = -1; },
    at(w, t) { w.desk.keyK = t < 4.2 ? 0 : 1.25; w.once(4.25, t, 'front', () => { w.sound?.('clunk', 0, 1); w.sound?.('cheer', 0, 1); }); w.desk.master = ss(t, 10, 11) * 0.6; w.once(8, t, 'back'); } },
  slow: { name: 'Slow burn', note: 'Thousands of phone lights before anything else', sec: 16,
    begin(w) { w.desk.keyK = 0; w.desk.master = 0; w.crowd.phones = 0.55; w.dir.force = 'wide'; w.dir.until = -1; },
    at(w, t) { w.desk.keyK = ss(t, 5, 12) * 0.8; w.desk.master = 0.35 * ss(t, 6, 15); w.once(6, t, 'back'); w.once(11, t, 'orbit'); w.crowd.phones = 0.55 - 0.25 * ss(t, 13, 16); w.puff(t, 5); } },
  hard: { name: 'Straight in', note: 'Lights out, then fire on the first beat', sec: 6, pyro: true,
    begin(w) { w.desk.keyK = 0; w.desk.master = 0; w.crowd.phones = 0.12; w.dir.force = 'low'; w.dir.until = -1; },
    at(w, t) { w.desk.keyK = 0; w.desk.master = 0; w.puff(t, 2); } },
};
/** small helpers the entrances use: a camera cut or sound that happens once, and puffs of smoke */
export function rig(w) { const done = new Set(); let last = 0; w.once = (at, t, shot, f) => { if (t >= at && !done.has(at)) { done.add(at); w.dir.force = shot; w.dir.until = -1; f?.(); } }; w.puff = (t, every) => { if (t - last > every) { last = t; (w.stage.pyro?.fog || []).forEach(([x, y, z, r, , k = 1]) => w.fx.fog(x, y, z, 16, r * 0.7, 0.3 * k)); } }; }
