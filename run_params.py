"""HttpParamsDataset: in-distribution test and leave-one-attack-type-out (unseen attack) test."""
import os, sys, json
import numpy as np, pandas as pd
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score, recall_score, precision_score, average_precision_score, confusion_matrix
from features import lexical_vector, rule_baseline
from run_utils import percentile_map

BASE = os.path.dirname(os.path.abspath(__file__))

if len(sys.argv) != 2:
    sys.exit('Usage: python run_params.py data/httpparams')
D = sys.argv[1]
tr = pd.read_csv(f'{D}/payload_train.csv', keep_default_na=False)
te = pd.read_csv(f'{D}/payload_test.csv', keep_default_na=False)
full = pd.read_csv(f'{D}/payload_full.csv', keep_default_na=False)
info = dict(train=tr.attack_type.value_counts().to_dict(), test=te.attack_type.value_counts().to_dict(),
            full=full.attack_type.value_counts().to_dict(),
            unique_full=int(full.payload.nunique()),
            test_in_train=int(te.payload.isin(set(tr.payload)).sum()))
# remove exact test/train duplicates and within-split duplicates
tr = tr.drop_duplicates('payload')
te = te.drop_duplicates('payload'); te = te[~te.payload.isin(set(tr.payload))]
info['train_dedup'] = tr.attack_type.value_counts().to_dict()
info['test_dedup'] = te.attack_type.value_counts().to_dict()
print(info)
X = lambda df: np.array([lexical_vector(p, p) for p in df.payload], float)
Xtr_all, Xte_all = X(tr), X(te)
ytr_all = (tr.label == 'anom').values.astype(int); yte_all = (te.label == 'anom').values.astype(int)

def fit_eval(train_mask, test_mask, seed=0):
    Xtr, ytr = Xtr_all[train_mask], ytr_all[train_mask]
    Xte, yte = Xte_all[test_mask], yte_all[test_mask]
    ben = np.where(ytr == 0)[0]
    b_fit, b_val = train_test_split(ben, test_size=0.2, random_state=seed)
    rf = RandomForestClassifier(200, min_samples_leaf=2, class_weight='balanced_subsample',
                                n_jobs=1, random_state=seed).fit(Xtr, ytr)
    sc = StandardScaler().fit(Xtr[b_fit])
    iso = IsolationForest(n_estimators=200, random_state=seed).fit(sc.transform(Xtr[b_fit]))
    ref = -iso.score_samples(sc.transform(Xtr[b_val]))
    u = percentile_map(-iso.score_samples(sc.transform(Xte)), ref)
    p = rf.predict_proba(Xte)[:, 1]
    T = TfidfVectorizer(analyzer='char', ngram_range=(1, 3), min_df=2, sublinear_tf=True)
    lr = LogisticRegression(max_iter=2000, C=4, class_weight='balanced').fit(
        T.fit_transform(tr.payload.values[train_mask]), ytr)
    pl = lr.predict_proba(T.transform(te.payload.values[test_mask]))[:, 1]
    rb = rule_baseline(te.payload.values[test_mask])
    out = {}
    for n, s, d in [('RF', p, p >= .5), ('IF', u, u >= .5), ('LR-TFIDF', pl, pl >= .5),
                    ('Rules', rb.astype(float), rb == 1), ('Hybrid', np.maximum(p, u), np.maximum(p, u) >= .5)]:
        tn, fp, fn, tp = confusion_matrix(yte, d, labels=[0, 1]).ravel()
        out[n] = dict(rec=recall_score(yte, d), prec=precision_score(yte, d, zero_division=0),
                      f1=f1_score(yte, d), fpr=fp / (fp + tn), pr_auc=average_precision_score(yte, s),
                      tp=int(tp), fn=int(fn), fp=int(fp), tn=int(tn))
    return out

res = dict(info=info)
res['in_dist'] = [fit_eval(np.ones(len(tr), bool), np.ones(len(te), bool), s) for s in range(5)]
res['loao'] = {}
for t in ['sqli', 'xss', 'cmdi', 'path-traversal']:
    trm = (tr.attack_type != t).values
    tem = ((te.attack_type == t) | (te.attack_type == 'norm')).values
    res['loao'][t] = [fit_eval(trm, tem, s) for s in range(5)]
os.makedirs(os.path.join(BASE, 'results'), exist_ok=True)
with open(os.path.join(BASE, 'results', 'params.json'), 'w') as fh:
    json.dump(res, fh, indent=1)
agg = lambda L, m, k: np.mean([x[m][k] for x in L])
print('IN-DIST', {m: (round(agg(res['in_dist'], m, 'f1'), 4), round(agg(res['in_dist'], m, 'fpr'), 4)) for m in res['in_dist'][0]})
for t, L in res['loao'].items():
    print(t, {m: (round(agg(L, m, 'rec'), 3), round(agg(L, m, 'fpr'), 4)) for m in L[0]})
