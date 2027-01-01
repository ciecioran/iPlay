#!/usr/bin/env python3
"""Tworzy gry.xlsx: arkusz „Lata” w układzie oryginalnego Excela i arkusz „Lista” z danymi o grach."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dane, dodatki
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter as L

d, info = dane.load('gry.json'), dane.load('info.json', {})
key = lambda y: 0 if y == '<2009' else 1 if y == '2009-2014' else int(y)
last = max([key(r['y']) for r in d] + [2016])
ys = ['<2009', '2009-2014'] + [str(y) for y in range(2015, last + 1)]
H, F = PatternFill('solid', fgColor='1B1230'), Font(bold=True, color='FFFFFF')
wb = Workbook()
ws = wb.active
ws.title = 'Lata'
ws['A1'] = len(d)
for i, y in enumerate(ys):
    c = 2 + 2 * i
    g = [r for r in d if r['y'] == y]
    ws.cell(1, c, int(y) if y.isdigit() else y)
    ws.cell(1, c + 1, len(g))
    for j, r in enumerate(g, 2):
        for k, v in ((c, r['t']), (c + 1, r['p'])):
            x = ws.cell(j, k, v)
            x.data_type = 's'
    ws.column_dimensions[L(c)].width = 38
    ws.column_dimensions[L(c + 1)].width = 9
notes, tops = dane.load('oceny.json', {}), dane.load('top.json', {})
l = wb.create_sheet('Lista')
l.append(['Tytuł', 'Sprzęt', 'Kiedy grane', 'Studio', 'Gatunek', 'Rok premiery', 'Metacritic', 'Moja ocena', 'Wikipedia'])
for r in sorted(d, key=lambda r: -key(r['y'])):
    i = info.get(dane.norm(r['t']), {})
    l.append([None, r['p'], r['y'], i.get('dev'), i.get('g'), i.get('r'),
              ', '.join(('%s: %s' % tuple(x)) if x[0] else str(x[1]) for x in i.get('mc', [])) or None,
              notes.get(dane.norm(r['t'])), i.get('w')])
    c = l.cell(l.max_row, 1, r['t'])
    c.data_type = 's'
e = wb.create_sheet('Rozszerzenia')
e.append(['Gra', 'Rozszerzenie', 'Kiedy grane'])
done, dlc, seen = dane.load('rozszerzenia.json', {}), dane.load('dlc.json', {}), set()
for r in sorted(d, key=lambda r: dane.norm(r['t'])):
    g = dodatki.gid(r['t'], info.get(dane.norm(r['t']), {}))
    for x in ([] if g in seen else dlc.get(g, {}).get('l', [])):
        if x['i'] in done:
            e.append([r['t'], x['n'], (done[x['i']].get('y') or '').replace(',', ', ')])
            for c in e[e.max_row][:2]:
                c.data_type = 's'
    seen.add(g)
q = wb.create_sheet('TOP')
q.append(['Lista', 'Miejsce', 'Tytuł'])
name = {dane.norm(r['t']): r['t'] for r in d}
for y in sorted(tops, key=lambda y: (2, 0) if y == 'all' else (0, int(y[1:])) if y[0] == 'w' else (1, key(y)), reverse=True):
    place = 0
    for s in (s for s in tops[y] if s.lstrip('=') in name):
        k = s.lstrip('=')
        place = place if s[0] == '=' and place else place + 1
        q.append(['Wszech czasów' if y == 'all' else 'Wydane w ' + y[1:] if y[0] == 'w' else y, place, name[k]])
        q.cell(q.max_row, 3).data_type = 's'
for i, w in enumerate([18, 10, 50], 1):
    q.column_dimensions[L(i)].width = w
for i, w in enumerate([44, 50, 12], 1):
    e.column_dimensions[L(i)].width = w
for i, w in enumerate([44, 10, 12, 30, 34, 13, 30, 12, 50], 1):
    l.column_dimensions[L(i)].width = w
for s in (ws, l, e, q):
    for c in s[1]:
        c.font, c.fill = F, H
    s.freeze_panes = 'A2'
l.auto_filter.ref = l.dimensions
wb.save(dane.P('gry.xlsx'))
print('gry.xlsx:', len(d))
