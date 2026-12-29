#!/usr/bin/env python3
"""motywy.json: z czego jest zrobiona gra (motywy i miejsca akcji) na podstawie kategorii artykułu w Wikipedii.

Reguły motywów: motywy-reguly.json (motyw -> wyrażenie regularne na nazwach kategorii bez znaków specjalnych).
Strona dokłada do tego tytuł i gatunek, więc gra bez artykułu też dostaje motyw.
"""
import json, re, sys, urllib.parse
import dane

NOISE = re.compile(r'developed|published|scored|composed|engine|awards?\b|winner|games (?:for|with|using)|only games|articles|wikipedia|cancelled|'
                   r'esports|soundtrack|\b(?:19|20)\d\d video games|video games by|pages|short description|music by|downloadable|expansion|covid|pandemic|controvers|witness protection|planet interactive|strategy first|ninja theory|'
                   r'corporate warfare|magic pockets|windows platform|java platform|live arcade|arcade archives|analysis & development|na platform|fantasy sports|'
                   r'mutant ninja|underwater civili|race-related', re.I)


def cats(lang, titles):
    out, cont = {}, {}
    base = dict(action='query', format='json', formatversion=2, prop='categories', clshow='!hidden', cllimit=500, titles='|'.join(titles))
    while True:
        r = dane.get('https://%s.wikipedia.org/w/api.php' % lang, dict(base, **cont))
        for p in r.get('query', {}).get('pages', []):
            out.setdefault(p['title'], []).extend(c['title'].split(':', 1)[1] for c in p.get('categories', []))
        cont = r.get('continue')
        if not cont:
            return out


def update(force=False):
    info, old = dane.load('info.json', {}), {} if force else dane.load('motywy.json', {})
    rules = {k: re.compile(v) for k, v in dane.load('motywy-reguly.json').items()}
    todo = {}
    for k, i in info.items():
        m = re.match(r'https://(en|pl)\.wikipedia\.org/wiki/(.+)', i.get('w', ''))
        if m and (k not in old or old[k].get('w') != i['w']):
            todo.setdefault(m.group(1), {}).setdefault(urllib.parse.unquote(m.group(2)).replace('_', ' '), []).append((k, i['w']))
    out = {k: v for k, v in old.items() if k in info}
    why = {n: {} for n in rules}
    for lang, t in todo.items():
        ts = list(t)
        for a in range(0, len(ts), 25):
            got = cats(lang, ts[a:a + 25])
            for title in ts[a:a + 25]:
                C = [c for c in got.get(title, []) if not NOISE.search(c)]
                m = {n: min(6, 3 * sum(bool(r.search(dane.norm(c))) for c in C)) for n, r in rules.items()}
                s = [x.group(1) for c in C for x in [re.match(r'(?:Video games|Fiction) set (?:in|on|during) (.+)$', c)] if x]
                for c in C:
                    for n, r in rules.items():
                        if r.search(dane.norm(c)):
                            why[n][c] = why[n].get(c, 0) + 1
                for k, w in t[title]:
                    out[k] = {'w': w, 'm': {n: v for n, v in m.items() if v}, 's': s[:8]}
    if out != dane.load('motywy.json', {}):
        with open(dane.P('motywy.json'), 'w', encoding='utf-8') as f:
            f.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k), json.dumps(out[k], ensure_ascii=False)) for k in sorted(out)) + '\n}\n')
    for n, c in why.items():      # do strojenia reguł
        print('%s: %s' % (n, ', '.join('%s %d' % x for x in sorted(c.items(), key=lambda x: -x[1])[:25])))
    print('motywy: %d gier, nowych %d' % (len(out), sum(len(x) for t in todo.values() for x in t.values())))


if __name__ == '__main__':
    update('--od-nowa' in sys.argv)
