"""The film's loudness, one value a second (story fur r3, 6 Dec 2026).

  python loudness.py <file> [--from 8 --to 22] [--json out.json]

From ffmpeg's ebur128 filter (EBU R128): for each whole second s it prints the momentary loudness (400 ms) and the
short-term loudness (3 s) as the filter reports them at t = s, then the integrated loudness and the true peak of the
whole file. Plain python, no packages. A file with a picture is read for its sound only.
"""
import argparse, json, re, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument('file'); ap.add_argument('--from', dest='a', type=float, default=0); ap.add_argument('--to', dest='b', type=float, default=1e9)
ap.add_argument('--json', default=None)
A = ap.parse_args()


def measure(path):
    """Every 0.1 s line of ebur128, and its summary: ({t: (M, S)}, I, true peak)."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
    rows = {}
    for ln in r.stderr.splitlines():
        m = re.search(r't:\s*([\d.]+)\s+TARGET:.*?M:\s*(-?[\d.]+|-inf)\s+S:\s*(-?[\d.]+|-inf)', ln)
        if m: rows[round(float(m.group(1)), 1)] = (float(m.group(2)), float(m.group(3)))
    tail = r.stderr[r.stderr.rfind('Summary:'):]
    i = re.search(r'I:\s*(-?[\d.]+) LUFS', tail); p = re.search(r'Peak:\s*(-?[\d.]+|-inf) dBFS', tail)
    return rows, float(i.group(1)) if i else None, float(p.group(1)) if p else None


rows, I, TP = measure(A.file)
secs = sorted({int(t) for t in rows if t == int(t) and A.a <= t <= A.b})
table = [(s, *rows[float(s)]) for s in secs]
print(f'{A.file}\n  s     M      S')
for s, m, st in table: print(f'{s:3d} {m:6.1f} {st:6.1f}')
print(f'integrated {I} LUFS, true peak {TP} dBTP, loudest second (M) {max(table, key=lambda x: x[1]) if table else None}')
if A.json:
    with open(A.json, 'w') as f: json.dump(dict(file=A.file, integrated=I, true_peak=TP, seconds=table), f)
