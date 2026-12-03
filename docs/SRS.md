# Software Requirements Specification (SRS)
## SentinelAI: AI-Based API Security & Anomaly Detection Platform

---

## 1. Introduction

### 1.1 Purpose
This document provides a formal Software Requirements Specification (SRS) for **SentinelAI**, a hybrid security platform engineered to monitor HTTP/REST APIs, extract real-time behavioral and lexical telemetry, detect malicious activity using deterministic rules alongside machine learning algorithms, and provide explainable threat triage for security administrators.

### 1.2 Scope of the System
SentinelAI operates as an intelligent runtime protection and monitoring layer. It protects a representative microservice application (Demo Banking REST API) and is designed for modular integration with external API gateways. The platform encompasses:
- Inline non-invasive HTTP request telemetry collection.
- Per-client behavioral windowing (60-second sliding windows) and payload parsing.
- Dual-tier detection: deterministic rule checks, unsupervised Isolation Forest anomaly scoring, and supervised Random Forest classification.
- An explainable hybrid risk-scoring engine ($R \in [0, 100]$).
- Dynamic policy enforcement (Log, Rate-Limit, Challenge, Block).
- A web-based Security Operations Center (SOC) dashboard.
- A research experiment testbed evaluating models under leakage-aware protocols.

### 1.3 Target Audience & Stakeholders
- **Security Operations Center (SOC) Analysts**: Investigate alerts, inspect contributing risk factors, and adjust risk thresholds.
- **API Developers & System Architects**: Review traffic anomalies, verify endpoint schema compliance, and inspect latency overhead.
- **Academic Mentors & Examiners**: Validate the scientific rigor of the empirical evaluation, machine learning calibration, and comparative baseline experiments.

---

## 2. Overall Description

### 2.1 Product Perspective
SentinelAI is structured as a **hybrid modular platform** consisting of a Spring Boot 3.x modular monolith (core backend and telemetry filter), a Python FastAPI microservice (stateless ML inference and model training), and a React/TypeScript frontend (analyst workstation). The platform explicitly decouples data collection from model evaluation to ensure zero interference with core application transactional integrity.

```
+-----------------------------------------------------------------------------------+
|                               SentinelAI Platform                                 |
|                                                                                   |
|  [ Client Apps ] ---> [ Spring Boot Gateway & Telemetry Filter ] ---> [ DB / Core]|
|                                      |                                            |
|                                      v (Async / REST)                             |
|                        [ Python ML Inference Engine ]                             |
|                                      |                                            |
|                                      v                                            |
|                        [ PostgreSQL Alert & Audit DB ]                            |
|                                      ^                                            |
|                                      |                                            |
|                         [ React / TS SOC Dashboard ]                              |
+-----------------------------------------------------------------------------------+
```

### 2.2 User Personas
1. **Persona A: SecOps Administrator (Admin)**
   - Role: Full administrative rights.
   - Tasks: Configures detection policies, sets risk thresholds, reviews high-severity incidents, and downloads experimental audit logs.
2. **Persona B: Security Analyst (Analyst)**
   - Role: Read/triage privileges.
   - Tasks: Inspects the real-time telemetry stream, marks false positives, reviews machine-learning feature explanations, and tracks client behavioral histories.
3. **Persona C: API Consumer / End User (Client)**
   - Role: External entity issuing HTTP requests against protected endpoints.
   - Tasks: Normal banking transactions, authenticated queries, or adversarial probing (simulated during red-team evaluation).

---

## 3. Functional Requirements (FR)

### Module 1: Authentication and Role Management
- **FR-1.1**: The platform shall provide token-based authentication using JSON Web Tokens (JWT) with standard HMAC-SHA256 signatures.
- **FR-1.2**: Passwords must be hashed using BCrypt with a minimum cost factor of 12 before persistence.
- **FR-1.3**: The system shall enforce Role-Based Access Control (RBAC) supporting two standard roles: `ROLE_ADMIN` and `ROLE_ANALYST`.
- **FR-1.4**: Token expiration shall be bounded to 60 minutes, with automatic refresh token rotation.

### Module 2: Demo Banking API (Target Protected Service)
- **FR-2.1**: The system shall host a representative banking API providing standard transactional endpoints:
  - `POST /api/v1/auth/login` (Authentication)
  - `GET /api/v1/accounts/me` (Authenticated profile & balance)
  - `GET /api/v1/accounts/{id}` (Direct object reference endpoint subject to BOLA testing)
  - `POST /api/v1/transfers` (Financial transactions)
  - `GET /api/v1/admin/audit` (Restricted administrator endpoint)
- **FR-2.2**: Each endpoint must enforce standard declarative Spring Security authorization rules.

### Module 3: API Request Telemetry Collection
- **FR-3.1**: An asynchronous servlet filter (`OncePerRequestFilter`) shall intercept all incoming HTTP requests prior to controller dispatch.
- **FR-3.2**: The filter shall extract non-sensitive metadata:
  - Timestamp (UTC ISO-8601)
  - Client identifier hash: $\text{SHA-256}(\text{Client-IP} + \text{Salt})$ or hashed API Key
  - HTTP Verb (GET, POST, PUT, DELETE, PATCH)
  - Normalized URI template (e.g., `/api/v1/accounts/{id}` instead of raw ID)
  - Query parameter keys (names only, values checked for length and character classes)
  - Response status code and downstream response time in milliseconds
- **FR-3.3 [Critical Privacy Boundary]**: Under no circumstances shall the telemetry engine persist raw passwords, authorization tokens, session cookies, credit card numbers, or full sensitive request bodies.

### Module 4: Behavioral Feature Extraction
- **FR-4.1**: The system shall maintain sliding observation windows (default: 60 seconds) per client identifier hash.
- **FR-4.2**: The feature extractor shall compute 7 core behavioral aggregations per window:
  1. `request_count`: Total requests in the window.
  2. `endpoint_diversity`: Count of distinct endpoints accessed.
  3. `error_ratio`: Proportion of $4xx$ and $5xx$ status codes.
  4. `auth_failure_count`: Total $401/403$ responses observed.
  5. `distinct_resource_ids`: Total distinct integer/UUID path arguments accessed (BOLA indicator).
  6. `inter_arrival_jitter`: Standard deviation of inter-request arrival delta times ($\sigma_{\Delta t}$).
  7. `method_entropy`: Shannon entropy of HTTP methods.
- **FR-4.3**: For payload anomaly detection, the system shall compute 25 lexical features (Shannon entropy, digit ratio, special character ratio, traversal sequences, SQL/XSS tokens).

### Module 5: Rule-Based Anomaly Detection (Baseline Engine)
- **FR-5.1**: The system shall evaluate deterministic rules against each sliding window:
  - `RULE-01 (Rate Limit Burst)`: If `request_count` > 100 within 60s $\rightarrow$ Flag Excessive Request Abuse.
  - `RULE-02 (Brute Force)`: If `auth_failure_count` $\ge 5$ within 60s $\rightarrow$ Flag Credential Stuffing.
  - `RULE-03 (Reconnaissance)`: If `endpoint_diversity` $\ge 8$ and `error_ratio` $> 0.5$ $\rightarrow$ Flag Endpoint Scanning.
  - `RULE-04 (BOLA/IDOR)`: If `distinct_resource_ids` $\ge 15$ within 60s $\rightarrow$ Flag Resource Enumeration.
- **FR-5.2**: The rule engine shall output a normalized violation score $S_{\text{rules}} \in [0.0, 1.0]$.

### Module 6 & 7: Machine Learning Detection Engine (Isolation Forest & Random Forest)
- **FR-6.1**: The Python service shall host an **unsupervised Isolation Forest** model fitted strictly on benign behavioral vectors to detect unmodeled/zero-day deviations.
- **FR-6.2**: The raw anomaly score $a(x)$ shall be mapped via empirical percentile calibration into a bounded range $q_{\text{IF}} \in [0.0, 1.0]$.
- **FR-7.1**: The Python service shall host a **supervised Random Forest** classifier trained on historical labeled attack scenarios to classify known attack distributions ($p_{\text{RF}} \in [0.0, 1.0]$).
- **FR-7.2**: The model inference endpoint must return predictions within a strict SLA ($< 15$ ms per evaluation).

### Module 8: Hybrid Risk Scoring & Fusion
- **FR-8.1**: The platform shall compute a composite risk score $R \in [0, 100]$ using a calibrated weighted formulation:
  $$R = 100 \times \left( w_{\text{rule}} \cdot S_{\text{rules}} + w_{\text{IF}} \cdot q_{\text{IF}} + w_{\text{RF}} \cdot p_{\text{RF}} \right)$$
  Default weights: $w_{\text{rule}} = 0.3$, $w_{\text{IF}} = 0.4$, $w_{\text{RF}} = 0.3$.
- **FR-8.2**: The platform shall map $R$ into four operational severity tiers:
  - **Low Risk ($0 \le R < 40$)**: Normal traffic; log metadata.
  - **Medium Risk ($40 \le R < 70$)**: Elevated anomaly; generate `REVIEW` alert for SOC.
  - **High Risk ($70 \le R < 90$)**: Confirmed attack pattern; trigger rate-limiting / CAPTCHA challenge.
  - **Critical Risk ($90 \le R \le 100$)**: Overt intrusion; temporary IP/Token block and administrative alarm.

### Module 9: Explainable Security Alerts
- **FR-9.1**: Every alert generated with $R \ge 40$ must include a human-interpretable explanation.
- **FR-9.2**: The ML service shall compute top feature attributions (using decision path decomposition or Gini feature weights) and return textual summaries (e.g., *"Elevated by 8 authentication failures and 24 sequential user ID probes"*).

### Module 10: Dynamic Security Policy Management
- **FR-10.1**: Administrators shall be able to dynamically adjust threshold boundaries ($R_{\text{medium}}, R_{\text{high}}, R_{\text{critical}}$) via the dashboard without redeploying backend services.
- **FR-10.2**: The platform shall support toggling between **Monitor Mode** (log-only, non-disruptive) and **Enforce Mode** (active rate-limiting and blocking).

### Module 11: Security Operations Dashboard (React UI)
- **FR-11.1**: Real-time KPI summary cards: Total Requests Monitored, Anomalies Flagged, Active Rate-Limited Clients, Average Model Latency.
- **FR-11.2**: Incident management table with search, severity filters, and detailed drawer views displaying feature breakdowns and raw telemetry logs.
- **FR-11.3**: Interactive visual charts showing 24-hour traffic trends, risk score distributions, and top targeted endpoints.

### Module 12: Research Experiment Runner & Evaluation
- **FR-12.1**: A dedicated management API shall allow running benchmark experiments comparing:
  - Configuration 1: Static Rules Only
  - Configuration 2: Isolation Forest Only
  - Configuration 3: Random Forest Only
  - Configuration 4: Proposed Calibrated Hybrid
- **FR-12.2**: The system shall compute Precision, Recall, F1-Score, False Positive Rate (FPR), Precision-Recall AUC (PR-AUC), and inference latency.
- **FR-12.3**: Evaluation results must be exportable in JSON and CSV formats for inclusion in the research publication.

### Module 13: Audit Logging & Security Compliance
- **FR-13.1**: All administrative operations (policy changes, manual IP unblocking, user role changes) shall be logged in an immutable `audit_logs` database table.
- **FR-13.2**: Audit entries must store administrative user ID, timestamp, action performed, source IP, and prior/new state values.

---

## 4. Non-Functional Requirements (NFR)

### 4.1 Performance & Latency
- **NFR-1 (Inline Overhead)**: The telemetry extraction filter in Spring Boot must add no more than $3.0$ ms of overhead to normal transaction processing.
- **NFR-2 (ML Inference SLA)**: The Python FastAPI inference service must score an aggregated behavioral window in under $15.0$ ms (95th percentile).
- **NFR-3 (Throughput)**: The telemetry ingestion pipeline must sustain at least $500$ requests per second on a dual-core developer laptop.

### 4.2 Reliability & Fault Tolerance
- **NFR-4 (Graceful Degradation)**: If the Python ML microservice is unreachable, the Spring Boot backend must fallback to the deterministic Rule Engine ($S_{\text{rules}}$) and log a warning without dropping user API traffic.
- **NFR-5 (Data Consistency)**: PostgreSQL transactions must adhere strictly to ACID properties for alert and audit persistence.

### 4.3 Security & Privacy
- **NFR-6 (Zero-Knowledge Telemetry)**: All client IP addresses must be hashed using a salted SHA-256 algorithm before database persistence to maintain GDPR compliance.
- **NFR-7 (CORS & CSP)**: Strict Cross-Origin Resource Sharing (CORS) policies must restrict frontend API requests to verified dashboard origins.

### 4.4 Usability & Maintainability
- **NFR-8 (Clean Code & Modularity)**: Java backend code must adhere to clean architecture principles (Controllers $\rightarrow$ Services $\rightarrow$ Repositories $\rightarrow$ Entities).
- **NFR-9 (Reproducibility)**: The machine learning pipeline must accept random seed parameters to ensure 100% reproducible experimental benchmarks across independent runs.

---

## 5. Scope Boundaries: Implemented vs. Future Enhancements

| Feature / Capability | Final-Year Capstone Project Scope (Implemented) | Enterprise Future Scope (Post-Submission) |
| :--- | :--- | :--- |
| **Backend Architecture** | Modular Monolith (Spring Boot 3.x) | Distributed microservices on Kubernetes |
| **Telemetry Storage** | In-memory sliding buffer + PostgreSQL | Apache Kafka stream + ClickHouse time-series DB |
| **Cache & Counter Engine** | In-memory ConcurrentHashMap / Redis | Clustered multi-region Redis cluster |
| **ML Models** | Rules + Isolation Forest + Random Forest | Transformer-based sequence models (LSTM / BERT) |
| **Deployment Mode** | Local Docker Compose / Maven runner | Helm charts on AWS EKS / GCP GKE |
| **Target Endpoints** | Demo Banking REST API (JSON/HTTP) | Envoy Proxy eBPF sidecar across enterprise mesh |
