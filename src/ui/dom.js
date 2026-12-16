/** h('div.cls', {onclick, style…}, children…) */
export function h(tag, at = {}, ...kids) { const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' '); if (at instanceof Node || typeof at !== 'object' || Array.isArray(at)) { kids.unshift(at); at = {}; } for (const [k, v] of Object.entries(at || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k in e && k !== 'list' && k !== 'style') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } add(e, kids); return e; }
function add(e, kids) { for (const k of kids.flat(3)) if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k)); }
export const $ = (s, r = document) => r.querySelector(s);
export function slider(v, f, label) { const i = h('input', { type: 'range', min: 0, max: 100, value: v * 100, 'aria-label': label }); const set = () => i.style.setProperty('--v', i.value + '%'); i.addEventListener('input', () => { set(); f(i.value / 100); }); i.addEventListener('keydown', e => e.stopPropagation()); set(); return i; }
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = d => { const [y, m, n] = d.split('-').map(Number); return n ? `${n} ${MON[m - 1]}` : m ? MON[m - 1] : String(y); };
export const fullDay = d => { const [y] = d.split('-'); return d.length > 4 ? `${day(d)} ${y}` : y; };
