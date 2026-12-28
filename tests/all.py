"""Every test of the site with one command: python tests/all.py

  python tests/all.py                     everything: the quick ones first, then the ones in a browser
  python tests/all.py --quick             only the ones that need no browser (a few minutes)
  python tests/all.py play menu:keys      only these. A name alone means all of its parts
  python tests/all.py --list              the names, without running anything
  python tests/all.py --jobs 3            how many at a time (by itself: half the processor cores, four at most)

Run python make_site.py first. It serves the folder itself, on an address only this computer can reach.
What fails is run once more, alone, because a busy computer can make a browser test miss its moment. Only what fails twice counts.
Each test writes to its own file, and the last lines of the failed ones are printed at the end.
Needs Node, Playwright for Python and Google Chrome."""
import argparse
import functools
import http.server
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TESTS = ROOT / 'tests'
LESSONS = sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
HELPERS = {'load'}   # loaded by other tests


def parts_of_menu():
    """The parts a test file lists for itself, so this list never falls behind."""
    return re.findall(r"'(\w+)':", next(l for l in (TESTS / 'menu.py').read_text('utf8').splitlines() if l.startswith('PARTS =')))


def parts_of_deep():
    line = next(l for l in (TESTS / 'deep.py').read_text('utf8').splitlines() if l.startswith('PARTS ='))
    return re.findall(r'\w+', line[line.index(' in (') + 5:line.rindex(')')])


# name of the file: its parts, and how many seconds one part may take. None: it has no parts.
BROWSER = {
    'site': (['1/4', '2/4', '3/4', '4/4'], 420),
    'menu': (parts_of_menu, 420),
    'find_page': (None, 300),
    'stage': (['home', 'calm', 'folder', 'simulator'], 600),
    'play': (LESSONS, 420),
    'lesson_fit': (LESSONS, 420),
    'again': (LESSONS, 300),
    'jump': (LESSONS, 420),
    'learn': (LESSONS, 300),
    'safety/center': (None, 600),
    'deep': (parts_of_deep, 420),
    'rig_stop': (None, 300),
    'rig_lost': (None, 300),
    'exam_page': (['practice', 'more', 'mock', 'small', '3d'], 600),
    'bench_page': (['recover', 'repair', 'evacuate', 'find-leak', 'find-wet', 'find-oil', 'job', 'mistakes', 'page', 'fit', 'clear', 'written', 'moving'], 600),
    'record_pages': (['lesson', 'tools', 'student', 'shared', 'kept', 'written', 'trouble', 'move', 'list', 'class', 'teacher', 'hostile', 'paper'], 420),
    'school_page': (['link', 'frame', 'closed', 'pick', 'offline', 'old', 'plain', 'greeting', 'lesson', 'walk', 'package', 'carry'], 300),
    'faults_page': (None, 600),
    'deeper_page': (None, 420),
    'keys_page': ([*LESSONS, 'bench', 'call', 'exam'], 420),
    'schools_page': (['page', 'paper', 'promises'], 420),
    'sheets_page': (['page', 'paper', 'work', 'plain'], 420),
    'tour_page': (['stops:1/3', 'stops:2/3', 'stops:3/3', 'keys', 'apart', 'self', 'small', 'folder', 'bare', 'plain'], 420),
    'system': (['desktop', 'wide', 'lessons:1/4', 'lessons:2/4', 'lessons:3/4', 'lessons:4/4', 'tasks', 'phone', 'still'], 600),
    'system_tour': (['desk', 'phone', 'small', 'keys', 'widths:1/2', 'widths:2/2'], 600),
    'inside': (None, 900),
    'studio': (None, 900),
    'release': (None, 600),
    'playthrough': (None, 600),
    'service_calls': (None, 600),
    'workshop': (None, 600),
}
NO_ADDRESS = {'release', 'playthrough', 'service_calls', 'workshop', 'school_page'}   # these open the files themselves


def jobs():
    """(name, command without the address, needs the address, seconds)"""
    for f in sorted(TESTS.glob('*.js')):
        if f.stem not in HELPERS:
            yield f.stem, ['node', str(f)] + (['--so-far'] if f.stem == 'extra' else []), False, 700 if f.stem == 'bench_turns' else 300, 'quick'   # bench_turns plays thousands of jobs and needs five minutes
    for name, (parts, most) in BROWSER.items():
        if not (TESTS / f'{name}.py').is_file():
            continue   # a copy may hold fewer tests than this list
        file = [sys.executable, '-u', str(TESTS / f'{name}.py')]
        for part in (parts() if callable(parts) else parts) or [None]:
            yield name + (f':{part}' if part else ''), file + ([part] if part else []), name not in NO_ADDRESS, most, 'browser'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # Python's own list of waiting callers holds five. A page asks for a hundred files at once, and the rest would be turned away.
    request_queue_size = 256
    daemon_threads = True

    def handle_error(self, *a):
        pass   # a page that was closed while it loaded


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument('only', nargs='*', help='names, or name:part')
    ask.add_argument('--quick', action='store_true')
    ask.add_argument('--list', action='store_true')
    ask.add_argument('--jobs', type=int, default=max(1, min(4, (os.cpu_count() or 2) // 2)))
    ask.add_argument('--logs', help='folder for what each test says')
    ask.add_argument('--url', help='test this address instead of serving the folder')
    a = ask.parse_args()
    todo = [j for j in jobs() if (not a.quick or j[4] == 'quick') and (not a.only or j[0] in a.only or j[0].split(':')[0] in a.only)]
    known = {j[0] for j in jobs()} | {j[0].split(':')[0] for j in jobs()}
    if wrong := [n for n in a.only if n not in known]:
        sys.exit(f'No test is called {", ".join(wrong)}. See --list.')
    if a.list:
        print('\n'.join(j[0] for j in todo))
        return
    logs = Path(a.logs or tempfile.mkdtemp(prefix='frostline-tests-'))
    logs.mkdir(parents=True, exist_ok=True)
    url, server = a.url, None
    if not url:
        server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_address[1]}/'
    print(f'{len(todo)} tests, {a.jobs} at a time. What they say: {logs}', flush=True)
    say, done, bad = threading.Lock(), [0], []

    def run(job, again=False):
        name, cmd, address, most, _ = job
        log = logs / (re.sub(r'\W+', '-', name) + ('-again' if again else '') + '.txt')
        if address:
            cmd = cmd[:3] + [url] + cmd[3:]
        t0 = time.monotonic()
        with open(log, 'w', encoding='utf8') as out:
            try:
                code = subprocess.run(cmd, cwd=ROOT, stdout=out, stderr=subprocess.STDOUT, timeout=most, env={**os.environ, 'PYTHONIOENCODING': 'utf-8', 'PYTHONUTF8': '1'}).returncode
            except subprocess.TimeoutExpired:
                code = f'stopped after {most} s'
        took = round(time.monotonic() - t0)
        lines = [l for l in log.read_text('utf8', errors='replace').splitlines() if l.strip()]
        with say:
            done[0] += not again
            mark = 'ok  ' if code == 0 else 'FAIL'
            print(f'{mark} {name} {took} s' + ('' if code == 0 else f' ({code}) {lines[-1][:200] if lines else ""}') + (' [second time, alone]' if again else f' [{done[0]}/{len(todo)}]'), flush=True)
        return code == 0, log

    t0 = time.monotonic()
    # First everything without a browser, then the browser tests, the long ones first so none of them runs alone at the end.
    for kind in ('quick', 'browser'):
        batch = sorted((j for j in todo if j[4] == kind), key=lambda j: -j[3])
        with ThreadPoolExecutor(a.jobs) as pool:
            bad += [j for j, (ok, _) in zip(batch, pool.map(run, batch)) if not ok]
    twice = []
    for job in bad:
        ok, log = run(job, again=True)
        if not ok:
            twice.append((job[0], log))
    if server:
        server.shutdown()
    for name, log in twice:
        print(f'\n--- {name}: the end of {log}')
        print('\n'.join(log.read_text('utf8', errors='replace').splitlines()[-12:])[-1800:])
    chance = [j[0] for j in bad if j[0] not in {n for n, _ in twice}]
    print(f'\n{len(todo) - len(twice)} of {len(todo)} passed in {round((time.monotonic() - t0) / 60, 1)} minutes.' + (f' Only the second time: {", ".join(chance)}.' if chance else '') + (f' FAILED: {", ".join(n for n, _ in twice)}.' if twice else ''))
    sys.exit(1 if twice else 0)


if __name__ == '__main__':
    main()
