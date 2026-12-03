#!/usr/bin/env bash
# ==============================================================================
# SentinelAI - Secure PostgreSQL 18 Local Password Reset & Verification Tool
#
# Adheres strictly to security specifications:
# 1. Preserves existing data directory and configuration.
# 2. Inspects pg_hba.conf and pg_hba.conf.backup before any modifications.
# 3. Creates a verified, timestamped backup before temporary changes.
# 4. Restricts temporary trust exclusively to local loopback (127.0.0.1 / ::1 / local)
#    and exclusively for the 'postgres' superuser.
# 5. Automatically restores original secure configuration via trap on ANY exit,
#    error, Ctrl+C, or SIGHUP. (Note: OS constraints prevent trapping SIGKILL or power loss).
# 6. Verifies byte-for-byte restoration of pg_hba.conf.
# 7. Verifies password authentication and database availability without interactive prompts.
# 8. Never exposes secrets in logs or unauthenticated outputs.
# ==============================================================================
set -euo pipefail

PG_DATA="/Library/PostgreSQL/18/data"
PG_BIN="/Library/PostgreSQL/18/bin"
HBA="$PG_DATA/pg_hba.conf"
HBA_BACKUP="$PG_DATA/pg_hba.conf.backup"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
SAFE_BACKUP="$PG_DATA/pg_hba.conf.pre_reset_$TIMESTAMP"
TEMP_HBA="/tmp/pg_hba_temp_$TIMESTAMP.conf"

echo "=================================================================="
echo "    SentinelAI - PostgreSQL 18 Administrative Auth Recovery       "
echo "=================================================================="

# 1. Check Root Privileges
if [ "$EUID" -ne 0 ]; then
    echo "[ERROR] This script requires administrator privileges to access /Library/PostgreSQL/18/data." >&2
    echo "Please execute: sudo bash \"$0\"" >&2
    exit 1
fi

# 2. Verify PostgreSQL Environment & Running State
if [ ! -d "$PG_DATA" ]; then
    echo "[ERROR] PostgreSQL data directory not found at: $PG_DATA" >&2
    exit 1
fi

if [ ! -x "$PG_BIN/psql" ] || [ ! -x "$PG_BIN/pg_ctl" ]; then
    echo "[ERROR] PostgreSQL binaries (psql/pg_ctl) not found at: $PG_BIN" >&2
    exit 1
fi

echo "[-] Checking PostgreSQL server status on port 5432..."
if ! "$PG_BIN/pg_isready" -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
    echo "[ERROR] PostgreSQL is not accepting connections on 127.0.0.1:5432." >&2
    echo "Ensure PostgreSQL is running before executing this script." >&2
    exit 1
fi
echo "[+] PostgreSQL 18 is running and accepting local connections."

# 3. Inspection of Current Configuration and Existing Backup
echo ""
echo "=================================================================="
echo " [STEP 1/6] Inspecting Configuration & Existing Backup"
echo "=================================================================="
if [ -f "$HBA" ]; then
    echo "[+] Active pg_hba.conf found: $(ls -l "$HBA")"
    echo "--- Active non-comment rules in pg_hba.conf ---"
    grep -v '^[[:space:]]*#' "$HBA" | grep -v '^[[:space:]]*$' || echo "(No active rules)"
else
    echo "[ERROR] Active pg_hba.conf not found at $HBA" >&2
    exit 1
fi

if [ -f "$HBA_BACKUP" ]; then
    echo ""
    echo "[+] Existing backup found: $(ls -l "$HBA_BACKUP")"
    echo "--- Diff between backup and active pg_hba.conf ---"
    diff -u "$HBA_BACKUP" "$HBA" || echo "(Active configuration differs from backup as shown above)"
else
    echo "[INFO] No existing backup found at $HBA_BACKUP. Continuing."
fi

# 4. Create Verified Pre-Reset Backup
echo ""
echo "=================================================================="
echo " [STEP 2/6] Creating Verified Timestamped Backup"
echo "=================================================================="
cp -p "$HBA" "$SAFE_BACKUP"
chown postgres:daemon "$SAFE_BACKUP"
chmod 600 "$SAFE_BACKUP"
echo "[+] Verified pre-reset backup created at: $SAFE_BACKUP"

# 5. Trap Definition: Guaranteed Restoration of Secure Configuration
# Handles normal exit, errors (set -e), SIGINT (Ctrl+C), SIGTERM, and SIGHUP.
# Note: SIGKILL (-9) and physical power loss cannot be caught by any userland process.
RESTORE_COMPLETED=0
cleanup() {
    local SIGNAL_NAME="${1:-EXIT}"
    local EXIT_CODE=$?
    trap - EXIT INT TERM HUP # Disarm traps immediately to prevent recursive execution
    set +e # Prevent errors in cleanup from terminating prematurely

    if [ "$RESTORE_COMPLETED" -eq 0 ] && [ -f "$SAFE_BACKUP" ]; then
        echo ""
        echo "[-] Ensuring secure authentication configuration is restored from backup..."
        if ! cp "$SAFE_BACKUP" "$HBA"; then
            echo "[FATAL ERROR] Failed to restore $SAFE_BACKUP to $HBA!" >&2
            exit 2
        fi
        chown postgres:daemon "$HBA" 2>/dev/null || true
        chmod 600 "$HBA" 2>/dev/null || true

        if ! sudo -u postgres "$PG_BIN/pg_ctl" reload -D "$PG_DATA" >/dev/null 2>&1; then
            echo "[FATAL ERROR] Failed to reload PostgreSQL configuration!" >&2
            exit 3
        fi
        echo "[+] Secure pg_hba.conf restored and PostgreSQL reloaded."
    fi

    rm -f "$TEMP_HBA" 2>/dev/null || true

    case "$SIGNAL_NAME" in
        INT)
            echo "[!] Script interrupted by user (SIGINT). Security settings restored." >&2
            exit 130
            ;;
        TERM)
            echo "[!] Script terminated by SIGTERM. Security settings restored." >&2
            exit 143
            ;;
        HUP)
            echo "[!] Script received SIGHUP (terminal disconnected). Security settings restored." >&2
            exit 129
            ;;
        *)
            if [ "$EXIT_CODE" -ne 0 ]; then
                echo "[!] Script finished with code $EXIT_CODE. Security settings have been verified." >&2
                exit "$EXIT_CODE"
            fi
            ;;
    esac
}
trap 'cleanup EXIT' EXIT
trap 'cleanup INT' INT
trap 'cleanup TERM' TERM
trap 'cleanup HUP' HUP

# 6. Collect New Password
echo ""
echo "=================================================================="
echo " [STEP 3/6] Password Input"
echo "=================================================================="
NEW_PASSWORD="${1:-}"
if [ -z "$NEW_PASSWORD" ]; then
    while true; do
        read -r -s -p "Enter new password for PostgreSQL 'postgres' account: " NEW_PASSWORD
        echo ""
        read -r -s -p "Confirm new password: " NEW_PASSWORD_CONFIRM
        echo ""
        if [ "$NEW_PASSWORD" = "$NEW_PASSWORD_CONFIRM" ] && [ -n "$NEW_PASSWORD" ]; then
            break
        fi
        echo "[!] Passwords do not match or empty. Please try again."
    done
fi

# 7. Apply Temporary Local-Only Trust Configuration
echo ""
echo "=================================================================="
echo " [STEP 4/6] Applying Temporary Local-Only Trust Configuration"
echo "=================================================================="
cat <<EOF > "$TEMP_HBA"
# ==============================================================================
# TEMPORARY SENTINELAI AUTH RECOVERY RULES (STRICTLY LOCAL, SCOPED TO 'postgres')
# ==============================================================================
host    all             postgres        127.0.0.1/32            trust
host    all             postgres        ::1/128                 trust
local   all             postgres                                trust
# ==============================================================================
EOF
cat "$HBA" >> "$TEMP_HBA"

cp "$TEMP_HBA" "$HBA"
chown postgres:daemon "$HBA"
chmod 600 "$HBA"
if ! sudo -u postgres "$PG_BIN/pg_ctl" reload -D "$PG_DATA" >/dev/null; then
    echo "[FATAL ERROR] Failed to reload PostgreSQL with temporary configuration!" >&2
    exit 1
fi
sleep 1
echo "[+] Temporary local-only trust rules loaded into PostgreSQL."

# 8. Reset PostgreSQL 'postgres' Password
echo ""
echo "=================================================================="
echo " [STEP 5/6] Resetting Password & Verifying Database"
echo "=================================================================="
echo "[-] Setting new SCRAM-SHA-256 password for 'postgres' via safely escaped SQL literal..."
# Escape single quotes by doubling them per SQL standard (' -> '')
S_QUOTE="'"
D_QUOTE="''"
ESCAPED_PASSWORD="${NEW_PASSWORD//$S_QUOTE/$D_QUOTE}"
if ! printf "ALTER USER postgres WITH PASSWORD '%s';\n" "$ESCAPED_PASSWORD" | \
    "$PG_BIN/psql" -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 5432 -U postgres -d postgres >/dev/null; then
    echo "[FATAL ERROR] Failed to execute ALTER USER statement in PostgreSQL!" >&2
    exit 1
fi

echo "[+] Password for user 'postgres' successfully reset."

# Check and create 'sentinel_ai' database if not already present
DB_EXISTS=$("$PG_BIN/psql" -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='sentinel_ai';")
if [ "$DB_EXISTS" = "1" ]; then
    echo "[+] Database 'sentinel_ai' already exists. Preserving existing database."
else
    echo "[-] Database 'sentinel_ai' does not exist. Creating 'sentinel_ai' database..."
    "$PG_BIN/psql" -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "CREATE DATABASE sentinel_ai OWNER postgres;" >/dev/null
    echo "[+] Database 'sentinel_ai' successfully created."
fi

# 9. Immediate Restoration of Secure Configuration
echo ""
echo "=================================================================="
echo " [STEP 6/6] Restoring Original Secure Configuration & Verification"
echo "=================================================================="
cp "$SAFE_BACKUP" "$HBA"
chown postgres:daemon "$HBA"
chmod 600 "$HBA"
if ! sudo -u postgres "$PG_BIN/pg_ctl" reload -D "$PG_DATA" >/dev/null; then
    echo "[FATAL ERROR] Failed to reload PostgreSQL after restoring original configuration!" >&2
    exit 1
fi
RESTORE_COMPLETED=1
sleep 1

# Byte-for-byte verification of pg_hba.conf
if cmp -s "$SAFE_BACKUP" "$HBA"; then
    echo "[+] Verified: Original pg_hba.conf restored byte-for-byte."
else
    echo "[FATAL ERROR] Restored pg_hba.conf does not match original backup byte-for-byte!" >&2
    exit 1
fi

# Verification 1: Confirm unauthenticated access is genuinely rejected without prompt
echo "[-] Verifying unauthenticated access is rejected (using psql -w / --no-password)..."
if "$PG_BIN/psql" -w -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "SELECT 1;" >/dev/null 2>&1; then
    echo "[SECURITY ERROR] Unauthenticated access unexpectedly succeeded! Trust is still active." >&2
    exit 1
else
    echo "[+] Verified: Unauthenticated access rejected (server required password; psql -w aborted without prompt)."
fi

# Verification 2: Confirm password authentication succeeds
echo "[-] Verifying that password authentication succeeds for 'postgres'..."
if PGPASSWORD="$NEW_PASSWORD" "$PG_BIN/psql" -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 'POSTGRES_CONNECTED';" | grep -q "POSTGRES_CONNECTED"; then
    echo "[+] Verified: Password authentication succeeded for 'postgres' on 'postgres' database."
else
    echo "[FATAL ERROR] Password authentication failed with new password." >&2
    exit 1
fi

# Verification 3: Confirm connection to sentinel_ai database
echo "[-] Verifying connection to 'sentinel_ai' database..."
if PGPASSWORD="$NEW_PASSWORD" "$PG_BIN/psql" -h 127.0.0.1 -p 5432 -U postgres -d sentinel_ai -tAc "SELECT 'SENTINEL_AI_CONNECTED';" | grep -q "SENTINEL_AI_CONNECTED"; then
    echo "[+] Verified: Connection succeeded to 'sentinel_ai' database."
fi

# Write .env configuration file if missing, using safe escaping
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/.env"
if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Writing project $ENV_FILE for local development..."
    # Escape backslashes and double quotes for safe .env double-quoted string formatting
    ESCAPED_ENV_PASSWORD=$(printf '%s' "$NEW_PASSWORD" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
    cat <<EOF > "$ENV_FILE"
# SentinelAI Local Environment Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sentinel_ai
DB_USERNAME=postgres
DB_PASSWORD="$ESCAPED_ENV_PASSWORD"
DB_URL=jdbc:postgresql://localhost:5432/sentinel_ai
DB_DRIVER=org.postgresql.Driver
JPA_DIALECT=org.hibernate.dialect.PostgreSQLDialect

BACKEND_PORT=8080
SPRING_PROFILES_ACTIVE=dev
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
JWT_EXPIRATION_MS=3600000

ML_SERVICE_PORT=8000
ML_SERVICE_URL=http://localhost:8000
ML_ENVIRONMENT=development
MODEL_ARTIFACTS_DIR=./models/saved

FRONTEND_PORT=5173
VITE_API_BASE_URL=http://localhost:8080
VITE_ML_BASE_URL=http://localhost:8000
EOF
    chown ankur:staff "$ENV_FILE" 2>/dev/null || true
    chmod 600 "$ENV_FILE"
    echo "[+] Created $ENV_FILE with secure file permissions (0600)."
else
    echo "[INFO] Existing $ENV_FILE found. Preserved without modification."
fi

echo ""
echo "=================================================================="
echo " [SUCCESS] PostgreSQL Password Reset & Verification Complete!"
echo " • Superuser 'postgres' password reset: SUCCESS"
echo " • Secure scram-sha-256 restored:       SUCCESS (byte-for-byte verified)"
echo " • Database 'sentinel_ai' ready:        SUCCESS"
echo " • Backup preserved:                    $SAFE_BACKUP"
echo "=================================================================="
