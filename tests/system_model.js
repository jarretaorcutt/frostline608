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

// Neighbors. Old saved designs have none of the new fields and still run.
const nb = { ...dc, liquid: true, n: 4 }, hot = x => M.RUN.data(x, 95), flags = x => M.TEST2.data(x).filter(t => !t.ok).map(t => t.id);
assert(hot(dc).dbaLot > 0 && M.RUN.data(dc, 95).tco2 > 0, 'missing fields fall back to defaults');
// Sound: 60 dBA at 10 m, three towers add 10 log 3 = 4.77, then 6 dB per doubling from 32.8 ft. Home at 150 ft: 64.77 - 20 log(4.573) = 51.57. Lot at 75 ft: 64.77 - 20 log(2.287) = 57.59.
{ const x = { ...dc, n: 3, site: 'town' }, a = hot(x), L = 60 + 10 * Math.log10(3);
  near(a.dbaHome, L - 20 * Math.log10(150 / 32.8), .01, 'sound at the home'); near(a.dbaHome, 51.57, .02, 'sound at the home, by hand'); near(a.dbaLot, 57.59, .02, 'sound at the lot line');
  near(hot({ ...x, wall: true }).dbaHome, a.dbaHome - 10, .001, 'a wall takes off 10 dBA'); near(hot({ ...x, quiet: true }).dbaHome, a.dbaHome - 8, .001, 'quiet tower is 52 not 60');
  near(hot({ ...x, site: 'edge' }).dbaHome, a.dbaHome - 20 * Math.log10(4), .001, 'four times the distance is 12 dB'); near(hot({ ...x, n: 6 }).dbaHome, a.dbaHome + 3.01, .01, 'twice the units is 3 dB');
  assert(hot({ ...x, reject: 'dry' }).hum && !hot({ ...x, reject: 'dry', quiet: true }).hum && !a.hum, 'air-cooled fans hum unless quiet'); }
// Generator test: 75 dBA at 7 m (23 ft) for one set. 1,400 kW of site load is one 2 MW set, so at 150 ft: 75 - 20 log(150/22.97) = 58.7. No engines on batteries.
near(hot({ ...nb, backup: 'diesel2' }).genDba, 75 - 20 * Math.log10(150 / (7 * 3.281)) + 10 * Math.log10(hot(nb).genSets), .001, 'generator sound'); assert.strictEqual(hot({ ...nb, backup: 'batt' }).genDba, 0);
// Water: tower makeup is tons x evaporation x 4/3 (4 cycles). 301.4 tons x 1.715 gal/h x 1.333 = 689.
near(hot(dc).water, hot(dc).did * M.EVAP * 4 / 3, .001, 'tower makeup'); near(hot(dc).water, 689.2, .5, 'tower makeup, by hand');
near(hot({ ...dc, reject: 'adia' }).water, .2 * 1000 / 3.785, .001, 'spray cooler: 0.2 L per IT kWh, 52.8 gal/h'); assert.strictEqual(hot({ ...dc, reject: 'ground' }).water, 0);
// Rain: 196 x 96 ft roof x 34 in x 0.623 gal x 0.9 = 358,704 gal a year, taken off the tower's makeup and never below zero.
near(M.RAINGAL, 358704, 1, 'rain off the roof'); { const r = { ...dc, rain: true }, a = M.annual('data', dc), b = M.annual('data', r); near(a.water - b.water, M.RAINGAL, 1, 'rain offsets makeup'); near(hot(r).rainShare, M.RAINGAL / a.water, 1e-6, 'share covered');
  assert.strictEqual(M.annual('data', { ...dc, it: 30, rain: true }).water, 0, 'rain cannot make water negative'); }
// WUE is liters over IT kWh. The grid's own water adds 4.52 L per kWh of site power, less the solar share.
near(hot(dc).wue, M.annual('data', dc).water * 3.785 / (1000 * 8760), 1e-6, 'wue'); near(hot(dc).waterSource, hot(dc).wue + hot(dc).pueYear * 4.52, 1e-6, 'water at the power plant');
near(hot(dc).households, M.annual('data', dc).water / 365 / 300, 1e-6, 'households at 300 gal a day');
// Solar: 44 MW x 1,000 x 1,308 = 57,552,000 kWh. Land: 44 x 8 = 352 acres. Annual match is capped at 1.
{ const x = { ...nb, solar: 44 }, a = hot(x); near(a.solarKwh, 57552000, 1, 'solar kWh'); near(a.acres, 352, 1e-9, 'acres'); near(a.annualMatch, Math.min(1, 57552000 / a.kwhYear), 1e-9, 'annual match');
  near(hot({ ...nb, solar: 2 }).annualMatch, 2 * 1308 * 1000 / hot(nb).kwhYear, 1e-6, 'a small field covers part');
  // Hourly: day share .5 for a big field + 12 h / 24 x .85 = .425. Winter is worse and the text says so.
  near(hot({ ...x, store: 12 }).hourlyMatch, .5 + .425, 1e-9, 'hourly match'); assert(hot({ ...x, store: 0 }).hourlyMatch < hot({ ...x, store: 12 }).hourlyMatch && hot({ ...x, store: 12 }).hourlyMatch < a.annualMatch + 1e-9);
  assert(hot({ ...nb, solar: 2 }).hourlyMatch <= hot({ ...nb, solar: 2 }).annualMatch, 'hourly never beats yearly'); }
// Carbon: kWh x lb/MWh x 0.4536 / 1e6, so 1,397 lb on coal and none left when every hour is covered.
near(hot(nb).tco2, hot(nb).kwhYear * 1397 * .4536 / 1e6, 1e-6, 'tons of CO2 on coal'); near(hot({ ...nb, grid: 'clean' }).tco2 / hot(nb).tco2, 242 / 1397, 1e-9, 'clean grid');
assert.strictEqual(hot({ ...nb, grid: 'avg', solar: 60, store: 12 }).tco2 > 0, true); near(M.annual('data', nb).tco2, hot(nb).tco2, 1e-9, 'annual tons');
// Battery cost: average site kW x hours x $334. Borefield: 300 ft per ton; 100 racks of air at 1,000 kW is 301.4 tons.
near(hot({ ...nb, store: 8 }).battCost, hot(nb).kwhYear / 8760 * 8 * 334, .01, 'battery cost'); assert.strictEqual(hot(nb).battCost, 0);
near(hot({ ...dc, reject: 'ground' }).boreFt, 300 * 1000 * 1.06 * 3412 / 12000, .5, 'borefield, 90,420 ft'); assert.strictEqual(hot(dc).boreFt, 0);
assert(hot({ ...dc, reject: 'ground' }).kwt < hot(dc).kwt && hot({ ...dc, reject: 'adia' }).kwt < hot({ ...dc, reject: 'dry' }).kwt, 'ground and spray cooler save power');
// Heat on offer: .70 of IT on a liquid loop, .30 on air. COP = min(6, .45 x Thot / (Thot - Tcold)): 150°F from 113°F is capped at 6; from 90°F, .45 x 338.7 / 33.33 = 4.57.
near(hot({ ...dc, liquid: true }).offer, 700, 1e-9, 'liquid heat on offer'); near(hot(dc).offer, 300, 1e-9, 'air heat on offer');
near(hot({ ...dc, liquid: true }).cop, 6, 1e-9, 'liquid COP, capped'); near(hot(dc).cop, 4.57, .01, 'air COP');
// Reuse: the school takes what it needs at each temperature (it needs nothing above 50°F), and every kW taken is off the cooling plant. The heating main is capped at 500 homes x 17.9 MWh.
{ const x = { ...nb, reuse: 'school' }, a = M.RUN.data(x, 20), b = M.RUN.data(nb, 20); assert(a.reuse > 0 && a.reuse <= a.offer && M.RUN.data(x, 60).reuse === 0, 'school takes heat only in the cold');
  near(b.did - a.did, a.reuse * 3412 / 12000, 1e-9, 'reused heat leaves the cooling plant'); assert(a.kwPump < b.kwPump, 'less water to move');
  assert(hot({ ...nb, reuse: 'district' }).reuseKwh <= 500 * 17.9e3 + 1, 'heating main cap');
  const e = hot({ ...nb, reuse: 'district' }); near(e.erf, e.reuseKwh / e.kwhYear, 1e-9, 'erf'); near(e.ere, (1 - e.erf) * e.pueYear, 1e-9, 'ere'); near(M.annual('data', { ...nb, reuse: 'district' }).reusedMwh, e.reuseKwh / 1000, 1e-9, 'annual reused MWh'); }
// Backup: NOx and PM are peak site kW x 100 test hours x g/kWh. Tier 2 at 6.6 and .20, Tier 4 at .67 and .03.
{ const a = hot(nb), b = hot({ ...nb, backup: 'diesel4' }), kw = M.RUN.data(nb, 95).kw; near(a.noxKg, kw * 100 * 6.6 / 1000, 1e-6, 'NOx'); near(a.pmKg, kw * 100 * .2 / 1000, 1e-6, 'PM'); near(b.noxKg / a.noxKg, .67 / 6.6, 1e-9, 'Tier 4 NOx'); assert.strictEqual(hot({ ...nb, backup: 'batt' }).noxKg, 0); }

// The start design annoys the neighbors, and two designs do not.
assert(flags(M.START.data).length >= 5, `start design should fail five neighbor tests, fails ${flags(M.START.data)}`);
const edge = { ...dc, liquid: true, n: 4, site: 'edge', reject: 'adia', quiet: true, wall: true, grid: 'coal', solar: 44, store: 12, backup: 'batt', reuse: 'district' };
assert.deepStrictEqual(flags(edge), [], 'Edge of town');
// The school's block holds 170 kW of computing. At 1,000 kW the school takes too little of the heat (it is a small building), so the heat test fails and the rest pass.
const block = { ...dc, liquid: true, n: 2, site: 'town', reject: 'ground', quiet: true, wall: true, grid: 'clean', solar: 0, store: 0, backup: 'diesel4', reuse: 'school' };
assert.deepStrictEqual(flags({ ...block, it: 170 }), [], 'On the school’s block at 170 kW'); assert.deepStrictEqual(flags({ ...block, it: 1000 }), ['heat'], 'On the school’s block at 1,000 kW');
assert.deepStrictEqual(flags({ ...block, it: 175 }), ['heat'], 'the limit is 172 kW'); assert.deepStrictEqual(flags({ ...block, reuse: 'none', it: 170 }), ['heat', 'ground'], 'a ground loop with nowhere to send the heat');

// Nothing breaks at the far ends of any control.
const all = o => Object.entries(o).reduce((list, [k, vs]) => list.flatMap(x => vs.map(v => ({ ...x, [k]: v }))), [{}]);
const ends = {
  house: all({ shell: ['old', 'code', 'tight'], sys: ['furnace', 'hp', 'cold', 'dual'], tons: [1.5, 5], fire: [40, 120], duct: ['small', 'mid', 'big'] }),
  school: all({ plant: ['water', 'air', 'rtu'], n: [1, 12], size: [10, 180], kids: [300, 720], oa: [5, 25], econ: [true, false], tower: ['small', 'big'], dt: [8, 18] }),
  data: all({ it: [500, 5000], liquid: [true, false], wrap: [true, false], supply: [56, 82], n: [1, 10], reject: ['tower', 'dry', 'adia', 'ground'] })
};
let runs = 0;
const finite = (v, at) => { if (typeof v === 'number') assert(Number.isFinite(v), at); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, at + '.' + k); };
for (const [k, list] of Object.entries(ends)) for (const x of list) {
  for (const T of [0, 10, 32, 45, 55, 65, 70, 75, 76, 95, 105]) { const o = M.RUN[k](x, T); finite(o, `${k} ${JSON.stringify(x)} ${T}`); assert(o.cost >= 0 && o.kw >= 0); if (k === 'data') assert(o.pue > 1); runs++; }
  for (const t of M.TEST[k](x)) assert(t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say);
  finite(M.annual(k, x), k);
}
// Every neighbor setting is safe at its ends.
for (const x of all({ it: [100, 5000], liquid: [true, false], n: [1, 10], reject: ['tower', 'dry', 'adia', 'ground'], site: ['town', 'far'], quiet: [true, false], wall: [true, false], grid: ['clean', 'coal'], solar: [0, 60], store: [0, 12], backup: ['diesel2', 'batt'], reuse: ['none', 'school', 'district'], rain: [true, false] }).map(y => ({ ...dc, ...y }))) {
  finite(M.RUN.data(x, 70), 'neighbor ends'); finite(M.annual('data', x), 'neighbor annual'); for (const t of M.TEST2.data(x)) assert(t.id && t.name && t.part && t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say);
}

// ---------- Three sizes of data center: hall, block, garage ----------
const SC = M.SCALE, gar = { scale: 'garage', it: 1, reject: 'split', quiet: true, solar: 12, store: 12, circuit: '120-15', reuse: 'house', backup: 'batt' };
const gd = (x, T = 95) => M.RUN.data(x, T), gflags = x => M.TEST2.data(x).filter(t => !t.ok).map(t => t.id);
// The SCALE table: every scale has every field, and its default sits inside its own slider.
for (const [k, S] of Object.entries(SC)) { assert(S.label && S.it.min < S.it.max && S.it.def >= S.it.min && S.it.def <= S.it.max && S.reject.length && S.reuse.length && S.backup.length && S.site.length && S.solar.max > 0 && S.store.length && Array.isArray(S.hide) && S.lim.it && S.lim.solar, `scale table ${k}`); for (const s of S.site) assert(S.siteFt[s] > 0, `${k} site ${s}`); }
assert.deepStrictEqual([SC.hall.it.def, SC.block.it.def, SC.garage.it.def], [1000, 150, 3], 'default computing load at each scale');
// fill() clamps. An old link has no scale and is a hall; a stale value cannot leave the scale's range; values that belong to another scale fall back.
assert.strictEqual(M.fill(dc).scale, 'hall'); assert.strictEqual(M.fill({ scale: 'garage', it: 50 }).it, 10); assert.strictEqual(M.fill({ scale: 'garage', it: .2 }).it, 1); assert.strictEqual(M.fill({ scale: 'block', it: 700 }).it, 500); assert.strictEqual(M.fill({ scale: 'block', it: 5 }).it, 50);
assert.strictEqual(M.fill({ scale: 'garage' }).it, 3); assert.strictEqual(M.fill({ scale: 'block' }).it, 150); assert.strictEqual(M.fill({ scale: 'nonsense', it: 800 }).scale, 'hall');
assert.strictEqual(M.fill({ scale: 'garage', reject: 'tower', reuse: 'district', backup: 'diesel2', site: 'far', solar: 60 }).reject, 'split'); assert.strictEqual(M.fill({ scale: 'garage', site: 'far', solar: 60 }).solar, 20); assert.strictEqual(M.fill({ scale: 'block', reject: 'ground' }).reject, 'dry'); assert.strictEqual(M.fill({ ...dc, reject: 'split' }).reject, 'tower');
// Circuit: 80% of volts x amps (NEC 210.20). 0.8 x 120 x 15 = 1,440; 0.8 x 240 x 20 = 3,840; x 30 = 5,760; x 50 = 9,600.
for (const [c, w] of [['120-15', 1440], ['240-20', 3840], ['240-30', 5760], ['240-50', 9600]]) near(gd({ ...gar, circuit: c }).circuitW, w, 1e-9, `circuit ${c}`);
// Garage plant: COP 3.5 at 95°F, 6 at 60°F and below, a straight line between: 77.5°F is 4.75. One kW at 95°F: cooling .2857, losses .02, PUE (1 + .2857 + .02) / 1 = 1.3057.
near(M.garageCop(95), 3.5, 1e-9, 'COP at 95'); near(M.garageCop(77.5), 4.75, 1e-9, 'COP at 77.5'); near(M.garageCop(60), 6, 1e-9, 'COP at 60'); near(M.garageCop(30), 6, 1e-9, 'COP stays 6 below 60');
{ const o = gd({ ...gar, reuse: 'none' }); near(o.kwCool, 1 / 3.5, 1e-9, 'split cooling kW'); near(o.pue, (1 + 1 / 3.5 + .02) / 1, 1e-9, 'garage PUE'); near(o.kw, 1 + 1 / 3.5 + .02, 1e-9, 'garage kW'); assert.strictEqual(o.water, 0, 'a mini-split uses no water');
  near(o.heat, 1, 1e-9, 'all power becomes heat'); near(o.tons, 1 * 3412 / 12000, 1e-9, 'garage tons'); }
// Evaporative cooler: fan and pump are 5% of the heat; water is 1.61 L per kWh of heat, only at 70°F and up. 3 kW at 95°F: 4.83 L/h = 1.276 gal/h.
{ const ev = { ...gar, it: 3, reject: 'evap', reuse: 'none' }, o = gd(ev), c = gd(ev, 65); near(o.kwCool, .15, 1e-9, 'evap cooling kW'); near(o.water, 3 * 1.61 / 3.785, 1e-9, 'evap water gal/h'); assert.strictEqual(c.water, 0, 'no evaporation below 70°F'); near(gd(ev, 70).water, o.water, 1e-9, 'evaporation starts at 70°F'); near(o.pue, 1 + .05 + .02, 1e-9, 'evap PUE'); }
// Sound: 6 dB per doubling, so 30 ft is 20 dB under 3 ft. Quiet split 41 -> 21 dBA; full split 47 -> 27; evaporative 50 (assumption) -> 30. A rack at 1 kW is idle, 35 - 20 (wall) = 15 dBA; at 10 kW it is 72 - 20 = 52. Levels add as 10 log (10^(a/10) + 10^(b/10)).
{ const add = (a, b) => 10 * Math.log10(10 ** (a / 10) + 10 ** (b / 10)); near(gd(gar).neighborDba, add(21, 15), 1e-9, 'quiet split plus 1 kW of servers'); near(gd({ ...gar, quiet: false }).neighborDba, add(27, 15), 1e-9, 'split at full speed');
  near(gd({ ...gar, reject: 'evap' }).neighborDba, add(30, 15), 1e-9, 'evaporative cooler'); near(gd({ ...gar, it: 10 }).neighborDba, add(21, 52), 1e-9, '10 kW of servers behind a garage wall'); near(gd({ ...gar, it: 5.5 }).neighborDba, add(21, 35 + 37 * (.55 - .1) / .9 - 20), 1e-9, 'servers scale between 1 and 10 kW');
  near(gd(gar).dbaHome, gd(gar).neighborDba, 1e-12, 'dbaHome is the neighbor window'); assert(gd(gar).dbaLot > gd(gar).dbaHome, 'closer to the unit is louder'); }
// Roof: 6.25 m2 per kW x 10.764 ft2 per m2 = 67.275 ft2 per kW. 4 kW is 269.1 ft2; 13 kW is 874.6 and fits on 900; 13.5 kW is 908.2 and does not.
near(gd({ ...gar, solar: 4 }).roofFt2, 4 * 6.25 * 10.764, 1e-9, 'roof area of 4 kW'); near(gd({ ...gar, solar: 4 }).roofFt2, 269.1, .01, 'roof area by hand');
assert.strictEqual(gd({ ...gar, solar: 13 }).roofFits, true); assert.strictEqual(gd({ ...gar, solar: 13.5 }).roofFits, false); assert.strictEqual(gd({ ...gar, solar: 0 }).roofFt2, 0);
near(gd({ ...gar, solar: 4 }).solarKwh, 4 * 1308, 1e-9, 'garage solar kWh');
// Rain: 2,000 ft2 x 37.86 in x 0.623 gal x 0.9 = 42,456 gal a year. The barrel covers min(1, rain / evaporated water); a split has no water to cover.
{ const ev = { ...gar, it: 3, reject: 'evap', rain: true }, o = gd(ev); near(M.RAINGAR, 42456.2, .5, 'rain off a garage roof'); near(o.rainShare, Math.min(1, M.RAINGAR / M.annual('data', { ...ev, rain: false }).water), 1e-9, 'rain share'); assert.strictEqual(o.rainShare, 1, 'rain covers a small cooler');
  assert.strictEqual(gd({ ...ev, rain: false }).rainShare, 0); assert.strictEqual(gd({ ...gar, rain: true }).rainShare, 0, 'a split needs no rain'); assert.strictEqual(gd({ ...ev, it: 10 }).rainShare, 1);
  assert(gd({ ...ev, rain: false }).wue > 0 && gd(ev).wue === 0, 'rain takes the tap water to zero'); }
// Heat to the house: the rack covers min(rack kW, house loss) whenever the house is heating. At 10°F the code house loses (117+140+53+60+194.4) x 60 = 33,864 Btu/h = 9.925 kW, so 3 kW covers 3 / 9.925 = 30.2%.
{ const x = { ...gar, it: 3 }, cold = (117 + 140 + 53 + 60 + 194.4) * 60 / 3412; near(gd(x).houseShareCold, 3 / cold, 1e-9, 'house share at 10°F'); near(gd(x).houseShareCold, .3022, .0005, 'house share at 10°F, by hand');
  const wt = []; for (let t = 10; t <= 95; t += 5) wt.push([t, Math.exp(-((t - 57) ** 2) / (2 * 19 ** 2))]); const tot = wt.reduce((q, w) => q + w[1], 0); let re = 0, need = 0;   // hours near each temperature, as the model weighs them
  for (const [t, w] of wt) { const L = M.houseLoad('code', t); if (L.mode === 'heat') { need += L.total / 3412 * w / tot * 8760; re += Math.min(3, L.total / 3412) * w / tot * 8760; } }
  near(gd(x).houseShare, re / need, 1e-9, 'yearly house share by hand'); near(gd(x).reuseKwh, re, 1e-6, 'kWh of heat into the house');
  assert(gd(x).houseShare > 0 && gd(x).houseShare < 1 && gd(x).reuseKwh > 0, 'a year of house heat'); assert(gd({ ...x, it: 6 }).houseShare > gd(x).houseShare, 'a bigger rack covers more'); assert(gd({ ...x, houseShell: 'tight' }).houseShare > gd({ ...x, houseShell: 'old' }).houseShare, 'a tight house needs less, so the rack covers more');
  assert.strictEqual(gd({ ...x, reuse: 'none' }).houseShare, 0); assert.strictEqual(gd(x, 95).reuse, 0, 'summer heat goes out through the plant'); near(gd(x, 10).reuse, 3, 1e-9, 'winter heat goes into the house'); assert(gd(x, 20).kwCool < gd({ ...x, reuse: 'none' }, 20).kwCool, 'less to reject when the house takes it'); }
// Output names the hall already uses are all there at garage and block.
for (const x of [gar, { ...dc, scale: 'block', it: 150 }]) for (const k of ['pue', 'dbaHome', 'dbaLot', 'wue', 'hourlyMatch', 'annualMatch', 'erf', 'tco2', 'water', 'kw', 'cost', 'tons', 'cap', 'kwhYear', 'pueYear', 'battCost', 'reuseKwh', 'households', 'waterSource']) assert(Number.isFinite(gd(x)[k]), `${x.scale} output ${k}`);
// Block: the hall's formulas with sound sources scaled to one module. One dry cooler per 150 kW: 150 kW is 1 unit, 300 is 2 (+3.01 dB), 500 is 4 (+6.02 dB). 58 dBA adiabatic cooler at 10 m, quiet 50; 300 ft is 20 log (300/32.8) = 19.2 dB less.
{ const b = { ...dc, scale: 'block', it: 150, reject: 'adia', quiet: true, site: 'far' }; near(gd(b).dbaHome, 50 - 20 * Math.log10(300 / 32.8), 1e-9, 'block sound at 300 ft'); near(gd({ ...b, it: 300 }).dbaHome, gd(b).dbaHome + 10 * Math.log10(2), 1e-9, 'two modules');
  near(gd({ ...b, it: 500 }).dbaHome, gd(b).dbaHome + 10 * Math.log10(4), 1e-9, 'four modules'); near(gd({ ...b, site: 'town' }).dbaHome, 50 - 20 * Math.log10(50 / 32.8), 1e-9, 'block sound at 50 ft'); near(gd({ ...b, site: 'edge' }).dbaHome, 50 - 20 * Math.log10(150 / 32.8), 1e-9, 'block sound at 150 ft');
  assert.strictEqual(M.fill(b).n, 2, 'one module and a spare'); assert.strictEqual(M.fill({ ...b, it: 500 }).n, 5);
  assert.deepStrictEqual(M.TEST2.data(b).map(t => t.id), M.TEST2.data({ ...b, scale: 'hall', site: 'far' }).map(t => t.id), 'a block gets the hall list'); }
// Tests per scale: the hall list is today's; the garage list has six lines with a number and a limit in each.
assert.deepStrictEqual(M.TEST2.data(dc).map(t => t.id), ['sound', 'night', 'hum', 'water', 'pue', 'clean', 'heat', 'backup', 'land'], 'hall list'); assert.deepStrictEqual(M.TEST2.data({ ...dc, scale: 'hall' }), M.TEST2.data(dc), 'hall list is unchanged by the scale field');
assert.deepStrictEqual(M.TEST2.data(gar).map(t => t.id), ['circuit', 'sound', 'roof', 'clean', 'water', 'heat']);
for (const t of M.TEST2.data(gar)) assert(t.name && t.part && /\d/.test(t.say) && !/NaN|undefined|Infinity|null/.test(t.say), t.id);
// Circuit test: 1 kW + cooling .2857 + .02 = 1,306 W <= 1,440; 3 kW evap is 3,210 W, over 1,440 and under 3,840.
assert(!gflags(gar).includes('circuit') && gflags({ ...gar, reject: 'evap', it: 3 }).includes('circuit') && !gflags({ ...gar, reject: 'evap', it: 3, circuit: '240-20' }).includes('circuit'), 'circuit test'); near(gd({ ...gar, it: 3, reject: 'evap' }).loadW, 3210, 1e-6, 'evap 3 kW circuit load');
assert(gflags({ ...gar, it: 10, circuit: '240-50' }).includes('sound') && !gflags(gar).includes('sound'), 'sound test'); assert(gflags({ ...gar, solar: 14 }).includes('roof') && !gflags({ ...gar, solar: 13 }).includes('roof'), 'roof test');
assert(gflags({ ...gar, solar: 0 }).includes('clean') && !gflags({ ...gar, solar: 0, grid: 'clean' }).includes('clean'), 'clean test'); assert(gflags({ ...gar, reject: 'evap', rain: false }).includes('water') && !gflags({ ...gar, reject: 'evap', rain: true }).includes('water') && !gflags({ ...gar, rain: false }).includes('water'), 'water test');
assert(gflags({ ...gar, reuse: 'none' }).includes('heat') && gflags({ ...gar, it: 1, houseShell: 'old' }).includes('heat') && !gflags(gar).includes('heat'), 'heat test');
// The three designs the spec requires.
// One: 1 kW, quiet split, 12 kW of roof solar (the spec's 4 kW cannot reach 90% of the hours: 4 kW makes 5,232 kWh and the rack uses about 11,400), 12 h battery, 120 V 15 A, heat to the house.
assert.deepStrictEqual(gflags(gar), [], 'design one passes'); assert.deepStrictEqual(gflags({ ...gar, solar: 4 }), ['clean'], 'with 4 kW of roof the hours do not match'); assert.deepStrictEqual(gflags({ ...gar, solar: 4, grid: 'clean' }), [], 'the spec’s 4 kW passes on a clean grid');
// Two: 3 kW evaporative, rain, 20 kW of roof, 12 h, 240 V 20 A. The circuit, sound, water and heat pass. 20 kW of panels is 1,346 ft2 and the roof has 900, and the hours fall short. That is the lesson.
const g2 = { scale: 'garage', it: 3, reject: 'evap', rain: true, solar: 20, store: 12, circuit: '240-20', reuse: 'house', backup: 'batt' };
assert.deepStrictEqual(gflags(g2), ['roof', 'clean'], 'design two fails on the roof'); assert(gd(g2).roofFt2 > 1300);
// Largest rack that fits: with 13 kW (874.6 ft2, the most that fits in .5 kW steps) and a 12 h battery the largest rack that passes everything is 1 kW; 1.5 kW falls to 80% of the hours.
{ const ok = []; for (let it = 1; it <= 10; it += .5) if (!gflags({ ...g2, it, solar: 13, circuit: '240-50' }).length) ok.push(it); assert.deepStrictEqual(ok, [1], 'largest garage rack that passes on 900 ft2 of roof'); assert.deepStrictEqual(gflags({ ...g2, it: 1.5, solar: 13, circuit: '240-50' }), ['clean']); near(gd({ ...g2, it: 1.5, solar: 13 }).hourlyMatch, .797, .001, 'a 1.5 kW rack on 13 kW of roof'); }
// Three: 150 kW module, spray cooler, quiet, wall, 300 ft, heat to the school, 2 MW, 12 h, batteries (liquid cooled, so the school gets 70% of the heat on offer).
const blk = { ...dc, scale: 'block', it: 150, liquid: true, reject: 'adia', quiet: true, wall: true, site: 'far', reuse: 'school', solar: 2, store: 12, backup: 'batt' };
assert.deepStrictEqual(flags(blk), [], 'design three passes'); assert.deepStrictEqual(flags({ ...blk, reuse: 'none' }), ['heat']);
// Every scale x reject x reuse x circuit x temperature gives finite numbers and clean words (bad picks fall back, so all combinations are safe).
{ let n = 0; const T = [0, 10, 32, 59, 60, 69.9, 70, 95, 105];
  for (const scale of ['hall', 'block', 'garage']) for (const x of all({ reject: ['tower', 'dry', 'adia', 'ground', 'split', 'evap'], reuse: ['none', 'school', 'district', 'house'], circuit: ['120-15', '240-20', '240-30', '240-50'], it: [0, 1, 3, 10, 150, 500, 5000], quiet: [true, false], rain: [true, false] })) {
    const y = { ...dc, scale, ...x, solar: 7, store: 12, backup: 'batt' };
    for (const t of T) { const o = M.RUN.data(y, t); finite(o, `${scale} ${JSON.stringify(x)} ${t}`); assert(o.pue > 1 && o.kw > 0 && o.cost >= 0, `${scale} ${t}`); n++; }
    finite(M.annual('data', y), 'scale annual'); finite(M.curve('data', y), 'scale curve');
    for (const t of M.TEST2.data(y)) assert(t.id && t.name && t.part && t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say);
    if (scale !== 'hall' || x.it > 0) for (const t of M.TEST.data(y)) assert(t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say); }
  assert(n > 5000); }
// annual() runs at every scale: kWh from the hourly model, tons of CO2 and heat sent away.
{ const a = M.annual('data', gar), e = gd(gar); near(a.kwh, e.kwhYear, e.kwhYear * 1e-9, 'garage annual kWh'); near(a.tco2, e.tco2, 1e-9, 'garage annual tons'); near(a.reusedMwh, e.reuseKwh / 1000, 1e-9, 'garage annual heat to the house'); assert(a.kwh > 8760 && a.cost > 0);
  const b = M.annual('data', blk); near(b.kwh, gd(blk).kwhYear, b.kwh * 1e-9, 'block annual kWh'); assert(b.reusedMwh > 0); }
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
// Every lesson task opens something real, and what it tells a student to expect is what the model does.
require('../system/lessons.js'); const L = window.SystemLessons, go = (slug, change = {}, T = L[slug].T) => M.RUN[L[slug].at]({ ...M.START[L[slug].at], ...change }, T);
for (const [slug, t] of Object.entries(L)) {
  assert(X.B[t.at] && (t.call ? X.CALLS[t.at].list.some(c => c.id === t.call) : t.layer && t.T !== undefined && (!t.part || X.B[t.at].parts[t.part])), `${slug} opens nothing`);
  for (const [f, ok] of Object.entries(t.need || {})) assert(ok.includes(M.START[t.at][f]), `${slug} starts without its part`);
  assert(!/[—–]/.test(t.title + t.say), `dash in ${slug}`);
}
{ const o = go('heat', { it: 2000 }), hand = 2000 * 3412 / 12000; assert(hand < o.tons && hand > o.tons * .92, 'kilowatts to tons'); }
{ const a = go('airflow', { duct: 'small' }), b = go('airflow', { duct: 'big' }); assert(b.air.sp < a.air.sp && b.air.q > a.air.q && b.rooms[5] < a.rooms[5] - 3, 'duct task'); }
assert(go('moist-air').mode === 'cool' && go('moist-air', {}, 40).mode === 'heat', 'drain task');
{ const a = go('heating', { sys: 'hp', tons: 3 }), b = go('heating', { sys: 'hp', tons: 3 }, 10); assert(a.strip === 0 && b.strip > 0 && b.cop < a.cop - 1, 'balance point task'); }
assert(go('loads', { shell: 'old' }).load.total > 3 * go('loads', { shell: 'tight' }).load.total, 'insulation task');
for (const dt of [10, 16]) { const o = go('chillers', { dt }); near(o.tons * 24 / dt, o.gpm, .5, 'flow task'); }
for (const plant of ['water', 'air', 'rtu']) assert(go('compressors', { plant }, 105).kwt > go('compressors', { plant }).kwt * 1.1, 'compressor task');
assert(go('filters', { oa: 10 }).tons > go('filters').tons + 5, 'fresh air task');
assert(go('boilers').heat > 1e5 && go('boilers', {}, 10).heat > go('boilers').heat, 'boiler task');
near(M.wet(95), 76, .1, 'wet bulb in the tower task'); assert(go('evaporative', { tower: 'big' }).tower < go('evaporative').tower && go('evaporative', { tower: 'big' }).tower > 76, 'tower task');
console.log(`System math passed: ${runs.toLocaleString('en-US')} designs and temperatures.`);
