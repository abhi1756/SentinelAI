"""Short demonstration: trains the hybrid detector on CSIC 2010 (seed 0) and scores a few requests.
The sample requests are hand-written variations of a real benign test request; they
illustrate the alert tiers and are not part of the paper's evaluation."""
import os, sys
import numpy as np
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.model_selection import KFold, train_test_split
from sklearn.preprocessing import StandardScaler
from features import EndpointProfile, parse_csic, payload_text, request_features
from run_utils import percentile_map
BASE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'data', 'csic')
key = lambda r: (r['method'], payload_text(r))
uniq = lambda L: list({key(r): r for r in reversed(L)}.values())[::-1]
print('Loading data and training (about a minute)...')
B = uniq(parse_csic(f'{D}/normalTrafficTraining.txt')); A = uniq(parse_csic(f'{D}/anomalousTrafficTest.txt'))
B_tr, B_val = train_test_split(B, test_size=0.2, random_state=0)
A_tr, A_te = train_test_split(A, test_size=0.5, random_state=0)
prof = EndpointProfile().fit(B_tr)
XB = np.vstack([np.zeros((0, 36))] + [request_features([B_tr[i] for i in b], EndpointProfile().fit([B_tr[i] for i in a]))
                for a, b in KFold(5, shuffle=True, random_state=0).split(B_tr)])
X = np.vstack([XB, request_features(A_tr, prof)]); y = np.r_[np.zeros(len(XB)), np.ones(len(A_tr))]
rf = RandomForestClassifier(200, min_samples_leaf=2, class_weight='balanced_subsample', n_jobs=1, random_state=0).fit(X, y)
sc = StandardScaler().fit(XB)
iso = IsolationForest(n_estimators=200, max_samples=256, random_state=0).fit(sc.transform(XB))
ref = -iso.score_samples(sc.transform(request_features(B_val, prof)))
trained = {key(r) for r in B_tr + B_val}
base = next(r for r in parse_csic(f'{D}/normalTrafficTest.txt') if key(r) not in trained and r['method'] == 'GET' and r['query'].count('=') >= 2)
name, rest = base['query'].split('=', 1); tail = rest.split('&', 1)[1]
def variant(value): return dict(base, query=f'{name}={value}&{tail}')
cases = [('Benign test request', base),
         ('SQL injection', variant("1%27+OR+%271%27%3D%271")),
         ('XSS', variant('%3Cscript%3Ealert(1)%3C/script%3E')),
         ('Path traversal', variant('../../../../etc/passwd')),
         ('Unknown parameter', dict(base, query=base['query'] + '&debug=true')),
         ('Real CSIC anomaly', A_te[0])]
Xs = request_features([r for _, r in cases], prof)
p = rf.predict_proba(Xs)[:, 1]; q = percentile_map(-iso.score_samples(sc.transform(Xs)), ref)
print(f"\nEndpoint used: {base['path']}\n{'Request':22s}{'p_RF':>7s}{'q_IF':>7s}{'score':>7s}  Alert tier")
for (n, _), a, b in zip(cases, p, q):
    tier = 'High' if a >= .5 and b >= .5 else 'Medium' if a >= .5 else 'Review' if b >= .5 else 'none (allowed)'
    print(f'{n:22s}{a:7.2f}{b:7.2f}{max(a, b):7.2f}  {tier}')
