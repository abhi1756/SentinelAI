# Intelligent API Security and Anomaly Detection Using Machine Learning

Code for the paper of the same name. It reproduces the paper's tables, figures and
detection results (latency depends on the computer). Full instructions: `MANUAL.pdf`.

## Quick start (Python 3.14)

    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt     (Windows)
    .venv/bin/python -m pip install -r requirements.txt         (Linux/macOS)

Put the dataset files in `data/` (see MANUAL, step 3), then:

    .venv\Scripts\python run_all.py      full reproduction, about 4 minutes
    .venv\Scripts\python demo.py         short demonstration, under a minute

## Files

| File | Purpose |
|---|---|
| features.py | Request parsing, 24 lexical + 12 endpoint-profile features, rule baseline |
| run_utils.py | Percentile calibration, Eq. (3) |
| run_csic.py | CSIC 2010 experiments: Tables III-IV, Fig. 2, alert tiers, latency |
| run_params.py | HttpParamsDataset experiments: Fig. 3 |
| figures.py | Draws Figs. 1-3 |
| check_data.py | Verifies dataset checksums |
| verify_results.py | Compares new results with `reference_results/` |
| demo.py | Scores sample requests and shows alert tiers |
| run_all.py | Runs everything in order |
| reference_results/ | Results behind the paper |

The datasets are third-party and are not redistributed here.
