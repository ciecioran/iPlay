#!/usr/bin/env python3
"""Pobiera do dlc.json listę dodatków do każdej gry (Wikidata: „dodatek do”, Steam: DLC gry).

dlc.json: {id gry: {"t": data pobrania, "l": [{"i": id, "n": nazwa, "r": rok, "k": 1 gdy drobiazg}]}}
Raz zapisane dodatki nie znikają, więc zaznaczenia w rozszerzenia.json zawsze mają do czego wskazywać.
"""
import json, os, re, sys, time, urllib.parse
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane
from dane import get, norm, load

MINOR = re.compile(r'^new quest|\bredmod\b|\bmidi\b|sound\s*track|\bost\b|art\s?book|wallpaper|\bskins?\b|costume|outfit|cosmetic|avatar|season pass|expansion pass|year \d pass|\bpass\b|pre-?order|'
                   r'bonus|texture|language|voice|weapon|vehicle|emote|^(?:fc )?points$|coins?\b|credits|currency|deluxe|ultimate|upgrade|'
                   r'digital (?:comic|book|extras|goodies)|\bpacks?\b|\bset\b|bundle|supporter|starter|booster|unlock|editor|\bsdk\b|\bdemo\b|dedicated server|making of|guide', re.I)
MAJOR = re.compile(r'expansion pack|stuff pack|map pack|mission pack|level pack|quest pack|campaign|episode|chapter|\bstory\b|expansion$', re.I)
# nigdy nie są dodatkiem do grania, nawet gdy nazwa brzmi inaczej
JUNK = re.compile(r'\bkit\b|\bcharm\b|attach[eé] case|accessory|\bmasks?\b|katana|pistol|commentary|documentary|comic|\be?book\b|compendium|\bart\b|filter|\bstorage\b|'
                  r'character:|\bskill$|heirlooms|\bgear$|batmobile|3d printer|tourist map|treasure map|\bedition\b|developer tools|immerse|\boffer\b|voucher|\bep\b|\bvo\b|'
                  r'^creations$|essentials|arsenal$|stash$|\bboost\b|cassock|\bextras$|^stuff packs$|unbeeped|charity|coats of arms|teapot|\bsack$|work in progress|costume|soundtrack', re.I)


# rok premiery, gdy Wikidane go nie mają, a Steam nie sprzedaje dodatku osobno; ma pierwszeństwo przed źródłami
ROK = {'Q110160594': 2010, 'Q110160601': 2010, 'Q136817710': 2025, 'Q17489402': 2014, 'Q137775422': 2013, 'Q126870688': 2009,
       'Q26658655': 2016, 'Q26658739': 2016, 'Q26658514': 2016, 'Q123698932': 2023, 'm5': 2009, 'Q127156379': 2011, 'Q28759740': 2010,
       'Q110160974': 2010, 'Q65040551': 2018, 'Q96604631': 2010, 'Q27627847': 2001, 'Q63165006': 2018, 'm6': 2021, 'm14': 2002,
       'Q121889156': 2010, 'Q135920989': 2021, 'Q64577202': 2014, 's237619': 2013, 's2109300': 2023, 's2109315': 2023}
WERSJA = 2      # po zmianie sposobu czytania danych wszystkie listy pobierają się od nowa


def gid(title, i):
    """Wspólny identyfikator gry: różne wydania tej samej gry (np. Fallout 4 i Fallout 4 GOTY) mają jedną listę dodatków."""
    if i.get('w'):
        return re.sub(r'\s+', '_', urllib.parse.unquote(i['w'].rsplit('/wiki/', 1)[1]))
    return 's%s' % i['steam'] if i.get('steam') else norm(title).replace(' ', '-')


def clean(name, game):
    n = re.sub(r'[™®©]', '', name).strip()
    for g in sorted({game, re.sub(r"^(Marvel's|Tom Clancy's|Sid Meier's) ", '', game)}, key=len, reverse=True):
        # interpunkcja w nazwie gry bywa różna: Watch_Dogs / Watch Dogs, Fallout New Vegas / Fallout: New Vegas
        m = re.match(r'[\W_]*'.join(map(re.escape, re.findall(r"[^\W_]+", g))) + r'[®™Ⓡ]?(?: Remastered)?(?:\s*[-–—:]+\s*|\s+(?=[A-Z(]))', n, re.I)
        if m and len(n) - m.end() > 2:
            n = n[m.end():]
            break
    n = re.sub(r'^Remastered\s*[-–—:]\s*|\s+DLC$', '', n)
    n = re.sub(r'^(The Whispered Dreams) Side Quest Pack$', r'\1', n)
    return n.strip(' -–—:') or name


def save(d):
    with open(dane.P('dlc.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(d[k], ensure_ascii=False)) for k in sorted(d)) + '\n}\n')


def qids(urls):
    out = {}
    for lang in ('en', 'pl'):
        ts = {urllib.parse.unquote(u.rsplit('/wiki/', 1)[1]).replace('_', ' '): u for u in urls if '//%s.' % lang in u}
        L = list(ts)
        for i in range(0, len(L), 50):
            q = get('https://%s.wikipedia.org/w/api.php' % lang, dict(action='query', format='json', formatversion=2, redirects=1, prop='pageprops',
                                                                    ppprop='wikibase_item', titles='|'.join(L[i:i + 50])))['query']
            back = {}
            for x in q.get('normalized', []) + q.get('redirects', []):
                back[x['to']] = back.get(x['from'], x['from'])
            for p in q.get('pages', []):
                t = p['title'] if p['title'] in ts else back.get(p['title'])
                if t in ts and p.get('pageprops'):
                    out[ts[t]] = p['pageprops']['wikibase_item']
    return out


def wikidata(ids):
    out = {}
    for i in range(0, len(ids), 80):
        q = '''SELECT ?g ?d (SAMPLE(?en) AS ?e) (SAMPLE(?pl) AS ?p) (SAMPLE(?mu) AS ?m) (MIN(YEAR(?t)) AS ?r) WHERE {
          VALUES ?g { %s } ?d wdt:P8646 ?g .
          OPTIONAL { ?d rdfs:label ?en FILTER(LANG(?en)="en") } OPTIONAL { ?d rdfs:label ?pl FILTER(LANG(?pl)="pl") }
          OPTIONAL { ?d rdfs:label ?mu FILTER(LANG(?mu)="mul") } OPTIONAL { ?d wdt:P577 ?t } } GROUP BY ?g ?d''' % ' '.join('wd:' + x for x in ids[i:i + 80])
        for b in get('https://query.wikidata.org/sparql', dict(query=q, format='json'))['results']['bindings']:
            v = lambda k: b.get(k, {}).get('value')
            name = v('e') or v('m') or v('p')
            if name:
                out.setdefault(v('g').rsplit('/', 1)[1], []).append((v('d').rsplit('/', 1)[1], name, int(v('r')) if v('r') else None))
        time.sleep(1)
    return out


def steam(appid):
    r = get('https://store.steampowered.com/api/dlcforapp/', dict(appid=appid, l='english', cc='US'))
    out = []
    for x in (r or {}).get('dlc') or []:
        rd = x.get('release_date') or {}
        y = None
        if isinstance(rd, dict):
            s = rd.get('steam') or rd.get('date')
            if re.fullmatch(r'\d{8,11}', str(s or '')):      # czas uniksowy, zwykle jako tekst
                y = time.gmtime(int(s)).tm_year
            else:
                m = re.search(r'(?:19|20)\d\d', str(s or ''))
                y = int(m.group(0)) if m else None
        if x.get('name'):
            out.append(('s%s' % x['id'], x['name'], y))
    time.sleep(1.3)
    return out


def minor(x):
    return not x['i'].startswith('m') and bool(JUNK.search(x['n']) or MINOR.search(x['n']) and not MAJOR.search(x['n']))   # m…: dopisane ręcznie


def tidy(L, game):
    """Te same dodatki pod różnie zapisaną nazwą łączy w jeden (zaznaczone zostają)."""
    ticked, out = {**load('rozszerzenia.json', {}), **load('nieplanowane.json', {})}, []
    for x in L:
        x = dict(x, n=clean(x['n'], game))
        if x.get('r', 2000) < 1980:      # data z 1973 to błąd w Steamie
            x.pop('r')
        x.pop('k', None)
        if minor(x):
            x['k'] = 1
        o = next((o for o in out if norm(o['n']) == norm(x['n'])), None)
        if not o:
            out.append(x)
        elif x['i'] in ticked and o['i'] not in ticked:
            out[out.index(o)] = dict(o, **x)
        elif x['i'] in ticked:
            out.append(x)
        elif x.get('r') and not o.get('r'):
            o['r'] = x['r']
    return out


def update(titles=None, days=25):
    info, d = load('info.json', {}), load('dlc.json', {})
    games = {}
    for r in load('gry.json'):
        i = info.get(norm(r['t']), {})
        if (titles is None or r['t'] in titles) and (i.get('w') or i.get('steam')):
            games.setdefault(gid(r['t'], i), dict(name=i.get('n') or r['t'], w=i.get('w'), steam=i.get('steam')))
            games[gid(r['t'], i)]['steam'] = games[gid(r['t'], i)]['steam'] or i.get('steam')
    # samodzielna gra z własną pozycją na liście (np. Dishonored: Death of the Outsider) nie jest dodatkiem do innej
    own = {norm(r['t']) for r in load('gry.json')}
    alone = lambda n, game: norm(n) in own or norm(game + ' ' + n) in own
    for k, g in games.items():
        if k in d:
            d[k]['l'] = [x for x in d[k]['l'] if x['i'].startswith('m') or not alone(x['n'], g['name'])]
    todo = {k: g for k, g in games.items() if k not in d or d[k].get('v') != WERSJA or not d[k].get('t') or (date.today() - date.fromisoformat(d[k]['t'])).days >= days}
    q = qids([g['w'] for g in todo.values() if g['w']])
    wd = wikidata(sorted(set(q.values()))) if q else {}
    for n, (k, g) in enumerate(todo.items(), 1):
        found = wd.get(q.get(g['w']), [])
        sure = {i for i, _, y in found if y}      # rok z Wikidanych jest pewniejszy niż data wejścia na Steama
        ok = True
        if g['steam']:
            try:
                found = found + steam(g['steam'])
            except Exception as e:
                print('  steam', k, e)
                ok = False
        L = tidy(d.get(k, {}).get('l', []), g['name'])
        for i, name, y in found:
            c = clean(name, g['name'])
            if alone(c, g['name']) or alone(name, g['name']):
                continue
            old = next((x for x in L if x['i'] == i or norm(x['n']) == norm(c)), None)
            if old:
                if y and (i == old['i'] or old['i'] not in sure):
                    old['r'] = y
                continue
            x = {'i': i, 'n': c}
            if y:
                x['r'] = y
            if minor(x):
                x['k'] = 1
            L.append(x)
        for x in L:
            if x['i'] in ROK:
                x['r'] = ROK[x['i']]
        L.sort(key=lambda x: (x.get('k', 0), x.get('r', 9999), x['n']))
        d[k] = {'l': L}
        if ok:
            d[k].update(t=date.today().isoformat(), v=WERSJA)
        print('%-45s %3d dodatków, %3d drobiazgów  %s' % (k[:45], sum(not x.get('k') for x in L), sum(bool(x.get('k')) for x in L),
                                                        ', '.join(x['n'] for x in L if not x.get('k'))[:110]), flush=True)
        if n % 25 == 0:
            save(d)
    save(d)
    print('\ngier: %d, z dodatkami: %d' % (len(games), sum(bool(d.get(k, {}).get('l')) for k in games)))


if __name__ == '__main__':
    update()
