#!/usr/bin/env python3
"""Uzupełnia info.json (okładka, studio, gatunek, rok premiery, Metacritic) dla gier z gry.json.

Źródła bez kluczy: Wikipedia (EN, potem PL), Wikidata, Steam. Gry już opisane są pomijane.
metacritic.json: oceny wpisane ręcznie, używane tylko wtedy, gdy źródła ich nie mają.
okladki.json: tytuł z listy -> adresy okładki, studio i rok premiery znalezione ręcznie.
nazwy.json: tytuł z listy -> nazwa artykułu/gry do szukania ("" = nie szukaj).
"""
import difflib, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UA = 'game-list-metadata/1.0 (personal game log; GitHub Actions)'
P = lambda n: os.path.join(ROOT, n)


def load(n, default=None):
    if not os.path.exists(P(n)):
        return default
    with open(P(n), encoding='utf-8') as f:
        return json.load(f)


def save_info(info):
    with open(P('info.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(info[k], ensure_ascii=False))
                                   for k in sorted(info)) + '\n}\n')


def norm(s):
    s = unicodedata.normalize('NFD', str(s).lower().replace('ł', 'l'))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', s.replace("'", '').replace('’', '')).split())


def get(url, params=None, raw=False):
    if params:
        url += '?' + urllib.parse.urlencode(params)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
                b = r.read()
            time.sleep(0.15)
            return b if raw else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or i == 4:
                raise
            ra = e.headers.get('Retry-After', '')
            time.sleep(min(int(ra) if ra.isdigit() else 5 * 2 ** i, 90))
        except (urllib.error.URLError, TimeoutError):
            if i == 4:
                raise
            time.sleep(3 * (i + 1))


BOX = {'en': r'\{\{\s*Infobox video game\s*(?:\||\n|<)', 'pl': r'\{\{\s*Gra\b[^|\n}]*infobox'}
SERIES = r'\{\{\s*Infobox video game series|\{\{\s*Seria gier[^|\n}]*infobox'
BARE = r'\s*\((?:[^)]*(?:video game|gra komputerowa|gra)[^)]*)\)\s*$'


def pages(lang, **q):
    """Artykuły o grach dla podanych tytułów albo wyszukiwania (z obsługą odpowiedzi w częściach)."""
    base = dict(action='query', format='json', formatversion=2, redirects=1, prop='pageprops|pageimages|revisions',
                ppprop='wikibase_item', piprop='thumbnail', pithumbsize=330, pilimit=50, pilicense='any', rvprop='content', rvslots='main', **q)
    red, P_, cont = {}, {}, {}
    while True:
        r = get('https://%s.wikipedia.org/w/api.php' % lang, dict(base, **cont))
        x = r.get('query', {})
        for y in x.get('normalized', []) + x.get('redirects', []):
            red[y['from']] = y['to']
        for p in x.get('pages', []):
            for k, v in p.items():
                P_.setdefault(p['title'], {})[k] = v
        cont = r.get('continue')
        if not cont:
            break
    names = {}
    for f in red:
        t, n = f, 0
        while t in red and n < 5:
            t, n = red[t], n + 1
        names.setdefault(t, []).append(f)
    out = []
    for p in P_.values():
        if p.get('missing') or not p.get('revisions'):
            continue
        txt = p['revisions'][0]['slots']['main'].get('content', '')
        ser = bool(re.search(SERIES, txt, re.I))
        if ser or re.search(BOX[lang], txt, re.I):
            out.append(dict(lang=lang, title=p['title'], names=[p['title']] + names.get(p['title'], []), txt=txt, series=ser and not re.search(BOX[lang], txt, re.I),
                            qid=p.get('pageprops', {}).get('wikibase_item'), img=p.get('thumbnail', {}).get('source'), i=p.get('index', 0)))
    return sorted(out, key=lambda p: p['i'])


EXACT = {}
SUF = {'en': ' (video game)', 'pl': ' (gra komputerowa)'}


def tries(q, lang):
    return [q] if q.endswith(')') else [q, q + SUF[lang]]


def prefetch(qs):
    """Dokładne tytuły artykułów pobierane po 20 naraz."""
    for lang in ('en', 'pl'):
        ts = list(dict.fromkeys(t for q in qs for t in tries(q, lang) if (lang, t) not in EXACT and not (lang == 'pl' and any(EXACT.get(('en', x)) for x in tries(q, 'en')))))
        for i in range(0, len(ts), 20):
            part = ts[i:i + 20]
            by = {n: p for p in pages(lang, titles='|'.join(part)) for n in p['names']}
            for t in part:
                EXACT[(lang, t)] = by.get(t)
    ids = [p['qid'] for p in EXACT.values() if p and p['qid'] and p['qid'] not in ENT]
    entities(list(dict.fromkeys(ids)))


ENT = {}


def entities(ids):
    for i in range(0, len(ids), 25):
        ENT.update(get('https://www.wikidata.org/w/api.php', dict(action='wbgetentities', format='json', ids='|'.join(ids[i:i + 25]), props='claims'))['entities'])
    labels(list(dict.fromkeys(v['id'] for q in ids for p, n in (('P178', 3), ('P136', 4)) for v in claims(ENT[q], p)[:n] if isinstance(v, dict) and 'id' in v)))


ROMAN = {'ii': '2', 'iii': '3', 'iv': '4', 'v': '5', 'vi': '6', 'vii': '7', 'viii': '8', 'ix': '9'}
EDITION = re.compile(r'[\s:,–-]*\b(?:the )?(?:director.?s cut|definitive edition|enhanced edition|complete edition|game of the year edition|goty(?: edition)?|remastered)\s*$', re.I)


def plain(s):
    """Nazwa do porównań: „Planet of Lana II” i „Planet of Lana 2” to ta sama gra."""
    return ' '.join(ROMAN.get(w, w) for w in norm(re.sub(BARE, '', s)).split())


def score(q, names):
    a = plain(q)
    best = 0
    for n in names:
        b = plain(n)
        # numerowana część bez podtytułu po jednej ze stron („Planet of Lana II” i „Planet of Lana 2: Children of the Leaf”)
        if (':' in q) != (':' in n) and re.search(r' \d+$', plain(q.split(':')[0])) and plain(q.split(':')[0]) == plain(n.split(':')[0]):
            best = max(best, .95)
        if re.findall(r'\d+', a) != re.findall(r'\d+', b):   # inna część serii
            continue
        best = max(best, difflib.SequenceMatcher(None, a, b).ratio())
    return best


def wiki(q, mapped=False):
    """Najpierw dokładny tytuł artykułu, potem wyszukiwarka z kontrolą podobieństwa nazwy."""
    prefetch([q])
    for lang in ('en', 'pl'):
        hits = [EXACT.get((lang, t)) for t in tries(q, lang)]
        for p in hits:
            if p and not p['series']:
                return p
        r = pages(lang, generator='search', gsrsearch=re.sub(BARE, '', q) + (' video game' if lang == 'en' else ' gra'), gsrlimit=5)
        r = [p for p in r if not p['series'] and score(q, p['names']) >= .86]
        if r:
            return max(r, key=lambda p: score(q, p['names']))
        # artykuł o całej serii tylko wtedy, gdy wskazuje go nazwy.json
        if mapped and any(hits):
            return next(p for p in hits if p)
    return None


def claims(e, p):
    c = [x for x in e.get('claims', {}).get(p, []) if x['rank'] != 'deprecated' and x['mainsnak'].get('datavalue')]
    pref = [x for x in c if x['rank'] == 'preferred']
    return [x['mainsnak']['datavalue']['value'] for x in (pref or c)]


LABELS = {}


def labels(ids):
    miss = [i for i in ids if i not in LABELS]
    for n in range(0, len(miss), 50):
        r = get('https://www.wikidata.org/w/api.php', dict(action='wbgetentities', format='json', ids='|'.join(miss[n:n + 50]),
                                                           props='labels', languages='pl|en|mul'))
        for i, e in r.get('entities', {}).items():
            l = e.get('labels', {})
            LABELS[i] = {k: v['value'] for k, v in l.items()}
    return [LABELS.get(i, {}) for i in ids]


KON = {'windows': 'PC', 'microsoft windows': 'PC', 'personal computer': 'PC', 'playstation': 'PS', 'playstation 2': 'PS2', 'playstation 3': 'PS3',
       'playstation 4': 'PS4', 'playstation 5': 'PS5', 'xbox': 'Xbox', 'xbox 360': 'X360', 'xbox one': 'XONE', 'xbox series x': 'XSX', 'xbox series x/s': 'XSX',
       'xbox series x and series s': 'XSX', 'xbox series x|s': 'XSX', 'nintendo switch': 'NS', 'nintendo switch 2': 'NS2', 'wii': 'Wii', 'wii u': 'WII U', 'ios': 'iOS',
       'gamecube': 'GC', 'nintendo gamecube': 'GC', 'nintendo 64': 'N64', 'dreamcast': 'DC', 'nintendo ds': 'DS', 'nintendo 3ds': '3DS', 'game boy advance': 'GBA'}


def wd_mc(e):
    """Metacritic z Wikidanych, gdy artykuł nie ma tabeli z ocenami."""
    q = lambda c, p: [x['datavalue']['value']['id'] for x in c.get('qualifiers', {}).get(p, []) if x.get('datavalue')]
    cs = []
    for c in e.get('claims', {}).get('P444', []):
        v = (c['mainsnak'].get('datavalue') or {}).get('value')
        m = re.match(r'(\d{1,3})\s*/\s*100$', str(v or ''))
        if c['rank'] != 'deprecated' and m and 'Q150248' in q(c, 'P447'):
            cs.append((q(c, 'P400') or [None], int(m.group(1))))
    ids = [i for p, _ in cs for i in p if i]
    names = dict(zip(ids, labels(ids)))
    return first([[KON.get(str(names.get(i, {}).get('en') or names.get(i, {}).get('mul') or '').lower(), '') if i else '', v] for p, v in cs for i in p])[:8]


def wikidata(qid):
    if qid not in ENT:
        entities([qid])
    e = ENT[qid]
    ids = lambda p: [v['id'] for v in claims(e, p) if isinstance(v, dict) and 'id' in v]
    dev, gen = ids('P178')[:3], ids('P136')[:4]
    labels(list(dict.fromkeys(dev + gen)))
    out = {}
    d = [l.get('en') or l.get('mul') or l.get('pl') for l in labels(dev)]
    g = [l.get('pl') or l.get('en') or l.get('mul') for l in labels(gen)]
    if any(d):
        out['dev'] = ', '.join(x for x in d if x)
    if any(g):
        out['g'] = ', '.join(x for x in g if x)
    ys = [int(v['time'][1:5]) for v in claims(e, 'P577') if v.get('precision', 0) >= 9]
    if ys:
        out['r'] = min(ys)
    st = [v for v in claims(e, 'P1733') if isinstance(v, str)]
    if st:
        out['steam'] = st[0]
    return out


# gatunki bez polskiej nazwy w Wikidanych; "" = to nie gatunek
GATUNKI = {'association football video game': 'piłka nożna', 'horror video game': 'horror', 'fantasy video game': 'fantasy', 'neo-noir video game': 'neo-noir',
           'Christmas video game': 'gra świąteczna', 'historical video game': 'gra historyczna', 'side-scrolling video game': 'gra przewijana w bok',
           'puzzle-platformer': 'platformówka logiczna', 'construction and management simulation': 'budowa i zarządzanie',
           'crossover': '', 'gry komputerowe z postaciami LGBT': '', 'gry wideo powiązane z LGBTI+': ''}
SPRZET = r'PC|PS ?[1-5]|PSVR2?|PSP|PS|VITA|XSXS|XBSX|XSX|XSS|X/S|XONE|Xbox One|XBOX|XBO|X360|NS2|NS|WII ?U|WII|GBA|GBC|GCN|NGC|GC|SDC|DC|3DS|DS|N64|iOS|Win|MQ2?|Mac|SAT'


def tidy(i):
    """Porządkuje opis gry: polskie gatunki i krótkie etykiety sprzętu przy ocenach."""
    if i.get('g'):
        g = [x for x in (GATUNKI.get(x, x) for x in i['g'].split(', ')) if x]
        i['g'] = ', '.join(dict.fromkeys(g))
        if not g:
            i.pop('g')
    for m in i.get('mc', []):
        if len(m[0]) > 9 or '=' in m[0]:
            h = re.findall(r'(?<![\w/])(?:%s)(?![\w/])' % SPRZET, m[0], re.I)
            m[0] = h[-1] if h else ''
    if i.get('mc'):
        i['mc'] = first(i['mc'])
    return i


def first(mc):
    """Jedna ocena na sprzęt: kolejne przy tym samym sprzęcie to dodatki albo wznowienia."""
    seen, out = set(), []
    for p, v in mc:
        k = {'XSXS': 'XSX', 'XBSX': 'XSX'}.get(re.sub(r'\W', '', p.upper()), re.sub(r'\W', '', p.upper()))
        if k not in seen:
            seen.add(k)
            out.append([p, v])
    return out


def metacritic(txt):
    """Pole MC z szablonu recenzji, np. "PC: 89/100<br />PS4: 87/100" -> [["PC", 89], ["PS4", 87]]."""
    m = re.findall(r'\|\s*MC(?:_([\w-]+))?\s*=(.*?)(?=\n\s*\|\s*[\w ]+=|\n\s*\}\})', txt, re.S)
    if not m:
        return []
    t = '\n'.join((a + ': ' if a else '') + b for a, b in m)
    t = re.sub(r'<ref\b[^>]*/>', '', t)      # też <ref name="a/b" />
    t = re.sub(r'<ref.*?</ref>|<!--.*?-->', '', t, flags=re.S)
    t = re.sub(r'\b(?:ubl|unbulleted list|plainlist|collapsible list|title\s*=[^|]*|expand\s*=[^|]*|nobold|small|nowrap)\b', ' ', t, flags=re.I)
    t = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
    t = re.sub(r'\{\{\s*(?:abbr|tooltip)\s*\|([^|}]*)[^}]*\}\}', r'\1', t, flags=re.I)
    out, last = [], 0
    for x in re.finditer(r'\b(\d{1,3})\s*(?:/|out of )\s*100|\b(\d{2})\s*%', t):
        lab = re.sub(r"<[^>]*>|[{}*|'()]", ' ', t[last:x.start()])
        lab = re.sub(r'\s+', ' ', lab).strip(' :;,–-\n')[-28:].strip()
        last = x.end()
        v = int(x.group(1) or x.group(2))
        if 0 < v <= 100:
            out.append([lab, v])
    if len(out) > 1 and not any(x[0] for x in out):   # oceny bez sprzętu: jedna wystarczy
        out = out[:1]
    return out[:8]


def steam(q, appid=None):
    if not appid:
        q = re.sub(BARE, '', q)
        back = {v: k.upper() for k, v in ROMAN.items()}
        items = []
        for term in dict.fromkeys((q, re.sub(r'\b[2-9]\b', lambda m: back[m.group(0)], q))):
            items += get('https://store.steampowered.com/api/storesearch/', dict(term=term, l='english', cc='US')).get('items', [])
        items.sort(key=lambda x: norm(x['name']) != norm(q))      # najpierw dokładnie taka nazwa
        for x in items:
            if x['name'] and (score(q, [x['name']]) >= .95 or plain(EDITION.sub('', x['name'])) == plain(q)):
                appid = str(x['id'])
                break
    if not appid:
        return {}
    time.sleep(1.3)   # Steam: ok. 200 zapytań na 5 minut
    d = (get('https://store.steampowered.com/api/appdetails', dict(appids=appid, l='polish')) or {}).get(str(appid), {})
    if not d.get('success'):
        return {}
    d = d['data']
    out = {'steam': str(appid), 'name': d.get('name')}
    if d.get('developers'):
        out['dev'] = ', '.join(d['developers'][:3])
    if d.get('genres'):
        out['g'] = ', '.join(x['description'] for x in d['genres'][:3])
    y = re.search(r'(?:19|20)\d\d', (d.get('release_date') or {}).get('date', ''))
    if y:
        out['r'] = int(y.group(0))
    if (d.get('metacritic') or {}).get('score'):
        out['mc'] = [['PC', d['metacritic']['score']]]
    out['img'] = ['https://shared.steamstatic.com/store_item_assets/steam/apps/%s/library_600x900.jpg' % appid, d.get('header_image')]
    return out


def cover(key, urls, whole=False):
    for u in urls:
        if not u:
            continue
        try:
            b = get(u, raw=True)
            from io import BytesIO
            from PIL import Image
            im = Image.open(BytesIO(b))
            if getattr(im, 'is_animated', False):
                im.seek(0)
            im = im.convert('RGBA')
            bg = Image.new('RGB', im.size, 'white')
            bg.paste(im, mask=im.split()[3])
            if whole and bg.width > bg.height * .9:      # szeroka albo kwadratowa grafika: cała, na rozmytym tle o proporcjach okładki
                from PIL import ImageEnhance, ImageFilter, ImageOps
                full = ImageOps.contain(bg, (330, 480), Image.LANCZOS)
                bg = ImageEnhance.Brightness(ImageOps.fit(bg, (330, 480)).filter(ImageFilter.GaussianBlur(22))).enhance(.55)
                bg.paste(full, (0, (480 - full.height) // 2))
            bg.thumbnail((330, 480))
            fn = 'o/%s.jpg' % (re.sub(r'\W+', '-', key)[:70])
            bg.save(P(fn), quality=80, optimize=True)
            print('  zapisana', key, im.size, u[:90])
            return fn
        except Exception as e:
            print('  okładka:', u[:90], e)
    return None


def fetch(title, q, mapped=False):
    out, imgs = {}, []
    w = wiki(q, mapped)
    if w:
        out['w'] = 'https://%s.wikipedia.org/wiki/%s' % (w['lang'], urllib.parse.quote(w['title'].replace(' ', '_')))
        out['n'] = re.sub(BARE, '', w['title'])
        if w['qid']:
            out.update(wikidata(w['qid']))
        mc = metacritic(w['txt'])
        if not mc:
            s = re.search(r'\|\s*MC\w*\s*=.{0,300}', w['txt'], re.S)
            if s:
                print('  nieodczytana ocena:', ' '.join(s.group(0).split()))
            mc = wd_mc(ENT.get(w['qid'], {}))
        if mc:
            out['mc'] = mc
        imgs.append(w['img'])
    if not w or not out.get('mc') or not w['img'] or not out.get('dev'):
        try:
            s = steam(q, out.get('steam'))
            for k in ('dev', 'g', 'r', 'mc', 'steam'):
                if s.get(k) and not out.get(k):
                    out[k] = s[k]
            if s.get('name') and not out.get('n'):
                out['n'] = s['name']
            imgs += s.get('img', [])
        except Exception as e:
            print('  steam:', e)
    if any(imgs):   # strona pokazuje obrazek z sieci, dopóki okladki() nie zapisze go w repozytorium
        out['im'] = [u for u in imgs if u]
    return out


def manual(info, keep):
    """Okładki i dane wskazane ręcznie w okladki.json, gdy źródła nie znają gry."""
    for t, x in load('okladki.json', {}).items():
        k = norm(t)
        if k in keep:
            o = info.setdefault(k, {})
            for f in ('dev', 'r'):
                if x.get(f) and (f == 'r' or not o.get(f)):       # rok stąd jest ważniejszy niż ze źródeł
                    o[f] = x[f]
            if not o.get('c') and x.get('im'):
                o['im'] = x['im']


def covers(keys=None, minutes=20):
    info, end = load('info.json', {}), time.time() + minutes * 60
    own = {norm(t) for t, x in load('okladki.json', {}).items() if x.get('im')}
    todo = [k for k in info if info[k].get('im') and (keys is None or k in keys)]
    for k in todo:
        if time.time() > end:
            break
        c = cover(k, info[k]['im'], k in own)
        if c:
            info[k]['c'] = c
            info[k].pop('im')
        time.sleep(.5)
    save_info(info)
    print('okładki: zapisane %d z %d' % (sum(1 for k in todo if info[k].get('c')), len(todo)))


def stale(x, days=25):
    """Gra bez okładki albo oceny: raz na miesiąc szukamy jeszcze raz, bo artykuły i recenzje nowych gier przychodzą z czasem."""
    from datetime import date
    if x.get('ponow'):
        return True
    if x.get('mc') and (x.get('c') or x.get('im')):
        return False
    return not x.get('t') or (date.today() - date.fromisoformat(x['t'])).days >= days


def update(titles, force=False):
    from datetime import date
    info, names = load('info.json', {}), load('nazwy.json', {})
    n, end = 0, time.time() + 25 * 60      # reszta w następnym przebiegu, żeby zapis nie czekał na limity serwisów
    if len(titles) > 1:
        prefetch([names.get(t, re.sub(r'\s*\+\s*DLC.*$', '', t)) or 'Pong' for t in titles if norm(t) not in info or stale(info[norm(t)])])
    for t in titles:
        k = norm(t)
        if not force and k in info and not stale(info[k]):
            continue
        if time.time() > end:
            print('koniec czasu na', t)
            break
        q = names.get(t, re.sub(r'\s*\+\s*DLC.*$', '', t))
        try:
            r = fetch(t, q, t in names) if q else {}
        except Exception as e:
            print('BŁĄD', t, repr(e))
            continue
        if not r and q:
            r = {'brak': date.today().isoformat()}
        old = info.get(k, {})
        if not force and old.get('n') and not r.get('n'):      # nic nowego, zostaje to, co było
            r = dict(old)
        if info.get(k, {}).get('cw'):      # własna okładka zostaje
            r.update(c=info[k]['c'], cw=1)
            r.pop('im', None)
        if not force and old.get('c') and 'c' not in r:
            r['c'] = old['c']
            r.pop('im', None)
        r['t'] = date.today().isoformat()
        info[k] = tidy(r)
        n += 1
        print('%-48s -> %-40s %s | %s | mc %s | %s' % (t[:48], r.get('n', '—')[:40], r.get('r', ''), r.get('dev', '')[:30],
                                                       r.get('mc', '')[:2] if r.get('mc') else '-', 'okładka' if r.get('im') else 'BEZ OKŁADKI'), flush=True)
        if n % 25 == 0:
            save_info(info)
    save_info(info)
    return info


if __name__ == '__main__' and '--okladki' in sys.argv:
    i = load('info.json', {})
    manual(i, set(i))
    save_info(i)
    covers()
elif __name__ == '__main__':
    ts = list(dict.fromkeys(r['t'] for r in load('gry.json')))
    if '--braki' in sys.argv:      # jeszcze raz spróbuj gier bez danych
        i = load('info.json', {})
        for t in ts:
            if not (i.get(norm(t), {}).get('c') or i.get(norm(t), {}).get('im')):
                i.pop(norm(t), None)
        save_info(i)
    i = load('info.json', {})
    keep = {norm(t) for t in ts}
    if set(i) - keep:              # tytuły, których już nie ma na liście
        save_info({k: v for k, v in i.items() if k in keep})
    # najpierw nowe tytuły, potem uzupełnianie braków od najnowszych gier
    i = update([t for t in ts if norm(t) not in i] + [t for t in reversed(ts) if norm(t) in i])
    for k, mc in load('metacritic.json', {}).items():      # wpisane ręcznie, gdy Wikipedia, Wikidane i Steam nie podają liczby
        if k in keep and not i.get(k, {}).get('mc'):
            i.setdefault(k, {})['mc'] = mc
    manual(i, keep)
    save_info(i)
    v = [i.get(norm(t), {}) for t in ts]
    print('\n%d tytułów: okładki %d, studio %d, Metacritic %d, nic %d' % (
        len(ts), sum('c' in x or 'im' in x for x in v), sum('dev' in x for x in v), sum('mc' in x for x in v), sum('n' not in x for x in v)))
