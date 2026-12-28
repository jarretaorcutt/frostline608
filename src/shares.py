"""Makes the picture a link shows when somebody shares it: 1200 by 630, the machine on the right, the name of the page on the left.

Run it after src/posters.py, then run make_site.py:  python src/shares.py [name ...]
It lays the words over the big stills in assets/play, so no 3D page is opened and all of them take a few seconds.
Out: icons/share/NAME.jpg and icons/share/alt.json, which make_site.py reads. A page with no picture of its own keeps the old one.
Needs Playwright for Python and Chrome.
"""
import json
import re
import sys
from html import escape, unescape
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'icons' / 'share'
FREE = 'Free, in your browser. No account.'
# name of the page: the still (a name from assets/play, or a file; after a plus sign a sheet of paper that lies in front of it), the small line, the title, the line under it, what a blind reader hears, and a number that has to stand on that page
PAGES = {
    'index': ('home', '', 'Free HVAC training in 3D', '25 lessons, an EPA 608 practice exam and whole buildings. No account.', 'An air conditioner with glass covers, its refrigerant moving in the pipes', '25'),
    'course': ('cycle', 'Learn the trade', 'All 25 lessons', 'Open the machine, work on it, answer. ' + FREE, 'An air conditioner in a backyard, opened up', '25'),
    'exam': ('exam', 'Pass the 608', 'EPA 608 practice exam', '210 questions. Every answer shown on a machine, with its source.', 'A machine from the practice exam', '210'),
    'bench': ('bench', 'Learn the trade', 'The recovery bench', 'Hook it up, pull the vacuum, find the leak. ' + FREE, 'A service bench with gauges, pump, scale and cylinder', ''),
    'faults': ('faults', 'Learn the trade', 'Find the fault', 'Read the gauges, name the fault, prove it. ' + FREE, 'A machine with gauges on it, ready to be checked', ''),
    'simulator': ('recovery', 'Learn the trade', 'Run a service call', FREE, 'An outdoor unit with a recovery machine, a vacuum pump and refrigerant cylinders', ''),
    'system': ('hospital', 'See how buildings work', 'Design whole buildings', 'A house, a school, a hospital, a data center, a gold mine and more.', 'A hospital opened up to show its ducts and pipes', ''),
    'inside': ('inside-mine', 'See how buildings work', 'Go inside', 'Walk through a hospital, a data center and a gold mine.', 'A tunnel in a gold mine with its air duct', ''),
    'data-center': ('data-first', 'See how buildings work', 'Can a data center be a good neighbor?', 'Noise, water, power and air, with every source linked.', 'A data center with its cooling plant and the houses next to it', ''),
    'design': ('shop', 'See how buildings work', 'Lab Design Studio', 'Plan a safe, accessible training lab. ' + FREE, 'A training shop with its benches and hoods', ''),
    'practice': ('electricity', 'Learn the trade', 'Practice', 'Service calls, gauges, wiring and the EPA 608 exam. ' + FREE, 'The wiring of an air conditioner, laid open', ''),
    'build': ('cold', 'See how buildings work', 'Design it', 'Pick the equipment for a building, then see if it passes.', 'A cold storage building with its roof lifted off', ''),
    'library': ('schematics', 'Look it up', 'The library', 'The books and rules behind every lesson, sorted by the question you have.', 'A wiring diagram and the machine it belongs to', ''),
    'sources': ('lab-safety', 'Look it up', 'Where the numbers come from', 'Every law, standard, manual and book behind the site, and which ones we read.', 'A shop bench with cylinders and tools', ''),
    'skills': ('motors', 'Look it up', 'What you learn to do', '132 skills, where each one is taught, and what is not here yet.', 'An electric motor cut open on a bench', '132'),
    'map': ('home', 'Look it up', 'The whole site', 'Every lesson, machine, building and test on one page.', 'An air conditioner with glass covers, its refrigerant moving in the pipes', ''),
    'class': ('compressors', 'Run a class', 'The class page', 'Hand out work with one link. See who is done and who is stuck. No student accounts.', 'A compressor cut open', ''),
    'lab-sheets': ('superheat + assets/sheet-paper.webp', 'Run a class', 'Lab sheets for the shop', 'One page to print. One job on a real machine, with the sums checked.', 'A filled-in lab sheet in front of an outdoor unit', ''),
    'paper': ('exam', 'Run a class', 'Print an EPA 608 test', 'On paper, with an answer sheet and a key that gives the reasons.', 'A machine from the practice exam', ''),
    'demo': ('assets/city.webp', 'For schools and funders', 'Frostline in five minutes', 'Nine stops on the real site, from a first question to your grade book.', 'A small desert town at dusk, with a school, a hospital and a gold mine in the hill', ''),
    'schools': ('assets/lab-hero.webp', 'For schools and funders', 'Frostline for schools', 'What it costs, what IT will ask, and how scores reach your grade book.', 'A training lab with benches, hoods and tools', ''),
    'safety': ('safety/con-falls.webp', 'Stay safe at work', 'OSHA 10 and OSHA 30 study', '33 safety lessons in 3D, and a practice test. ' + FREE, 'A person in a harness at the edge of a roof', '33'),
    'instructor': ('tubing', 'Run a class', 'For teachers', 'Lesson plans, printed tests, a class page. No student accounts.', 'Tubing tools on a shop bench', ''),
}
CARD = '''<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Schibsted Grotesk';src:url(vendor/schibsted-grotesk.woff2) format('woff2');font-weight:600 900}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#08131d;color:#fff;font-family:'Schibsted Grotesk','Segoe UI',system-ui,sans-serif;position:relative}
.pic{position:absolute;right:0;top:-22px;width:1200px;height:675px;object-fit:cover}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,#08131d 8%,rgba(8,19,29,.93) 31%,rgba(8,19,29,.45) 47%,rgba(8,19,29,0) 62%),linear-gradient(0deg,rgba(8,19,29,.6),rgba(8,19,29,0) 26%)}
.paper{position:absolute;right:86px;top:44px;width:430px;transform:rotate(3.5deg);border-radius:5px;box-shadow:0 26px 60px rgba(0,0,0,.62)}
.mark{position:absolute;left:58px;top:50px;display:flex;align-items:center;gap:16px;font-weight:900;font-size:38px;letter-spacing:-.015em}.mark img{width:46px;height:46px}
.txt{position:absolute;left:58px;bottom:76px;width:530px}.txt p{color:#d5e4ed;font:500 26px/1.36 'Inter','Segoe UI',system-ui,sans-serif;margin-top:18px;max-width:470px;text-wrap:balance}
.txt b{display:block;color:#f0b184;font-size:25px;font-weight:700;margin-bottom:10px}h1{font-size:[size]px;line-height:1.03;font-weight:900;letter-spacing:-.022em;text-wrap:balance}
.pipe{position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(#5d3521,#c07a4e 22%,#ffd9b8 36%,#d98f5f 50%,#8a4e30 74%,#3a2015)}
.pipe i{position:absolute;inset:3px 0;background:linear-gradient(90deg,#ff8f78,#ffc759 30%,#cdeefa 50%,#55eafa 78%,#2a9fc0);opacity:.85}
</style><img class="pic" src="[still]"><div class="shade"></div>[paper]<div class="mark"><img src="assets/mark.svg">FROSTLINE</div><div class="txt">[small]<h1>[title]</h1><p>[line]</p></div><div class="pipe"><i></i></div>'''


def pages():
    """Every page that gets a picture: the ones above and all lessons, with the name and number the lesson page itself shows."""
    found = dict(PAGES)
    for f in sorted((ROOT / 'course').glob('*.html')):
        at = re.search(r'<p class="mnAt"><small>(.*?)</small> <b>(.*?)</b></p>', f.read_text(encoding='utf-8'))
        if at and (ROOT / 'assets' / 'play' / f'{f.stem}-wide.webp').exists():
            small, title = (unescape(x) for x in at.groups())
            found['course/' + f.stem] = (f.stem, small, title, FREE, f'{title}: the machine of this lesson, in 3D', '')
    return found


def main():
    only = [a for a in sys.argv[1:] if not a.startswith('-')]
    OUT.mkdir(parents=True, exist_ok=True)
    note = OUT / 'alt.json'
    alts = json.loads(note.read_text(encoding='utf-8')) if note.exists() else {}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        page = browser.new_page(viewport={'width': 1200, 'height': 630})
        work = ROOT / '.share.html'
        try:
            for name, (still, small, title, line, alt, number) in pages().items():
                slug = Path(name).name
                if only and slug not in only:
                    continue
                if number and number not in (ROOT / f'{name}.html').read_text(encoding='utf-8'):
                    raise SystemExit(f'{name}.html no longer says {number}. Correct the line in src/shares.py.')
                still, _, paper = still.partition(' + ')
                longest = max(map(len, title.split()))
                size = 76 if len(title) < 22 and longest < 11 else 64 if len(title) < 30 and longest < 14 else 56
                work.write_text(CARD.replace('[size]', str(size)).replace('[still]', still if '/' in still else f'assets/play/{still}-wide.webp').replace('[paper]', f'<img class="paper" src="{paper}">' if paper else '').replace('[small]', f'<b>{escape(small)}</b>' if small else '')
                                .replace('[title]', escape(title)).replace('[line]', escape(line)), encoding='utf-8')
                page.goto(work.as_uri())
                page.evaluate('document.fonts.ready')
                page.wait_for_function('[...document.images].every(i=>i.complete&&i.naturalWidth)')
                over = page.evaluate("(e=>[e.scrollWidth-e.clientWidth,document.querySelector('.mark').getBoundingClientRect().bottom-e.getBoundingClientRect().top])(document.querySelector('.txt'))")
                assert over[0] <= 0 and over[1] < -10, (name, 'the words do not fit', over)
                out = OUT / f'{slug}.jpg'
                page.screenshot(path=str(out), type='jpeg', quality=84)
                alts[slug] = alt
                print(f'{slug:14} {out.stat().st_size // 1024} KB')
        finally:
            work.unlink(missing_ok=True)
            browser.close()
    note.write_text(json.dumps(dict(sorted(alts.items())), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
