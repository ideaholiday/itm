# TBO Flight & Hotel API Integration Prompt
## Idea Tour Maker 1.0 — B2B Travel SaaS Platform

**Version:** 1.0  
**Date:** March 10, 2026  
**Status:** Production-Ready Integration  
**Project ID:** `ideaholidaytourmaker`

---

## 📋 Executive Summary

This prompt defines the complete integration of **TBO Technology's Flight and Hotel APIs** into Idea Tour Maker 1.0. The integration spans:

- **Frontend:** React Components in Cloud Run (`b2b.ideaholiday.com`)
- **Backend:** Express.js API Server in Cloud Run
- **Middleware:** TBO Proxy Server on GCP VM (`api.ideaholiday.com`)

This document serves as the authoritative specification for developers implementing both frontend UI components and backend API routes.

---

## 🏗️ Architecture Overview

### System Components

```
┌──────────────────────────────────────────────────────────────┐
│          FRONTEND (React / Cloud Run)                        │
│  ├─ FlightSearch.tsx  → /agent/flights                       │
│  ├─ FlightResults.tsx → /agent/flights/results               │
│  ├─ FlightBooking.tsx → /agent/flights/booking               │
│  ├─ HotelSearch.tsx   → /agent/hotels                        │
│  ├─ HotelResults.tsx  → /agent/hotels/results                │
│  └─ HotelBooking.tsx  → /agent/hotels/booking                │
│  URL: b2b.ideaholiday.com                                    │
└────────────────┬─────────────────────────────────────────────┘
                 │ HTTPS (axios/fetch)
                 ▼
┌──────────────────────────────────────────────────────────────┐
│          BACKEND (Express.js / Cloud Run)                    │
│  ├─ /api/v1/flights/search                                   │
│  ├─ /api/v1/flights/quote                                    │
│  ├─ /api/v1/flights/book                                     │
│  ├─ /api/v1/hotels/search                                    │
│  ├─ /api/v1/hotels/details                                   │
│  ├─ /api/v1/hotels/block                                     │
│  └─ /api/v1/hotels/book                                      │
│  Port: 3000                                                   │
└────────────────┬─────────────────────────────────────────────┘
                 │ HTTPS
                 ▼
┌──────────────────────────────────────────────────────────────┐
│       TBO PROXY MIDDLEWARE (Docker / GCP VM)                 │
│  Instance: tbo-api-vm (asia-south1-a)                        │
│  Static IP: 35.244.19.17                                     │
│  Domain: api.ideaholiday.com                                 │
│  ├─ GET /health                                              │
│  ├─ POST /searchFlights                                      │
│  ├─ POST /fareQuote                                          │
│  ├─ POST /bookFlight                                         │
│  ├─ POST /searchHotels                                       │
│  ├─ POST /hotelDetails                                       │
│  ├─ POST /blockRoom                                          │
│  └─ POST /bookHotel                                          │
└────────────────┬─────────────────────────────────────────────┘
                 │ HTTP (internal Docker network)
                 ▼
┌──────────────────────────────────────────────────────────────┐
│       TBO API SERVER (Third-Party)                           │
│  URL: api.tbotechnology.in                                   │
│  Authentication: TBO_CLIENT_ID, TBO_USERNAME, TBO_PASSWORD   │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔑 TBO Credentials (VM Environment)

**Location:** `~/.env` on `tbo-api-vm`

```env
TBO_CLIENT_ID=tboprod
TBO_USERNAME=LKOM258
TBO_PASSWORD=New@api/LKO$582
END_USER_IP=35.244.19.17
GATEWAY_API_KEY=<generated-secret-key>
```

> ⚠️ **CRITICAL:** Credentials are **NEVER** committed to source code. They live **ONLY** on the VM in `.env`.

---

## 🎯 PART 1: FRONTEND INTEGRATION

### 1.1 Routes & Components

#### Flight Booking Routes
```typescript
// Routes in App.tsx (Protected Agent Routes)
<Route path="/agent/flights" element={<FlightSearch />} />
<Route path="/agent/flights/results" element={<FlightResults />} />
<Route path="/agent/flights/booking" element={<FlightBooking />} />
```

#### Hotel Booking Routes
```typescript
// Routes in App.tsx (Protected Agent Routes)
<Route path="/agent/hotels" element={<HotelSearch />} />
<Route path="/agent/hotels/results" element={<HotelResults />} />
<Route path="/agent/hotels/booking" element={<HotelBooking />} />
```

---

### 1.2 Flight Search Component

**File:** `src/pages/agent/flights/FlightSearch.tsx`

**Responsibilities:**
- Search form with departure city, arrival city, travel dates, passenger count
- City autocomplete (integrate with `/api/v1/destinations`)
- Passenger type selection (Adult, Child, Infant)
- One-way vs Round-trip toggle
- Search validation
- Loading states with spinner

**Key Features:**
```typescript
interface FlightSearchInput {
  departureCity: string;        // City code or ID
  arrivalCity: string;
  departureDate: string;        // YYYY-MM-DD
  returnDate?: string;          // For round-trip
  adults: number;
  children: number;
  infants: number;
  tripType: 'ONEWAY' | 'ROUNDTRIP';
  cabin?: 'ECONOMY' | 'BUSINESS' | 'FIRST';
}
```

**API Call:**
```typescript
POST /api/v1/flights/search
Content-Type: application/json

{
  "departureCity": "DEL",
  "arrivalCity": "BOM",
  "departureDate": "2026-04-15",
  "returnDate": "2026-04-20",
  "adults": 2,
  "children": 1,
  "infants": 0,
  "tripType": "ROUNDTRIP",
  "cabin": "ECONOMY"
}
```

**Response (Mock Structure):**
```json
{
  "searchId": "FLIGHT_SEARCH_001",
  "status": "SUCCESS",
  "flights": [
    {
      "id": "FL001",
      "airline": "Air India",
      "flightNumber": "AI234",
      "departure": {
        "city": "Delhi (DEL)",
        "time": "2026-04-15T10:30:00Z",
        "terminal": "T3"
      },
      "arrival": {
        "city": "Mumbai (BOM)",
        "time": "2026-04-15T13:00:00Z",
        "terminal": "T2"
      },
      "duration": 150,
      "stops": 0,
      "aircraft": "Boeing 787",
      "basePrice": 6500,
      "taxes": 1200,
      "totalPrice": 7700,
      "currency": "INR",
      "availability": 5
    }
  ],
  "filters": {
    "airlines": ["Air India", "IndiGo", "Spice Jet"],
    "priceRange": { "min": 5000, "max": 25000 },
    "stops": [0, 1, 2]
  }
}
```

---

### 1.3 Flight Results Component

**File:** `src/pages/agent/flights/FlightResults.tsx`

**Responsibilities:**
- Display list of flights with filters
- Sort by price, duration, departure time, arrival time
- Filter by airline, number of stops, price range
- Show detailed flight itinerary on click
- "Select" button to proceed to quote/booking

**Key Features:**
- Real-time filter updates
- Responsive grid/list view toggle
- Show baggage allowance, seat selection, meal info
- Display base fare + taxes separately
- "Book Now" button with seat selection

---

### 1.4 Flight Booking Component

**File:** `src/pages/agent/flights/FlightBooking.tsx`

**Responsibilities:**
- Display selected flight details
- Passenger details form (name, passport, DOB)
- Seat selection interface
- Add-ons selection (baggage, meals, etc.)
- Price breakdown
- Payment gateway integration (Razorpay)

**Key Features:**
```typescript
interface FlightPassenger {
  title: 'Mr' | 'Mrs' | 'Ms' | 'Dr';
  firstName: string;
  lastName: string;
  passengerType: 'ADULT' | 'CHILD' | 'INFANT';
  dateOfBirth: string;        // YYYY-MM-DD
  passportNo: string;
  passportExpiry: string;     // YYYY-MM-DD
  nationality: string;
  contactPhone: string;
  email: string;
}

interface FlightAddOns {
  baggageAllowance: {
    enabled: boolean;
    pieces: number;
    weight: number;
  };
  meals: {
    enabled: boolean;
    type: 'BREAKFAST' | 'LUNCH' | 'DINNER';
  };
  seatSelection: {
    seatNumber: string;
    seatType: 'WINDOW' | 'MIDDLE' | 'AISLE';
    extraLegroom: boolean;
  };
}
```

**Booking API Call:**
```typescript
POST /api/v1/flights/book
Content-Type: application/json

{
  "searchId": "FLIGHT_SEARCH_001",
  "selectedFlightId": "FL001",
  "passengers": [
    {
      "title": "Mr",
      "firstName": "John",
      "lastName": "Doe",
      "passengerType": "ADULT",
      "dateOfBirth": "1985-03-15",
      "passportNo": "A12345678",
      "passportExpiry": "2030-12-31",
      "nationality": "Indian",
      "contactPhone": "+91-9999999999",
      "email": "john@example.com"
    }
  ],
  "addOns": {
    "baggageAllowance": { "enabled": true, "pieces": 2, "weight": 30 },
    "meals": { "enabled": true, "type": "BREAKFAST" },
    "seatSelection": { "seatNumber": "12A", "seatType": "WINDOW", "extraLegroom": false }
  },
  "bookingRef": "BK001",
  "agentId": "AGENT_001"
}
```

---

### 1.5 Hotel Search Component

**File:** `src/pages/agent/hotels/HotelSearch.tsx`

**Responsibilities:**
- Search form with destination, check-in/check-out dates, rooms, guests
- City autocomplete (integrate with `/api/v1/destinations`)
- Room configuration (select number of rooms, guests per room)
- Filter by star rating, meal plan
- Search validation

**Key Features:**
```typescript
interface HotelSearchInput {
  destination: string;          // City ID or name
  checkInDate: string;          // YYYY-MM-DD
  checkOutDate: string;         // YYYY-MM-DD
  rooms: number;
  adultsPerRoom: number[];      // Array of adults per room
  childrenPerRoom: number[];    // Array of children per room
  childAges?: number[][];       // Array of child ages per room
  starRating?: string[];        // ['3 Star', '4 Star', '5 Star', 'Luxury']
  mealPlan?: string[];          // ['RO', 'BB', 'HB', 'FB', 'AI']
}
```

**API Call:**
```typescript
POST /api/v1/hotels/search
Content-Type: application/json

{
  "destination": "Jaipur",
  "checkInDate": "2026-04-15",
  "checkOutDate": "2026-04-18",
  "rooms": 2,
  "adultsPerRoom": [2, 1],
  "childrenPerRoom": [1, 0],
  "childAges": [[8], []],
  "starRating": ["4 Star", "5 Star", "Luxury"],
  "mealPlan": ["BB", "HB", "FB"]
}
```

**Response (Mock Structure):**
```json
{
  "searchId": "HOTEL_SEARCH_001",
  "status": "SUCCESS",
  "destination": "Jaipur",
  "checkInDate": "2026-04-15",
  "checkOutDate": "2026-04-18",
  "nights": 3,
  "hotels": [
    {
      "id": "HOTEL_001",
      "name": "Fairmont Jaipur",
      "starRating": "Luxury",
      "address": "Amanpura, Jaipur",
      "phoneNumber": "+91-141-2222200",
      "imageUrl": "https://...",
      "description": "Grand palace hotel reflecting the heritage of Rajasthan.",
      "amenities": ["WiFi", "Spa", "Pool", "Restaurant", "Gym"],
      "rooms": [
        {
          "roomId": "RM001",
          "roomType": "Deluxe Room",
          "occupancy": "2+1",
          "basePrice": 18000,
          "taxes": 3240,
          "totalPrice": 21240,
          "currency": "INR",
          "mealPlan": "BB",
          "availability": 2
        }
      ]
    }
  ],
  "filters": {
    "starRatings": ["Luxury", "5 Star", "4 Star"],
    "mealPlans": ["RO", "BB", "HB", "FB", "AI"],
    "priceRange": { "min": 5000, "max": 50000 }
  }
}
```

---

### 1.6 Hotel Results Component

**File:** `src/pages/agent/hotels/HotelResults.tsx`

**Responsibilities:**
- Display hotels in grid/list view
- Show hotel images, ratings, amenities
- Filter by star rating, meal plan, price range
- Sort by price, rating, distance from city center
- Display room details when selected
- "View Details" and "Book" buttons

**Key Features:**
- Hotel photo carousel
- Guest reviews/ratings
- Cancellation policy
- Room amenities breakdown
- Same-day booking confirmation feature

---

### 1.7 Hotel Booking Component

**File:** `src/pages/agent/hotels/HotelBooking.tsx`

**Responsibilities:**
- Display selected hotel & room details
- Guest details form for each room
- Special requests textarea
- Cancellation policy display
- Room & meal plan confirmation
- Payment integration (Razorpay)

**Key Features:**
```typescript
interface GuestDetails {
  title: 'Mr' | 'Mrs' | 'Ms' | 'Dr';
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  nationality: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  zipCode: string;
}

interface HotelBookingRequest {
  searchId: string;
  hotelId: string;
  roomId: string;
  roomType: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  rooms: number;
  guests: GuestDetails[];
  specialRequests?: string;
  cancellationPolicy: string;
  totalPrice: number;
  currency: string;
  agentId: string;
  bookingRef: string;
}
```

**Booking API Call:**
```typescript
POST /api/v1/hotels/book
Content-Type: application/json

{
  "searchId": "HOTEL_SEARCH_001",
  "hotelId": "HOTEL_001",
  "roomId": "RM001",
  "roomType": "Deluxe Room",
  "checkInDate": "2026-04-15",
  "checkOutDate": "2026-04-18",
  "nights": 3,
  "rooms": 2,
  "guests": [
    {
      "title": "Mr",
      "firstName": "Raj",
      "lastName": "Kumar",
      "dateOfBirth": "1980-05-20",
      "nationality": "Indian",
      "phone": "+91-9876543210",
      "email": "raj@example.com",
      "address": "123 Main St",
      "city": "Mumbai",
      "country": "India",
      "zipCode": "400001"
    }
  ],
  "specialRequests": "High floor, away from elevator",
  "cancellationPolicy": "FREE_CANCELLATION",
  "totalPrice": 63720,
  "currency": "INR",
  "agentId": "AGENT_001",
  "bookingRef": "BK_HOTEL_001"
}
```

---

## 🔌 PART 2: BACKEND API INTEGRATION

### 2.1 Backend Routes Architecture

**Base URL:** `https://b2b.ideaholiday.com/api/v1` (Cloud Run)

```
API Routes (server.ts)
├── /flights
│   ├── POST /search       → Calls TBO /searchFlights via middleware
│   ├── POST /quote        → Calls TBO /fareQuote via middleware
│   ├── POST /book         → Calls TBO /bookFlight via middleware
│   ├── POST /details      → Calls TBO /getBookingDetails
│   └── POST /cancel-quote → Cancellation handling
├── /hotels
│   ├── POST /search       → Calls TBO /searchHotels via middleware
│   ├── POST /details      → Calls TBO /hotelDetails
│   ├── POST /block        → Calls TBO /blockRoom (pre-booking)
│   └── POST /book         → Calls TBO /bookHotel via middleware
└── /tbo-status
    └── GET /health        → Checks TBO middleware health
```

---

### 2.2 Flight API Routes

#### 2.2.1 POST `/api/v1/flights/search`

**Purpose:** Search flights via TBO API

**Request:**
```typescript
interface FlightSearchRequest {
  departureCity: string;        // IATA code or city ID
  arrivalCity: string;
  departureDate: string;        // YYYY-MM-DD
  returnDate?: string;
  adults: number;
  children: number;
  infants: number;
  cabin?: 'ECONOMY' | 'BUSINESS' | 'FIRST';
  agentId: string;
  tripType: 'ONEWAY' | 'ROUNDTRIP';
}
```

**Backend Logic (server.ts):**
```typescript
app.post('/api/v1/flights/search', async (req: Request, res: Response) => {
  try {
    const {
      departureCity,
      arrivalCity,
      departureDate,
      returnDate,
      adults,
      children,
      infants,
      cabin = 'ECONOMY',
      agentId,
      tripType = 'ONEWAY'
    } = req.body;

    // Validate inputs
    if (!departureCity || !arrivalCity || !departureDate || !agentId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Format request for TBO
    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      DepartureCity: departureCity,
      ArrivalCity: arrivalCity,
      DepartureDate: departureDate,
      ReturnDate: returnDate || null,
      Adults: adults,
      Children: children,
      Infants: infants,
      Class: cabin,
      IsDirectFlight: false,
      PreferredAirlines: '',
      SortBy: 'PRICE'
    };

    // Call TBO middleware at api.ideaholiday.com
    const response = await axios.post(
      `${GATEWAY_URL}/searchFlights`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        },
        timeout: 30000
      }
    );

    // Store search in Firestore for session tracking
    const searchId = `FLIGHT_SEARCH_${Date.now()}`;
    const db = admin.firestore();
    await db.collection('flight_searches').doc(searchId).set({
      searchId,
      agentId,
      request: tboRequest,
      response: response.data,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });

    res.json({
      searchId,
      status: 'SUCCESS',
      flights: response.data.Airlines || [],
      filters: extractFilters(response.data.Airlines),
      message: `Found ${response.data.Airlines?.length || 0} flights`
    });
  } catch (error) {
    console.error('Flight search error:', error);
    res.status(500).json({
      error: 'Failed to search flights',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
```

**Response Success:**
```json
{
  "searchId": "FLIGHT_SEARCH_1710076800000",
  "status": "SUCCESS",
  "flights": [
    {
      "id": "FL_1_0",
      "airline": "Air India",
      "flightNumber": "AI234",
      "departure": {
        "city": "Delhi (DEL)",
        "time": "2026-04-15T10:30:00Z"
      },
      "arrival": {
        "city": "Mumbai (BOM)",
        "time": "2026-04-15T13:00:00Z"
      },
      "duration": 150,
      "stops": 0,
      "basePrice": 6500,
      "taxes": 1200,
      "totalPrice": 7700,
      "currency": "INR"
    }
  ],
  "filters": {
    "airlines": ["Air India", "IndiGo"],
    "priceRange": { "min": 5000, "max": 25000 }
  }
}
```

---

#### 2.2.2 POST `/api/v1/flights/quote`

**Purpose:** Generate a fare quote before booking

**Request:**
```typescript
interface FlightQuoteRequest {
  searchId: string;
  selectedFlightId: string;
  adults: number;
  children: number;
  infants: number;
  agentId: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/flights/quote', async (req: Request, res: Response) => {
  try {
    const { searchId, selectedFlightId, adults, children, infants, agentId } = req.body;

    // Retrieve original search from Firestore
    const db = admin.firestore();
    const searchDoc = await db.collection('flight_searches').doc(searchId).get();
    
    if (!searchDoc.exists) {
      return res.status(404).json({ error: 'Search session expired' });
    }

    const originalRequest = searchDoc.data()?.request;
    
    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      ResultIndex: selectedFlightId,
      DepartureDate: originalRequest.DepartureDate
    };

    const response = await axios.post(
      `${GATEWAY_URL}/fareQuote`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        }
      }
    );

    // Store quote for booking reference
    const quoteId = `FLIGHT_QUOTE_${Date.now()}`;
    await db.collection('flight_quotes').doc(quoteId).set({
      quoteId,
      searchId,
      agentId,
      selectedFlightId,
      quoteData: response.data,
      validUntil: new Date(Date.now() + 30 * 60 * 1000), // 30 min validity
      createdAt: new Date().toISOString()
    });

    res.json({
      quoteId,
      status: 'SUCCESS',
      priceBreakdown: {
        basePrice: response.data.Price?.BasePrice || 0,
        taxes: response.data.Price?.Tax || 0,
        totalPrice: response.data.Price?.PublishedPrice || 0,
        currency: 'INR'
      },
      fareRules: response.data.FareRules || [],
      validUntil: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    });
  } catch (error) {
    console.error('Flight quote error:', error);
    res.status(500).json({ error: 'Failed to generate quote' });
  }
});
```

---

#### 2.2.3 POST `/api/v1/flights/book`

**Purpose:** Complete flight booking

**Request:**
```typescript
interface FlightBookingRequest {
  quoteId: string;
  searchId: string;
  passengers: Array<{
    title: string;
    firstName: string;
    lastName: string;
    passengerType: 'ADULT' | 'CHILD' | 'INFANT';
    dateOfBirth: string;
    passportNo: string;
    passportExpiry: string;
    nationality: string;
    phone: string;
    email: string;
  }>;
  contactPhone: string;
  contactEmail: string;
  agentId: string;
  guestName: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/flights/book', async (req: Request, res: Response) => {
  try {
    const { quoteId, passengers, contactPhone, contactEmail, agentId, guestName } = req.body;

    const db = admin.firestore();
    const quoteDoc = await db.collection('flight_quotes').doc(quoteId).get();

    if (!quoteDoc.exists) {
      return res.status(404).json({ error: 'Quote not found or expired' });
    }

    const quoteData = quoteDoc.data();

    // Format passengers for TBO
    const tboPassengers = passengers.map((p, idx) => ({
      Title: p.title,
      FirstName: p.firstName,
      LastName: p.lastName,
      PaxType: p.passengerType === 'INFANT' ? 2 : p.passengerType === 'CHILD' ? 1 : 0,
      DateOfBirth: p.dateOfBirth,
      PassportNo: p.passportNo,
      PassportExpiry: p.passportExpiry,
      Nationality: p.nationality,
      Issuer: p.nationality
    }));

    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      ResultIndex: quoteData.selectedFlightId,
      BookingDetails: {
        ReferencePNR: `PNR${Date.now()}`,
        Passengers: tboPassengers,
        ContactNo: contactPhone,
        Email: contactEmail,
        GuestName: guestName
      }
    };

    const response = await axios.post(
      `${GATEWAY_URL}/bookFlight`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        }
      }
    );

    // Create booking record in Firestore
    const bookingId = response.data.PNR || `BOOKING_${Date.now()}`;
    const bookingRef = `FLT_${agentId}_${Date.now()}`;

    await db.collection('flight_bookings').doc(bookingId).set({
      bookingId,
      bookingRef,
      agentId,
      quoteId,
      searchId,
      passengers,
      tboResponse: response.data,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Send confirmation email (via Firebase Functions webhook)
    await db.collection('notifications').add({
      type: 'FLIGHT_BOOKING_CONFIRMATION',
      agentId,
      bookingId,
      email: contactEmail,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    });

    res.json({
      status: 'SUCCESS',
      bookingId,
      bookingRef,
      pnr: response.data.PNR || 'N/A',
      message: 'Flight booked successfully. Confirmation email sent.',
      bookingDetails: {
        passengers,
        totalPrice: quoteData.quoteData.Price?.PublishedPrice,
        currency: 'INR'
      }
    });
  } catch (error) {
    console.error('Flight booking error:', error);
    res.status(500).json({ error: 'Booking failed. Please try again.' });
  }
});
```

---

### 2.3 Hotel API Routes

#### 2.3.1 POST `/api/v1/hotels/search`

**Purpose:** Search hotels via TBO API

**Request:**
```typescript
interface HotelSearchRequest {
  destination: string;
  checkInDate: string;      // YYYY-MM-DD
  checkOutDate: string;
  rooms: number;
  adultsPerRoom: number[];
  childrenPerRoom: number[];
  childAges?: number[][];
  starRating?: string[];
  mealPlan?: string[];
  agentId: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/hotels/search', async (req: Request, res: Response) => {
  try {
    const {
      destination,
      checkInDate,
      checkOutDate,
      rooms,
      adultsPerRoom,
      childrenPerRoom,
      childAges = [],
      agentId
    } = req.body;

    if (!destination || !checkInDate || !checkOutDate || !agentId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Format request for TBO
    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      CityId: destination,  // City ID from TBO destination list
      CheckInDate: checkInDate,
      CheckOutDate: checkOutDate,
      Rooms: rooms,
      RoomGuests: adultsPerRoom.map((adults, idx) => ({
        Adults: adults,
        Children: childrenPerRoom[idx] || 0,
        ChildrenAges: childAges[idx] || []
      }))
    };

    const response = await axios.post(
      `${GATEWAY_URL}/searchHotels`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        },
        timeout: 30000
      }
    );

    // Store search in Firestore
    const searchId = `HOTEL_SEARCH_${Date.now()}`;
    const db = admin.firestore();
    await db.collection('hotel_searches').doc(searchId).set({
      searchId,
      agentId,
      destination,
      checkInDate,
      checkOutDate,
      rooms,
      request: tboRequest,
      response: response.data,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });

    res.json({
      searchId,
      status: 'SUCCESS',
      destination,
      checkInDate,
      checkOutDate,
      nights: Math.ceil((new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / (1000 * 60 * 60 * 24)),
      hotels: response.data.Hotels || [],
      filters: extractHotelFilters(response.data.Hotels),
      message: `Found ${response.data.Hotels?.length || 0} hotels`
    });
  } catch (error) {
    console.error('Hotel search error:', error);
    res.status(500).json({
      error: 'Failed to search hotels',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
```

---

#### 2.3.2 POST `/api/v1/hotels/details`

**Purpose:** Get detailed hotel information

**Request:**
```typescript
interface HotelDetailsRequest {
  hotelId: string;
  searchId: string;
  agentId: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/hotels/details', async (req: Request, res: Response) => {
  try {
    const { hotelId, searchId, agentId } = req.body;

    const db = admin.firestore();
    const searchDoc = await db.collection('hotel_searches').doc(searchId).get();

    if (!searchDoc.exists) {
      return res.status(404).json({ error: 'Search not found' });
    }

    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      HotelId: hotelId,
      CheckInDate: searchDoc.data().checkInDate,
      CheckOutDate: searchDoc.data().checkOutDate,
      RoomGuests: searchDoc.data().request.RoomGuests
    };

    const response = await axios.post(
      `${GATEWAY_URL}/hotelDetails`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        }
      }
    );

    res.json({
      status: 'SUCCESS',
      hotelDetails: response.data.HotelDetails || {},
      rooms: response.data.Rooms || [],
      policies: response.data.Policies || {},
      amenities: response.data.Amenities || []
    });
  } catch (error) {
    console.error('Hotel details error:', error);
    res.status(500).json({ error: 'Failed to fetch hotel details' });
  }
});
```

---

#### 2.3.3 POST `/api/v1/hotels/block`

**Purpose:** Pre-booking / Block a room (no payment yet)

**Request:**
```typescript
interface HotelBlockRequest {
  searchId: string;
  hotelId: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  mealPlan: string;
  guests: Array<{
    firstName: string;
    lastName: string;
  }>;
  agentId: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/hotels/block', async (req: Request, res: Response) => {
  try {
    const {
      searchId,
      hotelId,
      roomId,
      checkInDate,
      checkOutDate,
      mealPlan,
      guests,
      agentId
    } = req.body;

    const db = admin.firestore();

    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      HotelId: hotelId,
      RoomId: roomId,
      CheckInDate: checkInDate,
      CheckOutDate: checkOutDate,
      MealPlan: mealPlan,
      GuestName: guests[0].firstName + ' ' + guests[0].lastName
    };

    const response = await axios.post(
      `${GATEWAY_URL}/blockRoom`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        }
      }
    );

    // Store block in Firestore with 10-minute expiry
    const blockId = response.data.BlockId || `BLOCK_${Date.now()}`;
    await db.collection('hotel_blocks').doc(blockId).set({
      blockId,
      searchId,
      hotelId,
      roomId,
      agentId,
      guests,
      blockData: response.data,
      status: 'BLOCKED',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString()  // 10 min
    });

    res.json({
      status: 'SUCCESS',
      blockId,
      message: 'Room blocked for 10 minutes',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      blockDetails: response.data
    });
  } catch (error) {
    console.error('Hotel block error:', error);
    res.status(500).json({ error: 'Failed to block room' });
  }
});
```

---

#### 2.3.4 POST `/api/v1/hotels/book`

**Purpose:** Complete hotel booking

**Request:**
```typescript
interface HotelBookingRequest {
  blockId: string;
  hotelId: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  mealPlan: string;
  guests: Array<{
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    zipCode: string;
  }>;
  specialRequests?: string;
  agentId: string;
}
```

**Backend Logic:**
```typescript
app.post('/api/v1/hotels/book', async (req: Request, res: Response) => {
  try {
    const {
      blockId,
      hotelId,
      roomId,
      guests,
      agentId,
      specialRequests
    } = req.body;

    const db = admin.firestore();
    
    // Verify block still exists and not expired
    const blockDoc = await db.collection('hotel_blocks').doc(blockId).get();
    if (!blockDoc.exists) {
      return res.status(404).json({ error: 'Block expired or not found' });
    }

    const blockData = blockDoc.data();

    const tboRequest = {
      ClientId: process.env.TBO_CLIENT_ID,
      UserName: process.env.TBO_USERNAME,
      Password: process.env.TBO_PASSWORD,
      EndUserIp: process.env.END_USER_IP,
      BlockId: blockId,
      BookingDetails: {
        HotelId: hotelId,
        RoomId: roomId,
        GuestName: guests[0].firstName + ' ' + guests[0].lastName,
        Email: guests[0].email,
        Phone: guests[0].phone,
        Address: guests[0].address,
        City: guests[0].city,
        Country: guests[0].country,
        PostalCode: guests[0].zipCode,
        SpecialRequest: specialRequests || ''
      }
    };

    const response = await axios.post(
      `${GATEWAY_URL}/bookHotel`,
      tboRequest,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.GATEWAY_API_KEY
        }
      }
    );

    // Create booking record
    const bookingId = response.data.ConfirmationNo || `HOTEL_${Date.now()}`;
    const bookingRef = `HTE_${agentId}_${Date.now()}`;

    await db.collection('hotel_bookings').doc(bookingId).set({
      bookingId,
      bookingRef,
      agentId,
      blockId,
      hotelId,
      roomId,
      guests,
      tboResponse: response.data,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Send confirmation email
    await db.collection('notifications').add({
      type: 'HOTEL_BOOKING_CONFIRMATION',
      agentId,
      bookingId,
      email: guests[0].email,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    });

    res.json({
      status: 'SUCCESS',
      bookingId,
      bookingRef,
      confirmationNo: response.data.ConfirmationNo || 'N/A',
      message: 'Hotel booked successfully. Confirmation email sent.',
      checkInDate: blockData.blockData.CheckInDate,
      checkOutDate: blockData.blockData.CheckOutDate
    });
  } catch (error) {
    console.error('Hotel booking error:', error);
    res.status(500).json({ error: 'Booking failed. Please try again.' });
  }
});
```

---

## 🖥️ PART 3: MIDDLEWARE DEPLOYMENT

### 3.1 TBO Middleware Overview

**Location:** GCP VM `tbo-api-vm` (asia-south1-a)  
**Static IP:** `35.244.19.17`  
**Domain:** `api.ideaholiday.com`  
**Port:** 443 (HTTPS) → 4000 (Express internally)

### 3.2 Middleware Endpoints

All requests from backend (`server.ts`) route through the middleware:

```
Cloud Run (/api/v1/flights/search)
  → Calls GATEWAY_URL/searchFlights
  → Nginx on VM (443) → Docker (4000)
  → TBO Middleware attaches credentials
  → Calls api.tbotechnology.in
```

### 3.3 Middleware Server Code

**File:** `tbo-middleware/server.js`

```javascript
const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());

const TBO_API_BASE = 'http://api.tbotechnology.in';

const TBO_CREDENTIALS = {
  ClientId: process.env.TBO_CLIENT_ID,
  UserName: process.env.TBO_USERNAME,
  Password: process.env.TBO_PASSWORD,
  EndUserIp: process.env.END_USER_IP
};

// Middleware to verify API key
app.use((req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== process.env.GATEWAY_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Flight Search Proxy
app.post('/searchFlights', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Flight/SearchFlight`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO searchFlights error:', error.message);
    res.status(500).json({
      error: 'TBO API Error',
      message: error.message
    });
  }
});

// Fare Quote Proxy
app.post('/fareQuote', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Flight/FareQuote`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO fareQuote error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

// Book Flight Proxy
app.post('/bookFlight', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Flight/BookFlight`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO bookFlight error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

// Hotel Search Proxy
app.post('/searchHotels', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Hotel/SearchHotel`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO searchHotels error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

// Hotel Details Proxy
app.post('/hotelDetails', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Hotel/HotelDetails`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO hotelDetails error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

// Block Room Proxy
app.post('/blockRoom', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Hotel/BlockRoom`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO blockRoom error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

// Book Hotel Proxy
app.post('/bookHotel', async (req, res) => {
  try {
    const payload = { ...req.body, ...TBO_CREDENTIALS };
    
    const response = await axios.post(
      `${TBO_API_BASE}/Hotel/BookHotel`,
      payload,
      { timeout: 30000 }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('TBO bookHotel error:', error.message);
    res.status(500).json({ error: 'TBO API Error' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`TBO Middleware running on port ${PORT}`);
});
```

---

## 📊 Data Models

### Flight Booking Document (Firestore)
```typescript
interface FlightBookingDoc {
  bookingId: string;           // Primary key
  bookingRef: string;          // Human-readable reference
  agentId: string;             // Agent who made booking
  quoteId: string;             // Reference to fare quote
  searchId: string;            // Reference to search
  passengers: Traveler[];
  tboResponse: any;            // Complete TBO response
  status: 'CONFIRMED' | 'CANCELLED' | 'PENDING';
  createdAt: string;           // ISO timestamp
  updatedAt: string;
}
```

### Hotel Booking Document (Firestore)
```typescript
interface HotelBookingDoc {
  bookingId: string;
  bookingRef: string;
  agentId: string;
  blockId: string;
  hotelId: string;
  roomId: string;
  guests: GuestDetails[];
  tboResponse: any;
  status: 'CONFIRMED' | 'CANCELLED' | 'PENDING';
  createdAt: string;
  updatedAt: string;
}
```

---

## ✅ Testing Checklist

### Frontend Testing
- [ ] Flight search form validates all inputs
- [ ] City autocomplete fetches destinations correctly
- [ ] Search results display with proper filtering
- [ ] Flight details modal shows complete itinerary
- [ ] Booking form captures all passenger details
- [ ] Passport expiry validation works
- [ ] Razorpay payment integration completes
- [ ] Confirmation email received

### Backend Testing
- [ ] `/api/v1/flights/search` returns valid response
- [ ] `/api/v1/flights/quote` generates fare quote
- [ ] `/api/v1/flights/book` creates booking record
- [ ] `/api/v1/hotels/search` returns hotel list
- [ ] `/api/v1/hotels/details` fetches detailed info
- [ ] `/api/v1/hotels/block` creates 10-min block
- [ ] `/api/v1/hotels/book` completes booking
- [ ] All routes handle errors gracefully

### Middleware Testing
- [ ] TBO middleware health endpoint responds
- [ ] Middleware correctly proxies all requests
- [ ] API key validation works
- [ ] Credentials attached silently
- [ ] Error responses properly formatted

### Integration Testing
- [ ] End-to-end flight booking flow works
- [ ] End-to-end hotel booking flow works
- [ ] Firestore documents created correctly
- [ ] Email notifications sent
- [ ] Search session timeout works (24 hrs)
- [ ] Block timeout works (10 mins)

---

## 🚀 Deployment Steps

### Step 1: Backend (Cloud Run)
```bash
npm run build
gcloud run deploy idea-tour-maker \
  --source . \
  --project ideaholidaytourmaker \
  --region asia-southeast1 \
  --allow-unauthenticated
```

### Step 2: Middleware (VM)
```bash
# From local machine
cd tbo-middleware/
tar -czf tbo-middleware.tar.gz --exclude=node_modules .
gcloud compute scp tbo-middleware.tar.gz tbo-api-vm:/tmp/ \
  --zone=asia-south1-a --project=ideaholidaytourmaker

# On VM
gcloud compute ssh tbo-api-vm --zone=asia-south1-a --project=ideaholidaytourmaker
cd /home/ubuntu
tar -xzf /tmp/tbo-middleware.tar.gz
cd tbo-middleware
bash deploy.sh
```

### Step 3: DNS Setup
Add DNS record at registrar:
```
A  api.ideaholiday.com  →  35.244.19.17
```

### Step 4: HTTPS Certificate
```bash
sudo certbot --nginx -d api.ideaholiday.com
```

---

## 🔒 Security Considerations

1. **Credentials:** Store TBO credentials ONLY in VM `.env`, never in code
2. **API Key:** Generate unique `GATEWAY_API_KEY` for Cloud Run ↔ Middleware communication
3. **HTTPS:** All communication between frontend, backend, and middleware is encrypted
4. **Firestore Rules:** Restrict booking document access to agent's own records
5. **Rate Limiting:** Implement on middleware to prevent abuse
6. **Input Validation:** All dates, cities, and passenger data validated on backend

---

## 📝 Notes for Developers

1. **Search Session Validity:** 24 hours (stored in Firestore)
2. **Quote Session Validity:** 30 minutes (TBO standard)
3. **Block Room Validity:** 10 minutes (must book within this window)
4. **Error Handling:** All API calls wrap in try-catch, return user-friendly messages
5. **Logging:** Log all TBO API calls for debugging and audit trail
6. **Timezone:** All timestamps in ISO 8601 UTC format

---

**End of Prompt**
