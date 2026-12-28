"""The Frostline Safety Training Center: its front page, the practice test and one page for each lesson. make_site.py calls build() in every build.

A lesson is written when these are there: safety/SLUG.json and course/play/SLUG.js. Made from them, never edited: course/SLUG.html, extra/SLUG.js, safety/paths.data.js and safety/test.data.js.
safety/course.json lists every lesson once, and the courses that use them. A lesson has one page. The address says for which course: course/SLUG.html?for=con30 (safety/path.js reads it).
The lesson pages borrow the frame of a finished lesson page (course/lab-safety.html). The bar, the footer and the head of a page come from make_site.py, which is M here."""
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
COURSE = json.loads((ROOT / 'safety/course.json').read_text('utf-8'))
WARN = 'Practice here, not at work. This lesson does not replace the training your employer owes you. Do not use a ladder, a machine, a chemical or a fire extinguisher on the job until you have been trained on it.'   # rig/play.js reads it from the body tag
FINE = 'A study tool. It does not give the OSHA 10 or OSHA 30 card. The card comes from a class with an OSHA-authorized trainer. This page is not made or approved by OSHA.'
LAW = 'https://www.leg.state.nv.us/nrs/nrs-618.html#NRS618Sec'
WHICH = ('<section class="which" aria-labelledby="which"><h3 id="which">Which one do you need?</h3><p>There are four, and they are not the same card. The OSHA 10 is for workers. The OSHA 30 is for people who lead. Ask the employer which one they want before you sign up for a class.</p>'
         '<ul><li><b>Construction.</b> In Nevada, people who build, add to, change or tear down at a construction site need the OSHA 10 for construction within 15 days of being hired. Supervisors need the OSHA 30. The card for general industry does not count for that.</li>'
         '<li><b>General industry.</b> For work in places like plants, shops and warehouses. Nevada’s construction card law does not cover upkeep of a finished building, like a repair or swapping a part for a similar one. An employer can still ask for a card.</li></ul>'
         f'<p class="small">Nevada law: <a href="{LAW}957">NRS 618.957</a>, <a href="{LAW}960">618.960</a> and <a href="{LAW}983">618.983</a>, read December 27, 2026.</p></section>')
LESSONS = {x['slug']: x for x in COURSE['lessons']}
PATHS, TRADES = COURSE['paths'], COURSE['trades']
both = lambda p: p['required'] + p['elective']
ready = [s for s in LESSONS if (ROOT / f'safety/{s}.json').exists() and (ROOT / f'course/play/{s}.js').exists()]
of_trade = lambda t: sorted((x for x in COURSE['lessons'] if t['id'] in x['trades']), key=lambda x: x['trades'][t['id']])
assert len(LESSONS) == len(COURSE['lessons']), 'a lesson is listed twice'
for p in PATHS:
    assert len({x['slug'] for x in both(p)}) == len(both(p)) and all(x['slug'] in LESSONS for x in both(p)), (p['id'], 'a lesson twice, or one that is not in the list')
for t in TRADES:
    assert [x['trades'][t['id']] for x in of_trade(t)] == list(range(1, len(of_trade(t)) + 1)), (t['id'], 'the places in the list of this trade have a gap or a double')
assert all(any(x['slug'] == s for p in PATHS for x in both(p)) for s in LESSONS), 'a lesson that no course uses'
LOOK = '.read .where{margin-bottom:12px}.rail[open]:after{display:none!important}.rail li{margin:.3em 0}.rail .railPart{margin:16px 0 -6px;font-size:.9rem;line-height:1.35;color:#a9c0cf}.rail .wait{padding:5px 9px;font-size:.93rem;line-height:1.3;color:#a9c0cf}.rail .wait small{white-space:nowrap;border:1px solid #4a6b7e;border-radius:99px;padding:0 7px;font-size:.78rem}.qk{margin:.7em 0}.qk summary{cursor:pointer;padding:.35em 0}@media(max-width:980px){.rail summary .count{margin-left:auto}.rail summary:after{content:"";flex:none;width:8px;height:8px;margin:-5px 4px 0 14px;border:solid #7be3f1;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}.rail[open] summary:after{transform:rotate(225deg);margin-top:5px}.rail li a,.rail .wait{padding:11px 9px}.rail li a.done:before{top:13px}.rail li a.done:after{top:15px}}'
small = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
slugged = lambda t: re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', re.sub(r"['’]", '', t.lower())))
cut = lambda a, b, new, h: h[:h.index(a)] + new + h[h.index(b, h.index(a)):]
plain = lambda t: re.sub(r'[^a-z0-9]+', ' ', re.sub(r"['’]", '', t.lower())).strip()
DULL = set('a an and at by for from in into is it of on or the to up with you your do does did not no what who how if this that are be before after one my may go out'.split())   # words the search does not need
words = lambda t: len(re.sub(r'<[^>]+>', ' ', t).split())


def cite(src, refs):
    return '<ul class="cite-list">' + ''.join(f'<li><a href="{escape(src[k]["url"])}">{escape(src[k]["title"])}</a>{", " + escape(w) if w else ""}. <span class="by">{escape(src[k]["by"])}, {src[k]["year"]}.</span></li>' for k, w in refs) + '</ul>'


def drawer(src, t, s):
    d, m = s['deep'], s['more'][0]
    return (f'<details id="flat-{slugged(t)}"><summary><b>{d["title"]}</b> <span>{t}</span></summary><div class="flat-page"><div class="say">{d["say"]}</div><div class="flat-live"></div>'
            f'<div class="deep-note job"><h3>On the job</h3><p>{d["job"]}</p></div><div class="deep-note rule"><h3>The rule</h3><p>{d["rule"]}</p></div>'
            f'<div class="flat-more"><h3>One more question</h3><p>{m["q"]}</p><ol>{"".join(f"<li>{a}</li>" for a in m["a"])}</ol><details><summary>Show the answer</summary><p><b>{m["a"][m["c"]].rstrip(".")}.</b> {m["why"]}</p></details></div>'
            f'<div class="deep-src"><h3>Where this comes from</h3>{cite(src, d["src"])}</div></div></details>')


def foot(M, warn=WARN):
    """The footer of the site, with the warning of these lessons and what they are not."""
    f = M.FOOT.replace(M.WARN, warn)
    assert warn in f
    return f.replace('<p class="made">', f'<p class="notCard">{FINE}</p><p class="made">', 1)


def minutes(slug):
    """About how long a lesson takes, by the rule of minutes() in make_site.py."""
    page = json.loads((ROOT / f'safety/{slug}.json').read_text('utf-8'))['page']
    return max(5, 5 * round((len(named(slug)[1]) + len(page['quiz']) + words(page['body']) / 200) / 5))


def named(slug):
    """The lesson's own title and the titles of its steps, from the 3D lesson."""
    play = (ROOT / f'course/play/{slug}.js').read_text('utf-8')
    return (re.search(r"slug:'[^']+',\s*title:'((?:[^'\\]|\\.)*)'", play)[1].replace("\\'", "'"),
            [t.replace("\\'", "'") for t in re.findall(r"\n \{title:'((?:[^'\\]|\\.)*)'", play)], play)


def data():
    """What the pages share: the courses and trades for safety/path.js, and the questions for the practice test."""
    lists = [{'id': p['id'], 'name': p['name'], 'test': p['test'], 'parts': [{'name': n, 'list': [[x['slug'], x['topic']] for x in p[k]]} for k, n in (('required', 'Required'), ('elective', p.get('electives', ''))) if p[k]]} for p in PATHS]
    lists += [{'id': t['id'], 'name': 'My trade: ' + t['name'], 'parts': [{'name': '', 'list': [[x['slug'], x['topic']] for x in of_trade(t)]}]} for t in TRADES]
    note = '/* Made by make_safety.py from safety/{}. Edit that, not this. */\n'
    (ROOT / 'safety/paths.data.js').write_text(note.format('course.json') + f'window.PATHS={small({"ready": ready, "lists": lists})};\n', 'utf-8', newline='\n')
    test, out = {}, set(COURSE['not_in_test'])
    for s in ready:
        d, title, qs = json.loads((ROOT / f'safety/{s}.json').read_text('utf-8')), named(s)[0], []
        for t, stop in d['stops'].items():
            for i, m in enumerate(stop['more'], 1):
                if f'{s}/{slugged(t)}' in out:
                    out.discard(f'{s}/{slugged(t)}')
                    continue
                qs.append({'id': f'{s}/{slugged(t)}/more-{i}', 'step': t, 'q': m['q'], 'a': m['a'], 'c': m['c'], 'not': m['not'], 'why': m['why']})
        qs += [{'id': f'{s}/check/{i}', 'q': m['q'], 'a': m['a'], 'c': m['c'], 'why': m['why']} for i, m in enumerate(d['page']['quiz'], 1)]
        for m in qs:
            assert not re.search(r'[<&]', ''.join([m['q'], m['why'], *m['a'], *m.get('not', [])])), (m['id'], 'the test shows plain text, and this has markup in it')
        test[s] = {'title': title, 'q': qs}
    assert not {x for x in out if x.split('/')[0] in ready}, ('not_in_test names a step that is not there', out)
    (ROOT / 'safety/test.data.js').write_text(note.format('SLUG.json') + 'window.TEST={\n' + ',\n'.join(f'"{s}":{small(v)}' for s, v in test.items()) + '\n};\n', 'utf-8', newline='\n')
    print(f'safety/test.data.js: {sum(len(v["q"]) for v in test.values())} questions from {len(test)} lessons')


def lesson(M, slug):
    path = next(p for p in PATHS if any(x['slug'] == slug for x in both(p)))   # what the page shows without scripts, and without ?for=
    course = both(path)
    n = next(i for i, x in enumerate(course, 1) if x['slug'] == slug)
    x = course[n - 1]
    data = json.loads((ROOT / f'safety/{slug}.json').read_text('utf-8'))
    src, stops, page = data['sources'], data['stops'], data['page']
    title, steps, play = named(slug)
    assert steps == list(stops), (slug, 'the steps and their deeper pages do not match', steps, list(stops))
    used = {k for k, _ in page['src']}
    for t, s in stops.items():
        s['skill'] = page['skill'][0]
        for part in (s, s['deep'], *s['more']):
            assert part['src'], (slug, t, 'a part has no source')
            for k, _ in part['src']:
                assert k in src, (slug, t, 'no such source', k)
                used.add(k)
        assert words(s['deep']['say']) <= 125, (slug, t, 'the deeper page is too long', words(s['deep']['say']))
        for m in s['more']:
            assert m['not'][m['c']] == '' and len(m['a']) == len(m['not']) and all(w for i, w in enumerate(m['not']) if i != m['c']), (slug, t, 'a wrong answer has no reason')
    assert used == set(src), (slug, 'sources that nothing uses', set(src) - used)
    extra = (f'/* Made by make_safety.py from safety/{slug}.json. Edit that file, not this one. */\n'
             f'window.Sources={{...window.Sources,...{small(src)}}};\nwindow.Skills={{...window.Skills,...{small({page["skill"][0]: {"can": page["skill"][1]}})}}};\n'
             f'(window.Extra=window.Extra||{{}})["{slug}"]={small({"slug": slug, "title": title, "stops": stops})};\n')
    (ROOT / f'extra/{slug}.js').write_text(extra, 'utf-8', newline='\n')

    frame = (ROOT / 'course/lab-safety.html').read_text('utf-8')
    styles = [x[3:] for x in re.findall(r'<link rel="stylesheet" href="([^"]+)">', frame) if not x.endswith('menu.css')]
    h = frame[frame.index('<body'):frame.index('</body>') + 7].replace('<script src="../sound.js"></script>\n', '')
    h = cut('<a class="skip"', '<section class="play"', M.bar(f'course/{slug}.html') + f'\n<style>{LOOK}</style>\n', h)
    h = h.replace('data-play="lab-safety" aria-label="Brazing, shop safety and lab design in 3D"', f'data-play="{slug}" aria-label="{escape(title)} in 3D"')
    link = lambda y: f'<li><a href="../course/{y["slug"]}.html?for={path["id"]}" data-m="{y["slug"]}"{" aria-current=page" if y is x else ""}>{y["topic"]}</a></li>' if y['slug'] in ready else f'<li class="wait">{y["topic"]} <small>In work</small></li>'
    rail = ''.join(f'<p class="railPart">{name}</p><ol>{"".join(link(y) for y in path[k])}</ol>' for k, name in (('required', 'Required'), ('elective', path.get('electives', ''))) if path[k])
    after = next((y for y in course[n:] if y['slug'] in ready), None)
    go = f'<div class="do"><a class="button" href="../course/{after["slug"]}.html?for={path["id"]}">Next topic: {after["topic"]}</a>' if after else f'<div class="do"><a class="button" href="../safety.html#{path["id"]}">Back to all topics</a>'
    go += f'<a class="button quiet" href="../safety-test.html?for={path["id"]}">Practice test</a></div>'
    notes = {}   # a note belongs to the courses that carry it
    for p in PATHS:
        for y in both(p):
            if y['slug'] == slug and y.get('note'):
                notes.setdefault(y['note'], []).append(p['id'])
    note = ''.join(f'<p data-for="{" ".join(ids)}"{"" if path["id"] in ids else " hidden"}>{t}</p>' for t, ids in notes.items())
    quiz = ''.join(f'<details class="qk"><summary>{i}. {q["q"]}</summary><ul>{"".join(f"<li>{a}</li>" for a in q["a"])}</ul><p><b>{q["a"][q["c"]].rstrip(".")}.</b> {q["why"]}</p></details>' for i, q in enumerate(page['quiz'], 1))
    h = cut('<aside><details class="rail"', '<footer', (
        f'<aside><details class="rail" open><summary>{path["name"]} <span class="count">{len(course)} topics</span></summary>{rail}</details></aside>\n<main class="paper" id="main">\n'
        f'<p class="where">Lesson {n} of {len(course)}<span>{x["topic"]}</span><a href="../safety.html#{path["id"]}">{path["name"]}</a></p>\n<h1>{title}</h1>\n<p class="goal"><b>When you finish, you can:</b> {page["goal"]}</p>\n<p class="safe realWarn">{WARN}<span class="own">{page["own"]}</span></p>\n{note}\n{page["body"]}\n<h2>Quick check</h2>{quiz}\n{go}\n'
        f'<section class="flat" id="flat"><h2>Go deeper</h2><p>One more page on {len(stops)} steps of the 3D lesson. Open a drawer to read it.</p>{"".join(drawer(src, t, s) for t, s in stops.items())}</section>\n'
        f'<section><h2>Where this comes from</h2>{cite(src, [[k, ""] for k in src])}</section>\n</main>\n</div>\n<script>Safety.page()</script>\n'), h)
    h = cut('<footer', '<script src="../progress.js">', foot(M) + '\n', h)
    h = h.replace('<script src="../course/course.js"></script>\n', '').replace('../extra/lab-safety.js', f'../extra/{slug}.js').replace('../course/play/lab-safety.js', f'../course/play/{slug}.js')
    needs = re.match(r'// needs: (.+)', play)[1].split()   # loaded in this order. A file in rig/gear that uses Rig._place comes after place
    h = re.sub(r'(<script src="\.\./rig/gear/[a-z-]+\.js"></script>\n)+', '', h).replace('<script src="../rig/place.js"></script>\n', ''.join(f'<script src="../rig/{k}.js"></script>\n' for k in needs if k != 'flow'))
    h, k = re.subn(r'<body\b', f'<body data-lesson="{slug}" data-course="../course/" data-home="../" data-warn="{escape(WARN)}"', h, count=1); assert k == 1
    return M.page(f'course/{slug}.html', f'{title} | {COURSE["title"]}', f'Free 3D safety lesson: {LESSONS[slug]["topic"][0].lower() + LESSONS[slug]["topic"][1:]}. {LESSONS[slug]["short"].rstrip(".")}. {len(named(slug)[1])} steps, no account.', styles, h, ['LearningResource'],
                  {'learningResourceType': 'Lesson', 'educationalLevel': 'Beginner', 'isAccessibleForFree': True, 'about': x['topic'], 'timeRequired': f'PT{minutes(slug)}M'}, 'safety',
                  head='<script src="../safety/paths.data.js"></script>\n<script src="../safety/path.js"></script>\n')


def sheet(M, file, title, desc, body, scripts, kind='', what='WebPage'):
    """A page of its own, light: safety/center.css and nothing from the 3D lessons."""
    return M.page(file, title, desc, ['safety/center.css'], f'<body{kind} data-course="course/" data-home="" data-warn="{escape(WARN.replace("This lesson does", "These lessons do"))}">\n{M.bar(file)}\n{body}{foot(M, WARN.replace("This lesson does", "These lessons do"))}\n{scripts}</body>', what, card='safety')


def front(M):
    """The front page of the center: what do you need? A card, safety for your trade, or one topic."""
    pic = lambda s, size: f'<img loading="lazy" src="safety/{s}.webp" alt="" {size}>' if (ROOT / f'safety/{s}.webp').exists() else ''
    size, wait, tick = 'width="640" height="400"', '<span class="wait">In work</span>', '<i class="tick"></i>'

    paths = ''
    for p in PATHS:
        row = lambda x: f'<li><a href="course/{x["slug"]}.html?for={p["id"]}" data-m="{x["slug"]}">{x["topic"]}{tick}</a></li>' if x['slug'] in ready else f'<li><span>{x["topic"]} {wait}</span></li>'
        n, k = len(both(p)), sum(x['slug'] in ready for x in both(p))
        lists = ''.join(f'<h4>{name}</h4><ol>{"".join(row(x) for x in p[part])}</ol>' for part, name in (('required', 'Required'), ('elective', p.get('electives', ''))) if p[part])
        first = next(x for x in both(p) if x['slug'] in ready)['slug']
        paths += (f'<article class="path{" gi" if p["id"][:2] == "gi" else ""}" id="{p["id"]}"><div><h3>{p["name"]}</h3><p class="who">{p["lead"]}</p><p class="rule">{p["rule"]}</p>'
                  f'<p class="far"><b>{n} topics</b>{"" if k == n else f", {k} ready"}.</p><span class="track"></span>'
                  f'<p class="acts"><a class="button" data-go href="course/{first}.html?for={p["id"]}">Start</a><a class="button quiet" href="safety-test.html?for={p["id"]}">Practice test</a></p><p class="small lastTest" hidden></p></div>'
                  f'<details><summary>See all {n} topics</summary>{lists}</details></article>')

    trades = ''
    for t in TRADES:
        row = lambda i, x: (f'<li><a href="course/{x["slug"]}.html?for={t["id"]}" data-m="{x["slug"]}"><span class="pic">{pic(x["slug"], size)}</span><span class="txt"><b>{i}. {x["topic"]}</b><small>{x["short"]}</small></span>{tick}</a></li>' if x['slug'] in ready else
                            f'<li><div><span class="num">{i}</span><span class="txt"><b>{x["topic"]}</b><small>{x["short"]}</small></span>{wait}</div></li>')
        trades += f'<details class="trade" name="trade" id="{t["id"]}"><summary><h3>{t["name"]}</h3><span>{t["lead"]}</span></summary><ol>{"".join(row(i, x) for i, x in enumerate(of_trade(t), 1))}</ol></details>'

    kinds = {'both': 'Construction and general industry', 'construction': 'Construction', 'general': 'General industry'}

    def find(x):
        """What the search knows about a lesson: its own words, OSHA's names for it, the trades, and the titles of its steps."""
        known = plain(f'{x["topic"]} {x["short"]} {kinds[x["kind"]]}').split()
        more = [x['words'], *(y['topic'] for p in PATHS for y in both(p) if y['slug'] == x['slug']), *(t['name'] for t in TRADES if t['id'] in x['trades']), *([named(x['slug'])[0], *named(x['slug'])[1]] if x['slug'] in ready else [])]
        return ' '.join(w for w in dict.fromkeys(plain(' '.join(more)).split()) if w not in known and w not in DULL)
    tiles = ''.join(f'<li class="tile" data-words="{find(x)}"><div class="pic">{pic(s, size)}</div><div class="txt"><h3><a href="course/{s}.html" data-m="{s}" data-n="{len(named(s)[1])}" data-goal="{escape(x["short"])}">{x["topic"]}</a></h3><p>{x["short"]}</p></div></li>' for s, x in LESSONS.items() if s in ready)
    work = ''.join(f'<li data-words="{find(x)}"><b>{x["topic"]}</b><small>{x["short"]}</small></li>' for s, x in LESSONS.items() if s not in ready)
    count = f'{len(LESSONS)} topics' + (f', {len(ready)} ready' if work else '')
    begin = LESSONS['your-rights']
    src = {k: json.loads((ROOT / f'safety/{f}.json').read_text('utf-8'))['sources'][k]['url'] for f, k in (('con-falls', 'otp-con-2024'), ('ladders-and-roofs', 'otp-gi-2024'))}
    body = (f'<main id="main">\n<div class="lead"><div class="leadPic"><img src="safety/center.webp" alt="" width="1400" height="814" fetchpriority="high"></div><div><h1>{COURSE["title"]}</h1><p class="say">Learn to stay safe at work by doing it in 3D. Study for an OSHA 10 or OSHA 30 class, or pick one topic.</p>'
            '<h2>What do you need?</h2><nav class="asks" aria-label="What do you need?"><a href="#cards"><b>A card</b>OSHA 10 or OSHA 30, construction or general industry</a><a href="#trade"><b>My trade</b>HVAC, welding, electrical, construction, shop or crew lead</a><a href="#topics"><b>One topic</b>Falls, ladders, power, chemicals and more</a></nav></div>\n'
            f'<div class="resume" data-resume><p class="k">Not sure? Start here</p><h2>{begin["topic"]}</h2><p class="what">{begin["short"]}</p><p class="meta"><b class="three">3D</b> {len(named("your-rights")[1])} steps</p><a class="button" data-continue href="course/your-rights.html">Start this lesson</a></div></div>\n'
            f'<section class="part" id="cards"><h2>Study for a card</h2><p>These lessons get you ready for the class. They do not give you a card. The card comes from a class with an OSHA-authorized trainer.</p>{WHICH}<div class="paths">{paths}</div>'
            f'<p class="small">Class hours and topics: OSHA’s 2024 procedures for <a href="{src["otp-con-2024"]}">construction</a> and <a href="{src["otp-gi-2024"]}">general industry</a>.</p></section>\n'
            f'<section class="part" id="trade"><h2>Safety for your trade</h2><p>Pick your work. You get a short list, in a good order.</p><div class="trades">{trades}</div></section>\n'
            f'<section class="part" id="topics"><h2>All topics</h2><div class="find" hidden><label for="find">Find a topic</label><input id="find" type="search" placeholder="ladder, trench, noise" autocomplete="off" spellcheck="false"><p id="found" role="status" data-all="{count}">{count}</p></div>'
            f'<p id="none" hidden>No topic has that word. Try ladder, trench or noise.</p><ul class="tiles">{tiles}</ul>{f"""<div class="later"><h3>In work</h3><ul>{work}</ul></div>""" if work else ""}</section>\n'
            '</main>\n')
    return sheet(M, 'safety.html', f'{COURSE["title"]} | Free OSHA 10 and OSHA 30 study in 3D', f'{len(ready)} free 3D safety lessons to study for an OSHA 10 or OSHA 30 class, or for your trade: HVAC, welding, electrical, construction and shop work. Practice tests, no account.', body,
                 '<script src="progress.js"></script>\n<script src="safety/center.js"></script>\n', what='CollectionPage')


def practice(M):
    """The practice test. safety/test.js does the rest."""
    pick = ''.join(f'<label><input type="radio" name="for" value="{p["id"]}"{" checked" if i == 0 else ""}><span><b>{p["name"]}</b><small>{len(both(p))} topics</small></span></label>' for i, p in enumerate(PATHS))
    body = ('<main class="test" id="main"><div class="start"><h1>Practice test</h1><p class="say">See what you know before your class. You find out after each answer if it is right, and why.</p>'
            '<noscript><p class="note">The practice test needs JavaScript. Each lesson has questions with answers that work without it.</p></noscript>'
            '<p class="goOn acts" hidden><button class="button" type="button">Go on</button></p>'
            f'<form hidden><fieldset><legend>Which class are you studying for?</legend><div class="pick">{pick}</div></fieldset>'
            f'<fieldset><legend>How long?</legend><div class="pick"><label><input type="radio" name="size" value="full" checked><span><b>Full practice test</b><small data-full>{PATHS[0]["test"]} questions</small></span></label><label><input type="radio" name="size" value="short"><span><b>Short test</b><small>10 questions</small></span></label></div></fieldset>'
            '<p class="missing note small" hidden></p><p class="acts"><button class="button" type="submit">Start the test</button></p></form>'
            '<p class="note small">This is a practice test from Frostline. It is not a test from OSHA, and it gives no certificate and no card. Your answers stay in this browser.</p></div></main>\n')
    return sheet(M, 'safety-test.html', f'OSHA 10 and OSHA 30 practice test | {COURSE["title"]}', 'A free practice test to get ready for an OSHA 10 or OSHA 30 class, construction or general industry. You see right away if you were right, and why. No account.', body,
                 '<script src="safety/paths.data.js"></script>\n<script src="safety/test.data.js"></script>\n<script src="safety/test.js"></script>\n', ' class="testPage"', ['WebPage', 'Quiz'])


def build(M):
    """Every page of the center. Gives their addresses for the sitemap."""
    data()
    return [front(M), practice(M), *(lesson(M, s) for s in ready)]
