// Original practice material. See the in-game Field Guide for the source map.
const equipment = [
 ['light','Inspection Light','Read the equipment label and check for visible clues.'],
 ['manifold','Manifold Gauges','Compare pressure at the two service ports. This rig identifies its ports with colored caps.'],
 ['tank','Recovery Cylinder','Choose a compatible, refillable cylinder labeled for the recovered refrigerant.'],
 ['scale','Digital Scale','Track the net weight of refrigerant entering the cylinder.'],
 ['machine','Recovery Unit','Transfer refrigerant from an appliance into a recovery vessel.'],
 ['probe','Leak Detector','Compare the electronic signal at potential leak sites.']
];
const missions = [
 {name:'Refrigerant Recovery',type:'Type II',scene:'garage',unit:'Split-system A/C',model:'FL–36H',gas:'R-410A',mass:'8 lb',desc:'Recover refrigerant from a residential split system before replacing its compressor.', steps:[
 ['Inspect the data plate',0,'Use the Inspection Light on the data plate.','Read the refrigerant and full charge. The refrigerant identifies the pressure class, and the charge determines which row of the recovery table applies.'],
 ['Connect manifold gauges',1,'Connect the blue and red hoses to their matching ports.','Use the Manifold Gauges twice. Match blue to the low side and red to the high side on this training rig. The unit is off, so its pressures have equalized.'],
 ['Prepare the cylinder',3,'Place the Digital Scale on the staging pad.','Place the scale first, add the recovery cylinder, then tare the scale. Verify the refrigerant label and available capacity before recovery.'],
 ['Run the recovery unit',4,'Bring the Recovery Unit to the manifold.','For a typical major repair on this 8 lb high-pressure system, use the under-200-lb row. A target of 0 inches Hg vacuum means atmospheric pressure at the standard reference.'],
 ['Verify final pressure',1,'Check the manifold for pressure rebound.','Watch the isolated reading. If pressure climbs above the target, the recovery is incomplete. Refrigerant can come back out of oil.']
 ]},
 {name:'Track the Leak',type:'Core',scene:'garage',unit:'Split-system A/C',model:'FL–48H',gas:'R-410A',mass:'10 lb',desc:'Trace a suspected leak and decide what happens to the refrigerant before repair.',steps:[
 ['Inspect the fittings',0,'Use the Inspection Light on the copper joint.','Look for oil residue at connections. A stain is a reason to investigate, not proof of a leak.'],
 ['Survey three sites',5,'Use the Leak Detector at each marked site.','Sample the coil, joint and service valve. Compare the readings, then check the strongest one again.'],
 ['Confirm the signal',5,'Retest the site with the strongest signal.','Repeat the strongest reading to localize the suspected leak. A qualified technician would confirm it before making repairs.'],
 ['Choose a cylinder',2,'Bring the Recovery Cylinder to the service bay.','Keep different refrigerants separate. Read the cylinder label and choose an approved, compatible vessel.'],
 ['Plan the repair',4,'Use the Recovery Unit to review the repair plan.','Before opening this system for replacement of its leaking coil assembly, recover the charge into a suitable external container.']
 ]},
 {name:'Small Appliance Rescue',type:'Type I',scene:'window',unit:'Window air conditioner',model:'FL–W12',gas:'R-410A',mass:'2.0 lb',desc:'Calculate the minimum recovery mass for a factory-sealed window air conditioner.',steps:[
 ['Read the factory label',0,'Use the Inspection Light on the data plate.','Check for a factory-built, factory-charged, hermetically sealed appliance with 5 lb or less. Weight alone is insufficient.'],
 ['Check compressor status',0,'Read the compressor service tag with the light.','The service record indicates whether the compressor works. Modern recovery equipment has different percentage targets for each case.'],
 ['Prepare the scale',3,'Set the Digital Scale on the bench.','Place the scale, add the labeled cylinder and zero the display before measuring the recovered mass.'],
 ['Set the recovery target',4,'Use the Recovery Unit at the access fitting.','We are using the mass option with modern equipment. A working compressor calls for 90% of the refrigerant. A failed compressor calls for 80%. Multiply by 2.0 lb.'],
 ['Verify recovered mass',3,'Read the Digital Scale and check the result.','The empty cylinder was tared. Divide the net recovered mass by the 2.0 lb starting amount to find the percentage.']
 ]},
 {name:'Chiller Evacuation',type:'Type III',scene:'chiller',unit:'Centrifugal chiller',model:'FL–C90',gas:'R-123',mass:'640 lb',desc:'Check a low-pressure chiller before a major repair and verify a stable endpoint.',steps:[
 ['Inspect the data plate',0,'Use the Inspection Light on the chiller plate.','R-123 is a low-pressure refrigerant. Check the low-pressure row in the table, even with a large charge.'],
 ['Review the purge log',0,'Read the controls with the Inspection Light.','At below-atmospheric pressure, a leak lets air in. A purge unit removes noncondensables, so a rise in purge activity matters.'],
 ['Confirm freeze protection',0,'Inspect the water circuit with the light.','Water in the tubes can freeze as refrigerant is removed. For this rig, the instructor has verified water circulation.'],
 ['Run chiller recovery',4,'Take the Recovery Unit to the service fitting.','A dedicated low-pressure recovery rig and vessel are staged. The standard major-repair endpoint is 25 millimeters of mercury absolute.'],
 ['Check absolute pressure',0,'Inspect the absolute reading on the controls.','The absolute reading must stay at or below the target after a simulated wait. A rising reading calls for further evaluation and recovery.']
 ]}
];
// [topic, question, correct option, distractor, distractor, rationale, source index]
const sources = [
 ['EPA · Certification requirements','https://www.epa.gov/section608/section-608-technician-certification-requirements'],
 ['EPA · Exam topics and safety','https://www.epa.gov/section608/test-topics'],
 ['EPA · Recovery, recycling and reclamation','https://www.epa.gov/section608/recovering-recycling-and-reclaiming-refrigerants'],
 ['EPA · Venting restrictions','https://www.epa.gov/section608/stationary-refrigeration-prohibition-venting-refrigerants'],
 ['EPA · Service practices','https://www.epa.gov/section608/stationary-refrigeration-service-practice-requirements'],
 ['40 CFR § 82.152 · Definitions','https://www.law.cornell.edu/cfr/text/40/82.152'],
 ['40 CFR § 82.156 · Evacuation table and exceptions','https://www.law.cornell.edu/cfr/text/40/82.156'],
 ['EPA · Reclamation and change of ownership','https://www.epa.gov/section608/stationary-refrigeration-refrigerant-reclamation-requirements']
];
const topics = ['Core','Type I','Type II','Type III'];
const bank = [
[0,'A technician moves refrigerant into a storage vessel without cleaning it. What took place?','Recovery','Recycling','Reclamation','Recovery means collecting the refrigerant. Cleaning or verifying its purity is a separate process.',2],
[0,'Which process includes reprocessing and verifying refrigerant against required purity specifications?','Reclamation','Recovery','Oil separation alone','Reclamation includes analytical verification. Simply removing oil does not establish purity.',2],
[0,'Can a technician deliberately release R-410A to save time on a repair?','No, the venting prohibition applies.','Yes, if the system is small.','Yes, if the compressor failed.','R-410A is a covered substitute. Deliberate shortcuts are outside the good-faith, de minimis exception.',3],
[0,'For Universal certification, how must the Core test be taken?','Proctored','Open book at home without supervision','Core can be skipped','An open-book Core result cannot count toward Universal. The candidate also needs Types I, II and III.',0],
[0,'What is the principal concern with filling a recovery cylinder beyond its safe liquid limit?','Warming liquid needs space to expand.','The gas changes refrigerant type.','The cylinder loses its tare weight.','As temperature rises, expanding liquid can create dangerous pressure. Respect the vessel-specific limit and monitor weight.',1],
[0,'Which treaty addresses the phaseout of ozone-depleting substances?','Montreal Protocol','Paris Agreement','Treaty of Rome','The Montreal Protocol targets ozone-depleting substances, including CFCs and HCFCs.',1],
[0,'When does an EPA Section 608 technician credential expire under the federal program?','It does not expire.','After five years','When a technician changes employers','Section 608 technician certification does not have a federal expiration date. Keep up with changing rules.',0],
[0,'A contractor cleans recovered refrigerant for reuse in equipment owned by the same customer, without meeting reclamation specifications. Which term fits?','Recycle','Reclaim','Vent','Recycling can remove moisture, oil and debris. Used refrigerant transferred to a new owner generally requires certified reclamation.',2],
[1,'Which factory-built window unit qualifies as a small appliance?','Factory charged and hermetically sealed with 4 lb','Field charged with 3 lb','Factory sealed with 7 lb','Factory manufacture, charge, hermetic sealing and a maximum 5 lb charge all matter.',5],
[1,'A small appliance has a working compressor and a 2022 recovery machine. What minimum percentage applies under the mass option?','90%','80%','50%','Modern recovery equipment and a working compressor require at least 90% by this option.',6],
[1,'A small appliance compressor has failed. What minimum mass percentage applies with modern recovery equipment?','80%','70%','95%','A nonfunctional compressor changes the percentage for modern equipment to 80%.',6],
[1,'Which vacuum option can satisfy the small-appliance recovery rule instead of a percentage?','4 inches Hg vacuum','25 mm Hg absolute','0 inches Hg vacuum','The small-appliance alternative is a four-inch mercury vacuum. Do not borrow the low-pressure chiller endpoint.',6],
[1,'A small appliance contains 3.0 lb, with a working compressor and modern recovery equipment. What is 90% recovery?','2.7 lb','2.4 lb','1.8 lb','Multiply 3.0 lb by 0.90. A net 2.4 lb would be only 80%.',6],
[1,'A household refrigerator has a factory-sealed 2 lb circuit. Which specific certification covers service?','Type I','Type II only','Type III only','Type I covers servicing small appliances. Universal covers all three types.',0],
[1,'A small appliance has 10 oz remaining and a failed compressor. How much meets the 80% mass requirement?','8 oz','7 oz','5 oz','Ten ounces times 0.80 gives eight ounces. Use the amount actually in the unit.',6],
[1,'The recovery device was made and imported in 1992. Which small-appliance mass minimum applies with a working compressor?','80%','90%','60%','The pre-November 15, 1993 equipment category uses the 80% minimum.',6],
[2,'Which pressure class applies to a residential split A/C using R-410A?','High pressure','Low pressure','Medium pressure','The federal definition specifically lists R-410A as a high-pressure example.',5],
[2,'For a standard major repair on a tight 8 lb R-410A split system, what recovery endpoint applies?','0 inches Hg vacuum','10 inches Hg vacuum','25 mm Hg absolute','A high-pressure appliance under 200 lb falls in the 0 inches Hg vacuum row. This is different from dehydration before charging.',6],
[2,'A tight high-pressure system holds exactly 200 lb. With modern recovery equipment, what is the standard major-repair endpoint?','10 inches Hg vacuum','0 inches Hg vacuum','15 inches Hg vacuum','Exactly 200 lb belongs in the 200 lb or more category, which requires 10 inches for modern equipment.',6],
[2,'Which observation suggests a possible refrigerant leak at a fitting?','A fresh trace of oil','A steel mounting bolt','An intact nameplate','Oil can escape along with refrigerant. Confirm the suspicion with an appropriate leak test.',1],
[2,'On an isolated system the pressure rises above the required endpoint after recovery. What should happen?','Investigate and resume recovery as needed.','Declare the circuit empty.','Open it to release the rest.','Refrigerant may remain in liquid form or come out of oil. Verify the endpoint again after waiting.',1],
[2,'At standard atmospheric pressure, about how many psia correspond to 0 psig?','14.7 psia','0 psia','29.9 psia','Gauge pressure is relative to ambient. At standard atmosphere, add about 14.7 psi to convert to absolute.',1],
[2,'A tight medium-pressure appliance contains 260 lb. With modern recovery equipment, what is the standard major-repair endpoint?','15 inches Hg vacuum','10 inches Hg vacuum','4 inches Hg vacuum','The medium-pressure row at or above 200 lb calls for 15 inches Hg vacuum with modern equipment.',6],
[2,'A portable system-dependent recovery device is proposed for a 24 lb system. What restriction applies?','It exceeds the 15 lb limit for this portable device.','All portable devices are permitted.','The threshold is 200 lb.','Above 15 lb, the exception concerns permanently attached pump-out units. A portable passive device does not qualify.',6],
[3,'Which refrigerant identifies a low-pressure chiller?','R-123','R-410A','R-22','R-123 is a low-pressure example. Both other refrigerants are high-pressure examples.',5],
[3,'What is the standard recovery endpoint for a tight low-pressure chiller undergoing major repair?','25 mm Hg absolute','25 inches Hg vacuum','10 mm Hg gauge','The low-pressure row specifies an absolute pressure in millimeters of mercury. Check both units and reference.',6],
[3,'A purge unit runs much more often on a chiller operating below atmospheric pressure. What might be happening?','Air is leaking into the system.','The chiller is fully evacuated.','The water circuit is definitely empty.','A pressure difference can pull air inward, increasing the noncondensable gas load on the purge unit.',1],
[3,'What does a chiller purge unit primarily remove?','Noncondensable gases','Chilled water','Lubricating oil from the bearing','Air entering a low-pressure circuit can collect and impair performance. The purge unit removes such gases.',1],
[3,'Why is water circulation or removal addressed during chiller evacuation?','To prevent water from freezing in the tubes','To raise the refrigerant charge','To lubricate the compressor','Refrigerant removal can cool the tubes enough to freeze stagnant water and cause damage.',1],
[3,'Which isolated reading meets a 25 mm Hg absolute maximum after the wait?','Stable at 24 mm Hg absolute','Rising to 40 mm Hg absolute','Stable at 50 mm Hg absolute','Lower absolute pressure is a deeper vacuum. Only 24 is at or below the required maximum.',6],
[3,'Which specific certification covers service on a low-pressure centrifugal chiller?','Type III','Type I','Type II','Type III applies to low-pressure appliances. Universal covers this category as well.',0],
[3,'A chiller recovery machine dates to 1991. What is the standard major-repair endpoint on a tight low-pressure appliance?','25 mm Hg absolute','4 inches Hg vacuum','0 inches Hg vacuum','Both equipment-age columns use the same low-pressure endpoint.',6]
];
