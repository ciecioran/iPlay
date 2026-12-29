#!/usr/bin/env python3
"""Uzupełnia info.json (okładka, studio, gatunek, rok premiery, Metacritic) dla gier z gry.json.

Źródła bez kluczy: Wikipedia (EN, potem PL), Wikidata, Steam. Gry już opisane są pomijane.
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


BOX = {'en': r'\{\{\s*Infobox video game\s*(?:\||\n|<)', 'pl': r'\{\{\s*(?:Gra komputerowa|Gra wideo)[^|\n]*infobox'}
BARE = r'\s*\((?:[^)]*(?:video game|gra komputerowa|gra)[^)]*)\)\s*$'


def pages(lang, **q):
    r = get('https://%s.wikipedia.org/w/api.php' % lang, dict(
        action='query', format='json', formatversion=2, redirects=1, prop='pageprops|pageimages|revisions',
        ppprop='wikibase_item', piprop='thumbnail', pithumbsize=330, pilicense='any', rvprop='content', rvslots='main', **q))
    q = r.get('query', {})
    red = {}
    for x in q.get('redirects', []):
        red.setdefault(x['to'], []).append(x['from'])
    out = []
    for p in q.get('pages', []):
        if p.get('missing') or not p.get('revisions'):
            continue
        txt = p['revisions'][0]['slots']['main'].get('content', '')
        if re.search(BOX[lang], txt, re.I):
            out.append(dict(lang=lang, title=p['title'], names=[p['title']] + red.get(p['title'], []), txt=txt,
                            qid=p.get('pageprops', {}).get('wikibase_item'), img=p.get('thumbnail', {}).get('source'),
                            i=p.get('index', 0)))
    return sorted(out, key=lambda p: p['i'])


def score(q, names):
    a = norm(re.sub(BARE, '', q))
    best = 0
    for n in names:
        b = norm(re.sub(BARE, '', n))
        if re.findall(r'\d+', a) != re.findall(r'\d+', b):   # inna część serii
            continue
        best = max(best, difflib.SequenceMatcher(None, a, b).ratio())
    return best


def wiki(q):
    """Najpierw dokładny tytuł artykułu, potem wyszukiwarka z kontrolą podobieństwa nazwy."""
    for lang, suf in (('en', ' (video game)'), ('pl', ' (gra komputerowa)')):
        for t in ([q] if q.endswith(')') else [q, q + suf]):
            r = pages(lang, titles=t)
            # przekierowanie do artykułu o czymś innym (np. cała seria) odpada przez brak infoboksu gry
            if r:
                return r[0]
        r = pages(lang, generator='search', gsrsearch=re.sub(BARE, '', q) + (' video game' if lang == 'en' else ' gra'), gsrlimit=5)
        r = [p for p in r if score(q, p['names']) >= .86]
        if r:
            return max(r, key=lambda p: score(q, p['names']))
    return None


def claims(e, p):
    c = [x for x in e.get('claims', {}).get(p, []) if x['rank'] != 'deprecated' and x['mainsnak'].get('datavalue')]
    pref = [x for x in c if x['rank'] == 'preferred']
    return [x['mainsnak']['datavalue']['value'] for x in (pref or c)]


LABELS = {}


def labels(ids):
    miss = [i for i in ids if i not in LABELS]
    if miss:
        r = get('https://www.wikidata.org/w/api.php', dict(action='wbgetentities', format='json', ids='|'.join(miss[:50]),
                                                           props='labels', languages='pl|en|mul'))
        for i, e in r.get('entities', {}).items():
            l = e.get('labels', {})
            LABELS[i] = {k: v['value'] for k, v in l.items()}
    return [LABELS.get(i, {}) for i in ids]


def wikidata(qid):
    e = get('https://www.wikidata.org/w/api.php', dict(action='wbgetentities', format='json', ids=qid, props='claims'))['entities'][qid]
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


def metacritic(txt):
    """Pole MC z szablonu recenzji, np. "PC: 89/100<br />PS4: 87/100" -> [["PC", 89], ["PS4", 87]]."""
    m = re.search(r'\|\s*MC\s*=(.*?)(?=\n\s*\|\s*[\w ]+=|\n\s*\}\})', txt, re.S)
    if not m:
        return []
    t = re.sub(r'<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->', '', m.group(1), flags=re.S)
    t = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
    t = re.sub(r'\{\{\s*(?:abbr|tooltip)\s*\|([^|}]*)[^}]*\}\}', r'\1', t, flags=re.I)
    out, last = [], 0
    for x in re.finditer(r'\b(\d{1,3})\s*(?:/|out of )\s*100|\b(\d{2})\s*%', t):
        lab = re.sub(r"<[^>]*>|[{}*|']|\([^)]*\)", ' ', t[last:x.start()])
        lab = re.sub(r'\s+', ' ', lab).strip(' :;,–-\n')[-28:].strip()
        last = x.end()
        v = int(x.group(1) or x.group(2))
        if 0 < v <= 100:
            out.append([lab, v])
    return out[:8]


def steam(q, appid=None):
    if not appid:
        r = get('https://store.steampowered.com/api/storesearch/', dict(term=re.sub(BARE, '', q), l='english', cc='US'))
        for x in r.get('items', []):
            if norm(x['name']) == norm(re.sub(BARE, '', q)):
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


def cover(key, urls):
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
            bg.thumbnail((330, 480))
            fn = 'o/%s.jpg' % (re.sub(r'\W+', '-', key)[:70])
            bg.save(P(fn), quality=80, optimize=True)
            return fn
        except Exception as e:
            print('  okładka:', u[:90], e)
    return None


def fetch(title, q):
    out, imgs = {}, []
    w = wiki(q)
    if w:
        out['w'] = 'https://%s.wikipedia.org/wiki/%s' % (w['lang'], urllib.parse.quote(w['title'].replace(' ', '_')))
        out['n'] = re.sub(BARE, '', w['title'])
        if w['qid']:
            out.update(wikidata(w['qid']))
        mc = metacritic(w['txt'])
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
    if any(imgs):
        c = cover(norm(title), imgs)
        if c:
            out['c'] = c
    return out


def update(titles, force=False):
    from datetime import date
    info, names = load('info.json', {}), load('nazwy.json', {})
    n = 0
    for t in titles:
        k = norm(t)
        if not force and k in info:
            continue
        q = names.get(t, re.sub(r'\s*\+\s*DLC.*$', '', t))
        try:
            r = fetch(t, q) if q else {}
        except Exception as e:
            print('BŁĄD', t, repr(e))
            continue
        if not r and q:
            r = {'brak': date.today().isoformat()}
        info[k] = r
        n += 1
        print('%-48s -> %-40s %s | %s | mc %s | %s' % (t[:48], r.get('n', '—')[:40], r.get('r', ''), r.get('dev', '')[:30],
                                                       r.get('mc', '')[:2] if r.get('mc') else '-', 'okładka' if r.get('c') else 'BEZ OKŁADKI'), flush=True)
        if n % 25 == 0:
            save_info(info)
    save_info(info)
    return info


if __name__ == '__main__':
    ts = list(dict.fromkeys(r['t'] for r in load('gry.json')))
    if '--braki' in sys.argv:      # jeszcze raz spróbuj gier bez danych
        i = load('info.json', {})
        for t in ts:
            if not i.get(norm(t), {}).get('c'):
                i.pop(norm(t), None)
        save_info(i)
    i = update(ts)
    v = [i.get(norm(t), {}) for t in ts]
    print('\n%d tytułów: okładki %d, studio %d, Metacritic %d, nic %d' % (
        len(ts), sum('c' in x for x in v), sum('dev' in x for x in v), sum('mc' in x for x in v), sum('n' not in x for x in v)))
