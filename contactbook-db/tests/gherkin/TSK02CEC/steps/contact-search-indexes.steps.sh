#!/usr/bin/env bash
# DB-flavor static checks for TSK02CEC: Contact search indexes migration
# Runs from contactbook-db/ (as per Taskfile dir: contactbook-db)

RESULTS_DIR="../.gherkin-results/contactbook-db"
DISPLAY_ID="TSK02CEC"
mkdir -p "$RESULTS_DIR"

total=0
failed=0
ctrf_entries=""
first=true

scenario() {
  local name="$1"
  local result="$2"
  local duration="$3"
  local status
  total=$((total + 1))
  if [ "$result" -eq 0 ]; then
    status="passed"
    echo "  ✅ $name"
  else
    status="failed"
    failed=$((failed + 1))
    echo "  ❌ $name"
  fi
  local entry
  entry="{\"name\": \"$(printf '%s' "$name" | sed 's/"/\\"/g')\", \"status\": \"$status\", \"duration\": $duration}"
  if [ "$first" = "true" ]; then
    ctrf_entries="$entry"
    first=false
  else
    ctrf_entries="$ctrf_entries,$entry"
  fi
}

echo "Running TSK02CEC static checks..."

SQL_FILE="sql/V3__contact_search_indexes.sql"

# --- Scenario 1: V3 migration file exists ---
echo "Scenario: V3 migration file exists"
s1_start=$(date +%s%3N)
s1_result=0
if [ ! -f "$SQL_FILE" ]; then
  echo "  $SQL_FILE not found"
  s1_result=1
fi
s1_end=$(date +%s%3N)
scenario "V3 migration file exists" "$s1_result" "$((s1_end - s1_start))"

# --- Scenario 2: Migration file is syntactically valid SQL ---
echo "Scenario: Migration file is syntactically valid SQL"
s2_start=$(date +%s%3N)
s2_result=0
if [ -f "$SQL_FILE" ]; then
  sqlfluff lint --dialect postgres "$SQL_FILE" >/tmp/sqlfluff_v3.txt 2>&1 || s2_result=1
  if [ $s2_result -ne 0 ]; then
    cat /tmp/sqlfluff_v3.txt
  fi
else
  s2_result=1
  echo "  Skipped — file not found"
fi
s2_end=$(date +%s%3N)
scenario "Migration file is syntactically valid SQL" "$s2_result" "$((s2_end - s2_start))"

# --- Scenario 3: Migration contains at least three CREATE INDEX statements ---
echo "Scenario: Migration contains three CREATE INDEX statements"
s3_start=$(date +%s%3N)
s3_result=0
if [ -f "$SQL_FILE" ]; then
  INDEX_COUNT=$(grep -ciE '^\s*CREATE\s+INDEX' "$SQL_FILE" || true)
  if [ "${INDEX_COUNT:-0}" -lt 3 ]; then
    echo "  Expected at least 3 CREATE INDEX statements, found ${INDEX_COUNT:-0}"
    s3_result=1
  else
    echo "  Found $INDEX_COUNT CREATE INDEX statement(s)"
  fi
else
  s3_result=1
  echo "  Skipped — file not found"
fi
s3_end=$(date +%s%3N)
scenario "Migration contains three CREATE INDEX statements" "$s3_result" "$((s3_end - s3_start))"

# --- Scenario 4: Indexes cover name, email and phone columns ---
echo "Scenario: Indexes cover name, email and phone columns"
s4_start=$(date +%s%3N)
s4_result=0
if [ -f "$SQL_FILE" ]; then
  for col in name email phone; do
    if ! grep -qi "$col" "$SQL_FILE"; then
      echo "  No index found for column: $col"
      s4_result=1
    fi
  done
else
  s4_result=1
  echo "  Skipped — file not found"
fi
s4_end=$(date +%s%3N)
scenario "Indexes cover name, email and phone columns" "$s4_result" "$((s4_end - s4_start))"

# --- Scenario 5: Migration file follows Flyway naming convention ---
echo "Scenario: Migration file follows Flyway naming convention"
s5_start=$(date +%s%3N)
s5_result=0
bn=$(basename "$SQL_FILE")
if ! echo "$bn" | grep -qE '^V[0-9]+__[a-zA-Z0-9_]+\.sql$'; then
  echo "  Non-conforming filename: $bn"
  s5_result=1
fi
s5_end=$(date +%s%3N)
scenario "Migration file follows Flyway naming convention" "$s5_result" "$((s5_end - s5_start))"

# Write results
cat > "$RESULTS_DIR/${DISPLAY_ID}.summary.json" <<EOF
{"total": $total, "failed": $failed}
EOF

cat > "$RESULTS_DIR/${DISPLAY_ID}.ctrf.json" <<EOF
[$ctrf_entries]
EOF

echo ""
echo "TSK02CEC: $((total - failed))/$total scenarios passed"

[ "$failed" -eq 0 ]
