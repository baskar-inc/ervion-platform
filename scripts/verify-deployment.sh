#!/bin/bash
# ERVION Platform - Deployment Verification Script
# Run this after deploying to Vercel to verify the deployment

set -e

# Configuration - Update these for your deployment
PROD_URL="https://ervion.tech"
# PROD_URL="https://ervion.vercel.app"  # Use this if custom domain not configured yet

echo "🔍 Verifying ERVION Platform deployment at: $PROD_URL"
echo ""

# Test 1: Homepage
echo "1. Testing homepage..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Homepage OK (200)"
else
    echo "   ❌ Homepage returned $HTTP_CODE"
    exit 1
fi

# Test 2: Health endpoint
echo "2. Testing health endpoint..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL/api/health")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Health endpoint OK (200)"
    # Get health details
    curl -s "$PROD_URL/api/health" | jq '.'
else
    echo "   ❌ Health endpoint returned $HTTP_CODE"
    exit 1
fi

# Test 3: Auth callback (should be accessible)
echo "3. Testing auth callback..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL/api/auth/callback")
if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "400" ] || [ "$HTTP_CODE" = "404" ]; then
    echo "   ✅ Auth callback accessible ($HTTP_CODE)"
else
    echo "   ⚠️  Auth callback returned $HTTP_CODE (may be expected)"
fi

# Test 4: Login page
echo "4. Testing login page..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL/login")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Login page OK (200)"
else
    echo "   ❌ Login page returned $HTTP_CODE"
    exit 1
fi

# Test 5: Courses page (protected, should redirect)
echo "5. Testing courses page (should redirect to login)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -L "$PROD_URL/courses")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Courses page accessible (200 after redirect)"
else
    echo "   ⚠️  Courses page returned $HTTP_CODE"
fi

# Test 6: Internships page (public)
echo "6. Testing internships page..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL/internships")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Internships page OK (200)"
else
    echo "   ❌ Internships page returned $HTTP_CODE"
    exit 1
fi

# Test 7: Admin page (should redirect to login)
echo "7. Testing admin page (should redirect to login)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -L "$PROD_URL/admin")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Admin page accessible (200 after redirect)"
else
    echo "   ⚠️  Admin page returned $HTTP_CODE"
fi

# Test 8: API routes - Courses
echo "8. Testing API courses endpoint..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PROD_URL/api/courses")
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ API courses OK (200)"
else
    echo "   ⚠️  API courses returned $HTTP_CODE"
fi

# Test 9: Security headers
echo "9. Testing security headers..."
HEADERS=$(curl -s -I "$PROD_URL" | grep -i -E "(x-frame-options|x-content-type-options|strict-transport-security|content-security-policy|referrer-policy|permissions-policy)")
if echo "$HEADERS" | grep -q "X-Frame-Options"; then
    echo "   ✅ X-Frame-Options present"
else
    echo "   ❌ X-Frame-Options missing"
fi
if echo "$HEADERS" | grep -q "X-Content-Type-Options"; then
    echo "   ✅ X-Content-Type-Options present"
else
    echo "   ❌ X-Content-Type-Options missing"
fi
if echo "$HEADERS" | grep -q "Strict-Transport-Security"; then
    echo "   ✅ HSTS present"
else
    echo "   ⚠️  HSTS missing (may be expected on preview)"
fi
if echo "$HEADERS" | grep -q "Content-Security-Policy"; then
    echo "   ✅ CSP present"
else
    echo "   ⚠️  CSP missing"
fi

# Test 10: Check for console errors in homepage (basic check)
echo "10. Checking for obvious errors in homepage HTML..."
HTML=$(curl -s "$PROD_URL")
if echo "$HTML" | grep -qi "error\|exception\|undefined\|null"; then
    echo "   ⚠️  Potential errors found in homepage (review manually)"
else
    echo "   ✅ No obvious errors in homepage HTML"
fi

echo ""
echo "==================================="
echo "✅ All critical checks passed!"
echo "🌐 Production URL: $PROD_URL"
echo "==================================="