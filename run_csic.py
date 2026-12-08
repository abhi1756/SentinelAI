"""Experiments on HTTP DATASET CSIC 2010. All numbers written to results/csic.json."""
import os, sys, json, time
import numpy as np
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.svm import OneClassSVM
from sklearn.preprocessing import StandardScaler
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import (accuracy_score, precision_score, recall_score, f1_score,
                             confusion_matrix, average_precision_score, roc_auc_score,
                             precision_recall_curve)
from features import *
from run_utils import percentile_map

BASE = os.path.dirname(os.path.abspath(__file__))

if len(sys.argv) != 2:
    sys.exit('Usage: python run_csic.py data/csic')
D = sys.argv[1]
OUT = os.path.join(BASE, 'results')
os.makedirs(OUT, exist_ok=True)

norm_tr = parse_csic(f'{D}/normalTrafficTraining.txt')
norm_te = parse_csic(f'{D}/normalTrafficTest.txt')
anom = parse_csic(f'{D}/anomalousTrafficTest.txt')
key = lambda r: (r['method'], payload_text(r))

info = dict(n_norm_train=len(norm_tr), n_norm_test=len(norm_te), n_anom=len(anom))
info['unique_norm_train'] = len({key(r) for r in norm_tr})
info['unique_norm_test'] = len({key(r) for r in norm_te})
info['unique_anom'] = len({key(r) for r in anom})
info['n_endpoints'] = len({r['path'] for r in norm_tr + norm_te + anom})
trkeys = {key(r) for r in norm_tr}
info['overlap_normtest_in_normtrain'] = sum(key(r) in trkeys for r in norm_te)
print(info)

def metrics(y, pred, score):
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return dict(acc=accuracy_score(y, pred), prec=precision_score(y, pred, zero_division=0),
                rec=recall_score(y, pred), f1=f1_score(y, pred), fpr=fp / (fp + tn),
                pr_auc=average_precision_score(y, score), roc_auc=roc_auc_score(y, score),
                tn=int(tn), fp=int(fp), fn=int(fn), tp=int(tp))

def run(seed, ablate=None):
    rng = np.random.RandomState(seed)
    # dedup anomalies, split 50/50 into train/test pools
    seen, A = set(), []
    for r in anom:
        if key(r) not in seen:
            seen.add(key(r)); A.append(r)
    A_tr, A_te = train_test_split(A, test_size=0.5, random_state=seed)
    # benign: training file -> train/val ; test file -> test
    seenb, NB = set(), []
    for r in norm_tr:
        if key(r) not in seenb:
            seenb.add(key(r)); NB.append(r)
    B_tr, B_val = train_test_split(NB, test_size=0.2, random_state=seed)
    A_tr, A_val = train_test_split(A_tr, test_size=0.2, random_state=seed)
    trk = {key(r) for r in B_tr + A_tr + B_val + A_val}
    B_te, seent = [], set()
    for r in norm_te:                                   # unique, and not seen in train/val
        if key(r) not in trk and key(r) not in seent:
            seent.add(key(r)); B_te.append(r)
    A_te = [r for r in A_te if key(r) not in trk]

    prof = EndpointProfile().fit(B_tr)          # profile from benign training only
    def XY(B, Aa):
        R = B + Aa
        return R, request_features(R, prof), np.r_[np.zeros(len(B)), np.ones(len(Aa))].astype(int)
    # out-of-fold profile features for benign training rows (avoid self-inclusion bias)
    from sklearn.model_selection import KFold
    XB = np.zeros((len(B_tr), len(FEAT_NAMES)))
    for a, b in KFold(5, shuffle=True, random_state=seed).split(B_tr):
        p_ = EndpointProfile().fit([B_tr[i] for i in a])
        XB[b] = request_features([B_tr[i] for i in b], p_)
    Rtr = B_tr + A_tr
    Xtr = np.vstack([XB, request_features(A_tr, prof)])
    ytr = np.r_[np.zeros(len(B_tr)), np.ones(len(A_tr))].astype(int)
    Rva, Xva, yva = XY(B_val, A_val)
    Rte, Xte, yte = XY(B_te, A_te)
    cols = slice(None)
    if ablate == 'lexical_only':
        cols = slice(0, len(LEX_NAMES))
    elif ablate == 'profile_only':
        cols = slice(len(LEX_NAMES), None)
    Xtr, Xva, Xte = Xtr[:, cols], Xva[:, cols], Xte[:, cols]
    res = dict(sizes=dict(train=len(ytr), train_attack=int(ytr.sum()), val=len(yva),
                          test=len(yte), test_attack=int(yte.sum()),
                          test_benign=len(B_te)))
    out = {}

    rf = RandomForestClassifier(n_estimators=200, min_samples_leaf=2, n_jobs=1,
                                class_weight='balanced_subsample', random_state=seed).fit(Xtr, ytr)
    p_rf = rf.predict_proba(Xte)[:, 1]
    out['RF'] = metrics(yte, (p_rf >= 0.5).astype(int), p_rf)
    if ablate:
        return dict(res, models=out)

    sc = StandardScaler().fit(Xtr[ytr == 0])
    iso = IsolationForest(n_estimators=200, max_samples=256, random_state=seed).fit(sc.transform(Xtr[ytr == 0]))
    s_va = -iso.score_samples(sc.transform(Xva[yva == 0]))
    s_te = -iso.score_samples(sc.transform(Xte))
    u_te = percentile_map(s_te, s_va)
    out['IF'] = metrics(yte, (u_te >= 0.5).astype(int), s_te)

    sub = rng.choice(np.where(ytr == 0)[0], 5000, replace=False)
    oc = OneClassSVM(nu=0.01, gamma='scale').fit(sc.transform(Xtr[sub]))
    o_va = -oc.decision_function(sc.transform(Xva[yva == 0]))
    o_te = -oc.decision_function(sc.transform(Xte))
    out['OCSVM'] = metrics(yte, (percentile_map(o_te, o_va) >= 0.5).astype(int), o_te)

    T = lambda R: [r['method'] + ' ' + payload_text(r) for r in R]
    tf = TfidfVectorizer(analyzer='char', ngram_range=(1, 3), min_df=2, max_features=50000,
                         lowercase=True, sublinear_tf=True)
    Ttr = tf.fit_transform(T(Rtr)); Tte = tf.transform(T(Rte))
    lr = LogisticRegression(max_iter=2000, C=4.0, class_weight='balanced').fit(Ttr, ytr)
    p_lr = lr.predict_proba(Tte)[:, 1]
    out['LR-TFIDF'] = metrics(yte, (p_lr >= 0.5).astype(int), p_lr)

    rb = rule_baseline(T(Rte))
    out['Rules'] = metrics(yte, rb, rb.astype(float))

    p_h = np.maximum(p_rf, u_te)
    out['Hybrid'] = metrics(yte, (p_h >= 0.5).astype(int), p_h)
    # alert tiers on test set
    rf_hit, if_hit = p_rf >= 0.5, u_te >= 0.5
    tiers = {}
    for name, m in [('both', rf_hit & if_hit), ('rf_only', rf_hit & ~if_hit), ('if_only', ~rf_hit & if_hit)]:
        tiers[name] = dict(n=int(m.sum()), attack_frac=float(yte[m].mean()) if m.sum() else None)
    res['tiers'] = tiers
    res['models'] = out
    if seed == 0:
        curves = {}
        for n, s in [('RF', p_rf), ('IF', s_te), ('OCSVM', o_te), ('LR-TFIDF', p_lr), ('Hybrid', p_h)]:
            p, r, _ = precision_recall_curve(yte, s)
            idx = np.linspace(0, len(p) - 1, min(400, len(p))).astype(int)
            curves[n] = dict(p=p[idx].tolist(), r=r[idx].tolist())
        res['curves'] = curves
        res['importances'] = sorted(zip(FEAT_NAMES, rf.feature_importances_.tolist()), key=lambda x: -x[1])[:10]
        # latency: single-request end-to-end (features + RF + IF), median and p95
        prof_ = prof; lat1 = []
        for r in Rte[:2000:4]:
            t0 = time.perf_counter()
            x = request_features([r], prof_)
            a = rf.predict_proba(x)[:, 1]; b = iso.score_samples(sc.transform(x))
            lat1.append((time.perf_counter() - t0) * 1000)
        t0 = time.perf_counter()
        x = request_features(Rte, prof); rf.predict_proba(x); iso.score_samples(sc.transform(x))
        batch = (time.perf_counter() - t0) / len(Rte) * 1000
        fe0 = time.perf_counter(); request_features(Rte, prof); fe = (time.perf_counter() - fe0) / len(Rte) * 1000
        res['latency_ms'] = dict(single_median=float(np.median(lat1)), single_p95=float(np.percentile(lat1, 95)),
                                 batch_per_req=batch, feature_per_req=fe)
    return res

allres = dict(info=info, runs=[run(s) for s in range(5)])
allres['ablation'] = {a: [run(s, a)['models']['RF'] for s in range(5)]
                      for a in ['lexical_only', 'profile_only']}
with open(f'{OUT}/csic.json', 'w') as fh:
    json.dump(allres, fh, indent=1)
for m in allres['runs'][0]['models']:
    v = {k: np.mean([r['models'][m][k] for r in allres['runs']]) for k in ['acc', 'prec', 'rec', 'f1', 'fpr', 'pr_auc']}
    print(m, {k: round(x, 4) for k, x in v.items()})
print(allres['runs'][0]['sizes'], allres['runs'][0]['tiers'], allres['runs'][0]['latency_ms'])
for a, l in allres['ablation'].items():
    print(a, round(np.mean([x['f1'] for x in l]), 4), round(np.mean([x['pr_auc'] for x in l]), 4))
