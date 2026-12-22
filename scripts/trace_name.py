"""Traces the name in Anek Thin to polylines for the 3D line (src/data/name.json).
Run once: python3 scripts/trace_name.py AnekTamil_100Thin.ttf AnekLatin_100Thin.ttf
Needs: pip install uharfbuzz fonttools"""
import json, sys, math
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

def trace(path, text, step=0.028):
    font = TTFont(path); gs = font.getGlyphSet(); upm = font['head'].unitsPerEm
    hbf = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hbf, buf)
    x = 0; out = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = DecomposingRecordingPen(gs); gs[font.getGlyphName(info.codepoint)].draw(pen)
        ox, oy = x + pos.x_offset, pos.y_offset; cur = []
        def add(p): cur.append(((p[0] + ox) / upm, (p[1] + oy) / upm))
        for op, a in pen.value:
            if op == 'moveTo': cur = []; add(a[0])
            elif op == 'lineTo': add(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = ((cur[-1][0] * upm - ox), (cur[-1][1] * upm - oy))
                for i in range(len(pts) - 1):
                    c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                    for k in range(1, 7):
                        t = k / 6; add(tuple((1 - t) ** 2 * p0[d] + 2 * t * (1 - t) * c[d] + t * t * e[d] for d in (0, 1)))
                    p0 = e
            elif op == 'curveTo':
                p0 = ((cur[-1][0] * upm - ox), (cur[-1][1] * upm - oy)); c1, c2, e = a
                for k in range(1, 9):
                    t = k / 8; add(tuple((1 - t) ** 3 * p0[d] + 3 * t * (1 - t) ** 2 * c1[d] + 3 * t * t * (1 - t) * c2[d] + t ** 3 * e[d] for d in (0, 1)))
            elif op in ('closePath', 'endPath') and len(cur) > 2:
                cur.append(cur[0]); out.append(resample(cur, step))
        x += pos.x_advance
    w = x / upm
    return [[round(v, 3) for p in c for v in (p[0] - w / 2, p[1])] for c in out], w

def resample(p, step):
    d = [0]
    for a, b in zip(p, p[1:]): d.append(d[-1] + math.dist(a, b))
    n = max(4, round(d[-1] / step)); r = []; j = 0
    for i in range(n + 1):
        s = d[-1] * i / n
        while j < len(d) - 2 and d[j + 1] < s: j += 1
        t = (s - d[j]) / ((d[j + 1] - d[j]) or 1); r.append((p[j][0] + (p[j + 1][0] - p[j][0]) * t, p[j][1] + (p[j + 1][1] - p[j][1]) * t))
    return r

tamil, latin = sys.argv[1:3]
out = {}
for key, path, lines in [('ta1', tamil, ['ஹரிஹரசுதன்']), ('ta2', tamil, ['ஹரிஹர', 'சுதன்']), ('en1', latin, ['Hariharasudhan']), ('en2', latin, ['Harihara', 'sudhan'])]:
    cs = []; W = 0; lead = 1.05
    for i, l in enumerate(lines):
        c, w = trace(path, l); W = max(W, w); dy = (len(lines) - 1 - i) * lead
        cs += [[round(v + (dy if k % 2 else 0), 3) for k, v in enumerate(q)] for q in c]
    out[key] = {'w': round(W, 3), 'h': round((len(lines) - 1) * lead + .75, 2), 'c': cs}
json.dump(out, open('src/data/name.json', 'w'), separators=(',', ':'))
print({k: (v['w'], len(v['c']), sum(len(c) // 2 for c in v['c'])) for k, v in out.items()})
