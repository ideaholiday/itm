#!/bin/bash
# ============================================================
# setup-vm.sh
# Run once on the newly created VM as root/sudo
# Ubuntu 22.04 LTS
# ============================================================
set -e

echo "=== [1/4] Updating system packages ==="
sudo apt-get update -y && sudo apt-get upgrade -y

echo "=== [2/4] Installing Docker ==="
sudo apt-get install -y ca-certificates curl gnupg lsb-release
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Add current user to docker group so we don't need sudo for docker commands
sudo usermod -aG docker $USER

echo "=== [3/4] Installing Nginx ==="
sudo apt-get install -y nginx certbot python3-certbot-nginx ufw

echo "=== [4/4] Configuring UFW firewall ==="
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw allow 4000/tcp   # Direct Node.js access (optional, for debugging)
sudo ufw --force enable

echo ""
echo "✅ VM setup complete!"
echo "   - Docker version: $(docker --version)"
echo "   - Nginx version: $(nginx -v 2>&1)"
echo ""
echo "⚡ Next step: Copy the tbo-middleware/ folder to this VM and run deploy.sh"
echo "   Example: scp -r tbo-middleware/ ubuntu@<VM_IP>:/home/ubuntu/"
