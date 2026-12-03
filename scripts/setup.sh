#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "      SentinelAI - Development Environment Setup          "
echo "=========================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# 1. Environment template check
if [ ! -f "$ROOT_DIR/.env" ]; then
    echo "[-] Creating .env from .env.example..."
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    echo "[+] Created $ROOT_DIR/.env"
else
    echo "[+] .env already exists."
fi

# 2. Python ML Service Virtualenv
echo "[-] Setting up Python ML Service..."
cd "$ROOT_DIR/ml-service"
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "[+] Created Python virtual environment in ml-service/venv"
fi
source venv/bin/activate
pip install -r requirements.txt
echo "[+] ML Service dependencies installed successfully."

# 3. React Frontend Dependencies
echo "[-] Setting up React Frontend..."
cd "$ROOT_DIR/frontend"
npm install
echo "[+] Frontend dependencies installed successfully."

echo "=========================================================="
echo "[SUCCESS] SentinelAI local setup completed."
echo "=========================================================="
