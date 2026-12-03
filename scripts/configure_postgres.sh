#!/usr/bin/env bash
# ==============================================================================
# SentinelAI - Secure PostgreSQL 18 Connection & Database Setup Script
#
# Non-destructive:
# - Checks if sentinel_ai exists before creating. Never drops any database.
# - Preserves pg_hba.conf and authentication settings completely.
# - Prompts for password securely without echoing to terminal or logs.
# - Writes secure .env (permissions 0600) for SentinelAI backend and services.
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

PG_BIN="/Library/PostgreSQL/18/bin"
if [ ! -x "$PG_BIN/psql" ]; then
    if command -v psql >/dev/null 2>&1; then
        PG_BIN="$(dirname "$(command -v psql)")"
    else
        echo "[ERROR] psql binary not found in /Library/PostgreSQL/18/bin or PATH." >&2
        exit 1
    fi
fi

echo "=================================================================="
echo "    SentinelAI - PostgreSQL Database Configuration               "
echo "=================================================================="

# Check if PostgreSQL is listening on port 5432
if [ -x "$PG_BIN/pg_isready" ]; then
    if ! "$PG_BIN/pg_isready" -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
        echo "[ERROR] PostgreSQL is not responding on 127.0.0.1:5432." >&2
        echo "Please ensure PostgreSQL 18 is running (e.g., via brew services or launchctl)." >&2
        exit 1
    fi
fi
echo "[+] PostgreSQL server is reachable on 127.0.0.1:5432."

# Prompt for password securely if not provided in environment
if [ -z "${DB_PASSWORD:-}" ]; then
    read -s -p "Enter PostgreSQL password for user 'postgres': " DB_PASS
    echo ""
else
    DB_PASS="$DB_PASSWORD"
    echo "[+] Using DB_PASSWORD from environment."
fi

# Step 1: Verify credentials against postgres database
echo "[-] Verifying credentials with PostgreSQL..."
if ! PGPASSWORD="$DB_PASS" "$PG_BIN/psql" -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1;" >/dev/null 2>&1; then
    echo "[ERROR] Authentication failed for user 'postgres'. Please check your password." >&2
    exit 1
fi
echo "[+] Credentials verified successfully."

# Step 2: Check if sentinel_ai database exists
echo "[-] Checking if 'sentinel_ai' database exists..."
DB_EXISTS=$(PGPASSWORD="$DB_PASS" "$PG_BIN/psql" -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='sentinel_ai';")

if [ "$DB_EXISTS" = "1" ]; then
    echo "[+] Database 'sentinel_ai' already exists. Preserving existing database without modifications."
else
    echo "[-] Database 'sentinel_ai' does not exist. Creating database 'sentinel_ai'..."
    PGPASSWORD="$DB_PASS" "$PG_BIN/psql" -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "CREATE DATABASE sentinel_ai;"
    echo "[+] Database 'sentinel_ai' created successfully."
fi

# Step 3: Write .env configuration with secure permissions (0600)
ENV_FILE="$ROOT_DIR/.env"
echo "[-] Updating local configuration at $ENV_FILE..."

# Escape backslashes and double quotes safely
ESCAPED_PASSWORD=$(printf '%s' "$DB_PASS" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')

cat <<EOF > "$ENV_FILE"
# =================================================================
# SentinelAI - Local Development Environment Configuration
# =================================================================

# ----------------- PostgreSQL Configuration ----------------------
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sentinel_ai
DB_USERNAME=postgres
DB_PASSWORD="$ESCAPED_PASSWORD"
DB_URL=jdbc:postgresql://localhost:5432/sentinel_ai
DB_DRIVER=org.postgresql.Driver
JPA_DIALECT=org.hibernate.dialect.PostgreSQLDialect

# ----------------- Spring Boot Backend --------------------------
PORT=8080
BACKEND_PORT=8080
SPRING_PROFILES_ACTIVE=dev
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
JWT_EXPIRATION_MS=3600000

# ----------------- Python ML Service ----------------------------
ML_SERVICE_PORT=8000
ML_SERVICE_URL=http://localhost:8000
ML_ENVIRONMENT=development
MODEL_ARTIFACTS_DIR=./models/saved

# ----------------- React Frontend -------------------------------
FRONTEND_PORT=5173
VITE_API_BASE_URL=http://localhost:8080
VITE_ML_BASE_URL=http://localhost:8000
EOF

chmod 600 "$ENV_FILE"
cp "$ENV_FILE" "$ROOT_DIR/backend/.env"
chmod 600 "$ROOT_DIR/backend/.env"

echo "[+] Successfully configured .env (chmod 600)."
echo "=================================================================="
echo "[SUCCESS] PostgreSQL connection and database setup is complete!"
echo "=================================================================="
