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
# Words the owner never wants published, separated by |, from the FROSTLINE_BLOCK variable.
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


pages = ['index.html', 'simulator.html', 'system.html', 'design.html', 'course.html'] + sorted('course/' + p.name for p in (root / 'course').glob('*.html')) + ['library.html', 'instructor.html']
docs = {name: Inspect((root / name).read_text('utf8')) for name in pages + ['lessons.html', '404.html']}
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

# Every local link lands on a real file, and every fragment on a real id or a known room.
for name, d in docs.items():
    for ref in d.links + [d.meta.get('og:image') or '', d.meta.get('twitter:image') or '']:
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
            known = SIM if target == 'simulator.html' else STUDIO | {'plan'} if target == 'design.html' else {'house', 'school', 'data', 'all', 'park', 'kitchen', 'hospital', 'cold', 'shop', 'mine'} | docs[target].ids if target == 'system.html' else docs[target].ids
            fragment, _, query = loc.fragment.partition('?')
            if query and not query.startswith('lesson='):  # A design link: settings for one building.
                assert target == 'system.html' and all('=' in p for p in query.split('&')), (name, ref)
            elif query:  # A course page opens its own task in the building that task belongs to.
                slug = query.removeprefix('lesson=')
                assert target == 'system.html' and name == f'course/{slug}.html' and TASKS[slug]['at'] == fragment, (name, ref)
                asked.add(slug)
            assert fragment in known, (name, ref)
assert asked == set(TASKS), 'Every building task is linked from its lesson'

assert all('noindex' in docs[n].meta['robots'] for n in ('404.html', 'lessons.html'))
listed = [n.text for n in ET.parse(root / 'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
assert set(listed) == urls and len(listed) == len(urls)
assert 'Sitemap: ' + site + 'sitemap.xml' in (root / 'robots.txt').read_text('utf8')
manifest = json.loads((root / 'manifest.webmanifest').read_text('utf8'))
for icon in manifest['icons']:
    assert (root / icon['src']).is_file()
for short in manifest['shortcuts']:
    assert (root / urlsplit(short['url']).path).is_file(), short

# The license is the standard text, and every page with a footer names it.
terms = (root / 'LICENSE').read_text('utf8')
assert terms.startswith('MIT License\n\nCopyright (c) 2026 Jarret A. Orcutt\n')
for page in root.rglob('*.html'):
    if 'class="siteFoot"' in page.read_text('utf8'):
        assert 'frostline608/blob/main/LICENSE">MIT License</a>' in page.read_text('utf8'), page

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
