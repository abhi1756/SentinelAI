# SentinelAI — AI-Based API Security & Anomaly Detection Platform

[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.x-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

---

## 📌 Executive Summary

**SentinelAI** is an explainable, dual-tier cybersecurity platform designed for REST API monitoring, threat detection, and automated mitigation. Built as a final-year Computer Science Engineering research capstone at Galgotias University, SentinelAI bridges enterprise backend engineering (Spring Boot modular monolith) with machine learning research (scikit-learn and FastAPI) to detect both payload injection attacks and multi-request behavioral abuses (BOLA, endpoint enumeration, brute-force credential stuffing).

---

## 🏛️ System Architecture

SentinelAI enforces a strict three-tier decoupled architecture:

```
[ External Clients / Red-Team Attackers ]
                  │
                  ▼
┌──────────────────────────────────────────────────────────┐
│   SentinelAI Core Backend (Spring Boot 3.3.x on Java 21) │
│   • Spring Security & JWT Filter Chain                   │
│   • Telemetry Extraction Filter (SHA-256 IP Hashing)     │
│   • Thread-Safe 60s Sliding-Window Aggregator (7-D)      │
│   • Demo Protected Banking REST API                      │
│   • Incident Alert & Policy Storage (Postgres / H2)      │
└──────────────────────────┬───────────────────────────────┘
                           │ Async REST HTTP (/predict-window)
                           ▼
┌──────────────────────────────────────────────────────────┐
│   SentinelAI ML Service (Python 3.11+ / FastAPI)         │
│   • Model A: Baseline Security Rules (01-04)             │
│   • Model B: Unsupervised Isolation Forest (Zero-Day)   │
│   • Model C: Supervised Random Forest Classifier         │
│   • Percentile Calibrator & Composite Risk Engine (0-100)│
│   • Decision-Tree Feature Attribution Explainer          │
└──────────────────────────────────────────────────────────┘
                           ▲
                           │ REST API
┌──────────────────────────┴───────────────────────────────┐
│   Security Operations Center (React 18 + TS + Vite)      │
│   • Real-Time KPI Cards & Telemetry Stream               │
│   • Security Alert Triage & Explainable Feature Drawer   │
│   • 1-Click Red-Team Traffic Simulation Studio           │
│   • Empirical Research Lab & Benchmark Matrix Export     │
└──────────────────────────────────────────────────────────┘
```

---

## ⚡ Service Port Allocation & URLs

| Component | Framework | Port | URL / Health Check |
| :--- | :--- | :--- | :--- |
| **SOC Dashboard** | React 18 + Vite | `5173` | `http://localhost:5173` |
| **Java Core Backend** | Spring Boot 3.3.4 | `8080` | `http://localhost:8080/api/v1/health` |
| **Python ML Engine** | FastAPI + scikit-learn | `8000` | `http://localhost:8000/health` (Swagger: `/docs`) |
| **Database** | PostgreSQL / H2 | `5432` | `jdbc:h2:mem:sentinel_db` (Dev fallback) |

---

## 🔑 Demo Login Credentials (Pre-Seeded)

For viva demonstration, both user roles are automatically seeded on startup with BCrypt password hashing:

| Role | Username | Password | Access Privileges |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Full access: policy adjustment, alert triage, simulations |
| **Security Analyst** | `analyst` | `analyst123` | Read-only access: alert inspection, metrics view |

*(The login screen also features 1-click quick-login buttons for instant viva access.)*

---

## 🚀 Instant Startup Instructions (macOS / Linux)

### Option 1: One-Command Master Startup
Run the automated launcher script from the project root:
```bash
./scripts/start-all.sh
```
This script launches all three services in the background and writes logs to `backend.log`, `ml-service.log`, and `frontend.log`.

---

### Option 2: Step-by-Step Terminal Execution

#### Terminal 1: Python ML Inference Service (Port 8000)
```bash
cd ml-service
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*Verification:* Open `http://localhost:8000/docs` to see the interactive OpenAPI documentation.

#### Terminal 2: Java Spring Boot Backend (Port 8080)
```bash
cd backend
export JAVA_HOME="/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home"
export PATH="/Users/ankur/.m2/wrapper/dists/apache-maven-3.9.16-bin/5grr65jo27hi51sujmtcldfovl/apache-maven-3.9.16/bin:$JAVA_HOME/bin:$PATH"
mvn spring-boot:run
```
*Verification:* Visit `http://localhost:8080/api/v1/health` in your browser.

#### Terminal 3: React Frontend Dashboard (Port 5173)
```bash
cd frontend
npm run dev
```
*Verification:* Navigate to `http://localhost:5173`.

---

## 🎯 How to Demonstrate the Project in Your Viva

1. **Log in:** Open `http://localhost:5173` and click **"Login as Admin"**.
2. **Review Initial Metrics:** Show the examiner the **Runtime Security Overview** tab with zero-latency telemetry counters.
3. **Trigger Red-Team Attacks:** Navigate to the **"Traffic Simulation"** tab:
   - Click **"Execute Scenario"** on **Credential Stuffing Attack** (8 failed logins).
   - Click **"Execute Scenario"** on **BOLA / IDOR Resource Enumeration** (22 sequential account queries).
   - Click **"Execute Scenario"** on **Endpoint Reconnaissance Scan** (Probing `/admin`, `/actuator`, etc.).
4. **Inspect Explainable Alerts:** Navigate to the **"Security Alerts"** tab:
   - Click **"Inspect"** on a generated alert.
   - Point out the **Composite Risk Score ($R$)**, the sub-model probabilities (Rules %, Isolation Forest %, Random Forest %), and the **human-readable feature explanation** (*"High auth failures (8 in 60s); Significant resource ID enumeration"*).
   - Update the status from `NEW` to `INVESTIGATING` or `RESOLVED`.
5. **Show Research Lab:** Open the **"Research Lab"** tab:
   - Show the **Data Leakage Discovery** on CSIC 2010 (74.2% test duplicates removed).
   - Show the **Leave-One-Attack-Type-Out (LOATO)** open-world graph (Isolation Forest recovering unseen path traversal from 45.4% to 87.4%).
   - Click **"Export Benchmark CSV"** to demonstrate reproducible research data.

---

## 🧪 Verified Test Suite

All tests across backend, frontend, and ML have been executed and verified:

```bash
# 1. Run Python ML Service tests (3 passed)
sentinel-ai/ml-service/venv/bin/pytest sentinel-ai/ml-service/tests/

# 2. Run Java Spring Boot tests (2 passed, BUILD SUCCESS)
cd backend && mvn test

# 3. Verify React TypeScript build (0 errors, 1.39s production bundle)
cd frontend && npm run build
```

---

## 👥 Authors & Academic Credits
- **Ankur Budhauliya** — *B.Tech CSE, Galgotias University, Greater Noida, India*
- **Abhishek Kumar** — *B.Tech CSE, Galgotias University, Greater Noida, India*
- **Dr. Santosh Sahu** (Project Guide & Supervisor) — *Galgotias University, Greater Noida, India*
