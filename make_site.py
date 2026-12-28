"""Build every Frostline page from src/. Run: python make_site.py   (Python 3.12+, no packages)

Edit the files in src/, never the .html files at the top level or in course/. They are overwritten.
"""
from html import escape
from urllib.parse import urlencode, urlsplit
from pathlib import Path
from difflib import get_close_matches
import json
import os
import re
import subprocess
import sys

import make_index
import make_safety
import make_lists
import make_sheets

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
BASE = 'https://jarretaorcutt.github.io/frostline608/'
SCHOOL = os.environ.get('FROSTLINE_SCHOOL', '')   # the address of a server that signs students in from their school's own system. Empty: there is none, and no page says a word about it
REPO = 'https://github.com/jarretaorcutt/frostline608'
PERSON = BASE + 'instructor.html#jarret-orcutt'
VERSION = '3.1'

GROUPS = [
    ('The cycle', ['heat', 'cycle', 'superheat', 'compressors'], '#ff8f78', '#ffaa69'),
    ('The shop', ['lab-safety', 'tubing'], '#ffaa69', '#ffc759'),   # before the refrigerant work: nobody recovers a charge before they can handle the tools safely
    ('Refrigerant work', ['refrigerants', 'recovery', 'charging', 'a2l', 'a2l-safety', 'vehicles'], '#ffc759', '#e9dfa8'),
    ('Air', ['airflow', 'moist-air', 'filters'], '#e9dfa8', '#cdeefa'),
    ('Controls', ['electricity', 'schematics', 'motors'], '#cdeefa', '#55eafa'),
    ('Systems', ['heating', 'boilers', 'water-heater', 'loads', 'chillers', 'evaporative', 'walk-ins'], '#55eafa', '#2a9fc0'),
]


# The one warning. It stands on every page and in every 3D lesson, in these words. In src/ it is written <!--WARN-->. The scripts carry their own copy, and tests/warning.js checks that every copy is the same.
WARN = 'Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.'
SAFE = f'<p class="realWarn">{WARN}</p>'


def read(name):
    return (SRC / name).read_text(encoding='utf-8').replace('<!--WARN-->', WARN)


def write(name, text):
    path = ROOT / name
    path.parent.mkdir(exist_ok=True)
    path.write_text(text, encoding='utf-8', newline='\n')


LIB = json.loads(read('library.json'))
SOURCES = {b['id']: b for b in LIB['books'] + LIB['own'] + [i for g in LIB['public'] for i in g['items']]}


def modules():
    found = {}
    for part in sorted((SRC / 'course').glob('part*.html')):
        for chunk in re.split(r'(?=<!--module \{)', part.read_text(encoding='utf-8')):
            m = re.match(r'<!--module (\{.*?\})-->\n', chunk, re.S)
            if m:
                data = json.loads(m[1])
                found[data['slug']] = {**data, 'body': chunk[m.end():].strip()}
    order = [s for _, slugs, *_ in GROUPS for s in slugs]
    assert sorted(order) == sorted(found), 'Every module belongs to one group'
    return [found[s] for s in order]


MODULES = modules()
# The building tasks are shared with the simulator, which shows the same words.
TASKS = json.loads(re.search(r'SystemLessons=(\{.*\});', (ROOT / 'system/lessons.js').read_text(encoding='utf-8'), re.S)[1])
assert set(TASKS) <= {m['slug'] for m in MODULES}, 'Every building task belongs to a module'
PLACES = {'house': 'Open the house', 'school': 'Open the school', 'data': 'Open the data center'}


# ---------- what every question carries: its skill, its sources, a deeper layer and a follow-up ----------
# src/skills.json    {"strands":[{"id","name"}],"skills":[{"id","strand","can","maps","src"}]}
# src/sources.json   {"cfr82-156":{"title","by","year","kind","url","opened","note","short"}}
# src/skills/X.json, src/sources/X.json   the same two lists, kept by one part of the site, such as the practice exam. When both have an id, what the shared list says wins.
# src/extra/X.json   one lesson, bench part, call or walk. The top of rig/deep.js says what goes in it.
# They become plain scripts, so a page needs no server: skills.data.js and sources.data.js hold everything, and extra/X.js holds one lesson and only the skills and sources it uses.
MADE = '/* Made by make_site.py from src/{}. Edit that file, not this one. */\n'


def given(name, empty):
    """A data file. `empty` stands in until someone writes it."""
    if not (SRC / name).exists():
        return empty
    try:
        return json.loads(read(name))
    except json.JSONDecodeError as e:
        sys.exit(f'src/{name}, line {e.lineno}: this is not valid JSON. {e.msg}.')


def lists(name, empty):
    """Every list of one kind: the parts first, the shared one last."""
    return [given(f'{name}/{f.name}', empty) for f in sorted((SRC / name).glob('*.json'))] + [given(f'{name}.json', empty)]


_skills = lists('skills', {'strands': [], 'skills': []})
STRANDS, SKILLS = {t['id']: t['name'] for s in _skills for t in s['strands']}, {k['id']: {f: v for f, v in k.items() if f != 'id'} for s in _skills for k in s['skills']}
CITED = {}
for _list in lists('sources', {}):
    for _key, _source in _list.items():
        CITED[_key] = {**CITED.get(_key, {}), **_source}
EXTRA = {f.stem: given(f'extra/{f.name}', {}) for f in sorted((SRC / 'extra').glob('*.json'))}
# src/assign.json   {"fault/leak/name":"job-03"}: the skill of everything a student answers, by the id it has in the record. Where a question names a skill of its own too, this list is right.
ASSIGN = given('assign.json', {})
TEACH = {}   # {skill: [[lesson or bench part, step], ...]}, filled by catalog()


def known(kind, key, where):
    """Stop with a clear message when something points at a skill, a source or a strand that is not there."""
    have = {'source': CITED, 'skill': SKILLS, 'strand': STRANDS}[kind]
    if key not in have:
        near = get_close_matches(str(key), have, 1)
        sys.exit(f'{where}: there is no {kind} "{key}".' + (f' Did you mean "{near[0]}"?' if near else '') + f' They are listed in src/{"sources" if kind == "source" else "skills"}.json and in the folder with the same name.')
    return key


# What a page shows of a source. Everything else in src/sources.json is a note to ourselves.
SHOWN = ('title', 'short', 'by', 'edition', 'year', 'kind', 'label', 'url', 'isbn')


def cited(key):
    """What a page shows of one source. A book with no page of its own links to its place in our library, which says how to get it."""
    s = {f: CITED[key][f] for f in SHOWN if CITED[key].get(f)}
    if not s.get('url'):
        for also in CITED[key].get('also', []):
            shelf, _, place = also.partition(':')
            if shelf == 'library' and place in SOURCES:
                s['url'] = f'library.html#{place}'
    return s


def small(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def extra_data():
    """Check every id, then write the scripts."""
    for key, k in SKILLS.items():
        known('strand', k['strand'], f'src/skills.json, {key}')
        for c in k.get('src', []):
            known('source', c[0], f'src/skills.json, {key}')
    by_skill = {}
    for id, key in ASSIGN.items():
        by_skill.setdefault(known('skill', key, f'src/assign.json, {id}'), []).append(id)
    # The outside topics a skill belongs to go in the teacher's spreadsheet, but only from a list whose words may be used.
    outside = {k: {'title': s['title'], 'items': s['items']} for f in _skills for k, s in f.get('standards', {}).items() if s.get('reuse') == 'ok' and s.get('opened')}
    if SKILLS:
        write('skills.data.js', MADE.format('skills.json') + f'window.Strands={{...window.Strands,...{small(STRANDS)}}};\nwindow.Skills={{...window.Skills,...{small(SKILLS)}}};\n'
              + (f'window.Assign={small({k: " ".join(v) for k, v in by_skill.items()})};\n' if by_skill else '') + (f'window.Standards={small(outside)};\n' if outside else ''))   # each skill once, with the ids it is asked in
    if CITED:
        idle = make_lists.idle(sys.modules[__name__])   # what no page shows, the search does not offer
        write('sources.data.js', MADE.format('sources.json') + f'window.Sources={{...window.Sources,...{small({k: {**cited(k), **({"opened": c["opened"]} if c.get("opened") else {})} for k, c in CITED.items() if k not in idle})}}};\n')
    bare = sorted(k for k in CITED if not cited(k).get('url'))
    if bare:
        print(f'src/sources.json: no link for {", ".join(bare)}. Every source has to have one. Add "url", or "also": ["library:..."] for a book on our library page.')
    for slug, x in EXTRA.items():
        file, skills, used = f'src/extra/{slug}.json', {}, {}
        if x.get('slug') != slug:
            sys.exit(f'{file}: "slug" says {x.get("slug")!r}. It has to match the name of the file.')
        for title, stop in x.get('stops', {}).items():
            where, deep = f'{file}, "{title}"', stop.get('deep') or {}
            for m in stop.get('more', []):   # tests/extra.js checks the rest. These three would leave a student stuck.
                a, no = m.get('a', []), m.get('not', [])
                if not (isinstance(m.get('c'), int) and 0 <= m['c'] < len(a)):
                    sys.exit(f'{where}: a follow-up has {len(a)} answers, and "c" is {m.get("c")!r}. It counts from 0.')
                if len(no) != len(a) or any(not t for i, t in enumerate(no) if i != m['c']):
                    sys.exit(f'{where}: a follow-up needs a reason in "not" for each wrong answer, and "" for the right one.')
            for skill in [stop.get('skill'), deep.get('skill')] + [m.get('skill') for m in stop.get('more', [])]:
                if skill:
                    k = SKILLS[known('skill', skill, where)]
                    skills[skill] = {'strand': k['strand'], 'can': k['can']}
            for c in stop.get('src', []) + deep.get('src', []) + [c for m in stop.get('more', []) for c in m.get('src', [])]:
                used[known('source', c[0], where)] = cited(c[0])
        # What is on the page already wins, so a page that also loads the full lists keeps them.
        write(f'extra/{slug}.js', MADE.format(f'extra/{slug}.json') + f'window.Sources={{...{small(used)},...window.Sources}};\nwindow.Skills={{...{small(skills)},...window.Skills}};\n(window.Extra=window.Extra||{{}})[{small(slug)}]={small({k: v for k, v in x.items() if k != "sheet"})};\n')
    for old in (ROOT / 'extra').glob('*.js') if (ROOT / 'extra').exists() else []:
        if old.stem not in EXTRA:
            old.unlink()


def cites(src, short=False):
    """The sources of one page the way cite.js draws them: a row each, or their short names in one line."""
    rows = []
    for key, *place in src:
        s = cited(key)
        url, name, by = s.get('url', ''), escape(s.get('short', s['title']) if short else s['title']), ', '.join(str(s[f]) for f in ('by', 'edition', 'year') if s.get(f) and not (f == 'year' and str(s[f]) in str(s.get('edition', ''))))
        if url:
            name = '<a href="' + escape(url if ':' in url else '{up}' + url) + f'">{name}</a>'
        else:
            name = f'<cite>{name}</cite>'
        rows.append(name + (f', {escape(place[0])}' if place and place[0] else '') + ('' if short else f'. <span class="by">{escape(by)}.</span>'))
    if not rows:
        return ''
    if short:
        return f'<p class="cite-src">Source{"s" if len(rows) > 1 else ""}: {"; ".join(rows)}.</p>'
    return '<ul class="cite-list">' + ''.join(f'<li>{r}</li>' for r in rows) + '</ul>'


def able(skill):
    """What a question teaches somebody to do, the way cite.js says it."""
    return f'<p class="cite-skill">Skill: {escape(SKILLS[skill]["can"])}.</p>' if skill in SKILLS else ''


def drawers(slug, tag=''):
    """The deeper pages of one lesson or bench chapter, each folded in a drawer. tag: the chapter, because two chapters can have a step of the same name. rig/deep.js adds the live chart, slider and sum when one is opened."""
    out = []
    for title, stop in EXTRA.get(slug, {}).get('stops', {}).items():
        deep, more, skill, page = stop.get('deep'), stop.get('more', []), stop.get('skill'), ''
        if not deep:
            continue
        for k, name in (('job', 'On the job'), ('rule', 'The rule')):
            if deep.get(k):
                page += f'<div class="deep-note {k}"><h3>{name}</h3><p>{deep[k]}</p></div>'
        for j, m in enumerate(more):
            choices = ''.join(f'<li>{a}</li>' for a in m['a'])
            page += f'<div class="flat-more"><h3>{"Another question" if j else "One more question"}</h3><p>{m["q"]}</p><ol>{choices}</ol><details><summary>Show the answer</summary><p><b>{m["a"][m["c"]].rstrip(".")}.</b> {m["why"]}</p><div class="cite">{cites(m.get("src", []), True)}{able(m.get("skill") or skill)}</div></details></div>'
        page += f'<div class="deep-src"><h3>Where this comes from</h3>{cites(deep.get("src", []))}<div class="cite">{able(deep.get("skill") or skill)}</div></div>'
        live = '<div class="flat-live"></div>' if deep.get('chart') or deep.get('sum') else ''
        out.append(f'<details id="flat-{tag}{anchor(title)}"><summary><b>{deep["title"]}</b> <span>{title}</span></summary><div class="flat-page"><div class="say">{deep.get("say", "")}</div>{live}{page}</div></details>')
    return out


def flat(slug):
    """The deeper page of every step, under the written lesson. It is there for a computer without 3D, for a printer, and for anyone who would rather read."""
    if not (out := drawers(slug)):
        return ''
    n = 'one step' if len(out) == 1 else f'{len(out)} steps'
    return f'<section class="flat" id="flat"><h2>Go deeper</h2><p>One more page on {n} of the 3D lesson. Open a drawer to read it.</p>{"".join(out)}</section>\n'


def flat_bench():
    """The same under the written job of the bench, chapter by chapter. bench/bench.js brings them to life."""
    parts = [(s, d) for s in ('recover', 'repair', 'evacuate', 'find-leak', 'find-wet', 'find-oil') if (d := drawers('bench-' + s, s + '-'))]
    return f'<section class="benchDeep" aria-labelledby="deeperTitle"><h2 id="deeperTitle">Go deeper</h2><p>One more page on {sum(len(d) for _, d in parts)} steps of the 3D bench. Open a drawer to read it.</p>' + ''.join(
        f'<section class="flat" data-of="{s}"><h3>{EXTRA["bench-" + s]["title"]}</h3>{"".join(d)}</section>' for s, d in parts) + '</section>'


def deeper_styles(*slugs):
    """The styles that go with deeper_scripts()."""
    return ['cite.css', 'rig/chart.css', 'rig/deep.css'] if any(s in EXTRA for s in slugs) else []


def deeper_scripts(*slugs):
    """What the step player needs for the deeper layer of these lessons, and nothing when there is none yet."""
    have = [s for s in slugs if s in EXTRA]
    if not have:
        return []
    deep = [t.get('deep') or {} for s in have for t in EXTRA[s].get('stops', {}).values()]
    charts = {(c if isinstance(c, str) else c.get('kind', 'xy')).split(':')[0] for d in deep for c in [d.get('chart')] if c}
    pound = re.search(r'\b(flash|pound(In|Work|Out))\b', small([[d.get('sum'), d.get('chart')] for d in deep]))   # readings that come from rig/fluid.js
    return ['cite.js'] + [f'rig/{f}.js' for f, when in (('fluid', charts & {'ph', 'pt'} or pound), ('air', 'psych' in charts), ('chart', charts), ('deep', True)) if when] + [f'extra/{s}.js' for s in have]


HOME = 'https://jarretaorcutt.github.io/'   # the author's own site
LINKEDIN = 'https://www.linkedin.com/in/jarret-orcutt'
PROFILES = [HOME, LINKEDIN, 'https://github.com/jarretaorcutt']   # the same person, elsewhere


def graph(kind, url, title, desc, image, extra):
    page = {'@type': kind, '@id': url + ('' if url.endswith('/') else '#page'), 'url': url, 'name': re.sub(r' \| Frostline( HVAC course)?$', '', title), 'description': desc,
            'isPartOf': {'@id': BASE + '#site'}, 'inLanguage': 'en-US', 'author': {'@id': PERSON}, 'creator': {'@id': PERSON}, 'image': image, 'isAccessibleForFree': True, **extra}
    if '#' not in page['@id']:
        page['@id'] += '#page'
    return {'@context': 'https://schema.org', '@graph': [
        {'@id': PERSON, '@type': 'Person', 'name': 'Jarret A. Orcutt', 'alternateName': 'Jarret Orcutt', 'url': HOME, 'mainEntityOfPage': BASE + 'instructor.html',
         'jobTitle': 'Instructional designer', 'description': 'Instructional designer who turns complex concepts into usable tools. Creator of Frostline.', 'sameAs': PROFILES,
         'knowsAbout': ['Instructional design', 'Career and technical education', 'HVAC/R training', 'EPA Section 608', 'AI-assisted development'],
         'hasCredential': {'@type': 'EducationalOccupationalCredential', 'name': 'EPA Section 608 Universal Technician Certification', 'credentialCategory': 'Certification', 'recognizedBy': {'@type': 'Organization', 'name': 'ESCO Institute'}}},
        {'@type': 'WebSite', '@id': BASE + '#site', 'url': BASE, 'name': 'Frostline', 'inLanguage': 'en-US', 'creator': {'@id': PERSON}, 'author': {'@id': PERSON}, 'copyrightHolder': {'@id': PERSON}, 'copyrightYear': 2026, 'copyrightNotice': '© 2026 Jarret A. Orcutt. All rights reserved.',
         'creditText': 'Frostline 608 by Jarret A. Orcutt', 'license': REPO + '/blob/main/LICENSE', 'acquireLicensePage': BASE + 'instructor.html#cite'}, page]}


CARDS = {'safety': ('icons/share/safety.jpg', 'A building site and a shop, with people in hard hats at work'), 'home': ('icons/share/index.jpg', 'An air conditioner with glass covers, its refrigerant moving in the pipes'), 'system': ('icons/share/system.jpg', 'A hospital opened up to show its ducts and pipes'), 'sim': ('icons/share/simulator.jpg', 'An outdoor unit with a recovery machine, a vacuum pump and refrigerant cylinders')}


SHARES = ROOT / 'icons' / 'share'
SHARE_WORDS = json.loads((SHARES / 'alt.json').read_text(encoding='utf-8')) if (SHARES / 'alt.json').exists() else {}


def share_card(path, card):
    """The picture a link shows when somebody shares it: the page's own, made by src/shares.py, or one of three general ones."""
    name = Path(path).stem
    return (f'icons/share/{name}.jpg', SHARE_WORDS[name]) if name in SHARE_WORDS and (SHARES / f'{name}.jpg').exists() else CARDS[card]


def tell_us(title, url):
    """A GitHub form with the page filled in. cite.js makes the same link for one question. Nothing is sent until someone presses the button there."""
    return escape(REPO + '/issues/new?' + urlencode({'template': 'mistake.yml', 'title': 'Mistake: ' + title.split(' | ')[0], 'where': url}))


def page(path, title, desc, css, body, kind='WebPage', extra=None, card='home', tail='', index=True, head='', first=''):
    """One complete document. Bodies use {up} for the path back to the site root and {tell} for the link that reports a mistake on this page."""
    up = '../' * path.count('/')
    url = BASE + ('' if path == 'index.html' else path)
    image, alt = share_card(path, card)
    t, d, a = escape(title), escape(desc), escape(alt)
    links = ''.join(f'<link rel="stylesheet" href="{up}{c}">\n' for c in ['menu.css'] + css)
    links += f'<script src="{up}record.js"></script>\n'   # what the student does is kept from the first press, so it comes before every other script
    school = f'<meta name="school" content="{escape(SCHOOL)}">\n' if SCHOOL else ''   # before record.js, which looks for it
    ld = json.dumps(graph(kind, url, title, desc, BASE + image, extra or {}), ensure_ascii=False).replace('</', '<\\/')
    share = '' if not index else f'''<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Frostline">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}{image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{a}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{BASE}{image}">
<meta name="twitter:image:alt" content="{a}">
<script type="application/ld+json">{ld}</script>
'''
    write(path, f'''<!doctype html>
<html lang="en-US">
<head>
<meta charset="UTF-8">
{first}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="author" content="Jarret A. Orcutt">
<link rel="author" href="{HOME}">
<meta name="robots" content="{'index,follow,max-image-preview:large,max-snippet:-1' if index else 'noindex,follow'}">
<meta name="theme-color" content="#08131d">
<link rel="icon" href="{up}assets/mark.svg" type="image/svg+xml">
<link rel="icon" href="{up}icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{up}icons/apple-touch-icon.png">
<link rel="manifest" href="{up}manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Frostline">
{share}{head}{school}{links}<script src="{up}words.js"></script>
</head>
{(body.rstrip()[:-7] + '<script src="{up}sound.js"></script>\n</body>' if body.rstrip().endswith('</body>') else body).replace('{up}', up).replace('{tell}', tell_us(title, url)).rstrip()}
{tail.replace('{up}', up)}</html>
''')
    return url


SOUND = '<button type="button" class="soundBtn" data-sound hidden aria-pressed="true" aria-label="Sound" title="Sound"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="x" d="M16 9l5 6m0-6l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>'


BENCH_SCRIPTS = ['vendor/three.js'] + [f'rig/{f}.js' for f in ['skin', 'form', 'post', 'pace', 'stage', 'hands', 'parts', 'cycle', 'flow', 'place', 'gear/outdoor', 'gear/service', 'gear/bench']] + deeper_scripts(*(s for s in EXTRA if s.startswith('bench-'))) + ['rig/play.js'] + [f'bench/{f}.js' for f in ['model', 'job', 'chart', 'yard', 'guide', 'find', 'free', 'bench']]
FAULT_SCRIPTS = ['vendor/three.js'] + [f'rig/{f}.js' for f in ['skin', 'form', 'post', 'pace', 'stage', 'hands', 'parts', 'cycle', 'flow', 'gear/outdoor', 'gear/indoor', 'gear/tools', 'gear/service', 'gear/split', 'gear/hookup', 'place']] + ['faults/cases.js', 'faults/evidence.js', 'faults/faults.js']


# ---------- facts: every number in the copy is counted here, from the thing it counts ----------
def anchor(title):
    """A step's name in an address. The same as Rig.slug in rig/play.js."""
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r"<[^>]+>|['\u2019]", '', title.lower()).replace('&amp;', 'and')).strip('-')


def steps(slug):
    """How many steps the 3D part of a lesson has, counted from the lesson. None yet: 0. tests/steps.js checks the count."""
    file = ROOT / 'course' / 'play' / f'{slug}.js'
    return len(re.findall(r'\{\s*title\s*:', file.read_text(encoding='utf-8').split('stops:', 1)[1])) if file.exists() else 0


def step_titles(slug):
    """What each step of a 3D lesson is called."""
    file = ROOT / 'course' / 'play' / f'{slug}.js'
    found = re.findall(r"""\{\s*title\s*:\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)""", file.read_text(encoding='utf-8').split('stops:', 1)[1]) if file.exists() else []
    return [re.sub(r"\\(.)", r'\1', f[1:-1]) for f in found]


def step_slug(title):
    """The name of a step in an address, by the same rule as slug() in rig/play.js."""
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r"<[^>]+>|['’]", '', title.lower()).replace('&amp;', 'and')).strip('-')


def minutes(m):
    """About how long a lesson takes, to the nearest five: a minute a step, a minute a question, three minutes for each calculator, and reading at 200 words a minute."""
    words = len(re.sub(r'<[^>]+>', ' ', m['body']).split())
    return max(5, 5 * round((steps(m['slug']) + len(m['quiz']) + 3 * m['body'].count('data-calc') + words / 200) / 5))


def data(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


LABS = {c['id']: c for c in data('studio/data/challenges.json')['challenges']}
FACTS = {
    'safety': len(make_safety.ready),
    'safetysteps': sum(len(make_safety.named(s)[1]) for s in make_safety.ready),
    'lessons': len(MODULES),
    'three': sum(1 for m in MODULES if steps(m['slug'])),
    'hours': round(sum(map(minutes, MODULES)) / 60),
    'each': sorted(map(minutes, MODULES))[len(MODULES) // 2],
    'questions': len(data('src/exam/bank.json')['questions']),
    'simquestions': len(re.findall(r"^\s*\[[0-3],'", (ROOT / 'training.js').read_text(encoding='utf-8').split('const topics', 1)[1], re.M)),
    'labrules': sum(len(data(f'studio/data/{f}.json')['rules']) for f in ('access', 'safety-hvac')),
    'plans': read('instructor.html').count('class="sheet lesson"'),
    'sheets': len(list((ROOT / 'src/sheets').glob('*.json'))),
    'steps': sum(len(e['stops']) for e in EXTRA.values()),   # every step of every lesson and of the bench has its deeper page
}


def fill(text):
    """Put the counted numbers where the copy says {lessons}, {questions} and so on."""
    return re.sub(r'\{(' + '|'.join(FACTS) + r')\}', lambda m: f'{FACTS[m[1]]:,}', text)


# ---------- pictures ----------
def webp_size(file):
    b = file.read_bytes()[:32]
    if b[12:16] == b'VP8X':
        return int.from_bytes(b[24:27], 'little') + 1, int.from_bytes(b[27:30], 'little') + 1
    if b[12:16] == b'VP8L':
        n = int.from_bytes(b[21:25], 'little')
        return (n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1
    return int.from_bytes(b[26:28], 'little') & 0x3fff, int.from_bytes(b[28:30], 'little') & 0x3fff


TINY = json.loads((ROOT / 'assets/play/tiny.json').read_text(encoding='utf-8')) if (ROOT / 'assets/play/tiny.json').exists() else {}   # Made by src/posters.py: each picture at 24 pixels wide.


def img(options, eager=False):
    """The first of these pictures that exists. A square one is a cut-out tool, shown whole on a dark ground. None of them: ''."""
    for name in options:
        if name and (ROOT / name).exists():
            w, h = webp_size(ROOT / name)
            kind, when = ' class="tool"' if w == h else '', 'fetchpriority="high"' if eager else 'loading="lazy"'
            soft = f' style="background:url(data:image/webp;base64,{TINY[name]}) 50%/cover"' if name in TINY else ''
            return f'<img{kind} src="{{up}}{name}" width="{w}" height="{h}" alt="" decoding="async" {when}{soft}>'
    return ''


# A lesson's own picture is taken from the live 3D lesson by src/posters.py. Until it is, the nearest thing the site already has stands in.
STAND = {'cycle': 'garage', 'superheat': 'manifold', 'compressors': 'garage', 'refrigerants': 'tank', 'recovery': 'machine', 'charging': 'scale', 'a2l': 'probe', 'a2l-safety': 'probe', 'chillers': 'chiller', 'lab-safety': 'lab-hero', 'airflow': 'system-school', 'loads': 'system-house', 'heating': 'system-house', 'evaporative': 'system-data'}


def lesson_pics(slug, wide=False):
    return ([f'assets/play/{slug}-wide.webp'] if wide else []) + [f'assets/play/{slug}.webp'] + ([f'assets/{STAND[slug]}.webp'] if slug in STAND else [])


def blueprint(tone):
    """A drawing of the loop on grid paper, for a lesson with no picture at all."""
    return (f'<svg class="plan" viewBox="0 0 720 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="--ink:{tone}">'
            '<path class="grid" d="' + ''.join(f'M{x} 0V450' for x in range(30, 720, 30)) + ''.join(f'M0 {y}H720' for y in range(15, 450, 30)) + '"/>'
            '<g><rect x="196" y="104" width="328" height="58" rx="10"/><path d="M214 118h292v14H214v14h292"/><rect x="196" y="298" width="328" height="58" rx="10"/><path d="M214 312h292v14H214v14h292"/>'
            '<path d="M524 133h66v66M590 263v64h-66M196 327h-66v-72M130 205v-72h66"/><circle cx="590" cy="231" r="32"/><path d="M574 217l32 14-32 14zM110 205l40 50h-40l40-50z"/></g></svg>')


# ---------- the menu: one bar with six drop-downs, the same on every page ----------
# src/menu.json says what is in it, menu.js what it does, menu.css and menu.panel.css how it looks.
# The bar is plain links, so it works before a script runs and without one. menu.data.js holds what the drop-downs show. map.html is the same list as a page.
MENU = json.loads(fill(read('menu.json')))
WAYS = {w['id']: w for w in MENU['ways']}
WAY_OF = {f: w['id'] for w in MENU['ways'] for f in w['files']}
SHORT = {**MENU['apart'], **{f: n for w in MENU['ways'] for f, n in w['files'].items()}}
ICONS = {
    'map': '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>', 'lines': '<path d="M4 7h16M4 12h16M4 17h16"/>', 'find': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    'record': '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>', 'go': '<path d="M4 12h15M13 6l6 6-6 6"/>'}


def icon(name, size=20):
    return f'<svg class="mnI" viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true" focusable="false">{ICONS[name]}</svg>'


# menu.js is fetched after the page's first picture. Any sooner, it would take its share of a slow line from the page's own styles and pictures.
# Until it is here the bar is plain links, and the words in "Keep going" wait for it, at most a second and a half.
# A quick student is faster than that: a press on Menu or Find, or "/", is kept in window.mnEarly and menu.js answers it. When menu.js does not come, the link goes where it always went.
# What they type before the search field is there is kept in window.mnKeys, now and every later time, and none of it reaches the page: on the exam a digit is an answer. Escape takes it all back.
LATE = ('<script>(d=>{const w=window,root=d.documentElement;let lost=false;root.classList.add("mnWait");'
        'const keep=(e,a)=>{e.preventDefault();w.mnEarly=a;a.classList.add("mnSoon");if(a.matches(".mnFind"))w.mnKeys={t:""}},gone=()=>w.Menu||lost;'
        'w.addEventListener("keydown",e=>{const k=w.mnKeys,q=e.key,a=w.mnEarly;if(!k&&!(a&&q==="Escape")||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();e.stopImmediatePropagation();'
        'if(q==="Escape"){w.mnKeys=w.mnEarly=null;if(a)a.classList.remove("mnSoon");if(w.Find&&w.Find.close)w.Find.close()}else if(q==="Enter")k.go=1;else if(q==="Backspace")k.t=k.t.slice(0,-1);else if(q.length===1){k.t+=q;k.go=0}},true);'
        'd.addEventListener("click",e=>{const a=!gone()&&!e.button&&!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)&&e.target.closest(".mn [data-view],.mnFind,.mnDock");if(a)keep(e,a)},true);'
        'd.addEventListener("keydown",e=>{if(gone()||e.altKey||e.target.closest?.("input,textarea,select,[contenteditable]")||!((e.ctrlKey||e.metaKey)&&e.key==="k"||e.key==="/"&&!e.ctrlKey&&!e.metaKey))return;keep(e,d.querySelector(".mnFind"))});'
        'requestAnimationFrame(()=>setTimeout(()=>{const s=d.createElement("script");s.src="{up}menu.js";s.onerror=()=>{lost=true;if(w.mnEarly)location.href=w.mnEarly.href};d.head.append(s)}))})(document)</script>')


def bar(current, sound=None, main='main', dock=False):
    """The bar at the top of a page. `current` is the page, for example 'exam.html' or 'course/heat.html'. A page with its own sound switch passes that in.
    dock: the page has a bar of its own. This one stays out of sight until the page's own Menu link opens it."""
    skip = f'<a class="skip" href="#{main}">Skip to the page</a>' if main else ''   # the simulator has its own
    lesson, safe = next((m for m in MODULES if current == f'course/{m["slug"]}.html'), None), next((x for s, x in make_safety.LESSONS.items() if current == f'course/{s}.html'), None)
    way = 'learn' if lesson else 'safety' if safe else WAY_OF.get(current, '')
    order = [m['slug'] for m in MODULES]
    small = f'Lesson {order.index(lesson["slug"]) + 1} of {len(order)}' if lesson else WAYS[way]['name'] if way else ''
    name = lesson['title'] if lesson else safe['topic'] if safe else SHORT.get(current, '')
    at = f'<p class="mnAt"><small>{escape(small)}</small> <b>{escape(name)}</b></p>' if name else ''
    on = lambda h: ' aria-current="page"' if current == h else ''
    ways = ''.join(f'<a href="{{up}}{w["h"]}" data-view="{w["id"]}"' + (' aria-current="true"' if w['id'] == way else '') + f'><b class="mnWide">{escape(w["name"])}</b><b class="mnSlim">{escape(w["short"])}</b><i class="mnV" aria-hidden="true"></i></a>' for w in MENU['ways'])
    return (f'{skip}<header class="mn{" mnHid" if dock else ""}{"" if name else " mnBare"}" data-menu data-h="{current}" data-way="{way}" data-path="{" ".join(order)}">'
            f'<a class="mnLogo" href="{{up}}index.html" aria-label="Frostline, home page"><img src="{{up}}assets/mark.svg" alt="" width="30" height="30"><b>FROSTLINE</b></a>{at}'
            f'<nav aria-label="Frostline">{ways}</nav>'
            f'<a class="mnFind" href="{{up}}map.html" aria-label="Find anything">{icon("find")}<span>Find</span></a>'
            f'<a class="mnGo" href="{{up}}course.html">{icon("go")}<span><small>Lessons</small> <b>Pick a lesson</b></span></a>'
            f'<a class="mnRec" href="{{up}}report.html" aria-label="My record" title="My record"{on("report.html")}>{icon("record")}<b>My record</b></a>'
            f'<a class="mnLang" hidden></a>{"" if dock else sound or SOUND}'
            f'<a class="mnSite" href="{{up}}map.html" data-view="{way or "all"}">{icon("lines")}<span>Menu</span></a>'
            f'<i class="mnPipe" aria-hidden="true"></i></header>{LATE}')


def menu_pages(things):
    """Everything the menu can open, {address: what it shows}. Words and pictures come from the lessons, src/doors.json, the labs and the exam. A line in src/menu.json wins over them.
    t name, say one sentence, p picture, r what a record calls it, n how many steps or questions, m minutes, f its shelf on map.html, b a short name,
    st the titles of its steps, k what stands under it as [name, address], or slugs of safety lessons for the course `for`, and kt what those are called."""
    tiles = {t['href']: t for d in DOORS.values() for b in d['bays'] for t in b.get('tiles', [])}
    labs = {f'design.html#{k}': {'name': LABS[k]['title'], 'say': say, 'pic': [f'studio/pics/{k}.webp', 'assets/lab-plan.webp'], 'time': LABS[k]['time']} for d in DOORS.values() for b in d['bays'] for k, say in b.get('labs', {}).items()}
    shelves, out = [s['id'] for s in MENU['shelves']], {}
    under = make_index.under(sys.modules[__name__])

    def add(h, t, say, pics, **more):
        out[h] = {k: v for k, v in {'t': t, 'say': say, 'p': next((p for p in pics if (ROOT / p).exists()), ''), **({'k': under[h][1], 'kt': under[h][0]} if h in under else {}), **more}.items() if v}
    for m in MODULES:
        s = m['slug']
        titles = step_titles(s)
        add(f'course/{s}.html', m['title'], m['goal'], lesson_pics(s), b=MENU['brief'].get(s), n=len(titles), m=minutes(m), r=f'lesson/{s}', st=titles)
    bank = data('src/exam/bank.json')
    for x in bank['sections']:
        n = sum(q['section'] == x['key'] for q in bank['questions'])
        add(f'exam.html#section={x["key"]}', x['title'], MENU['exam'][x['key']], [f'assets/play/exam-{x["key"]}.webp', 'assets/play/exam.webp', 'assets/chiller.webp'], n=n, r=f'exam/{x["key"]}', f='exam')
    for line in MENU['pages']:
        h, where = line['h'], f'src/menu.json, {line["h"]}'
        if not (ROOT / re.split(r'[#?]', h)[0]).exists() and h != 'map.html':
            continue
        d = tiles.get(h) or labs.get(h) or {}
        if line['shelf'] not in shelves:
            sys.exit(f'{where}: there is no shelf "{line["shelf"]}". There are ' + ', '.join(shelves) + '.')
        t, say = line.get('t') or d.get('name'), line.get('say') or d.get('say')
        if not t or not say:
            sys.exit(f'{where}: this line needs a name (t) and a sentence (say).')
        rec = line.get('rec', '')
        if rec and not any(k == rec or rec[-1] in '/-.' and k.startswith(rec) for k in things):
            rec = ''   # nothing keeps a record of it yet
        add(h, t, say, ([f'assets/{line["pic"]}.webp'] if 'pic' in line else []) + d.get('pic', []), f=line['shelf'], r=rec, m=int((re.match(r'\d+', d.get('time', '')) or [0])[0]))
    S = make_safety
    for p in S.PATHS:
        add(f'safety.html#{p["id"]}', p['name'], p['lead'], [f'safety/{S.both(p)[0]["slug"]}.webp'], f='safety', k=[x['slug'] for x in S.both(p) if x['slug'] in S.ready], kt='{n} lessons', **{'for': p['id']})
    for x in S.TRADES:
        add(f'safety.html#{x["id"]}', x['name'], x['lead'], [f'safety/{S.of_trade(x)[0]["slug"]}.webp'], f='safety', k=[y['slug'] for y in S.of_trade(x) if y['slug'] in S.ready], kt='{n} lessons', **{'for': x['id']})
    for p in S.PATHS:
        add(f'safety-test.html?for={p["id"]}', p['name'] + ' test', f'{p["test"]} questions, and you see right away if you were right.', ['safety/your-rights.webp'], f='safety')
    for s in S.ready:
        add(f'course/{s}.html', S.LESSONS[s]['topic'], S.LESSONS[s]['short'], [f'safety/{s}.webp'], n=len(S.named(s)[1]), m=S.minutes(s), r=f'lesson/{s}', st=S.named(s)[1])
    return out


def menu(things):
    """Write menu.data.js and map.html, and stop when a page was built that the menu does not know, or when an address in it leads nowhere."""
    pages, S = menu_pages(things), make_safety
    have = lambda name: (ROOT / name).exists()
    small = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    made = {'groups': [{'name': name, 'l': [f'course/{s}.html' for s in slugs]} for name, slugs, *_ in GROUPS], 'courses': [{'name': 'OSHA 10 and OSHA 30', 'l': [f'safety.html#{p["id"]}' for p in S.PATHS]}],
            'trades': [{'name': 'My trade', 'l': [f'safety.html#{x["id"]}' for x in S.TRADES]}], 'tests': [{'name': 'Practice tests', 'l': [f'safety-test.html?for={p["id"]}' for p in S.PATHS]}]}
    ways = []
    for w in MENU['ways']:
        parts = [s for x in w['menu'] for s in (made[x] if isinstance(x, str) else [x])]
        for s in parts:
            for h in s['l']:
                if h not in pages:
                    sys.exit(f'src/menu.json, {w["name"]}, {s["name"]}: "{h}" is not an address the menu knows. Add a line for it to pages.')
        ways.append({'id': w['id'], 't': w['name'], 'short': w['short'], 'h': w['h'], 'home': w['home'], 'say': w['say'], 'i': w['icon'], 'sec': [{'t': s['name'], 'l': s['l']} for s in parts]})
    offered = {h for w in ways for s in w['sec'] for h in s['l']}
    lost = [h for h in pages if h not in offered]
    if lost:
        sys.exit('In no drop-down of src/menu.json: ' + ', '.join(lost))
    shelves = [{'id': s['id'], 't': s['name'], 'say': s['say'], 'h': s['h'], 'l': [h for h, p in pages.items() if p.get('f') == s['id']]} for s in MENU['shelves']]
    has = {**{k: 1 for k, f in (('find', 'find.js'), ('city', 'city.js')) if have(f)}, **({'still': 'assets/city.webp'} if have('assets/city.webp') else {})}
    out = {'ways': ways, 'shelves': [{k: v for k, v in s.items() if k != 'l'} for s in shelves if s['id'] != 'safety'], 'town': MENU['town'], 'has': has, 'pages': {h: {k: v for k, v in p.items() if k != 'p'} for h, p in pages.items()}}
    write('menu.data.js', '/* Made by make_site.py from src/menu.json. Edit that file, not this one. */\n' + f'window.MenuData={small(out)};\n')
    known_files = {*SHORT, *(re.split(r'[#?]', p['h'])[0] for p in MENU['pages'])}
    for f in sorted(ROOT.glob('*.html')):
        if f.name not in known_files:
            sys.exit(f'{f.name} is not in the menu. Add a line for it to src/menu.json.')
    return map_page({'pages': pages, 'has': has, 'shelves': shelves, 'groups': [{'t': name, 'c': [a, b], 'l': [f'course/{s}.html' for s in slugs]} for name, slugs, a, b in GROUPS],
                     'safety': [s for w in ways if w['id'] == 'safety' for s in w['sec'] if s['l'][0].startswith('course/')]})


def map_page(d):
    """Every page there is, sorted, as plain links. It is where Menu goes without a script."""
    def row(h):
        p = d['pages'][h]
        pic = p.get('p', '')
        return f'<li><a href="{escape(h)}">{img(["assets/small/" + pic.split("/")[-1], pic]) if pic else ""}<b>{escape(p["t"])}</b></a><p>{escape(p.get("say") or "{} questions".format(p.get("n", 0)))}</p></li>'
    def shelf(key, name, say, h, links, tag='ul'):
        return f'<section aria-labelledby="{key}-n"><header><h2 id="{key}-n"><a href="{h}">{escape(name)}</a></h2><p>{escape(say)}</p></header><{tag}>{"".join(map(row, links))}</{tag}></section>'
    lessons = ''.join(f'<section aria-labelledby="{slugged(g["t"])}-n" style="--from:{g["c"][0]};--to:{g["c"][1]}"><h3 id="{slugged(g["t"])}-n">{escape(g["t"])}</h3><ol>{"".join(map(row, g["l"]))}</ol></section>' for g in d['groups'])
    safe = ''.join(f'<section aria-labelledby="{slugged(g["t"])}-s" style="--from:#ffc759;--to:#ff8f78"><h3 id="{slugged(g["t"])}-s">{escape(g["t"])}</h3><ol>{"".join(map(row, g["l"]))}</ol></section>' for g in d['safety'])
    all_lessons = next(s for s in d['shelves'] if s['id'] == 'lessons')
    body = f"""<body class="hub mapPage">
{bar('map.html')}
<main id="main">
<header class="mapTop"><div class="mapTown">{img([d['has'].get('still', ''), 'assets/home-park.webp'], True)}</div><h1>The whole site</h1><p class="say">Everything here, on one page. Nothing is locked, so start anywhere.</p></header>
<section class="mapLessons" aria-labelledby="lessons-n"><header><h2 id="lessons-n"><a href="{all_lessons['h']}">{escape(all_lessons['t'])}</a></h2><p>{escape(all_lessons['say'])}</p></header>{lessons}</section>
{''.join(shelf(s['id'], s['t'], s['say'], s['h'], s['l']) for s in d['shelves'] if s['l'])}
<section class="mapLessons" aria-labelledby="safety-l"><header><h2 id="safety-l"><a href="safety.html#topics">Every safety lesson</a></h2><p>{len(make_safety.ready)} lessons, {FACTS['safetysteps']} steps in 3D.</p></header>{safe}</section>
</main>
{FOOT}
</body>"""
    return page('map.html', 'The whole site on one page | Frostline', f'Every lesson, machine, building, test and teacher page on Frostline, sorted, with pictures. {len(MODULES)} HVAC/R lessons, {len(make_safety.ready)} safety lessons, the EPA 608 practice exam and more. Free, no account.', ['site.css', 'map.css'], body, 'CollectionPage')


# ---------- tiles: every page of choices is a wall of these ----------
def rows(n):
    """How many tiles stand side by side in each row, so that every row is full. Never more than four."""
    r = -(-n // 4)
    return [n // r] * (r - n % r) + [n // r + 1] * (n % r) if n else []


def tile(name, href, say, pic, span, meta='', attrs='', after=''):
    foot = f'<p class="meta">{meta}</p>' if meta else ''
    return f'<li class="tile" style="--w:{span}"><div class="pic">{pic}</div><div class="txt"><h3><a href="{escape(href)}"{attrs}>{escape(name)}</a></h3><p>{escape(say)}</p>{foot}{after}</div></li>'


def wall(tiles):
    """Tiles as (name, href, say, pic, the rest by name), laid out in full rows."""
    spans = [12 // n for n in rows(len(tiles)) for _ in range(n)]
    return ''.join(tile(*t[:4], s, **(t[4] if len(t) > 4 else {})) for t, s in zip(tiles, spans))


def slugged(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def step_id(title):
    """The address of a step, by the same rule as Rig.slug in rig/play.js: an apostrophe goes, so "What's left" is whats-left."""
    return slugged(re.sub(r"<[^>]+>|['\u2019]", '', title).replace('&amp;', 'and'))


def bay(name, say, tiles, tones, tag='ul', count=''):
    """One group on a wall: its name, one line on why it is there, and its tiles."""
    key = slugged(name)
    return (f'<section class="bay" id="{key}" aria-labelledby="{key}-name" style="--from:{tones[0]};--to:{tones[1]}"><header><h2 id="{key}-name">{escape(name)}</h2><p>{escape(say)}</p>{count}</header>'
            f'<{tag} class="tiles">{wall(tiles)}</{tag}></section>')


def lead(h1, say, pic, more=''):
    """The top of a page of choices: a big picture that runs into the dark, with the words on it."""
    return f'<section class="lead"><div class="leadPic">{pic}</div><div class="leadTxt"><h1>{escape(h1)}</h1><p class="say">{escape(say)}</p>{more}</div></section>'


# ---------- doors: Practice, Build and Go inside. The words are in src/doors.json. ----------
DOORS = json.loads(fill(read('doors.json')))
PIPE = [('#ff8f78', '#ffaa69'), ('#ffc759', '#e9dfa8'), ('#b9eaf8', '#55eafa')]


def there(t):
    """A tile shows only when the page it opens is in the project. The pages of tiles are built last, so every other page is there by then."""
    page = t['href'].split('#')[0].split('?')[0]
    return (ROOT / t.get('needs', '.')).exists() and (ROOT / page).exists() and not ('unless' in t and (ROOT / t['unless']).exists())


def door_tiles(b):
    tiles = [(t['name'], t['href'], t['say'], img(t['pic']), {'meta': t.get('meta', ''), 'attrs': f' data-p="{t["p"]}"' if 'p' in t else ''}) for t in b.get('tiles', []) if there(t)]
    for k, say in b.get('labs', {}).items():
        tiles.append((LABS[k]['title'], f'design.html#{k}', say, img([f'studio/pics/{k}.webp', 'assets/lab-plan.webp' if k in ('inspect', 'budget') else 'assets/lab-hero.webp']), {'meta': LABS[k]['time'], 'attrs': f' data-p="lab:{k}"'}))
    return tiles


def door_page(key):
    d = DOORS[key]
    bays = [b for b in ((b['name'], b['say'], door_tiles(b)) for b in d['bays']) if b[2]]
    walls = ''.join(bay(name, say, tiles, PIPE[i % 3]) for i, (name, say, tiles) in enumerate(bays))
    body = f"""<body class="hub choices">
{bar(key + '.html')}
<main id="main">
{lead(d['h1'], d['say'], img(d['pic'], eager=True), SAFE if key == 'practice' else '')}
<div class="wall">{walls}</div>
</main>
{FOOT}
<script src="progress.js"></script>
</body>"""
    return page(key + '.html', d['title'], d['desc'], ['site.css'], body, 'CollectionPage')


def foot():
    """The footer is also a map: every door and what is behind it."""
    def column(name, href, links):
        return f'<div><a class="top" href="{{up}}{href}">{name}</a>' + ''.join(f'<a href="{{up}}{escape(h)}">{escape(n)}</a>' for n, h in links) + '</div>'
    behind = {k: [(t[0], t[1]) for b in d['bays'] for t in door_tiles(b)] for k, d in DOORS.items()}
    build = [t for t in behind['build'] if t[0] in ('Data center', 'House', 'School')] + [('Industrial park', 'system.html#park'), ('Training labs', 'design.html')]
    columns = (column('Lessons', 'course.html', [(g[0], 'course.html#' + slugged(g[0])) for g in GROUPS] + [('My record', 'report.html')]) + column('Safety Center', 'safety.html', [(x['name'], 'safety.html#' + x['id']) for x in make_safety.PATHS] + [('My trade', 'safety.html#trade'), ('All topics', 'safety.html#topics'), ('Practice test', 'safety-test.html')]) + column('Practice', 'practice.html', behind['practice'][:6]) + column('Build', 'build.html', build)
               + column('Go inside', 'inside.html', behind['inside']) + column('Teachers', 'instructor.html', [('For schools', 'schools.html'), ('Class page', 'class.html'), ('Lab sheets', 'lab-sheets.html'), ('Print a test', 'paper.html'), ('Skills map', 'skills.html'), ('Library', 'library.html'), ('All sources', 'sources.html'), ('About the author', 'instructor.html#about')]))
    return f"""<footer class="siteFoot"><nav class="map" aria-label="Site map">{columns}</nav>
<div class="fine"><p class="realWarn">{WARN}</p><p class="made">Created by <a href="{HOME}" rel="author me">Jarret Orcutt</a>, instructional designer. I turn complex concepts into usable tools. <a href="{LINKEDIN}" rel="me">LinkedIn</a></p>
<p>Frostline is an independent teaching project by <a href="{{up}}instructor.html#about">Jarret A. Orcutt</a>, EPA Section 608 Universal certified technician. It was built with AI-assisted development.</p>
<p>© 2026 Jarret A. Orcutt, all rights reserved. It is free to learn and teach with. When you teach with it, print it or quote it, <a href="{{up}}instructor.html#cite">cite the author</a>. Copying, hosting or selling it needs permission: <a href="https://github.com/jarretaorcutt/frostline608/blob/main/LICENSE">the terms</a>.</p>
<p>It does not issue credentials, and no agency, college or publisher endorses it. Simulated readings are for practice. On a real job, follow the equipment’s own documents, your instructor and your local code.</p>
<p>Something wrong on this page? <a href="{{tell}}" target="_blank" rel="noopener">Tell us<span class="sr"> (opens in a new tab)</span></a>. It opens a form on GitHub with this page filled in. Nothing is sent until you press the button there.</p>
<p class="cited">Frostline 608 by Jarret A. Orcutt, jarretaorcutt.github.io/frostline608. © 2026, all rights reserved. Cite the author.</p></div></footer>"""


FOOT = foot()


def rail(current=None):
    items = ''.join(f'<li><a href="{{up}}course/{m["slug"]}.html" data-m="{m["slug"]}"{" aria-current=page" if m["slug"] == current else ""}>{escape(m["title"])}</a></li>' for m in MODULES)
    return f'<details class="rail" open><summary>All lessons<span class="count" data-count>{len(MODULES)} lessons</span></summary><ol>{items}</ol></details>'


def source_line(key, text):
    s = SOURCES[key]
    href = s.get('href') or f'{{up}}library.html#{key}'
    text = text if 'cite' in s else s['use'].rstrip('.')   # A rule explains itself the same way everywhere.
    return f'<li><a href="{href}">{escape(s.get("short") or s["title"])}</a>. {escape(text)}.</li>'


def reading(m):
    """What the lesson rests on comes first. A book chapter is further reading, never the source of a number."""
    books = {b['id'] for k in ('books', 'own') for b in LIB[k]}
    def part(head, rows, note=''):
        return f'<h2>{head}</h2>{note}<ul>{"".join(source_line(*r) for r in rows)}</ul>' if rows else ''
    return (part('Rules and papers behind this lesson', [r for r in m['read'] if r[0] not in books])
            + part('Further reading', [r for r in m['read'] if r[0] in books],
                   '<p>Chapter numbers are for the edition named in our library. Another edition may number them differently.</p>'))


def built(slug):
    t = TASKS.get(slug)
    if not t:
        return ''
    where = f'{{up}}system.html#{t["at"]}?lesson={slug}'
    return (f'<section class="built"><img src="{{up}}assets/system-{t["at"]}.webp" width="1400" height="900" alt="" loading="lazy"><div><h2>{escape(t["title"])}</h2>'
            f'<p>{escape(t["say"])}</p><a class="button" href="{where}">{PLACES[t["at"]]}</a></div></section>\n')


# A lesson that also runs on a 3D machine has a file course/play/SLUG.js. Its first line says what it needs beyond the shared player:
# // needs: cycle flow gear/outdoor gear/indoor gear/tools gear/split
def play_scripts(slug):
    file = ROOT / 'course' / 'play' / f'{slug}.js'
    if not file.exists():
        return []
    first = file.read_text(encoding='utf-8').splitlines()[0]
    needs = first.split('needs:')[1].split() if 'needs:' in first else []
    return list(dict.fromkeys(['vendor/three.js'] + [f'rig/{f}.js' for f in ['skin', 'form', 'post', 'pace', 'stage', 'hands', 'parts'] + needs] + deeper_scripts(slug) + ['rig/play.js', f'course/play/{slug}.js']))


def lesson_facts(m):
    """The small line under a lesson's name: what it runs on and how long it takes."""
    n = steps(m['slug'])
    return ('<b class="three">3D</b> ' + f'{n} steps' if n else 'Reading, a calculator and questions') + f'<span>About {minutes(m)} min</span>'


def course_pages():
    n = len(MODULES)
    group = {s: name for name, slugs, *_ in GROUPS for s in slugs}
    tone = {s: a for _, slugs, a, _ in GROUPS for s in slugs}
    def turn(m, word):
        return f'<a href="{m["slug"]}.html"><div class="pic">{img(lesson_pics(m["slug"])) or blueprint(tone[m["slug"]])}</div><div><span>{word}</span>{escape(m["title"])}</div></a>'
    for i, m in enumerate(MODULES):
        slug = m['slug']
        labs = ''.join(f'<a class="button{"" if k == "lab" else " quiet"}" href="{{up}}{m[k][0]}">{escape(m[k][1])}</a>' for k in ('lab', 'lab2') if k in m)
        checks = ''.join(f'<fieldset id="check-{j}" data-c="{q["c"]}"' + (f' data-skill="{q["skill"]}"' if q.get('skill') else '') + f'><legend>{escape(q["q"])}</legend><div class="choices">' + ''.join(f'<button type="button" value="{k}">{escape(a)}</button>' for k, a in enumerate(q['a'])) + f'</div><p class="why" aria-live="polite" hidden>{escape(q["why"])}</p></fieldset>' for j, q in enumerate(m['quiz'], 1))
        back = MODULES[i - 1] if i else None
        on = MODULES[i + 1] if i + 1 < n else None
        turns = (turn(back, 'Previous') if back else '<a href="{up}course.html"><div><span>Back to</span>All lessons</div></a>') + (turn(on, 'Next') if on else '<a href="{up}course.html"><div><span>Finished?</span>See your progress</div></a>')
        nxt = (f'<p class="next" data-next hidden><a class="button" href="{on["slug"]}.html">Next lesson: {escape(on["title"])} <span aria-hidden="true">→</span></a></p>' if on
               else '<p class="next" data-next hidden><a class="button" href="{up}course.html">See your progress <span aria-hidden="true">→</span></a></p>')
        three = play_scripts(slug)
        # The 3D lesson when there is one. Until then, the picture that stands for it on the wall.
        top = (f'<section class="play" data-play="{slug}" aria-label="{escape(m["title"])} in 3D"><p class="play-wait">Loading the 3D lesson.</p><noscript><p class="play-none">The 3D lesson needs JavaScript. Everything it teaches is written out below.</p></noscript></section>\n' if three
               else f'<div class="cover">{img(lesson_pics(slug, wide=True), eager=True) or blueprint(tone[slug])}</div>\n')
        own = f'<span class="own">{escape(m["safe"])}</span>' if m.get('safe') else ''   # what counts in this lesson above all: "safe" at the top of the lesson in src/course/
        body = f"""<body class="read lesson{' has-play' if three else ''}" style="--tone:{tone[slug]}">
{bar('course/' + slug + '.html')}
{top}<div class="frame">
<aside>{rail(slug)}</aside>
<main class="paper" id="main">
<p class="where">Lesson {i + 1} of {n}<span>{escape(group[slug])}</span></p>
<h1>{escape(m['title'])}</h1>
<p class="goal"><b>When you finish, you can:</b> {escape(m['goal'][0].lower() + m['goal'][1:])}</p>
<p class="safe realWarn">{WARN}{own}</p>
{m['body'].replace('<table>', '<div class="tbl" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>').replace('</table>', '</table></div>')}
<div class="do">{labs}</div>
{built(slug)}{flat(slug) if three else ''}{make_sheets.shop(sys.modules[__name__], slug)}<section class="quiz" id="check" data-quiz="{slug}"><h2>Check yourself</h2><noscript><p>The answer check needs JavaScript.</p></noscript>{checks}<p class="tally" aria-live="polite"></p>{nxt}</section>
<section class="more">{reading(m)}</section>
<nav class="turns" aria-label="Lessons">{turns}</nav>
</main>
</div>
{FOOT}
<script src="{{up}}progress.js"></script>
<script src="{{up}}course/course.js"></script>
{''.join(f'<script src="{{up}}{f}"></script>' + chr(10) for f in three)}</body>"""
        yield page(f'course/{slug}.html', f'{m["title"]} | Frostline HVAC course', m['goal'], ['site.css'] + (['rig/rig.css', 'rig/play.css'] + deeper_styles(slug) if three else []), body, ['WebPage', 'LearningResource'],
                   {'isPartOf': {'@type': 'Course', '@id': BASE + 'course.html#page', 'name': COURSE, 'url': BASE + 'course.html'}, 'educationalLevel': 'Postsecondary', 'learningResourceType': 'Lesson', 'position': i + 1, 'timeRequired': f'PT{minutes(m)}M',
                    'about': m['title'], 'teaches': [SKILLS[k]['can'] for k, at in TEACH.items() if any(t[0] == 'lesson/' + slug for t in at)] or m['title'],
                    'hasPart': {'@type': 'Quiz', 'name': f'Check yourself: {m["title"]}', 'url': f'{BASE}course/{slug}.html#check', 'about': m['title'], 'isAccessibleForFree': True}})


# One line for each group on the course page: why it is there.
WHY = {'The cycle': 'How a cooling machine works, and the readings that prove it.', 'Refrigerant work': 'Recover it, charge it, find the leak, and stay inside the rules.', 'Air': 'Move it, dry it and clean it.',
       'Controls': 'Read the wiring, find the open switch, test the motor.', 'Systems': 'Furnaces, boilers, chillers and walk-ins, one machine at a time.', 'The shop': 'Cut, join and braze, and keep the shop safe.'}


def lesson_tile(m, tone):
    slug = m['slug']
    big = next((p for p in lesson_pics(slug, wide=True) if (ROOT / p).exists()), '')
    return (m['title'], f'course/{slug}.html', m['goal'], img(lesson_pics(slug)) or blueprint(tone), {'meta': lesson_facts(m), 'attrs': f' data-m="{slug}" data-n="{steps(slug)}"' + (f' data-pic="{big}"' if big else '')})


COURSE = f'Free HVAC/R course: {len(MODULES)} lessons with practice'


def course_index():
    by, first = {m['slug']: m for m in MODULES}, MODULES[0]
    bays = ''.join(bay(name, WHY.get(name, ''), [lesson_tile(by[s], a) for s in slugs], (a, b), 'ol', f'<p class="tallies" data-group>{len(slugs)} lessons</p>') for name, slugs, a, b in GROUPS)
    whole = 'Each lesson is one machine. Walk around it, answer by working on it, and watch what happens.'
    mixed = 'Walk around a machine, answer by working on it, and watch what happens. Lessons marked 3D run on a live machine. The rest have a short reading, a calculator and questions.'
    start = f"""<div class="resume" data-resume><p class="k">Start here</p><h2>{escape(first['title'])}</h2><p class="what">{escape(first['goal'])}</p><p class="meta">{lesson_facts(first)}</p><a class="button" href="course/{first['slug']}.html" data-continue>Start the first lesson</a></div>"""
    pipe = '<div class="pipeRun" aria-hidden="true">' + ''.join(f'<i data-seg="{s}" style="--c:{a}"></i>' for _, slugs, a, _ in GROUPS for s in slugs) + '</div>'
    keep = f'<div class="keep">{pipe}<p><span data-count>{len(MODULES)} lessons</span>, about {FACTS["hours"]} hours in all. Your progress saves in this browser only. <a href="report.html">My record</a> has every try and score. You can save it or start over there.</p></div>'
    body = f"""<body class="hub choices lessons">
{bar('course.html')}
<main id="main">
{lead('HVAC/R lessons', whole if FACTS['three'] == len(MODULES) else mixed, img(lesson_pics(first['slug'], wide=True) + ['assets/garage.webp'], eager=True), f'<p class="realWarn">These lessons teach the thinking. They do not replace supervised shop time. {WARN}</p>' + start)}
<div class="wall piped">{keep}{bays}</div>
<section class="after"><h2>Behind the lessons</h2><p>These lessons cannot certify you. The <a href="library.html">library</a> lists the books and rules behind every one.</p><p><a class="button quiet" href="practice.html">Now practice</a></p></section>
</main>
{FOOT}
<script src="progress.js"></script>
</body>"""
    return page('course.html', COURSE + ' | Frostline', f'Learn refrigeration, charging, airflow, controls, motors, heat pumps, boilers, chillers and lab safety in {len(MODULES)} short lessons with calculators and quizzes.',
                ['site.css'], body, ['Course', 'LearningResource'], {'educationalLevel': 'Postsecondary', 'provider': {'@id': PERSON}, 'about': 'Heating, ventilation, air conditioning and refrigeration', 'teaches': list(STRANDS.values()),
                 'offers': {'@type': 'Offer', 'category': 'Free', 'price': '0', 'priceCurrency': 'USD'}, 'hasCourseInstance': {'@type': 'CourseInstance', 'courseMode': 'Online', 'courseWorkload': f'PT{sum(map(minutes, MODULES))}M'}, 'hasPart': [{'@type': 'LearningResource', 'name': m['title'], 'url': f'{BASE}course/{m["slug"]}.html'} for m in MODULES]})


def library():
    uses = {}
    for m in MODULES:
        for key, text in m['read']:
            if m not in uses.setdefault(key, []):
                uses[key].append(m)
    def used(key):
        rest = [m for m in MODULES if m not in uses.get(key, [])]
        if len(rest) < 3:   # Shorter to say what is missing.
            return 'every lesson' + (' except ' + ' and '.join(f'<a href="course/{m["slug"]}.html">{escape(m["title"])}</a>' for m in rest) if rest else '')
        return ', '.join(f'<a href="course/{m["slug"]}.html">{escape(m["title"])}</a>' for m in uses.get(key, []))
    def book(b, n):
        link = f' <a href="{b["href"]}">{b.get("linkText", "Publisher page")}</a>' if b.get('href') else ''
        mods = f'<p class="mods">Used in {used(b["id"])}</p>' if uses.get(b['id']) else ''
        note = f'<p class="note">{escape(b["note"])}</p>' if b.get('note') else ''
        return f'<li id="{b["id"]}"><span class="jacket j{n % 6}" aria-hidden="true"><b>{escape(b.get("spine", b["title"]))}</b></span><div><h3>{escape(b["title"])}</h3><p class="use">{escape(b["use"])}</p>{note}<p class="cite">{escape(b["cite"])}{link}</p>{mods}</div></li>'
    public = ''.join(f'<details{" open" if n == 0 else ""}><summary><h3>{g["group"]}</h3><span>{len(g["items"])}</span></summary><ul>' + ''.join(f'<li id="{i["id"]}"><a href="{i["href"]}">{escape(i["title"])}</a><span>{escape(i["use"])}</span></li>' for i in g['items']) + '</ul></details>' for n, g in enumerate(LIB['public']))
    total = sum(len(g['items']) for g in LIB['public'])
    asks = (('How do I do this job?', '#althouse', 'Start with the textbook, Modern Refrigeration and Air Conditioning.'), ('Why does it work?', '#kirkpatrick', 'Go to Kirkpatrick. It has the math behind the cycle.'),
            ('How is this big machine built?', '#ashrae12', 'Look up one piece of equipment at a time in the ASHRAE handbook.'), ('Is this legal?', '#rules', 'Skip the books and open the rule.'))
    body = f"""<body class="hub libr">
{bar('library.html')}
<main id="main">
<section class="libTop">
<h1>The library</h1>
<p class="say">Which book do you open first? It depends on the question.</p>
<ul class="asks">{''.join(f'<li><a href="{h}"><b>{q}</b><span>{say}</span></a></li>' for q, h, say in asks)}</ul>
</section>
<section class="libBooks" aria-labelledby="books">
<h2 id="books">The books</h2>
<p class="fine">They are under copyright, so they are cited here and not posted. Every lesson is written in original words. A college or public library can usually get you a copy.</p>
<ul class="books">{''.join(book(b, n) for n, b in enumerate(LIB['books']))}</ul>
</section>
<section class="libRules" aria-labelledby="rules">
<h2 id="rules">The rules and the numbers</h2>
<p class="fine">{total} public sources: federal rules, standards, data and field studies. <a href="sources.html">All sources</a> marks the ones we have read. The simulator also lists <a href="simulator.html#sources">the source for each of its {FACTS['simquestions']} exam questions</a>.</p>
<div class="find" hidden><label for="find">Find a source</label><input id="find" type="search" autocomplete="off" placeholder="leak repair, Legionella, 45 dBA"><output for="find" aria-live="polite"></output></div>
<div class="groups">{public}</div>
</section>
<section class="libBooks" aria-labelledby="own">
<h2 id="own">Coursework behind this site</h2>
<ul class="books">{''.join(book(b, n + 4) for n, b in enumerate(LIB['own']))}</ul>
</section>
</main>
{FOOT}
<script src="library.js"></script>
</body>"""
    return page('library.html', 'HVAC/R library: books, EPA and OSHA rules | Frostline', 'The textbooks, handbooks and current EPA, OSHA and ADA rules behind the Frostline HVAC course, with the lessons that use each one.', ['site.css'], body, 'CollectionPage')


PARK_KEYS = ('kitchen', 'hospital', 'cold', 'shop', 'mine')
def _park(kind):
    return [f'system/park/{k}.{kind}.js' for k in PARK_KEYS if (ROOT / f'system/park/{k}.{kind}.js').exists()]
def _inside():
    """Going inside a building: the shared part, then for each building its place, its rooms and last the file that joins them."""
    d, out = ROOT / 'system/inside', ['system/inside/core.js', 'system/inside/parts.js', 'system/inside/show.js']
    for k in ('data', 'hospital', 'mine'):
        if (d / f'{k}.js').exists():
            rooms = sorted(p.name for p in d.glob(f'{k}.*.js') if p.name != f'{k}.world.js')
            out += [f'system/inside/{n}' for n in (f'{k}.world.js', *rooms, f'{k}.js')]
    return out
SYSTEM_SCRIPTS = ['vendor/three.js', 'system/places.js', 'system/model.js', *_park('model'), 'system/content.js', 'system/lessons.js', 'system/kit.js', 'system/fx.js', 'system/buildings.js', *_park('view'), 'system/scene.js',
                  'rig/skin.js', 'rig/form.js', 'rig/post.js', 'rig/pace.js', 'rig/walk.js', *_inside(), 'system/deeper.data.js', 'system/deeper.js', 'system/system.js', 'system/tour.js']


# ---- Go deeper: the data center research, as a panel beside the 3D picture and as one page to print.
DEEPER = json.loads((ROOT / 'src/deeper/data-center.json').read_text(encoding='utf-8'))
KINDS = {'government': 'Government', 'law': 'The law itself', 'industry': 'Industry', 'research': 'Research group', 'news': 'News', 'standard': 'Standard', 'grid rules': 'Nonprofit that sets grid rules', 'preprint': 'Study, not peer reviewed yet', 'peer reviewed': 'Peer reviewed study'}


def long_date(d):
    y, m, day = map(int, d.split('-'))
    return f'{["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} {day}, {y}'


def deeper_data():
    """The panel reads its words from a script, so it also works from a folder with no server. Research notes on each source stay out of it."""
    keep = {**DEEPER, 'sources': {k: {f: v[f] for f in ('title', 'by', 'short', 'year', 'url', 'kind') if v.get(f)} for k, v in DEEPER['sources'].items()}}
    write('system/deeper.data.js', '/* Made by make_site.py from src/deeper/data-center.json. Edit that file, not this one. */\nwindow.DEEPER=' + json.dumps(keep, ensure_ascii=False, separators=(',', ':')) + ';\n')


def deeper_page():
    order, src = [], DEEPER['sources']
    def cite(keys):
        out = []
        for k in keys or []:
            if k not in order:
                order.append(k)
            out.append(f'<a href="#s{order.index(k) + 1}" title="{escape(src[k]["by"])}">{order.index(k) + 1}</a>')
        return f'<sup>{", ".join(out)}</sup>' if out else ''
    def points(items, cls=''):
        return f'<ul{cls}>' + ''.join(f'<li>{escape(x["t"])}{cite(x["c"])}</li>' for x in items) + '</ul>'
    # Stills from the walk through the building, each beside the chapter it belongs to: file, where the walk stands, what it shows.
    stills = {'who': ('hall', 'hall', 'The data hall: rows of cabinets full of computers, with power and data cables overhead.'),
              'water': ('yard', 'yard', 'The cooling yard: a row of cooling towers beside the building.'),
              'air': ('generator', 'generator', 'The backup generators, each in its own steel housing.'),
              'fire': ('battery', 'battery', 'The battery room: cabinets in rows with a clear path between them.'),
              'site': ('home', 'home', 'The building seen from the nearest home, 150 feet from the machines.')}
    def still(k):
        if k not in stills:
            return ''
        f, stop, says = stills[k]
        return f'<figure><a href="system.html#data?inside={stop}"><img src="assets/deeper/{f}.webp" width="1200" height="600" loading="lazy" alt="{escape(says)}"></a><figcaption>{escape(says)} A drawing from our walk, not a real place. Press it to stand there.</figcaption></figure>'
    def chapter(c):
        n = c['number']
        laws = ''.join(f'<li><b>{escape(x["place"])} <small>{x["year"]}</small></b> {escape(x["t"])}{cite(x["c"])} <em>{escape(x["status"][0].upper() + x["status"][1:])}.</em></li>' for x in c['law'])
        return f'''<section id="{c["key"]}">
<h2>{escape(c["title"])}</h2>
{still(c["key"])}<p class="worry">{escape(c["worry"])}</p>
<p class="fact"><b>{escape(n["v"])}{" " + escape(n["u"]) if n.get("u") else ""}</b> <span>{escape(n["t"])}{cite(n["c"])}</span></p>
<h3>The honest case for building</h3><p>{escape(c["case"])}{cite(c.get("caseC"))}</p>
<h3>What we know</h3>{points(c["science"])}
<h3>What a good one does</h3>{points(c["good"])}
<h3>Still a tradeoff</h3>{points(c["limits"])}
<h3>Laws so far</h3><ul class="laws">{laws}</ul>
</section>'''
    chapters = '\n'.join(chapter(c) for c in DEEPER['chapters'])
    asks = ''.join(f'<li>{escape(q)}</li>' for c in DEEPER['chapters'] for q in c['ask'])
    ticks = points(DEEPER['checklist'], ' class="boxes"')
    days = ''.join(f'<li{" class=ahead" if x.get("ahead") else ""}><b>{long_date(x["date"])}</b> <span>{escape(x["t"])}{cite(x["c"])}</span></li>' for x in DEEPER['nevada'])
    refs = ''.join(f'<li id="s{i + 1}"><a href="{escape(src[k]["url"])}">{escape(src[k]["title"])}</a>. {escape(src[k]["by"])}{", " + str(src[k]["year"]) if src[k].get("year") else ""}. <i>{KINDS.get(src[k]["kind"], "Source")}.</i></li>' for i, k in enumerate(order))
    body = f'''<body class="read">
{bar('system.html')}
<div class="frame solo"><main class="paper deep" id="main">
<h1>Can a data center be a good neighbor?</h1>
<p class="lede">Some are and some are not. Where it goes, how it is built, and who checks on it make the difference.</p>
<p class="long">{escape(DEEPER["intro"])}</p>
<p>{escape(DEEPER["local"])}</p>
<p class="checked">Facts as of {long_date(DEEPER["asof"])}.</p>
<p class="do"><a class="button" href="system.html">See one in 3D</a> <button type="button" class="button quiet" onclick="print()">Print everything</button> <button type="button" class="button quiet" onclick="var m=document.getElementById('main');m.classList.add('only');print();m.classList.remove('only')">Print the checklist and questions</button></p>
<nav aria-label="Questions"><ul class="toc">{"".join(f'<li><a href="#{c["key"]}">{escape(c["title"])}</a></li>' for c in DEEPER["chapters"])}<li><a href="#checklist">A checklist for the permit</a></li><li><a href="#ask">Questions for the hearing</a></li><li><a href="#nevada">What has happened in Nevada</a></li></ul></nav>
{chapters}
<section id="checklist"><h2>A checklist for the permit</h2><p>Each line has been asked for somewhere already. Your town can ask too.</p>{ticks}</section>
<section id="ask"><h2>Questions for the hearing</h2><ol>{asks}</ol></section>
<section id="nevada"><h2>What has happened in Nevada</h2><ul class="when">{days}</ul></section>
<section id="sources"><h2>Sources</h2><p>Each one is marked with who is speaking, because a company, a neighbor and a court do not see the same thing.</p><ol class="refs">{refs}</ol></section>
</main></div>
{FOOT}
</body>'''
    return page('data-center.html', 'Can a data center be a good neighbor? | Frostline', f'{len(DEEPER["chapters"])} questions neighbors ask about data centers, with the honest case for building, what the science says, what good designs do and the laws so far. Every claim is sourced.', ['site.css', 'system/deeper.css'], body, 'Article')


RIG_SCRIPTS = ['vendor/three.js', 'rig/skin.js', 'rig/form.js', 'rig/post.js', 'rig/pace.js', 'rig/stage.js', 'rig/hands.js', 'rig/parts.js', 'rig/cycle.js', 'rig/flow.js', 'rig/place.js']
RIG_GEAR = ['outdoor', 'indoor', 'tools', 'split', 'service', 'copper', 'torch', 'bench', 'jug', 'handtorch', 'lowchiller', 'flask', 'fridge', 'people']


def exam_scripts():
    """The practice exam: the 3D engine, the machines, the scenes, the questions, then the page. A machine that is not built yet is skipped."""
    gear = [f'rig/gear/{g}.js' for g in RIG_GEAR if (ROOT / f'rig/gear/{g}.js').exists()]
    scenes = ['exam/scenes.js'] + sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'exam').glob('scenes-*.js'))
    return RIG_SCRIPTS + gear + scenes + ['cite.js', 'exam/bank.js', 'exam/exam.js']


def exam_bank():
    """Check the questions and turn them into a script with the sources and skills they use, so the page also works from a file."""
    bank = json.loads(read('exam/bank.json'))
    topics = {(s['key'], t['key']) for s in bank['sections'] for t in s['topics']}
    seen, src, skills = set(), list(bank['test']['src']), {}
    for q in bank['questions']:
        assert q['id'] not in seen, 'Repeated question ' + q['id']
        seen.add(q['id'])
        assert len(q['a']) == 4 and len(q['not']) == 4 and 0 <= q['c'] < 4 and not q['not'][q['c']] and len(set(q['a'])) == 4, q['id']
        assert (q['section'], q['topic']) in topics and q['src'] and q['see'].get('say'), q['id']
        assert q.get('lesson') in {None, *(m['slug'] for m in MODULES)}, (q['id'], q.get('lesson'))
        q['skill'] = ASSIGN.get('exam/' + q['id'], q['skill'])
        k = SKILLS[known('skill', q['skill'], 'src/exam/bank.json, ' + q['id'])]
        skills[q['skill']] = {'strand': k['strand'], 'can': k['can']}
        src += q['src']
    used = {k: {**cited(known('source', k, 'src/exam/bank.json')), **{f: CITED[k][f] for f in ['opened'] if CITED[k].get(f)}} for k, *_ in src}
    # What is on the page already wins, the same as in extra/X.js.
    write('exam/bank.js', '/* Made by make_site.py from src/exam/. Do not edit. */\n' + f'window.Sources={{...{small(used)},...window.Sources}};\nwindow.Skills={{...{small(skills)},...window.Skills}};\nwindow.ExamBank={small(bank)};\n'.replace('</', '<\\/'))
    exam_more(bank)
    return bank


def exam_more(bank):
    """One more question for every question of the exam. `use` borrows a follow-up from a lesson, `new` holds the ones written for the exam. exam/exam.js fetches the file when somebody asks for the first one.
    In a lesson the machine stands next to the question. `ask` says a borrowed one in words that need no picture."""
    file, said, of, out, used, skills = 'src/exam/more.json', json.loads(read('exam/more.json')), {}, [], {}, {}
    steps_of = {f'{slug}#{step_slug(title)}': stop for slug, x in EXTRA.items() for title, stop in x.get('stops', {}).items()}
    asked = {}   # {place in a lesson: [the exam questions it follows]}
    for id, place in said['use'].items():
        asked.setdefault(place, []).append(id)
    list_ = []
    for place, ids in asked.items():
        step, _, n = place.partition('/')
        stop = steps_of.get(step) or sys.exit(f'{file}, {ids[0]}: there is no step "{step}" in src/extra/.')
        if not 0 < int(n) <= len(stop.get('more', [])):
            sys.exit(f'{file}, {ids[0]}: "{step}" has {len(stop.get("more", []))} follow-ups, not {n}.')
        slug, _, at = step.partition('#')
        go = (f'bench.html#{slug[6:]}/{at}' if slug.startswith('bench-') else f'course/{slug}.html#{at}') + '/deeper' if stop.get('deep') else ''
        list_.append((ids, {'skill': stop.get('skill'), **stop['more'][int(n) - 1], **({'q': said['ask'].pop(place)} if place in said.get('ask', {}) else {}), **({'go': go} if go else {})}))
    if said.get('ask'):
        sys.exit(f'{file}: "ask" names {", ".join(said["ask"])}, which no question borrows.')
    for ids, m in list_ + [(m['for'], {k: v for k, v in m.items() if k != 'for'}) for m in said['new']]:
        for id in ids:
            if id in of:
                sys.exit(f'{file}: {id} has two follow-ups. One is enough.')
            of[id] = len(out)
        k = SKILLS[known('skill', m['skill'], f'{file}, {ids[0]}')]
        skills[m['skill']] = {'strand': k['strand'], 'can': k['can']}
        for c in m['src']:
            used[known('source', c[0], f'{file}, {ids[0]}')] = cited(c[0])
        out.append(m)
    have, want = set(of), {q['id'] for q in bank['questions']}
    if have != want:
        sys.exit(f'{file}: ' + (f'no follow-up for {", ".join(sorted(want - have))}. ' if want - have else '') + (f'There is no question {", ".join(sorted(have - want))}.' if have - want else ''))
    write('exam/more.js', '/* Made by make_site.py from src/exam/more.json and the lessons. Do not edit. */\n' + f'window.Sources={{...{small(used)},...window.Sources}};\nwindow.Skills={{...{small(skills)},...window.Skills}};\nwindow.ExamMore={small({"of": of, "list": out})};\n'.replace('</', '<\\/'))


# ---------- the home page ----------
# One picture stands for each group of lessons.
FACE = {'The cycle': 'compressors', 'Refrigerant work': 'charging', 'Air': 'airflow', 'Controls': 'electricity', 'Systems': 'water-heater', 'The shop': 'tubing'}
MACHINE_SCRIPTS = ['vendor/three.js'] + [f'rig/{f}.js' for f in ('skin', 'form', 'post', 'pace', 'stage', 'parts', 'cycle', 'flow', 'gear/outdoor', 'gear/indoor', 'gear/split')]
# The data center design that passes, the same one the old home page linked to.
GOOD = 'climate=reno&grid=local&reject=dry&n=3&supply=64&liquid=true&site=town&wrap=true&quiet=true&wall=true&backup=batt&reuse=district&rain=true&solar=0&store=0&offsite=geo:9&it=1000'


def try_one(key):
    """One question from the exam bank, to answer on the home page. Every wrong answer gets its own reason."""
    q = next(q for q in data('src/exam/bank.json')['questions'] if q['id'] == key)
    picks = ''.join(f'<button type="button" value="{i}" data-say="{escape(q["why"] if i == q["c"] else q["not"][i])}">{escape(a)}</button>' for i, a in enumerate(q['a']))
    return f'data-c="{q["c"]}"><p class="from">From the Section 608 practice exam</p><h2 id="exam">{escape(q["q"])}</h2><div class="choices">{picks}</div><p class="why" aria-live="polite" hidden><b></b> <span></span></p><p class="acts"><a class="button" href="exam.html">Practice all {len(data("src/exam/bank.json")["questions"])} questions</a></p></div>'


def path():
    """The whole course at a glance: a picture and the lessons for each group."""
    by, out = {m['slug']: m for m in MODULES}, ''
    for name, slugs, a, b in GROUPS:
        links = ''.join(f'<li><a href="course/{s}.html" data-m="{s}" data-n="{steps(s)}">{escape(by[s]["title"])}</a></li>' for s in slugs)
        out += f'<section style="--from:{a};--to:{b}"><div class="pic">{img(lesson_pics(FACE[name])) or blueprint(a)}</div><h3><a href="course.html#{slugged(name)}">{escape(name)}</a></h3><ol>{links}</ol></section>'
    return out


def home_page():
    find = {(t['name']): t for d in DOORS.values() for b in d['bays'] for t in b.get('tiles', []) if there(t)}
    def pick(*names):
        return wall([(t['name'], t['href'], t['say'], img(t['pic']), {'attrs': f' data-p="{t["p"]}"' if 'p' in t else ''}) for t in (find[n] for n in names if n in find)])
    story = json.loads(fill(read('stories.json')))
    def told(k):
        return wall([(t['name'], t['href'], t['say'], img(t['pic'])) for t in story[k] if there(t)])
    pair = (('assets/play/data-passes.webp', 'The same site with dry coolers, a sound wall and batteries.'), ('assets/play/data-first.webp', 'A data center with its roof off. Cooling towers and diesel generators stand in the yard, next to homes.'))
    duo = ''.join(img([f]).replace('alt=""', f'alt="{say}"') for f, say in pair) + '<input type="range" min="0" max="100" value="58" step="1" aria-label="Slide between the first design and one that passes"><i class="cut" aria-hidden="true"></i>'
    if not all((ROOT / f).exists() for f, _ in pair):   # No pictures of the two designs yet: one picture, and nothing to slide.
        duo = img(['assets/home-data.webp'])
    put = {'MACHINE': ' '.join(MACHINE_SCRIPTS), 'STILL': '<picture>' + ('<source media="(max-width:560px)" srcset="assets/play/home-phone.webp">' if (ROOT / 'assets/play/home-phone.webp').exists() else '') + img(['assets/play/home-wide.webp', 'assets/garage.webp'], eager=True) + '</picture>', 'FIRST': MODULES[0]['slug'], 'PATH': path(), 'ONE': try_one('core-03'), 'EXAMPIC': img(['assets/play/bench.webp', 'assets/chiller.webp']),
           # On a phone the town has a picture of its own. city.js uses the same two.
           'TOWN': '<picture><source media="(max-width:760px)" srcset="assets/city-phone.webp">' + img(['assets/city.webp']).replace('alt=""', 'alt="The town at dusk from above. A trade school stands in the middle, with a library, a hospital, a data center, shops and houses around it. In the hills behind, a gold mine is cut open to show its tunnels."') + '</picture>',
           'SEGMENTS': ''.join(f'<i data-seg="{s}" style="--c:{a}"></i>' for _, slugs, a, _ in GROUPS for s in slugs), 'JOBS': pick('Recovery calls', 'Recovery and evacuation bench', 'Find the fault', '24 V controls'),
           'SAFETY': wall([(n, h, say, img([f'safety/{p}.webp'])) for n, h, say, p in (('OSHA 10', 'safety.html#con10', 'For construction or general industry. Every topic of the class.', 'con-falls'), ('OSHA 30', 'safety.html#con30', 'The longer course, for people who lead a crew.', 'con-steel'),
               ('My trade', 'safety.html#trade', 'HVAC, welding, electrical, labor, shop work or crew lead.', 'live-parts'), ('Practice test', 'safety-test.html', 'See right away if you were right, and why.', 'your-rights'))]),
           'DUO': duo, 'GOOD': escape(GOOD), 'STORIES': told('stories'), 'ALSO': told('also')}
    body = fill(re.sub(r'<!--([A-Z]+)-->', lambda m: put[m[1]], read('home.html'))).rstrip()
    # Links to the old one-page site (index.html#calls and others) go on to the simulator.
    hop = "<script>/^#(calls|inside|pt|controls|ai|guided|exam|author|sources)$/.test(location.hash)&&location.replace('simulator.html'+location.hash)</script>\n"
    return page('index.html', 'Frostline | Free HVAC/R training in 3D and EPA 608 practice', f'Learn heating, cooling and refrigeration on 3D machines you can open and run. {len(MODULES)} free lessons, EPA 608 practice, service calls and design tools. No account.',
                ['site.css', 'rig/rig.css', 'home.css'], f'<body class="hub home">\n{bar("index.html")}\n<main id="main">\n{body}\n</main>\n{FOOT}\n<script src="progress.js"></script>\n<script src="home.js"></script>\n</body>', head=hop)


def teachers():
    """The teacher page: four things to start, every lesson in one table, then the plans to print."""
    by = {m['slug']: m for m in MODULES}
    start = [('A 20 minute lesson plan', '#superheat-lesson', 'What does 52°F tell you? Superheat from a chart and two readings, with an exit ticket.', img(['assets/play/superheat.webp', 'assets/manifold.webp'])),
             ('A 50 minute lab design plan', '#lab-lesson', 'Who can’t use this lab? Find the barriers, name the rule behind each one, fix the room. Includes a rubric.', img(['assets/home-lab.webp'])),
             ('A 3D lesson for the projector', '#projector', 'Open the machine on the big screen and let the class decide what to do next.', img(['assets/play/compressors.webp', 'assets/garage.webp'])),
             ('The practice exam', 'exam.html', f'{FACTS["questions"]} questions for Core and Types I, II and III. Each answer shows why.', img(['assets/play/bench.webp', 'assets/chiller.webp']))]
    week = ''.join(f'<section style="--from:{a};--to:{b}"><h3>{escape(name)}</h3><ul>' + ''.join(
        f'<li><a href="course/{s}.html">{escape(by[s]["title"])}</a><p>{escape(by[s]["goal"])}</p><span class="t">{minutes(by[s])} min</span><span class="k{"" if steps(s) else " none"}">3D</span></li>' for s in slugs) + '</ul></section>' for name, slugs, a, b in GROUPS)
    words = ('No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten')
    asks = {len(m['quiz']) for m in MODULES}
    assert len(asks) == 1, 'The teacher page says how many questions each lesson ends with'
    put = {'ASKS': words[asks.pop()].lower(), 'START': wall(start), 'SHOT': img(['assets/play/compressors-wide.webp', 'assets/garage.webp']), 'SHEET': img(['assets/sheet-paper.webp']) or 'The lab sheets', 'WEEK': week, 'TASKS': words[len(TASKS)] if len(TASKS) < len(words) else str(len(TASKS))}
    body = fill(re.sub(r'<!--([A-Z]+)-->', lambda m: put[m[1]], read('instructor.html'))).rstrip()
    one = "<script>/* Print one plan by itself. */document.querySelectorAll('[data-print]').forEach(b=>{b.hidden=false;b.onclick=()=>{const s=b.closest('.sheet'),B=document.body.classList;s.classList.add('printing');B.add('one');addEventListener('afterprint',()=>{s.classList.remove('printing');B.remove('one')},{once:true});print()}})</script>"
    return page('instructor.html', 'For teachers: free HVAC/R lesson plans and 3D lessons | Frostline', f'{words[FACTS["plans"]]} ready HVAC/R lesson plans, {FACTS["three"]} lessons in 3D for the projector and a {FACTS["questions"]} question EPA 608 practice exam. Free, with no accounts. By Jarret A. Orcutt.',
                ['site.css', 'pages.css'], f'<body class="hub teach">\n{bar("instructor.html")}\n<main id="main">\n{body}\n</main>\n{FOOT}\n{one}\n</body>', 'WebPage', {'about': {'@id': PERSON}}, 'sim')


# ---------- the student's record: My record, the class page and the paper test ----------
def catalog():
    """Everything a record, a report or a teacher's list can be about, named the way record.js names it: kind/ref.
    Names, addresses and lengths are read from the things themselves. What has no file of its own is in src/catalog.json.
    t name, h address, g group, n how many questions or steps, m about how many minutes, a the answer (for teachers), r only in records, not on the list a teacher picks from."""
    fixed, things = data('src/catalog.json'), {}

    def add(key, name, href, group, **more):
        if '\\' in name:
            sys.exit(f'catalog(): the name of {key} still has a code in it: {name}')
        things[key] = {'t': name, 'h': href, 'g': group, **{k: v for k, v in more.items() if v}}

    def take(start):
        things.update({k: v for k, v in fixed.items() if k.startswith(start)})
    by = {m['slug']: m for m in MODULES}
    for name, slugs, *_ in GROUPS:
        for s in slugs:
            add(f'lesson/{s}', by[s]['title'], f'course/{s}.html', name, n=steps(s) or len(by[s]['quiz']), m=minutes(by[s]))
    for s in make_safety.ready:
        add(f'lesson/{s}', make_safety.LESSONS[s]['topic'], f'course/{s}.html', 'Safety Center', n=len(make_safety.named(s)[1]), m=make_safety.minutes(s))
    take('bench/')
    # Find the fault: a call number always hides the same fault, by the rule in faults/faults.js. One call for each fault, and the teacher sees which is which.
    faults = re.findall(r"^ (\w+):\{name:'([^']+)'", (ROOT / 'rig/cycle.js').read_text(encoding='utf-8'), re.M)
    hides = lambda n: faults[[2, 0, 3, 1, 5, 4, 6, 7][n - 101] if 100 < n < 109 else ((((n ^ n >> 7) * 0x45d9f3b) & 0xffffffff) >> 5) % len(faults)]
    take('fault/')
    for n in sorted(next(n for n in range(101, 9999) if hides(n) == f) for f in faults):
        add(f'fault/call-{n}', f'Service call {n}', f'faults.html?call={n}', 'Find the fault', m=10, a=hides(n)[1])
    for key, name in faults:
        add(f'fault/{key}', name, 'faults.html', 'Find the fault', r=1)
    # The calls are written in JavaScript, where an apostrophe can be a code. People read an apostrophe.
    said = lambda t: re.sub(r'\\u([0-9a-fA-F]{4})|\\(.)', lambda m: chr(int(m[1], 16)) if m[1] else m[2], t)
    names = {t['href'].split('#')[1]: t['name'] for b in DOORS['build']['bays'] for t in b.get('tiles', []) if re.fullmatch(r'system\.html#\w+', t['href'])} | {'data': 'Data center'}
    for file, at in [('system/content.js', None)] + [(f'system/park/{k}.view.js', k) for k in PARK_KEYS]:
        for m in re.finditer(r"^ (\w+):\{design|\{id:'(\w+)',T:-?\d+,say:'((?:[^'\\]|\\.)*)'", (ROOT / file).read_text(encoding='utf-8').split('CALLS={', 1)[-1], re.M):
            at = m[1] or at
            if m[2]:
                add(f'fault/system-{at}-{m[2]}', f'{names[at]}: {said(m[3])}', f'system.html#{at}?call={m[2]}', 'Calls in buildings', m=5)
    for i, name in enumerate(re.findall(r"^ \{name:'([^']+)',type:", (ROOT / 'training.js').read_text(encoding='utf-8'), re.M)):
        add(f'sim/job-{i + 1}', name, 'simulator.html#guided', 'Simulator', m=10)
    take('sim/')
    for k, c in LABS.items():
        if c.get('goals'):
            add(f'lab/{k}', c['title'], f'design.html#{k}', 'Lab design', m=int(re.match(r'\d+', c['time'])[0]))
    take('walk/')
    bank, asks, topics = data('src/exam/bank.json'), {}, {}
    for s in bank['sections']:
        short = s['title'].split(':')[0]
        mine = [q for q in bank['questions'] if q['section'] == s['key']]
        add(f'exam/{s["key"]}', s['title'], f'exam.html#section={s["key"]}', 'Practice exam', n=len(mine), m=len(mine))
        for t in s['topics']:
            here = [q for q in mine if q['topic'] == t['key']]
            if here:
                add(f'exam/{s["key"]}.{t["key"]}', t['title'], f'exam.html#topic={s["key"]}.{t["key"]}', 'Practice exam', n=len(here), m=len(here), s=short)
                learn = [q['lesson'] for q in here if q.get('lesson')]
                topics[f'{s["key"]}.{t["key"]}'] = {'t': t['title'], 's': short, 'l': max(set(learn), key=lambda x: (learn.count(x), x)) if learn else ''}
        asks |= {q['id']: [q['q'], f'{q["section"]}.{q["topic"]}', ASSIGN.get('exam/' + q['id']) or q.get('skill', ''), q.get('lesson') or ''] for q in mine}
    add('exam/misses', 'The ones you missed', 'exam.html#misses', 'Practice exam', r=1)
    each, types = bank['test']['perSection'], [(s['key'], s['title'].split(':')[0]) for s in bank['sections'][1:]]
    for key, name in types:
        add(f'mock/core+{key}', f'Core and {name}', f'exam.html#mock=core+{key}', 'Mock exam', n=2 * each, m=2 * each)
    add('mock/' + '+'.join(s['key'] for s in bank['sections']), 'All four sections (Universal)', 'exam.html#mock=' + '+'.join(s['key'] for s in bank['sections']), 'Mock exam', n=4 * each, m=4 * each)
    # Which steps teach a skill, so a weak one can point at the lesson that fixes it.
    teach, order = {}, {k.split('/', 1)[1]: i for i, k in enumerate(things) if k.startswith(('lesson/', 'bench/'))}
    steps_of = {f'{slug}/{step_id(title)}': stop['skill'] for slug, x in EXTRA.items() for title, stop in x.get('stops', {}).items() if stop.get('skill')}
    steps_of |= {k: v for k, v in ASSIGN.items() if re.fullmatch(r'[\w-]+/(?!check-\d+$)[\w-]+', k) and k.split('/')[0] in order}
    for id, key in sorted(steps_of.items(), key=lambda x: order.get(x[0].split('/')[0], 999)):   # the lesson that comes first in the course comes first here
        at, step = id.split('/')
        teach.setdefault(key, []).append([('bench/' if at.startswith('bench') else 'lesson/') + at, step])
    TEACH.update(teach)
    small = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    write('catalog.data.js', '/* Made by make_site.py: everything a record can be about. The words are in make_site.py, catalog(). Do not edit this one. */\n'
          + f'window.Catalog={small(things)};\nwindow.Topics={small(topics)};\nwindow.Asks={small(asks)};\nwindow.Teach={small(teach)};\n')
    if (ROOT / 'lti').is_dir():
        write('lti/catalog.json', small({k: v for k, v in things.items() if not v.get('r')}) + '\n')   # what a teacher can pick inside Canvas, Moodle and the others
    return things


def schools():
    """The page for a dean, an IT office or a funder: three ways to use it, what IT asks and where it runs. Its button prints it on one sheet."""
    said = {'COURSE': 'A course in Moodle, with its weeks down the left side. The lesson fills the page: an outdoor unit with glass covers, and the answer marked right.',
            'LINK': 'The class page shows one link for the students, a button to copy it and a code to scan.',
            'CLASS': 'The class page: 8 students, 4 of them finished the list, 78 percent right the first time, and 5 need help.',
            'GRADES': 'A grade book in Moodle. Four made-up students, with their scores for two lessons and the class average.'}
    put = {k: img([f'assets/school-{k.lower()}.webp'], k == 'COURSE').replace('alt=""', f'alt="{say}"') for k, say in said.items()} | {'BASE': BASE, 'LINKEDIN': LINKEDIN}
    body = fill(re.sub(r'<!--([A-Z]+)-->', lambda m: put[m[1]], read('schools.html'))).rstrip()
    code = "<script>/* The code to scan, and the button that prints. */document.querySelectorAll('[data-code]').forEach(b=>{b.innerHTML=QR.svg(b.dataset.code,'A code that opens the five-minute demo');b.parentNode.hidden=false});document.querySelectorAll('[data-paper]').forEach(b=>{b.hidden=false;b.onclick=()=>print()})</script>"
    return page('schools.html', 'Frostline for schools: free HVAC/R practice for your program', f'{FACTS["lessons"]} HVAC/R lessons in 3D and EPA 608 practice, free for any school. How scores reach your grade book, what your IT office will ask, and where it runs.',
                ['site.css', 'pages.css', 'schools.css'], f'<body class="hub teach sch">\n{bar("schools.html")}\n<main id="main">\n{body}\n</main>\n{FOOT}\n<script src="qr.js"></script>\n{code}\n</body>', 'WebPage',
                {'about': {'@id': PERSON}, 'audience': {'@type': 'EducationalAudience', 'educationalRole': 'administrator'}})


def tour():
    """The five-minute tour (demo.js). Its nine stops stand on the page as a list with pictures, for anyone without JavaScript, on paper and for a search engine."""
    body = fill(read('demo.html')).replace('{sources}', f'{make_lists.count(sys.modules[__name__]):,}').replace('<!--TOWN-->', img(['assets/city.webp'], True))
    body = re.sub(r'(<li data-stop="[^"]+" data-place="[^"]+") data-pic="([^"]+)">', lambda m: f'{m[1]}><div class="pic">{img([f"assets/{m[2]}.webp"])}</div>', body)
    return page('demo.html', 'See Frostline in five minutes | A tour of the free HVAC training site', 'Nine stops on the real site: a 3D lesson, the recovery bench, a service call, a gold mine, the EPA 608 practice exam and the teacher’s page. Free, no account.',
                ['site.css', 'demo.css'], f'<body class="hub tourPg">\n{bar("demo.html")}\n{body.rstrip()}\n{FOOT}\n<script src="city.js"></script>\n<script src="demo.js"></script>\n</body>')


def build():
    extra_data()
    urls = []
    things = catalog()
    learn = {'educationalLevel': 'Postsecondary', 'applicationCategory': 'EducationalApplication', 'softwareVersion': VERSION, 'operatingSystem': 'Any', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
    urls.append(page('simulator.html', 'Frostline 608 | HVAC Simulator & EPA 608 Practice by Jarret Orcutt', 'Practice EPA Section 608 service calls, explore a 3D cooling cycle and diagnose HVAC controls in a free lab by Jarret Orcutt, EPA 608 Universal certified technician.',
                     ['lab.css', 'service.css', 'showcase.css', 'opening.css'], fill(read('simulator.html')).replace('<!--BAR-->', bar('simulator.html', '<button data-front="sound" class="homeSound soundBtn" aria-label="Toggle sound"><i data-icon="sound"></i></button>', None)), ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['Refrigeration cycle', 'Superheat and subcooling', 'HVAC control circuits', 'EPA Section 608 refrigerant recovery'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}, 'sim'))
    urls.append(page('bench.html', 'Recovery and evacuation bench | Hook it up in 3D | Frostline', 'Recover the refrigerant, pull a vacuum and prove the system is tight, in 3D with your own hands. The gauges answer like real ones. Free, no account.',
                     ['site.css', 'rig/rig.css', 'rig/play.css', 'bench/bench.css'] + deeper_styles(*[s for s in EXTRA if s.startswith('bench-')]), f'<body class="benchPage">\n{bar("bench.html")}\n{read("bench.html").rstrip().replace("<!--DEEPER-->", flat_bench())}\n{FOOT}\n' + ''.join(f'<script src="{s}"></script>\n' for s in BENCH_SCRIPTS) + '</body>', ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['Refrigerant recovery', 'Evacuation', 'Standing vacuum test', 'Charging by weight']}, 'home'))
    urls.append(page('faults.html', 'Find the fault | Free HVAC troubleshooting practice in 3D | Frostline', 'One air conditioner, one hidden fault. Choose your checks, read the gauges, name the problem and pick the repair. Eight faults, each with its Section 608 rule. Free, no account.',
                     ['site.css', 'rig/rig.css', 'rig/play.css', 'faults/faults.css'], f'<body class="faultsPage">\n{bar("faults.html")}\n{read("faults.html").rstrip()}\n{FOOT}\n' + ''.join(f'<script src="{s}"></script>\n' for s in FAULT_SCRIPTS) + '</body>', ['WebApplication', 'LearningResource'], {'educationalLevel': 'Postsecondary', 'applicationCategory': 'EducationalApplication', 'learningResourceType': 'Interactive simulation'}))
    urls.append(page('system.html', 'Design the System | Houses to hospitals, HVAC in 3D | Frostline', 'Open up a house, school, data center, hospital, kitchen, cold storage, shop and a Nevada gold mine in 3D. Pick the equipment, test your design and fix what breaks. Free, no account.',
                     ['site.css', 'system/system.css', 'system/tour.css', 'system/inside.css', 'system/deeper.css'], f'<body class="sys">\n{bar("system.html")}\n{read("system.html").rstrip()}\n' + ''.join(f'<script src="{s}"></script>\n' for s in SYSTEM_SCRIPTS) + '</body>', ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['HVAC system design', 'Heat loads', 'Duct sizing', 'Heat pumps and furnaces', 'Chilled water plants and cooling towers', 'Data center cooling'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}, 'system'))
    urls.append(page('design.html', 'Lab Design Studio | Plan a safe, accessible HVAC lab | Frostline', 'Drag benches, hoods and eyewashes into a real floor plan, check it against ' + str(FACTS['labrules']) + ' OSHA, ADA and lab design rules, then walk through it in 3D. Free, no account.',
                     ['rig/rig.css', 'studio/studio.css'], fill(read('design.html')).replace('<!--SOUND-->', SOUND).replace('<!--BAR-->', bar('design.html', main=None, dock=True)), ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['Laboratory design', 'OSHA brazing and egress rules', 'ADA accessibility', 'Instructional facility planning'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}))
    deeper_data()
    urls.append(deeper_page())

    bank = exam_bank()
    count = len(bank['questions'])
    urls.append(page('exam.html', 'EPA 608 practice exam, every answer shown in 3D | Frostline', f'{count} free EPA 608 practice questions. Answer one and the machine shows you why. Core, Type I, Type II and Type III, mock exams, sources, no account.',
                     ['site.css', 'cite.css', 'rig/rig.css', 'exam/exam.css'], f'<body class="exam">\n{bar("exam.html")}\n{read("exam.html").rstrip()}\n' + ''.join(f'<script src="{s}"></script>\n' for s in exam_scripts()) + '</body>', ['WebApplication', 'Quiz'],
                     {**learn, 'about': 'EPA Section 608 technician certification', 'teaches': ['EPA Section 608 test topics', 'Refrigerant recovery', 'Ozone depletion', 'Leak repair rules', 'Low-pressure chillers'], 'learningResourceType': 'Practice exam', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}, 'sim'))
    # The student's record and the two pages teachers use with it. Everything on them happens in the browser. My record is personal, so search engines skip it.
    scripts = lambda *names: ''.join(f'<script src="{n}"></script>\n' for n in names)
    page('report.html', 'My record | Frostline', 'Every lesson, test and service call you did, with the date and the score. What to study next, a file to keep, and a score report to print. It stays in your browser.',
         ['site.css', 'report.css'], f'<body class="hub recPage">\n{bar("report.html")}\n{read("report.html").rstrip()}\n{FOOT}\n{scripts("catalog.data.js", "skills.data.js", "tally.js", "report.js")}</body>', index=False)
    urls.append(page('class.html', 'Class page for HVAC teachers: assign work, read scores | Frostline', 'Pick lessons, bench jobs, service calls and tests. Send students one link, or put the work in Canvas or Moodle. See who is done and who needs help.',
         ['site.css', 'report.css', 'class.css'], f'<body class="hub clsPage">\n{bar("class.html")}\n{read("class.html").rstrip()}\n{FOOT}\n{scripts("catalog.data.js", "skills.data.js", "tally.js", "qr.js", "report.js", "class.js")}</body>', 'WebApplication', {'applicationCategory': 'EducationalApplication', 'operatingSystem': 'Any', 'isAccessibleForFree': True}))
    urls.append(page('paper.html', 'Print an EPA 608 practice test with an answer key | Frostline', 'A free paper test for EPA Section 608. Pick Core, Type I, II or III and 10 or 25 questions a section. It prints with an answer sheet and a key with the reason and source for each answer.',
         ['site.css', 'report.css', 'paper.css'], f'<body class="hub papPage">\n{bar("paper.html")}\n{read("paper.html").rstrip()}\n{FOOT}\n{scripts("tally.js", "report.js", "exam/bank.js", "paper.js")}</body>', ['WebApplication', 'Quiz'],
         {'applicationCategory': 'EducationalApplication', 'operatingSystem': 'Any', 'learningResourceType': 'Practice exam', 'isAccessibleForFree': True}))
    urls.append(make_sheets.sheets_page(sys.modules[__name__]))
    urls.append(schools())
    urls.append(tour())
    urls.append(course_index())
    urls += course_pages()
    urls += make_safety.build(sys.modules[__name__])
    urls.append(library())
    urls.append(make_lists.sources_page(sys.modules[__name__]))
    urls.append(make_lists.skills_page(sys.modules[__name__], things))
    urls.append(teachers())
    urls += [door_page(k) for k in DOORS]
    urls.append(menu(things))
    urls.insert(0, home_page())
    # The old lessons page now lives in the course.
    page('lessons.html', 'The lessons moved | Frostline', f'The Frostline lessons are now a {len(MODULES)}-module course.', ['site.css'],
         f'<body class="read">\n{bar("course.html")}\n<div class="frame solo"><main class="paper" id="main"><h1>The lessons moved</h1><p class="lede">They are now a {len(MODULES)}-module course.</p><div class="do"><a class="button" href="course.html">Open the course</a></div></main></div>\n{FOOT}\n</body>', index=False,
         head=f'<link rel="canonical" href="{BASE}course.html">\n<meta http-equiv="refresh" content="2;url=course.html">\n')
    # GitHub Pages serves this page at any depth, for example /frostline608/course/old.html. Relative links stay
    # relative; on the published site a <base> points them back at the site root, wherever the visitor landed.
    home = urlsplit(BASE).path
    page('404.html', 'Page not found | Frostline', 'That page is not here.', ['site.css'],
         f'<body class="read">\n{bar("")}\n<div class="frame solo"><main class="paper" id="main"><h1>That page is not here.</h1><p class="lede">The link may be old, or the page may have moved.</p>'
         '<p>Try the <a href="{up}index.html">home page</a>, the <a href="{up}simulator.html">simulator</a>, <a href="{up}system.html">Design the System</a>, the <a href="{up}design.html">Lab Design Studio</a>, the <a href="{up}course.html">course</a> or the <a href="{up}library.html">library</a>.</p>'
         f'<div class="do"><a class="button" href="{{up}}index.html">Go to the home page</a></div></main></div>\n{FOOT}\n</body>', index=False,
         first=f"<script>location.pathname.indexOf('{home}')===0&&document.write('<base href=\"{home}\">')</script>\n")
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
    print(f'Built {len(urls) + 2} pages.')
    size = make_index.write_index(sys.modules[__name__])   # last, so the search knows every page there is
    print(f"The search knows {size['hits']:,} things, in {size['bytes'] // 1000} KB.")


if __name__ == '__main__':
    before = set(ROOT.glob('*.html'))
    build()
    if set(ROOT.glob('*.html')) - before:   # A new page: every footer can link to it now, so build once more.
        subprocess.run([sys.executable, __file__], check=True)
