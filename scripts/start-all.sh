#!/usr/bin/env bash

# =================================================================
# SentinelAI - Master Startup Script (macOS / Linux)
# Starts ML Service (8000), Spring Boot Backend (8080), & Frontend (5173)
# =================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

export JAVA_HOME="/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home"
export PATH="/Users/ankur/.m2/wrapper/dists/apache-maven-3.9.16-bin/5grr65jo27hi51sujmtcldfovl/apache-maven-3.9.16/bin:$JAVA_HOME/bin:$PATH"

if [ -f "$ROOT_DIR/.env" ]; then
    set -a
    source "$ROOT_DIR/.env"
    set +a
fi

echo "=========================================================="
echo "    Starting SentinelAI Platform for Demonstration        "
echo "=========================================================="

# 1. Start Python ML Service on Port 8000
echo "[-] Launching Python ML Service on http://localhost:8000..."
cd "$ROOT_DIR/ml-service"
source venv/bin/activate
nohup uvicorn main:app --host 0.0.0.0 --port 8000 > "$ROOT_DIR/ml-service.log" 2>&1 &
ML_PID=$!
echo "[+] ML Service started with PID: $ML_PID (Logs: ml-service.log)"

# Wait for ML service health
sleep 2

# 2. Start Spring Boot Backend on Port 8080
echo "[-] Launching Spring Boot Backend on http://localhost:8080..."
cd "$ROOT_DIR/backend"
nohup mvn spring-boot:run > "$ROOT_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo "[+] Spring Boot Backend started with PID: $BACKEND_PID (Logs: backend.log)"

# 3. Start React Frontend on Port 5173
echo "[-] Launching React Frontend on http://localhost:5173..."
cd "$ROOT_DIR/frontend"
nohup npm run dev > "$ROOT_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "[+] Frontend started with PID: $FRONTEND_PID (Logs: frontend.log)"

echo "=========================================================="
echo "[SUCCESS] All SentinelAI services are running in background!"
echo "• Frontend Console: http://localhost:5173"
echo "• Backend API:      http://localhost:8080/api/v1/health"
echo "• ML Swagger Docs:  http://localhost:8000/docs"
echo ""
echo "To view logs: tail -f backend.log or tail -f ml-service.log"
echo "To stop services: kill $ML_PID $BACKEND_PID $FRONTEND_PID"
echo "=========================================================="
