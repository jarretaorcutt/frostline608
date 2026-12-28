/* The search, tried the way people type. node tests/find.js [-v]
   Run python3 make_site.py first: it writes index.data.js.
   "a > kind:name" must come first. "a ~ kind:name" must be in the first three. A bar means either one is fine. The name may be cut short, and a lesson may go by its address. */
const fs=require('fs'),path=require('path'),vm=require('vm'),ROOT=path.join(__dirname,'..')+'/',loud=process.argv.includes('-v');
global.window=global;const load=f=>vm.runInThisContext(fs.readFileSync(ROOT+f,'utf8'),{filename:f});load('index.data.js');
const F=require(ROOT+'find.js');let clock=process.hrtime.bigint();const ms=()=>{const n=process.hrtime.bigint(),d=Number(n-clock)/1e6;clock=n;return d};
const L=F.use(global.FindIndex),ready=ms(),dash=t=>t.toLowerCase().replace(/<[^>]+>|['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
let bad=0;const fail=(...a)=>{bad++;console.log('FAIL',...a)};

const SEARCHES=`
# what a dean, a teacher and a new student ask first
is it free > page:frostline-for-schools
privacy > page:frostline-for-schools
student data ~ page:frostline-for-schools | page:class-page
accreditation > page:frostline-for-schools
is there an app > page:frostline-for-schools
firewall > page:frostline-for-schools
for schools ~ page:frostline-for-schools
screen reader ~ page:frostline-for-schools
without internet ~ page:frostline-for-schools
rubric > page:lesson-plan-lab-design
who made this > page:about-the-author
contactor > part:contactor
what do i need to pass ~ page:section-608-practice-exam | page:mock-exam
teach me from the beginning ~ page:all-the-lessons
spanish ~ page:all-the-lessons
español ~ page:all-the-lessons
it stinks ~ symptom:it-smells-musty | symptom:you-smell-gas
sources > page:all-sources
where do the numbers come from > page:all-sources
i found a mistake > page:all-sources
standards ~ page:all-sources
competencies > page:skills-map
learning outcomes > page:skills-map
# plain names
superheat > word:superheat | lesson:superheat
subcooling > lesson:superheat | word:subcooling
recovery > lesson:recovery | page:recovery-and-evacuation-bench
exam > page:section-608-practice-exam
hospital > building:hospital
furnace > lesson:heating
heat pump > lesson:heating
chillers > lesson:chillers
library > page:library
teachers > page:for-teachers
my record > page:my-record
data center > building:data-center
gold mine > building:gold-mine
walk in > lesson:walk-ins
walk-in cooler > lesson:walk-ins
capacitor > part:dual-run-capacitor
schematics > lesson:schematics
cooling tower ~ equip:cooling-tower | lesson:chillers
reversing valve > part:reversing-valve
flame sensor > part:flame-sensor
anode rod > part:anode-rod
operating room ~ room:operating-room | equip:operating-room | building:hospital
cold aisle > room:cold-aisle
furnace in a house > equip:gas-furnace
school boiler > equip:boiler
data center chiller ~ equip:water-cooled-chiller | room:chiller-plant
chiller at the school > equip:water-cooled-chiller
kitchen hood > equip:wall-canopy-hood
hospital operating room > room:operating-room | equip:operating-room
data center cooling tower > equip:cooling-tower
rooftop unit ~ equip:office-rooftop-unit | equip:water-cooled-chiller
negative pressure room > equip:isolation-room
hvls > equip:ceiling-fans
ansul > equip:fire-suppression
caliper > part:caliper
blue knob > part:blue-valve
oxygen regulator > part:oxygen-regulator
practice exam > page:section-608-practice-exam
manual j > word:load-calculation | lesson:loads
micron > word:micron
micron gauge > part:micron-gauge
vacuum pump > part:vacuum-pump
recovery machine > part:recovery-machine
filter drier > part:filter-drier
condenser coil > part:condenser-coil
evaporator coil > part:evaporator-coil
suction line > part:suction-line
liquid line > part:liquid-line
contactor > part:contactor
thermostat > part:thermostat
igniter > part:igniter
heat exchanger > part:heat-exchanger
expansion tank > part:expansion-tank
wet pad > part:wet-pad
float switch > part:float-switch
torque wrench > part:torque-wrench
gas valve > part:gas-valve
latent heat > word:latent-heat
enthalpy > word:enthalpy
dew point > word:dew-point
compression ratio > word:compression-ratio
glide > word:glide
hopscotch > word:hopscotch
static pressure > word:static-pressure | lesson:airflow
refrigeration cycle > lesson:cycle
lab safety > lesson:lab-safety
moist air > lesson:moist-air
restaurant kitchen > building:restaurant-kitchen
cold storage > building:cold-storage
welding shop > building:welding-shop
class page > page:class-page
paper test > page:print-a-test
service calls ~ page:find-the-fault | page:recovery-calls
recovery calls > page:recovery-calls
mock exam > page:mock-exam
type 2 > page:type-ii-questions
type I > page:type-i-questions
core > page:core-questions
# one short word
leak ~ fault:low-charge | symptom:low-on-refrigerant | topic:finding-leaks
boiler > lesson:boilers
pump ~ part:compressor | part:circulator | part:vacuum-pump
filter > part:air-filter | lesson:filters
wiring > lesson:schematics
motor > lesson:motors
duct > lesson:airflow
compressor > part:compressor
torch > part:brazing-torch
ohms ~ word:volts-amps-and-ohms | lesson:electricity
vacuum ~ part:vacuum-pump | lesson:recovery | bench:evacuate
charge ~ lesson:charging | fault:low-charge
defrost > word:defrost
ice > symptom:ice-on-the-line
ton > word:ton-of-cooling
fan ~ part:condenser-fan | part:blower-motor | lesson:airflow
noise ~ dc: | lesson:air-and-noise | lesson:bad-air-and-noise
gauges > part:gauge-set
copper ~ lesson:tubing | part:soft-copper-coil
flare > word:flare
humidity > lesson:moist-air | word:relative-humidity
nitrogen > part:nitrogen-cylinder
scale ~ part:refrigerant-scale
# shop talk
freon > lesson:refrigerants
juice ~ lesson:refrigerants | symptom:low-on-refrigerant
puron > word:r-410a
txv > part:thermostatic-expansion-valve
tev > part:thermostatic-expansion-valve
tx valve > part:thermostatic-expansion-valve
metering device > word:metering-device
piston ~ part:piston | part:fixed-orifice
cap tube > part:capillary-tube
king valve ~ part:suction-service-valve | part:liquid-service-valve | part:receiver
squirrel cage > part:blower-wheel
sniffer > part:portable-leak-detector
jug > part:refrigerant-cylinder
t-stat > part:thermostat
tstat > part:thermostat
run cap > part:dual-run-capacitor
lineset > part:line-set
schrader > part:valve-core
core tool > part:core-tool
swamp cooler > lesson:evaporative
swamp cooler pads > part:wet-pad
reefer ~ part:truck-refrigeration-unit | lesson:vehicles
condenser vs outdoor unit > part:condenser-coil
outdoor unit ~ equip: | part:condenser-coil | part:outdoor-coil | lesson:cycle
outside unit ~ part:condenser-coil | part:outdoor-coil | equip:
a coil > part:evaporator-coil
aux heat > part:backup-heat
heat strips > part:backup-heat
sil-fos > part:filler-rod
loto > part:lock-and-tag
c wire > part:low-voltage-wires
clamp meter > part:amp-clamp
hot surface igniter > part:igniter
relay > part:contactor
manifold > part:gauge-set
balometer > part:flow-hood
t&p valve > part:temperature-and-pressure-relief-valve
noncondensables > word:noncondensables | fault:air-in-the-system
pump down > word:pump-down
big line > part:suction-line
hot gas line > part:discharge-line
triple evac > word:triple-evacuation
push pull > word:push-pull-recovery
merv 13 ~ word:merv | part:merv-13
# what they see on the job
low on gas > symptom:low-on-refrigerant
needs freon > symptom:low-on-refrigerant
ice on the line > symptom:ice-on-the-line
frozen coil > symptom:ice-on-the-line
my ac is frozen > symptom:ice-on-the-line
short cycling > symptom:short-cycling
turns on and off all day > symptom:short-cycling
not cooling > symptom:it-runs-but-does-not-cool
blowing warm air > symptom:it-runs-but-does-not-cool
ac not cold > symptom:it-runs-but-does-not-cool
compressor hums > symptom:it-hums
compressor won't start > symptom:it-hums
fan runs but compressor doesn't > symptom:the-fan-runs
nothing happens > symptom:nothing-runs
unit won't turn on > symptom:nothing-runs
vacuum won't hold > symptom:the-vacuum-will-not-hold
stuck at 1500 microns > symptom:the-vacuum-stalls
high head pressure > symptom:high-head-pressure
low suction > symptom:low-suction-pressure
furnace won't light > symptom:the-furnace-will-not-light
no heat > symptom:the-furnace-will-not-light
furnace lights then shuts off > symptom:the-furnace-lights
smell gas > symptom:you-smell-gas
can i fix it myself > symptom:can-i-fix-it-myself
diy > symptom:can-i-fix-it-myself
do it yourself > symptom:can-i-fix-it-myself
electric shock > symptom:someone-got-a-shock
electrocuted > symptom:someone-got-a-shock
capacitor shock ~ step:take-the-charge-out | part:dual-run-capacitor
ladder safety > word:ladders-roofs
rotten eggs > symptom:you-smell-gas
co alarm > symptom:a-carbon-monoxide-alarm
ac leaking water > symptom:water-on-the-floor
clogged drain ~ symptom:water-on-the-floor | part:trap
no hot water > symptom:no-hot-water
water heater popping > symptom:the-water-heater-pops
relief valve dripping > symptom:a-relief-valve-drips
hot upstairs > symptom:one-room
weak airflow > symptom:weak-airflow
house feels humid > symptom:the-house-is-cool-but-damp
heat pump covered in ice > symptom:ice-or-steam-on-a-heat-pump
freezer not freezing > symptom:the-walk-in
car ac not cold > symptom:the-air-conditioning-in-a-car
how do i know what refrigerant is in a car ~ step:what-is-in-it
underhood label > step:what-is-in-it
expansion valve car ~ step:follow-the-refrigerant
orifice tube car > part:orifice-tube
low-e window > step:read-the-label
swamp cooler not cooling > symptom:an-evaporative-cooler
green flame > symptom:a-sharp-smell
bad capacitor ~ part:dual-run-capacitor | step:measure-what-is-left
dirty filter > fault:dirty-air-filter | part:air-filter
overcharged > fault:overcharge
flare leaking > symptom:a-flare-leaks
cold radiator > symptom:cold-radiators
# questions
why is my superheat high > symptom:high-superheat
why is my superheat so high today > symptom:high-superheat
what is superheat > word:superheat | lesson:superheat
what is a txv > part:thermostatic-expansion-valve
what does a txv do > part:thermostatic-expansion-valve
how do I test a capacitor ~ step:measure-what-is-left | part:dual-run-capacitor
how to braze > lesson:lab-safety | step:let-the-copper-melt-the-rod
how do i braze copper ~ lesson:lab-safety | step:let-the-copper-melt-the-rod | word:brazing
how to charge a system > lesson:charging
how do i make a flare > step:make-the-flare | word:flare
how do I read a wiring diagram > lesson:schematics
how does an ac work > lesson:cycle
how many tons do I need > step:pick-the-unit | lesson:loads
where do i put the micron gauge ~ step:where-the-gauge-goes | part:micron-gauge
who can buy refrigerant > step:who-can-buy-it
can i still use r-410a > step:the-old-r-410a-unit
how full can I fill a recovery cylinder ~ step:why-only-80 | part:recovery-cylinder
why is it called a ton > step:a-ton-of-ice | word:ton-of-cooling
how tight should a flare be > step:pull-it-tight
what is a ton of cooling > word:ton-of-cooling
what is 608 > word:section-608 | page:section-608-practice-exam
is it safe to jump out a safety switch ~ step:why-did-it-open
how do i discharge a capacitor ~ step:take-the-charge-out | part:discharge-resistor
why do we flow nitrogen when brazing ~ step:what-happens-inside | part:nitrogen-cylinder
where do i start ~ page:all-the-lessons
# numbers
r410a > word:r-410a
410 > word:r-410a
r-410a > word:r-410a
R 410A > word:r-410a
410a > word:r-410a
22 > word:r-22
r22 > word:r-22
r-32 > word:r-32
454b > word:r-454b
134a > word:r-134a
1234yf > word:r-1234yf
608 > page:section-608-practice-exam
609 > word:section-609 | lesson:vehicles
500 microns > word:micron
80 percent ~ step:why-only-80 | part:recovery-cylinder | topic:
45/5 > word:microfarad
3/8 ~ word:od | step:what-size-is-this-tube
24 volts ~ part: | page:24-v-controls | lesson:electricity
24v transformer > part:control-transformer
12000 btu > word:ton-of-cooling | step:a-ton-of-ice
400 cfm per ton ~ word:cfm
core-41 > question:core-41
type2-3 > question:type2-03
# plurals and half words
compressors ~ lesson:compressors | part:compressor
condensers ~ part:condenser-coil
flares ~ word:flare | step:make-the-flare
heat pumps > lesson:heating
evap > part:evaporator-coil
cond ~ part:condenser
super > lesson:superheat | word:superheat
subc ~ word:subcooling | lesson:superheat
capac > part:dual-run-capacitor
refrig ~ lesson:refrigerants | lesson:cycle | lesson:walk-ins
thermos > part:thermostat
recov ~ lesson:recovery | part:recovery-machine | page:recovery | bench:recover
revers > part:reversing-valve
electr ~ lesson:electricity
hosp > building:hospital
data cen > building:data-center
# slips of the finger
capasitor > part:dual-run-capacitor
capaciter > part:dual-run-capacitor
evaporater > part:evaporator-coil
evaperator > part:evaporator-coil
refrigerent > lesson:refrigerants | part:refrigerant
refridgerant > lesson:refrigerants | part:refrigerant
condensor > part:condenser-coil
compresser > part:compressor
thermastat > part:thermostat
superheet > lesson:superheat | word:superheat
subcoling > word:subcooling | lesson:superheat
manafold > part:gauge-set
guages > part:gauge-set
vaccum pump > part:vacuum-pump
vacume pump > part:vacuum-pump
nitrogin > part:nitrogen-cylinder
furnance > lesson:heating
shematic > lesson:schematics
scematics > lesson:schematics
transfomer > part:control-transformer
contacter > part:contactor
breazing > lesson:lab-safety | word:brazing
humidty > lesson:moist-air | word:relative-humidity
hosptial > building:hospital
expantion valve > part:thermostatic-expansion-valve
reversing vavle > part:reversing-valve
recovry ~ lesson:recovery | part:recovery-machine | page:recovery
electrisity > lesson:electricity
kapacitor > part:dual-run-capacitor
sightglass > part:sight-glass
heatpump > lesson:heating
super heat > lesson:superheat | word:superheat
dataceter ~ building:data-center | page:can-a-data-center
# en espanol
compresor > part:compressor
condensador > part:condenser-coil
evaporador > part:evaporator-coil
refrigerante > lesson:refrigerants
sobrecalentamiento > lesson:superheat | word:superheat
subenfriamiento > word:subcooling | lesson:superheat
válvula de expansión > part:thermostatic-expansion-valve
capacitor de marcha > part:dual-run-capacitor
termostato > part:thermostat
filtro > part:air-filter | lesson:filters
filtro secador > part:filter-drier
manómetros > part:gauge-set
bomba de vacío > part:vacuum-pump
bomba de calor > lesson:heating
fuga ~ fault:low-charge | symptom:low-on-refrigerant
no enfría > symptom:it-runs-but-does-not-cool
hielo en la línea > symptom:ice-on-the-line
le falta gas > symptom:low-on-refrigerant
no prende > symptom:nothing-runs
examen > page:section-608-practice-exam
soldadura > lesson:lab-safety
cuarto frío > lesson:walk-ins
caldera > lesson:boilers
maestros > page:for-teachers
mina de oro > building:gold-mine
calentador de agua > lesson:water-heater
centro de datos > building:data-center
huele a gas > symptom:you-smell-gas
# what the testers typed: proof, getting back, a visit, the real test, and things this site does not have
where did you get this > page:all-sources
where did you get this number > page:all-sources
is this accurate > page:all-sources
who checked this > page:all-sources
proof > page:all-sources
where did i leave off > page:my-record
continue > page:my-record
building tour > page:go-inside
tour a building > page:go-inside
hospital tour ~ page:go-inside | building:hospital
visit a hospital > page:walk-through-the-hospital
data center tour > page:walk-through-the-data-center
inside the data center > page:walk-through-the-data-center
walk through data center > page:walk-through-the-data-center
data center > building:data-center
inside the hospital > page:walk-through-the-hospital
hospital > building:hospital
walk through the mine > page:walk-through-the-gold-mine
mine tour > page:walk-through-the-gold-mine
building tour > page:go-inside
which type do i need > page:which-type-do-i-need
how to become an hvac tech > word:how-to-start-in-the-trade
how much does a technician make > word:pay-and-jobs
where do i take the test > word:the-real-608-test
where can i take the 608 test > word:the-real-608-test
am i ready > page:mock-exam
nate > word:nate
pay > word:pay-and-jobs
how much do hvac techs make > word:pay-and-jobs
windshield > lesson:vehicles
how do you get gas out of a house ac > lesson:recovery
evacuate system > lesson:recovery
how much refrigerant can you vent > lesson:refrigerants
give class a test ~ page:class-page | page:print-a-test
help > page:whole-site
menu > page:whole-site
attendance ~ page:my-record | page:class-page
report card > page:my-record
scholarship > word:scholarships
chromebook > word:chromebook-phone-or-tablet
videos > word:videos
# pages, teachers and visitors
report > page:my-record
grades > page:my-record
homework > page:class-page
assignments > page:class-page
lesson plans > page:for-teachers
answer key > page:print-a-test
projector > page:on-the-projector
osha ~ page:lab-design | lesson:lab-safety | lab:find-the-five-violations
lab layout > page:lab-design
ada > lab:a-new-student | page:lab-design
textbooks > page:library
epa test > page:section-608-practice-exam
certification > page:section-608-practice-exam
troubleshooting > page:find-the-fault
missed questions > page:questions-you-missed
410a 118 psi > answer:40-f-at-118-psig
r-410a 40 degrees > answer:118-psig-at-40-f
r22 68.6 psig > answer:40-f-at-69-psig
134a 35psi > answer:40-f-at-35-psig
r22 40 > answer:40-psig-is-17-f-and-40-f-is-69-psig
404a at 0f > answer:34-psig-at-0-f
410a 118 psi 52 f > answer:12-f-of-superheat
410a 118 52 > answer:12-f-of-superheat
410a 52 degree line 118 psi > answer:12-f-of-superheat
r410a head 341 liquid line 95 > answer:10-f-of-subcooling
454b 112 psi 55 > answer:13-f-of-superheat
ammonia 0 degrees > answer:16-psig-at-0-f
r123 40f > answer:18-inches-of-vacuum-at-40-f
what should my 410a pressures be > answer:r-410a-pressure-chart
r22 pressure > answer:r-22-pressure-chart
410a 3 ton > word:r-410a|lesson
410a 8 lb charge > lesson|question
pt chart > answer:r-410a-pressure-chart
pt chart ~ page:pressure-and-temperature-bench
chatgpt > page:check-the-ai
all lessons > page:all-the-lessons
start here > page:all-the-lessons
good neighbor > page:can-a-data-center-be-a-good-neighbor
data center water ~ dc:
will my bill go up > dc:
data center jobs ~ dc:
public hearing > page:checklist
nevada > page:data-centers-in-nevada
hood ~ building:restaurant-kitchen | equip: | part:flow-hood
pue > word:pue
small appliance > word:small-appliance
leak rate > topic:leak-repair-rules
phosgene > word:phosgene
`;
let first=0,three=0,all=0,slow=0,sum=0;const times=[];
for(const line of SEARCHES.split('\n')){const m=/^(.+?) ([>~]) (.+)$/.exec(line);if(!m||line[0]==='#')continue;all++;
 ms();const got=F.search(m[1]),took=ms();times.push([took,m[1]]);sum+=took;const want=m[3].split('|').map(w=>w.trim()),is=h=>want.some(w=>`${h.k}:${dash(h.n)}`.startsWith(w)||`${h.k}:${h.id}`===w||h.k==='lesson'&&w==='lesson:'+h.id);
 const at=got.slice(0,12).findIndex(is);if(at===0)first++;if(at>=0&&at<3)three++;if(at<0||at>(m[2]==='>'?0:2))fail(`"${m[1]}" wants ${m[3]} ${m[2]==='>'?'first':'in the first three'}, and got ${got.slice(0,3).map(h=>h.k+':'+dash(h.n).slice(0,40)).join(', ')||'nothing'}${at>0?` (it is number ${at+1})`:''}`);else if(loud)console.log(`ok   "${m[1]}" ${got[0].k}:${dash(got[0].n)}`)}
times.sort((a,b)=>b[0]-a[0]);
console.log(`${all} searches: ${first} right at the top, ${three} in the first three. List ready in ${ready.toFixed(1)} ms, a search takes ${(sum/all).toFixed(2)} ms, the slowest "${times[0][1]}" ${times[0][0].toFixed(1)} ms.`);
if(all<150)fail('there should be at least 150 searches');

/* ---------- the list itself ---------- */
const size=fs.statSync(ROOT+'index.data.js').size;if(size>420e3)fail(`index.data.js is ${size} bytes, and 420,000 is the limit`);if(/\d{11,}/.test(fs.readFileSync(ROOT+'index.data.js','utf8')))fail('a long row of digits in index.data.js looks like a certificate number to tests/release.py');
// Every address opens something that is there.
const text=f=>fs.readFileSync(ROOT+f,'utf8'),seen={},page=f=>f in seen?seen[f]:seen[f]=fs.existsSync(ROOT+f)?text(f):'',D=global.FindIndex,steps={};
D.steps.forEach(([slug,n],l)=>{steps[slug]=new Set;for(let i=0;i<L.size;i++)if(L.kind[i]==='step'&&L.lesson[i-L.first.step]===l)steps[slug].add(F.hit(i).h.split('#')[1]);if(steps[slug].size!==n)fail(`${slug} has ${n} steps and ${steps[slug].size} addresses for them`)});
const PLACES=/^(house|school|data|all|park|kitchen|hospital|cold|shop|mine)$/,ROUTES={'exam.html':/^(mock|misses|section=\w+|topic=[\w.-]+|q=[\w-]+)$/,'bench.html':/^[\w-]+(\/[\w-]+)?$/,'design.html':/^[\w-]+$/,'simulator.html':/^[\w-]+$/};let links=0;
const opens=(h,who)=>{links++;const [f,hash='']=h.split('#'),file=f.split('?')[0];if(!page(file)){fail(`${who} opens ${h}, and there is no such page`);return}if(!hash)return;
 const slug=/^course\/(.+)\.html$/.exec(file)?.[1];if(slug){if(!steps[slug]?.has(hash))fail(`${who} opens ${h}, and that lesson has no such step`)}else if(file==='system.html'){if(!PLACES.test(hash.split(/[?&]/)[0]))fail(`${who} opens ${h}`)}
 else if(ROUTES[file]?!ROUTES[file].test(hash):!new RegExp(`id="${hash.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}"`).test(page(file)))fail(`${who} opens ${h}, and nothing on that page has that name`)};
for(let i=0;i<L.size;i++){const h=F.hit(i);if(!h.n)fail(`number ${i} (${h.k}) has no name`);if(!h.h)fail(`${h.k} "${h.n}" has no address`);else opens(h.h,`${h.k} "${h.n}"`);if(/\u2014|\\u|undefined|\bNaN\b|\{\w+\}|<[a-z]/.test(h.n+' '+h.s))fail(`${h.k} "${h.n}" reads badly: ${h.s.slice(0,80)}`)}
const bank=JSON.parse(text('src/exam/bank.json')).questions.map(q=>q.id);if(bank.join()!==D.ask.join())fail('the list of exam questions is not the one in the exam');
// make_index.py and find.js clean a word and boil down a phrase the same way.
const TRY=['R-410A','r 410 a','T&P valve','P-T chart','what’s a TXV?','1/2 in. O.D. tubing','24 V controls','12,000 Btu','válvula de expansión','A/C units','CFM','condensing units','no-cool call','⅜ flare','low on gas','the thing','t-stat'];
const py=JSON.parse(require('child_process').execFileSync('python3',['-c','import json,sys\nimport make_index as X\nprint(json.dumps([[X.words(t),X.mark(t)] for t in json.loads(sys.argv[1])]))',JSON.stringify(TRY)],{cwd:ROOT}));
TRY.forEach((t,i)=>{if(py[i][0].join(' ')!==F.words(t).join(' '))fail(`"${t}": Python reads ${py[i][0].join(' ')}, JavaScript reads ${F.words(t).join(' ')}`);if(py[i][1]!==F.mark(F.words(t)))fail(`"${t}": the two marks differ`)});
// The pressure answers, against the scripts the lessons run on and against published charts (psig at 40 °F: R-22 68.6, R-134a 35.0, R-1234yf 38.4).
const fluid=require(ROOT+'rig/fluid.js')('R-134a'),cycle=require(ROOT+'rig/cycle.js');
const read=t=>F.search(t)[0]?.a||{},near=(a,b,by,who)=>{if(!(Math.abs(a-b)<=by))fail(`${who}: ${a}, and it should be ${b}`)};
for(const t of [-20,0,20,40,75,95,120]){near(read(`r134a ${t} f`).p,fluid.sat(t).p,.4,`R-134a at ${t} °F`);near(read(`r410a ${t} f`).p,cycle.psat(t),.6,`R-410A at ${t} °F`)}
for(const p of [48,118,235,418])near(read(`r410a ${p} psi`).t,cycle.tsat(p),.2,`R-410A at ${p} psig`);
for(const [n,p] of [['r22',68.6],['r134a',35],['r1234yf',38.4],['r32',121]])near(read(`${n} 40 f`).p,p,.35,`${n} at 40 °F`);
for(const t of ['454b 330 psi','410 psi','22 psi','r22 dew point','r410a pressure switch','410a 118 psi 300 f','40 degrees'])if(F.search(t)[0]?.k==='answer')fail(`"${t}" should not be answered with a number`);
// Names and other names from the scripts themselves: the reader in make_index.py must not have made them up.
// The sources join the list when the panel is open. Nobody else's document may stand above ours for the same words, and every score is a number.
load('sources.data.js');const papers=Object.values(global.Sources),before=L.size;F.learn('source',papers.map(s=>`${String(s.short||s.title).replace(/[|\n]/g,' ')}||sources.html|||`),papers.map((s,i)=>[i,`${s.short||''} ${s.title}`,0]));
for(const q of [...SEARCHES.split('\n').map(l=>/^([^#].*?) [>~] /.exec(l)?.[1]).filter(Boolean),'superheat','boiler','capacitor','txv','thermostat','smell gas']){const h=F.search(q);if(h.some(x=>'score' in x&&!Number.isFinite(x.score)))fail(`"${q}" gives a hit without a score`);if(h[0]?.k==='source')fail(`"${q}" opens with a source: ${h[0].n}`)}
if(F.search('aspen a2l sensor kit')[0]?.k!=='source')fail('a source can still be found by its own name');
// What the search offers has a line on the page it opens.
{const page=require('fs').readFileSync(require('path').join(__dirname,'..','sources.html'),'utf8'),lost=Object.keys(global.Sources).filter(k=>!page.includes(`<li id="${k}"`));if(lost.length)fail(`the search offers sources that are not on the page: ${lost.slice(0,5).join(', ')}`)}
console.log(`${before} things in ${(size/1e3).toFixed(0)} KB, ${links} addresses looked up, ${TRY.length} texts read the same way twice.`);
console.log(bad?`${bad} failed`:'All passed.');process.exitCode=bad?1:0;
