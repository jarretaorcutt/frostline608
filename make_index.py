"""The search index: everything on the site that somebody might look for, on one list. make_site.py calls write_index() at the end of every build.

It reads the lessons, the machines, the exam bank, the buildings, the walks and the library themselves, so a new step or part is in the search the moment the site is built.
Only src/slang.json is written by hand: what people really call things, the words of the trade, what goes with what, and what to leave out.
find.js reads the list. Its top says how the lines are laid out. tests/find.js checks the list against the real scripts and runs the searches people type.
"""
from collections import Counter
from functools import lru_cache
from html import unescape as html
from pathlib import Path
import json
import re
import unicodedata

import make_sheets

ROOT = Path(__file__).resolve().parent


# ---------- a small reader for JavaScript ----------
# The lessons and machines are scripts, and this runs without Node. It does not run them. It reads the words: objects, lists and text,
# and for anything that has to be worked out (a function, a sum) it keeps the pieces of text inside.
TOKEN = re.compile(r'''(?P<skip>\s+|//[^\n]*|/\*.*?\*/)|(?P<str>'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|(?P<name>[A-Za-z_$][\w$]*)|(?P<num>\d[\w.]*|\.\d\w*)|(?P<op>=>|[=!]==?|&&|\|\||\?\?|\?\.|\.\.\.|.)''', re.S)
HOLE = '\x00'   # stands where a live number goes in a sentence
ESC = {'n': '\n', 't': '\t', 'r': '', 'b': '', '0': '', '\n': ''}


def unescape(s):
    return re.sub(r'\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|(.))', lambda m: chr(int(m[1] or m[2] or m[3], 16)) if m[1] or m[2] or m[3] else ESC.get(m[4], m[4]), s, flags=re.S)


def template(s, i):
    """A text in back quotes that starts at i: its words with a hole for each number, the texts inside its holes, and where it ends."""
    out, inside, j, start = [], [], i + 1, i + 1
    while s[j] != '`':
        if s[j] == '\\':
            j += 2
        elif s[j] == '$' and s[j + 1] == '{':
            out.append(unescape(s[start:j]))
            deep, k = 1, j + 2
            while deep:
                c = s[k]
                if c in '\'"':
                    k += 1
                    while s[k] != c:
                        k += 2 if s[k] == '\\' else 1
                elif c == '`':
                    k = template(s, k)[2] - 1
                elif c in '{}':
                    deep += 1 if c == '{' else -1
                k += 1
            inside += tokens(s[j + 2:k - 1])
            out.append(HOLE)
            j = start = k
        else:
            j += 1
    return ''.join(out + [unescape(s[start:j])]), inside, j + 1


def tokens(s):
    """The script as a list of (kind, value). A text in back quotes is one token, followed by nothing from inside it."""
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c == '`':
            text, _, i = template(s, i)
            out.append(('str', text))
            continue
        if c == '/' and s[i + 1:i + 2] not in ('/', '*') and (not out or out[-1][0] == 'op' and out[-1][1] not in ')]}' or out[-1] in (('name', 'return'), ('name', 'typeof'))):
            j, box = i + 1, False   # a pattern, not a division
            while s[j] != '/' or box:
                j += 1 if s[j] != '\\' else 2
                box = s[j] == '[' or box and s[j] != ']'
            i = re.compile(r'\w*').match(s, j + 1).end()
            out.append(('re', ''))
            continue
        m = TOKEN.match(s, i)
        i = m.end()
        if m.lastgroup == 'str':
            out.append(('str', unescape(m[0][1:-1])))
        elif m.lastgroup != 'skip':
            out.append((m.lastgroup, m[0]))
    return out


class Work(list):
    """Something the page works out when it runs: the texts found inside it, in order."""


def value(t, i):
    """Read one value that starts at token i. Gives (value, where it ends). A value ends at a comma or a closing bracket."""
    def ends(j):
        return j >= len(t) or t[j][0] == 'op' and t[j][1] in ',)]};'
    kind, v = t[i]
    if kind in ('str', 'num') and ends(i + 1):
        return (v if kind == 'str' else v), i + 1
    if v == '-' and t[i + 1][0] == 'num' and ends(i + 2):
        return '-' + t[i + 1][1], i + 2
    if kind == 'op' and v == '{':
        o, j = table(t, i)
        if ends(j):
            return o, j
    if kind == 'op' and v == '[':
        a, j = [], i + 1
        while t[j][1] != ']' or t[j][0] != 'op':
            if t[j] == ('op', ','):
                j += 1
                continue
            x, j = value(t, j)
            a.append(x)
        if ends(j + 1):
            return a, j + 1
        if t[j + 1] == ('op', '.'):   # [ ... ].map(f): the things on the list are still the things on the list
            return a, value(t, j + 1)[1]
    # Anything else: go to its end and keep the texts, and what sits in objects inside it.
    found, deep, j = Work(), 0, i
    while deep or not ends(j):
        k, x = t[j]
        if k == 'op' and x in '([{':
            deep += 1
        elif k == 'op' and x in ')]}':
            deep -= 1
        elif k == 'str':
            found.append(x)
        j += 1
        if j >= len(t):
            break
    found.span = (i, j)
    return found, j


def table(t, i):
    """An object that starts at token i, as a dict. A short function (play(c){...}) counts as something to work out."""
    o, j = {}, i + 1
    while t[j] != ('op', '}'):
        if t[j] == ('op', ','):
            j += 1
            continue
        if t[j][1] in ('async', 'get', 'set') and t[j + 1][0] == 'name':
            j += 1
        if t[j] == ('op', '...') or t[j] == ('op', '['):   # a spread, or a name that is worked out
            _, j = value(t, j)
            continue
        key = t[j][1]
        if t[j + 1] == ('op', ':'):
            o[key], j = value(t, j + 2)
        elif t[j + 1] == ('op', '('):
            o[key], j = value(t, j + 1)
        else:
            o[key], j = Work(), j + 1
    return o, j + 1


CACHE = {}


def script(name):
    if name not in CACHE:
        CACHE[name] = tokens((ROOT / name).read_text(encoding='utf-8'))
    return CACHE[name]


def after(t, *what, start=0):
    """Where the tokens `what` stand in a row, just past them. -1 when they do not."""
    for i in range(start, len(t) - len(what) + 1):
        if all(t[i + k][1] == w for k, w in enumerate(what)):
            return i + len(what)
    return -1


def named(t, start=0):
    """Every key:['Name','What it does.'] from token `start` on, as {key: (name, what it does)}."""
    out = {}
    for i in range(start, len(t) - 6):
        if t[i + 1] == ('op', ':') and t[i + 2] == ('op', '[') and t[i][0] in ('name', 'str') and t[i + 3][0] == 'str' and t[i + 4] == ('op', ',') and t[i + 5][0] == 'str' and t[i + 6] == ('op', ']') and re.match(r'[A-Z0-9]', t[i + 3][1]):
            out[t[i][1]] = (t[i + 3][1], t[i + 5][1])
    return out


# ---------- words ----------
def plain(x):
    """The words of a text without its tags. A list of texts from something worked out gives the first real sentence in it."""
    if isinstance(x, list):
        x = next((s for s in x if isinstance(s, str) and re.match(r'(<[^>]+>)*["\u201c]?[A-Z0-9]', s) and ' ' in s), '')
    return re.sub(r'\s+', ' ', html(re.sub(r'<[^>]+>', ' ', x or '')).replace('\xa0', ' ')).replace(' .', '.').replace(' ,', ',').strip()


def sentences(x, room):
    """As many whole sentences as fit in `room` letters. One that waits for a live number is left out, and so is one that needs the sentence before it."""
    got, gap, held = '', False, ''
    for s in re.findall(r'.+?(?:[.!?][)"\u201d]?(?=\s)|$)', plain(x)):
        s = f'{held} {s}'.strip()
        held = s if s.count('\u201c') > s.count('\u201d') else ''
        if held:   # somebody is still talking
            continue
        if HOLE in s:
            gap = True
            continue
        if not s or gap and re.match(r'(That|This|It|So|But|And|They|Then)\b', s):
            continue
        if got and len(got) + len(s) + 1 > room:
            break
        got = f'{got} {s}'.strip()
        gap = False
        if len(got) >= room:
            break
    return got if len(got) <= room * 1.35 else got[:room].rsplit(' ', 1)[0].rstrip(',;:') + ' \u2026'


def dash(s):
    """A step's name in an address, the same way rig/play.js makes it."""
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', re.sub(r"<[^>]+>|['\u2019]", '', s.lower()).replace('&amp;', 'and')))


# ---------- the words people type ----------
STOP = set('a an the is are was be am my our your i im me we you he it its this that these those there of to in on at by for from with and or as if so do does did how what whats when where which who why can could should would will need want find show tell about please get got have has just really thing stuff some any el la los las un una de del al que es como para en por con y se mi donde cual'.split())
# Words too common to help when they only stand in the running text. In a name, or in what people type, they still count.
DULL = set('out one not up off no before more then into each until all through gets first every too much two than goes same way back runs down after again only other another still them your they most many now here where its takes makes three keep keeps left right set let see look time put made make take get go come comes came been being because about over under between both next last without within while during against around above below also just even never always very well enough'.split())
FRACTIONS = {'\u00bc': '1/4', '\u00bd': '1/2', '\u00be': '3/4', '\u215b': '1/8', '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8'}
SAME_WORD = [(re.compile(a), b) for a, b in [   # find.js has the same list, and tests/find.js checks that the two agree
    (r"['\u2019\u2018]", ''), (r'\btype i(?=$|\s*(?:questions?|test|exam)\b)', 'type 1'), (r'\ba/c\b', 'ac'), (r'\bt\s?(?:&|and|\+)\s?p\b', 'tp'), (r'\bp\s?[-\u2013/]\s?t\b', 'pt'), (r'\bt[- ]stat', 'tstat'),
    (r'\br\s?[-\u2013]?\s?(\d{2,4}[a-z]{0,2})\b', r'r\1'), (r'(\d),(\d{3})\b', r'\1\2'), (r'\b(\d+)\s?-?\s?(?:v|vac|volts?)\b', r'\1 volt'), (r'[^a-z0-9/.]+', ' '), (r'(^|\s)[./]+|[./]+(?=\s|$)', ' ')]]


def words(s):
    """The words in a text the way the search knows them: small letters, no accents, R-410A as r410a, 24 V as 24 volt."""
    s = unicodedata.normalize('NFD', re.sub('[' + ''.join(FRACTIONS) + ']', lambda m: FRACTIONS[m[0]], plain(s).replace(HOLE, ' ')).lower())
    s = re.sub(r'[\u0300-\u036f]', '', s)
    for a, b in SAME_WORD:
        s = a.sub(b, s)
    return s.split()


def root(w):
    """The part of a word that stays when it is one or many, done or doing."""
    if len(w) < 4 or re.search(r'\d', w):
        return w
    return re.sub(r'(.{3,})e$', r'\1', re.sub(r'(.{3,})(ing|ed)$', r'\1', re.sub(r'([^s])s$', r'\1', re.sub(r'ies$', 'y', w))))


@lru_cache(None)
def rooted(text):
    return f" {' '.join(map(root, words(text)))} "


def says_it(names, text):
    """Does this text name the thing, as whole words in a row?"""
    return any(rooted(n) in rooted(text) for n in names if n)


# ---------- everything there is to find ----------
KINDS = 'page lesson symptom fault part word building call equip room bench topic question skill library dc lab job step'.split()


class Hit(dict):
    """One thing to find. name and say are on the screen, addr opens it, where says what it belongs to, also is its other right names,
    hears is what people type for it, text is only searched, and links leads to the things that belong with it."""
    __getattr__ = dict.get


def split(s):
    return [x.strip() for x in (s or '').split(',') if x.strip()] if isinstance(s, str) else list(s or [])


def texts(x):
    """Every piece of text in a value, however deep."""
    return [x] if isinstance(x, str) else [t for y in (x.values() if isinstance(x, dict) else x) for t in texts(y)] if isinstance(x, (list, dict)) else []


def lessons(M, hand, add):
    """The lessons, their steps, and the parts of their machines. Gives {part name: what is known about it}."""
    parts, told, group = {}, [], {s: g[0] for g in M.GROUPS for s in g[1]}
    order = [s for g in M.GROUPS for s in g[1]]
    for m in sorted(M.MODULES, key=lambda m: order.index(m['slug'])):
        slug = m['slug']
        add('lesson', slug, m['title'], m['goal'], f'course/{slug}.html', group[slug], text=m['body'], hears=hand['lessons'].get(slug))
        if not (ROOT / f'course/play/{slug}.js').exists():
            continue
        named_here, t = {}, script(f'course/play/{slug}.js')
        for f in M.play_scripts(slug):
            if f.startswith('rig/'):
                named_here.update(named(script(f)))
        if after(t, 'Rig', '.', 'PARTS') > 0:
            named_here.update(named(t))
        more = {s: v for s, v in M.EXTRA.get(slug, {}).get('stops', {}).items()}
        for n, s in enumerate(value(t, after(t, 'stops', ':'))[0], 1):
            title, inside = plain(s['title']), lambda k, f: s[k].get(f) if isinstance(s.get(k), dict) else None
            asks = [s[k] for k in ('pick', 'order', 'turn', 'slide', 'place', 'ask') if isinstance(s.get(k), dict)]
            ask = next((a.get('ask') or a.get('q') for a in asks), '')
            id = f'{slug}#{dash(s["title"])}'
            deep = more.get(s['title'], {})
            add('step', id, title, sentences(s.get('say'), 90) or sentences(ask, 90), '', m['title'], n=n, hears=hand['steps'].get(id),
                text=' '.join(texts([s.get('say'), ask, s.get('why'), inside('ask', 'a'), deep.get('deep', {}).get('title')])))
            how = {}
            for k in texts([inside('view', 'part'), inside('scene', 'mark'), inside('scene', 'tags')]):
                how[k] = 1
            for k in texts([inside('order', 'want'), inside('turn', 'part')]):
                how[k] = 2
            for k in texts(inside('pick', 'want')):
                how[k] = 3
            told.append((id, title, ' '.join(texts(ask)), ' '.join(texts([s.get('say'), s.get('why')])), {hand['same'].get(n, n) for n, _ in named_here.values()}))
            seen = {}
            for k, h in how.items():
                if k in named_here:
                    name = hand['same'].get(named_here[k][0], named_here[k][0])
                    seen[name] = max(h, seen.get(name, (0,))[0]), named_here[k][1], k
            for name, (h, say, key) in seen.items():
                p = parts.setdefault(name, {'steps': [], 'with': Counter(), 'in': []})
                p['steps'].append((h, id, say, key))
                p['with'].update({o: 1 + min(h, seen[o][0]) for o in seen if o != name})
        for k, (name, say) in named_here.items():
            p = parts.setdefault(hand['same'].get(name, name), {'steps': [], 'with': Counter(), 'in': []})
            p['in'].append((slug, say, k))
    # A step is also about a part when it talks about it: most of all in its title, then in what it asks.
    for name, p in parts.items():
        h = hand['parts'].get(name, {})
        names = [name, *split(h.get('also')), *split(h.get('ask'))]
        for id, title, ask, say, here in told:
            if name not in here:
                continue
            score = 2 * says_it(names, title) + 1.5 * says_it(names, ask) + .75 * says_it(names, say)
            if score:
                was = next((s for s in p['steps'] if s[1] == id), None)
                if was:
                    p['steps'].remove(was)
                elif score < 1 and name not in hand['parts']:
                    continue
                p['steps'].append(((was[0] if was else 0) + score, id, was[2] if was else '', was[3] if was else ''))
    # The Safety Center: its lessons and their steps. The words for the search are in safety/course.json.
    S = M.make_safety
    for slug in S.ready:
        x, (title, names) = S.LESSONS[slug], S.named(slug)[:2]
        own = json.loads((ROOT / f'safety/{slug}.json').read_text(encoding='utf-8'))
        add('lesson', slug, x['topic'], x['short'], f'course/{slug}.html', 'Safety Center', also=[title], hears=x.get('words'), text=own['page']['goal'])
        for n, name in enumerate(names, 1):
            stop = own['stops'].get(name, {})
            add('step', f'{slug}#{dash(name)}', name, '', '', x['topic'], n=n, text=' '.join(texts([re.sub('<[^>]+>', ' ', stop.get('first', '')), stop.get('deep', {}).get('title')])))
    return parts


def machine_parts(parts, hand, add, bank):
    skip = [re.compile(p, re.I) for p in hand['skip']]
    keep = {n: p for n, p in parts.items() if (n in hand['parts'] or not any(r.search(n) for r in skip)) and HOLE not in n}
    for name in hand['parts']:
        if name not in keep:
            print(f'src/slang.json: no machine has a part called "{name}"')
    for name, p in keep.items():
        h = hand['parts'].get(name, {})
        also, at = split(h.get('also')), h.get('at', '')
        # Opens where the student works on it: first the place picked by hand, then a step that asks for it, then one that points at it.
        best = ranked = sorted(p['steps'], key=lambda s: (not s[1].startswith(at) if at else 0, -s[0]))
        if at and not (best and best[0][1].startswith(at)):   # the place picked by hand is a lesson where no step is about it
            best = [(0, at, '', '')]
        slug = best[0][1].split('#')[0] if best else p['in'][0][0]
        say, key = next(((i[1], i[2]) for i in p['in'] if i[0] == slug), p['in'][0][1:])
        if best and best[0][3]:
            key = best[0][3]
        steps = list(dict.fromkeys([*split(h.get('steps')), *[s[1] for s in ranked]]))[:7]
        names = [name] + also + split(h.get('ask'))
        asked = []
        for q in bank['questions'] if says_it(names, bank['all']) else ():
            right = q['a'][q['c']]
            score = 4 * says_it(names, q['q']) + 3 * says_it(names, right) + says_it(names, q['why']) + says_it(names, ' '.join(q['a'])) + (q.get('lesson') == slug)
            if score > 2:
                asked.append((-score, q['id']))
        w = split(h.get('with')) + [o for o, _ in p['with'].most_common() if o in keep]
        add('part', name, name, sentences(h.get('say') or say, 100), '', text='', also=also, hears=h.get('hears'), key=f'{slug}:{key}', at='bench.html' if slug == 'bench' else steps[0] if steps and (h.get('steps') or steps[0].startswith(slug)) else slug,
            links={'step': steps, 'question': [i for _, i in sorted(asked)[:6]], 'part': [o for o in dict.fromkeys(w) if o != name and o in keep][:6], 'fault': split(h.get('faults'))}, pic=hand['pics'].get(name))


def buildings(M, hand, add):
    tiles = {re.sub(r'[?].*', '', t['href'].split('#')[1]): t for b in M.DOORS['build']['bays'] for t in b.get('tiles', []) if t['href'].startswith('system.html#')}
    files = [('system/content.js', None)] + [(f'system/park/{k}.view.js', k) for k in M.PARK_KEYS]
    found = {}
    for file, key in files:
        t = script(file)
        at = [i for i in range(len(t) - 2) if t[i] == ('name', 'parts') and t[i + 1] == ('op', ':') and t[i + 2] == ('op', '{')]
        for k, i in zip([key] if key else ['house', 'school', 'data'], at):
            found[k] = value(t, i + 2)[0]
    for k in ('house', 'school', 'data', 'hospital', 'mine', 'kitchen', 'cold', 'shop', 'all'):
        t = tiles[k]
        add('building', k, t['name'], t['say'], t['href'], 'Design the System', hears=hand['buildings'].get(k))
        for id in hand['equip']:
            if id.startswith(k + '/') and id[len(k) + 1:] not in found.get(k, {}):
                print(f'src/slang.json: "{id}" is not a machine in that building')
        for id, p in found.get(k, {}).items():
            if isinstance(p, dict) and p.get('name'):
                h = hand['equip'].get(f'{k}/{id}', {})
                names = [n for n in ([p['name']] if isinstance(p['name'], str) else p['name']) if re.match(r'[A-Z0-9]', n)]
                if names:
                    add('equip', f'{k}/{id}', h.get('name') or names[0], h.get('say') or sentences(p.get('what'), 110), f'system.html#{k}?part={id}', t['name'], text=' '.join(texts([p['name'], p.get('what')])), hears=h.get('hears'))
    for id, c in M.catalog().items():
        if id.startswith('fault/system-'):
            where, said = c['t'].split(': ', 1)
            add('call', id[13:], plain(unescape(said)).strip('\u201c\u201d'), 'Find what is wrong and fix it.', c['h'], where, hears=hand['calls'].get(id[13:]))
        elif id.startswith('sim/') and not c.get('r'):
            add('job', id[4:], c['t'], '', c['h'], c['g'], hears=hand['calls'].get(id[4:]))
    for k in ('data', 'hospital', 'mine'):
        t = script(f'system/inside/{k}.world.js')
        say = value(t, after(t, 'return', '{', 'stops', ':'))[0]
        base = tiles[k]['href']
        for i in range(len(t) - 4):
            if t[i] == ('name', 'S') and t[i + 1] == ('op', '(') and t[i + 2][0] == 'str' and t[i + 4][0] == 'str':
                id = t[i + 2][1]
                add('room', f'{k}/{id}', t[i + 4][1], sentences(say.get(id), 110), f"{base}{'&' if '?' in base else '?'}inside={id}", f"Inside the {tiles[k]['name'].lower()}", text=' '.join(texts(say.get(id))), hears=hand['rooms'].get(f'{k}/{id}'))


def bench(M, hand, add, parts):
    for id, c in M.catalog().items():
        if id.startswith('bench/bench-'):
            add('bench', id[12:], c['t'], hand['bench'].get(id[12:], {}).get('say', ''), c['h'], 'Recovery and evacuation bench', hears=hand['bench'].get(id[12:], {}).get('hears'))
    t, run = script('bench/guide.js'), 'recover'
    for i in range(len(t) - 4):
        if t[i] == ('name', 'B') and t[i + 2][1] in ('recover', 'repair', 'evacuate') and t[i + 3] == ('op', '='):
            run = t[i + 2][1]
        if t[i] == ('name', 'stop') and t[i + 1] == ('op', '(') and t[i + 2][0] == 'str' and t[i + 4] == ('op', '{'):
            s = table(t, i + 4)[0]
            add('bench', f'{run}/{dash(s["title"])}', plain(s['title']), sentences(s.get('say'), 100), f'bench.html#{run}', 'Recovery and evacuation bench', text=' '.join(texts(s.get('say'))))
    for key, (name, say) in named(script('bench/yard.js')).items():
        name = hand['same'].get(name, name)
        if name not in parts:
            parts[name] = {'steps': [], 'with': Counter(), 'in': [('bench', say, key)]}


def exam(M, hand, add, bank):
    names = {(s['key'], t['key']): (s['title'], t['title']) for s in bank['sections'] for t in s['topics']}
    for (s, t), (section, title) in names.items():
        add('topic', f'{s}.{t}', title, '', f'exam.html#topic={s}.{t}', f'608 exam, {section}', hears=hand['topics'].get(f'{s}.{t}'))
    for q in bank['questions']:
        section, title = names[q['section'], q['topic']]
        add('question', q['id'], q['q'], '', '', f'{section}: {title}', text=' '.join([*q['a'], q['why'], q.get('remember', '')]))


def everything_else(M, hand, add):
    for i in (*M.LIB['books'], *M.LIB['own']):
        add('library', i['id'], i['title'], sentences(i.get('use'), 100), f"library.html#{i['id']}", 'Library, books', text=i.get('cite', ''), hears=hand['library'].get(i['id']))
    for g in M.LIB['public']:
        for i in g['items']:
            add('library', i['id'], i['title'], sentences(i.get('use'), 70), f"library.html#{i['id']}", f"Library, {g['group'].lower()}", hears=hand['library'].get(i['id']))
    # Where a skill is taught: a step of a lesson, and only when no lesson has it, a step of the bench.
    steps = {s['skill']: f'bench.html#{slug[6:]}/{dash(t)}' if slug.startswith('bench-') else f'{slug}#{dash(t)}'
             for slug, e in sorted(M.EXTRA.items(), key=lambda x: not x[0].startswith('bench-')) for t, s in e.get('stops', {}).items() if s.get('skill')}
    for id, k in M.SKILLS.items():
        at = f'skills.html#{id}' if (ROOT / 'skills.html').exists() else steps.get(id)
        if at:
            add('skill', id, k['can'], '', at, M.STRANDS.get(k['strand'], ''), at='' if at.startswith('skills') else at)
    for c in M.DEEPER['chapters']:
        add('dc', c['key'], c['title'], sentences(c['worry'], 120), f"data-center.html#{c['key']}", 'Can a data center be a good neighbor?', hears=hand['dc'].get(c['key']))
    for c in M.LABS.values():
        add('lab', c['id'], c['title'], sentences(c['brief'], 110), f"design.html#{c['id']}", 'Lab design', text=c.get('objective', ''), hears=hand['labs'].get(c['id']))


def by_hand(M, hand, add):
    """Pages, trade words, faults and what people see on the job. The pages must exist. A page that is not built yet stays out."""
    told = set()
    for p in hand['pages']:
        file = p['at'].split('#')[0].split('?')[0]
        told.add(file)
        if (ROOT / file).exists():
            add('page', p['at'], p['name'], p['say'], p['at'], p.get('in', ''), also=split(p.get('also')), hears=p.get('hears'))
    for f in sorted(ROOT.glob('*.html')):
        if f.name not in told and f.name not in ('404.html', 'lessons.html'):
            print(f'src/slang.json: the page {f.name} has no entry under "pages", so nobody will find it by its own name')
    for s in make_sheets.sheets(M):
        add('page', f'lab-sheets.html#{s["slug"]}', s['name'], s['goal'], f'lab-sheets.html#{s["slug"]}', 'Lab sheet for the shop')
    t = script('rig/cycle.js')
    for id, f in value(t, after(t, 'FAULTS', '='))[0].items():
        h = hand['faults'].get(id, {})
        add('fault', id, f['name'], sentences(f['why'], 200), '', 'Find the fault', text=f"{f['clue']} {f['fix']}", hears=h.get('hears'), at=h.get('at'), links={'fix': f['fix']}, pic=hand['pics'].get(id))
    for w in hand['words']:
        add('word', dash(w['name']), w['name'], w['say'], '', 'Trade word', also=split(w.get('also')), hears=w.get('hears'), at=w['at'], pic=hand['pics'].get(w['name']))
    for s in hand['symptoms']:
        add('symptom', dash(s['name']), s['name'], s['say'], '', 'What you see on the job', hears=s.get('hears'), at=s['to'][0], urgent=s.get('urgent'), links={'to': s['to']}, pic=hand['pics'].get(s['name']))


def collect(M):
    hand, hits = json.loads((ROOT / 'src/slang.json').read_text(encoding='utf-8')), []
    bank = json.loads((ROOT / 'src/exam/bank.json').read_text(encoding='utf-8'))
    bank['all'] = ' '.join(' '.join([q['q'], *q['a'], q['why']]) for q in bank['questions'])

    def add(kind, id, name, say='', addr='', where='', text='', also=(), hears=None, **more):
        hits.append(Hit(kind=kind, id=id, name=plain(name), say=plain(say), addr=addr, where=where, text=text, also=list(also), hears=split(hears), **more))
    by_hand(M, hand, add)
    parts = lessons(M, hand, add)
    bench(M, hand, add, parts)
    machine_parts(parts, hand, add, bank)
    buildings(M, hand, add)
    exam(M, hand, add, bank)
    everything_else(M, hand, add)
    hits.sort(key=lambda h: KINDS.index(h.kind))
    return hand, hits


def under(M):
    """What stands under a page in the menu: {address: (what those are called, [[name, address], ...])}. Rooms of a walk, calls in a building, jobs on the bench, topics of the exam, lab sheets."""
    hits, out = collect(M)[1], {}

    def put(h, kind, l):
        if l:
            out[h] = kind, [[x.name, x.addr] for x in l]
    rooms, calls = [h for h in hits if h.kind == 'room'], [h for h in hits if h.kind == 'call']
    for line in M.MENU['pages']:
        h = line['h']
        k = re.match(r'system\.html#(\w+)', h)
        if k and 'inside=' in h:
            put(h, '{n} rooms', [r for r in rooms if r.id.startswith(k[1] + '/')])
        elif k:
            put(h, '{n} service calls', [c for c in calls if c.addr.startswith(f'system.html#{k[1]}?')])
    put('bench.html', '{n} jobs', [h for h in hits if h.kind == 'bench' and '/' not in h.id])
    put('lab-sheets.html', '{n} sheets', [h for h in hits if h.kind == 'page' and h.addr.startswith('lab-sheets.html#')])
    put('data-center.html', '{n} questions', [h for h in hits if h.kind == 'dc'])
    for s in json.loads((ROOT / 'src/exam/bank.json').read_text(encoding='utf-8'))['sections']:
        put(f'exam.html#section={s["key"]}', '{n} topics', [h for h in hits if h.kind == 'topic' and h.id.startswith(s['key'] + '.')])
    return out


# ---------- the list itself ----------
DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def short(n):
    """A number in one, two or three letters: the last one is from the first half of DIGITS, the ones before it from the second half."""
    out = DIGITS[n % 32]
    while n >= 32:
        n //= 32
        out = DIGITS[32 + n % 32] + out
    return out


def row(*cells):
    cells = ['' if c is None else str(c) for c in cells]
    assert not any('|' in c or '\n' in c for c in cells), cells
    return re.sub(r'\|+$', '', '|'.join(cells))


def mark(text):
    """What somebody types, boiled down to five letters: its words without the small ones, one or many, in any order. find.js does the same to the search."""
    w = [x for x in words(text) if x not in STOP] or words(text)
    n = 2166136261
    for c in ' '.join(sorted(set(map(root, w)))):
        n = (n ^ ord(c)) * 16777619 & 0xffffffff
    return ''.join(DIGITS[n >> 6 * i & 63] for i in range(5))


# The start of an address that many share. In the list it is one digit after a "~".
STARTS = ['library.html#', 'system.html#data?climate=reno&grid=local', 'exam.html#topic=', 'data-center.html#', 'system.html#', 'bench.html#', 'course/', 'simulator.html#', 'exam.html#', 'design.html#']


def pack(hits):
    """The hits as text. One line for each: name|say|address|place|other names|links. Then every word, with where it stands."""
    places, at = [], {(h.kind, h.id): i for i, h in enumerate(hits)}
    first = {k: next((i for i, h in enumerate(hits) if h.kind == k), 0) for k in KINDS}

    def link(kind, ids):
        return ''.join(short(at[kind, i] - first[kind]) for i in ids if (kind, i) in at)

    def place(h):
        """What it opens: a step as =number, a lesson as its address, anything else as it is. "f:leak" is where that fault is taught, "b:find-oil" a job on the bench."""
        if re.match(r'[fb]:', h.at or ''):
            return place(hits[at[{'f': 'fault', 'b': 'bench'}[h.at[0]], h.at[2:]]])
        if h.at and ('step', h.at) in at:
            return f"={at['step', h.at] - first['step']}"
        return f'course/{h.at}.html' if h.at and '.html' not in h.at else h.at or h.addr
    KEY = {'f': 'fault', 'b': 'bench', 'p': 'page'}

    def aim(x, who):
        """Where a problem points: a step as =number, or fault:number, bench:number, page:number."""
        if ('step', x) in at:
            return f"={at['step', x] - first['step']}"
        kind = KEY.get(x[0]) if x[1:2] == ':' else None
        if not kind or (kind, x[2:]) not in at:
            raise SystemExit(f'src/slang.json: "{who}" points to "{x}", and there is no such step, fault, bench job or page.')
        return f"{kind}:{at[kind, x[2:]]}"
    rows = []
    for h in hits:
        w = ''
        if h.where and h.kind != 'step':
            if h.where not in places:
                places.append(h.where)
            w = places.index(h.where)
        l = h.links or {}
        more = ''
        if h.kind == 'part':
            more = ' '.join(link(k, l[k]) or '-' for k in ('step', 'question', 'part', 'fault'))
            more = more if h.pic else more.rstrip(' -')
        elif h.kind == 'symptom':
            more = ' '.join(aim(x, h.name) for x in l['to']) + (' !' if h.urgent else '')
        elif h.kind == 'fault':
            more = l['fix']
        if h.pic:   # the part whose picture goes with it
            more = f"{more} pic:{at['part', h.pic]}".strip() if ('part', h.pic) in at else print(f'src/slang.json: the picture for "{h.name}" is of "{h.pic}", and no machine has one') or more
        addr = '' if h.kind in ('question', 'step') else place(h)
        start = next((i for i, a in enumerate(STARTS) if addr.startswith(a)), None)
        rows.append(row(h.name, h.say, addr if start is None else f'~{start}{addr[len(STARTS[start]):]}', w, ','.join(h.also), more))
    stand = {}
    for i, h in enumerate(hits):
        seen = {}
        lots = [(h.name, 0), (' '.join([*h.also, *h.hears]), 1), ('' if h.kind == 'question' else h.where, 2), (f'{h.say} {h.text}', 3)]
        for text, f in lots:
            for w in words(text or ''):
                if (f < 2 or w not in STOP and len(w) > 1 and not (f == 3 and w in DULL)) and w not in seen:
                    seen[w] = f
        for w, f in seen.items():
            stand.setdefault(w, []).append(i * 4 + f)
    out, was = [], ''
    for w in sorted(stand):
        same = 0
        while same < min(9, len(w), len(was)) and w[same] == was[same]:
            same += 1
        last, code = 0, ''
        for n in stand[w]:
            code, last = code + short(n - last), n
        out.append(f'{same}{w[same:]}:{code}')
        was = w
    marks = ' '.join(short(i) + ':' + ''.join(dict.fromkeys(mark(x) for x in [*h.also, *h.hears])) for i, h in enumerate(hits) if h.also or h.hears)
    return rows, places, out, marks


LIMIT = 420_000   # bytes. The search has to open fast on a slow phone, so the list may not grow past this.


def write_index(M):
    hand, hits = collect(M)
    for room in (90, 70, 50, 0):   # when it gets too big, the lines under the steps get shorter first
        for h in hits:
            if h.kind == 'step' and len(h.say) > room:
                h['say'] = sentences(h.say, room) if room else ''
        size = _write(M, hand, hits)
        if size['bytes'] < LIMIT - 5000:
            return size
        print(f"The search list is {size['bytes']:,} bytes and may be {LIMIT:,}. Leaving the steps {room} letters did not do it.")
    return size


def charts(hand, at):
    """Where refrigerants boil, for the quick answers: "410a 118 psi". R-410A and R-454B are the charts the lessons use, the rest is src/pressures.json."""
    air, gas = 14.696, json.loads((ROOT / 'src/pressures.json').read_text(encoding='utf-8'))
    gas.pop('about')
    own = re.search(r'const CHART=(\[\[.*?\]\]);', (ROOT / 'rig/cycle.js').read_text(encoding='utf-8'))
    maker = re.search(r"const VAPOR=\{.*?'R-454B':(\[.*?\])", (ROOT / 'course/course.js').read_text(encoding='utf-8'))
    if own:
        pairs = json.loads(own[1])
        gas['R-410A'] = {'t': [t for t, _ in pairs], 'p': [round(p + air, 3) for _, p in pairs], 'own': 1}
    if maker:
        dew = json.loads(maker[1])
        gas['R-454B'] = {'t': [32 + 2 * i for i in range(len(dew))], 'v': [round(p + air, 3) for p in dew]}
    if not own or not maker:
        print('The pressure chart of the lessons was not found, so the search answers no pressures for ' + ' and '.join(n for n, m in (('R-410A', own), ('R-454B', maker)) if not m) + '.')
    usual = gas['R-22']['t']
    for g in gas.values():
        if g['t'] == usual:
            del g['t']
    return {'t': usual, 'gas': dict(sorted(gas.items(), key=lambda x: (int(re.search(r'\d+', x[0])[0]), x[0]))), 'said': hand['gas']['said'], **{k: [at[{'s:': 'symptom', 'p:': 'page'}.get(x[:2], 'step'), re.sub('^[sp]:', '', x)] for x in hand['gas'][k]] for k in ('learn', 'super', 'sub')}}


def _write(M, hand, hits):
    rows, places, vocabulary, marks = pack(hits)
    count = Counter(h.kind for h in hits)
    steps = Counter(h.id.split('#')[0] for h in hits if h.kind == 'step')
    at = {(h.kind, h.id): i for i, h in enumerate(hits)}
    data = {**({'sources': 1} if (ROOT / 'sources.html').exists() else {}), 'kinds': [[k, count[k]] for k in KINDS if count[k]], 'show': [at['part', n] for n in hand['show'] if ('part', n) in at], 'want': [at['page', n] for n in hand['want'] if ('page', n) in at],
            'pics': ''.join('x' if (ROOT / f'assets/find/small/{dash(h.name)}.webp').exists() else '-' for h in hits if h.kind == 'part'), 'steps': [[h.id, steps[h.id]] for h in hits if h.kind == 'lesson'], 'hvac': len(M.MODULES),
            'ask': [h.id for h in hits if h.kind == 'question'], 'places': places, 'starts': STARTS, 'says': hand['says'], 'es': hand['es'], 'charts': charts(hand, at), 'rows': '\n'.join(rows), 'marks': marks, 'words': ' '.join(vocabulary)}
    text = '/* Made by make_index.py from the site itself and src/slang.json. Do not edit. */\nwindow.FindIndex=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    (ROOT / 'index.data.js').write_text(text, encoding='utf-8')
    return {'bytes': len(text.encode()), 'hits': len(hits), 'words': len(vocabulary), **{k: len(json.dumps(v, ensure_ascii=False).encode()) for k, v in data.items()}}
