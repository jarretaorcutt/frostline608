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
// Water follows the heat rejected (load plus compressor heat), at 1,050 Btu a pound, x 4/3 at 4 cycles. On a 95°F day the whole heat leaves as vapor.
near(hot(dc).water, hot(dc).rejBtu / 1050 / 8.33 * 4 / 3, .001, 'tower makeup'); assert(hot(dc).rejBtu > hot(dc).did * 12000, 'compressor heat is rejected too');
// Spray: nothing below 75°F; above it, .8 of the dry-bulb to wet-bulb gap over a 20°F air rise of the heat evaporates. Chicago's old 95°F day has a 76°F wet bulb.
near(hot({ ...dc, reject: 'adia' }).water, hot({ ...dc, reject: 'adia' }).rejBtu / 1050 / 8.33 * .8 * (95 - 76) / 20, .001, 'spray cooler on the hot day'); assert.strictEqual(M.RUN.data({ ...dc, reject: 'adia' }, 70).water, 0, 'no spray below 75°F'); assert.strictEqual(hot({ ...dc, reject: 'ground' }).water, 0);
// Water depends on the place. Towers are nearly climate-blind (the servers' own heat dominates; Lei and Masanet 2022, Wemhoff 2.1 to 2.4 L/kWh Boston to Phoenix). Spray coolers swing widely.
{ const w = (c, r, liq = false) => M.RUN.data({ ...M.START.data, climate: c, reject: r, liquid: liq }, 60).wue;
  assert(w('phoenix', 'tower') > w('reno', 'tower') && w('miami', 'tower') > w('seattle', 'tower') * 1.05, 'hot places use more tower water'); assert(w('phoenix', 'tower') / w('reno', 'tower') < 1.4, 'towers vary only a little by climate');
  assert(w('phoenix', 'adia') > 5 * w('seattle', 'adia') && w('phoenix', 'adia') > w('miami', 'adia'), 'spray water swings by climate and is less in humid air');
  assert(w('phoenix', 'tower', true) > .85 * w('phoenix', 'tower'), 'liquid cooling alone saves a few percent of tower water, not 70%'); }
// Rain: 196 x 96 ft roof x 34 in x 0.623 gal x 0.9 = 358,704 gal a year, taken off the tower's makeup and never below zero.
near(M.RAINGAL, 358704, 1, 'rain off the roof'); { const r = { ...dc, rain: true }, a = M.annual('data', dc), b = M.annual('data', r); near(a.water - b.water, M.RAINGAL, 1, 'rain offsets makeup'); near(hot(r).rainShare, M.RAINGAL / a.water, 1e-6, 'share covered');
  assert.strictEqual(M.annual('data', { ...dc, it: 30, rain: true }).water, 0, 'rain cannot make water negative'); }
// WUE is liters over IT kWh. The grid's own water adds 4.52 L per kWh of site power, less the solar share.
near(hot(dc).wue, M.annual('data', dc).water * 3.785 / (1000 * 8760), 1e-6, 'wue'); near(hot(dc).waterSource, hot(dc).wue + hot(dc).pueYear * 4.52, 1e-6, 'water at the power plant');
near(hot(dc).households, M.annual('data', dc).water / 365 / 300, 1e-6, 'households at 300 gal a day');
// Solar: 44 MW x 1,000 x 1,308 = 57,552,000 kWh. Land: 44 x 7 = 308 acres (one land figure, 7 acres per MW, from places.js). Annual match is capped at 1.
{ const x = { ...nb, solar: 44 }, a = hot(x); near(a.solarKwh, 57552000, 1, 'solar kWh'); near(a.acres, 308, 1e-9, 'acres'); near(a.annualMatch, Math.min(1, 57552000 / a.kwhYear), 1e-9, 'annual match');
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
// Backup: NOx and PM are peak site kW x 100 test hours x g/kWh. Tier 2 at 6.4 and .20 (engines over 560 kW), Tier 4 at .67 and .03.
{ const a = hot(nb), b = hot({ ...nb, backup: 'diesel4' }), kw = M.RUN.data(nb, 95).kw; near(a.noxKg, kw * 100 * 6.4 / 1000, 1e-6, 'NOx'); near(a.pmKg, kw * 100 * .2 / 1000, 1e-6, 'PM'); near(b.noxKg / a.noxKg, .67 / 6.4, 1e-9, 'Tier 4 NOx'); assert.strictEqual(hot({ ...nb, backup: 'batt' }).noxKg, 0); }

// The start design annoys the neighbors, and two designs do not.
assert(flags(M.START.data).length >= 5, `start design should fail five neighbor tests, fails ${flags(M.START.data)}`);
const edge = { ...dc, liquid: true, n: 4, site: 'edge', reject: 'adia', quiet: true, wall: true, grid: 'coal', solar: 44, store: 12, backup: 'batt', reuse: 'district' };
assert.deepStrictEqual(flags(edge), [], 'Edge of town');
// The school's block holds 170 kW of computing. At 1,000 kW the school takes too little of the heat (it is a small building), so the heat test fails and the rest pass.
const block = { ...dc, liquid: true, n: 2, site: 'town', reject: 'ground', quiet: true, wall: true, grid: 'clean', solar: 0, store: 0, backup: 'batt', reuse: 'school' };
assert.deepStrictEqual(flags({ ...block, it: 170 }), [], 'On the school’s block at 170 kW'); assert.deepStrictEqual(flags({ ...block, it: 1000 }), ['heat'], 'On the school’s block at 1,000 kW');
assert.deepStrictEqual(flags({ ...block, it: 175 }), ['heat'], 'the limit is 172 kW'); assert.deepStrictEqual(flags({ ...block, reuse: 'none', it: 170 }), ['heat', 'ground'], 'a ground loop with nowhere to send the heat');

// The home limit counts every generator at full load, day and night (Eden, WI). One 2 MW set is 58.7 dBA at 150 ft. Added to 51.57 dBA of cooling that is 59.47. A wall takes both down 10, which is still over 45.
{ const night = x => M.TEST2.data(x).find(t => t.id === 'night'), x = { ...dc, n: 3, site: 'town', backup: 'diesel2' };
  near(hot(x).dbaAll, 59.47, .02, 'cooling and generator together, by hand'); assert.strictEqual(hot({ ...x, backup: 'batt' }).dbaAll, hot({ ...x, backup: 'batt' }).dbaHome, 'batteries add no sound');
  assert(!night(x).ok && /fails, day and night/.test(night(x).say), 'the first design fails the home limit day and night');
  assert.deepStrictEqual(flags({ ...block, it: 170, backup: 'diesel4' }), ['night'], 'one clean diesel behind a wall still fails at 150 ft'); assert(night({ ...block, backup: 'diesel4' }).part === 'gen' && /generators fail it, day and night/.test(night({ ...block, backup: 'diesel4' }).say), 'the page says the generators did it');
  assert(night({ ...block, backup: 'diesel4', site: 'edge' }).ok && !night({ ...block, backup: 'diesel4', site: 'edge', wall: false }).ok && night({ ...block, backup: 'diesel4', site: 'far', wall: false }).ok, 'a wall at 600 ft or open land at 2,000 ft brings a generator under 45'); }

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

// ---------- Phase 4: climate, elevation, power from somewhere else, a river ----------
{
  const P = require('../system/places.js'), CL = M.CLIM, hotD = (x, c) => M.RUN.data({ ...x, climate: c }, CL[c].hot), fl = x => M.TEST2.data(x).filter(t => !t.ok).map(t => t.id);
  // Places: every metro kept has all six numbers; a missing wet bulb is marked assumed and falls back to the model's own rule.
  assert(P.PLACES.length >= 25 && P.PLACES.every(m => ['elevFt', 'hotDb', 'coldDb', 'pvKwhPerKw', 'rainIn', 'egridLb'].every(k => Number.isFinite(m[k]) && m.src[k] !== undefined)), 'places are complete');
  assert(P.PLACES.every(m => m.hotMcwb !== null || m.mcwbAssumed) && P.SOURCES.length === 8 && P.SOURCES.every(x => x.g > 0 && x.src.lifecycleG !== undefined), 'sources');
  assert.strictEqual(M.DEFAULT_CLIMATE, 'reno'); assert.strictEqual(M.fill({}).climate, 'chicago', 'an old link is Chicago'); assert.strictEqual(M.fill({ climate: 'nowhere' }).climate, 'reno'); assert.strictEqual(M.fill(M.START.data).climate, 'reno');
  assert.strictEqual(M.fill({}).grid, 'coal', 'an old link keeps its coal grid'); assert.strictEqual(M.fill({ climate: 'reno' }).grid, 'local'); assert.strictEqual(M.fill({ grid: 'avg' }).grid, 'avg');
  // Chicago's year is today's: bins 10..95, centre 57, spread 19, 8,760 hours. Other years run from the cold design day to the hot one and sum to 8,760.
  { const b = []; for (let t = 10; t <= 95; t += 5) b.push([t, Math.exp(-((t - 57) ** 2) / (2 * 19 ** 2))]); const q = b.reduce((x, y) => x + y[1], 0);
    assert.deepStrictEqual(CL.chicago.YEAR, b.map(([t, w]) => [t, w / q * 8760]), 'Chicago year is the original');
    for (const c of M.CLIMATES) { const Y = c.YEAR; near(Y.reduce((x, y) => x + y[1], 0), 8760, 1e-6, `year of ${c.id}`); assert.strictEqual(Y[0][0], c.coldDb); near(Y[Y.length - 1][0], c.hotDb, 1e-9, `hot end of ${c.id}`); } }
  // Wet bulb is today's rule scaled to the place's coincident wet bulb on its hot day: Phoenix 70 at 108, Denver 59 at 90 (hand: 42 + 63 x .68 = 84.84, x 70/84.84).
  near(CL.phoenix.wet(108), 70, 1e-9, 'Phoenix wet bulb'); near(CL.denver.wet(90), 59, 1e-9, 'Denver wet bulb'); near(CL.chicago.wet(95), M.wet(95), 1e-12, 'Chicago wet bulb is today’s'); assert(CL['miami'].wet(90) > CL.phoenix.wet(90), 'Miami is more humid');
  const assumed = P.PLACES.find(m => m.mcwbAssumed); if (assumed) near(CL[assumed.id].wet(assumed.hotDb), M.wet(assumed.hotDb), 1e-9, 'an assumed wet bulb follows the model’s rule');
  // Elevation: density 1 - .033 x 5.286 = .8256 and cooler capacity 1 - .031 x 5.286 = .8361 at Denver (5,286 ft). Fans move 1 / .8256 as much air.
  near(CL.denver.dens, 1 - .033 * 5.286, 1e-12, 'density at Denver'); near(CL.denver.derate, 1 - .031 * 5.286, 1e-12, 'cooler derate at Denver'); assert.strictEqual(CL.chicago.dens, 1);
  { const x = { it: 1000, liquid: false, wrap: true, supply: 74, n: 4, reject: 'dry' }, a = M.RUN.data({ ...x, climate: 'chicago' }, 70), b = M.RUN.data({ ...x, climate: 'denver' }, 70);
    near(b.cfm / a.cfm, 1 / CL.denver.dens, 1e-9, 'cfm for the same heat'); near(b.kwFan / a.kwFan, 1 / CL.denver.dens, 1e-9, 'fan power follows cfm'); near(b.cap / a.cap, CL.denver.derate, 1e-9, 'dry cooler capacity');
    assert.strictEqual(M.RUN.data({ ...x, climate: 'denver', reject: 'tower' }, 70).cap, 600, 'a tower is not derated');
    // 1,700 kW: 512 tons. Four 150-ton coolers are 600 tons at sea level and 502 at Denver.
    const y = { ...x, it: 1700 }; assert(!M.TEST.data({ ...y, climate: 'chicago' }).some(t => t.id === 'cap' && !t.ok) && M.TEST.data({ ...y, climate: 'denver' }).some(t => t.id === 'cap' && !t.ok), 'Denver fails the dry-cooler capacity that Chicago passes'); }
  // Local grid, rain and solar yield come from the place. Reno: 631.7 lb per MWh; rain 8.09 in on the hall roof; 1,665.1 kWh per kW.
  { const r = { ...dc, climate: 'reno', grid: 'local' }, o = M.RUN.data(r, 92); near(o.tco2, o.kwhYear * 631.735 * .4536 / 1e6, 1e-6, 'tons on Reno’s grid'); near(M.CLIM.reno.rainGal, 196 * 96 * 8.09 * .623 * .9, 1e-6, 'Reno roof rain');
    near(M.RUN.data({ ...r, solar: 2 }, 92).solarKwh, 2000 * 1665.1, 1e-6, 'Reno solar'); near(M.RUN.data({ ...r, grid: 'avg' }, 92).tco2, o.kwhYear * 767 * .4536 / 1e6, 1e-6, 'a grid override still works'); }
  // Garage: climate sets the roof. 1 kW of rack uses about 10,700 kWh a year; panels needed = kWh / yield, at 67.275 ft2 per kW.
  { const g = c => M.RUN.data({ scale: 'garage', climate: c, it: 1, reject: 'split', reuse: 'none' }, 90); near(g('phoenix').roofNeedFt2, g('phoenix').kwhYear / 1787 * 67.275, 1e-6, 'roof needed, Phoenix'); assert(g('phoenix').roofNeedFt2 < g('seattle').roofNeedFt2, 'Phoenix needs less roof than Seattle'); }
  // Reno default is a valid design.
  { const o = M.RUN.data(M.START.data, 92); finite(o, 'reno start'); assert(o.pueYear > 1 && o.hourlyMatch === 0 && o.tco2 > 0); for (const t of M.TEST2.data(M.START.data)) assert(t.say && !/NaN|undefined|Infinity|null/.test(t.say), t.say); }
  // Power from elsewhere. Delivered = MW x 8,760 x capacity factor x .95. Geothermal at .659: 10 MW = 54,842 MWh. Land 6 acres per MW; water 270 gal per MWh; price mid-range $87.50.
  const hall = { climate: 'reno', it: 5000, liquid: true, wrap: true, supply: 74, n: 10, reject: 'dry', backup: 'batt', reuse: 'none', solar: 0, store: 0 }, H = M.CLIM.reno.hot, run = x => M.RUN.data({ ...hall, ...x }, H);
  { const a = run({ offsite: { geo: 10 } }); near(a.supplyMwh.geo, 10 * 8760 * .659 * .95, 1e-6, 'geothermal MWh'); near(a.supplyMwh.geo, 54842, 1, 'geothermal MWh by hand'); near(a.offsiteAcres, 60, 1e-9, 'geothermal acres'); near(a.offsiteWaterGal, a.supplyMwh.geo * 270, 1e-3, 'geothermal water');
    near(a.supplyCost, a.supplyMwh.geo * 87.5, 1e-6, 'geothermal cost'); assert.strictEqual(a.supplyCostMissing.length, 0);
    near(a.firmShare, 1, 1e-12, 'firm share is capped at the whole load'); near(a.gridShare, 0, 1e-12); near(a.tco2, a.kwhYear * 38 / 1e6, 1e-6, 'lifecycle carbon of geothermal: 38 g per kWh (IPCC AR5 median)');
    assert(run({ offsite: { hydro: 5 } }).supplyCostMissing.includes('hydro') && Number.isFinite(run({ offsite: { hydro: 5 } }).supplyCost), 'a source with no price is left out, not NaN');
    near(run({ offsite: { gas: 5 } }).supplyMwh.gas, 5 * 8760 * .587 * .95, 1e-6, 'gas MWh'); }
  // Firm power lesson: nine MW of geothermal covers 99% of the hours with no battery and no solar on site. Eight does not reach 90%.
  { const geo = mw => run({ offsite: { geo: mw } }); assert(geo(9).hourlyMatch >= .9 && geo(8).hourlyMatch < .9 && geo(9).hourlyMatch === geo(9).annualMatch, 'geothermal MW for the hourly goal'); assert(!fl({ ...hall, offsite: { geo: 9 } }).includes('clean') && fl(hall).includes('clean'), 'clean test with firm power');
    // Gas fills the gaps but is not clean, and the same MW of nuclear is firm too.
    assert.strictEqual(run({ offsite: { gas: 20 } }).hourlyMatch, 0, 'gas is never clean'); near(run({ offsite: { gas: 20 } }).firmShare, 1, 1e-12); near(run({ offsite: { gas: 20 } }).tco2, run().kwhYear * 490 / 1e6, 1e-6, 'gas carbon at 490 g per kWh (IPCC AR5 median)');
    assert(run({ offsite: { nuclear: 7 } }).hourlyMatch > .9); assert(run({ offsite: { geo: 4, nuclear: 3 } }).firmShare > run({ offsite: { geo: 4 } }).firmShare);
    // The same energy from far solar (25 MW x .24 x .95 x 8,760) is the yearly total, but the hours are not covered without a battery.
    const sol = (mw, store = 0) => run({ offsite: { solar_far: mw }, store }), E = run().kwhYear / 1000 / (8760 * .24 * .95);
    near(sol(E).annualMatch, 1, 1e-9, 'same energy, yearly match'); assert(sol(E, 0).hourlyMatch < .35 && sol(E, 12).hourlyMatch > .6 && sol(E, 12).hourlyMatch < .9, 'far solar with a 12 h battery gets close, not there');
    near(sol(E, 12).hourlyMatch, .3 + .425, 1e-9, 'solar share 1: .3 by day plus 12 h x .85 / 24');
    // Spec 6: far solar and 12 h of battery, no field on site, reaches the goal and passes the land test.
    const f = { ...hall, offsite: { solar_far: 50 }, store: 12 }; assert(M.RUN.data(f, H).hourlyMatch >= .9 && !fl(f).includes('clean') && !fl(f).includes('land')); near(M.RUN.data(f, H).offsiteAcres, 50 * 7, 1e-9, 'far solar acres'); assert(/350 acres/.test(M.TEST2.data(f).find(t => t.id === 'land').say), 'land text names the far acres');
    assert(sol(E, 12).tco2 > 0 && sol(E, 12).tco2 < sol(E, 0).tco2, 'a battery cuts the grid hours'); // wind covers part of the hours by itself
    assert(run({ offsite: { wind: 30 } }).hourlyMatch > 0 && run({ offsite: { wind: 30 } }).hourlyMatch <= run({ offsite: { wind: 30 } }).annualMatch); }
  // fill() keeps offsite inside the scale's limits, drops junk, and the garage has none.
  assert.deepStrictEqual(M.fill({ offsite: { geo: 500, wind: -3, bogus: 4, nuclear: 'x' } }).offsite, { geo: 60 }); assert.deepStrictEqual(M.fill({ scale: 'garage', offsite: { geo: 5 } }).offsite, {}); assert.deepStrictEqual(M.fill({ scale: 'block', offsite: { wind: 9 } }).offsite, { wind: 2 });
  // River: 60°F at 65°F air, 80°F from 95°F, 40°F at 35°F and below, one straight line between (it used to stop at 60°F; winter rivers run colder). Flow = Btu/h / (500 x rise). Nothing evaporates. Discharge <= min(river + 5, 90).
  { const rv = { ...hall, reject: 'river', climate: 'chicago', supply: 74, rise: 5 }, at = (x, T) => M.RUN.data({ ...rv, ...x }, T);
    near(M.CLIM.reno.river(65), 60, 1e-9); near(M.CLIM.reno.river(80), 70, 1e-9, 'river at 80°F air'); near(M.CLIM.reno.river(100), 80, 1e-9); near(M.CLIM.reno.river(50), 50, 1e-9, 'river at 50°F air'); near(M.CLIM.reno.river(20), 40, 1e-9, 'winter river floor');
    const m = at({}, 55), w = at({}, 95); near(m.riverT, 160 / 3, 1e-9); near(m.discharge, 160 / 3 + 5, 1e-9, 'warms 5°F'); assert.strictEqual(m.water, 0, 'no tower water'); assert(m.free > 0 && w.free < m.free, 'free cooling in mild weather, chillers in summer');
    near(m.riverGpm, (m.did * 12000 + m.kwChill * 3412) / (500 * 5), 1e-6, 'river flow'); near(at({ rise: 10 }, 55).riverGpm, m.riverGpm / 2, 1e-6, 'twice the rise, half the water');
    assert(!fl(rv).includes('river') && fl({ ...rv, rise: 10 }).includes('river'), 'warming the river 10°F fails'); assert(M.TEST2.data(rv).some(t => t.id === 'river') && !M.TEST2.data(hall).some(t => t.id === 'river'), 'the river test only shows for river cooling');
    assert(M.fill({ ...rv, scale: 'block', it: 150 }).reject === 'river' && M.fill({ scale: 'garage', reject: 'river' }).reject === 'split'); }
  // Sweep: every place x every way to reject heat x every scale, hot day and mild, is finite.
  for (const c of M.CLIMATES) for (const [sc, rj] of [['hall', ['tower', 'dry', 'adia', 'ground', 'river']], ['block', ['dry', 'adia', 'river']], ['garage', ['split', 'evap']]]) for (const reject of rj) {
    const x = { ...dc, scale: sc, climate: c.id, reject, it: M.SCALE[sc].it.def, solar: sc === 'garage' ? 5 : 4, store: 4, offsite: sc === 'garage' ? {} : { solar_far: 1, geo: 1, wind: 1 }, reuse: 'none', rain: true, backup: sc === 'garage' ? 'batt' : 'diesel2' };
    for (const T of [c.cold, 55, c.hot]) finite(M.RUN.data(x, T), `${c.id} ${sc} ${reject} ${T}`); finite(M.annual('data', x), 'annual'); for (const t of M.TEST2.data(x)) assert(t.say && !/NaN|undefined|Infinity|null/.test(t.say), `${c.id} ${sc} ${reject}: ${t.say}`); for (const t of M.TEST.data(x)) assert(!/NaN|undefined|Infinity|null/.test(t.say)); }
}
// The bar in the power menu: each source's share of a year's hours adds to 1, and the clean ones add to the hourly match.
for (const off of [{}, { geo: 9 }, { solar_far: 45, wind: 20 }, { nuclear: 10, hydro: 5, gas: 5, solar_far: 5 }]) for (const store of [0, 12]) {
  const h = M.RUN.data({ ...dc, it: 5000, offsite: off, store, climate: 'reno' }, 90), H = h.hours, clean = Object.values(H.firm).reduce((a, b) => a + b, 0) + H.solar + H.wind + H.battery;
  near(clean + H.gas + H.grid, 1, 1e-9, 'hours add to 1'); near(clean, h.hourlyMatch, 1e-9, 'clean hours are the hourly match'); near(H.grid, h.gridShare, 1e-9, 'grid hours'); }
// Lifecycle carbon: IPCC AR5 Annex III medians (wind 11, nuclear 12, PV 41 rooftop and 48 utility, hydro 24, geothermal 38, gas 490), and the source is listed.
{ const P = require("./../system/places.js"), g = Object.fromEntries(P.SOURCES.map(x => [x.id, x.g])); assert.deepStrictEqual([g.wind, g.nuclear, g.smr, g.solar, g.solar_far, g.hydro, g.geo, g.gas], [11, 12, 12, 41, 48, 24, 38, 490]); assert(/ipcc/.test(P.URLS[P.SOURCES[0].src.lifecycleG]), 'lifecycle source is listed'); }
// The battery gives back only .85 of the energy solar and wind leave over, so the hourly match can never pass the yearly energy, even with a huge battery.
for (const solar of [1, 3, 5, 8, 12, 30]) for (const store of [0, 4, 8, 12]) { const e = M.RUN.data({ ...M.START.data, solar, store }, 60); assert(e.hourlyMatch <= e.annualMatch + 1e-9, `hourly <= yearly at ${solar} MW, ${store} h`); }
// Rack scale chart is in kW, not the hall's 450-ton chart; the block's coolers are 150 kW (42.7 tons) each.
{ const c = M.curve('data', { ...M.START.data, scale: 'garage', reject: 'split', it: 3 }); assert.strictEqual(c.unit, 'kW'); assert(c.steps[0] >= 3 && c.steps[0] <= 5, 'a heat pump sized to a 3 kW rack'); assert(Math.max(...c.need.map(p => p[1])) <= 3 + 1e-9);
  const b = M.curve('data', { ...M.START.data, scale: 'block', reject: 'dry', it: 150 }); near(b.steps[0], 150 * 3412 / 12000, 1e-9, 'one block cooler is 42.7 tons'); }
// ---------- Facilities review fixes ----------
{ const S = M.START.data, ph = { ...S, climate: 'phoenix', it: 5000, n: 3 }, hotP = M.CLIM.phoenix.hot;
  // Too little cooling: the 124°F inlet hall must not pass PUE or water, and the checks say why.
  const h = M.RUN.data(ph, hotP), t = Object.fromEntries(M.TEST.data(ph).map(x => [x.id, x])), n = Object.fromEntries(M.TEST2.data(ph).map(x => [x.id, x]));
  assert(h.short > 0 && h.shortHot && h.inlet > 100, 'the small Phoenix plant is short');
  assert(!t.cap.ok && !t.pue.ok && /not meaningful/.test(t.pue.say), 'PUE is flagged when capacity is short');
  assert(!n.pue.ok && !n.water.ok && /not meaningful/.test(n.pue.say) && /not meaningful/.test(n.water.say), 'yearly PUE and water are flagged too');
  assert(!M.RUN.data(S, 92).shortHot, 'the start design has enough cooling');
  // Air-cooled capacity falls 1% for each °F above 95°F; at 95°F and below nothing changes. Towers are not derated.
  const dry = { ...S, climate: 'chicago', reject: 'dry' }, c95 = M.RUN.data(dry, 95).cap;
  near(M.RUN.data(dry, 105).cap, c95 * .9, 1e-9, 'dry cooler derate at 105°F'); near(M.RUN.data(dry, 80).cap, c95, 1e-9, 'no derate below 95°F');
  near(M.RUN.data({ ...dry, reject: 'tower' }, 105).cap, M.RUN.data({ ...dry, reject: 'tower' }, 95).cap, 1e-9, 'towers are not derated');
  assert(M.RUN.data({ ...dry, reject: 'adia' }, 105).cap > M.RUN.data(dry, 105).cap, 'spray cools the air the coil sees');
  // One land figure for solar.
  assert.strictEqual(M.ACRE, 7); assert.strictEqual(M.ACRE, M.SOURCES.find(x => x.id === 'solar').acres);
  // Nuclear's price is a new-build price, and says so.
  assert.strictEqual(M.SOURCES.find(x => x.id === 'nuclear').priceBasis, 'new-build'); }
console.log(`System math passed: ${runs.toLocaleString('en-US')} designs and temperatures.`);
