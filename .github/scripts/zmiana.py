#!/usr/bin/env python3
"""Dodaje, zmienia albo usuwa pozycję w gry.json na podstawie zgłoszenia (issue) utworzonego przez stronę."""
import base64, hashlib, io, json, os, re, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane, dodatki, motywy


REPLIES = os.path.join(os.environ.get('RUNNER_TEMP', '/tmp'), 'odpowiedzi.json')


def gh(method, path, body=None):
    with urllib.request.urlopen(urllib.request.Request(
            'https://api.github.com/repos/%s/%s' % (os.environ['GITHUB_REPOSITORY'], path), data=json.dumps(body).encode() if body else None, method=method,
            headers={'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'], 'Accept': 'application/vnd.github+json'}), timeout=30) as r:
        return json.loads(r.read() or 'null')


def waiting():
    """Wszystkie otwarte zgłoszenia właściciela, od najstarszego, żeby żadne nie zginęło przy kilku zapisach naraz."""
    own = os.environ['GITHUB_REPOSITORY'].split('/')[0]
    return sorted((x for x in gh('GET', 'issues?state=open&per_page=100&creator=' + own)
                   if x['title'].startswith('iPlay:') and 'pull_request' not in x and x['user']['login'] == own), key=lambda x: x['number'])


def answer():
    for r in json.load(open(REPLIES, encoding='utf-8')) if os.path.exists(REPLIES) else []:
        gh('POST', 'issues/%d/comments' % r['n'], {'body': r['msg']})
        if r['ok']:
            gh('PATCH', 'issues/%d' % r['n'], {'state': 'closed', 'state_reason': 'completed'})


def form(body):
    out = {}
    for m in re.finditer(r'^###\s+(.+?)\s*\n(.*?)(?=^###\s|\Z)', (body or '').replace('\r', ''), flags=re.M | re.S):
        out[m.group(1).strip()] = ' '.join(m.group(2).split())
    return out


def dump(name, d):
    with open(dane.P(name), 'w', encoding='utf-8') as f:
        if isinstance(d, list):
            f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in d) + '\n]\n')
        else:
            f.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(d[k], ensure_ascii=False)) for k in sorted(d)) + '\n}\n')


YEAR = r'<2009|2009-2014|(?:19|20)\d\d'


def device(f):
    d = dane.load('sprzety.json', [])
    n, k = f.get('Nazwa', '')[:40], f.get('Skrót', '')[:20]
    fam = {'PC': 'pc', 'Xbox': 'xb', 'PlayStation': 'ps'}.get(f.get('Rodzina', ''), 'in')
    if not n or not k or '/' in k:
        return False, 'Podaj nazwę i skrót urządzenia (skrót bez znaku „/”).'
    if any(dane.norm(k) == dane.norm(x['k']) or dane.norm(n) == dane.norm(x['n']) for x in d):
        return False, 'Urządzenie o tej nazwie lub skrócie już jest na liście.'
    d.append({'k': k, 'n': n, 'f': fam})
    dump('sprzety.json', d)
    return True, 'Dodane urządzenie: **%s** (%s).' % (n, k)


def cover(k, data, known):
    """Własna okładka: zapisuje obraz od nowa jako JPG, więc do repozytorium trafia tylko sam obraz."""
    from PIL import Image
    if k not in known:
        return 0
    try:
        raw = base64.b64decode(data, validate=True)
        im = Image.open(io.BytesIO(raw), formats=['JPEG', 'PNG', 'WEBP'])
        if max(im.size) > 2000:
            return 0
        im = im.convert('RGB')
        im.thumbnail((330, 480))
        fn = 'o/%s-%s.jpg' % (re.sub(r'\W+', '-', k)[:60], hashlib.sha1(raw).hexdigest()[:6])
        os.makedirs(dane.P('o'), exist_ok=True)
        im.save(dane.P(fn), quality=88, optimize=True)
    except Exception as e:
        print('okładka', k, repr(e))
        return 0
    info = dane.load('info.json', {})
    i = info.setdefault(k, {})
    i.update(c=fn, cw=1)       # cw: własna, pobieranie danych jej nie rusza
    i.pop('im', None)
    dane.save_info(info)
    return 1


def addons(body):
    """Wiersze: "+ ID ROK|- Nazwa" (zagrany dodatek), "- ID Nazwa" (odznaczony), "* GRA ROK|- Nazwa" (dopisz własny i zaznacz),
    "x ID Nazwa" (nie planuję grać w dodatek), "x- ID Nazwa" (jednak może zagram), "o 1-10|- tytuł" (ocena gry, też połówki: 8.5), "t all|ROK|wROK tytuł|=tytuł|..." (kolejność TOP: lata grania, z "w" lata wydania, "=" to ex aequo). 
    ROK może być listą po przecinku. "c BASE64 tytuł": własna okładka. Tytuły w ocenach, TOP i okładkach w postaci dane.norm()."""
    notes, tops = dane.load('oceny.json', {}), dane.load('top.json', {})
    skip = dane.load('nieplanowane.json', {})
    marks = lists = pics = skips = 0
    dlc, done = dane.load('dlc.json', {}), dane.load('rozszerzenia.json', {})
    ids = {x['i'] for g in dlc.values() for x in g['l']}
    on = off = own = 0
    known = {dane.norm(r['t']) for r in dane.load('gry.json')}
    for l in (body or '').replace('\r', '').split('\n'):
        o = re.match(r'o (10|[1-9](?:\.5)?|-) (.+)$', l.strip())
        if o:
            k = dane.norm(o.group(2))
            if o.group(1) == '-':
                notes.pop(k, None)
            elif k in known:
                notes[k] = float(o.group(1)) if '.' in o.group(1) else int(o.group(1))
            marks += 1
            continue
        o = re.match(r'c ([A-Za-z0-9+/=]{100,64000}) (.+)$', l.strip())
        if o:
            pics += cover(dane.norm(o.group(2)), o.group(1), known)
            continue
        o = re.match(r't (all|w(?:19|20)\d\d|%s)(?: (.*))?$' % YEAR, l.strip())
        if o:
            v, seen = [], set()
            for x in (o.group(2) or '').split('|'):      # "=tytuł": ex aequo z poprzednim
                k = dane.norm(x)
                if k in known and k not in seen and len(v) < 100:
                    seen.add(k)
                    v.append(('=' if x.strip().startswith('=') and v else '') + k)
            tops.pop(o.group(1), None)
            if v:
                tops[o.group(1)] = v
            lists += 1
            continue
        o = re.match(r'x(-?) (\S+)(?: .*)?$', l.strip())
        if o:
            if o.group(1):
                skips += skip.pop(o.group(2), None) is not None
            elif o.group(2) in ids:
                skip[o.group(2)] = 1
                skips += 1
            continue
        m = re.match(r'([+*]) (\S+) ((?:%s)(?:,(?:%s))*|-)(?: (.+))?$' % (YEAR, YEAR), l.strip()) or re.match(r'(-) (\S+)()()(?: .*)?$', l.strip())
        if not m:
            continue
        op, i, y, name = m.groups()
        if op == '-':
            off += done.pop(i, None) is not None
            continue
        if op == '*' and not name:
            continue
        if op == '*':
            g = dlc.setdefault(i[:200], {'l': []})
            old = next((x for x in g['l'] if dane.norm(x['n']) == dane.norm(name)), None)
            if not old:
                n = 1 + max([int(x[1:]) for x in ids if re.fullmatch(r'm\d+', x)] or [0])
                old = {'i': 'm%d' % n, 'n': name.strip()[:120]}
                g['l'].append(old)
                ids.add(old['i'])
                own += 1
            i = old['i']
        if i in ids:
            done[i] = {} if y == '-' else {'y': ','.join(dict.fromkeys(y.split(',')))}
            skip.pop(i, None)
            on += 1
    if not (on or off or marks or lists or pics or skips):
        return False, 'Nie znalazłem w zgłoszeniu żadnych zmian do zapisania.'
    dump('dlc.json', dlc)
    dump('rozszerzenia.json', done)
    dump('nieplanowane.json', skip)
    dump('oceny.json', notes)
    dump('top.json', tops)
    return True, 'Zapisane. ' + ', '.join(x % n for x, n in (('oceny: %d', marks), ('listy TOP: %d', lists), ('okładki: %d', pics), ('zaznaczone dodatki: %d', on),
                                                             ('odznaczone dodatki: %d', off), ('dopisane własne: %d', own), ('nieplanowane dodatki: %d', skips)) if n) + '.'


def renamed(old, new, d):
    """Po zmianie tytułu ocena i miejsce w TOP przechodzą na nowy, o ile stary nie został na liście."""
    a, b = dane.norm(old), dane.norm(new)
    if a == b or any(dane.norm(r['t']) == a for r in d):
        return
    notes, tops = dane.load('oceny.json', {}), dane.load('top.json', {})
    if a in notes:
        notes.setdefault(b, notes.pop(a))
    tops = {y: [b if k == a else '=' + b if k == '=' + a else k for k in v if a in (k, k[1:]) or b not in (k, k[1:])] for y, v in tops.items()}
    dump('oceny.json', notes)
    dump('top.json', tops)


def save(d):
    with open(dane.P('gry.json'), 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in d) + '\n]\n')


def change(f, body=None):
    """Zwraca (czy zmieniono, komunikat)."""
    if f.get('Akcja') == 'urządzenie':
        return device(f)
    if f.get('Akcja') in ('rozszerzenia', 'zapis'):
        return addons(body or '')
    d = dane.load('gry.json')
    act, t, p, y = f.get('Akcja', ''), f.get('Tytuł', '')[:200], f.get('Sprzęt', '')[:60], f.get('Rok', '')
    link = f.get('Link do Wikipedii', '')
    rec = None
    if act in ('zmień', 'usuń'):
        rec = next((r for r in d if str(r['id']) == f.get('ID', '')), None)
        if not rec:
            return False, 'Nie ma już takiej pozycji na liście (ID %s). Odśwież stronę i spróbuj jeszcze raz.' % f.get('ID', '?')
    if act == 'usuń':
        d.remove(rec)
        save(d)
        return True, 'Usunięte: **%s** (%s, %s).' % (rec['t'], rec['y'], rec['p'])
    if act not in ('dodaj', 'zmień'):
        return False, 'Nie rozumiem tego zgłoszenia. Użyj przycisku „Dodaj grę” albo „Zmień” na stronie.'
    if not t or not p or not re.fullmatch(r'<2009|2009-2014|(19|20)\d\d', y):
        return False, 'Brakuje tytułu, sprzętu albo roku (rok to np. 2026, 2009-2014 lub <2009). Popraw zgłoszenie, a spróbuję jeszcze raz.'
    if act == 'dodaj':
        d.append({'id': max([r['id'] for r in d] or [0]) + 1, 't': t, 'p': p, 'y': y})
        msg = 'Dodane: **%s** (%s, %s).' % (t, y, p)
    else:
        before = rec['t']
        own = dane.load('info.json', {}).get(dane.norm(before), {})
        rec.update(t=t, p=p, y=y)
        renamed(before, t, d)
        msg = 'Zmienione: **%s** (%s, %s).' % (t, y, p)
    save(d)
    m = re.match(r'https?://(?:en|pl)\.(?:m\.)?wikipedia\.org/wiki/([^?#\s]+)', link)
    if m:
        names = dane.load('nazwy.json', {})
        names[t] = urllib.parse.unquote(m.group(1)).replace('_', ' ')
        with open(dane.P('nazwy.json'), 'w', encoding='utf-8') as fh:
            json.dump(names, fh, ensure_ascii=False, indent=1)
    try:
        dane.update([t], force=bool(m))
        dane.covers([dane.norm(t)], 1)
        info = dane.load('info.json', {})
        i = info.get(dane.norm(t), {})
        if act == 'zmień' and own.get('cw') and not i.get('cw'):      # własna okładka idzie za nowym tytułem
            i.update(c=own['c'], cw=1)
            i.pop('im', None)
            info[dane.norm(t)] = i
            dane.save_info(info)
        mc = ', '.join(('%s: %s' % tuple(x)) if x[0] else str(x[1]) for x in i.get('mc', []))
        msg += '\n\nRozpoznana gra: %s · studio: %s · Metacritic: %s · okładka: %s' % (
            i.get('n', 'brak'), i.get('dev', 'brak'), mc or 'brak', 'tak' if i.get('c') or i.get('im') else 'brak')
    except Exception as e:
        print('dane:', e)
    try:
        dodatki.update([t])
    except Exception as e:
        print('dodatki:', e)
    try:
        motywy.update()
    except Exception as e:
        print('motywy:', e)
    return True, msg


if __name__ == '__main__':
    if '--odpowiedz' in sys.argv:
        answer()
    else:
        out, now = [], int(os.environ.get('ISSUE_NUMBER') or 0)
        for x in waiting():
            try:
                ok, msg = change(form(x['body']), x['body'])
            except Exception as e:
                ok, msg = False, 'Nie udało się zapisać tej zmiany (%s).' % type(e).__name__
                print(repr(e))
            print('#%d' % x['number'], ok, msg)
            if ok or x['number'] == now:   # o błędzie w starym zgłoszeniu nie przypominamy przy każdym zapisie
                out.append({'n': x['number'], 'ok': ok, 'msg': msg + ('\n\nStrona odświeży się za ok. minutę.' if ok else '')})
        with open(REPLIES, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False)
