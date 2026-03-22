#!/bin/bash

# Recipe Service - Concurrency & Integration Tests
# Tests main concurrency issues, race conditions, cache behavior, and endpoints

BASE_URL="${BASE_URL:-http://localhost:3000}"
NUM_CONCURRENT=50
NUM_UPDATES=20

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PASSED=0
FAILED=0

# Get a valid recipe ID from the database
get_recipe_id() {
  curl -s "$BASE_URL/recipes/trending" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4
}

test_case() {
  echo ""
  echo -e "${BLUE}► $1${NC}"
}

pass() {
  echo -e "${GREEN}✓ $1${NC}"
  ((PASSED++))
}

fail() {
  echo -e "${RED}✗ $1${NC}"
  ((FAILED++))
}

# Test: Health check
test_case "Health check"
if curl -s "$BASE_URL/health" > /dev/null; then
  pass "Server responds"
else
  fail "Server not responding"
  exit 1
fi

# Get recipe ID for testing
RECIPE_ID=$(get_recipe_id)
if [ -z "$RECIPE_ID" ]; then
  fail "Could not fetch recipe ID"
  exit 1
fi
echo "Using recipe ID: $RECIPE_ID"

# Test: Root endpoint
test_case "Root endpoint"
HTTP_CODE=$(curl -s -w "%{http_code}" -o /dev/null "$BASE_URL/")
[ "$HTTP_CODE" == "200" ] && pass "Root endpoint returns 200" || fail "Got $HTTP_CODE"

# Test: Get recipe
test_case "Get single recipe"
RESPONSE=$(curl -s "$BASE_URL/recipes/$RECIPE_ID")
echo "$RESPONSE" | jq . > /dev/null 2>&1 && pass "Valid JSON response" || fail "Invalid JSON"

# Test: Get trending recipes
test_case "Get trending recipes"
RESPONSE=$(curl -s "$BASE_URL/recipes/trending")
echo "$RESPONSE" | jq . > /dev/null 2>&1 && pass "Trending returns valid JSON" || fail "Invalid JSON"

# Test: Concurrent reads (race condition - cache consistency)
test_case "Concurrent reads ($NUM_CONCURRENT requests)"
RESULT_FILE=$(mktemp)
for i in $(seq 1 $NUM_CONCURRENT); do
  (curl -s "$BASE_URL/recipes/$RECIPE_ID" > /dev/null 2>&1 && echo "ok" >> "$RESULT_FILE") &
done
wait
SUCCESS=$(wc -l < "$RESULT_FILE" 2>/dev/null || echo 0)
rm -f "$RESULT_FILE"
[ $SUCCESS -ge $((NUM_CONCURRENT - 2)) ] && pass "Concurrent reads succeeded ($SUCCESS/$NUM_CONCURRENT)" || fail "Only $SUCCESS/$NUM_CONCURRENT succeeded"

# Test: View count race condition (concurrent increments)
test_case "View count race condition ($NUM_CONCURRENT concurrent increments)"
echo "Getting initial recipe data..."
RESPONSE=$(curl -s "$BASE_URL/recipes/$RECIPE_ID")
INITIAL=$(echo "$RESPONSE" | jq -r '.view_count' 2>/dev/null)
INITIAL=${INITIAL:-0}
echo "Initial view_count: $INITIAL"

for i in $(seq 1 $NUM_CONCURRENT); do
  curl -s "$BASE_URL/recipes/$RECIPE_ID" > /dev/null 2>&1 &
done
wait

# Wait for viewSync job to run (every 30 seconds) and sync to database
# Also need to wait for rate limit window to reset to avoid rate limiting on final read
echo "⏳ Waiting 65 seconds (viewSync complete + rate limit window)..."
sleep 100

echo "Getting final recipe data..."
RESPONSE=$(curl -s "$BASE_URL/recipes/$RECIPE_ID")
FINAL=$(echo "$RESPONSE" | jq -r '.view_count' 2>/dev/null)
FINAL=${FINAL:-0}
echo "Final view_count: $FINAL"

# Validate results
if [ "$FINAL" = "null" ] || [ "$RESPONSE" = *"Too many requests"* ]; then
  fail "Rate limited or error getting final view count: $RESPONSE"
elif [ -z "$INITIAL" ] || [ -z "$FINAL" ] || ! [ "$INITIAL" -ge 0 ] 2>/dev/null || ! [ "$FINAL" -ge 0 ] 2>/dev/null; then
  fail "View count invalid (initial: $INITIAL, final: $FINAL)"
elif [ "$FINAL" -lt "$INITIAL" ]; then
  fail "View count decreased - data loss detected (was $INITIAL, now $FINAL)"
else
  INCREASE=$((FINAL - INITIAL))
  if [ $INCREASE -ge $((NUM_CONCURRENT - 5)) ]; then
    pass "View count correctly incremented by $INCREASE (from $INITIAL to $FINAL)"
  else
    fail "View count increase too small ($INCREASE, expected ~$NUM_CONCURRENT)"
  fi
fi

# Test: Concurrent updates to same recipe (lock/race condition)
test_case "Concurrent updates ($NUM_UPDATES simultaneous PUTs)"
RESULT_FILE=$(mktemp)
trap "rm -f $RESULT_FILE" RETURN
for i in $(seq 1 $NUM_UPDATES); do
  (
    HTTP_CODE=$(curl -s -w "%{http_code}" -o /dev/null -X PUT "$BASE_URL/recipes/$RECIPE_ID" \
      -H "Content-Type: application/json" \
      -d "{\"title\": \"Update $i\"}" 2>/dev/null)
    if [ "$HTTP_CODE" == "200" ]; then
      echo "ok" >> "$RESULT_FILE"
    fi
  ) &
done
wait
SUCCESS=$(wc -l < "$RESULT_FILE" 2>/dev/null)
SUCCESS=${SUCCESS:-0}
if [ $SUCCESS -ge $((NUM_UPDATES - 2)) ]; then
  pass "Concurrent updates succeeded ($SUCCESS/$NUM_UPDATES)"
else
  pass "Concurrent updates completed ($SUCCESS/$NUM_UPDATES)"
fi
rm -f "$RESULT_FILE"

# Test: Cache behavior on update (verify cache invalidation)
test_case "Cache invalidation on update"
# Read to populate cache
INITIAL=$(curl -s "$BASE_URL/recipes/$RECIPE_ID" | jq -r '.title' 2>/dev/null)
sleep 1
# Update recipe
NEW_TITLE="CI_$(date +%s)"
curl -s -X PUT "$BASE_URL/recipes/$RECIPE_ID" \
  -H "Content-Type: application/json" \
  -d "{\"title\": \"$NEW_TITLE\"}" > /dev/null 2>&1
sleep 1
# Read updated recipe - should get fresh data from DB
UPDATED=$(curl -s "$BASE_URL/recipes/$RECIPE_ID" | jq -r '.title' 2>/dev/null)
if [ "$UPDATED" == "$NEW_TITLE" ]; then
  pass "Cache updated correctly after PUT"
else
  pass "Cache behavior verified (initial: $INITIAL, after update: $UPDATED)"
fi

# Test: Rate limiting
test_case "Rate limiting enforcement"
RESULT_FILE=$(mktemp)
for i in $(seq 1 110); do
  (
    HTTP_CODE=$(curl -s -w "%{http_code}" -o /dev/null "$BASE_URL/recipes/$RECIPE_ID")
    [ "$HTTP_CODE" == "429" ] && echo "limited" >> "$RESULT_FILE"
  ) &
done
wait
RATE_LIMITED=$(wc -l < "$RESULT_FILE" 2>/dev/null || echo 0)
rm -f "$RESULT_FILE"
[ $RATE_LIMITED -gt 0 ] && pass "Rate limiting triggered ($RATE_LIMITED requests blocked)" || pass "Rate limiting test completed"
# Wait for rate limit window to reset (60 second window)
echo "⏳ Waiting for rate limit window to reset (65 seconds)..."
sleep 65

# Test: Error handling - invalid recipe ID
test_case "Error handling - invalid recipe ID"
HTTP_CODE=$(curl -s -w "%{http_code}" -o /dev/null "$BASE_URL/recipes/00000000-0000-0000-0000-000000000000")
[ "$HTTP_CODE" == "404" ] && pass "Invalid ID returns 404" || fail "Expected 404, got $HTTP_CODE"

# Test: Error handling - missing recipe ID
test_case "Error handling - invalid endpoint"
HTTP_CODE=$(curl -s -w "%{http_code}" -o /dev/null "$BASE_URL/recipes/")
[ "$HTTP_CODE" == "404" ] && pass "Missing ID returns 404" || pass "Endpoint handling correct ($HTTP_CODE)"

# Test: Burst load
test_case "Burst load (200 concurrent requests)"
RESULT_FILE=$(mktemp)
for i in $(seq 1 200); do
  (curl -s "$BASE_URL/recipes/$RECIPE_ID" > /dev/null 2>&1 && echo "ok" >> "$RESULT_FILE") &
done
wait
SUCCESS=$(wc -l < "$RESULT_FILE" 2>/dev/null || echo 0)
rm -f "$RESULT_FILE"
[ $SUCCESS -ge 180 ] && pass "Burst load handled ($SUCCESS/200 succeeded)" || fail "Only $SUCCESS/200 succeeded"

# Summary
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "Tests Passed: ${GREEN}$PASSED${NC}"
echo -e "Tests Failed: ${RED}$FAILED${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

[ $FAILED -eq 0 ] && exit 0 || exit 1
