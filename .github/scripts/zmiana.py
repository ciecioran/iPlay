#!/usr/bin/env python3
"""Dodaje, zmienia albo usuwa pozycję w gry.json na podstawie zgłoszenia (issue) utworzonego przez stronę."""
import json, os, re, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane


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


def save(d):
    with open(dane.P('gry.json'), 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in d) + '\n]\n')


def change(f):
    """Zwraca (czy zmieniono, komunikat)."""
    d = dane.load('gry.json')
    act, t, p, y = f.get('Akcja', ''), f.get('Tytuł', '')[:200], f.get('Sprzęt', '')[:40], f.get('Rok', '')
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
        i = dane.update([t], force=bool(m)).get(dane.norm(t), {})
        mc = ', '.join(('%s: %s' % tuple(x)) if x[0] else str(x[1]) for x in i.get('mc', []))
        msg += '\n\nRozpoznana gra: %s · studio: %s · Metacritic: %s · okładka: %s' % (
            i.get('n', 'brak'), i.get('dev', 'brak'), mc or 'brak', 'tak' if i.get('c') else 'brak')
    except Exception as e:
        print('dane:', e)
    return True, msg


if __name__ == '__main__':
    ok, msg = change(form(os.environ.get('ISSUE_BODY', '')))
    reply(msg + ('\n\nStrona odświeży się za ok. minutę.' if ok else ''), close=ok)
