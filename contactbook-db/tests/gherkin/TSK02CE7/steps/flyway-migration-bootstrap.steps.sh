#!/usr/bin/env bash
# DB-flavor static checks for TSK02CE7: Flyway migration bootstrap
# Runs from contactbook-db/ (as per Taskfile dir: contactbook-db)

RESULTS_DIR="../.gherkin-results/contactbook-db"
DISPLAY_ID="TSK02CE7"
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

echo "Running TSK02CE7 static checks..."

# --- Scenario 1: Baseline migration file is syntactically valid SQL ---
echo "Scenario: Baseline migration file is syntactically valid SQL"
s1_start=$(date +%s%3N)
s1_result=0
if [ ! -f sql/V1__baseline.sql ]; then
  echo "  sql/V1__baseline.sql not found"
  s1_result=1
else
  sqlfluff lint --dialect postgres sql/V1__baseline.sql >/tmp/sqlfluff_out.txt 2>&1 || s1_result=1
  if [ $s1_result -ne 0 ]; then
    cat /tmp/sqlfluff_out.txt
  fi
fi
s1_end=$(date +%s%3N)
scenario "Baseline migration file is syntactically valid SQL" "$s1_result" "$((s1_end - s1_start))"

# --- Scenario 2: Baseline migration contains no DDL statements ---
echo "Scenario: Baseline migration contains no DDL statements"
s2_start=$(date +%s%3N)
s2_result=0
if grep -iE '^\s*(CREATE|ALTER|DROP)\s' sql/V1__baseline.sql >/dev/null 2>&1; then
  echo "  Found DDL statements in V1__baseline.sql"
  s2_result=1
fi
s2_end=$(date +%s%3N)
scenario "Baseline migration contains no DDL statements" "$s2_result" "$((s2_end - s2_start))"

# --- Scenario 3: Migration files follow Flyway versioned naming convention ---
echo "Scenario: Migration files follow Flyway versioned naming convention"
s3_start=$(date +%s%3N)
s3_result=0
found_any=false
for f in sql/*.sql; do
  [ -f "$f" ] || continue
  found_any=true
  bn=$(basename "$f")
  if ! echo "$bn" | grep -qE '^V[0-9]+__[a-zA-Z0-9_]+\.sql$'; then
    echo "  Non-conforming filename: $bn"
    s3_result=1
  fi
done
if [ "$found_any" = "false" ]; then
  echo "  No .sql files found in sql/"
  s3_result=1
fi
s3_end=$(date +%s%3N)
scenario "Migration files follow Flyway versioned naming convention" "$s3_result" "$((s3_end - s3_start))"

# --- Scenario 4: Dockerfile is based on flyway/flyway:10 ---
echo "Scenario: Dockerfile is based on flyway/flyway:10 image"
s4_start=$(date +%s%3N)
s4_result=0
if ! grep -q 'FROM flyway/flyway:10' Dockerfile 2>/dev/null; then
  echo "  Dockerfile missing FROM flyway/flyway:10"
  s4_result=1
fi
if ! grep -q 'COPY sql/' Dockerfile 2>/dev/null; then
  echo "  Dockerfile missing COPY sql/ instruction"
  s4_result=1
fi
s4_end=$(date +%s%3N)
scenario "Dockerfile is based on flyway/flyway:10 image" "$s4_result" "$((s4_end - s4_start))"

# Write results
printf '{"total": %d, "failed": %d}\n' "$total" "$failed" > "$RESULTS_DIR/$DISPLAY_ID.summary.json"
printf '[%s]\n' "$ctrf_entries" > "$RESULTS_DIR/$DISPLAY_ID.ctrf.json"

echo ""
echo "Results: $((total - failed))/$total passed"
[ $failed -eq 0 ]
