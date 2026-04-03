#!/bin/bash
# ============================================================
# deploy.sh
# Run from inside the tbo-middleware/ folder ON the VM.
# Make sure .env exists before running (copy from .env.example)
# ============================================================
set -e

STATIC_IP=$(curl -s -H "Metadata-Flavor: Google" \
  http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip 2>/dev/null || echo "")

if [ -z "$STATIC_IP" ]; then
  echo "⚠️  Could not auto-detect external IP from GCP metadata. Checking .env..."
else
  echo "✅ Detected external IP: $STATIC_IP"
  # Update END_USER_IP in .env if it's still the placeholder
  sed -i "s|END_USER_IP=<YOUR_STATIC_EXTERNAL_IP>|END_USER_IP=$STATIC_IP|g" .env
  echo "   END_USER_IP updated in .env to $STATIC_IP"
fi

echo "=== [1/3] Ensuring .env file exists ==="
if [ ! -f ".env" ]; then
  echo "❌ .env file not found. Copy from .env.example and fill in credentials:"
  echo "   cp .env.example .env && nano .env"
  exit 1
fi

echo "=== [2/3] Building and starting Docker container ==="
sudo docker compose down --remove-orphans 2>/dev/null || true
sudo docker compose up -d --build

echo "=== [3/3] Installing Nginx config ==="
sudo cp nginx.conf /etc/nginx/sites-available/tbo-api
sudo ln -sf /etc/nginx/sites-available/tbo-api /etc/nginx/sites-enabled/tbo-api
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

echo ""
echo "✅ TBO Middleware deployed!"
echo "   Internal : http://localhost:4000/health"
echo "   External : http://api.ideaholiday.com/health"
echo ""
echo "   Endpoints:"
echo "   POST http://api.ideaholiday.com/searchFlights"
echo "   POST http://api.ideaholiday.com/searchHotels"
echo ""
echo "🔐 To enable HTTPS with Let's Encrypt, run:"
echo "   sudo certbot --nginx -d api.ideaholiday.com"
