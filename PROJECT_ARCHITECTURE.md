# 🏗️ Project Architecture & Deployment Map

> **Idea Tour Maker 1.0** — B2B Travel SaaS Platform

## GCloud Project: `ideaholidaytourmaker`
**Project Number:** `468639922528` | **Region:** `asia-southeast1`

---

## Infrastructure Components

### 1. 🌐 **Cloud Run — Main Application**
| Field | Value |
|-------|-------|
| **Service Name** | `idea-tour-maker` |
| **URL** | `https://idea-tour-maker-iamdg2efma-as.a.run.app` |
| **Custom Domain** | `b2b.ideaholiday.com` |
| **Region** | `asia-southeast1` (Singapore) |
| **Port** | 80 (Docker) → Cloud Run maps to HTTPS |

**What runs here:** The ENTIRE app — Express.js backend (`server.ts`) serving:
- Static React frontend (Vite `dist/` build)
- All API routes (`/api/v1/*`)
- Gemini AI itinerary generation
- Razorpay payment processing
- Email services (Nodemailer + Gmail OAuth2)
- TBO API proxy (forwards to `api.ideaholiday.com`)

**How to deploy:**
```bash
# 1. Build frontend
npm run build

# 2. Deploy to Cloud Run (uses Dockerfile)
gcloud run deploy idea-tour-maker \
  --source . \
  --project ideaholidaytourmaker \
  --region asia-southeast1 \
  --allow-unauthenticated
```

> [!IMPORTANT]
> Cloud Run = Frontend + Backend + API. NOT the VM!

---

### 2. 🔥 **Firebase — Serverless & Database**
| Service | Purpose |
|---------|---------|
| **Firestore** | Primary NoSQL database (Destinations, Hotels, Bookings, Users, etc.) |
| **Auth** | User authentication (Email/Password + Google OAuth) |
| **Storage** | File uploads (logos, images, documents) |
| **Functions** | Background tasks: payment webhooks, email sending |

**How to deploy Firebase Functions:**
```bash
cd functions
npm install
firebase deploy --only functions --project ideaholidaytourmaker
```

---

### 3. 🖥️ **VM: `tbo-api-vm` — TBO Middleware ONLY**
| Field | Value |
|-------|-------|
| **Instance** | `tbo-api-vm` |
| **Zone** | `asia-south1-a` (Mumbai) |
| **Static IP** | `35.244.19.17` |
| **Domain** | `api.ideaholiday.com` |
| **Purpose** | **ONLY** proxies TBO Flight & Hotel API requests |

**What runs here:**
```
Nginx (443/HTTPS) → Docker (port 4000) → Node.js Express → TBO API servers
```

**How to deploy TBO middleware:**
```bash
# From local machine:
cd tbo-middleware/
tar -czf tbo-middleware.tar.gz --exclude=node_modules .
gcloud compute scp tbo-middleware.tar.gz tbo-api-vm:/tmp/ \
  --zone=asia-south1-a --project=ideaholidaytourmaker

# On the VM:
gcloud compute ssh tbo-api-vm --zone=asia-south1-a --project=ideaholidaytourmaker
cd /home/ubuntu/tbo-middleware
sudo tar -xzf /tmp/tbo-middleware.tar.gz -C .
sudo bash deploy.sh
```

> [!CAUTION]
> The VM has NO frontend. Do NOT deploy `dist/` or React builds here.
> The VM ONLY handles `api.ideaholiday.com` for TBO API proxying.

---

## Architecture Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    CLOUD RUN  (asia-southeast1)             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Express.js (server.ts)                              │   │
│  │  ├─ Static Files: dist/ (React/Vite frontend)        │   │
│  │  ├─ API Routes: /api/v1/*                            │   │
│  │  ├─ Gemini AI: Itinerary generation                  │   │
│  │  ├─ Razorpay: Payment processing                     │   │
│  │  └─ TBO Proxy → api.ideaholiday.com                  │   │
│  └──────────────────────────────────────────────────────┘   │
│  URL: www.ideaholiday.com                                   │
└────────────┬──────────────────────┬─────────────────────────┘
             │                      │
             ▼                      ▼
┌────────────────────┐   ┌──────────────────────┐
│  FIREBASE          │   │  VM: tbo-api-vm      │
│  ├─ Firestore DB   │   │  (asia-south1)       │
│  ├─ Auth           │   │                      │
│  ├─ Storage        │   │  api.ideaholiday.com │
│  └─ Functions      │   │  TBO API Middleware  │
│    (webhooks,      │   │  (Flight + Hotel     │
│     emails)        │   │   proxy ONLY)        │
└────────────────────┘   └──────────────────────┘
```

## Quick Reference: What Goes Where

| Component | Deploy To | Command |
|-----------|-----------|---------|
| React Frontend + Express Backend | **Cloud Run** | `gcloud run deploy idea-tour-maker --source .` |
| Firebase Functions | **Firebase** | `firebase deploy --only functions` |
| TBO API Middleware | **VM** (`tbo-api-vm`) | SCP + SSH + `deploy.sh` |
| Database changes | **Firestore** | Auto via Firebase Admin SDK |

## Other GCloud Projects (Not Primary)

| Project ID | Name | Notes |
|-----------|------|-------|
| `gen-lang-client-0848377824` | IdeaTourMaker-Backend | Alternate/old project, NOT currently hosting Cloud Run |
| `idea-holiday-31838777-5d40e` | Firebase app | Possibly older Firebase project |
| `idea-holiday-emailer` | Idea-Holiday-Emailer | Separate emailer service |
| `ideab2b` | Ideab2b | Another project variant |
