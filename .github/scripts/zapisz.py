#!/usr/bin/env python3
"""Zapisuje zmiany w repozytorium: python3 zapisz.py "opis".

Dwa przebiegi (zgłoszenie ze strony i długie pobieranie danych) mogą trwać naraz, więc zamiast scalać pliki tekstowo
nakłada na najnowszą wersję tylko te wpisy, które zmienił ten przebieg.
"""
import json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane

ID = {'gry.json': 'id', 'sprzety.json': 'k'}
FILES = ['gry.json', 'sprzety.json', 'info.json', 'nazwy.json', 'dlc.json', 'rozszerzenia.json', 'nieplanowane.json', 'oceny.json', 'top.json', 'motywy.json']


def git(*a, check=True):
    return subprocess.run(('git',) + a, cwd=dane.ROOT, check=check, capture_output=True, text=True)


def index(name, d):
    return {x[ID[name]]: x for x in d} if name in ID else d


def merge(base, mine, theirs):
    out = dict(theirs)
    for k, v in mine.items():
        if k not in base or base[k] != v:
            out[k] = v
    for k in base:
        if k not in mine:
            out.pop(k, None)
    return out


def write(name, d):
    with open(dane.P(name), 'w', encoding='utf-8') as f:
        if name == 'nazwy.json':
            json.dump(d, f, ensure_ascii=False, indent=1)
        elif name in ID:
            f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in d.values()) + '\n]\n')
        else:
            f.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(d[k], ensure_ascii=False)) for k in sorted(d)) + '\n}\n')


def run(msg):
    def head(n):
        r = git('show', 'HEAD:' + n, check=False)
        return index(n, json.loads(r.stdout)) if r.returncode == 0 else {}
    change = {n: (head(n), index(n, dane.load(n))) for n in FILES if os.path.exists(dane.P(n))}
    change = {n: v for n, v in change.items() if v[0] != v[1]}
    # reset cofa zmienione okładki, które już są w repozytorium, więc trzeba je odłożyć i przywrócić
    pics = {}
    for f in git('diff', '--name-only', '--diff-filter=M', 'HEAD', '--', 'o').stdout.split('\n'):
        if f:
            with open(dane.P(f), 'rb') as h:
                pics[f] = h.read()
    git('config', 'user.name', 'github-actions[bot]')
    git('config', 'user.email', '41898283+github-actions[bot]@users.noreply.github.com')
    for i in range(6):
        git('fetch', '-q', 'origin', 'main')
        git('reset', '-q', '--hard', 'origin/main')   # nowe okładki w o/ nie są śledzone, więc zostają
        for f, b in pics.items():
            with open(dane.P(f), 'wb') as h:
                h.write(b)
        for n, (base, mine) in change.items():
            write(n, merge(base, mine, index(n, dane.load(n, [] if n in ID else {}))))
        if change or not os.path.exists(dane.P('gry.xlsx')):
            subprocess.run([sys.executable, dane.P('.github/scripts/excel.py')], check=True)
        git('add', '-A', *[x for x in FILES + ['gry.xlsx', 'o'] if os.path.exists(dane.P(x))])
        if git('diff', '--cached', '--quiet', check=False).returncode == 0:
            print('bez zmian')
            return
        git('commit', '-qm', msg)
        if git('push', '-q', 'origin', 'HEAD:main', check=False).returncode == 0:
            print('zapisane:', ', '.join(change) or 'okładki')
            return
        time.sleep(3 * (i + 1))
    sys.exit('nie udało się zapisać zmian')


if __name__ == '__main__':
    run(sys.argv[1])
