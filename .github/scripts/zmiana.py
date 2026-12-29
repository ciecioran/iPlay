#!/usr/bin/env python3
"""Dodaje, zmienia albo usuwa pozycję w gry.json na podstawie zgłoszenia (issue) utworzonego przez stronę."""
import json, os, re, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane, dodatki


def reply(text, close=False):
    n, repo = os.environ.get('ISSUE_NUMBER'), os.environ.get('GITHUB_REPOSITORY')
    print(text)
    if not n or not os.environ.get('GITHUB_TOKEN'):
        return
    def gh(method, path, body):
        urllib.request.urlopen(urllib.request.Request(
            'https://api.github.com/repos/%s/%s' % (repo, path), data=json.dumps(body).encode(), method=method,
            headers={'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'], 'Accept': 'application/vnd.github+json'}), timeout=30).read()
    gh('POST', 'issues/%s/comments' % n, {'body': text})
    if close:
        gh('PATCH', 'issues/%s' % n, {'state': 'closed', 'state_reason': 'completed'})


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


def addons(body):
    """Wiersze: "+ ID ROK|- Nazwa" (zagrany), "- ID Nazwa" (odznaczony), "* GRA ROK|- Nazwa" (dopisz własny i zaznacz)."""
    dlc, done = dane.load('dlc.json', {}), dane.load('rozszerzenia.json', {})
    ids = {x['i'] for g in dlc.values() for x in g['l']}
    on = off = own = 0
    for l in (body or '').replace('\r', '').split('\n'):
        m = re.match(r'([+*]) (\S+) (%s|-) (.+)$' % YEAR, l.strip()) or re.match(r'(-) (\S+)()()(?: .*)?$', l.strip())
        if not m:
            continue
        op, i, y, name = m.groups()
        if op == '-':
            off += done.pop(i, None) is not None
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
            done[i] = {} if y == '-' else {'y': y}
            on += 1
    if not (on or off):
        return False, 'Nie znalazłem w zgłoszeniu żadnych zmian w rozszerzeniach.'
    dump('dlc.json', dlc)
    dump('rozszerzenia.json', done)
    return True, 'Rozszerzenia zapisane. Zaznaczone lub zmienione: %d, odznaczone: %d, dopisane własne: %d.' % (on, off, own)


def save(d):
    with open(dane.P('gry.json'), 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in d) + '\n]\n')


def change(f, body=None):
    """Zwraca (czy zmieniono, komunikat)."""
    if f.get('Akcja') == 'urządzenie':
        return device(f)
    if f.get('Akcja') == 'rozszerzenia':
        return addons(os.environ.get('ISSUE_BODY', '') if body is None else body)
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
        rec.update(t=t, p=p, y=y)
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
        i = dane.load('info.json', {}).get(dane.norm(t), {})
        mc = ', '.join(('%s: %s' % tuple(x)) if x[0] else str(x[1]) for x in i.get('mc', []))
        msg += '\n\nRozpoznana gra: %s · studio: %s · Metacritic: %s · okładka: %s' % (
            i.get('n', 'brak'), i.get('dev', 'brak'), mc or 'brak', 'tak' if i.get('c') or i.get('im') else 'brak')
    except Exception as e:
        print('dane:', e)
    try:
        dodatki.update([t])
    except Exception as e:
        print('dodatki:', e)
    return True, msg


if __name__ == '__main__':
    ok, msg = change(form(os.environ.get('ISSUE_BODY', '')))
    reply(msg + ('\n\nStrona odświeży się za ok. minutę.' if ok else ''), close=ok)
