"""Compares results/*.json with reference_results/*.json and prints the paper's headline numbers.
Latency is hardware dependent, so it is reported but never compared."""
import json, os, sys
import numpy as np
BASE = os.path.dirname(os.path.abspath(__file__))
def load(d, n):
    with open(os.path.join(BASE, d, n), encoding='utf-8') as fh:
        return json.load(fh)
TOL = 1e-6; diffs = []; compared = 0
def cmp(a, b, p):
    global compared
    if 'latency' in p:
        return
    if isinstance(a, dict):
        if not isinstance(b, dict) or a.keys() != b.keys():
            diffs.append(p); return
        for k in a: cmp(a[k], b[k], p + '/' + k)
    elif isinstance(a, list):
        if not isinstance(b, list) or len(a) != len(b):
            diffs.append(p); return
        for i, (x, y) in enumerate(zip(a, b)): cmp(x, y, f'{p}/{i}')
    else:
        compared += 1
        num = isinstance(a, (int, float)) and isinstance(b, (int, float))
        if (abs(a - b) > TOL) if num else a != b: diffs.append(p)
for n in ('csic.json', 'params.json'):
    cmp(load('reference_results', n), load('results', n), n)
c, p = load('results', 'csic.json'), load('results', 'params.json')
m = lambda L: 100 * float(np.mean(L))
print('CSIC 2010 (Table III)        F1      FPR')
for k in ('RF', 'Hybrid'):
    print(f"  {k:8s}               {m([r['models'][k]['f1'] for r in c['runs']]):7.2f} {m([r['models'][k]['fpr'] for r in c['runs']]):7.2f}")
print('Unseen attack family (Fig. 3) RF recall  Hybrid recall')
for t, L in p['loao'].items():
    print(f"  {t:16s}        {m([x['RF']['rec'] for x in L]):9.1f} {m([x['Hybrid']['rec'] for x in L]):14.1f}")
print(f"Single-request latency on this computer: {c['runs'][0]['latency_ms']['single_median']:.1f} ms (median, not compared)")
if diffs:
    print(f'{len(diffs)} of {compared} values DIFFER from the reference, e.g. {diffs[:5]}'); sys.exit(1)
print(f'PASS: all {compared} compared values match the reference results.')
