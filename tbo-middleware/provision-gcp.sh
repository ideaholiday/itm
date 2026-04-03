#!/bin/bash
# ============================================================
# provision-gcp.sh
# Run this on your LOCAL machine (not on the VM).
# It creates the static IP, VM, and firewall rules in GCP.
# Prerequisites: gcloud CLI installed and authenticated.
# ============================================================

PROJECT_ID="ideaholidaytourmaker"
REGION="asia-south1"
ZONE="asia-south1-a"
VM_NAME="tbo-api-vm"
STATIC_IP_NAME="tbo-api-static-ip"
NETWORK_TAG="tbo-api-vm"

echo "=== [1/5] Setting GCP project ==="
gcloud config set project $PROJECT_ID

echo "=== [2/5] Reserving static external IP ==="
gcloud compute addresses create $STATIC_IP_NAME \
  --region=$REGION \
  --project=$PROJECT_ID

STATIC_IP=$(gcloud compute addresses describe $STATIC_IP_NAME \
  --region=$REGION \
  --project=$PROJECT_ID \
  --format='get(address)')

echo "✅ Static IP reserved: $STATIC_IP"

echo "=== [3/5] Creating VM instance ==="
gcloud compute instances create $VM_NAME \
  --project=$PROJECT_ID \
  --zone=$ZONE \
  --machine-type=e2-micro \
  --image-project=ubuntu-os-cloud \
  --image-family=ubuntu-2204-lts \
  --boot-disk-size=20GB \
  --boot-disk-type=pd-standard \
  --address=$STATIC_IP \
  --tags=$NETWORK_TAG \
  --metadata=enable-oslogin=TRUE

echo "✅ VM created: $VM_NAME in $ZONE"

echo "=== [4/5] Creating firewall rules ==="
# SSH
gcloud compute firewall-rules create tbo-api-allow-ssh \
  --project=$PROJECT_ID \
  --direction=INGRESS \
  --priority=1000 \
  --network=default \
  --action=ALLOW \
  --rules=tcp:22 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=$NETWORK_TAG 2>/dev/null || echo "  (SSH rule already exists)"

# HTTP
gcloud compute firewall-rules create tbo-api-allow-http \
  --project=$PROJECT_ID \
  --direction=INGRESS \
  --priority=1000 \
  --network=default \
  --action=ALLOW \
  --rules=tcp:80 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=$NETWORK_TAG 2>/dev/null || echo "  (HTTP rule already exists)"

# HTTPS
gcloud compute firewall-rules create tbo-api-allow-https \
  --project=$PROJECT_ID \
  --direction=INGRESS \
  --priority=1000 \
  --network=default \
  --action=ALLOW \
  --rules=tcp:443 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=$NETWORK_TAG 2>/dev/null || echo "  (HTTPS rule already exists)"

echo "✅ Firewall rules configured."

echo "=== [5/5] Summary ==="
echo ""
echo "  VM Name    : $VM_NAME"
echo "  Zone       : $ZONE"
echo "  Static IP  : $STATIC_IP"
echo "  SSH Command:"
echo "    gcloud compute ssh $VM_NAME --zone=$ZONE --project=$PROJECT_ID"
echo "  Or via standard SSH:"
echo "    ssh -i ~/.ssh/google_compute_engine ubuntu@$STATIC_IP"
echo ""
echo "=== NEXT STEPS ==="
echo "1. Copy middleware to VM:"
echo "   gcloud compute scp --recurse tbo-middleware/ $VM_NAME:/home/ubuntu/ --zone=$ZONE --project=$PROJECT_ID"
echo ""
echo "2. SSH into VM:"
echo "   gcloud compute ssh $VM_NAME --zone=$ZONE --project=$PROJECT_ID"
echo ""
echo "3. On the VM, run setup:"
echo "   cd /home/ubuntu/tbo-middleware"
echo "   chmod +x setup-vm.sh deploy.sh"
echo "   sudo bash setup-vm.sh"
echo ""
echo "4. Create .env with credentials:"
echo "   cp .env.example .env && nano .env"
echo "   (Set END_USER_IP=$STATIC_IP)"
echo ""
echo "5. Deploy the service:"
echo "   bash deploy.sh"
echo ""
echo "6. Add DNS A record at your provider:"
echo "   api.ideaholiday.com → $STATIC_IP"
echo ""
echo "7. Get SSL certificate:"
echo "   sudo certbot --nginx -d api.ideaholiday.com"
