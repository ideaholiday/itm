# Complete Flight Booking Flow - Frontend & Backend Prompt

## Overview
This document details the complete flight booking flow for agents booking flights via TBO API. The system supports two payment methods:
1. **Wallet Payment** - Deduct from agent's wallet balance
2. **Razorpay Payment Gateway** - Online payment via credit/debit card, UPI, etc.

---

## 1. USER ROLES & PERMISSIONS

### Agent (Customer)
- Can search, select, and book flights
- Has wallet balance
- Can pay via wallet or Razorpay
- Can view booking history

### Admin (Backend)
- Manages agent wallet top-ups
- Processes payments
- Views all bookings
- Handles refunds

---

## 2. DATABASE SCHEMA

### 2.1 Flight Booking Document (Firestore)

```typescript
interface FlightBooking {
  // Booking Identifiers
  id: string;                           // Firestore document ID
  bookingRefNo: string;                // Unique booking reference (e.g., TBO_20260313_001)
  tboBookingId?: string;               // TBO API booking reference
  tboTicketId?: string;                // TBO ticket number

  // Flight Details
  searchId: string;                    // Reference to TBO search session
  selectedFlight: {
    flightId: string;
    airline: string;                   // e.g., "Indigo", "Air India"
    flightNumber: string;              // e.g., "6E-6346"
    departure: {
      airport: string;                 // e.g., "DEL"
      city: string;
      time: string;                    // ISO 8601 timestamp
    };
    arrival: {
      airport: string;                 // e.g., "BOM"
      city: string;
      time: string;                    // ISO 8601 timestamp
    };
    duration: number;                  // Duration in minutes
    stops: number;                     // 0 for non-stop, etc.
    aircraft: string;                  // e.g., "Boeing 737"
    cabinClass: 'ECONOMY' | 'PREMIUM' | 'BUSINESS' | 'FIRST';
  };

  // Passenger Information
  passengers: {
    title: string;                     // Mr/Ms/Mrs
    firstName: string;
    lastName: string;
    type: 'ADULT' | 'CHILD' | 'INFANT';
    dateOfBirth?: string;              // ISO 8601
    passportNumber?: string;
    email?: string;
    phone?: string;
  }[];

  // Pricing & Payment
  pricing: {
    baseFare: number;                  // Per person
    taxes: number;                     // Per person
    serviceFee: number;                // Per person (agent markup)
    totalPerPerson: number;
    totalPassengers: number;
    grandTotal: number;                // Total for all passengers
    currency: string;                  // INR
  };

  // Payment Details
  payment: {
    method: 'WALLET' | 'RAZORPAY';
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
    razorpayDetails?: {
      orderId: string;
      paymentId?: string;
      signature?: string;
      invoiceUrl?: string;
      refundId?: string;
      refundStatus?: 'PENDING' | 'PROCESSED' | 'FAILED';
    };
    walletDetails?: {
      walletBalanceBefore: number;
      walletBalanceAfter: number;
      deductedAmount: number;
    };
    paymentDate?: string;              // When payment was completed
    receiptNumber?: string;
  };

  // Booking Status
  status: 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'FAILED';
  createdAt: string;
  updatedAt: string;
  expiry?: string;                     // Hold expiry time from TBO

  // Agent Information
  agentId: string;
  agentEmail: string;
  agentName: string;
  agentPhone?: string;

  // Cancellation (if applicable)
  cancellation?: {
    requestedAt: string;
    requestedBy: string;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    refundAmount?: number;
    refundMethod?: 'WALLET' | 'RAZORPAY';
    processedAt?: string;
  };

  // Notes & Comments
  internalNotes?: string;
  agentNotes?: string;
}
```

### 2.2 Agent Wallet Document (Firestore)

```typescript
interface AgentWallet {
  id: string;
  agentId: string;
  agentName: string;
  agentEmail: string;

  // Balance Management
  currentBalance: number;              // Available wallet balance
  totalTopUp: number;                  // Cumulative top-ups
  totalUsed: number;                   // Cumulative usage
  totalRefunded: number;               // Cumulative refunds

  // Transactions
  transactions: {
    id: string;
    type: 'TOP_UP' | 'USAGE' | 'REFUND' | 'ADJUSTMENT';
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    reference?: string;                // Booking ID, Razorpay order ID, etc.
    description: string;
    timestamp: string;
    processedBy?: string;              // Admin ID who processed
  }[];

  // Top-up History
  topUpRequests?: {
    id: string;
    amount: number;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
    requestedAt: string;
    approvedAt?: string;
    approvedBy?: string;
    rejectionReason?: string;
    paymentMethod?: 'BANK_TRANSFER' | 'RAZORPAY' | 'CHECK' | 'CASH';
  }[];

  createdAt: string;
  updatedAt: string;
}
```

### 2.3 Razorpay Order Document (Firestore)

```typescript
interface RazorpayFlightOrder {
  id: string;
  orderId: string;                    // Razorpay order ID
  amount: number;                     // In paise (multiply amount by 100)
  currency: string;                   // INR
  receipt: string;                    // Unique receipt ID
  status: 'CREATED' | 'PAID' | 'EXPIRED' | 'FAILED';

  // Link to Flight Booking
  flightBookingId: string;
  agentId: string;

  // Payment Details
  paymentDetails?: {
    paymentId?: string;
    signature?: string;
    method?: string;                  // card, netbanking, upi, etc.
    vpa?: string;                     // For UPI
    email?: string;
    contact?: string;
    cardDetails?: {
      cardId?: string;
      cardNetwork?: string;
      cardType?: string;
    };
  };

  // Timestamps
  createdAt: string;
  paidAt?: string;
  expiredAt?: string;

  // Notes
  notes?: {
    agentName: string;
    flightInfo: string;
    bookingRef: string;
  };
}
```

---

## 3. FRONTEND FLOW

### 3.1 Flight Selection Page
**Route:** `/agent/flights/booking`

**Components:**
- Flight selection summary (read-only from previous page)
- Passenger details form
- Baggage & add-ons selection
- Insurance option

**State Management:**
```typescript
const [selectedFlight, setSelectedFlight] = useState(flight);
const [passengers, setPassengers] = useState([]);
const [addOns, setAddOns] = useState({
  baggage: [],
  insurance: false,
  mealPreference: 'standard'
});
const [pricingBreakdown, setPricingBreakdown] = useState(null);
const [loadingPrice, setLoadingPrice] = useState(false);
```

**Key Actions:**
1. Display flight details (from flight search results)
2. Fetch pricing with TBO API (baseFare, taxes, serviceFee)
3. Allow passenger info entry
4. Show price breakdown

### 3.2 Payment Page
**Route:** `/agent/flights/payment`

**Display:**
- Booking summary (flight + passengers)
- Price breakdown (Base Fare → Taxes → Service Fee → Grand Total)
- Agent's wallet balance
- Payment method selection

**Components:**
```tsx
// FlightPaymentPage.tsx

interface FlightPaymentPageProps {
  bookingData: FlightBookingData;
  walletBalance: number;
  agentId: string;
}

const FlightPaymentPage: React.FC<FlightPaymentPageProps> = ({ 
  bookingData, 
  walletBalance, 
  agentId 
}) => {
  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'RAZORPAY'>('WALLET');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSufficientWallet = walletBalance >= bookingData.pricing.grandTotal;

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      if (paymentMethod === 'WALLET') {
        await handleWalletPayment();
      } else {
        await handleRazorpayPayment();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="booking-payment-container">
      {/* Booking Summary */}
      <BookingSummary booking={bookingData} />

      {/* Price Breakdown */}
      <PriceBreakdown pricing={bookingData.pricing} />

      {/* Payment Method Selection */}
      <div className="payment-methods">
        <h3>Select Payment Method</h3>

        {/* Wallet Option */}
        <PaymentOptionCard
          selected={paymentMethod === 'WALLET'}
          onClick={() => setPaymentMethod('WALLET')}
          title="Wallet Payment"
          description={`Available Balance: ₹${walletBalance}`}
          disabled={!isSufficientWallet}
          disabledReason={
            !isSufficientWallet 
              ? `Insufficient balance. Need ₹${bookingData.pricing.grandTotal - walletBalance} more` 
              : null
          }
        />

        {/* Razorpay Option */}
        <PaymentOptionCard
          selected={paymentMethod === 'RAZORPAY'}
          onClick={() => setPaymentMethod('RAZORPAY')}
          title="Online Payment"
          description="Pay with Credit Card, Debit Card, UPI, or Net Banking"
          disabled={false}
        />
      </div>

      {/* Additional Info */}
      {paymentMethod === 'WALLET' && (
        <WalletInfo
          currentBalance={walletBalance}
          deductAmount={bookingData.pricing.grandTotal}
          balanceAfter={walletBalance - bookingData.pricing.grandTotal}
        />
      )}

      {paymentMethod === 'RAZORPAY' && (
        <RazorpayInfo />
      )}

      {error && (
        <ErrorAlert message={error} onDismiss={() => setError(null)} />
      )}

      {/* Action Buttons */}
      <div className="action-buttons">
        <Button
          variant="secondary"
          onClick={() => navigate('/agent/flights/booking')}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={loading}
          disabled={loading || (!isSufficientWallet && paymentMethod === 'WALLET')}
          onClick={handlePayment}
        >
          {paymentMethod === 'WALLET' 
            ? 'Pay from Wallet' 
            : 'Proceed to Payment'}
        </Button>
      </div>
    </div>
  );
};
```

---

## 4. BACKEND API ENDPOINTS

### 4.1 Create Flight Booking (Initial)
**Endpoint:** `POST /api/v1/flights/booking/create`

**Request:**
```json
{
  "agentId": "agent_123",
  "searchId": "search_abc",
  "selectedFlightId": "flight_xyz",
  "passengers": [
    {
      "title": "Mr",
      "firstName": "John",
      "lastName": "Doe",
      "type": "ADULT",
      "dateOfBirth": "1990-01-15",
      "passportNumber": "A12345678",
      "email": "john@example.com",
      "phone": "+91-9876543210"
    }
  ],
  "addOns": {
    "baggage": ["2pc_extra_baggage"],
    "insurance": true,
    "mealPreference": "vegetarian"
  }
}
```

**Response:**
```json
{
  "success": true,
  "booking": {
    "id": "booking_12345",
    "bookingRefNo": "TBO_20260313_001",
    "status": "DRAFT",
    "pricing": {
      "baseFare": 5000,
      "taxes": 900,
      "serviceFee": 500,
      "totalPerPerson": 6400,
      "totalPassengers": 1,
      "grandTotal": 6400,
      "currency": "INR"
    },
    "payment": {
      "status": "PENDING"
    },
    "createdAt": "2026-03-13T10:00:00Z"
  }
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/booking/create
async function createFlightBooking(req, res) {
  const { agentId, searchId, selectedFlightId, passengers, addOns } = req.body;

  try {
    // 1. Validate agent
    const agent = await db.collection('users').doc(agentId).get();
    if (!agent.exists) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    // 2. Fetch selected flight details from TBO cache/session
    const flightResult = await getFlightDetails(searchId, selectedFlightId);
    
    // 3. Fetch pricing from TBO API
    const pricing = await fetchFlightPricing({
      flightId: selectedFlightId,
      passengers: passengers,
      addOns: addOns
    });

    // 4. Add service fee (agent markup)
    const serviceFee = pricing.baseFare * 0.1; // 10% markup
    const grandTotal = pricing.baseFare + pricing.taxes + serviceFee;

    // 5. Create booking document
    const bookingRef = db.collection('flight_bookings').doc();
    await bookingRef.set({
      id: bookingRef.id,
      bookingRefNo: generateBookingRef(),
      searchId: searchId,
      selectedFlight: flightResult,
      passengers: passengers,
      pricing: {
        baseFare: pricing.baseFare,
        taxes: pricing.taxes,
        serviceFee: serviceFee,
        totalPerPerson: pricing.baseFare + pricing.taxes + serviceFee,
        totalPassengers: passengers.length,
        grandTotal: grandTotal * passengers.length,
        currency: 'INR'
      },
      payment: {
        method: null,
        status: 'PENDING'
      },
      status: 'DRAFT',
      agentId: agentId,
      agentEmail: agent.data().email,
      agentName: agent.data().name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    res.json({
      success: true,
      booking: (await bookingRef.get()).data()
    });

  } catch (error) {
    console.error('Error creating flight booking:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

### 4.2 Wallet Payment Endpoint
**Endpoint:** `POST /api/v1/flights/payment/wallet`

**Request:**
```json
{
  "agentId": "agent_123",
  "bookingId": "booking_12345",
  "amount": 6400
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "booking": {
    "id": "booking_12345",
    "status": "CONFIRMED",
    "tboBookingId": "TBO_20260313_001",
    "payment": {
      "method": "WALLET",
      "status": "COMPLETED",
      "paymentDate": "2026-03-13T10:15:00Z",
      "walletDetails": {
        "walletBalanceBefore": 15000,
        "deductedAmount": 6400,
        "walletBalanceAfter": 8600
      }
    }
  },
  "walletBalance": 8600
}
```

**Response (Error - Insufficient Balance):**
```json
{
  "success": false,
  "error": "Insufficient wallet balance",
  "details": {
    "requiredAmount": 6400,
    "availableBalance": 5000,
    "shortfall": 1400
  }
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/payment/wallet
async function walletPayment(req, res) {
  const { agentId, bookingId, amount } = req.body;
  const db = admin.firestore();

  try {
    // 1. Get agent's wallet
    const walletDoc = await db.collection('agent_wallets').doc(agentId).get();
    if (!walletDoc.exists) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const wallet = walletDoc.data();
    const currentBalance = wallet.currentBalance;

    // 2. Check sufficient balance
    if (currentBalance < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient wallet balance',
        details: {
          requiredAmount: amount,
          availableBalance: currentBalance,
          shortfall: amount - currentBalance
        }
      });
    }

    // 3. Get booking details
    const bookingDoc = await db.collection('flight_bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // 4. Make TBO booking with payment confirmation
    const tboBookingResponse = await makeBookingWithTBO({
      flightDetails: bookingDoc.data().selectedFlight,
      passengers: bookingDoc.data().passengers,
      paymentStatus: 'CONFIRMED'
    });

    // 5. Deduct from wallet
    const newBalance = currentBalance - amount;
    const transactionId = generateTransactionId();

    await db.collection('agent_wallets').doc(agentId).update({
      currentBalance: newBalance,
      totalUsed: wallet.totalUsed + amount,
      transactions: admin.firestore.FieldValue.arrayUnion({
        id: transactionId,
        type: 'USAGE',
        amount: amount,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        reference: bookingId,
        description: `Flight booking - ${tboBookingResponse.ticketNumber}`,
        timestamp: new Date().toISOString(),
        processedBy: 'SYSTEM'
      })
    });

    // 6. Update booking status
    await db.collection('flight_bookings').doc(bookingId).update({
      status: 'CONFIRMED',
      tboBookingId: tboBookingResponse.bookingId,
      tboTicketId: tboBookingResponse.ticketNumber,
      'payment.method': 'WALLET',
      'payment.status': 'COMPLETED',
      'payment.paymentDate': new Date().toISOString(),
      'payment.walletDetails': {
        walletBalanceBefore: currentBalance,
        deductedAmount: amount,
        walletBalanceAfter: newBalance
      },
      updatedAt: new Date().toISOString()
    });

    // 7. Send confirmation email
    await sendBookingConfirmationEmail(agentId, bookingId, tboBookingResponse.ticketNumber);

    res.json({
      success: true,
      message: 'Payment processed successfully',
      booking: (await bookingDoc.get()).data(),
      walletBalance: newBalance
    });

  } catch (error) {
    console.error('Wallet payment error:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

### 4.3 Razorpay Order Creation Endpoint
**Endpoint:** `POST /api/v1/flights/payment/razorpay/create-order`

**Request:**
```json
{
  "agentId": "agent_123",
  "bookingId": "booking_12345",
  "amount": 6400
}
```

**Response:**
```json
{
  "success": true,
  "razorpayOrder": {
    "id": "order_abc123xyz",
    "entity": "order",
    "amount": 640000,
    "amount_paid": 0,
    "amount_due": 640000,
    "currency": "INR",
    "receipt": "TBO_20260313_001",
    "status": "created",
    "attempts": 0,
    "notes": {
      "agentName": "John's Travel",
      "flightInfo": "DEL-BOM 20260313",
      "bookingRef": "TBO_20260313_001"
    },
    "created_at": 1678704600
  },
  "keyId": "your_razorpay_key_id"
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/payment/razorpay/create-order
async function createRazorpayOrder(req, res) {
  const { agentId, bookingId, amount } = req.body;
  const db = admin.firestore();

  try {
    // 1. Get booking details
    const bookingDoc = await db.collection('flight_bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = bookingDoc.data();
    const agent = await db.collection('users').doc(agentId).get();

    // 2. Create Razorpay order
    const razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    const razorpayOrder = await razorpayInstance.orders.create({
      amount: Math.round(amount * 100), // Convert to paise
      currency: 'INR',
      receipt: booking.bookingRefNo,
      payment_capture: 1, // Auto-capture payment
      notes: {
        agentName: agent.data().name,
        flightInfo: `${booking.selectedFlight.departure.airport}-${booking.selectedFlight.arrival.airport}`,
        bookingRef: booking.bookingRefNo,
        agentId: agentId
      }
    });

    // 3. Store Razorpay order in Firestore
    const razorpayOrderRef = db.collection('razorpay_orders').doc();
    await razorpayOrderRef.set({
      id: razorpayOrderRef.id,
      orderId: razorpayOrder.id,
      flightBookingId: bookingId,
      agentId: agentId,
      amount: amount,
      currency: 'INR',
      status: 'CREATED',
      receipt: booking.bookingRefNo,
      notes: razorpayOrder.notes,
      createdAt: new Date().toISOString()
    });

    // 4. Update booking with Razorpay order reference
    await db.collection('flight_bookings').doc(bookingId).update({
      'payment.razorpayDetails.orderId': razorpayOrder.id
    });

    res.json({
      success: true,
      razorpayOrder: razorpayOrder,
      keyId: process.env.RAZORPAY_KEY_ID
    });

  } catch (error) {
    console.error('Razorpay order creation error:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

### 4.4 Razorpay Payment Verification Endpoint
**Endpoint:** `POST /api/v1/flights/payment/razorpay/verify`

**Request:**
```json
{
  "agentId": "agent_123",
  "bookingId": "booking_12345",
  "razorpay_payment_id": "pay_abc123",
  "razorpay_order_id": "order_abc123",
  "razorpay_signature": "xxxxx"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Payment verified successfully",
  "booking": {
    "id": "booking_12345",
    "status": "CONFIRMED",
    "tboBookingId": "TBO_20260313_001",
    "payment": {
      "method": "RAZORPAY",
      "status": "COMPLETED",
      "paymentDate": "2026-03-13T10:20:00Z",
      "razorpayDetails": {
        "orderId": "order_abc123",
        "paymentId": "pay_abc123",
        "signature": "xxxxx",
        "invoiceUrl": "https://invoices.razorpay.com/..."
      }
    }
  }
}
```

**Response (Error - Signature Mismatch):**
```json
{
  "success": false,
  "error": "Payment verification failed",
  "details": "Signature mismatch"
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/payment/razorpay/verify
async function verifyRazorpayPayment(req, res) {
  const { agentId, bookingId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
  const db = admin.firestore();

  try {
    // 1. Verify signature
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    hmac.update(razorpay_order_id + '|' + razorpay_payment_id);
    const expectedSignature = hmac.digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: 'Payment verification failed',
        details: 'Signature mismatch'
      });
    }

    // 2. Get booking details
    const bookingDoc = await db.collection('flight_bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = bookingDoc.data();

    // 3. Make TBO booking with payment confirmation
    const tboBookingResponse = await makeBookingWithTBO({
      flightDetails: booking.selectedFlight,
      passengers: booking.passengers,
      paymentStatus: 'CONFIRMED'
    });

    // 4. Update Razorpay order document
    await db.collection('razorpay_orders')
      .where('orderId', '==', razorpay_order_id)
      .limit(1)
      .get()
      .then(snapshot => {
        snapshot.forEach(doc => {
          doc.ref.update({
            status: 'PAID',
            'paymentDetails.paymentId': razorpay_payment_id,
            'paymentDetails.signature': razorpay_signature,
            paidAt: new Date().toISOString()
          });
        });
      });

    // 5. Update booking status
    await db.collection('flight_bookings').doc(bookingId).update({
      status: 'CONFIRMED',
      tboBookingId: tboBookingResponse.bookingId,
      tboTicketId: tboBookingResponse.ticketNumber,
      'payment.method': 'RAZORPAY',
      'payment.status': 'COMPLETED',
      'payment.paymentDate': new Date().toISOString(),
      'payment.razorpayDetails': {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        invoiceUrl: await generateRazorpayInvoice(razorpay_payment_id)
      },
      'payment.receiptNumber': tboBookingResponse.ticketNumber,
      updatedAt: new Date().toISOString()
    });

    // 6. Send confirmation email
    await sendBookingConfirmationEmail(agentId, bookingId, tboBookingResponse.ticketNumber);

    // 7. Return success response
    res.json({
      success: true,
      message: 'Payment verified successfully',
      booking: (await bookingDoc.get()).data()
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

### 4.5 Fetch Booking Details
**Endpoint:** `GET /api/v1/flights/booking/:bookingId`

**Response:**
```json
{
  "success": true,
  "booking": {
    "id": "booking_12345",
    "bookingRefNo": "TBO_20260313_001",
    "status": "CONFIRMED",
    "selectedFlight": { ... },
    "passengers": [ ... ],
    "pricing": { ... },
    "payment": {
      "method": "WALLET",
      "status": "COMPLETED",
      "paymentDate": "2026-03-13T10:15:00Z"
    },
    "tboTicketId": "TBO123456789"
  }
}
```

---

### 4.6 Cancel Booking & Refund
**Endpoint:** `POST /api/v1/flights/booking/:bookingId/cancel`

**Request:**
```json
{
  "reason": "Flight was cancelled",
  "refundMethod": "WALLET"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "refund": {
    "amount": 6400,
    "method": "WALLET",
    "status": "PROCESSED",
    "transactionId": "refund_xyz123"
  },
  "booking": {
    "status": "CANCELLED",
    "cancellation": {
      "requestedAt": "2026-03-13T11:00:00Z",
      "reason": "Flight was cancelled",
      "status": "APPROVED",
      "refundAmount": 6400,
      "refundMethod": "WALLET",
      "processedAt": "2026-03-13T11:05:00Z"
    }
  }
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/booking/:bookingId/cancel
async function cancelFlightBooking(req, res) {
  const { bookingId } = req.params;
  const { reason, refundMethod } = req.body;
  const db = admin.firestore();

  try {
    // 1. Get booking details
    const bookingDoc = await db.collection('flight_bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = bookingDoc.data();
    const { agentId, payment, pricing } = booking;

    // 2. Check cancellation policy
    // (Get cancellation rules from TBO API based on flight)
    const cancellationPolicy = await fetchTBOCancellationPolicy(booking.selectedFlight);
    const refundAmount = calculateRefund(pricing.grandTotal, cancellationPolicy);

    // 3. Process refund based on method
    if (refundMethod === 'WALLET') {
      // Refund to wallet
      const walletDoc = await db.collection('agent_wallets').doc(agentId).get();
      const wallet = walletDoc.data();

      await db.collection('agent_wallets').doc(agentId).update({
        currentBalance: wallet.currentBalance + refundAmount,
        totalRefunded: wallet.totalRefunded + refundAmount,
        transactions: admin.firestore.FieldValue.arrayUnion({
          id: generateTransactionId(),
          type: 'REFUND',
          amount: refundAmount,
          balanceBefore: wallet.currentBalance,
          balanceAfter: wallet.currentBalance + refundAmount,
          reference: bookingId,
          description: `Flight cancellation refund - ${booking.bookingRefNo}`,
          timestamp: new Date().toISOString(),
          processedBy: 'SYSTEM'
        })
      });
    } else if (refundMethod === 'RAZORPAY') {
      // Process refund to Razorpay payment method
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
      });

      const refund = await razorpay.payments.refund(payment.razorpayDetails.paymentId, {
        amount: Math.round(refundAmount * 100),
        notes: {
          bookingRef: booking.bookingRefNo,
          reason: reason
        }
      });

      await db.collection('razorpay_orders')
        .where('flightBookingId', '==', bookingId)
        .limit(1)
        .get()
        .then(snapshot => {
          snapshot.forEach(doc => {
            doc.ref.update({
              'paymentDetails.refundId': refund.id,
              'paymentDetails.refundStatus': 'PROCESSED'
            });
          });
        });
    }

    // 4. Call TBO API to cancel flight booking
    await cancelTBOBooking(booking.tboBookingId);

    // 5. Update booking status
    await db.collection('flight_bookings').doc(bookingId).update({
      status: 'CANCELLED',
      cancellation: {
        requestedAt: new Date().toISOString(),
        requestedBy: agentId,
        reason: reason,
        status: 'APPROVED',
        refundAmount: refundAmount,
        refundMethod: refundMethod,
        processedAt: new Date().toISOString()
      },
      updatedAt: new Date().toISOString()
    });

    // 6. Send cancellation confirmation email
    await sendCancellationConfirmationEmail(agentId, bookingId, refundAmount);

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      refund: {
        amount: refundAmount,
        method: refundMethod,
        status: 'PROCESSED'
      },
      booking: (await bookingDoc.get()).data()
    });

  } catch (error) {
    console.error('Cancellation error:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

## 5. FRONTEND PAYMENT INTEGRATION

### 5.1 Razorpay Integration Component

```tsx
// RazorpayPaymentModal.tsx
import RazorpayCheckout from 'razorpay-checkout-button';

interface RazorpayPaymentModalProps {
  booking: FlightBooking;
  agentId: string;
  onSuccess: (paymentData: any) => void;
  onError: (error: any) => void;
  onClose: () => void;
}

const RazorpayPaymentModal: React.FC<RazorpayPaymentModalProps> = ({
  booking,
  agentId,
  onSuccess,
  onError,
  onClose
}) => {
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    createRazorpayOrder();
  }, []);

  const createRazorpayOrder = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/flights/payment/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          bookingId: booking.id,
          amount: booking.pricing.grandTotal
        })
      });

      const data = await response.json();
      setOrderId(data.razorpayOrder.id);
      
      // Trigger Razorpay checkout
      openRazorpayCheckout(data);
    } catch (error) {
      onError(error);
    } finally {
      setLoading(false);
    }
  };

  const openRazorpayCheckout = (data: any) => {
    const options = {
      key: data.keyId,
      amount: booking.pricing.grandTotal * 100, // Paise
      currency: 'INR',
      name: 'Idea Holiday',
      description: `Flight Booking - ${booking.bookingRefNo}`,
      order_id: data.razorpayOrder.id,
      handler: async (response: any) => {
        try {
          // Verify payment on backend
          const verifyResponse = await fetch('/api/v1/flights/payment/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              agentId,
              bookingId: booking.id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const result = await verifyResponse.json();
          if (result.success) {
            onSuccess(result);
          } else {
            onError(new Error('Payment verification failed'));
          }
        } catch (error) {
          onError(error);
        }
      },
      prefill: {
        name: booking.agentName,
        email: booking.agentEmail,
        contact: booking.agentPhone
      },
      theme: {
        color: '#007AFF'
      }
    };

    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <Modal open={true} onClose={onClose} title="Online Payment">
      <div className="razorpay-payment-modal">
        <p>Proceeding to payment gateway...</p>
        {orderId && <p className="text-sm text-gray-500">Order ID: {orderId}</p>}
      </div>
    </Modal>
  );
};

export default RazorpayPaymentModal;
```

### 5.2 Payment Success Page Component

```tsx
// PaymentSuccessPage.tsx
interface PaymentSuccessPageProps {
  booking: FlightBooking;
}

const PaymentSuccessPage: React.FC<PaymentSuccessPageProps> = ({ booking }) => {
  return (
    <div className="payment-success-container">
      <SuccessIcon size={64} className="text-green-500 mb-4" />
      
      <h1 className="text-2xl font-bold mb-2">Booking Confirmed!</h1>
      <p className="text-gray-600 mb-6">Your flight has been successfully booked</p>

      {/* Booking Details */}
      <div className="booking-details card">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Booking Reference</p>
            <p className="font-semibold text-lg">{booking.bookingRefNo}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Ticket Number</p>
            <p className="font-semibold text-lg">{booking.tboTicketId}</p>
          </div>
        </div>

        <Divider />

        {/* Flight Details */}
        <div className="flight-details mt-4">
          <p className="font-semibold mb-3">Flight Details</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Departure</p>
              <p className="font-semibold">
                {booking.selectedFlight.departure.airport}
              </p>
              <p className="text-xs text-gray-600">
                {booking.selectedFlight.departure.time}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-2">
                {booking.selectedFlight.duration} mins
              </p>
              <FlightIcon />
            </div>
            <div>
              <p className="text-sm text-gray-500">Arrival</p>
              <p className="font-semibold">
                {booking.selectedFlight.arrival.airport}
              </p>
              <p className="text-xs text-gray-600">
                {booking.selectedFlight.arrival.time}
              </p>
            </div>
          </div>
        </div>

        {/* Price Summary */}
        <div className="price-summary mt-6 p-4 bg-gray-50 rounded">
          <div className="flex justify-between mb-2">
            <span>Base Fare:</span>
            <span>₹{booking.pricing.baseFare}</span>
          </div>
          <div className="flex justify-between mb-2">
            <span>Taxes & Fees:</span>
            <span>₹{booking.pricing.taxes}</span>
          </div>
          <div className="flex justify-between border-t pt-2">
            <span className="font-semibold">Total Amount:</span>
            <span className="font-semibold text-lg">₹{booking.pricing.grandTotal}</span>
          </div>
        </div>

        {/* Payment Method Info */}
        <div className="payment-info mt-4 p-4 bg-blue-50 rounded">
          <p className="text-sm text-gray-600 mb-2">Payment Method</p>
          <p className="font-semibold">
            {booking.payment.method === 'WALLET' ? 'Wallet Payment' : 'Razorpay'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Confirmed on {new Date(booking.payment.paymentDate).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons mt-6 flex gap-3">
        <Button
          variant="secondary"
          fullWidth
          onClick={() => downloadTicket(booking)}
        >
          Download Ticket
        </Button>
        <Button
          variant="primary"
          fullWidth
          onClick={() => navigate('/agent/dashboard')}
        >
          Back to Dashboard
        </Button>
      </div>

      {/* Important Notice */}
      <div className="notice mt-6 p-4 bg-amber-50 border border-amber-200 rounded">
        <p className="text-sm font-semibold mb-2">Important:</p>
        <ul className="text-xs text-gray-700 space-y-1">
          <li>✓ Check-in opens 24 hours before departure</li>
          <li>✓ Please arrive at airport 3 hours before domestic flight</li>
          <li>✓ Confirmation email has been sent to {booking.agentEmail}</li>
          <li>✓ Download and save your ticket</li>
        </ul>
      </div>
    </div>
  );
};
```

---

## 6. EMAIL NOTIFICATIONS

### 6.1 Booking Confirmation Email
**Trigger:** After successful payment

```html
Subject: Flight Booking Confirmed - {{bookingRefNo}}

Dear {{agentName}},

Your flight has been successfully booked!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BOOKING DETAILS
Booking Reference: {{bookingRefNo}}
Ticket Number: {{ticketNumber}}
Status: CONFIRMED

PASSENGER INFORMATION
{{#passengers}}
  {{title}} {{firstName}} {{lastName}} ({{type}})
{{/passengers}}

FLIGHT DETAILS
{{airline}} {{flightNumber}}
From: {{departureAirport}} ({{departureTime}})
To: {{arrivalAirport}} ({{arrivalTime}})
Duration: {{duration}}
Aircraft: {{aircraft}}

PRICE BREAKDOWN
Base Fare: ₹{{baseFare}}
Taxes & Fees: ₹{{taxes}}
Service Fee: ₹{{serviceFee}}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Amount: ₹{{grandTotal}}

PAYMENT INFORMATION
Payment Method: {{paymentMethod}}
Status: CONFIRMED
Payment Date: {{paymentDate}}

{{#if paymentMethod == 'WALLET'}}
Wallet Balance After: ₹{{walletBalanceAfter}}
{{/if}}

IMPORTANT REMINDERS
✓ Check-in opens 24 hours before departure
✓ Arrive at airport 3 hours before domestic flight
✓ Keep your ticket and identification handy
✓ Contact support for any changes

Need help? Contact our support team at support@ideaholiday.com

Best regards,
Idea Holiday Team
```

---

## 7. SECURITY CONSIDERATIONS

### 7.1 Wallet Payment Security
- ✅ Verify agent authentication before processing
- ✅ Validate wallet balance before deduction
- ✅ Log all wallet transactions
- ✅ Use Firestore transactions for atomic updates
- ✅ Implement rate limiting on payment endpoints

### 7.2 Razorpay Security
- ✅ Verify Razorpay signature on backend (never trust frontend)
- ✅ Store API keys in environment variables only
- ✅ Use HTTPS for all payment endpoints
- ✅ Implement CSRF protection
- ✅ Log all payment attempts
- ✅ Implement idempotency keys for duplicate prevention

### 7.3 Data Protection
- ✅ Encrypt sensitive data at rest (Firestore encryption)
- ✅ Never log full credit card details
- ✅ Use PCI-DSS compliant payment gateway
- ✅ Implement role-based access control
- ✅ Audit trail for all booking operations

---

## 8. ERROR HANDLING STRATEGY

### 8.1 Common Error Scenarios

**Insufficient Wallet Balance:**
```json
{
  "error": "insufficient_wallet_balance",
  "message": "Insufficient wallet balance for this transaction",
  "requiredAmount": 6400,
  "availableBalance": 5000,
  "shortfall": 1400,
  "action": "SUGGEST_TOP_UP"
}
```

**Razorpay Payment Failed:**
```json
{
  "error": "razorpay_payment_failed",
  "message": "Payment failed. Please try again or contact support.",
  "razorpayErrorCode": "BAD_REQUEST_ERROR",
  "action": "RETRY_OR_CONTACT_SUPPORT"
}
```

**TBO API Error:**
```json
{
  "error": "tbo_api_error",
  "message": "Unable to complete flight booking. Please try again.",
  "tboErrorCode": "SEAT_UNAVAILABLE",
  "action": "SELECT_ALTERNATIVE_FLIGHT"
}
```

---

## 9. TESTING SCENARIOS

### 9.1 Wallet Payment Testing
```
1. ✅ Successful wallet payment
   - Check wallet balance deduction
   - Verify booking confirmed
   - Check email sent

2. ✅ Insufficient balance
   - Attempt payment with < required balance
   - Verify error message
   - Verify booking NOT created

3. ✅ Concurrent payments
   - Test race condition handling
   - Verify no double-charging
```

### 9.2 Razorpay Payment Testing
```
Razorpay Test Cards:
- Success: 4111 1111 1111 1111
- Failure: 4000 0000 0000 0002
- OTP: 123456

1. ✅ Successful payment
2. ✅ Payment failure & retry
3. ✅ Signature verification
4. ✅ Refund processing
```

---

## 10. DEPLOYMENT CHECKLIST

- [ ] Razorpay API keys configured in environment
- [ ] Wallet payment service tested
- [ ] Email service configured (Nodemailer)
- [ ] Firebase functions deployed
- [ ] TBO API middleware accessible
- [ ] Firestore collections created with proper indexes
- [ ] Security rules configured for Firestore
- [ ] Error logging enabled (Cloud Logging)
- [ ] Payment success page ready
- [ ] Email templates reviewed
- [ ] Load testing completed
- [ ] Production domain SSL certificate installed
