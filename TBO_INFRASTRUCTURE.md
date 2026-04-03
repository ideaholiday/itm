# TBO API Middleware — Infrastructure Reference

> Generated on 2026-03-07. Update the **Static IP** and **SSH command** fields once `provision-gcp.sh` completes.

## 1. GCP Project Identity
| Field | Value |
|---|---|
| **Project ID** | `ideaholidaytourmaker` |
| **Project Number** | `468639922528` |
| **Region** | `asia-south1` (Mumbai) |
| **Zone** | `asia-south1-a` |

---

## 2. VM Instance
| Field | Value |
|---|---|
| **Instance Name** | `tbo-api-vm` |
| **Machine Type** | `e2-micro` (cost-optimized) |
| **OS** | Ubuntu 22.04 LTS |
| **Disk** | 20 GB Standard Persistent Disk |
| **Network Tags** | `tbo-api-vm` |

---

## 3. Static External IP
| Field | Value |
|---|---|
| **Name** | `tbo-api-static-ip` |
| **IP Address** | `35.244.19.17` ✅ Live and verified |
| **Region** | `asia-south1` |

**Verify with:**
```bash
gcloud compute addresses describe tbo-api-static-ip --region=asia-south1 --project=ideaholidaytourmaker
```

---

## 4. SSH Access
```bash
# Via gcloud (recommended):
gcloud compute ssh tbo-api-vm --zone=asia-south1-a --project=ideaholidaytourmaker

# Via standard SSH (replace <STATIC_IP>):
ssh -i ~/.ssh/google_compute_engine ubuntu@<STATIC_IP>
```

---

## 5. Firewall Rules
| Rule Name | Protocol | Port | Source |
|---|---|---|---|
| `tbo-api-allow-ssh` | TCP | 22 | `0.0.0.0/0` |
| `tbo-api-allow-http` | TCP | 80 | `0.0.0.0/0` |
| `tbo-api-allow-https` | TCP | 443 | `0.0.0.0/0` |

---

## 6. API Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `https://api.ideaholiday.com/health` | GET | Health check |
| `https://api.ideaholiday.com/searchFlights` | POST | Proxy TBO flight search |
| `https://api.ideaholiday.com/searchHotels` | POST | Proxy TBO hotel search |
| `https://api.ideaholiday.com/hotelDetails` | POST | Proxy TBO hotel details |
| `https://api.ideaholiday.com/blockRoom` | POST | Proxy TBO room pre-booking |
| `https://api.ideaholiday.com/bookHotel` | POST | Proxy TBO hotel booking |

**Note:** Before DNS setup, test with IP directly:
```
http://<STATIC_IP>/searchFlights
http://<STATIC_IP>/searchHotels
```

---

## 7. Architecture Flow
```
Frontend (React / Cloud Run)
        ↓  HTTPS
api.ideaholiday.com (Nginx on VM)
        ↓  localhost:4000
TBO Middleware (Docker / Node.js)
        ↓  HTTP
TBO API Server (api.tbotechnology.in)
```

---

## 8. Deployment Folder Structure
```
tbo-middleware/
├── server.js            ← Express API with all TBO proxy endpoints
├── package.json         ← Node.js dependencies
├── Dockerfile           ← Multi-stage Docker image (node:20-slim)
├── docker-compose.yml   ← Container orchestration
├── nginx.conf           ← Nginx reverse proxy config
├── setup-vm.sh          ← Run ONCE on VM after first SSH: installs Docker & Nginx
├── deploy.sh            ← Run to deploy/redeploy: builds container, configures Nginx
├── provision-gcp.sh     ← Run LOCALLY: provisions static IP, VM, firewall rules
├── .env.example         ← Template for credentials (never commit .env)
├── .gitignore
└── .dockerignore
```

---

## 9. Step-by-Step Deployment

### Step 1 — Provision GCP resources (run locally)
```bash
cd tbo-middleware/
chmod +x provision-gcp.sh
bash provision-gcp.sh
```

### Step 2 — Copy middleware to VM
```bash
gcloud compute scp --recurse tbo-middleware/ tbo-api-vm:/home/ubuntu/ \
  --zone=asia-south1-a \
  --project=ideaholidaytourmaker
```

### Step 3 — SSH into VM and set up environment
```bash
gcloud compute ssh tbo-api-vm --zone=asia-south1-a --project=ideaholidaytourmaker

# On the VM:
cd /home/ubuntu/tbo-middleware
chmod +x setup-vm.sh deploy.sh
sudo bash setup-vm.sh
```

### Step 4 — Create `.env` on VM
```bash
cp .env.example .env
nano .env
# Set END_USER_IP=<STATIC_IP>  (replace with your actual static IP)
```

### Step 5 — Deploy
```bash
bash deploy.sh
```

### Step 6 — Configure DNS
At your DNS provider, add:
```
A  api.ideaholiday.com  →  <STATIC_IP>
```

### Step 7 — Enable HTTPS (Let's Encrypt)
```bash
sudo certbot --nginx -d api.ideaholiday.com
```

---

## 10. TBO Credentials
| Variable | Value |
|---|---|
| `TBO_CLIENT_ID` | `tboprod` |
| `TBO_USERNAME` | `LKOM258` |
| `TBO_PASSWORD` | `New@api/LKO$582` |
| `END_USER_IP` | `35.244.19.17` |

> ⚠️ Credentials are stored **only** in the `.env` file on the VM, not in any source code or repository.
