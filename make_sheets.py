"""make_sheets.py : the lab sheets. One file in src/sheets is one page for the student and one for the teacher.
make_site.py calls sheets_page(). tests/sheets.js checks the texts and the sums, tests/sheets_page.py the page and what comes out of the printer."""
import json
import re
from html import escape

# What the strip at the top says. A student never puts a meter on more than 24 volts, so there is no strip for that.
POWER = {'none': 'No power needed', 'off': 'Power off and locked out', 'low': 'Dead parts or 24 volts, nothing higher', 'covers': 'Power on, covers on', 'flame': 'Open flame'}
SIGN = {'-': '−', '*': '×', '/': '÷'}


def sheets(M):
    """Every sheet there is, in the order of the course. A sheet belongs to the lesson of its own name, or to the one it names under lesson: then a lesson has two, and "ahead" puts it before the other one."""
    every = [{'slug': f.stem, 'lesson': f.stem, **json.loads(f.read_text(encoding='utf-8'))} for f in sorted((M.ROOT / 'src/sheets').glob('*.json'))]
    return [s for _, slugs, *_ in M.GROUPS for slug in slugs for s in sorted((s for s in every if s['lesson'] == slug), key=lambda s: (not s.get('ahead'), s['slug'] != slug))]


def shop(M, slug):
    """The way from a lesson to its lab sheets. rig/play.js takes the same links for the last card of the 3D lesson."""
    mine = [s for s in sheets(M) if s['lesson'] == slug]
    if not mine:
        return ''
    rows = ''.join(f'<li><a href="{{up}}lab-sheets.html#{s["slug"]}">{escape(s["name"])}</a><span>{escape(POWER[s["power"]])}, about {s["min"]} min</span></li>' for s in mine)
    return f'<section class="shop" id="shop"><h2>Now do it in the shop</h2><p>One page to take to a real machine with your teacher. Write down what you measure, work it out, and get it signed.</p><ul>{rows}</ul></section>\n'


def tokens(of):
    """The names, numbers and signs of a sum such as (3*wet-80-out)/2."""
    return re.findall(r'[a-z]\w*|\d+(?:\.\d+)?|[-+*/()]', of)


def field(f, more=''):
    """One reading: a name, a line to write on and its unit. Without a unit it is a word, so the line is longer."""
    key, name, unit = f[:3]
    return f'<label class="fd{"" if unit else " wd"}{more}"><span>{escape(name)}</span><input data-k="{key}" autocomplete="off"{" inputmode=decimal" if unit else ""}>' + (f'<i>{escape(unit)}</i>' if unit else '') + '</label>'


def formula(of, names):
    """The sum in words, with room for each reading."""
    row = ''
    for t in tokens(of):
        if t in names:
            row += f'<span class="v" data-v="{t}">{escape(names[t])}<u></u></span>'
        else:
            row += t if t in '()' else f' {SIGN.get(t, t)} '
    row = re.sub(r'\s+', ' ', row).strip().replace('( ', '(').replace(' )', ')')
    return re.sub(r'([−×÷+]) (?=\d)', '\\1\u00a0', row)   # A sign and the number after it stay on one line.


def one(M, s, by):
    """The two pages of one sheet."""
    slug, lesson = s['slug'], by[s['lesson']]
    names = {f[0]: f[1] for _, fields, *_ in s['do'] for f in fields}
    li = lambda l: ''.join(f'<li>{escape(x)}</li>' for x in l)
    head = lambda kind: f'<header><p class="mark">{LOGO}Frostline</p><p class="kind">{kind}</p></header>'
    foot = f'<footer>{M.cites(s["src"], True)}<p>By Jarret Orcutt, jarretaorcutt.github.io/frostline608. For practice with a teacher beside you. The manual of your own unit comes first.</p></footer>'
    pic = s.get('pic')
    shot = ''
    if pic and (M.ROOT / f'assets/sheets/{slug}.webp').exists():
        dots = ''.join(f'<b style="left:{x}%;top:{y}%">{n}</b>' for n, x, y, *_ in pic['dots'])
        # A number that would hide its part stands beside it, with a line to it.
        lines = ''.join(f'<path d="M{x} {y}L{to[0]} {to[1]}"/>' for _, x, y, *to in pic['dots'] if to)
        dots = (f'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{lines}</svg>' if lines else '') + dots
        shot = f'<figure><img src="assets/sheets/{slug}.webp" alt="{escape(pic["alt"])}" width="{pic["w"]}" height="{pic["h"]}" loading="lazy" decoding="async">{dots}</figure>'
    steps = ''
    for text, fields, *more in s['do']:
        rules = f' data-see="{escape(json.dumps(more[0], ensure_ascii=False))}"' if more else ''
        steps += f'<li{rules}><p>{escape(text)}</p>' + (f'<div class="in">{"".join(field(f) for f in fields)}</div>' if fields else '') + ('<p class="see" role="status"></p>' if more else '') + '</li>'
    sums = ''.join(f'<li data-of="{escape(of)}" data-dp="{(more[1] if len(more) > 1 else 0)}" data-see="{escape(json.dumps(more[0] if more else [], ensure_ascii=False))}"><p class="f"><b>{escape(name)}</b> = {formula(of, names)}</p>'
                   f'<label class="fd res"><span class="sr">{escape(name)}</span>=<input data-k="{key}" inputmode="decimal" autocomplete="off"><i>{escape(unit)}</i></label><p class="see" role="status"></p></li>' for key, name, of, unit, *more in s['sum'])
    asks = ''.join(f'<li><p>{escape(q)}</p><textarea data-k="ask{i}" rows="2" aria-label="Your answer to question {i}"></textarea></li>' for i, (q, _) in enumerate(s['ask'], 1))
    skills = ''.join(f'<tr><th scope="row">{escape(M.SKILLS[k]["can"])}</th>' + ''.join(f'<td><input type="checkbox" data-k="{k}-{c}" aria-label="{w}: {escape(M.SKILLS[k]["can"])}"></td>' for c, w in (('help', 'With help'), ('own', 'Alone'))) + '<td><u></u></td></tr>' for k in s['skills'])
    t = s['teacher']
    answers = ''.join(f'<li><p><b>{escape(q)}</b> {escape(a)}</p></li>' for q, a in s['ask'])
    return f'''<article class="lab" id="{slug}" aria-labelledby="{slug}-t">
<p class="labTop"><a href="course/{s["lesson"]}.html">See it in 3D first: {escape(lesson["title"])}</a></p>
<section class="pp">
{head('Lab sheet')}
<div class="ttl"><div><h2 id="{slug}-t">{escape(s["name"])}</h2><p class="goal">{escape(s["goal"])}</p><p class="facts"><span class="pw {s["power"]}">{escape(POWER[s["power"]])}</span> <span>{s["min"]} minutes</span> <span>{escape(s["team"])}</span></p></div><div class="qr" data-qr="lab-sheets.html#{slug}" hidden></div></div>
<div class="who"><label>Name<input data-k="name" data-all autocomplete="name"></label><label>Date<input data-k="date" autocomplete="off"></label><label>Make and model<input data-k="unit" autocomplete="off"></label></div>
<div class="two{"" if shot else " bare"}">{shot}<div class="need"><h3>You need</h3><ul>{li(s["need"])}</ul></div><div class="first"><h3>Before you start</h3><ul>{li(s["first"])}</ul><p class="ok">Teacher checked us<u></u></p></div></div>
<h3>Do it</h3>
<ol class="do">{steps}</ol>
<h3>Work it out</h3>
<ul class="sum">{sums}</ul>
<h3>What does it tell you?</h3>
<ol class="ask" type="a">{asks}</ol>
<table class="can"><thead><tr><th scope="col">Can you do it?</th><th scope="col">With help</th><th scope="col">Alone</th><th scope="col">Teacher</th></tr></thead><tbody>{skills}</tbody></table>
{foot}
</section>
<section class="pp key" aria-label="For the teacher: {escape(s["name"])}">
{head('For the teacher')}
<h2>{escape(s["name"])}</h2>
<h3>Set it up</h3><ul>{li(t["set"])}</ul>
<h3>Good numbers</h3><ul>{li(t["good"])}</ul>
<h3>Watch for</h3><ul>{li(t["watch"])}</ul>
<h3>Answers</h3><ol class="ans" type="a">{answers}</ol>
{foot}
</section>
</article>'''


LOGO = '<svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><path fill="none" stroke="#00606f" stroke-width="5" stroke-linecap="round" d="M32 6v52M9.500 19l45 26M9.500 45l45-26"/></svg>'


def sheets_page(M):
    every, by = sheets(M), {m['slug']: m for m in M.MODULES}
    pick = ''
    for name, slugs, *_ in M.GROUPS:
        mine = ''.join(f'<li><a href="#{s["slug"]}"><img src="assets/sheets/small/{s["slug"]}.webp" alt="" width="84" height="56" loading="lazy" decoding="async"><b>{escape(s["name"])}</b><span>{escape(by[s["lesson"]]["title"])}, {s["min"]}&nbsp;min</span></a></li>' for s in every if s['lesson'] in slugs)
        pick += f'<section><h3>{escape(name)}</h3><ul>{mine}</ul></section>' if mine else ''
    signed = len({k for s in every for k in s['skills'] if M.SKILLS[k].get('hands')})
    cites = M.cites([['cfr82-161', 'paragraph (a)'], ['cfr82-152', 'Apprentice'], ['epacert', '']], True)
    body = f'''<body class="hub labPage">
<script>document.documentElement.classList.add('js')</script>
{M.bar('lab-sheets.html')}
<main id="main" data-sheets>
<section class="labHead"><h1>Lab sheets</h1>
<p class="say">One page for the shop after each 3D lesson. Students write down what they measure. The page checks the sums from their own numbers, and you sign what they can do.</p>
<details class="labHow"><summary>For teachers: how to run one</summary><ul>
<li><b>On paper or on a phone.</b> Print one for each student, or let them scan the code in the corner and type.</li>
<li><b>Dead, or 24 volts.</b> Students put a meter on nothing higher. If a sheet needs more, you measure and they write.</li>
<li><b>Gauges take a card.</b> EPA counts putting on a hose as a technician’s work. That is you, or a registered apprentice while you watch the whole time. An empty trainer lets everybody practice the hookup.{cites}</li>
<li><b>Your unit’s manual wins.</b> The good numbers on your page come from the sources named under it. Use them to compare.</li>
<li><b>Initials last.</b> Sign a skill when you saw it done. The {len(every)} sheets have a line for {signed} hands-on skills.</li>
</ul></details></section>
<div class="labTwo">
<nav class="labPick" aria-label="Pick a sheet">{pick}</nav>
<div class="labs">
<div class="labDo" hidden><button type="button" class="button" data-do="blank">Print it blank</button><button type="button" class="button quiet" data-do="mine" hidden>Print with my numbers</button><button type="button" class="button quiet" data-do="key" aria-expanded="false">For the teacher</button><button type="button" class="link" data-do="clear" hidden>Clear my numbers</button><button type="button" class="link" data-do="all">Print all {len(every)}</button><button type="button" class="link back" data-do="list">All sheets</button></div>
{"".join(one(M, s, by) for s in every)}
</div></div>
</main>
{M.FOOT}
<script src="qr.js"></script>
<script src="sheets.js" onerror="document.documentElement.classList.remove('js')"></script>
</body>'''
    return M.page('lab-sheets.html', 'HVAC lab sheets: measure, work it out, get it signed | Frostline', f'{len(every)} free lab sheets for HVAC/R classes. Students measure on a real unit, the page checks their sums, and the teacher signs the skill. With answers.',
                  ['site.css', 'sheets.css'], body, ['CollectionPage', 'LearningResource'], {'learningResourceType': 'Lab sheet', 'educationalLevel': 'Postsecondary', 'isAccessibleForFree': True})
