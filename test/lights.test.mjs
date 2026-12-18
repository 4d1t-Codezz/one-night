import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { MOVE, FLASH, autoFx } from '../src/show/lights.js';
const src = f => readFileSync(new URL(`../src/show/${f}`, import.meta.url), 'utf8'), desk = src('lightdesk.js'), stage = src('houston.js'), night = src('night.js');
const row = k => [...desk.match(new RegExp(`k: '${k}'.*?o: \\[(.*?)\\] \\}`))[1].matchAll(/\['?([\w.]+)'?, '/g)].map(m => m[1]);

test('every way of moving keeps a beam near where it was sent, and still does not move', () => { for (const [n, f] of Object.entries(MOVE)) for (let i = 0; i < 40; i++) for (let b = 0; b < 16; b += 0.37) { const [x, y] = f(i / 40, i, b, 0.5); assert.ok(Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1.2 && Math.abs(y) <= 1.2, n); } assert.deepEqual(MOVE.still(0.3, 5, 9), [0, 0]); });
test('every way of flashing stays between dark and a little over full', () => { for (const [n, f] of Object.entries(FLASH)) for (let i = 0; i < 40; i++) for (let b = 0; b < 16; b += 0.13) { const k = f(i / 40, i, b, Math.exp(-(b % 1) * 5)); assert.ok(k >= 0 && k <= 1.7, `${n} ${k}`); } assert.equal(FLASH.steady(), 1); });
test('a chase lights a quarter of the ring and walks round it', () => { const on = b => Array.from({ length: 40 }, (_, i) => FLASH.chase(i / 40, i, b) > 1); assert.equal(on(0).filter(Boolean).length, 10); assert.notDeepEqual(on(0), on(0.5)); assert.deepEqual(on(0), on(4)); });
test('flip swaps odd and even lamps every beat', () => { assert.ok(FLASH.flip(0, 0, 0) > 1 && FLASH.flip(0, 1, 0) < 0.1 && FLASH.flip(0, 0, 1) < 0.1 && FLASH.flip(0, 1, 1) > 1); });
test('left alone, the show only picks moves and flashes that exist, calm for quiet bars', () => { for (let s = 0; s < 40; s++) for (const lv of [0, 0.2, 0.5, 0.69, 0.8, 1]) { const [m, f] = autoFx(s, lv); assert.ok(MOVE[m] && FLASH[f], `${m} ${f}`); if (lv < 0.38) assert.ok(['steady', 'breathe'].includes(f)); } });
test('everything the light desk offers is something the stage can do', () => {
  for (const b of row('b')) assert.ok(b === 'none' || new RegExp(`\\b${b}: `).test(stage.split('const SWING')[1].split('\n')[0]), `beam ${b}`); for (const m of row('move')) assert.ok(MOVE[m], `move ${m}`); for (const f of row('flash')) assert.ok(FLASH[f], `flash ${f}`);
  for (const g of row('gl')) assert.ok(new RegExp(`${g}: \\[`).test(stage.split('const GLOBES')[1].split('\n')[0]), `globe ${g}`); assert.equal(row('b').length, 9); assert.ok(/TINT = \{[^}]*pink[^}]*gold/.test(stage));
});
test('no button waits before it fires, and the ones you can hold say so', () => { const acts = night.split('const ACTS = [')[1].split('];')[0]; for (const id of ['flames', 'smoke', 'strobe', 'blind']) assert.match(acts, new RegExp(`id: '${id}'[^}]*hold:`)); assert.ok(!/\(this\.cool\[id\] \|\| 0\) > 0 \|\|/.test(night), 'a press is never thrown away for being too soon'); assert.match(night, /const fresh = !\(this\.cool\[id\] > 0\)/); });
