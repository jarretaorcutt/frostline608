"""Build every Frostline page from src/. Run: python make_site.py   (Python 3.9+, no packages)

Edit the files in src/, never the .html files at the top level or in course/. They are overwritten.
"""
from html import escape
from urllib.parse import urlsplit
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
BASE = 'https://jarretaorcutt.github.io/frostline608/'
PERSON = BASE + 'instructor.html#jarret-orcutt'
VERSION = '3.1'

NAV = [('simulator.html', 'Simulator'), ('system.html', 'System design'), ('design.html', 'Lab design'), ('course.html', 'Course'), ('library.html', 'Library'), ('instructor.html', 'Instructor')]
SHORT, LONG = ' design', '<span> design</span>'   # Phones show only the first word.
GROUPS = [
    ('The cycle', ['heat', 'cycle', 'superheat', 'compressors'], '#ff8f78', '#ffaa69'),
    ('Refrigerant work', ['refrigerants', 'recovery', 'charging', 'vehicles'], '#ffaa69', '#ffc759'),
    ('Air', ['airflow', 'moist-air', 'filters'], '#ffc759', '#e9dfa8'),
    ('Controls', ['electricity', 'schematics', 'motors'], '#e9dfa8', '#b9eaf8'),
    ('Systems', ['heating', 'boilers', 'loads', 'chillers', 'evaporative', 'walk-ins'], '#b9eaf8', '#55eafa'),
    ('The shop', ['tubing', 'lab-safety'], '#55eafa', '#2a9fc0'),
]


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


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


def graph(kind, url, title, desc, image, extra):
    page = {'@type': kind, '@id': url + ('' if url.endswith('/') else '#page'), 'url': url, 'name': title, 'description': desc,
            'isPartOf': {'@id': BASE + '#site'}, 'inLanguage': 'en-US', 'author': {'@id': PERSON}, 'image': image, 'isAccessibleForFree': True, **extra}
    if '#' not in page['@id']:
        page['@id'] += '#page'
    return {'@context': 'https://schema.org', '@graph': [
        {'@id': PERSON, '@type': 'Person', 'name': 'Jarret A. Orcutt', 'alternateName': 'Jarret Orcutt', 'url': BASE + 'instructor.html',
         'hasCredential': {'@type': 'EducationalOccupationalCredential', 'name': 'EPA Section 608 Universal Technician Certification', 'credentialCategory': 'Certification', 'recognizedBy': {'@type': 'Organization', 'name': 'ESCO Institute'}}},
        {'@type': 'WebSite', '@id': BASE + '#site', 'url': BASE, 'name': 'Frostline', 'inLanguage': 'en-US', 'creator': {'@id': PERSON}}, page]}


CARDS = {'home': ('icons/share-home.jpg', 'A compact HVAC/R training lab drawn in 3D'), 'system': ('icons/share-system.jpg', 'A school opened up to show its classrooms, ducts, pipes, chillers and cooling towers'), 'sim': ('icons/share-card.jpg', 'Frostline 608 with an air conditioning condenser in the training bay')}


def page(path, title, desc, css, body, kind='WebPage', extra=None, card='home', tail='', index=True, head='', first=''):
    """One complete document. Bodies use {up} for the path back to the site root."""
    up = '../' * path.count('/')
    url = BASE + ('' if path == 'index.html' else path)
    image, alt = CARDS[card]
    t, d, a = escape(title), escape(desc), escape(alt)
    links = ''.join(f'<link rel="stylesheet" href="{up}{c}">\n' for c in css)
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
<meta name="robots" content="{'index,follow,max-image-preview:large,max-snippet:-1' if index else 'noindex,follow'}">
<meta name="theme-color" content="#080e14">
<link rel="icon" href="{up}assets/mark.svg" type="image/svg+xml">
<link rel="icon" href="{up}icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{up}icons/apple-touch-icon.png">
<link rel="manifest" href="{up}manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Frostline">
{share}{head}{links}</head>
{(body.rstrip()[:-7] + '<script src="{up}sound.js"></script>\n</body>' if body.rstrip().endswith('</body>') else body).replace('{up}', up).rstrip()}
{tail.replace('{up}', up)}</html>
''')
    return url


SOUND = '<button type="button" class="soundBtn" data-sound hidden aria-pressed="true" aria-label="Sound" title="Sound"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="x" d="M16 9l5 6m0-6l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>'


def bar(current):
    items = ''.join(f'<a href="{{up}}{h}"{" aria-current=page" if h == current else ""}>{n.replace(SHORT, LONG)}</a>' for h, n in NAV)
    return f'<a class="skip" href="#main">Skip to the page</a><header class="bar"><a class="logo" href="{{up}}index.html"><img src="{{up}}assets/mark.svg" alt="" width="30" height="30">FROSTLINE</a><nav aria-label="Frostline">{items}</nav>{SOUND}</header>'


FOOT = '''<footer class="siteFoot"><p>Frostline is an independent teaching project by <a href="{up}instructor.html">Jarret A. Orcutt</a>, EPA Section 608 Universal certified technician. It was built with AI-assisted development. The code is free to use, change and share under the <a href="https://github.com/jarretaorcutt/frostline608/blob/main/LICENSE">MIT License</a>.</p>
<p>It does not issue credentials, and no agency, college or publisher endorses it. Simulated readings are for practice. On a real job, follow the equipment’s own documents, your instructor and your local code.</p></footer>'''


def rail(current=None):
    items = ''.join(f'<li><a href="{{up}}course/{m["slug"]}.html" data-m="{m["slug"]}"{" aria-current=page" if m["slug"] == current else ""}>{escape(m["title"])}</a></li>' for m in MODULES)
    return f'<details class="rail" open><summary>Course<span class="count" data-count>{len(MODULES)} modules</span></summary><ol>{items}</ol></details>'


def source_line(key, text):
    s = SOURCES[key]
    href = s.get('href') or f'{{up}}library.html#{key}'
    text = text if 'cite' in s else s['use'].rstrip('.')   # A rule explains itself the same way everywhere.
    return f'<li><a href="{href}">{escape(s.get("short") or s["title"])}</a>. {escape(text)}.</li>'


def built(slug):
    t = TASKS.get(slug)
    if not t:
        return ''
    where = f'{{up}}system.html#{t["at"]}?lesson={slug}'
    return (f'<section class="built"><img src="{{up}}assets/system-{t["at"]}.webp" width="1400" height="900" alt="" loading="lazy"><div><h2>{escape(t["title"])}</h2>'
            f'<p>{escape(t["say"])}</p><a class="button" href="{where}">{PLACES[t["at"]]}</a></div></section>\n')


def course_pages():
    n = len(MODULES)
    for i, m in enumerate(MODULES):
        labs = ''.join(f'<a class="button{"" if k == "lab" else " quiet"}" href="{{up}}{m[k][0]}">{escape(m[k][1])}</a>' for k in ('lab', 'lab2') if k in m)
        checks = ''.join(f'<fieldset data-c="{q["c"]}"><legend>{escape(q["q"])}</legend><div class="choices">' + ''.join(f'<button type="button" value="{k}">{escape(a)}</button>' for k, a in enumerate(q['a'])) + f'</div><p class="why" aria-live="polite" hidden>{escape(q["why"])}</p></fieldset>' for q in m['quiz'])
        back = MODULES[i - 1] if i else None
        on = MODULES[i + 1] if i + 1 < n else None
        turns = (f'<a href="{back["slug"]}.html"><span>Previous</span>{escape(back["title"])}</a>' if back else '<a href="{up}course.html"><span>Back to</span>All modules</a>') + (f'<a href="{on["slug"]}.html"><span>Next</span>{escape(on["title"])}</a>' if on else '<a href="{up}course.html"><span>Finished?</span>See your progress</a>')
        nxt = (f'<p class="next" data-next hidden><a class="button" href="{on["slug"]}.html">Next module: {escape(on["title"])} <span aria-hidden="true">→</span></a></p>' if on
               else '<p class="next" data-next hidden><a class="button" href="{up}course.html">See your progress <span aria-hidden="true">→</span></a></p>')
        body = f'''<body class="read">
{bar('course.html')}
<div class="frame">
<aside>{rail(m['slug'])}</aside>
<main class="paper" id="main">
<p class="where">Module {i + 1} of {n}</p>
<h1>{escape(m['title'])}</h1>
<p class="goal"><b>When you finish, you can:</b> {escape(m['goal'][0].lower() + m['goal'][1:])}</p>
{m['body'].replace('<table>', '<div class="tbl" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>').replace('</table>', '</table></div>')}
<div class="do">{labs}</div>
{built(m['slug'])}<section class="quiz" data-quiz="{m['slug']}"><h2>Check yourself</h2><noscript><p>The answer check needs JavaScript.</p></noscript>{checks}<p class="tally" aria-live="polite"></p>{nxt}</section>
<section class="more"><h2>Read more</h2><ul>{''.join(source_line(*r) for r in m['read'])}</ul></section>
<nav class="turns" aria-label="Modules">{turns}</nav>
</main>
</div>
{FOOT}
<script src="{{up}}course/course.js"></script>
</body>'''
        yield page(f'course/{m["slug"]}.html', f'{m["title"]} | Frostline HVAC course', m['goal'], ['site.css'], body, ['WebPage', 'LearningResource'],
                   {'educationalLevel': 'Postsecondary', 'teaches': m['title'], 'learningResourceType': 'Lesson', 'position': i + 1})


def course_index():
    by = {m['slug']: m for m in MODULES}
    rows = ''.join(f'<section style="--from:{a};--to:{b}"><h2>{name}</h2><ol>' + ''.join(f'<li><a href="course/{s}.html" data-m="{s}"><b>{escape(by[s]["title"])}</b><span>{escape(by[s]["goal"])}</span></a></li>' for s in slugs) + '</ol></section>' for name, slugs, a, b in GROUPS)
    body = f'''<body class="read">
{bar('course.html')}
<div class="frame solo"><main class="paper" id="main">
<h1>HVAC/R course</h1>
<p class="lede">Start with one observation. Predict the next reading, test it, then explain what changed.</p>
<p>The modules follow the heat, from a melting ice cube to a 200-ton chiller, and end in the shop. Each takes about 15 minutes. You read a little, work a problem with your own numbers, then answer three questions.</p>
<div class="do"><a class="button" href="course/{MODULES[0]['slug']}.html" data-continue>Start the course</a></div>
<p class="where" style="margin-top:26px"><span data-count>{len(MODULES)} modules</span>. Progress saves in this browser only. <button type="button" data-wipe hidden style="font:inherit;background:none;border:0;padding:0;color:#00687a;text-decoration:underline;cursor:pointer">Clear it</button></p>
<div class="stations">{rows}</div>
<section class="more"><h2>Before real equipment</h2><p>This course teaches the thinking. It cannot certify you, and it does not replace supervised shop time. The <a href="library.html">library</a> lists the books and rules behind every module.</p></section>
</main></div>
{FOOT}
<script src="course/course.js"></script>
</body>'''
    return page('course.html', f'Free HVAC/R course: {len(MODULES)} modules with practice | Frostline', f'Learn refrigeration, charging, airflow, controls, motors, heat pumps, boilers, chillers and lab safety in {len(MODULES)} short modules with calculators and quizzes.',
                ['site.css'], body, 'Course', {'educationalLevel': 'Postsecondary', 'provider': {'@id': PERSON}, 'hasPart': [{'@type': 'LearningResource', 'name': m['title'], 'url': f'{BASE}course/{m["slug"]}.html'} for m in MODULES]})


def library():
    uses = {}
    for m in MODULES:
        for key, text in m['read']:
            if m not in uses.setdefault(key, []):
                uses[key].append(m)
    def used(key):
        rest = [m for m in MODULES if m not in uses.get(key, [])]
        if len(rest) < 3:   # Shorter to say what is missing.
            return 'every module' + (' except ' + ' and '.join(f'<a href="course/{m["slug"]}.html">{escape(m["title"])}</a>' for m in rest) if rest else '')
        return ', '.join(f'<a href="course/{m["slug"]}.html">{escape(m["title"])}</a>' for m in uses.get(key, []))
    def book(b):
        link = f' <a href="{b["href"]}">{b.get("linkText", "Publisher page")}</a>' if b.get('href') else ''
        mods = f'<p class="mods">Used in {used(b["id"])}</p>' if uses.get(b['id']) else ''
        return f'<li id="{b["id"]}"><div><h3>{escape(b["title"])}</h3><p class="cite">{escape(b["cite"])}{link}</p>{mods}</div><div class="use"><p>{escape(b["use"])}</p>' + (f'<p class="cite">{escape(b["note"])}</p>' if b.get('note') else '') + '</div></li>'
    public = ''.join(f'<h2>{g["group"]}</h2><ul class="sources">' + ''.join(f'<li id="{i["id"]}"><a href="{i["href"]}">{escape(i["title"])}</a><span>{escape(i["use"])}</span></li>' for i in g['items']) + '</ul>' for g in LIB['public'])
    body = f'''<body class="read">
{bar('library.html')}
<div class="frame solo"><main class="paper" id="main">
<h1>The library</h1>
<p class="lede">Which book do you open first? It depends on the question.</p>
<p>For “how do I do this job,” start with the textbook. For “why does it work,” go to Kirkpatrick. For one piece of commercial equipment, go to the ASHRAE handbook. For “is this legal,” skip the books and open the rule.</p>
<p class="checked">The books are under copyright, so they are cited here and not posted. Every lesson is written in original words. A college or public library can usually get you a copy.</p>
<h2>Books</h2>
<ul class="shelf">{''.join(book(b) for b in LIB['books'])}</ul>
{public}
<p class="checked" style="margin-top:1.4em">All rule links were checked in December 2026. The simulator also lists <a href="simulator.html#sources">the source for each of its 32 exam questions</a>.</p>
<h2>Coursework behind this site</h2>
<ul class="shelf">{''.join(book(b) for b in LIB['own'])}</ul>
</main></div>
{FOOT}
</body>'''
    return page('library.html', 'HVAC/R library: books, EPA and OSHA rules | Frostline', 'The textbooks, handbooks and current EPA, OSHA and ADA rules behind the Frostline HVAC course, with the modules that use each one.', ['site.css'], body, 'CollectionPage')


PARK_KEYS = ('kitchen', 'hospital', 'cold', 'shop', 'mine')
def _park(kind):
    return [f'system/park/{k}.{kind}.js' for k in PARK_KEYS if (ROOT / f'system/park/{k}.{kind}.js').exists()]
SYSTEM_SCRIPTS = ['vendor/three.js', 'system/places.js', 'system/model.js', *_park('model'), 'system/content.js', 'system/lessons.js', 'system/kit.js', 'system/fx.js', 'system/buildings.js', *_park('view'), 'system/scene.js', 'system/system.js', 'system/tour.js']


def hours():
    """The course page says each module takes about 15 minutes."""
    whole, half = divmod(len(MODULES) * 15 * 2 // 60, 2)   # rounded down to the half hour
    return f'{whole}{"½" if half else ""}'


def build():
    urls = []
    by = {m['slug']: m for m in MODULES}
    run = ''.join(f'<section><h3>{name}</h3><ol>' + ''.join(f'<li><a href="course/{s}.html" data-m="{s}">{escape(by[s]["title"])}</a></li>' for s in slugs) + '</ol></section>' for name, slugs, *_ in GROUPS)
    # Links to the old one-page site (index.html#calls and others) go on to the simulator.
    hop = "<script>/^#(calls|inside|pt|controls|ai|guided|exam|author|sources)$/.test(location.hash)&&location.replace('simulator.html'+location.hash)</script>\n"
    urls.append(page('index.html', 'Frostline | Design a data center you could live next to. Free HVAC training', f'Design a quiet, net-zero data center in 3D, practice EPA 608 service calls in a free HVAC simulator, and learn the trade in {len(MODULES)} short modules.',
                     ['site.css', 'showcase.css'], f'<body class="hub">\n{bar("index.html")}\n<main id="main">\n{read("home.html").replace("<!--RUN-->", run).replace("<!--COUNT-->", str(len(MODULES))).replace("<!--HOURS-->", hours()).rstrip()}\n</main>\n{FOOT}\n<script src="course/course.js"></script>\n<script src="showcase-depth.js"></script>\n<script src="showcase.js"></script>\n<script src="home.js"></script>\n</body>', head=hop))
    learn = {'educationalLevel': 'Postsecondary', 'applicationCategory': 'EducationalApplication', 'softwareVersion': VERSION, 'operatingSystem': 'Any', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
    urls.append(page('simulator.html', 'Frostline 608 | HVAC Simulator & EPA 608 Practice by Jarret Orcutt', 'Practice EPA Section 608 service calls, explore a 3D cooling cycle and diagnose HVAC controls in a free lab by Jarret Orcutt, EPA 608 Universal certified technician.',
                     ['lab.css', 'service.css', 'showcase.css', 'opening.css'], read('simulator.html'), ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['Refrigeration cycle', 'Superheat and subcooling', 'HVAC control circuits', 'EPA Section 608 refrigerant recovery'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}, 'sim'))
    urls.append(page('system.html', 'Design the System | Houses to hospitals and mines, HVAC in 3D | Frostline', 'Open up a house, school, data center, hospital, kitchen, cold storage, shop and a Nevada gold mine in 3D. Pick the equipment, test your design and fix what breaks. Free, no account.',
                     ['site.css', 'system/system.css', 'system/tour.css'], f'<body class="sys">\n{bar("system.html")}\n{read("system.html").rstrip()}\n' + ''.join(f'<script src="{s}"></script>\n' for s in SYSTEM_SCRIPTS) + '</body>', ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['HVAC system design', 'Heat loads', 'Duct sizing', 'Heat pumps and furnaces', 'Chilled water plants and cooling towers', 'Data center cooling'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}, 'system'))
    urls.append(page('design.html', 'Lab Design Studio | Plan a safe, accessible HVAC lab | Frostline', 'Drag benches, hoods and eyewashes into a real floor plan, check it against 31 OSHA, ADA and lab design rules, then walk through it in 3D. Free, no account.',
                     ['studio/studio.css'], read('design.html').replace('<!--SOUND-->', SOUND), ['WebApplication', 'LearningResource'],
                     {**learn, 'teaches': ['Laboratory design', 'OSHA brazing and egress rules', 'ADA accessibility', 'Instructional facility planning'], 'learningResourceType': 'Interactive simulation', 'browserRequirements': 'JavaScript. WebGL 2 optional for 3D.'}))
    urls.append(course_index())
    urls += course_pages()
    urls.append(library())
    sheets = read('instructor.html').replace('<main>', '<main id="main">').replace('<!--COUNT-->', str(len(MODULES))).rstrip()
    urls.append(page('instructor.html', 'Instructor guide: free HVAC/R lesson plans and teaching tools | Frostline', 'Two ready HVAC/R lesson plans, superheat and accessible lab design, plus free teaching tools with no accounts. By Jarret A. Orcutt, EPA 608 Universal technician.',
                     ['site.css', 'pages.css'], f'<body class="guide">\n{bar("instructor.html")}\n{sheets}\n{FOOT}\n</body>', 'WebPage', {'about': {'@id': PERSON}}, 'sim'))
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


if __name__ == '__main__':
    build()
