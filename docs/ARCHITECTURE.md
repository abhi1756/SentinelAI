# System Architecture & Technical Design Specification
## SentinelAI: AI-Based API Security & Anomaly Detection Platform

---

## 1. High-Level System Architecture

SentinelAI is architected around a **decoupled, dual-engine design**:
- **Application & Policy Enforcement Layer**: Implemented as a high-performance Java 21 / Spring Boot 3.x modular monolith.
- **Machine Learning & Risk Scoring Engine**: Implemented as an independent, stateless Python 3.11+ / FastAPI service.
- **Security Operations Center (SOC) Console**: An interactive Single Page Application (SPA) built with React 18, TypeScript, Vite, and Tailwind CSS.

### 1.1 Architectural Pattern
A **Modular Monolith** was selected for the backend rather than fragmented microservices. For a final-year research project and viva defense, a modular monolith offers:
1. **Zero distributed transaction failure modes**: Eliminates network partitions, distributed locks, and sagas.
2. **Simplified local replication and grading**: Single JVM execution via `mvn spring-boot:run`.
3. **Strict internal encapsulation**: Packages act as decoupled domain boundaries (`telemetry`, `detection`, `risk`, `policy`, `alert`, `audit`).

---

## 2. Mermaid Architecture Diagram

```mermaid
flowchart TB
    subgraph ExternalClients ["External Clients & Attack Simulators"]
        NormalBrowser["Legitimate Web / Mobile Apps"]
        Adversary["Red-Team Attack Generator (Burp / Python / curl)"]
    end

    subgraph SpringBootBackend ["SentinelAI Core Backend (Java 21 / Spring Boot 3.x)"]
        direction TB
        
        subgraph IngestionBoundary ["Ingestion & Security Layer"]
            SecFilter["Spring Security Filter Chain (JWT Auth)"]
            TelemetryFilter["Telemetry Extraction Filter (OncePerRequestFilter)"]
        end

        subgraph CoreBusinessAPI ["Target Protected Application"]
            BankingController["Demo Banking API (/api/v1/accounts, /transfers)"]
        end

        subgraph SecurityModules ["Security & Anomaly Pipeline"]
            SlidingWindowMgr["Sliding Window Buffer (60s Window Aggregator)"]
            RuleEngine["Rule-Based Detection Engine (Rules 01-04)"]
            MLClient["ML Service Feign / WebClient (HTTP REST)"]
            RiskFusion["Explainable Hybrid Risk Engine (R = 0-100)"]
            PolicyEnforcer["Policy Enforcement Interceptor (Allow/Rate-Limit/Block)"]
            AlertService["Security Alert Service"]
            AuditService["Audit Log Service"]
        end
    end

    subgraph MLService ["SentinelAI ML Microservice (Python / FastAPI)"]
        direction TB
        APIRouter["FastAPI Endpoints (/predict, /explain, /evaluate)"]
        FeatureExtractor["Window Feature Aggregator (7 Behavioral Dimensions)"]
        IsoForestModel["Model B: Isolation Forest (Trained on Benign Data)"]
        RandForestModel["Model C: Random Forest (Supervised Attack Classes)"]
        Calibrator["Percentile Calibrator (Empirical Benign Mapping)"]
        ExplanationEngine["Feature Attribution Generator (Tree Path Interpreter)"]
    end

    subgraph StorageLayer ["Data Persistence"]
        PostgresDB[("PostgreSQL 15+ Database")]
    end

    subgraph FrontendSPA ["Security Operations Center (React + TypeScript)"]
        DashboardUI["Dashboard Overview (KPIs, Real-Time Charting)"]
        AlertsView["Alert Triage & Explanation Drawer"]
        PolicyConfig["Dynamic Policy Editor"]
        ResearchLab["Research Experiment & Benchmark Viewer"]
    end

    %% Ingestion Flow
    NormalBrowser & Adversary --> SecFilter
    SecFilter --> TelemetryFilter
    TelemetryFilter --> PolicyEnforcer
    PolicyEnforcer -- "Allowed" --> BankingController
    PolicyEnforcer -- "Blocked / 429" --> NormalBrowser & Adversary

    %% Asynchronous / Synchronous Telemetry Flow
    TelemetryFilter -. "Raw Event" .-> SlidingWindowMgr
    SlidingWindowMgr --> RuleEngine
    SlidingWindowMgr --> MLClient

    %% ML Service Flow
    MLClient --> APIRouter
    APIRouter --> FeatureExtractor
    FeatureExtractor --> IsoForestModel & RandForestModel
    IsoForestModel --> Calibrator
    Calibrator & RandForestModel --> ExplanationEngine
    ExplanationEngine --> APIRouter
    APIRouter --> MLClient

    %% Risk Scoring & Alerting
    RuleEngine & MLClient --> RiskFusion
    RiskFusion --> PolicyEnforcer
    RiskFusion --> AlertService
    AlertService --> PostgresDB
    AuditService --> PostgresDB

    %% Frontend Interactions
    DashboardUI & AlertsView & PolicyConfig & ResearchLab <--> PostgresDB
```

---

## 3. Database Entity Relationship Diagram (ERD)

The relational schema is maintained in PostgreSQL. All timestamps are UTC `TIMESTAMPTZ`.

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : performs
    USERS {
        UUID id PK
        VARCHAR username UK
        VARCHAR password_hash
        VARCHAR role
        BOOLEAN enabled
        TIMESTAMPTZ created_at
    }

    API_EVENTS }o--|| CLIENT_IDENTIFIERS : originates_from
    CLIENT_IDENTIFIERS {
        UUID id PK
        VARCHAR client_hash UK
        VARCHAR ip_subnet
        TIMESTAMPTZ first_seen
        TIMESTAMPTZ last_seen
        VARCHAR current_status
    }

    API_EVENTS {
        UUID id PK
        UUID client_id FK
        VARCHAR method
        VARCHAR uri_template
        INT response_status
        BIGINT response_time_ms
        VARCHAR query_params_summary
        TIMESTAMPTZ timestamp
    }

    SECURITY_ALERTS }o--|| CLIENT_IDENTIFIERS : flags
    SECURITY_ALERTS {
        UUID id PK
        UUID client_id FK
        VARCHAR alert_type
        DOUBLE rule_score
        DOUBLE if_score
        DOUBLE rf_score
        DOUBLE risk_score
        VARCHAR severity_tier
        TEXT explanation
        VARCHAR status
        TIMESTAMPTZ triggered_at
    }

    SECURITY_POLICIES {
        UUID id PK
        VARCHAR policy_name UK
        DOUBLE medium_threshold
        DOUBLE high_threshold
        DOUBLE critical_threshold
        VARCHAR default_action
        BOOLEAN enforce_mode
        TIMESTAMPTZ updated_at
    }

    AUDIT_LOGS {
        UUID id PK
        UUID user_id FK
        VARCHAR action_type
        VARCHAR target_entity
        TEXT details
        TIMESTAMPTZ timestamp
    }
```

---

## 4. Backend Package Structure (Spring Boot Modular Monolith)

```
sentinel-backend/
├── pom.xml
└── src/
    ├── main/
    │   ├── java/com/sentinelai/
    │   │   ├── SentinelAiApplication.java
    │   │   ├── config/
    │   │   │   ├── SecurityConfig.java           # JWT, CORS, RBAC filters
    │   │   │   ├── WebClientConfig.java          # REST client to Python ML service
    │   │   │   └── AsyncConfig.java              # Thread pool for non-blocking telemetry
    │   │   ├── auth/
    │   │   │   ├── controller/AuthController.java
    │   │   │   ├── model/User.java
    │   │   │   ├── repository/UserRepository.java
    │   │   │   └── service/JwtService.java
    │   │   ├── demo/
    │   │   │   ├── controller/BankingController.java
    │   │   │   ├── model/Account.java
    │   │   │   ├── model/Transaction.java
    │   │   │   └── service/BankingService.java
    │   │   ├── telemetry/
    │   │   │   ├── filter/TelemetryExtractionFilter.java  # Servlet filter
    │   │   │   ├── model/ApiEvent.java
    │   │   │   ├── model/ClientIdentifier.java
    │   │   │   ├── repository/ApiEventRepository.java
    │   │   │   └── service/TelemetryAggregator.java       # Sliding-window buffer
    │   │   ├── detection/
    │   │   │   ├── rule/RuleEvaluator.java               # Baseline Rules 01-04
    │   │   │   ├── ml/MlClientService.java               # Calls FastAPI
    │   │   │   ├── risk/RiskFusionEngine.java            # Composite R scoring
    │   │   │   └── model/BehavioralFeatureVector.java
    │   │   ├── alert/
    │   │   │   ├── controller/AlertController.java
    │   │   │   ├── model/SecurityAlert.java
    │   │   │   ├── repository/AlertRepository.java
    │   │   │   └── service/AlertService.java
    │   │   ├── policy/
    │   │   │   ├── controller/PolicyController.java
    │   │   │   ├── model/SecurityPolicy.java
    │   │   │   ├── interceptor/PolicyEnforcementInterceptor.java
    │   │   │   └── service/PolicyService.java
    │   │   └── audit/
    │   │       ├── model/AuditLog.java
    │   │       ├── repository/AuditLogRepository.java
    │   │       └── service/AuditService.java
    │   └── resources/
    │       ├── application.yml
    │       └── db/migration/V1__init_schema.sql  # Flyway schema migration
    └── test/
        └── java/com/sentinelai/
            ├── telemetry/TelemetryFilterTest.java
            ├── detection/RuleEvaluatorTest.java
            └── risk/RiskFusionEngineTest.java
```

---

## 5. Frontend Directory Structure (React + TypeScript + Vite)

```
sentinel-frontend/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── api/
    │   ├── apiClient.ts          # Axios client with JWT interceptors
    │   ├── authApi.ts
    │   ├── alertsApi.ts
    │   ├── policiesApi.ts
    │   └── experimentsApi.ts
    ├── components/
    │   ├── common/
    │   │   ├── Navbar.tsx
    │   │   ├── Sidebar.tsx
    │   │   ├── MetricCard.tsx
    │   │   └── SeverityBadge.tsx
    │   ├── alerts/
    │   │   ├── AlertTable.tsx
    │   │   ├── AlertDetailsDrawer.tsx
    │   │   └── FeatureAttributionChart.tsx
    │   ├── charts/
    │   │   ├── TrafficLineChart.tsx
    │   │   └── AnomalyScatterPlot.tsx
    │   └── policy/
    │       └── PolicyFormModal.tsx
    ├── pages/
    │   ├── LoginPage.tsx
    │   ├── DashboardOverview.tsx
    │   ├── LiveMonitoringPage.tsx
    │   ├── AlertsManagementPage.tsx
    │   ├── PolicySettingsPage.tsx
    │   └── ResearchLabPage.tsx   # Model benchmarks & PR curves
    ├── types/
    │   ├── alert.ts
    │   ├── policy.ts
    │   ├── telemetry.ts
    │   └── experiment.ts
    └── utils/
        └── formatters.ts
```

---

## 6. Python ML Service Structure (FastAPI + scikit-learn)

```
sentinel-ml/
├── requirements.txt
├── Dockerfile
├── main.py                       # Uvicorn entrypoint
├── app/
│   ├── __init__.py
│   ├── config.py                 # Hyperparameters & model file paths
│   ├── api/
│   │   ├── routes_predict.py     # Real-time inference & explainability
│   │   ├── routes_train.py       # Offline model training
│   │   └── routes_evaluate.py    # Benchmark matrix generation
│   ├── core/
│   │   ├── feature_extractor.py  # 7-D behavioral & 25-D lexical extraction
│   │   ├── calibrator.py         # Empirical percentile calibration
│   │   ├── explainer.py          # Tree path feature attribution
│   │   └── fusion.py             # Weighted & max-score fusion
│   ├── models/
│   │   ├── isolation_forest.py   # Model B wrapper
│   │   ├── random_forest.py      # Model C wrapper
│   │   └── saved/                # Persisted .joblib model binaries
│   └── data/
│       ├── generator.py          # Synthetic behavioral traffic simulator
│       └── csic_loader.py        # Leakage-aware CSIC 2010 parser
└── tests/
    ├── test_feature_extractor.py
    ├── test_calibrator.py
    └── test_inference_endpoints.py
```

---

## 7. REST API Endpoint Specification

### 7.1 Backend Admin & Security Endpoints (`http://localhost:8080`)

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Public | Authenticates admin/analyst; issues JWT |
| `GET` | `/api/v1/dashboard/metrics` | `ROLE_ANALYST` | Returns KPI cards summary |
| `GET` | `/api/v1/alerts` | `ROLE_ANALYST` | Paginated list of security alerts with filtering |
| `GET` | `/api/v1/alerts/{id}` | `ROLE_ANALYST` | Detailed alert view with ML explanation |
| `PATCH`| `/api/v1/alerts/{id}/status` | `ROLE_ADMIN` | Updates status (`INVESTIGATING`, `RESOLVED`, `FALSE_POSITIVE`) |
| `GET` | `/api/v1/policies` | `ROLE_ANALYST` | Lists all active threat thresholds & actions |
| `PUT` | `/api/v1/policies/{id}` | `ROLE_ADMIN` | Updates risk thresholds or toggles Enforce Mode |
| `GET` | `/api/v1/audit/logs` | `ROLE_ADMIN` | Retrieves immutable audit trail |

### 7.2 Protected Demo Banking Endpoints (`http://localhost:8080`)

| Method | Endpoint | Auth Required | Monitored Threat Vector |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/demo/auth/login` | No | Credential stuffing & brute-force attacks |
| `GET` | `/api/v1/demo/accounts/me` | Bearer Token | Standard legitimate account inspection |
| `GET` | `/api/v1/demo/accounts/{id}`| Bearer Token | Broken Object Level Authorization (BOLA/IDOR) |
| `POST` | `/api/v1/demo/transfers` | Bearer Token | Excessive request rate abuse |
| `GET` | `/api/v1/demo/admin/export` | Bearer Token | Endpoint scanning / unauthorized path probing |

### 7.3 Python ML Service Endpoints (`http://localhost:8000`)

| Method | Endpoint | Caller | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/ml/predict-window` | Backend | Predicts risk on a 60s behavioral feature vector |
| `POST` | `/api/v1/ml/predict-payload`| Backend | Evaluates a single request's lexical parameters |
| `POST` | `/api/v1/ml/train` | Admin/Script | Re-fits Isolation Forest & Random Forest models |
| `POST` | `/api/v1/ml/evaluate` | Admin/Script | Executes research benchmark matrix & exports CSV |
| `GET` | `/health` | All | Liveness probe and model artifact version |

#### Sample Payload: `POST /api/v1/ml/predict-window`
**Request:**
```json
{
  "client_hash": "a4f89d02e3b1c876",
  "window_seconds": 60,
  "request_count": 142,
  "endpoint_diversity": 18,
  "error_ratio": 0.62,
  "auth_failure_count": 9,
  "distinct_resource_ids": 34,
  "inter_arrival_jitter": 0.042,
  "method_entropy": 0.81
}
```

**Response:**
```json
{
  "rule_score": 0.90,
  "isolation_forest_calibrated": 0.94,
  "random_forest_prob": 0.88,
  "composite_risk_score": 91.2,
  "severity_tier": "CRITICAL",
  "primary_factors": [
    "High auth failures (9 in 60s)",
    "Significant resource ID enumeration (34 distinct IDs)",
    "Abnormal endpoint diversity (18 unique endpoints)"
  ],
  "recommended_action": "TEMPORARY_BLOCK"
}
```
