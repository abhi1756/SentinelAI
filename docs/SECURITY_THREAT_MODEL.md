# Threat Model & Security Considerations
## SentinelAI: AI-Based API Security & Anomaly Detection Platform

---

## 1. Threat Modeling Methodology

The threat model for SentinelAI is constructed using the **STRIDE** methodology (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) developed by Microsoft, coupled with the **OWASP API Security Top 10 (2023)** standard.

Because SentinelAI acts as a security monitoring and mitigation system, it must address two distinct threat surfaces:
1. **Target API Threats**: Attacks directed by external adversaries against the protected business application (Demo Banking API).
2. **Platform & Telemetry Threats**: Attacks directed against SentinelAI itself (e.g., telemetry poisoning, credential theft, denial of detection service).

---

## 2. STRIDE Assessment Matrix

| STRIDE Category | Threat Description | Attack Vector / Scenario | SentinelAI Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Adversary attempts to forge client identities or bypass IP-based rate limiting. | Attacker rotates forged `X-Forwarded-For` HTTP headers to reset sliding-window counters. | The telemetry filter uses the remote socket IP from the TCP connection unless a cryptographically verified upstream reverse-proxy certificate is validated. IP is salted and hashed with SHA-256. |
| **Tampering** | Malicious alteration of security telemetry or stored detection models. | Adversary attempts SQL injection on audit/alert tables or modifies serialized `.joblib` model binaries. | Enforce parameterized JPA/Hibernate queries across all repositories. Model artifacts are loaded read-only with cryptographic SHA-256 hash checks at startup. |
| **Repudiation** | An administrator denies having modified critical risk thresholds or unblocked a malicious IP. | Rogue analyst clears high-risk alert or turns off Enforce Mode without authorization. | Dedicated immutable `audit_logs` table recording user ID, action, timestamp, and pre/post configuration states. Audit rows cannot be modified or deleted via API. |
| **Information Disclosure** | Leakage of Personally Identifiable Information (PII) or customer secrets in telemetry logs. | Telemetry filter captures request payloads containing plaintext passwords, credit card numbers, or JWT tokens. | **Strict Zero-Knowledge Filter**: Telemetry parser explicitly ignores `Authorization`, `Cookie`, `Set-Cookie`, and discards request body text. Only abstract metadata (length, entropy, character counts) are recorded. |
| **Denial of Service (DoS)** | Exhaustion of detection memory or computational starvation. | Attacker sends 100,000 distinct IP addresses within 10 seconds to blow up in-memory sliding window hash maps. | The sliding window manager enforces a maximum capacity cache with Least Recently Used (LRU) eviction and a global memory ceiling. |
| **Elevation of Privilege** | An unauthenticated client accesses administrative telemetry or configuration APIs. | Attacker accesses `/api/v1/policies` or `/api/v1/ml/train` to weaken detection thresholds. | Spring Security enforces strict RBAC: only authenticated tokens bearing `ROLE_ADMIN` can access configuration endpoints. Python ML service runs on a private internal loopback network not exposed to external traffic. |

---

## 3. OWASP API Security Top 10 Coverage

| OWASP Vulnerability | Vulnerability Description | SentinelAI Detection Mechanism |
| :--- | :--- | :--- |
| **API1:2023 Broken Object Level Authorization (BOLA)** | User accesses unauthorized object identifiers (e.g., querying other users' banking accounts via sequential IDs). | Behavioral Feature $f_{\text{enum}}$ (distinct resource IDs per 60s) flags rapid access to multiple resource entities. |
| **API2:2023 Broken Authentication** | Credential stuffing, brute-force attacks, or password spraying. | Behavioral Feature $f_{\text{auth}}$ (HTTP 401/403 failure rate) triggers Rule 02 and elevates the composite risk score to Critical. |
| **API4:2023 Unrestricted Resource Consumption** | Rapid excessive requests causing denial of service or high compute bills. | Sliding-window request count $f_{\text{req}}$ flags sudden bursts exceeding moving baseline thresholds. |
| **API7:2023 Server-Side Request Forgery (SSRF)** | Injecting internal IP addresses or loopback domains into API parameters. | Lexical payload analysis checks for IP address patterns, traversal sequences (`../`), and forbidden character classes. |
| **API8:2023 Security Misconfiguration** | Unprotected administrative endpoints probed by attackers (`/admin`, `/actuator`). | Endpoint diversity feature $f_{\text{endpoints}}$ combined with high 404 error ratios flags reconnaissance scanning. |

---

## 4. Telemetry Privacy & Data Protection Safeguards

To ensure compliance with data protection standards (GDPR, ISO 27001), SentinelAI implements a **Zero-Knowledge Telemetry Policy**:

### 4.1 Client Pseudonymization
Client IP addresses are never stored in raw text. They are pseudonymized at the entry filter using a cryptographically salted SHA-256 hash:
$$\text{client\_hash} = \text{HMAC-SHA256}(\text{Remote-IP}, \text{Server-Salt})$$
The server salt is generated at startup and retained in secure environment variables. This prevents external correlation of internal activity logs with physical individual users.

### 4.2 Prohibited Telemetry Fields
The telemetry interceptor implements a strict blocklist. The following request fields are explicitly dropped before feature extraction:
- `Authorization` header (Bearer JWTs, Basic credentials)
- `Cookie` and `Set-Cookie` headers
- Sensitive body fields (passwords, PINs, card numbers, tokens)
- Query parameters matching sensitive names (`token`, `secret`, `key`, `password`)

---

## 5. Fail-Safe Architectural Safeguards

1. **Non-Blocking Ingestion**: The telemetry extraction filter operates asynchronously or with microsecond overhead ($< 3$ ms). Under severe server strain, telemetry extraction can be temporarily bypassed without terminating valid transactional user requests.
2. **Graceful ML Service Degradation**: If the Python FastAPI microservice crashes or encounters network latency $> 50$ ms, the Spring Boot backend immediately falls back to the deterministic Rule Evaluator ($S_{\text{rules}}$). Legitimate users are never locked out due to ML offline status.
3. **Reversible Mitigation Actions**: High-risk mitigations apply temporary rate limits (HTTP 429) rather than permanent IP bans, preventing denial-of-service against legitimate shared NAT or university campus networks.
