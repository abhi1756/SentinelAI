# Development Milestones, Dependency Order & Project Rationale
## SentinelAI: AI-Based API Security & Anomaly Detection Platform

---

## 1. Architectural & Engineering Rationale (Tailored for Final-Year CSE)

Every architectural choice in SentinelAI balances **academic research rigor** with **practical implementation feasibility** for a final-year student capstone:

| Design Decision | Choice Made | Why Appropriate for a Student Project & Viva Defense | Alternatives Rejected |
| :--- | :--- | :--- | :--- |
| **Backend Pattern** | **Modular Monolith** (Spring Boot 3.x) | Eliminates distributed transaction failures, complex network routing, and multi-service deployment headaches. Can be cleanly graded, demonstrated, and debugged on a single laptop during viva. | Microservices (causes high orchestration overhead, Docker resource hogging, network flakiness). |
| **ML Service Integration** | **FastAPI Python Microservice** | Python is the industry gold standard for scikit-learn, NumPy, and pandas. A lightweight REST API keeps ML dependencies isolated from the JVM while teaching modern inter-service communication. | Calling Python via Java subprocess (slow, brittle) or DeepLearning4J (poor scikit-learn parity). |
| **Model Selection** | **Random Forest + Isolation Forest** | Tree ensembles are fast, interpretable, handle tabular/categorical counts naturally without delicate normalization, and provide clear Gini/path explanations. | Deep Neural Networks / LLMs (excessive GPU training time, high inference latency > 100ms, black-box lack of explainability). |
| **Telemetry Buffer** | **In-Memory Sliding Buffer + PostgreSQL** | Thread-safe in-memory windowing provides sub-millisecond aggregation without requiring an external Redis cluster on day 1, while PostgreSQL guarantees ACID durability. | Apache Kafka + Flink (unnecessary complexity for local evaluation; high RAM consumption). |
| **Frontend Framework** | **React 18 + Vite + Tailwind CSS** | Fast build times (< 300ms HMR), type-safe TypeScript interfaces matching backend DTOs, and clean, professional modern dashboard styling. | Angular (heavy boilerplate) or vanilla HTML/JS (difficult state management for dynamic charts). |

---

## 2. Dependency Graph & Phase Sequencing

The project follows a strict dependency order: each phase produces functional, testable artifacts that the subsequent phase builds upon.

```mermaid
flowchart TD
    Phase1["Phase 1: Project Skeleton & Demo API<br/>• Spring Boot 3.x Auth & Banking Endpoints<br/>• Database Migrations & JWT Filter"]
    
    Phase2["Phase 2: Telemetry Extraction & Windowing<br/>• OncePerRequestFilter for Safe Metadata<br/>• Sliding-Window Aggregator (60s)"]
    
    Phase3["Phase 3: Python ML Service & Baselines<br/>• FastAPI REST Server<br/>• Isolation Forest + Random Forest Wrappers<br/>• Rule-Based Evaluator"]
    
    Phase4["Phase 4: Hybrid Risk Fusion & Explanations<br/>• Percentile Calibrator<br/>• Composite Risk Engine (0-100)<br/>• Tree Path Explainer"]
    
    Phase5["Phase 5: Policy Enforcement & Alert Pipeline<br/>• Policy Interceptor (Allow/Rate-Limit/Block)<br/>• Security Alert & Audit Log Persistence"]
    
    Phase6["Phase 6: React Security Operations Console<br/>• KPI Cards, Live Stream, Incident Drawer<br/>• Policy Editor & Interactive Charts"]
    
    Phase7["Phase 7: Research Experiments & Publication Paper<br/>• CSIC Deduplication Matrix<br/>• LOATO Unseen Attack Benchmark<br/>• Turnitin-Clean IEEE Paper Draft"]

    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 --> Phase4
    Phase4 --> Phase5
    Phase5 --> Phase6
    Phase3 & Phase4 & Phase5 --> Phase7
```

---

## 3. Detailed Development Milestones

### Milestone 1: Foundation, Security & Protected Application (Week 1–2)
- **Objective**: Establish the core Spring Boot 3.x backend, PostgreSQL database schema, JWT authentication, and demo banking REST API.
- **Tasks**:
  1. Initialize Spring Boot modular monolith (`backend/pom.xml`).
  2. Implement Flyway migration scripts (`V1__init_schema.sql`) for PostgreSQL.
  3. Configure Spring Security with JWT filter and role-based access (`ROLE_ADMIN`, `ROLE_ANALYST`).
  4. Build the Demo Banking API (`/api/v1/demo/accounts`, `/transfers`, `/auth/login`).
- **Deliverable**: Functional, secured REST API passing unit tests with JUnit 5 & Mockito.

### Milestone 2: Telemetry Extraction & Window Buffering (Week 3)
- **Objective**: Intercept and record safe request metadata without degrading transaction performance.
- **Tasks**:
  1. Implement `TelemetryExtractionFilter` implementing `OncePerRequestFilter`.
  2. Implement salted SHA-256 client hashing for IP anonymization.
  3. Build in-memory thread-safe sliding-window aggregator (60-second window buffer).
  4. Compute 7 behavioral window features and 25 lexical features.
- **Deliverable**: Telemetry logging pipeline adding $< 2$ ms overhead to transactional requests.

### Milestone 3: Python ML Detection Engine & Baselines (Week 4–5)
- **Objective**: Build the standalone Python FastAPI service implementing models and baseline algorithms.
- **Tasks**:
  1. Implement synthetic behavioral traffic generator for 5 attack scenarios.
  2. Implement Model A (Deterministic Rules 01–04).
  3. Implement Model B (Unsupervised Isolation Forest on benign profiles).
  4. Implement Model C (Supervised Random Forest on labeled attacks).
  5. Implement empirical percentile calibration mapping IF anomaly scores to $[0, 1]$.
- **Deliverable**: FastAPI service running on port 8000 with interactive Swagger UI (`/docs`).

### Milestone 4: Hybrid Risk Scoring & Explainability (Week 6)
- **Objective**: Fuse rule and model scores into an explainable composite risk score.
- **Tasks**:
  1. Implement composite risk scoring formula $R \in [0, 100]$.
  2. Implement decision-tree path interpreter to extract top 3 contributing risk factors.
  3. Integrate Spring Boot `WebClient` to invoke `/api/v1/ml/predict-window` asynchronously.
  4. Implement alert creation pipeline in PostgreSQL.
- **Deliverable**: Real-time generation of explainable security incidents.

### Milestone 5: Policy Enforcement & Mitigation (Week 7)
- **Objective**: Enforce security actions based on risk severity tiers.
- **Tasks**:
  1. Implement `PolicyEnforcementInterceptor` handling Low (Log), Medium (Alert), High (Rate-limit HTTP 429), and Critical (Block HTTP 403).
  2. Provide administrative policy configuration endpoints.
  3. Write immutable audit log generator for policy adjustments and manual overrides.
- **Deliverable**: Active mitigation engine verified against automated curl/Python red-team scripts.

### Milestone 6: React Security Operations Console (Week 8–9)
- **Objective**: Build a responsive, professional frontend dashboard for demonstration and viva defense.
- **Tasks**:
  1. Set up React 18, TypeScript, Vite, and Tailwind CSS.
  2. Implement secure login screen and JWT state management.
  3. Build Dashboard Overview with KPI cards and real-time traffic charts.
  4. Build Incident Investigation table with slide-over alert explanation drawer.
  5. Build Policy Management modal.
- **Deliverable**: Production-grade frontend running at `http://localhost:5173`.

### Milestone 7: Experimental Benchmarking & Publication Paper (Week 10–12)
- **Objective**: Run automated scientific experiments, verify research hypotheses, and finalize the research paper with $< 2\%$ similarity and zero AI flags.
- **Tasks**:
  1. Execute deduplication script on CSIC 2010 (5 seeds).
  2. Run Leave-One-Attack-Type-Out benchmark on HttpParamsDataset.
  3. Benchmark inference latency across 10,000 requests.
  4. Produce final IEEE-formatted paper with customized diagrams and verified tables.
  5. Prepare slide deck and viva defense demonstration script.
- **Deliverable**: Complete project repository, live working demo, and publication-ready paper manuscript.
