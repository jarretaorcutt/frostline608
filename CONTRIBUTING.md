# Helping with Frostline

The most useful thing you can do is tell us what is wrong. You do not have to write code.

## Report a mistake

Press **Tell us** on any page, or [open the form](https://github.com/jarretaorcutt/frostline608/issues/new?template=mistake.yml). We need four things:

1. Where it is: the page, and the step or question.
2. What it says now.
3. What is right.
4. Where you saw that: a rule, a manual, a data plate, a book and page, or a reading you took yourself.

The form is public and needs a free GitHub account. Leave out anything private, such as a customer's address or a student's name.

If somebody could get hurt by following what we wrote, say so in the first line. Those come first.

What we change goes into [CORRECTIONS.md](CORRECTIONS.md). If we do not agree, we say why in the issue.

## How a fact gets onto the site

- **It needs a source.** Best is the rule itself, then the standard, the maker's manual, a measured study, a textbook. A forum post or an answer from an AI is not a source.
- **Somebody has to open it.** Read the page, not only the search result. Then add the date.
- **Say no more than the source says.** One maker's number is one maker's number. Write "one maker asks for", not "you must".
- **Law is law, and habit is habit.** Do not write a shop rule as if it were a rule of EPA or OSHA.
- **Work the numbers out again.** Pressures and temperatures are checked with [CoolProp](http://www.coolprop.org/).
- **Hands in a machine:** the step says to shut the power off, lock it out and prove it dead before anything else.
- **No source, no claim.** Make it softer or leave it out.
- **Use your own words.** Books and standards are cited and never copied.

A source is one entry in `src/sources.json`:

```json
"cfr82-156": {
 "title": "40 CFR 82.156: Evacuation requirements",
 "short": "40 CFR 82.156",
 "by": "U.S. EPA",
 "year": 2026,
 "kind": "law",
 "url": "https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.156",
 "opened": "2026-12-23",
 "note": "How deep to pull each kind of system before you open it"
}
```

`kind` is one of law, government, standard, maker, research, school, book or trade. `opened` is the day somebody read the page itself. Leave it out if nobody has, and the [list of sources](https://jarretaorcutt.github.io/frostline608/sources.html) will say so. `note` is what it backs, in one line that readers see.

## How we write

Plain words and short sentences, for a trade student who reads on a phone. US units. Say what to do and why. No hype.

## Build it

Edit the files in `src/`, never the `.html` files at the top or in `course/`. They are overwritten. Then:

```sh
python make_site.py
python -m http.server 8111 --bind 127.0.0.1
```

and open `http://127.0.0.1:8111/`. Python 3.12 or newer is enough. If an id is misspelled, the build stops and tells you which one.

| To change | Edit |
| --- | --- |
| A written lesson | `src/course/part*.html` |
| The 3D steps of a lesson | `course/play/NAME.js` |
| The deeper pages and follow-up questions | `src/extra/NAME.json` |
| An exam question | `src/exam/bank.json` |
| A skill, or which question asks it | `src/skills.json`, `src/assign.json` |
| The menu | `src/menu.json` |
| What the search understands | `src/slang.json` |

A new question needs a line in `src/assign.json` that names its skill. Please keep the titles of steps and the ids of questions as they are, because students' saved records point to them.

## Test it

```sh
python tests/all.py --quick     # no browser needed
python tests/all.py             # everything
python tests/all.py play        # one group. --list shows the names
```

The quick tests need Node. The others need Playwright for Python and Google Chrome.

Whatever you change still has to work with a keyboard, with a screen reader, with motion turned off, on a phone 320 pixels wide, without 3D, and opened as a file with no internet.

## Send a change

Open an issue first if it is more than a small repair. Then send a pull request with one change in it, say what was wrong, and name the source for every new fact. By sending it you say that it is your own work, and you let Jarret A. Orcutt use, change and publish it as part of Frostline 608, free of charge. The site itself is under these [terms](LICENSE).
