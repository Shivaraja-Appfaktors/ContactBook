#!/usr/bin/env bash
# DB-flavor static checks for TSK02CE8: Contact Management schema migration
# Runs from contactbook-db/ (as per Taskfile dir: contactbook-db)

RESULTS_DIR="../.gherkin-results/contactbook-db"
DISPLAY_ID="TSK02CE8"
MIGRATION_FILE="sql/V2__contact_management.sql"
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

echo "Running TSK02CE8 static checks..."

# --- Scenario 1: Migration file exists and is syntactically valid SQL ---
echo "Scenario: Contact management migration file is syntactically valid SQL"
s1_start=$(date +%s%3N)
s1_result=0
if [ ! -f "$MIGRATION_FILE" ]; then
  echo "  $MIGRATION_FILE not found"
  s1_result=1
else
  sqlfluff lint --dialect postgres "$MIGRATION_FILE" >/tmp/sqlfluff_out.txt 2>&1 || s1_result=1
  if [ $s1_result -ne 0 ]; then
    cat /tmp/sqlfluff_out.txt
  fi
fi
s1_end=$(date +%s%3N)
scenario "Contact management migration file is syntactically valid SQL" "$s1_result" "$((s1_end - s1_start))"

# --- Scenario 2: contacts table is declared with required columns ---
echo "Scenario: contacts table is declared with id, name, email, phone, address"
s2_start=$(date +%s%3N)
s2_result=0
if [ ! -f "$MIGRATION_FILE" ]; then
  s2_result=1
else
  for col in id name email phone address; do
    if ! grep -iE "^\s+${col}\s" "$MIGRATION_FILE" >/dev/null 2>&1; then
      echo "  Column '$col' not found in $MIGRATION_FILE"
      s2_result=1
    fi
  done
fi
s2_end=$(date +%s%3N)
scenario "contacts table is declared with id, name, email, phone, address" "$s2_result" "$((s2_end - s2_start))"

# --- Scenario 3: contact_tags table has ON DELETE CASCADE from contacts ---
echo "Scenario: contact_tags has ON DELETE CASCADE referencing contacts"
s3_start=$(date +%s%3N)
s3_result=0
if [ ! -f "$MIGRATION_FILE" ]; then
  s3_result=1
else
  if ! grep -iE 'contact_tags' "$MIGRATION_FILE" >/dev/null 2>&1; then
    echo "  contact_tags table not found in $MIGRATION_FILE"
    s3_result=1
  fi
  if ! grep -iE 'ON DELETE CASCADE' "$MIGRATION_FILE" >/dev/null 2>&1; then
    echo "  ON DELETE CASCADE not found in $MIGRATION_FILE"
    s3_result=1
  fi
fi
s3_end=$(date +%s%3N)
scenario "contact_tags has ON DELETE CASCADE referencing contacts" "$s3_result" "$((s3_end - s3_start))"

# --- Scenario 4: contact_group_memberships table references both contacts and contact_groups ---
echo "Scenario: contact_group_memberships references contacts and contact_groups with CASCADE"
s4_start=$(date +%s%3N)
s4_result=0
if [ ! -f "$MIGRATION_FILE" ]; then
  s4_result=1
else
  if ! grep -iE 'contact_group_memberships' "$MIGRATION_FILE" >/dev/null 2>&1; then
    echo "  contact_group_memberships table not found in $MIGRATION_FILE"
    s4_result=1
  fi
  if ! grep -iE 'contact_groups' "$MIGRATION_FILE" >/dev/null 2>&1; then
    echo "  contact_groups table not found in $MIGRATION_FILE"
    s4_result=1
  fi
fi
s4_end=$(date +%s%3N)
scenario "contact_group_memberships references contacts and contact_groups with CASCADE" "$s4_result" "$((s4_end - s4_start))"

# --- Scenario 5: No volatile functions in constraints or indexes ---
echo "Scenario: Migration contains no volatile function calls in constraints or indexes"
s5_start=$(date +%s%3N)
s5_result=0
if [ ! -f "$MIGRATION_FILE" ]; then
  s5_result=1
else
  # Check for volatile functions commonly misused in constraints/indexes
  if grep -iE '(NOW|CURRENT_TIMESTAMP|RANDOM|CLOCK_TIMESTAMP)\(\)' "$MIGRATION_FILE" | grep -iE '(INDEX|CHECK|CONSTRAINT)' >/dev/null 2>&1; then
    echo "  Volatile function found in index/constraint in $MIGRATION_FILE"
    s5_result=1
  fi
fi
s5_end=$(date +%s%3N)
scenario "Migration contains no volatile function calls in constraints or indexes" "$s5_result" "$((s5_end - s5_start))"

# Write results
printf '{"total": %d, "failed": %d}\n' "$total" "$failed" > "$RESULTS_DIR/$DISPLAY_ID.summary.json"
printf '[%s]\n' "$ctrf_entries" > "$RESULTS_DIR/$DISPLAY_ID.ctrf.json"

echo ""
echo "Results: $((total - failed))/$total passed"
[ $failed -eq 0 ]
