#!/bin/sh
set -e

# Write runtime config so the SPA can resolve the API base URL without baking it
# into the bundle at build time — one image runs locally and in production.
cat > /usr/share/nginx/html/config.json <<EOF
{"apiBaseUrl":"${API_BASE_URL:-http://localhost:7137}"}
EOF

exec nginx -g 'daemon off;'
