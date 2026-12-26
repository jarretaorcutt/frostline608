# Frostline 608

**Free HVAC/R training you do with your hands on the machine, in a browser.**
No account, no ads, nothing to install.

**[Open the site](https://jarretaorcutt.github.io/frostline608/)** · [The 25 lessons](https://jarretaorcutt.github.io/frostline608/course.html) · [EPA 608 practice exam](https://jarretaorcutt.github.io/frostline608/exam.html) · [For teachers](https://jarretaorcutt.github.io/frostline608/instructor.html) · [Every source](https://jarretaorcutt.github.io/frostline608/sources.html)

![A town at dusk seen from above, with a gold mine cut open in the hills behind it. Every place in it opens a lesson, a building or a tool.](assets/city.webp)

Frostline teaches heating, cooling and refrigeration on 3D machines that a student can open and run. You look at the unit, answer by working on it, and see what your answer does to the pressures and temperatures. A wrong answer tells you why it is wrong.

It is made for trade students, for teachers with a projector, and for anyone getting ready for the EPA Section 608 test.

> **Find a mistake?** People learn a trade from this, so a mistake matters. [Tell us](https://github.com/jarretaorcutt/frostline608/issues/new?template=mistake.yml) where it is, what is right, and where you saw it. What we change is written down in [CORRECTIONS.md](CORRECTIONS.md).

## Start here

| You are | Open |
| --- | --- |
| A student | [Lesson 1: heat, pressure and state](https://jarretaorcutt.github.io/frostline608/course/heat.html) |
| Getting ready for the 608 test | [The practice exam](https://jarretaorcutt.github.io/frostline608/exam.html) |
| A teacher | [For teachers](https://jarretaorcutt.github.io/frostline608/instructor.html), then [INSTRUCTOR.md](INSTRUCTOR.md) |
| Deciding for a school or a program | [Frostline for schools](https://jarretaorcutt.github.io/frostline608/schools.html), or the [five-minute demo](https://jarretaorcutt.github.io/frostline608/demo.html) |
| A working tech who saw something wrong | [The mistake form](https://github.com/jarretaorcutt/frostline608/issues/new?template=mistake.yml) |

## What is in it

| | |
| --- | --- |
| ![An air conditioner in a backyard with the wall of the house cut open](assets/play/cycle-wide.webp) | ![A recovery cylinder on a scale with its liquid level showing](assets/play/exam-core-wide.webp) |
| **25 lessons in 3D**, 324 steps in all. Each one is a machine you work on. All of them go a page deeper at every step, with charts, sums and sources. | **210 exam questions**: 82 for Core, 34 for Type I, 49 for Type II and 45 for Type III, with every topic on EPA's list. The machine shows why each answer is right, and each one has one more question behind it. |
| ![A school opened up to show its ducts, pipes, chillers and cooling towers](assets/system-school.webp) | ![A training lab seen from above, with benches, hoods, an eyewash and exits](assets/home-class.webp) |
| **8 buildings to design**, from a house to a gold mine. Pick the equipment, test it, and take 24 service calls. Three of them you can walk through. | **A lab design studio** that checks a shop floor plan against 31 rules from OSHA, the ADA and good lab practice. |

There is more:

- **Recovery bench.** One whole job on a 3 ton unit: recover, repair, test with nitrogen, evacuate, weigh in the charge. Then three vacuum tests that failed, to find out why.
- **Find the fault.** One air conditioner and 8 hidden faults. Choose your checks, read the gauges, name the problem.
- **Simulator.** Recovery calls on a split system, a window unit and a chiller, a pressure and temperature bench, and 24 volt controls.
- **Class tools.** Hand out work with one link, see who is stuck, print a paper test with a key. Student work stays on your computers. Or save the work as files for Canvas, Moodle or another school system that takes SCORM 1.2, and the scores go into your grade book.
- **30 lab sheets for the shop.** One page to print for a real machine. Students write down what they measure, the page checks their sums, and a teacher signs the skill. The teacher’s page has good numbers, the mistakes to watch for and the answers.
- **132 skills.** The [skills map](https://jarretaorcutt.github.io/frostline608/skills.html) says where each one is taught and tested, and names the 23 we do not teach yet.
- **436 sources right under a question, a step or a skill.** We have read 388 of them ourselves. The [list](https://jarretaorcutt.github.io/frostline608/sources.html) says what each one backs and which ones we have not read.

## What it is not

Frostline is practice. It does not certify anyone, and it does not replace supervised shop time. EPA certification comes from passing the exam with an organization that EPA approves. No agency, college or publisher endorses the site. The readings are simulated and the clock runs fast. On a real job, follow the equipment's own manual, your instructor and your local code.

## Run it on your own computer

Download the project (the green **Code** button, then **Download ZIP**), unpack it and open `index.html` in a current browser. It works offline. There is no server, no database and no key. Links to outside sources need the internet.

Progress is kept in the browser of the person who made it. Nothing is sent anywhere, with one exception: when a teacher puts a lesson in a course, its score goes to that course.

The pages are built already. If you change something in `src/`, build them again with Python 3.9 or newer. It needs no packages:

```sh
python make_site.py
```

## Test it

```sh
python tests/all.py --quick     # the ones that need no browser, a few minutes
python tests/all.py             # everything
```

The quick ones need Node. The rest also need [Playwright for Python](https://playwright.dev/python/) and Google Chrome.

## Change it

[CONTRIBUTING.md](CONTRIBUTING.md) says how to report a mistake, how a fact gets onto the site, and how to build and test.

| Path | What it holds |
| --- | --- |
| `src/` | The words: lessons, exam questions, skills, sources, the menu |
| `make_site.py`, `make_lists.py`, `make_sheets.py`, `make_index.py` | Build the pages, the two long lists, the lab sheets and the search |
| `course/play/` | The 3D part of each lesson, one file for each |
| `rig/` | The 3D stage, the lesson player and the machines (`rig/gear/`) |
| `exam/`, `bench/`, `faults/` | The practice exam, the recovery bench, find the fault |
| `system/`, `studio/`, `city/` | The buildings, the lab design studio, the town |
| `tests/` | What checks all of it |

It is plain HTML, CSS and JavaScript, with [Three.js](https://threejs.org/) for the 3D. No framework, and no tracking.

## License and how to cite

Copyright © 2026 Jarret A. Orcutt. All rights reserved.

The site is free to learn and teach with. Use it alone or with a class, print its pages for your own students, quote short passages and show pictures of the screen. **Each time, cite the author.** Publishing, hosting or selling it, or any part of it, needs written permission. The [full terms](LICENSE) fit on one page. It comes with no warranty.

In a paper:

> Orcutt, J. A. (2026). *Frostline 608* [Computer software]. https://jarretaorcutt.github.io/frostline608/

On a slide or a handout:

> Frostline 608 by Jarret A. Orcutt, jarretaorcutt.github.io/frostline608

The terms cover our own words, code, models and pictures. The books and standards we cite belong to their publishers and are not part of this project. The wording of the Section 608 test topics is EPA's.

## Credits

Frostline is an independent project by **Jarret A. Orcutt**, EPA Section 608 Universal certified technician. It was built with AI-assisted development.

For help building your own learning tools with AI, Jarret offers [private AI tutoring and consulting](https://jarretaorcutt.github.io/ai-tutoring/) and teaches [TMCC AI classes in Reno and online](https://jarretaorcutt.github.io/ai-classes/).

It uses Three.js (MIT, [license](vendor/THREE-LICENSE.txt)) and the typeface Schibsted Grotesk (SIL Open Font License, [license](vendor/SCHIBSTED-GROTESK-LICENSE.txt)). Refrigerant numbers were checked with [CoolProp](http://www.coolprop.org/).
