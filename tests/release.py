"""Offline validation of metadata, links, search files, privacy patterns and the standalone simulator.

Run: python tests/release.py [dist/Frostline608.html]
"""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
import os
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
# Extra private words to look for, such as names or addresses, separated by |, from the FROSTLINE_BLOCK variable.
OWNER_TERMS = os.environ['FROSTLINE_BLOCK'] + '|' if os.environ.get('FROSTLINE_BLOCK') else ''
site = 'https://jarretaorcutt.github.io/frostline608/'
SIM = {'inside', 'pt', 'controls', 'ai', 'calls', 'exam', 'guided', 'author', 'sources'}
STUDIO = {c['id'] for c in json.loads((root / 'studio/data/challenges.json').read_text('utf8'))['challenges']}


class Inspect(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.meta, self.links, self.ids, self.canonical = {}, [], set(), None
        self.feed(text)

    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if tag == 'meta':
            self.meta[a.get('name') or a.get('property')] = a.get('content')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a['href']
        if a.get('id'):
            assert a['id'] not in self.ids, 'Repeated id ' + a['id']
            self.ids.add(a['id'])
        self.links += [a[k] for k in ('href', 'src') if a.get(k)]


QUIET = ['404.html', 'lessons.html', 'report.html']   # Not for a search engine: a lost page, an old address, and a student's own record.
pages = sorted(p.relative_to(root).as_posix() for d in ('', 'course') for p in (root / d).glob('*.html') if p.name not in QUIET)   # Every page the public can land on.
docs = {name: Inspect((root / name).read_text('utf8')) for name in pages + QUIET}
titles, descriptions, urls = set(), set(), set()
for name in pages:
    text, d = (root / name).read_text('utf8'), docs[name]
    url = site + ('' if name == 'index.html' else name)
    assert text.startswith('<!doctype html>\n<html lang="en-US">\n<head>\n<meta charset="UTF-8">'), name
    assert d.canonical == d.meta['og:url'] == url, name
    assert d.meta['twitter:card'] == 'summary_large_image' and d.meta['author'] == 'Jarret A. Orcutt' and 'index,follow' in d.meta['robots'], name
    assert 30 <= len(d.meta['description']) <= 190, (name, len(d.meta['description']))
    data = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)[1])
    assert data['@graph'][-1]['url'] == url, name
    assert '{up}' not in text and '<!--' not in text, name
    titles.add(d.meta['og:title'])
    descriptions.add(d.meta['description'])
    urls.add(url)
assert len(titles) == len(descriptions) == len(pages), 'Every page needs its own title and description'

TASKS, asked = json.loads(re.search(r'SystemLessons=(\{.*\});', (root / 'system/lessons.js').read_text('utf8'), re.S)[1]), set()

# Every local link lands on a real file, and every fragment on a real id or a known room. The menu's own list is held to the same rule.
ROOMS = {'house', 'school', 'data', 'all', 'park', 'kitchen', 'hospital', 'cold', 'shop', 'mine'}
SECTIONS = json.loads((root / 'src/exam/bank.json').read_text('utf8'))['sections']
EXAM = {'exam', 'mock', 'misses', 'walk', 'practice'} | {'q=' + q['id'] for q in json.loads((root / 'src/exam/bank.json').read_text('utf8'))['questions']} | {'section=' + s['key'] for s in SECTIONS} | {f'topic={s["key"]}.{t["key"]}' for s in SECTIONS for t in s['topics']}
def dash(title):
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r"<[^>]+>|['’]", '', title.lower()).replace('&amp;', 'and')).strip('-')
BENCH = {f'{f.stem[6:]}/{dash(t)}' for f in (root / 'src/extra').glob('bench-*.json') for t in json.loads(f.read_text('utf8'))['stops']}
DEEP = {f'course/{f.stem}.html': {f'{dash(t)}/deeper' for t in json.loads(f.read_text('utf8'))['stops']} for f in (root / 'src/extra').glob('*.json') if not f.stem.startswith('bench-')}
text = (root / 'menu.data.js').read_text('utf8')
listing = json.JSONDecoder().raw_decode(text[text.index('{'):])[0]
offered = [*listing['pages'], *(k[1] for p in listing['pages'].values() for k in p.get('k', []) if isinstance(k, list)), *(f'course/{k}.html?for={p["for"]}' for p in listing['pages'].values() for k in p.get('k', []) if isinstance(k, str))]
assert len(listing['pages']) > 60, 'The menu lists the whole site'
STEPS = {h: {dash(s) for s in p['st']} for h, p in listing['pages'].items() if p.get('st')}   # the steps of each 3D lesson, by their address
for name, refs in [(n, d.links + [d.meta.get('og:image') or '', d.meta.get('twitter:image') or '']) for n, d in docs.items()] + [('index.html', offered)]:
    for ref in refs:
        if ref.startswith(site):
            ref = '/' + ref[len(site):]
        loc = urlsplit(ref)
        if loc.scheme:
            assert loc.scheme == 'https', (name, ref)
            continue
        path = (root / loc.path.lstrip('/') if ref.startswith('/') else (root / name).parent / loc.path).resolve() if loc.path else (root / name)
        path = path / 'index.html' if path.is_dir() else path
        assert path.is_file(), (name, ref)
        if loc.fragment:
            target = path.relative_to(root).as_posix()
            known = {'simulator.html': SIM, 'design.html': STUDIO | {'plan', 'quick'} | docs['design.html'].ids, 'system.html': ROOMS | docs['system.html'].ids, 'exam.html': EXAM | docs['exam.html'].ids, 'class.html': {'sample'} | docs['class.html'].ids, 'bench.html': BENCH | {b.split('/')[0] for b in BENCH} | {'job'} | docs['bench.html'].ids}.get(target) or docs[target].ids | STEPS.get(target, set()) | DEEP.get(target, set())
            fragment, _, query = loc.fragment.partition('?')
            if query and not query.startswith('lesson='):  # A design link: settings for one building.
                assert target == 'system.html' and all('=' in p for p in query.split('&')), (name, ref)
            elif query:  # A course page opens its own task in the building that task belongs to.
                slug = query.removeprefix('lesson=')
                assert target == 'system.html' and name == f'course/{slug}.html' and TASKS[slug]['at'] == fragment, (name, ref)
                asked.add(slug)
            assert fragment in known, (name, ref)
assert asked == set(TASKS), 'Every building task is linked from its lesson'

assert all('noindex' in docs[n].meta['robots'] for n in QUIET)
listed = [n.text for n in ET.parse(root / 'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
assert set(listed) == urls and len(listed) == len(urls)

# Every page says who made it: a line at its foot, or the line in the menu it loads. Search engines get the same name.
assert 'Created by <a href="https://jarretaorcutt.github.io/"' in (root / 'menu.js').read_text('utf8')
assert 'no agency, college or publisher endorses it' in (root / 'menu.js').read_text('utf8')
for page in [*root.glob('*.html'), *root.glob('course/*.html')]:
    text = page.read_text('utf8')
    assert 'rel="author" href="https://jarretaorcutt.github.io/"' in text, f'{page.name}: no author link'
    assert '<p class="made">Created by <a href="https://jarretaorcutt.github.io/"' in text or 'menu.js' in text, f'{page.name}: no Created by line'
    assert 'publisher endorses it' in text or 'menu.js' in text, f'{page.name}: does not say that nobody endorses it'
assert 'Sitemap: ' + site + 'sitemap.xml' in (root / 'robots.txt').read_text('utf8')
manifest = json.loads((root / 'manifest.webmanifest').read_text('utf8'))
for icon in manifest['icons']:
    assert (root / icon['src']).is_file()
for short in manifest['shortcuts']:
    assert (root / urlsplit(short['url']).path).is_file(), short

# The terms name the author and keep all rights, and every page with a footer points to them.
terms = (root / 'LICENSE').read_text('utf8')
assert terms.startswith('Frostline 608\nCopyright (c) 2026 Jarret A. Orcutt. All rights reserved.\n')
CITED = 'Orcutt, J. A. (2026). Frostline 608 [Computer software]. https://jarretaorcutt.github.io/frostline608/'
assert 'you must\nname the author' in terms and CITED in ' '.join(terms.split())
assert CITED in ' '.join(re.sub(r'<[^>]+>', '', (root / 'instructor.html').read_text('utf8')).split()) and CITED in (root / 'README.md').read_text('utf8').replace('*', '')
cite = (root / 'CITATION.cff').read_text('utf8')
assert 'family-names: Orcutt' in cite and 'given-names: Jarret A.' in cite and 'url: https://jarretaorcutt.github.io/frostline608/' in cite
for name in ('vendor/THREE-LICENSE.txt', 'vendor/SCHIBSTED-GROTESK-LICENSE.txt'):
    assert name in terms and (root / name).is_file(), name
for page in root.rglob('*.html'):
    if 'class="siteFoot"' in page.read_text('utf8'):
        text = page.read_text('utf8')
        assert 'Jarret A. Orcutt, all rights reserved' in text and 'instructor.html#cite">cite the author</a>' in text and 'frostline608/blob/main/LICENSE">the terms</a>' in text, page
        assert '<p class="cited">Frostline 608 by Jarret A. Orcutt, ' in text, f'{page}: nothing names the author on paper'
    assert 'MIT License' not in page.read_text('utf8'), page

# What the README and the teacher's notes count is what is there.
load = lambda f: json.loads((root / f).read_text('utf8'))
catalog = json.JSONDecoder().raw_decode((root / 'catalog.data.js').read_text('utf8').split('window.Catalog=', 1)[1])[0]
safety = [x['slug'] for x in load('safety/course.json')['lessons']]
lessons, bank, skills = [k for k in catalog if k.startswith('lesson/') and k[7:] not in safety], load('src/exam/bank.json')['questions'], load('src/skills.json')['skills']
page_of = lambda f: (root / f).read_text('utf8')
named = re.search(r'<p class="say">(\d+) sources stand right under a question, a step or a skill\. We have read (\d+) of them', page_of('sources.html'))[1]
per = [sum(q['section'] == k for q in bank) for k in ('core', 'type1', 'type2', 'type3')]
deep = sum(any(t.get('deep') for t in load(f'src/extra/{k.split("/")[1]}.json')['stops'].values()) for k in lessons)
hvac = sum(len(s) for h, s in STEPS.items() if h[7:-5] not in safety)
asked_safe = len(re.findall(r'"id":', page_of('safety/test.data.js')))
first = sum(bool(s.get('first')) for f in [*(root / 'src/extra').glob('*.json'), *(root / 'safety').glob('*.json')] for s in load(f.relative_to(root)).get('stops', {}).values())
sheets = len(list((root / 'src/sheets').glob('*.json')))
calls = [k for k in catalog if k.startswith('fault/system-')]
says = {
    'README.md': [f'**{len(lessons)} lessons in 3D**, {hvac} steps in all', f'| **{len(lessons) + len(safety)}** ({len(lessons)} for HVAC, {len(safety)} for safety) |', f'{len(safety)} lessons in 3D, {sum(map(len, STEPS.values())) - hvac} steps:', f'has {asked_safe} questions to draw from', f'{first} steps do that.', f'{"All" if deep == len(lessons) else deep} of them go a page deeper', f'**{len(bank)} exam questions**: {per[0]} for Core, {per[1]} for Type I, {per[2]} for Type II and {per[3]} for Type III, with every topic on EPA\'s list. The machine shows why each answer is right, and each one has one more question behind it.',
                  f'**{len({k.split("-")[1] for k in calls})} buildings to design**', f'take {len(calls)} service calls', f'**{sheets} lab sheets for the shop.**', f'**{len(skills)} skills.**', f'**{named} sources right under a question, a step or a skill.**', f'| Sources cited right where you need them | **{named}** |', f'| EPA 608 practice questions, each with a follow-up | **{len(bank)}** |'],
    'INSTRUCTOR.md': [f'There are {len(lessons)}, about', f'{len(bank)} questions', f'lab-sheets.html), {sheets} of them.', f'names {len(skills)} skills', f'of the {len(lessons)} lessons end with a task'],
}
for name, lines in says.items():
    for line in lines:
        assert line in page_of(name), f'{name} should say: {line}'
# Every link inside the repository opens something.
for name in ('README.md', 'INSTRUCTOR.md', 'CONTRIBUTING.md', 'CORRECTIONS.md'):
    for ref in re.findall(r'\]\(([^)\s]+)\)', page_of(name)):
        if ref.startswith(site) or not ref.startswith('http'):
            loc = urlsplit(ref.removeprefix(site))
            assert (root / (loc.path or ('index.html' if ref.startswith(site) else name))).is_file(), (name, ref)
            assert not (loc.fragment and loc.path in docs) or loc.fragment in docs[loc.path].ids, (name, ref)

# Nothing private, nothing that looks like a school page, no certificate numbers, no broken characters.
code = [p for p in root.rglob('*') if p.suffix in {'.html', '.js', '.json', '.css', '.md', '.py', '.webmanifest'} and not {'vendor', 'dist', '.git'} & set(p.relative_to(root).parts) and p.name != 'release.py']
for path in code:
    doc = re.sub(r'https://[^\s"\'<>)]+', '', path.read_text('utf8'))
    hit = re.search(OWNER_TERMS + r'@(?:[a-z.]+)\.edu|drive\.google\.com|libfile_|(?<![\d.])\d{11,}|[A-Z]:\\Users|\ufffd|â€|Ã[—\x80-\xbf]', doc, re.I)
    assert not hit, (path.name, hit)

if len(sys.argv) > 1:
    bundle = Path(sys.argv[1]).read_text('utf8')
    assert '<script src=' not in bundle and '<link rel="stylesheet"' not in bundle
    assert 'instructor.html">Teaching portfolio' not in bundle and 'data-hosted>' not in bundle and 'class="hostLink"' not in bundle
    assert (root / 'LICENSE').read_text('utf8').strip() in bundle
    assert 'The MIT License' in bundle and 'data:image/webp;base64,' in bundle
print(f'{len(pages)} pages passed: metadata, structured data, links, fragments, sitemap, manifest and privacy patterns.')
