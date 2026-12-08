"""Parsing and feature extraction for HTTP/API requests (CSIC 2010 format)."""
import re, math
from collections import Counter, defaultdict
from urllib.parse import urlsplit, unquote_plus, parse_qsl
import numpy as np

REQ_START = re.compile(r'^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS) (\S+) HTTP/\d\.\d', re.M)

def parse_csic(path):
    with open(path, encoding='latin-1') as fh:
        txt = fh.read().replace('\r\n', '\n')
    starts = [m.start() for m in REQ_START.finditer(txt)]
    starts.append(len(txt))
    reqs = []
    for a, b in zip(starts[:-1], starts[1:]):
        block = txt[a:b].strip('\n')
        head, _, body = block.partition('\n\n')
        lines = head.split('\n')
        method, url, _ = lines[0].split(' ', 2)
        headers = {}
        for ln in lines[1:]:
            if ':' in ln:
                k, v = ln.split(':', 1)
                headers[k.strip().lower()] = v.strip()
        u = urlsplit(url)
        reqs.append(dict(method=method, path=u.path, query=u.query,
                         body=body.strip(), headers=headers))
    return reqs

def params_of(r):
    raw = '&'.join(x for x in (r['query'], r['body']) if x)
    try:
        return parse_qsl(raw, keep_blank_values=True, encoding='latin-1')
    except Exception:
        return []

def payload_text(r):
    """Decoded request line content used for lexical features. Headers such as
    Cookie/session IDs are deliberately excluded to avoid identifier leakage."""
    raw = r['path'] + ('?' + r['query'] if r['query'] else '') + (' ' + r['body'] if r['body'] else '')
    return unquote_plus(raw, encoding='latin-1')

SQL = ['select', 'union', 'insert', 'update', 'delete', 'drop', 'from', 'where',
       ' or ', ' and ', 'sleep', 'benchmark', 'exec', '--', '/*', 'char(', 'concat']
XSS = ['<script', 'alert', 'onerror', 'onload', 'javascript:', '<iframe', '<img',
       'src=', 'document.', 'eval(']
CMD = [';', '|', '`', '$(', '/etc/passwd', 'cat ', 'wget', 'bash', 'cmd.exe', '&&']
TRAV = ['../', '..\\', '%2e%2e', 'etc/', 'win.ini', 'boot.ini']
SPECIAL = "'\"<>;()=&%/\\*|`$#{}[]!+,-"

def entropy(s):
    if not s:
        return 0.0
    c = Counter(s); n = len(s)
    return -sum(v / n * math.log2(v / n) for v in c.values())

def lexical_vector(text, raw=''):
    t = text.lower(); n = max(len(t), 1)
    f = [len(t), entropy(t),
         sum(ch.isdigit() for ch in t) / n,
         sum(ch.isalpha() for ch in t) / n,
         sum(ord(ch) > 127 for ch in t) / n,
         sum(ch in SPECIAL for ch in t) / n,
         sum(t.count(k) for k in SQL),
         sum(t.count(k) for k in XSS),
         sum(t.count(k) for k in CMD),
         sum(t.count(k) for k in TRAV),
         raw.count('%'),
         int('%25' in raw.lower())]
    f += [t.count(ch) for ch in "'\"<>;()-#*/="]
    return f

LEX_NAMES = (['len', 'entropy', 'digit_ratio', 'alpha_ratio', 'nonascii_ratio',
              'special_ratio', 'sql_kw', 'xss_kw', 'cmd_kw', 'trav_kw',
              'pct_count', 'double_enc'] + ['cnt_' + c for c in "'\"<>;()-#*/="])

class EndpointProfile:
    """Per-endpoint behavioural profile learned from benign training traffic only
    (in the spirit of Kruegel & Vigna's attribute-length/structure models)."""
    def fit(self, reqs):
        self.params = defaultdict(set)
        self.lens = defaultdict(list)
        self.charsets = defaultdict(set)
        self.methods = defaultdict(set)
        for r in reqs:
            ep = r['path']
            self.methods[ep].add(r['method'])
            for k, v in params_of(r):
                self.params[ep].add(k)
                self.lens[(ep, k)].append(len(v))
                self.charsets[(ep, k)].update(self._cls(v))
        self.stat = {k: (np.mean(v), np.std(v) + 1.0) for k, v in self.lens.items()}
        return self

    @staticmethod
    def _cls(v):
        return {('d' if c.isdigit() else 'a' if c.isalpha() else c) for c in v}

    def vector(self, r):
        ep = r['path']; ps = params_of(r)
        known_ep = ep in self.params
        unk_params = sum(k not in self.params.get(ep, ()) for k, _ in ps)
        zs, newchars = [0.0], 0
        for k, v in ps:
            if (ep, k) in self.stat:
                m, s = self.stat[(ep, k)]
                zs.append(abs(len(v) - m) / s)
                newchars += len(self._cls(v) - self.charsets[(ep, k)])
        return [int(not known_ep), int(r['method'] not in self.methods.get(ep, ())),
                unk_params, len(ps), max(zs), float(np.mean(zs)), newchars,
                len(r['body']), len(r['query']), r['path'].count('/'),
                int(r['method'] == 'POST'), len(r['headers'])]

PROF_NAMES = ['unseen_endpoint', 'unseen_method', 'unknown_params', 'n_params',
              'max_len_z', 'mean_len_z', 'new_char_classes', 'body_len',
              'query_len', 'path_depth', 'is_post', 'n_headers']

def request_features(reqs, profile):
    X = []
    for r in reqs:
        raw = r['path'] + '?' + r['query'] + ' ' + r['body']
        X.append(lexical_vector(payload_text(r), raw) + profile.vector(r))
    return np.asarray(X, dtype=float)

FEAT_NAMES = LEX_NAMES + PROF_NAMES

# Simplified signature baseline (hand-written regexes; NOT the OWASP CRS)
RULES = [re.compile(p, re.I) for p in [
    r"(\bunion\b.+\bselect\b|\bselect\b.+\bfrom\b|\binsert\b.+\binto\b|\bdrop\b\s+\btable\b)",
    r"('|\")\s*(or|and)\s+[\w'\"]+\s*=",
    r"(--|#|/\*)\s*$",
    r"<\s*script|javascript:|on(error|load|mouseover)\s*=",
    r"\.\./|\.\.\\|/etc/passwd|win\.ini",
    r"(;|\||`|\$\()\s*(ls|cat|id|whoami|wget|curl|nc|bash|sh)\b",
]]

def rule_baseline(texts):
    return np.array([int(any(p.search(t) for p in RULES)) for t in texts])
