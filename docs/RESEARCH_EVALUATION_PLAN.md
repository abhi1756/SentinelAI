# Research Questions & Experimental Evaluation Plan
## SentinelAI: AI-Based API Security & Anomaly Detection Platform

---

## 1. Research Context & Academic Motivation

Traditional intrusion detection and Web Application Firewalls (WAFs) primarily function via static signature matching (e.g., OWASP Core Rule Set) or fixed rate-limit thresholds. While effective against textbook injection patterns, they exhibit severe vulnerabilities against:
1. **Adversarial and Unseen Payloads**: Obfuscated injection patterns or zero-day exploits not cataloged in signature rulebases.
2. **Behavioral Logic Abuses (OWASP API Top 10)**: Attacks composed of syntactically valid requests that violate business logic over time (e.g., sequential object enumeration / BOLA, credential stuffing, scanning).

Furthermore, empirical security literature is plagued by **evaluation leakage**: studies frequently report artificially inflated accuracy (>99.5%) due to duplicate records existing simultaneously across training and testing splits.

---

## 2. Formal Research Questions & Hypotheses

### Research Question 1 (RQ1 - Hybrid Detection Quality)
> *Does fusing an unsupervised anomaly detector (Isolation Forest) with a supervised classifier (Random Forest) via percentile calibration improve detection recall on unseen attack families compared to purely rule-based or single-model baselines, while maintaining an operational false positive rate (FPR $\le 1.0\%$)?*

- **Hypothesis 1 ($H_1$)**: A calibrated hybrid model achieves significantly higher recall ($\ge 35\%$ improvement) on previously withheld attack families (open-world evaluation) than a purely supervised Random Forest, without exceeding a 1.0% false-positive rate on benign traffic.

### Research Question 2 (RQ2 - Data Leakage Impact)
> *To what extent does naive random train-test splitting on public web intrusion benchmarks inflate reported detection metrics due to duplicate sample memorization?*

- **Hypothesis 2 ($H_2$)**: Eliminating exact duplicate requests in the CSIC 2010 benchmark reveals that over 70% of test instances are redundant duplicates; evaluating under a deduplicated protocol exposes true generalization performance without artificial memorization bias.

### Research Question 3 (RQ3 - Latency & Explainability Overhead)
> *Can multi-dimensional behavioral windowing and feature attribution be computed inline without introducing unacceptable latency ($> 20$ ms) into high-throughput API workflows?*

- **Hypothesis 3 ($H_3$)**: Amortized per-request feature extraction and calibrated inference in Python/FastAPI executes in $< 1.0$ ms in batch mode and $< 20$ ms per single-window evaluation, meeting enterprise latency SLAs for out-of-band security monitoring.

---

## 3. Dataset Strategy

To ensure comprehensive scientific validation, the evaluation utilizes a **tri-dataset methodology**:

```
+-----------------------------------------------------------------------------------------+
|                               Tri-Dataset Evaluation Matrix                             |
|                                                                                         |
|  1. HTTP DATASET CSIC 2010       2. HttpParamsDataset           3. Synthetic Behavioral |
|  - Real-world HTTP requests      - Labeled attack families      - Spring Boot telemetry |
|  - 36,000 normal, 25,065 attack  - SQLi, XSS, CMDi, Traversal   - 60s sliding windows   |
|  - Used for Leakage Analysis     - Used for Unseen Family Test  - Evaluates BOLA/Scans  |
+-----------------------------------------------------------------------------------------+
```

### 3.1 HTTP DATASET CSIC 2010 (Payload & Leakage Benchmark)
- **Origin**: Spanish National Research Council (CSIC).
- **Public Claim**: 36,000 normal training requests, 36,000 normal test requests, and 25,065 anomalous requests.
- **Empirical Measurement**: Our lexical hashing reveals that **only 9,644 normal training requests are unique**, and **26,704 test requests (74.2%) are exact duplicates** of training instances.
- **Protocol**: Exact duplicates across train and test partitions are purged. Splits are repeated across 5 distinct random seeds.

### 3.2 HttpParamsDataset (Isolated Parameter Benchmark)
- **Composition**: 19,304 benign parameter values and 11,763 labeled attack payloads (SQLi: 10,852; XSS: 532; Path Traversal: 290; CMDi: 89).
- **Protocol**: Leave-One-Attack-Type-Out (LOATO). For each attack family, the model is trained on benign data plus the remaining 3 families, and evaluated strictly on the withheld family.

### 3.3 Synthetic Behavioral API Dataset (Spring Boot Telemetry)
- **Generator**: A custom script simulating 100 concurrent clients across 4 realistic attack scenarios and normal baseline activity:
  - Scenario 1: Normal authenticated banking transactions (account checks, small transfers).
  - Scenario 2: High-frequency request burst (DDoS / automated scraper).
  - Scenario 3: Endpoint reconnaissance & scanning (`/admin`, `/actuator`, `/internal`, 404 floods).
  - Scenario 4: Credential stuffing / Brute-force ($401/403$ bursts on `/api/v1/demo/auth/login`).
  - Scenario 5: BOLA / IDOR resource enumeration (sequential requests to `/api/v1/demo/accounts/{id}`).

---

## 4. Evaluation Metrics & Statistical Protocol

In imbalanced security datasets, overall accuracy is misleading (a model predicting 100% normal achieves 99% accuracy if attacks comprise 1% of traffic). We report:

1. **Precision ($P$)**: $\frac{TP}{TP + FP}$
2. **Recall ($R$)**: $\frac{TP}{TP + FN}$
3. **F1-Score**: $\frac{2 \cdot P \cdot R}{P + R}$
4. **False Positive Rate (FPR)**: $\frac{FP}{FP + TN}$ (Must remain $\le 1.0\%$)
5. **Precision-Recall AUC (PR-AUC)**: Computed via average precision, far more sensitive to class imbalance than ROC-AUC.
6. **Inference Latency**: Median and 95th percentile wall-clock time in milliseconds.

All reported metrics represent the arithmetic mean and standard deviation over **5 independent random seeds**.

---

## 5. Experimental Plan & Baseline Comparison Matrix

### Experiment 1: Benchmark Comparison on Deduplicated CSIC 2010
Evaluate the following configurations on the deduplicated CSIC test set:

| Model ID | Model Name | Supervision Type | Core Mechanism | Target Role |
| :--- | :--- | :--- | :--- | :--- |
| **M1** | Static Regex Rules | Deterministic | 6 regex rules for SQLi, XSS, traversal | Signature baseline |
| **M2** | LR-TFIDF | Supervised | Logistic Regression on char 1–3 grams | Classic NLP baseline |
| **M3** | One-Class SVM | Unsupervised | RBF kernel ($\nu = 0.01$) on 5,000 benign samples | Boundary baseline |
| **M4** | Isolation Forest | Unsupervised | 200 trees, fitted on benign samples only | Zero-day baseline |
| **M5** | Random Forest | Supervised | 200 trees with balanced class weights | Known attack classifier |
| **M6** | **Proposed Hybrid** | **Dual-Engine** | **Percentile calibrated max-score fusion** | **Proposed System** |

### Experiment 2: Feature Set Ablation Study
Measure feature set contributions on the CSIC 2010 test set:
- Configuration A: Lexical features only (25 features).
- Configuration B: Endpoint behavioral profile only (12 features).
- Configuration C: Full feature vector (37 features).

### Experiment 3: Open-World Generalization (Leave-One-Attack-Type-Out)
Evaluate recall degradation when an entire attack category is omitted from the training corpus (simulating novel zero-day exploits).

### Experiment 4: Behavioral Session Anomaly Detection
Evaluate sliding-window detection quality on the synthetic Spring Boot banking telemetry, measuring detection rates for BOLA enumeration and credential stuffing.
