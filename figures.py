"""Draws Figs. 1-3 of the paper from results/*.json."""
import os
import json, numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, 'fig')
os.makedirs(OUT, exist_ok=True)
plt.rcParams.update({'font.family': 'serif', 'font.serif': ['Times New Roman', 'STIXGeneral', 'DejaVu Serif'], 'font.size': 8.5, 'mathtext.fontset':'stix',
                     'axes.edgecolor': '#52514e', 'axes.linewidth': 0.6, 'axes.labelcolor': '#0b0b0b',
                     'xtick.color': '#52514e', 'ytick.color': '#52514e', 'axes.spines.top': False,
                     'axes.spines.right': False, 'savefig.dpi': 600, 'legend.frameon': False})
C = {'RF': '#2a78d6', 'Hybrid': '#eb6834', 'IF': '#1baf7a', 'LR-TFIDF': '#eda100', 'OCSVM': '#e87ba4'}
c = json.load(open(os.path.join(BASE, 'results', 'csic.json'), encoding='utf-8'))
p = json.load(open(os.path.join(BASE, 'results', 'params.json'), encoding='utf-8'))

# ---- Fig 1: architecture --------------------------------------------------
fig, ax = plt.subplots(figsize=(3.5, 4.1)); ax.set_xlim(0, 100); ax.set_ylim(0, 112); ax.axis('off')
def box(x, y, w, h, t, fc='#eef3fb', ec='#2a78d6', fs=8):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.3,rounding_size=1.5', fc=fc, ec=ec, lw=0.8))
    ax.text(x + w / 2, y + h / 2, t, ha='center', va='center', fontsize=fs, linespacing=1.2)
def arr(x1, y1, x2, y2):
    ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle='-|>', mutation_scale=7, lw=0.7, color='#52514e'))
g = ('#f4f4f2', '#52514e')
box(1, 99, 29, 11, 'API clients\n(apps, partners)', *g)
box(35.5, 99, 29, 11, 'API gateway /\nreverse proxy', *g)
box(70, 99, 29, 11, 'Backend\nREST services', *g)
arr(30.5, 104.5, 35, 104.5); arr(65, 104.5, 69.5, 104.5)
box(22, 80, 56, 11, '1. Request capture & parsing\n(method, path, parameters, body)')
arr(50, 99, 50, 91.5)
box(1, 58, 46, 14, '2a. Lexical features (24)\nlength, entropy, char ratios,\nattack-token counts')
box(53, 58, 46, 14, '2b. Endpoint profile (12)\nunknown params, length z,\nnew char classes, method')
arr(40, 80, 24, 72.5); arr(60, 80, 76, 72.5)
box(28, 43, 44, 8, 'Feature vector x (36-d)', '#f4f4f2', '#52514e')
arr(24, 58, 40, 51.5); arr(76, 58, 60, 51.5)
box(1, 22, 46, 13, '3a. Random Forest\nsupervised, known attacks\n$p_{RF}(x)$', '#fdf0ea', '#eb6834')
box(53, 22, 46, 13, '3b. Isolation Forest\nbenign-only novelty\n$q_{IF}(x)$', '#e9f7f1', '#1baf7a')
arr(40, 43, 24, 35.5); arr(60, 43, 76, 35.5)
box(14, 3, 72, 12, '4. Fusion $s=\\max(p_{RF},q_{IF})$ and alert tiers\nHigh / Medium / Review  $\\rightarrow$  SOC / SIEM')
arr(24, 22, 38, 15.5); arr(76, 22, 62, 15.5)
fig.savefig(f'{OUT}/fig1_architecture.png', bbox_inches='tight'); plt.close(fig)

# ---- Fig 2: PR curves (CSIC, seed 0) --------------------------------------
cur = c['runs'][0]['curves']; R = c['runs']
fig, ax = plt.subplots(figsize=(3.5, 3.0))
styles = {'RF': '-', 'Hybrid': '--', 'LR-TFIDF': '-.', 'OCSVM': ':', 'IF': (0, (5, 1.5, 1, 1.5))}
for n in ['RF', 'Hybrid', 'LR-TFIDF', 'OCSVM', 'IF']:
    ap = np.mean([r['models'][n]['pr_auc'] for r in R])
    ax.plot(cur[n]['r'], cur[n]['p'], linestyle=styles[n], color=C[n], lw=1.4, label=f'{n} (AP={ap:.3f})')
base = R[0]['sizes']['test_attack'] / R[0]['sizes']['test']
ax.axhline(base, color='#a3a29b', lw=0.6); ax.text(0.2, base - 0.045, f'no-skill = {base:.2f}', fontsize=7.5, color='#52514e')
ax.set_xlabel('Recall'); ax.set_ylabel('Precision'); ax.set_xlim(0, 1.01); ax.set_ylim(0.4, 1.01)
ax.grid(alpha=0.25, lw=0.4); ax.legend(loc='upper center', ncol=3, fontsize=7.5, bbox_to_anchor=(0.48, -0.2), columnspacing=0.9, handlelength=1.8)
ins = ax.inset_axes([0.12, 0.24, 0.42, 0.40])
for n in ['RF', 'Hybrid', 'LR-TFIDF', 'OCSVM']:
    ins.plot(cur[n]['r'], cur[n]['p'], linestyle=styles[n], color=C[n], lw=1.1)
ins.set_xticks([0.85, 0.90, 0.95, 1.0]);ins.set_xlim(0.85, 1.0); ins.set_ylim(0.9, 1.003); ins.tick_params(labelsize=7); ins.grid(alpha=0.25, lw=0.3)
ins.set_title('zoom: recall 0.85–1.0', fontsize=7.5, color='#52514e')
fig.savefig(f'{OUT}/fig2_pr_csic.png', bbox_inches='tight'); plt.close(fig)

# ---- Fig 3: leave-one-attack-type-out recall -------------------------------
types = ['sqli', 'xss', 'cmdi', 'path-traversal']; lab = ['SQLi', 'XSS', 'CMDi', 'Path trav.']
ms = ['LR-TFIDF', 'RF', 'IF', 'Hybrid']; hat = {'LR-TFIDF': '', 'RF': '', 'IF': '////', 'Hybrid': 'xxxx'}
fig, ax = plt.subplots(figsize=(3.5, 2.35)); w = 0.2; x = np.arange(4)
for i, m in enumerate(ms):
    v = [np.mean([s[m]['rec'] for s in p['loao'][t]]) * 100 for t in types]
    e = [np.std([s[m]['rec'] for s in p['loao'][t]]) * 100 for t in types]
    b = ax.bar(x + (i - 1.5) * w, v, w * 0.9, yerr=e, color=C[m], hatch=hat[m], edgecolor='white', lw=0.3,
               error_kw=dict(lw=0.5, capsize=1.2, ecolor='#52514e'), label=m)
    for xi, vi, ei in zip(x + (i - 1.5) * w, v, e):
        ax.text(xi, vi + ei + 1.5, f'{vi:.0f}', ha='center', fontsize=7, color='#0b0b0b')
ax.set_xticks(x); ax.set_xticklabels(lab); ax.set_ylabel('Recall on held-out type (%)'); ax.set_ylim(0, 112)
ax.set_yticks([0, 25, 50, 75, 100]); ax.grid(axis='y', alpha=0.25, lw=0.4)
ax.legend(ncol=4, loc='upper center', bbox_to_anchor=(0.5, 1.13), fontsize=8, handlelength=1.2, columnspacing=0.9)
fig.savefig(f'{OUT}/fig3_loao.png', bbox_inches='tight'); plt.close(fig)
print('ok')
