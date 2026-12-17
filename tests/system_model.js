// The math behind Design the System. Run: node tests/system_model.js
const M = require('../system/model.js'), assert = require('assert');
const near = (a, b, tol, what) => assert(Math.abs(a - b) <= tol, `${what}: ${a} should be near ${b}`);
const pass = (k, d) => M.TEST[k](d).filter(t => !t.ok).map(t => t.id);

// Air: ASHRAE chart values at sea level.
near(M.hum(95, 76), .0150, .0004, 'humidity ratio at 95/76');
near(M.hum(75, 62.5), .0092, .0004, 'humidity ratio at 75/62.5');
near(M.enth(75, .0093), 28.2, .3, 'enthalpy at 75°F, half humidity');

// House loads by hand: (117 + 140 + 53 + 60 + 1.08 x 180) x 60°F, at 10°F outside.
near(M.houseLoad('code', 10).total, (117 + 140 + 53 + 60 + 194.4) * 60, 1, 'house heat loss');
assert(M.houseLoad('old', 10).total > M.houseLoad('code', 10).total && M.houseLoad('code', 10).total > M.houseLoad('tight', 10).total);
assert(M.houseLoad('old', 95).total > M.houseLoad('tight', 95).total);

// A bigger duct moves more air with less pressure.
for (const t of [2, 3, 4, 5]) { const a = M.airflow(t, 'small'), b = M.airflow(t, 'big'); assert(b.q > a.q && b.sp < a.sp, `duct at ${t} tons`); }

// School: ASHRAE 62.1 outdoor air, then 24 Btu per hour for each gallon a minute and degree.
near(M.oaMin({ oa: 10, kids: 600 }), 600 * 10 + .12 * 23040 + .06 * 16960, 1, 'school outdoor air');
const sch = { plant: 'water', n: 2, size: 60, kids: 600, oa: 10, econ: true, tower: 'mid', dt: 14 }, s = M.RUN.school(sch, 95);
near(s.gpm, s.tons * 24 / 14, .01, 'chilled water flow');
assert(M.RUN.school({ ...sch, dt: 8 }, 95).kwPump > s.kwPump, 'a narrow water difference costs pump power');
assert(M.RUN.school({ ...sch, econ: false }, 55).tons > M.RUN.school(sch, 55).tons, 'the economizer saves cooling at 55°F');
assert(M.RUN.school({ ...sch, tower: 'small' }, 95).kwt > s.kwt, 'a small tower makes the chiller work harder');

// Data center: 3,412 Btu in a kWh, 12,000 in a ton-hour.
const dc = { it: 1000, liquid: false, wrap: true, supply: 74, n: 4, reject: 'tower' }, d = M.RUN.data(dc, 95);
near(d.tons, 1000 * 1.06 * 3412 / 12000, .01, 'data center tons');
assert(M.RUN.data({ ...dc, wrap: false }, 95).inlet > d.inlet && M.RUN.data({ ...dc, wrap: false }, 95).kwFan > d.kwFan, 'open aisles cost fan power and warm the servers');
assert(M.RUN.data({ ...dc, supply: 60 }, 55).pue > M.RUN.data(dc, 55).pue, 'warmer supply air lets the outdoors help');
assert.strictEqual(M.RUN.data({ ...dc, reject: 'dry' }, 95).water, 0);

// The first designs are broken on purpose, and each building has more than one good answer.
for (const k of ['house', 'school', 'data']) assert(pass(k, M.START[k]).length >= 3, `${k} should start broken`);
const good = {
  house: [{ shell: 'code', sys: 'furnace', tons: 2.5, fire: 40, duct: 'mid' }, { shell: 'code', sys: 'cold', tons: 3, fire: 40, duct: 'mid' }, { shell: 'tight', sys: 'cold', tons: 2, fire: 40, duct: 'mid' }, { shell: 'code', sys: 'dual', tons: 3, fire: 40, duct: 'mid' }],
  school: [sch, { ...sch, plant: 'rtu', n: 6, size: 20 }, { ...sch, plant: 'air', n: 3, size: 40 }],
  data: [dc, { ...dc, it: 3500, liquid: true, reject: 'dry' }]
};
for (const [k, list] of Object.entries(good)) for (const x of list) assert.deepStrictEqual(pass(k, x), [], `${k} ${JSON.stringify(x)}`);

// Nothing breaks at the far ends of any control.
const all = o => Object.entries(o).reduce((list, [k, vs]) => list.flatMap(x => vs.map(v => ({ ...x, [k]: v }))), [{}]);
const ends = {
  house: all({ shell: ['old', 'code', 'tight'], sys: ['furnace', 'hp', 'cold', 'dual'], tons: [1.5, 5], fire: [40, 120], duct: ['small', 'mid', 'big'] }),
  school: all({ plant: ['water', 'air', 'rtu'], n: [1, 12], size: [10, 180], kids: [300, 720], oa: [5, 25], econ: [true, false], tower: ['small', 'big'], dt: [8, 18] }),
  data: all({ it: [500, 5000], liquid: [true, false], wrap: [true, false], supply: [56, 82], n: [1, 10], reject: ['tower', 'dry'] })
};
let runs = 0;
const finite = (v, at) => { if (typeof v === 'number') assert(Number.isFinite(v), at); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, at + '.' + k); };
for (const [k, list] of Object.entries(ends)) for (const x of list) {
  for (const T of [0, 10, 32, 45, 55, 65, 70, 75, 76, 95, 105]) { const o = M.RUN[k](x, T); finite(o, `${k} ${JSON.stringify(x)} ${T}`); assert(o.cost >= 0 && o.kw >= 0); if (k === 'data') assert(o.pue > 1); runs++; }
  for (const t of M.TEST[k](x)) assert(t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say);
  finite(M.annual(k, x), k);
}
// The service calls start from designs that pass.
global.window = {}; global.SystemModel = M; require('../system/content.js');
const X = window.SystemContent;
for (const [k, c] of Object.entries(X.CALLS)) {
  assert.deepStrictEqual(pass(k, c.design), [], `${k} service call design`);
  for (const q of c.list) { assert(q.pick.length === 4 && q.pick[q.right] && X.B[k].parts[q.part] && q.rows.some(r => r[1] === r[2]) && q.rows.some(r => r[1] !== r[2]), q.id); finite(q.fx(M.RUN[k](c.design, q.T)), q.id); }
}
assert(new Set(Object.values(X.CALLS).flatMap(c => c.list.map(q => q.right))).size === 4, 'right answers are spread across all four places');
for (const [k, b] of Object.entries(X.B)) for (const x of ends[k].slice(0, 40)) for (const T of [10, 60, 95]) { const o = M.RUN[k](x, T); for (const p of Object.values(b.parts)) { const t = [p.name(o, x), p.what(o, x), ...p.read(o, x)].join(' '); assert(!/NaN|undefined/.test(t), t); } for (const l of Object.values(b.layers)) assert(!/NaN|undefined/.test(l(o, x))); }
assert(!/—/.test(require('fs').readFileSync(require('path').join(__dirname, '../system/content.js'), 'utf8')), 'no em dashes in the copy');
console.log(`System math passed: ${runs.toLocaleString('en-US')} designs and temperatures.`);
