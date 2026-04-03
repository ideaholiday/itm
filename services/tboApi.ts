import axios from 'axios';

const TBO_API_BASE = import.meta.env.VITE_TBO_API_URL || '/api/v1/tbo';
const APP_API_BASE = '/api/v1';

// Payload shape used by app UI for backend search endpoint
export interface FlightSearchPayload {
    departureCity: string;
    arrivalCity: string;
    departureDate: string;
    returnDate?: string | null;
    adults: number;
    children: number;
    infants: number;
    cabin?: string;
    agentId: string;
    tripType?: string;
}

export interface HotelSearchPayload {
    destination: string;
    destinationLabel?: string;
    checkIn?: string;
    checkInDate?: string;
    checkOut?: string;
    checkOutDate?: string;
    countryCode?: string;
    rooms: number;
    guestsPerRoom?: number;
    adultsPerRoom?: number[];
    childrenPerRoom?: number[];
    agentId?: string;
    priceMin?: number;
    priceMax?: number;
    starRating?: number;
    page?: number;
    limit?: number;
    sortBy?: string;
}

export interface HotelDetailsPayload {
    hotelId: string;
    checkIn?: string;
    checkInDate?: string;
    checkOut?: string;
    checkOutDate?: string;
    rooms: number;
    guestsPerRoom?: number;
    adultsPerRoom?: number[];
    childrenPerRoom?: number[];
    searchId?: string;
    traceId?: string;
    resultIndex?: number;
}

export interface HotelBlockPayload {
    hotelId: string;
    selectedRoom: any;
    searchId: string;
    resultIndex: number;
    price: number;
    agentId?: string;
    specialRequests?: string;
}

export interface HotelBookPayload {
    bookingId: string;
    agentId: string;
    guests: any[];
}

export interface FlightQuotePayload {
    searchId: string;
    selectedFlightId: string;
    adults: number;
    children: number;
    infants: number;
    agentId: string;
}

export interface FlightPassengerPayload {
    title: string;
    firstName: string;
    lastName: string;
    passengerType: string;
    dateOfBirth: string;
    passportNo: string;
    passportExpiry: string;
    nationality: string;
    phone: string;
    email: string;
}

export interface FlightBookPayload {
    quoteId: string;
    searchId: string;
    passengers: FlightPassengerPayload[];
    contactPhone: string;
    contactEmail: string;
    agentId: string;
    guestName: string;
}

export const tboApi = {
    // ─── FLIGHTS ─────────────────────────────────────────────────────────────
    searchFlights: async (payload: FlightSearchPayload) => {
        const response = await axios.post('/api/v1/flights/search', payload);
        return response.data;
    },

    fareQuote: async (payload: FlightQuotePayload) => {
        const response = await axios.post('/api/v1/flights/quote', payload);
        return response.data;
    },

    bookFlight: async (payload: FlightBookPayload) => {
        const response = await axios.post('/api/v1/flights/book', payload);
        return response.data;
    },

    ticketFlight: async (pnr: string, bookingId: string) => {
        const response = await axios.post(`${APP_API_BASE}/flights/ticket`, { pnr, bookingId });
        return response.data;
    },

    createBookingDoc: async (bookingData: any) => {
        const response = await axios.post(`${APP_API_BASE}/flights/booking/create`, bookingData);
        return response.data;
    },

    payViaWallet: async (agentId: string, bookingId: string, amount: number) => {
        const response = await axios.post(`${APP_API_BASE}/flights/payment/wallet`, { agentId, bookingId, amount });
        return response.data;
    },

    createRazorpayOrder: async (agentId: string, bookingId: string, amount: number) => {
        const response = await axios.post(`${APP_API_BASE}/flights/payment/razorpay/create-order`, { agentId, bookingId, amount });
        return response.data;
    },

    verifyPayment: async (paymentData: any) => {
        const response = await axios.post(`${APP_API_BASE}/flights/payment/razorpay/verify`, paymentData);
        return response.data;
    },

    saveFlightSelection: async (selectionData: any) => {
        const response = await axios.post(`${APP_API_BASE}/flights/selection/save`, selectionData);
        return response.data;
    },

    getFlightSelection: async (selectionId: string) => {
        const response = await axios.get(`${APP_API_BASE}/flights/selection/${selectionId}`);
        return response.data;
    },

    refreshSearchSession: async (queryParams: any, originalFlight?: any) => {
        const response = await axios.post(`${APP_API_BASE}/flights/search/refresh-session`, { queryParams, originalFlight });
        return response.data;
    },

    ssr: async (payload: any) => {
        const response = await axios.post('/api/v1/flights/ssr', payload);
        return response.data;
    },

    fareRule: async (payload: any) => {
        const response = await axios.post('/api/v1/flights/fareRule', payload);
        return response.data;
    },

    getBookingDetails: async (payload: any) => {
        const response = await axios.post(`${TBO_API_BASE}/getBookingDetails`, payload);
        return response.data;
    },

    // ─── HOTELS ──────────────────────────────────────────────────────────────
    searchHotels: async (payload: HotelSearchPayload) => {
        const response = await axios.post('/api/agent/hotels/search', payload);
        return response.data;
    },

    hotelDetails: async (hotelId: string, params: Omit<HotelDetailsPayload, 'hotelId'>) => {
        const response = await axios.get(`/api/agent/hotels/${hotelId}`, { params });
        return response.data;
    },

    blockRoom: async (payload: HotelBlockPayload) => {
        const response = await axios.post('/api/agent/hotels/block-room', payload);
        return response.data;
    },

    confirmBooking: async (payload: HotelBookPayload) => {
        const response = await axios.post('/api/agent/hotels/confirm-booking', payload);
        return response.data;
    },

    // Kept for backward compatibility or existing components
    createHotelBookingDoc: async (payload: any) => {
        const response = await axios.post('/api/v1/hotels/booking/create', payload);
        return response.data;
    },

    payHotelViaWallet: async (bookingId: string, amount: number, agentId: string, passengers: any) => {
        const response = await axios.post('/api/v1/hotels/payment/wallet', { bookingId, amount, agentId, passengers });
        return response.data;
    },

    createHotelRazorpayOrder: async (bookingId: string, amount: number, agentId: string) => {
        const response = await axios.post('/api/v1/hotels/payment/razorpay/create-order', { bookingId, amount, agentId });
        return response.data;
    },

    verifyHotelPayment: async (paymentData: any) => {
        const response = await axios.post('/api/v1/hotels/payment/razorpay/verify', paymentData);
        return response.data;
    },
    
    getHotelBooking: async (bookingId: string) => {
        const response = await axios.get(`/api/agent/hotels/booking/${bookingId}`);
        return response.data;
    },
    getFlightBooking: async (bookingId: string) => {
        const response = await axios.get(`/api/agent/flights/booking/${bookingId}`);
        return response.data;
    },

    // ─── SUPPORTING LOOKUPS ────────────────────────────────────────────────
    getHotelCities: async (query: string, countryCode: string = 'IN') => {
        const response = await axios.get('/api/agent/hotels/cities', {
            params: { q: query, countryCode }
        });
        return response.data?.cities || [];
    },

};
