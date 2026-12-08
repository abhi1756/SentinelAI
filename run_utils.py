import numpy as np

def percentile_map(s, ref, tau=0.99):
    """Map raw anomaly score to [0,1] via empirical CDF on benign validation,
    piecewise-linearly so that the operating percentile tau maps to 0.5."""
    ref = np.sort(ref)
    q = np.searchsorted(ref, s, side='right') / len(ref)
    return np.where(q < tau, 0.5 * q / tau, 0.5 + 0.5 * (q - tau) / (1 - tau))
