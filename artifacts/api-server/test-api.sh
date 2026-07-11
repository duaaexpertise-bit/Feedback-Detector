#!/bin/bash

# Feedback Detector API Test Script
# Run this after starting the backend server

API_URL="http://localhost:3000/api"

echo "=== Feedback Detector API Tests ==="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Health Check
echo "Test 1: Health Check"
response=$(curl -s -X GET "$API_URL/health")
if echo "$response" | grep -q "status"; then
    echo -e "${GREEN}✓ PASS${NC}: Health check successful"
    echo "Response: $response"
else
    echo -e "${RED}✗ FAIL${NC}: Health check failed"
    echo "Response: $response"
fi
echo ""

# Test 2: Register User
echo "Test 2: Register User"
register_response=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}')
if echo "$register_response" | grep -q "token"; then
    echo -e "${GREEN}✓ PASS${NC}: User registration successful"
    TOKEN=$(echo "$register_response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo "Token obtained: ${TOKEN:0:20}..."
else
    echo -e "${YELLOW}⚠ SKIP${NC}: User may already exist or registration failed"
    echo "Response: $register_response"
    # Try login instead
    echo "Attempting login..."
    login_response=$(curl -s -X POST "$API_URL/auth/login" \
      -H "Content-Type: application/json" \
      -d '{"email":"test@example.com","password":"password123"}')
    if echo "$login_response" | grep -q "token"; then
        TOKEN=$(echo "$login_response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
        echo -e "${GREEN}✓ PASS${NC}: Login successful"
        echo "Token obtained: ${TOKEN:0:20}..."
    else
        echo -e "${RED}✗ FAIL${NC}: Login failed"
        echo "Response: $login_response"
        exit 1
    fi
fi
echo ""

# Test 3: Get Current User
echo "Test 3: Get Current User"
me_response=$(curl -s -X GET "$API_URL/auth/me" \
  -H "Authorization: Bearer $TOKEN")
if echo "$me_response" | grep -q "user"; then
    echo -e "${GREEN}✓ PASS${NC}: Get current user successful"
    echo "Response: $me_response"
else
    echo -e "${RED}✗ FAIL${NC}: Get current user failed"
    echo "Response: $me_response"
fi
echo ""

# Test 4: Sentiment Full Analysis
echo "Test 4: Sentiment Full Analysis"
full_response=$(curl -s -X POST "$API_URL/sentiment/full" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"text":"I love your product! It\'s amazing and works perfectly.","sender":"John Doe","subject":"Great product"}')
if echo "$full_response" | grep -q "sentiment"; then
    echo -e "${GREEN}✓ PASS${NC}: Full analysis successful"
    echo "Response: $full_response"
else
    echo -e "${RED}✗ FAIL${NC}: Full analysis failed"
    echo "Response: $full_response"
fi
echo ""

# Test 5: Sentiment Reply Generation
echo "Test 5: Sentiment Reply Generation"
reply_response=$(curl -s -X POST "$API_URL/sentiment/reply" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"emailBody":"I have a question about your service.","emailSubject":"Question","senderName":"Jane Smith","sentiment":"neutral","tone":"professional","length":"short"}')
if echo "$reply_response" | grep -q "reply"; then
    echo -e "${GREEN}✓ PASS${NC}: Reply generation successful"
    echo "Response: $reply_response"
else
    echo -e "${RED}✗ FAIL${NC}: Reply generation failed"
    echo "Response: $reply_response"
fi
echo ""

# Test 6: Get History
echo "Test 6: Get Analysis History"
history_response=$(curl -s -X GET "$API_URL/sentiment/history" \
  -H "Authorization: Bearer $TOKEN")
if echo "$history_response" | grep -q "\["; then
    echo -e "${GREEN}✓ PASS${NC}: Get history successful"
    echo "Response: $history_response"
else
    echo -e "${RED}✗ FAIL${NC}: Get history failed"
    echo "Response: $history_response"
fi
echo ""

echo "=== Tests Complete ==="
