# DMC Booking Workflow — Operator Assignment & Privacy Wall

## Overview

When an agent books a tour, the admin/staff assigns it to a DMC (Destination Management Company) partner / Operator. The system maintains a **privacy wall** between the agent's pricing and customer details from the operator.

---

## PRIVACY WALL — What Operators CAN and CANNOT See

### ✅ Operators CAN See:
- Tour dates (check-in / check-out)
- Number of guests (adults + children)
- Hotel name & category
- Destination cities and route
- Services required (transfers, activities, sightseeing)
- Special requirements / notes from admin
- Their own assigned service scope
- Service confirmation status

### ❌ Operators CANNOT See:
- Agent's selling price or margin
- Customer's name, email, phone number
- Payment amounts collected from customer
- Quote ID or agent commission structure
- Other operators on the same booking
- Admin's internal pricing or cost breakdowns

---

## STEP-BY-STEP: Admin Assigns Operator

### 1. Booking Appears in "Ready for Ops" Tab
```
BookingManager → Tab: READY_FOR_OPS
Criteria:
  - Payment Status: ADVANCE_PAID | PAID_IN_FULL | PARTIALLY_PAID
  - Operator: Not yet assigned (or previously Declined)
  - Status: Not CANCELLED / REJECTED
```

### 2. Admin Opens "Assign Operator" Modal
- Click the "Assign Operator" button on a booking
- `AssignOperatorModal` component opens
- Admin selects:
  - Which operator to assign
  - Which specific services to hand over (hotels, transfers, activities)
  - Special instructions for the operator
  - Internal service cost (hidden from agent)
  - Commission amount for operator

### 3. Assignment Saved
```typescript
bookingOperatorService.assignOperator(
  bookingId,
  operatorId,
  operatorName,
  {
    serviceScope: string[],       // What services operator handles
    internalNotes: string,        // Hidden from agent
    operatorCost: number,         // Cost to DMC (hidden from agent)
    assignedBy: userId
  },
  adminUser
)
```

Firestore update:
```
bookings/{bookingId}:
  operatorId: "operator_uid"
  operatorName: "Rajasthan Tours Pvt Ltd"
  operatorStatus: "PENDING"
  operatorAssignedAt: timestamp
  operatorServiceScope: ["hotels", "transfers"]
  operatorInternalNotes: "Pickup from T3, client has 3 bags"
  status: "ASSIGNED"
```

### 4. Operator Notified
- Email sent via Firebase Cloud Functions
- In-app notification in operator dashboard
- Booking appears in operator's `/operator` dashboard

---

## STEP-BY-STEP: Operator Reviews & Accepts

### 1. Operator Dashboard Shows Assignment
```
/operator/bookings → Status: PENDING_ACCEPTANCE
```

Operator sees:
```
┌─────────────────────────────────────────┐
│  BOOKING ASSIGNMENT                      │
│  Dates: 15 Mar - 20 Mar 2026            │
│  Pax: 4 Adults, 1 Child                 │
│  Destination: Jaipur → Agra → Delhi     │
│  Services: Airport Arrival (Delhi T3)   │
│            3 Nights Jaipur Hotel        │
│            2 Nights Agra Hotel          │
│            Taj Mahal Entry + Guide      │
│            Departure Transfer           │
│  Special Notes: Client speaks Hindi     │
│  Your Service Fee: ₹18,500             │
│  ─────────────────────────────────────  │
│  [✓ ACCEPT]  [✗ DECLINE with reason]   │
└─────────────────────────────────────────┘

⚠️ NOT SHOWN to operator:
   Agent price, customer name/contact, booking reference
```

### 2. Operator Accepts
```
operatorStatus: "ACCEPTED"
booking status → "IN_PROGRESS"
Admin + Staff notified via in-app notification
```

### 3. Operator Declines
```
operatorStatus: "DECLINED"
declineReason: "No hotel availability on those dates"
booking returns to READY_FOR_OPS tab
Admin can reassign to different operator
```

---

## OPERATOR SERVICE EXECUTION

Once accepted, the operator:

1. **Confirms Hotel Bookings** — Updates operator portal with hotel confirmation numbers
2. **Arranges Transfers** — Assigns drivers, confirms vehicle details
3. **Books Activities** — Confirms sightseeing entries and guides
4. **Updates Status** — Marks each service as confirmed/completed
5. **Uploads Vouchers** — Uploads supplier vouchers to the system
6. **Marks Tour Complete** — After last service delivered

---

## DATA ISOLATION ARCHITECTURE

```
Firestore Security Rules:
──────────────────────────────────────────
// Operators can read bookings assigned to them
// but only specific fields (privacy wall)
allow read: if request.auth.uid == resource.data.operatorId
            && !('agentMargin' in request.resource.data)
            && !('customerPhone' in request.resource.data)
            && !('customerEmail' in request.resource.data)
            && !('agentPrice' in request.resource.data);

// Agents can only see their own bookings
allow read: if request.auth.uid == resource.data.agentId;

// Admin/Staff see everything
allow read: if hasRole(['ADMIN', 'STAFF']);
```

The `bookingOperatorService` layer enforces this at the application level:
- Strips sensitive fields before sending data to operator's API calls
- Maintains separate `operatorView` document per booking
- Audit logs all access attempts

---

## MULTI-OPERATOR BOOKINGS

A single booking can be split across multiple operators (e.g., different operators for different cities):

```
Booking: Golden Triangle Tour (Delhi → Agra → Jaipur)
  │
  ├── Operator 1: Delhi Transfers + Arrival/Departure
  │     operatorId: "op_delhi_tours"
  │     scope: ["arrival_transfer", "departure_transfer"]
  │
  ├── Operator 2: Agra Hotel + Taj Mahal
  │     operatorId: "op_agra_heritage"
  │     scope: ["agra_hotel", "taj_mahal_tour"]
  │
  └── Operator 3: Jaipur Package
        operatorId: "op_jaipur_royal"
        scope: ["jaipur_hotel", "amber_fort", "city_palace"]
```

Each operator sees only their scope. None see each other's assignment.

---

## BOOKING STATUS LIFECYCLE

```
CONFIRMED
    │
    ▼ (payment received)
ADVANCE_PAID  ────────────────────────────────┐
    │                                         │
    ▼ (admin assigns operator)                │
ASSIGNED                                      │
    │                                         │
    ▼ (operator accepts)                      │
IN_PROGRESS                                   │
    │                                         │
    ▼ (services delivered)                    │
COMPLETED                                     │
    │                                         │
    └── Final payment cleared                 │
        Revenue recorded                      │
        Agent P&L updated                     │
                                              │
    ← ─ ─ DECLINED ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┘
         (back to ADVANCE_PAID, re-assign)
```

---

## KEY SERVICES & FILES

| Feature | File |
|---------|------|
| Booking management UI | `pages/admin/BookingManager.tsx` |
| Assign operator modal | `components/booking/AssignOperatorModal.tsx` |
| Operator assignment service | `services/bookingOperatorService.ts` |
| Booking CRUD | `services/bookingService.ts` |
| Operator dashboard | `pages/operator/` |
| Privacy wall types | `types.ts → Booking interface` |

---

## SUPPLIER VOUCHER SYSTEM

After tour completion:
1. Admin generates **Supplier Vouchers** for each operator/service
2. Voucher includes: service details, dates, guest count, agreed rate
3. Operator submits their invoice against the voucher
4. Admin approves payment
5. Transaction recorded in Financial Ledger

---

*Last updated: March 2026*
