#!/usr/bin/env bash

echo "=========================================================="
echo "          SentinelAI - Services Health Check              "
echo "=========================================================="

echo -n "Checking Spring Boot Backend (http://localhost:8080/api/v1/health)... "
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/api/v1/health || echo "FAILED")
if [ "$BACKEND_STATUS" = "200" ]; then
    echo "[ONLINE - HTTP 200]"
else
    echo "[OFFLINE / UNREACHABLE]"
fi

echo -n "Checking Python ML Service (http://localhost:8000/health)... "
ML_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/health || echo "FAILED")
if [ "$ML_STATUS" = "200" ]; then
    echo "[ONLINE - HTTP 200]"
else
    echo "[OFFLINE / UNREACHABLE]"
fi

echo -n "Checking React Frontend (http://localhost:5173)... "
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5173 || echo "FAILED")
if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "[ONLINE - HTTP 200]"
else
    echo "[OFFLINE / UNREACHABLE]"
fi
echo "=========================================================="
