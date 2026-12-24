/* The text layer: English comes back untouched, another language keeps its numbers and its tags. Run: node tests/words.js */
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),code=fs.readFileSync(path.join(__dirname,'../words.js'),'utf8');
let n=0;const is=(a,b,m)=>{n++;assert.deepStrictEqual(a,b,m)};
/** A page with just enough in it. */
const page=(lang,WORDS,search='')=>{const w={document:{documentElement:{lang}},location:{search},WORDS};w.window=w;vm.runInContext(code,vm.createContext(w));return w.T};

// English: nothing changes, and nothing is written down.
const en=page('en-US');
for(const t of ['Tap the compressor.','<p>At <b>123 psig</b>, R-410A boils at 42°F.</p><p>Two.</p>','',' spaced  out '])is(en(t),t);
is(en(undefined),undefined);is(en(42),42);is(en.miss.size,0);
is(en('That is the {part}.',{part:'coil'}),'That is the coil.');is(en('{a} and {b}',{b:'two'}),'{a} and two');
is(page('es',undefined)('Tap the coil.'),'Tap the coil.','no table: English');

// What the table is looked up by.
is([...en.key('14 pounds')],[...en.key('9 pounds')]);
is([...en.key('Add 1,250.5 pounds')],['Add {1} pounds']);
is([...en.key('R-410A at 105°F is A2L? No. R-454B is, 3D or not, and so is CO2.')],['R-410A at {1}°F is A2L? No. R-454B is, 3D or not, and so is CO2.']);
is([...en.key('It is -5°F or −10°F, 50-60% and 3/8 inch in a 3-ton unit.')],['It is {1}°F or {2}°F, {3}-{4}% and {5}/{6} inch in a {7}-ton unit.']);
is([...en.key('<p>One <a href="x.html" class="y">link</a>.</p>\n<ul><li>Two</li><li>3 &deg;F</li></ul>')],['One <a>link</a>.','Two']);
is([...en.key('95 °F')],[]);is([...en.key('&frac12; &#8217; 12')],[]);

// A name that got a box of its own on the screen is still the same text.
is([...en.key('<b>Weigh</b> in <span class="whole" style="white-space: nowrap;">R-410A</span> at 95°F.')],['<b>Weigh</b> in R-410A at {1}°F.']);

// Another language.
const es=page('es',{es:{'Add {1} pounds.':'Agregue {1} libras.','{1} of {2} steps':'{2} pasos, van {1}','See <a>the rule</a> and <a>the guide</a>.':'Vea <a>la regla</a> y <a>la guía</a>.','That is the {part}.':'Tocó: {part}.','Coil':'Serpentín','<b>Red</b> is hot.':'<b>Rojo</b> es caliente.'}});
is(es('Add 14 pounds.'),'Agregue 14 libras.');is(es('3 of 13 steps'),'13 pasos, van 3');
is(es('<p class="say">Add 9 pounds.</p> <p><b>Red</b> is hot.</p>'),'<p class="say">Agregue 9 libras.</p> <p><b>Rojo</b> es caliente.</p>');
is(es('See <a href="a.html">the rule</a> and <a href="b.html" target="_blank">the guide</a>.'),'Vea <a href="a.html">la regla</a> y <a href="b.html" target="_blank">la guía</a>.');
is(es('That is the {part}.',{part:es('Coil')}),'Tocó: Serpentín.');is(es.miss.size,0);
is(es('Nobody wrote this 7 yet.'),'Nobody wrote this 7 yet.');is([...es.miss],['Nobody wrote this {1} yet.']);

// The collector.
const co=page('en',undefined,'?rush&words');co.at='cycle: Find the pump';co('<p>Tap 1.</p>');co.at='later';co('Tap 2.');const map=co.collect();
is([...map.keys()],['Tap {1}.']);is({...map.get('Tap {1}.')},{say:'Tap 1.',at:'cycle: Find the pump',n:2});
console.log(`Words: ${n} checks passed.`);
