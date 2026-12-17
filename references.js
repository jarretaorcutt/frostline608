'use strict';
// The ESCO catalog establishes scope only. Source IDs are stable for offline records.
const references=[
 ...sources,
 ['ESCO Institute · Section 608 and study resources','https://www.escogroup.org/training/epa608.aspx'],
 ['ESCO Institute · Preparatory Manual, 10th edition · Catalog','https://www.escogroup.org/Shop/ItemDetail.aspx?ID=6797'],
 ['ESCO Institute · 2026 P–T chart, page 2 · PDF','https://escostrapifiles.blob.core.windows.net/uploads/TP_Chart_091026_ce050d44c5.pdf#page=2'],
 ['ESCO Institute · Free practice exams','https://www.escogroup.org/Practice/Default.aspx'],
 ['EPA · Phaseout of ozone-depleting substances','https://www.epa.gov/ods-phaseout'],
 ['NIST · Pressure conversion table','https://www.nist.gov/pml/owm/metric-si/unit-conversion/pressure-and-gas-flow-unit-conversions'],
 ['Trane · Purge unit troubleshooting, page 29 · PDF','https://www.trane.com/getyourliterature/downLoad.aspx?LON=PRGD-SVX01F-EN&OID=1661058&creditjobNbr=H449077#page=29'],
 ['HVAC School · Recovery cylinder fill limits','https://www.hvacrschool.com/refrigerant-recovery-cylinder-fill-calculations-simplified/'],
 ['Carrier · Cooling cycle','https://www.carrier.com/us/en/residential/hvac-resources/air-conditioners/how-do-air-conditioners-work/'],
 ['HVAC School · Dew and bubble points','https://www.hvacrschool.com/videos/bubcool-and-dewperheat-bubble-and-dew-point-explained/'],
 ['Trane · Thermostat terminal example','https://support.trane.com/hc/en-us/articles/360037867491--LCU-Can-I-wire-a-thermostat-on-a-UCP-Voyager-unit']
];
const basis=[
 ['Recover · definition',2],
 ['Reclaim · purity and verification',2,7],
 ['Intentional venting and limited exceptions',3],
 ['Proctored Core for Universal',0],
 ['Cylinder fill limits and thermal expansion',1,15],
 ['Ozone-depleting substances and the Montreal Protocol',12],
 ['Technician credential duration',0],
 ['Same-owner reuse and reclamation',2,7],
 ['§ 82.152 · Small appliance definition',5],
 ['§ 82.156(b)(2) · Operating compressor',6,4],
 ['§ 82.156(b)(2) · Nonfunctional compressor',6,4],
 ['§ 82.156(b)(3) · Vacuum alternative',6],
 ['§ 82.156(b)(2) · Mass calculation',6],
 ['Type I scope and small appliance definition',0,5],
 ['§ 82.156(b)(2) · Amount present',6],
 ['§ 82.156(b)(1) · Older equipment',6],
 ['§ 82.152 · High-pressure appliance',5],
 ['§ 82.156 Table 1 · High pressure under 200 lb',6,5],
 ['§ 82.156 Table 1 · High pressure at 200 lb or more',6],
 ['EPA Type II · Leak detection',1],
 ['EPA Type II · Recovery and pressure rebound',1],
 ['NIST · One standard atmosphere, rounded to 0.1 psi',13],
 ['§ 82.156 Table 1 · Medium pressure at 200 lb or more',6],
 ['§ 82.156(e) · System-dependent equipment',6],
 ['§ 82.152 · Low-pressure appliance',5],
 ['§ 82.156 Table 1 · Low pressure',6],
 ['EPA Type III · Leakage and excessive purging',1,14],
 ['Noncondensables and the purge unit',14,1],
 ['EPA Type III · Freeze prevention during recovery',1],
 ['§ 82.156 Table 1 · Absolute pressure comparison',6,1],
 ['Type III certification scope',0],
 ['§ 82.156 Table 1 · Low pressure, both date columns',6]
];
const citeLink=i=>`<a href="${references[i][1]}" target="_blank" rel="noopener noreferrer">${references[i][0]} ↗</a>`;
const citeRow=ids=>ids.map(citeLink).join('');
function sourceNotes(id){
 const [label,...ids]=basis[id];
 return `<div class="answerRefs"><strong>${topics[bank[id][0]]} · ${pad(id%8+1)} &nbsp; / &nbsp; ${label}</strong>${citeRow(ids)}</div>`
}
const sourceText=id=>[basis[id][0],...basis[id].slice(1).map(i=>references[i].join(' — '))].join('\r\n');
function studySources(){
 show('Independent study  /  Frostline 608','Study sources',`<p>Frostline’s 32 practice questions and service calls are original. Each answer links to its supporting rule or technical reference. Scores reflect practice in this simulator.</p>
 <div class="sourcePanel"><h3>ESCO Institute study materials</h3>
 <p><em>Section 608 Certification Exam Preparatory Manual</em>, 10th edition, 2026. ISBN 978-1-971485-02-7.</p>
 <p>The publisher’s public outline informs the topic map. The R-410A readings on the P–T bench use ESCO’s public 2026 chart. The full manual and official exam bank were not used to write these questions.</p>
 <div class="answerRefs">${citeRow([9,10,11,8])}</div></div>
 <h3>Question references</h3><p>Choose a section to see where each answer comes from. Links open online. The explanations work offline.</p>
 ${topics.map((t,i)=>`<details class="questionRefs"><summary>${t} · ${['Fundamentals','Small appliances','High pressure','Low pressure'][i]} <span>8 questions</span></summary>${bank.map((q,j)=>q[0]!==i?'':`<section><p>${q[1]}</p>${sourceNotes(j)}</section>`).join('')}</details>`).join('')}
 <details><summary>Service calls and workshop</summary>
 <p>Refrigerant handling, classifications and recovery decisions use EPA materials and federal rules. The equipment, fault signals, transfer rates, costs and scoring are teaching models. The electrical activity is a simplified series circuit. The AI critiques use scripted claims.</p><div class="answerRefs">${citeRow([4,5,6,1,16,10,17,18])}</div></details>
 <small>Independent study aid by Jarret A. Orcutt. No endorsement by ESCO Institute or EPA. This simulator cannot grant certification or establish field readiness.</small>
 ${btn('close','Close sources')}`,true,true)
}
actions.sources=studySources;
