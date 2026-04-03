# Idea Tour Maker 1.0 — Complete Workflow Guide

## Overview

Idea Tour Maker is a **B2B Travel SaaS** platform that connects:
- **Agents** (travel agents who sell tours to customers)
- **Admin/Staff** (DMC company operations team)
- **Operators/DMC Partners** (ground service providers)
- **Suppliers** (hotels, transport, activities vendors)

---

## 1. SYSTEM ROLES

| Role | Who | What they do |
|------|-----|-------------|
| `ADMIN` | DMC Company owner/manager | Full system access, pricing, approvals, reports |
| `STAFF` | Operations team member | Manage bookings, assign operators, handle ops |
| `AGENT` | Travel agent / sub-agent | Create itineraries, generate quotes, book tours |
| `OPERATOR` | DMC Partner / Ground operator | Accept bookings, provide ground services |
| `HOTEL_PARTNER` | Hotel partner | Manage room inventory, pricing |
| `SUPPLIER` | Vendor | Supply vehicles, activities, etc. |

---

## 2. MAIN WORKFLOW: Quote → Booking → Fulfillment

```
AGENT                    ADMIN/STAFF              OPERATOR (DMC)
  │                           │                        │
  ▼                           │                        │
[1] Create Itinerary           │                        │
  - Tour Wizard (Step 1-7)     │                        │
  - Select destination,        │                        │
    hotels, activities,        │                        │
    transfers, services         │                        │
  │                           │                        │
  ▼                           │                        │
[2] Generate Quote PDF         │                        │
  - Pricing calculated         │                        │
  - GST computed               │                        │
  - PDF/WhatsApp sent          │                        │
    to customer                │                        │
  │                           │                        │
  ▼                           │                        │
[3] Customer Approves          │                        │
  - Agent clicks "Convert      │                        │
    to Booking"                │                        │
  - Booking status: CONFIRMED  │                        │
  │                           │                        │
  ▼                           │                        │
[4] Payment Collected          │                        │
  - Advance payment via        │                        │
    Razorpay/bank transfer      │                        │
  - Status: ADVANCE_PAID       │                        │
  │                           │                        │
  ├──────── Notification ─────▶│                        │
  │                           ▼                        │
  │                    [5] Admin Reviews                │
  │                      Booking                        │
  │                      - Booking Manager              │
  │                        tab: READY_FOR_OPS           │
  │                      - Verify payment               │
  │                      - Check itinerary              │
  │                           │                        │
  │                           ▼                        │
  │                    [6] Assign to DMC                │
  │                      Partner (Operator)             │
  │                      - Select operator              │
  │                      - Set service scope            │
  │                      - Privacy controls             │
  │                      - Notify operator              │
  │                           │                        │
  │                           ├────── Assignment ──────▶│
  │                           │                        ▼
  │                           │               [7] Operator Reviews
  │                           │                 Booking
  │                           │                 - See assigned scope
  │                           │                 - CANNOT see agent
  │                           │                   margin or customer
  │                           │                   contact details
  │                           │                 - Accept or Decline
  │                           │                        │
  │                           │◀──── Accept/Decline ───┤
  │                           ▼                        │
  │                    [8] Service Execution            │
  │                      - If ACCEPTED:                 │
  │                        Status → IN_PROGRESS         │
  │                      - If DECLINED:                 │
  │                        Re-assign to another operator│
  │                           │                        ▼
  │                           │               [9] Operator Provides
  │                           │                 Services
  │                           │                 - Hotel check-in
  │                           │                 - Airport transfers
  │                           │                 - Sightseeing
  │                           │                 - Updates status
  │                           │                        │
  │                           │◀──── Completion ───────┤
  │                           ▼                        │
  │                    [10] Admin Marks COMPLETED        │
  │                       - Final payment settled       │
  │                       - Supplier vouchers issued    │
  │                       - Revenue recorded            │
  │                           │                        │
  ◀─────── Confirmation ──────┤                        │
  ▼                           │                        │
[11] P&L Report                │                        │
  - Agent sees profit          │                        │
  - GST invoice available      │                        │
  - Download Tally export      │                        │
```

---

## 3. ITINERARY BUILDER — 7-Step Wizard

The agent itinerary builder (`/agent/tour-wizard`) has 7 steps:

### Step 1: Destination & Nights
- Select cities
- Set number of nights per city
- Multi-city support with route calculation

### Step 2: Travel Dates
- Select start date
- Auto-calculate end date based on nights

### Step 3: Travellers
- Adults, Children count
- Room configuration

### Step 4: Hotel Selection
- Auto-suggest hotels by category (Budget/Standard/Deluxe/Luxury)
- Per-night pricing
- Room type selection

### Step 5: Vehicle / Transport
- Select vehicle type per city
- Distance-based pricing
- Inter-city transfer cost

### Step 6: Sightseeing
- AI-generated day-wise sightseeing
- Add/remove activities per day
- Per-person ticket pricing

### Step 7: Day-wise Itinerary (Review)
- Review complete day-wise plan
- Add custom services (activities/transfers) per day
- View images + descriptions
- Generate PDF / Excel

---

## 4. PRICING ENGINE

```
Final Price = Hotel Cost + Vehicle Cost + Sightseeing Cost + Add-on Services
            + Guide Fees + Markup + Service Charge

GST Calculation:
  - Tour packages: 5% GST (no ITC)
  - Hotels standalone: 12-18% GST based on room rate
  - Flights: Exempt

Per Person = (Final Price) / (Adults + Children × 0.7)
```

---

## 5. DMC BOOKING WORKFLOW (Detailed)

See [DMC_BOOKING_WORKFLOW.md](./DMC_BOOKING_WORKFLOW.md) for the detailed DMC operator flow.

---

## 6. ADMIN INVENTORY SETUP SEQUENCE

Before agents can use the system, admins must set up:

```
1. Destinations      → /admin/destinations
2. Hotels            → /admin/hotels
3. Vehicles          → /admin/vehicles
4. Sightseeing       → /admin/sightseeing  (use "Seed India Data")
5. Transfers         → /admin/transfers    (use "Seed India Data")
6. Pricing Rules     → /admin/pricing-rules
7. System Templates  → /admin/system-templates
```

---

## 7. QUICK QUOTE FLOW

For rapid quotes (under 5 minutes):
1. Agent opens `/agent/quick-quote`
2. Enters: Destination, Dates, Pax count, Budget
3. AI (Gemini) generates itinerary suggestion
4. System auto-calculates pricing
5. PDF generated and shared with customer
6. Can convert to full booking later

---

## 8. GST & BILLING FLOW

```
Agent creates quote → GST calculated automatically (5% on tour packages)
Customer pays       → Razorpay payment gateway
Receipt generated   → GST invoice with DMC company details
Tally export        → Admin downloads for accounting
GST Dashboard       → /admin/gst-dashboard for GST filing data
```

---

## 9. KEY STATUS FLOWS

### Quote Status:
`DRAFT` → `SENT` → `APPROVED` → `CONVERTED` → `CANCELLED`

### Booking Status:
`CONFIRMED` → `ADVANCE_PAID` → `ASSIGNED` → `IN_PROGRESS` → `COMPLETED`
                                          ↘ `DECLINED` → re-assign

### Operator Status:
`PENDING` → `ACCEPTED` | `DECLINED`

### Payment Status:
`UNPAID` → `ADVANCE_PAID` → `PARTIALLY_PAID` → `PAID_IN_FULL`

---

## 10. NOTIFICATION SYSTEM

| Trigger | Recipients | Channel |
|---------|-----------|---------|
| New booking confirmed | Admin + Staff | Email + In-app |
| Payment received | Admin + Agent | Email |
| Operator assigned | Operator | Email |
| Operator accepts/declines | Admin + Staff | In-app |
| Payment reminder | Agent | Email + WhatsApp |
| Booking completed | Agent | Email |

---

## 11. REPORTS & EXPORTS

| Report | Location | Format |
|--------|---------|--------|
| P&L Report | `/admin/pl-reports` | Detailed P&L |
| GST Report | `/admin/gst-dashboard` | GST summary by period |
| Ledger Export | `/admin/financial-ledger` | Excel |
| Tally Export | `/admin/accounting-export` | Tally XML |
| Audit Logs | `/admin/audit-logs` | Activity timeline |

---

*Last updated: March 2026*
