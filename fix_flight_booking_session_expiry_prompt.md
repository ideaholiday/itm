# Fix Flight Booking Flow - Complete Session Management & Booking Experience

## Current Problems

### 🔴 Critical Issues

1. **Search Session Expired Error**
   - User selects flight on results page
   - Clicks "PROCEED TO BOOKING"
   - Gets error: "Search session expired"
   - User is stuck, cannot proceed
   - Must go back and search again

2. **Missing Flight Selection State Management**
   - Selected flight data not persisted after navigation
   - Session/cache expires between pages
   - No fallback or retry mechanism

3. **Price Information Lost**
   - Fare Summary shows ₹0 for all prices
   - Published Fare: ₹0
   - SSR Services: +₹0
   - Grand Total: ₹0
   - Price data not carried to booking page

4. **No Booking Progress Tracking**
   - "Step 1 - 2" indicators shown but unclear
   - User doesn't know where they are in the process
   - No clear "Back" navigation

5. **Incomplete Passenger Form**
   - Only shows: Title (Mr), First Name, Last Name, DOB
   - Missing: Passport Number, Email, Phone (required for ticket)
   - No validation feedback

---

## Root Cause Analysis

### Why Search Session Expires

**Current Flow Problem:**
```
User Search → Results Page
    ↓
    Flight selected (in-memory state)
    ↓
    Click "PROCEED TO BOOKING"
    ↓
    Navigate to /agent/flights/booking
    ↓
    Backend tries to fetch TBO session
    ↓
    TBO API session expired (typically 15-30 min)
    ↓
    ❌ Error: "Search session expired"
```

**Why This Happens:**
1. TBO API maintains server-side session for search results
2. Session has TTL (time-to-live) - usually 15-30 minutes
3. If user takes too long between selection and booking, session expires
4. No mechanism to refresh or hold session
5. Flight data not saved in user's Firestore immediately

---

## Solution Architecture

### 1. IMMEDIATE FIX: Persist Flight Selection to Firestore

**Create new Firestore collection: `flight_selections`**

```typescript
interface FlightSelection {
  id: string;                          // Auto-generated
  agentId: string;
  searchId: string;                    // TBO search session ID
  tboSessionData: {
    sessionId: string;
    createdAt: string;
    expiresAt: string;                 // When session expires
  };
  
  selectedFlight: {
    flightId: string;
    airline: string;
    flightNumber: string;
    departure: {
      airport: string;
      city: string;
      time: string;                    // ISO 8601
    };
    arrival: {
      airport: string;
      city: string;
      time: string;
    };
    duration: number;                  // minutes
    stops: number;
    aircraft: string;
    cabinClass: 'ECONOMY' | 'PREMIUM' | 'BUSINESS' | 'FIRST';
  };

  pricing: {
    baseFare: number;                  // Per person
    taxes: number;
    serviceFee: number;
    totalPerPerson: number;
    totalPassengers: number;
    grandTotal: number;
    currency: string;
  };

  passengers: {
    count: number;
    adults: number;
    children: number;
    infants: number;
  };

  // Expiry tracking
  createdAt: string;
  expiresAt: string;                   // Auto-delete after 1 hour
  status: 'ACTIVE' | 'EXPIRED' | 'CONVERTED_TO_BOOKING';

  // For recovery if needed
  searchFilters?: {
    origin: string;
    destination: string;
    departureDate: string;
    cabinClass: string;
  };
}
```

**Add TTL (Time-to-Live) to auto-delete expired selections:**
```typescript
// In Firestore, set document expiry
db.collection('flight_selections')
  .doc(selectionId)
  .set({
    ...data,
    expiresAt: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    )
  });

// Firestore will auto-delete after 1 hour if TTL policy is enabled
```

---

### 2. BACKEND: New API Endpoints

#### 2.1 Save Flight Selection
**Endpoint:** `POST /api/v1/flights/selection/save`

**Request:**
```json
{
  "agentId": "agent_123",
  "searchId": "search_abc_xyz",
  "selectedFlight": { ... },
  "pricing": { ... },
  "passengers": {
    "count": 1,
    "adults": 1,
    "children": 0,
    "infants": 0
  }
}
```

**Response:**
```json
{
  "success": true,
  "selection": {
    "id": "selection_12345",
    "expiresAt": "2026-03-13T11:30:00Z",
    "status": "ACTIVE"
  },
  "message": "Selection saved successfully"
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/selection/save
async function saveFlightSelection(req, res) {
  const { agentId, searchId, selectedFlight, pricing, passengers } = req.body;
  const db = admin.firestore();

  try {
    // 1. Validate agent
    const agent = await db.collection('users').doc(agentId).get();
    if (!agent.exists) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    // 2. Create selection document
    const selectionRef = db.collection('flight_selections').doc();
    const expiryTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await selectionRef.set({
      id: selectionRef.id,
      agentId: agentId,
      searchId: searchId,
      selectedFlight: selectedFlight,
      pricing: pricing,
      passengers: passengers,
      createdAt: new Date().toISOString(),
      expiresAt: expiryTime.toISOString(),
      status: 'ACTIVE',
      ttl: Math.floor(expiryTime.getTime() / 1000) // For TTL
    });

    // 3. Clean up old selections for this agent
    const oldSelections = await db.collection('flight_selections')
      .where('agentId', '==', agentId)
      .where('status', '==', 'ACTIVE')
      .where('createdAt', '<', 
        new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()) // Older than 2 hours
      .get();

    for (const doc of oldSelections.docs) {
      await doc.ref.update({ status: 'EXPIRED' });
    }

    res.json({
      success: true,
      selection: {
        id: selectionRef.id,
        expiresAt: expiryTime.toISOString(),
        status: 'ACTIVE'
      }
    });

  } catch (error) {
    console.error('Error saving selection:', error);
    res.status(500).json({ error: error.message });
  }
}
```

#### 2.2 Retrieve Flight Selection
**Endpoint:** `GET /api/v1/flights/selection/:selectionId`

**Response:**
```json
{
  "success": true,
  "selection": {
    "id": "selection_12345",
    "selectedFlight": { ... },
    "pricing": { ... },
    "passengers": { ... },
    "status": "ACTIVE",
    "expiresAt": "2026-03-13T11:30:00Z",
    "expiresIn": 1800 // seconds remaining
  }
}
```

**Backend Logic:**
```typescript
// GET /api/v1/flights/selection/:selectionId
async function getFlightSelection(req, res) {
  const { selectionId } = req.params;
  const db = admin.firestore();

  try {
    const selectionDoc = await db.collection('flight_selections')
      .doc(selectionId)
      .get();

    if (!selectionDoc.exists) {
      return res.status(404).json({ error: 'Selection not found' });
    }

    const selection = selectionDoc.data();

    // Check if expired
    if (new Date(selection.expiresAt) < new Date()) {
      await selectionDoc.ref.update({ status: 'EXPIRED' });
      return res.status(410).json({
        error: 'Selection expired',
        message: 'Please search flights again to proceed with booking'
      });
    }

    // Calculate time remaining
    const expiresIn = Math.floor(
      (new Date(selection.expiresAt).getTime() - Date.now()) / 1000
    );

    res.json({
      success: true,
      selection: {
        ...selection,
        expiresIn: expiresIn
      }
    });

  } catch (error) {
    console.error('Error fetching selection:', error);
    res.status(500).json({ error: error.message });
  }
}
```

#### 2.3 Refresh Session (If Expired)
**Endpoint:** `POST /api/v1/flights/search/refresh-session`

**Request:**
```json
{
  "agentId": "agent_123",
  "searchId": "search_abc_xyz",
  "origin": "DEL",
  "destination": "BOM",
  "departureDate": "2026-03-13",
  "cabinClass": "ECONOMY"
}
```

**Response:**
```json
{
  "success": true,
  "newSearchId": "search_new_xyz",
  "message": "Session refreshed. Please select flight again."
}
```

**Backend Logic:**
```typescript
// POST /api/v1/flights/search/refresh-session
async function refreshSearchSession(req, res) {
  const { agentId, searchId, origin, destination, departureDate, cabinClass } = req.body;

  try {
    // 1. Call TBO API with new session
    const searchResponse = await tboFlightSearch({
      origin: origin,
      destination: destination,
      departureDate: departureDate,
      cabinClass: cabinClass
    });

    res.json({
      success: true,
      newSearchId: searchResponse.sessionId,
      flights: searchResponse.flights,
      message: 'Session refreshed. Please select flight again.'
    });

  } catch (error) {
    console.error('Error refreshing session:', error);
    res.status(500).json({ error: error.message });
  }
}
```

---

### 3. FRONTEND: Updated Flow

#### 3.1 Results Page - Save Selection on Click

```tsx
// FlightResults.tsx - Enhanced

const handleSelectFlight = async (flight: Flight) => {
  setLoading(true);
  try {
    // 1. Save selection to Firestore
    const saveResponse = await fetch('/api/v1/flights/selection/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: user.id,
        searchId: searchParams.searchId,
        selectedFlight: flight,
        pricing: calculatePricing(flight),
        passengers: searchParams.passengers
      })
    });

    const savedData = await saveResponse.json();

    if (!saveResponse.ok) {
      throw new Error(savedData.error);
    }

    // 2. Store selection ID in local state & session storage
    const selectionId = savedData.selection.id;
    setSelectedFlight(flight);
    setSelectionId(selectionId);
    sessionStorage.setItem('flight_selection_id', selectionId);

    // 3. Show sticky footer with selection
    setShowStickyFooter(true);

  } catch (error) {
    showError('Failed to save selection: ' + error.message);
  } finally {
    setLoading(false);
  }
};

const handleProceedToBooking = () => {
  // Navigate with selection ID as URL parameter
  navigate(`/agent/flights/booking?selection=${selectionId}`);
};
```

#### 3.2 Booking Page - Load Selection from Firestore

```tsx
// FlightBooking.tsx - Enhanced

const FlightBooking: React.FC = () => {
  const [selection, setSelection] = useState<FlightSelection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expirationWarning, setExpirationWarning] = useState(false);

  const searchParams = useSearchParams();
  const selectionId = searchParams.get('selection');
  const user = useAuth();

  useEffect(() => {
    loadSelection();
  }, [selectionId]);

  const loadSelection = async () => {
    setLoading(true);
    setError(null);

    try {
      if (!selectionId) {
        throw new Error('No flight selection found. Please go back and select a flight.');
      }

      // 1. Fetch selection from Firestore
      const response = await fetch(`/api/v1/flights/selection/${selectionId}`);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 410) {
          // Session expired
          throw new Error(
            'Selection expired. Please go back and search for flights again.'
          );
        }
        throw new Error(data.error);
      }

      setSelection(data.selection);

      // 2. Set up expiration warning
      const expiresIn = data.selection.expiresIn;
      if (expiresIn < 300) { // Less than 5 minutes
        setExpirationWarning(true);
      }

      // 3. Set up auto-refresh timer
      if (expiresIn < 600) { // Less than 10 minutes, refresh after 5 minutes
        setTimeout(() => {
          refreshSession();
        }, (expiresIn - 300) * 1000);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load selection');
    } finally {
      setLoading(false);
    }
  };

  const refreshSession = async () => {
    try {
      const response = await fetch('/api/v1/flights/search/refresh-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: user.id,
          searchId: selection.searchId,
          origin: selection.searchFilters.origin,
          destination: selection.searchFilters.destination,
          departureDate: selection.searchFilters.departureDate,
          cabinClass: selection.searchFilters.cabinClass
        })
      });

      const data = await response.json();
      if (response.ok) {
        showSuccess('Session refreshed. You have more time to complete your booking.');
        setExpirationWarning(false);
      }
    } catch (error) {
      console.error('Failed to refresh session:', error);
    }
  };

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <ErrorPage
        title="Booking Error"
        message={error}
        action={() => navigate('/agent/flights')}
        buttonText="Back to Search"
      />
    );
  }

  if (!selection) {
    return (
      <ErrorPage
        title="Flight Not Found"
        message="No flight selection was found. Please search and select a flight."
        action={() => navigate('/agent/flights')}
        buttonText="Back to Search"
      />
    );
  }

  return (
    <div className="flight-booking-container">
      {/* Expiration Warning */}
      {expirationWarning && (
        <WarningAlert
          title="Selection Expiring Soon"
          message={`Your flight selection will expire in ${Math.floor(selection.expiresIn / 60)} minutes`}
          action={
            <Button
              size="sm"
              onClick={refreshSession}
            >
              Refresh Session
            </Button>
          }
        />
      )}

      {/* Booking Steps */}
      <BookingSteps current={1} total={2} />

      {/* Selected Flight Summary */}
      <FlightSelectionSummary flight={selection.selectedFlight} />

      {/* Price Summary */}
      <PriceSummary pricing={selection.pricing} />

      {/* Passenger Details Form */}
      <PassengerDetailsForm
        passengers={selection.passengers}
        onSubmit={handlePassengersSubmit}
      />

      {/* Action Buttons */}
      <div className="booking-actions">
        <Button
          variant="secondary"
          onClick={() => navigate('/agent/flights/results')}
        >
          Back to Results
        </Button>
        <Button
          variant="primary"
          onClick={() => handleProceedToPayment()}
        >
          Continue to Payment
        </Button>
      </div>
    </div>
  );
};
```

---

### 4. FRONTEND: Improved UI/UX

#### 4.1 Results Page - Enhanced Selection Feedback

```tsx
// FlightCard.tsx - Improved

const FlightCard: React.FC<FlightCardProps> = ({ flight, selected }) => {
  const [saving, setSaving] = useState(false);

  return (
    <Card
      className={cn(
        'flight-card',
        selected && 'selected'
      )}
    >
      {/* Header - Show SELECTED DEPARTURE badge */}
      {selected && (
        <div className="selection-badge">
          <CheckCircleIcon className="icon" />
          <span>SELECTED DEPARTURE</span>
        </div>
      )}

      {/* Flight Info */}
      <FlightInfo flight={flight} />

      {/* Action Button */}
      <Button
        variant={selected ? 'success' : 'primary'}
        loading={saving}
        disabled={saving}
        onClick={() => handleSelect(flight)}
      >
        {selected ? '✓ Selected' : 'Select'}
      </Button>
    </Card>
  );
};
```

#### 4.2 Results Page - Sticky Footer with Selection

```tsx
// FlightResults.tsx - Sticky Footer

{selectedFlight && (
  <StickyFooter>
    <div className="selection-summary">
      <div className="flight-info">
        <AirlineIcon airline={selectedFlight.airline} />
        <span className="airline">{selectedFlight.airline}</span>
        <span className="route">
          {selectedFlight.departure.airport} → {selectedFlight.arrival.airport}
        </span>
      </div>

      <div className="price-info">
        <span className="label">Total Amount</span>
        <span className="price">₹{selectedFlight.pricing.grandTotal}</span>
      </div>

      <Button
        variant="primary"
        size="lg"
        onClick={handleProceedToBooking}
        loading={proceedingToBooking}
      >
        Proceed to Booking →
      </Button>
    </div>
  </StickyFooter>
)}
```

#### 4.3 Booking Page - Improved Passenger Form

```tsx
// PassengerDetailsForm.tsx - Enhanced

interface PassengerDetailsFormProps {
  passengers: TravelerInfo;
  onSubmit: (details: PassengerDetails[]) => void;
}

const PassengerDetailsForm: React.FC<PassengerDetailsFormProps> = ({
  passengers,
  onSubmit
}) => {
  const [details, setDetails] = useState<PassengerDetails[]>(
    Array(passengers.count).fill(null).map((_, i) => ({
      index: i,
      title: 'Mr',
      firstName: '',
      lastName: '',
      type: i < passengers.adults ? 'ADULT' : 
            i < passengers.adults + passengers.children ? 'CHILD' : 'INFANT',
      dateOfBirth: '',
      passportNumber: '',
      email: '',
      phone: ''
    }))
  );

  return (
    <div className="passenger-details-form">
      <h2>Passenger Details</h2>

      {details.map((passenger, idx) => (
        <div key={idx} className="passenger-section">
          <h3>Passenger {idx + 1} ({passenger.type})</h3>

          <div className="form-grid">
            {/* Title */}
            <FormField>
              <Label>Title *</Label>
              <Select
                value={passenger.title}
                onChange={(e) => updatePassenger(idx, 'title', e.target.value)}
                options={['Mr', 'Ms', 'Mrs', 'Dr']}
              />
            </FormField>

            {/* First Name */}
            <FormField>
              <Label>First Name *</Label>
              <Input
                type="text"
                value={passenger.firstName}
                onChange={(e) => updatePassenger(idx, 'firstName', e.target.value)}
                placeholder="First name as per ticket"
              />
            </FormField>

            {/* Last Name */}
            <FormField>
              <Label>Last Name *</Label>
              <Input
                type="text"
                value={passenger.lastName}
                onChange={(e) => updatePassenger(idx, 'lastName', e.target.value)}
                placeholder="Last name as per ticket"
              />
            </FormField>

            {/* Date of Birth */}
            <FormField>
              <Label>Date of Birth *</Label>
              <DateInput
                value={passenger.dateOfBirth}
                onChange={(e) => updatePassenger(idx, 'dateOfBirth', e)}
                type="date"
              />
            </FormField>

            {/* Passport (if adult) */}
            {passenger.type === 'ADULT' && (
              <FormField>
                <Label>Passport Number (Optional)</Label>
                <Input
                  type="text"
                  value={passenger.passportNumber || ''}
                  onChange={(e) => updatePassenger(idx, 'passportNumber', e.target.value)}
                  placeholder="e.g., A12345678"
                />
              </FormField>
            )}

            {/* Email */}
            <FormField>
              <Label>Email Address *</Label>
              <Input
                type="email"
                value={passenger.email}
                onChange={(e) => updatePassenger(idx, 'email', e.target.value)}
                placeholder="passenger@example.com"
              />
            </FormField>

            {/* Phone */}
            <FormField>
              <Label>Phone Number *</Label>
              <Input
                type="tel"
                value={passenger.phone}
                onChange={(e) => updatePassenger(idx, 'phone', e.target.value)}
                placeholder="+91-9876543210"
              />
            </FormField>
          </div>
        </div>
      ))}

      {/* Form Actions */}
      <div className="form-actions">
        <Button variant="secondary" onClick={handleBack}>
          Back
        </Button>
        <Button
          variant="primary"
          onClick={() => onSubmit(details)}
          disabled={!validateAllPassengers(details)}
        >
          Continue to Payment →
        </Button>
      </div>
    </div>
  );
};
```

#### 4.4 Booking Page - Flight Summary

```tsx
// FlightSelectionSummary.tsx

const FlightSelectionSummary: React.FC<{ flight: SelectedFlight }> = ({ flight }) => {
  return (
    <Card className="flight-summary">
      <h3>Selected Flight</h3>

      <div className="flight-details">
        <div className="route">
          <div className="airport">
            <span className="code">{flight.departure.airport}</span>
            <span className="city">{flight.departure.city}</span>
          </div>
          
          <div className="duration">
            <FlightIcon />
            <span>{formatDuration(flight.duration)}</span>
            <span className="stops">
              {flight.stops === 0 ? 'Non-stop' : `${flight.stops} Stop(s)`}
            </span>
          </div>

          <div className="airport">
            <span className="code">{flight.arrival.airport}</span>
            <span className="city">{flight.arrival.city}</span>
          </div>
        </div>

        <div className="times">
          <div className="departure">
            <span className="time">{formatTime(flight.departure.time)}</span>
            <span className="date">{formatDate(flight.departure.time)}</span>
          </div>

          <div className="arrival">
            <span className="time">{formatTime(flight.arrival.time)}</span>
            <span className="date">{formatDate(flight.arrival.time)}</span>
          </div>
        </div>
      </div>

      <div className="flight-meta">
        <Chip label={`${flight.airline} ${flight.flightNumber}`} />
        <Chip label={`${flight.aircraft}`} />
        <Chip label={flight.cabinClass} />
      </div>

      <Button
        variant="text"
        size="sm"
        onClick={() => navigate('/agent/flights/results')}
      >
        ← Change Flight
      </Button>
    </Card>
  );
};
```

#### 4.5 Booking Page - Price Summary Card

```tsx
// PriceSummary.tsx - Complete Breakdown

const PriceSummary: React.FC<{ pricing: Pricing }> = ({ pricing }) => {
  return (
    <Card className="price-summary">
      <h3>Fare Summary</h3>

      <div className="price-rows">
        <div className="row">
          <span className="label">Base Fare (per person)</span>
          <span className="value">₹{pricing.baseFare.toLocaleString()}</span>
        </div>

        <div className="row">
          <span className="label">Taxes & Fees (per person)</span>
          <span className="value">₹{pricing.taxes.toLocaleString()}</span>
        </div>

        <div className="row">
          <span className="label">Service Fee (per person)</span>
          <span className="value">₹{pricing.serviceFee.toLocaleString()}</span>
        </div>

        <div className="row divider">
          <span className="label">Subtotal per person</span>
          <span className="value">₹{pricing.totalPerPerson.toLocaleString()}</span>
        </div>

        <div className="row">
          <span className="label">Number of Passengers</span>
          <span className="value">{pricing.totalPassengers}</span>
        </div>

        <div className="row highlight">
          <span className="label">Grand Total</span>
          <span className="value">₹{pricing.grandTotal.toLocaleString()}</span>
        </div>
      </div>

      <div className="currency-info">
        <span className="note">Prices in {pricing.currency}</span>
      </div>
    </Card>
  );
};
```

---

## 5. Error Handling & Recovery

### Scenario 1: Selection Expired on Booking Page

```tsx
// Show error with recovery option
<ErrorAlert
  title="Selection Expired"
  message="Your flight selection has expired. Please search again to proceed."
  actions={[
    <Button onClick={() => navigate('/agent/flights')}>
      Search Again
    </Button>,
    <Button
      variant="secondary"
      onClick={() => refreshSession()}
    >
      Refresh Session
    </Button>
  ]}
/>
```

### Scenario 2: Session Lost Between Pages

```tsx
// Automatic recovery on page load
useEffect(() => {
  const handleSessionLoss = async () => {
    // Try to fetch selection from session storage
    const savedSelectionId = sessionStorage.getItem('flight_selection_id');
    
    if (savedSelectionId) {
      try {
        await loadSelection(savedSelectionId);
      } catch (error) {
        // If still fails, show error
        setError('Session lost. Please start over.');
      }
    }
  };

  handleSessionLoss();
}, []);
```

### Scenario 3: Concurrent API Call Failures

```typescript
// Add retry logic
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries: number = 3
): Promise<Response> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok || response.status !== 503) {
        return response; // Success or non-retriable error
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error as Error;
    }

    // Wait before retry (exponential backoff)
    if (i < maxRetries - 1) {
      await new Promise(resolve =>
        setTimeout(resolve, Math.pow(2, i) * 1000)
      );
    }
  }

  throw lastError!;
}
```

---

## 6. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                   FLIGHT SEARCH PAGE                         │
│ (1) User searches flights                                   │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ↓ TBO API Search
┌─────────────────────────────────────────────────────────────┐
│              FLIGHT RESULTS PAGE                             │
│ (2) Display 500+ flights from TBO                           │
│ (3) User selects 1 flight                                   │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ↓ Save to Firestore
┌─────────────────────────────────────────────────────────────┐
│           FIRESTORE: flight_selections                       │
│ • id: selection_12345                                       │
│ • selectedFlight: {...}                                     │
│ • pricing: {...}                                            │
│ • passengers: {...}                                         │
│ • expiresAt: timestamp                                      │
│ • status: ACTIVE                                            │
└────────────────┬────────────────────────────────────────────┘
                 │
    ┌────────────┴──────────────────┐
    │                               │
    ↓                               ↓
   (4a) User navigates         (4b) User navigates
   to payment (quick)          to booking (slow)
    │                               │
    │                          ┌────↓────────────────────────┐
    │                          │  BOOKING PAGE               │
    │                          │ (5) Load selection from     │
    │                          │     Firestore              │
    │                          │ (6) Show passenger form     │
    │                          │ (7) Show price summary ✓    │
    │                          └────┬─────────────────────────┘
    │                               │
    └───────────────┬───────────────┘
                    │
                    ↓ Proceed to Payment
         ┌──────────────────────────┐
         │  PAYMENT PAGE            │
         │ (8) Wallet or Razorpay  │
         │ (9) Confirm booking      │
         └──────────────────────────┘
```

---

## 7. Testing Checklist

- [ ] Save flight selection to Firestore
- [ ] Retrieve selection without errors
- [ ] Display correct pricing on booking page
- [ ] Show passenger form with all required fields
- [ ] Auto-refresh session before expiry
- [ ] Handle expired selection gracefully
- [ ] Test with slow internet (simulate delay)
- [ ] Test with network timeout
- [ ] Test session expiry during booking
- [ ] Test on mobile and tablet
- [ ] Validate all passenger fields
- [ ] Test "Change Flight" button
- [ ] Test "Back to Results" button

---

## 8. Deployment Steps

1. **Create Firestore collection:** `flight_selections`
2. **Add TTL policy:** Enable auto-deletion after 1 hour
3. **Deploy new backend endpoints:**
   - `POST /api/v1/flights/selection/save`
   - `GET /api/v1/flights/selection/:id`
   - `POST /api/v1/flights/search/refresh-session`
4. **Update FlightResults component** with save logic
5. **Update FlightBooking component** with load logic
6. **Update PassengerDetailsForm** with all required fields
7. **Add error boundary** around booking flow
8. **Test thoroughly** before production launch

---

## 9. Success Metrics

- ✅ No more "Search session expired" errors
- ✅ 100% of bookings show correct pricing
- ✅ 95%+ booking completion rate
- ✅ <1% session loss between pages
- ✅ <2 sec load time for booking page
- ✅ <500ms for Firestore queries
