# Frostline: HVAC training

**Independent project by Jarret A. Orcutt**  
EPA Section 608 Universal certified technician · BAS in Career and Technical Education Leadership

![A school opened up in Design the System, with its ducts, pipes, chillers and cooling towers](assets/system-school.webp)

One website with five parts. Run service calls in a simulator, design the systems in a house, a school and a data center, plan a real training lab against OSHA and ADA rules, work through a 22-module course, and look up the book or regulation behind each idea.

## Start here

Open `index.html` in a current browser. Nothing to install, no login, no API key. It works offline. Links to outside sources need the internet. Progress stays in the browser when storage is available.

| Page | What it is |
| --- | --- |
| `index.html` | Home |
| `simulator.html` | Frostline 608: service calls, 3D cutaway, P–T bench, 24 V controls, guided labs, exam prep and Check AI |
| `system.html` | Design the System: a house, a school and a data center in 3D |
| `design.html` | Lab Design Studio |
| `course.html`, `course/` | 22 modules with calculators, worked examples and questions |
| `library.html` | The books, public sources and coursework behind the site |
| `instructor.html` | Teaching portfolio and two printable lesson plans |

`lessons.html` is an old address. It forwards to the course. Old links such as `index.html#exam` forward to the simulator.

## The simulator

### Service calls

Read the data plate with the selected light. Clear the safety check. Use the detector twice at each site on a split system, or inspect the three records on a window A/C or chiller. Review the evidence and pick a diagnosis, compatible vessel and endpoint. Drag or tap the tools to operate the training rig. Watch the needles, scale and trend through transfer and isolation. Decide whether the job can be signed off.

**1–4** selects tools. **H** opens the coach. **I** opens the cutaway. Use the call number to change equipment. Open the XP counter for career progress, targeted drills and a downloadable study record. Press Escape to leave a panel.

An apprentice earns the first game promotion after one completed call. Three calls on three equipment types unlock the senior rank. Six calls spanning all three types with two clean unaided runs unlock the highest game rank. Safety, containment and simulated rework affect each score. Completed calls earn the score plus 50 XP. A 20-call history stays local. These ranks have no credential value.

### Inside the system

- **Cycle explorer** uses an original, code-built split system. Drag to orbit, scroll to zoom, lift the fan deck and select numbered components. Compare the refrigerant entering and leaving each part. The schematic works without WebGL 2.
- **P–T bench** pairs virtual clamps with a rounded R-410A saturation chart. Random pressure pairs and line temperatures support repeat attempts.
- **24 V controls** uses a simplified series circuit. Test three nodes against common, then diagnose one of four states.
- **Check AI** presents four scripted examples of misleading advice. Learners challenge the recommendation and supply supporting evidence. The coach uses programmed rules and saved mistakes. No live AI service receives student input.

### Guided labs: four missions

| Mission | Equipment | What the learner demonstrates |
| --- | --- | --- |
| Refrigerant Recovery • Type II | Residential R-410A split system | Interpret the label, match the simulated ports, zero the cylinder scale and check for pressure rebound. |
| Track the Leak • Core and Type II | Split-system condenser | Compare three detector signals, retest the strongest site and choose how to contain the refrigerant. |
| Small Appliance Rescue • Type I | Window air conditioner | Use compressor status to calculate and verify the minimum recovery mass. Replay for a different compressor condition. |
| Chiller Evacuation • Type III | R-123 centrifugal chiller | Interpret a purge log, account for water freezing risk and verify pressure on an absolute scale. |

The lab contains 20 objectives and six draggable tools. Guided mode suggests the next tool. **Settings → Independent practice** removes tool recommendations and target highlights. Students can still ask for a hint. Replaying the leak survey moves the strongest signal.

**Exam Prep** contains 32 original questions across four sections, with randomized options, immediate explanations, source links and a queue for missed questions. Mixed practice samples two questions from each section. Choose the XP counter to review progress or download a private study record with explanations and references.

### Guided lab controls

| Input | Action |
| --- | --- |
| Drag and drop, or select and click | Apply a tool to a point or its label |
| 1–6 | Equip a tool |
| H | Ask the coach for a hint |
| P | Pause the lab |
| Z | Toggle close inspection |
| Tab and Enter | Navigate and activate controls |
| Arrow keys | Adjust the mass slider when focused |
| Escape | Close a panel or clear the selection |

A new objective earns 50 XP and a first correct answer earns 10 XP. The guided missions and bank together yield up to 1,320 XP. Service calls can add more. A clean run gives three stars. One or two corrections give two stars. Finishing gives at least one star. Hints and tool exploration are free. The timer has no scoring effect. Sound and shorter cycles are optional.

## Design the System

Three buildings stand on one street at real size: a two-ton house, a 90-ton school and a 300-ton data center. Pick one and its roof comes off. Seven layers show the heat, equipment, air, water, refrigerant, controls and power, one at a time or together.

Each building opens with a flawed design. Change the house, the furnace or heat pump, the ducts, the chillers, the cooling tower or the airflow, and watch the rooms, readings and yearly cost respond. **Test** checks the design against common sizing and ventilation limits and says what went wrong. **Service calls** breaks a sound design in nine ways and asks for the cause. Each refrigerant machine shows which EPA 608 certification type it needs.

### A data center you could live next to

The data center also asks a second question: **would you live next to it?** Pick how far away the nearest home is, quiet fans, a sound wall, dry coolers or ground wells instead of towers, rain for the towers, solar and batteries, battery backup instead of diesel, and where the waste heat goes. Rings on the ground show where the sound falls to 55 and 45 dBA. The test list checks sound at the lot line and at the home, low hum, water for each kWh, power beyond the servers, clean power hour by hour, heat reuse and backup engines. The limits come from published rules: Loudoun County's noise table, the Town of Eden, Wisconsin data center ordinance, Germany's Energy Efficiency Act, the Climate Neutral Data Centre Pact and EPA rules for emergency engines. The library lists each one.

### The industrial park

Across the street sits an industrial park with five more buildings, each built on the same seven layers: a **restaurant kitchen** (hood exhaust, makeup air, demand control and NFPA 96 duct cleaning), a **hospital wing** (ASHRAE 170 air changes, filters, and positive and negative rooms you can see through the door gaps), **cold storage and a grocery** (refrigerant GWP limits, leak checks, ammonia safety and CO2 in a hot summer), a **fabrication shop** (welding fume capture, makeup air, forklift CO and fans that break up the heat layering) and a **Nevada gold mine and mill** (diesel dilution, diesel soot, rock heat and air cooling deep underground, and silica dust at the mill). Each one starts built wrong, has its own test list and three service calls, and cites its limits in the library.

Three sizes show what scale changes. A hall of 100 racks can't run on its own land or heat its neighbors alone. A module next to the school can heat the school. A rack in a garage can run on its own roof, be cooled with rain and help heat the house, as long as the circuit, the roof and the neighbor's window allow it.

**Copy a link to it** puts the whole design in a web address, so a student can turn it in. Nothing is uploaded. The choices, tests and service calls also work without 3D.

Loads, airflow and water flow use standard formulas with sea-level air. Building and equipment values are typical samples. They are for learning, not for sizing a real job.

## The Lab Design Studio

Place benches, brazing stations, doors, eyewashes and equipment on a floor plan, then press **Check the lab**. The studio tests 31 rules from OSHA, the 2010 ADA Standards and good lab practice. It measures 29 of them from the plan. A person has to judge the other two. Each result names the rule, the piece that broke it and who it would hurt.

Four challenges come ready: find five hazards, welcome a new student, survive a budget cut, and build a lab from an empty room. Free design starts with no goal. Switch to 3D to walk the room at standing or seated height. Everything works from a keyboard.

Students save a file and turn it in. The instructor opens the file, scores the rubric and prints a report. An instructor can also build a challenge and send it as a link. The plan travels inside the link, so nothing is uploaded.

The studio is a teaching tool. A real lab needs its local code official, fire marshal and accessibility office.

## The course

Twenty-two modules in six groups: the cycle, refrigerant work, air, controls, systems and the shop. Each has something to try, a worked example and three questions, and ends with the book chapters to read next. The text is original. The books are cited, never copied or hosted.

## For instructors

Use the [facilitation notes](INSTRUCTOR.md) for a short demonstration, debrief prompts, assumptions and regulatory sources. The [instructor page](instructor.html) has two printable lessons. For a shared computer, use a fresh browser profile for each learner or erase local progress between learners. Progress belongs to the browser profile and origin. Opening a different file, a private window or a hosted copy may start a separate record. In-session progress works even if storage is unavailable. No telemetry or remote student records are used.

This independent study aid covers selected Section 608 topics. It does not administer an official exam, issue credentials, establish field competence or replace supervised training. The scenarios simplify setup, service procedures, timing and equipment physics. Follow the applicable regulations, equipment manuals and qualified supervision in the field.

## Changing the site

The pages are built from `src/`. Edit there, then run `python make_site.py`. Do not edit the `.html` files in the main folder or in `course/`, because the next build replaces them.

| Path | Purpose |
| --- | --- |
| `src/` | Page text, the course modules and `library.json` |
| `make_site.py` | Builds every page, the menus, search tags and `sitemap.xml` |
| `site.css`, `pages.css`, `course/course.js` | Look of the site, instructor print layout, course calculators and quizzes |
| `system/` | Design the System: the math (`model.js`), the words (`content.js`), the 3D shapes, buildings and camera (`kit.js`, `buildings.js`, `scene.js`) and the page (`system.js`) |
| `studio/` | Room checker (`engine.js`), floor plan, 3D view and data. After editing `studio/data/`, run `python studio/bundle_data.py` |
| `showcase.js`, `showcase.css`, `home.js` | The moving stage on the home page and the simulator title screen |
| `showcase-depth.js` | Depth maps for the stage, made by `src/depth.py` |
| `lab.css`, `service.css`, `opening.css` | Look of the simulator |
| `training.js`, `lab.js`, `service.js`, `workshop.js`, `opening.js`, `references.js` | The simulator |
| `vendor/` | Three.js r169 with its MIT license |
| `assets/`, `icons/` | Original artwork, lab pictures, previews and the project mark |
| `build.py` | Makes `dist/Frostline608.html`, the simulator in a single file |

Development used AI assistance. The simulator's illustrated work bays are scenery. Diagrams, readings, component geometry, circuit logic, the room checker and assessments are code. The cutaway shows the refrigeration path in a generic split system, not a particular manufacturer's assembly. Transfer curves, time, costs, sensor data and controls are classroom approximations.

### License

Frostline is released under the [MIT License](LICENSE). You can use it, change it, share it and build on it, including in paid work. Keep the copyright and license notice with your copy. It comes with no warranty.

Three.js, in `vendor/`, has its own MIT license and copyright. The books and standards that the course cites belong to their publishers and are not part of this release.

### Tests

Python 3.9+ builds the site. The browser tests also need Playwright for Python and Google Chrome. Node runs the three math tests.

```sh
python make_site.py
python build.py
node tests/studio_rules.js
node tests/course_math.js
node tests/system_model.js
python tests/release.py dist/Frostline608.html
python tests/playthrough.py
python tests/service_calls.py
python tests/workshop.py
```

Four tests need the site running at a local address:

```sh
python -m http.server 8111 --bind 127.0.0.1
python tests/site.py http://127.0.0.1:8111/
python tests/stage.py http://127.0.0.1:8111/
python tests/studio.py http://127.0.0.1:8111/
python tests/system.py http://127.0.0.1:8111/
```

To test the single-file simulator, add `dist/Frostline608.html` to the `playthrough`, `service_calls` or `workshop` command.
