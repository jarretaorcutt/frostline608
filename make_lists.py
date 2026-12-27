"""The two long lists: sources.html, everything the site leans on, and skills.html, what a student learns to do and where. make_site.py calls sources_page() and skills_page() in every build.

The words of the sources are in src/sources.json and src/sources/, the skills in src/skills.json, and which question asks which skill in src/assign.json. Nothing is typed twice: every count here is counted.
Both pages are plain lists in drawers. They read and print without a script. lists.js adds the search and, on the skills, where the student stands. lists.css is how they look.
"""
from collections import Counter
from html import escape
import re

import make_sheets

# kind in src/sources.json: the name of the drawer and one line on what is in it
KINDS = [
    ('law', 'The law', 'Federal, state and town rules, and the notices that changed them.'),
    ('government', 'Government', 'What EPA, OSHA, the Department of Energy and other agencies publish: guides, test topics, data.'),
    ('standard', 'Standards', 'What the trade agrees on: ASHRAE, ACCA, AWS, NFPA and others. Many are sold, so some links open a summary.'),
    ('maker', 'Makers', 'Manuals, data sheets and drawings of real machines and tools.'),
    ('research', 'Research', 'Papers, measurements and field studies.'),
    ('school', 'Schools and training', 'Universities, colleges and training groups.'),
    ('book', 'Books', 'Textbooks and handbooks. They are under copyright, so we cite them and do not copy them.'),
    ('trade', 'Trade press', 'Magazines, trade groups, suppliers and news.'),
]


def many(n, one, more=None):
    return f'{n:,} {one if n == 1 else more or one + "s"}'


def natural(text):
    """82.9 stands before 82.10."""
    return [int(p) if p.isdigit() else p for p in re.split(r'(\d+)', text.lower())]


def bare(url):
    return re.sub(r'^https?://(www\.)?', '', (url or '').split('#')[0]).rstrip('/').lower()


def day(iso):
    y, m, d = iso.split('-')
    return f'{"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()[int(m) - 1]} {int(d)}, {y}'


def find_box(label, hint, chips):
    """The search and the buttons that narrow the list. Hidden until lists.js is there."""
    buttons = ''.join(f'<button type="button" data-only="{key}" aria-pressed="{"false" if key else "true"}">{escape(name)}</button>' for key, name in chips)
    return (f'<div class="lsFind" hidden><label for="find">{label}</label><input id="find" type="search" autocomplete="off" spellcheck="false" placeholder="{escape(hint)}">'
            f'<div class="lsChips" role="group" aria-label="Show">{buttons}</div><output for="find" aria-live="polite"></output></div>')


def drawer(key, name, say, rows):
    say = f'<p class="lsSay">{escape(say)}</p>' if say else ''
    return f'<details id="{key}"><summary><h2>{escape(name)}</h2><span>{len(rows)}</span></summary>{say}<ul>{"".join(rows)}</ul></details>'


# ---------- sources ----------
def all_sources(M):
    """Every source once: the shared lists, and what only the data center page names."""
    out, at = {k: dict(s) for k, s in M.CITED.items()}, {}
    for key, s in out.items():
        for url in [s.get('url'), *s.get('more', [])]:
            if url:
                at.setdefault(bare(url), key)
    home = {}   # the key a source of the data center page has here
    for key, s in M.DEEPER['sources'].items():
        have = at.get(bare(s['url']))
        if not have:
            have = 'dc-' + key
            kind = s['kind'] if any(s['kind'] == k for k, *_ in KINDS) else 'trade'
            out[have] = {**{f: s[f] for f in ('title', 'by', 'year', 'url', 'opened') if s.get(f)}, 'kind': kind, 'note': ''}
        home[key] = have
    return out, home


def behind(M, home):
    """{source: the pages it stands behind}, as (name, address), in the order of the course. And the sources a question, a step or a skill names itself."""
    spots, named = {}, set()

    def put(key, name, href):
        if (name, href) not in spots.setdefault(key, []):
            spots[key].append((name, href))
    ours = {}
    for key, s in M.CITED.items():
        for also in s.get('also', []):
            shelf, _, place = also.partition(':')
            if shelf == 'library':
                ours[place] = key
    for m in M.MODULES:
        page = (m['title'], f'course/{m["slug"]}.html')
        for place, _ in m['read']:
            key = place if place in M.CITED else ours.get(place)
            if key:
                put(key, *page)
        for key in cites_in(M.EXTRA.get(m['slug'], {})):
            named.add(key)
            put(key, *page)
    for slug, x in M.EXTRA.items():
        if slug.startswith('bench-'):
            for key in cites_in(x):
                named.add(key)
                put(key, 'Recovery bench', 'bench.html')
    for q in M.data('src/exam/bank.json')['questions'] + M.data('src/exam/more.json')['new']:
        for c in q.get('src', []):
            key = c if isinstance(c, str) else c[0]
            named.add(key)
            put(key, 'Practice exam', 'exam.html')
    for key in home.values():
        put(key, 'Data centers as neighbors', 'data-center.html')
    for k in M.SKILLS.values():
        named.update(c[0] for c in k.get('src', []))
    return spots, named


def idle(M):
    """The sources nobody has read and nothing on the site uses. They stay in src/sources.json as notes to ourselves, and no page or search shows them."""
    have, home = all_sources(M)
    spots, named = behind(M, home)
    # Some files name a source by its id or by its address and not in a list of their own: the library, the towns, the lab planner, the simulator.
    text = ''.join(f.read_text('utf8') for f in [M.ROOT / n for n in ('src/library.json', 'src/skills.json', 'src/exam/bank.json', 'system/places.js', 'references.js')] + sorted((M.ROOT / 'studio/data').glob('*.json')))
    there = {bare(u) for u in re.findall(r'https?://[^\s"\'<>`\\]+', text)}
    return {k for k, s in have.items() if not s.get('opened') and k not in spots and k not in named and f'"{k}"' not in text
            and not any(bare(u) in there for u in [s.get('url'), *s.get('more', [])] if u)}


def cites_in(x):
    """The sources one file of src/extra names, in order."""
    out = []
    for stop in x.get('stops', {}).values():
        for c in stop.get('src', []) + (stop.get('deep') or {}).get('src', []) + [c for m in stop.get('more', []) for c in m.get('src', [])]:
            if c[0] not in out:
                out.append(c[0])
    return out


def source_row(M, key, s, spots):
    url = s.get('url') or (M.cited(key).get('url') if key in M.CITED else '')
    title = f'<a href="{escape(url)}">{escape(s["title"])}</a>' if url else f'<b>{escape(s["title"])}</b>'
    year = s.get('edition') or s.get('year')
    by = escape(s['by']) + (f', {escape(str(year))}' if year else '') + (f', ISBN {escape(s["isbn"])}' if s.get('isbn') else '')
    if s.get('copy'):
        by += '. The link opens a copy' + (f' at {escape(s["copy"])}' if re.fullmatch(r'[\w-]+(\.[\w-]+)+', s['copy']) else '')
    note = f'<p>{escape(s["note"].rstrip("."))}.</p>' if s.get('note') else ''
    pages = spots.get(key, [])
    links = ', '.join(f'<a href="{h}">{escape(n)}</a>' for n, h in pages[:4]) + (f' and {len(pages) - 4} more' if len(pages) > 4 else '')
    links = f'<p class="lsAt">Behind: {links}</p>' if pages else ''
    read = f'Read {day(s["opened"])}' if s.get('opened') else '<em>Further reading: open it to learn more</em>'
    return f'<li id="{key}" data-k="{"read" if s.get("opened") else "not"}">{title}{note}<p class="by">{by}. {read}.</p>{links}</li>'


def count(M):
    """How many sources stand right under a question, a step or a skill: the number the sources page begins with."""
    return len(behind(M, all_sources(M)[1])[1])


def sources_page(M):
    have, home = all_sources(M)
    spots, named = behind(M, home)
    for k in idle(M):
        del have[k]
    read = sum(bool(s.get('opened')) for s in have.values())
    law = [s for s in have.values() if s['kind'] == 'law']
    lost = sorted({s['kind'] for s in have.values()} - {k for k, *_ in KINDS})
    assert not lost, f'src/sources.json: make_lists.py has no drawer for the kind {lost}'
    drawers = []
    for kind, name, say in KINDS:
        mine = sorted((k for k, s in have.items() if s['kind'] == kind), key=lambda k: natural(have[k]['title'] if kind in ('law', 'book') else have[k]['by'] + ' ' + have[k]['title']))
        if mine:
            drawers.append(drawer('kind-' + kind, name, say, [source_row(M, k, have[k], spots) for k in mine]))
    listed = len(have)
    good = sum(bool(have[k].get('opened')) for k in named)
    body = f"""<body class="hub lists">
{M.bar('sources.html')}
<main id="main">
<section class="lsTop"><div>
<h1>Where the numbers come from</h1>
<p class="say">{many(len(named), 'source')} stand right under a question, a step or a skill. We have read {good} of them. Look one up, open it, and check us.</p>
</div>
<aside class="lsTell"><h2>Find a mistake? Tell us.</h2><p>Say where it is, what is right, and where you saw it. We fix it and write it down in the <a href="{M.REPO}/blob/main/CORRECTIONS.md">list of corrections</a>.</p><p><a class="button" href="{{tell}}" target="_blank" rel="noopener">Tell us<span class="sr"> (opens a form on GitHub in a new tab)</span></a></p></aside>
</section>
<section class="lsHow" aria-labelledby="how"><h2 id="how">How we check</h2>
<ol>
<li><b>We go to the rule itself.</b> For a law we read the text of the law, not somebody’s summary of it. We have read {sum(bool(s.get('opened')) for s in law)} of the {len(law)} laws on this list that way.</li>
<li><b>We work the numbers out again.</b> Refrigerant pressures and temperatures are checked with <a href="#coolprop">CoolProp</a>, an open library that scientists use.</li>
<li><b>We draw claims at random.</b> On December 24, 2026 we checked 80 claims from the exam, the lessons and the deeper pages. 76 held. In the other four, the source we had named did not say it, or the page number was off. Those four are corrected. For some of the 76 we could not open the page itself that day, so we relied on a saved copy, a second source or our own notes.</li>
<li><b>We mark what we have read.</b> We have opened and read {read:,} of the {listed:,} sources below ourselves, and each one shows the day. The rest are marked <em>Further reading</em>. We know those from a search result or from another page that quotes them. Open one to learn more.</li>
</ol>
<p class="fine">Frostline was built with AI-assisted development, and AI helped with this checking too. That is one more reason to look things up yourself. On a real job, the equipment’s own manual and your local code come first.</p>
</section>
<section class="lsList" aria-labelledby="list"><h2 class="sr" id="list">All sources</h2>
{find_box('Find a source', 'leak repair, Trane, 40 CFR 82.156', [('', 'All'), ('read', 'Read by us'), ('not', 'Further reading')])}
<div class="lsGroups">{''.join(drawers)}</div>
<p class="fine">Looking for a book to start with? <a href="library.html">The library</a> sorts the best ones by the question you have.</p>
</section>
</main>
{M.FOOT}
<script src="lists.js"></script>
</body>"""
    return M.page('sources.html', 'Sources: where every number on Frostline comes from | Frostline', f'{listed:,} laws, standards, manuals, studies and books behind a free HVAC/R course, sorted and searchable. What each one backs, which ones we read ourselves, and how to report a mistake.',
                  ['site.css', 'lists.css'], body, 'CollectionPage', {'about': {'@type': 'Thing', 'name': 'Heating, ventilation, air conditioning and refrigeration'}})


# ---------- skills ----------
def asked(M, things):
    """{skill: [(name, address)]}: everything outside a lesson step that asks for it."""
    bank = M.data('src/exam/bank.json')
    topic = {'exam/' + q['id']: f'{q["section"]}.{q["topic"]}' for q in bank['questions']}
    title = {m['slug']: m['title'] for m in M.MODULES}
    places = {'house': 'the house', 'school': 'the school', 'data': 'the data center', 'hospital': 'the hospital', 'kitchen': 'the kitchen', 'cold': 'cold storage', 'shop': 'the shop', 'mine': 'the mine'}
    out = {}
    for key, ids in by_skill(M).items():
        spots, exam = [], Counter()

        def put(name, href):
            if (name, href) not in spots:
                spots.append((name, href))
        for id in ids:
            first, _, rest = id.partition('/')
            if id in topic:
                exam[topic[id]] += 1
            elif first in title:
                if rest.startswith('check-'):
                    put(f'Check yourself: {title[first]}', f'course/{first}.html#check')
            elif first == 'lab':
                k = rest.split('/')[0]
                put(f'Lab design: {M.LABS[k]["title"]}' if k in M.LABS else 'Lab Design Studio', f'design.html#{k}' if k in M.LABS else 'design.html')
            elif first == 'walk':
                walk = things.get('walk/' + rest.split('/')[0])
                put(f'Go inside: {walk["t"]}' if walk else 'Go inside', walk['h'] if walk else 'inside.html')
            elif first == 'system' or first.startswith('system-'):
                at = rest.split('/')[0] if first == 'system' else first.split('-')[1]
                put(f'Design the System: {places[at]}', f'system.html#{at}')
            elif first == 'fault':
                put('Find the fault', 'faults.html')
            elif first == 'sim':
                put('The simulator', 'simulator.html')
            elif first.startswith('bench'):
                put('Recovery bench', 'bench.html')
        if exam:
            spots.insert(0, (many(sum(exam.values()), 'exam question'), 'exam.html#topic=' + exam.most_common(1)[0][0]))
        out[key] = spots
    return out


def by_skill(M):
    out = {}
    for id, key in M.ASSIGN.items():
        out.setdefault(key, []).append(id)
    return out


def skills_page(M, things):
    book, ask = M.given('skills.json', {'say': {}, 'strands': [], 'skills': []}), asked(M, things)
    say, epa = book['say'], book['standards']['epa608']
    rows, count, topics, shop = {}, Counter(), set(), {}
    for s in make_sheets.sheets(M):
        for key in s['skills']:
            shop.setdefault(key, []).append(s)
    stops = {f'lesson/{m["slug"]}': {M.step_slug(t) for t in M.step_titles(m['slug'])} for m in M.MODULES} | {f'bench/{slug}': {M.step_id(t) for t in x['stops']} for slug, x in M.EXTRA.items() if slug.startswith('bench-')}
    link = lambda name, href: f'<a href="{escape(href)}">{escape(name)}</a>'
    for key, k in M.SKILLS.items():
        lines, kinds = [], ['all']
        taught = []   # [lesson or bench part, its first step on this skill, how many steps]
        for at, step in M.TEACH.get(key, []):
            real = step in stops.get(at, ())   # a drill inside a lesson, such as charging/faults-6, has no address of its own
            old = next((t for t in taught if t[0] == at), None)
            if not old:
                taught.append(old := [at, '', 0])
            if real:
                old[1], old[2] = old[1] or step, old[2] + 1
        if k.get('gap'):
            kinds.append('gap')
            lines.append(f'<p class="lsGap">{escape(say["gap"])}</p>')
        elif taught:
            lines.append('<p><b>Taught in</b> ' + ', '.join(link(('Recovery bench: ' if at.startswith('bench/') else '') + things[at]['t'], things[at]['h'] + (('/' if '#' in things[at]['h'] else '#') + step if step else '')) + (f' ({many(n, "step")})' if n else '') for at, step, n in taught) + '</p>')
        if ask.get(key):
            lines.append('<p><b>Practice and test</b> ' + ', '.join(link(*a) for a in ask[key]) + '</p>')
        if key in shop:
            lines.append('<p><b>In the shop</b> ' + ', '.join(link('Lab sheet: ' + s['name'], 'lab-sheets.html#' + s['slug']) for s in shop[key]) + '</p>')
        if k.get('exam'):
            lines.append(f'<p class="lsGap">{escape(say["exam"])}</p>')
        whole, part = k['maps'].get('epa608', []), (k.get('part') or {}).get('epa608', [])
        if whole or part:
            kinds.append('epa')
            topics.update(whole + part)
            under = {}
            for t in whole + part:
                under.setdefault(epa['in'][t].split(':')[0], []).append(escape(epa['items'][t].rstrip('.')) + (' <i>(in part)</i>' if t in part else ''))
            lines.append('<div class="lsEpa"><b>On the EPA 608 test</b><ul>' + ''.join(f'<li><span>{escape(name)}:</span> {"; ".join(l)}</li>' for name, l in under.items()) + '</ul></div>')
        if k.get('src'):
            lines.append('<p class="lsSrc"><b>Sources</b> ' + ', '.join(link(M.CITED[c[0]].get('short') or M.CITED[c[0]]['title'], 'sources.html#' + c[0]) + (f' ({escape(c[1])})' if len(c) > 1 and c[1] else '') for c in k['src']) + '</p>')
        tags = [say[k['level']]] if k.get('level') in ('more', 'teacher') else []
        if k.get('hands'):
            kinds.append('hands')
            tags.append('Hands-on')
        count.update(kinds)
        if not k.get('gap'):
            count['taught' if taught else 'practice'] += 1
        rows.setdefault(k['strand'], []).append(
            f'<li id="{key}" data-k="{" ".join(kinds)}"><div><h3>{escape(k["can"])}</h3><p class="by">{escape(k.get("trade", ""))}</p>' + (f'<p class="lsTags">{"".join(f"<span>{escape(t)}</span>" for t in tags)}</p>' if tags else '') + f'</div><div>{"".join(lines)}</div></li>')
    # A new list from EPA can open a hole again. Until somebody writes the question, the page says so.
    asks = f'Our practice exam asks every one of EPA’s {len(epa["items"])} topics. Where it says “in part”, another skill has the rest.' if len(topics) == len(epa['items']) and not epa['holes'] else f'Our questions ask {len(topics)} of EPA’s {len(epa["items"])} topics, some of them only in part.'
    drawers = ''.join(drawer('group-' + s, name, '', rows[s]) for s, name in M.STRANDS.items() if s in rows)
    body = f"""<body class="hub lists skillList">
{M.bar('skills.html')}
<main id="main">
<section class="lsTop"><div>
<h1>What you learn to do</h1>
<p class="say">{count['all']} skills in {len(rows)} groups: what a technician should be able to do, and where you learn it here.</p>
</div>
<aside class="lsTell"><h2>How much is here</h2><ul class="lsSum"><li><b>{count['taught']}</b> taught step by step</li><li><b>{count['practice']}</b> practiced or tested, with no step of their own yet</li><li><b>{count['gap']}</b> not taught here yet</li></ul></aside>
</section>
<section class="lsHow" aria-labelledby="how"><h2 id="how">How to read this list</h2>
<ul>
<li>{escape(say['scope'])}</li>
<li><b>Hands-on</b> marks {count['hands']} skills you have to do with your hands. Here you see them on a screen. Your teacher signs off the real thing, on a <a href="lab-sheets.html">lab sheet</a>.</li>
<li>{count['epa']} skills belong to the <a href="{escape(epa['url'])}">EPA Section 608 test topics</a>. {asks} The wording of the topics is EPA’s. {escape(say['checked'])}</li>
<li data-you hidden>The marks show where you stand, from <a href="report.html">your record</a> in this browser. Nobody else sees them.</li>
</ul></section>
<section class="lsList" aria-labelledby="list"><h2 class="sr" id="list">All skills</h2>
{find_box('Find a skill', 'superheat, leak, brazing', [('', 'All'), ('epa', 'On the EPA 608 test'), ('hands', 'Hands-on'), ('gap', 'Not here yet')])}
<div class="lsGroups">{drawers}</div>
<p class="fine">Teachers: <a href="class.html">the class page</a> shows which of these skills each student has down, and which need work. Something missing or wrong? <a href="{{tell}}" target="_blank" rel="noopener">Tell us<span class="sr"> (opens a form on GitHub in a new tab)</span></a>.</p>
</section>
</main>
{M.FOOT}
<script src="lists.js"></script>
</body>"""
    return M.page('skills.html', 'HVAC/R skills list with lessons and EPA 608 topics | Frostline', f'{count["all"]} heating, cooling and refrigeration skills in {len(rows)} groups. Where each one is taught and tested, which EPA Section 608 topic it belongs to, and what is not covered yet.',
                  ['site.css', 'lists.css'], body, ['CollectionPage', 'LearningResource'], {'educationalLevel': 'Postsecondary', 'learningResourceType': 'Competency list', 'teaches': [M.STRANDS[s] for s in rows]})
