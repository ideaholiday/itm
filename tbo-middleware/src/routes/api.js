import express from 'express';
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import { logger } from '../logging/logger.js';

const router = express.Router();

const TBO_CONFIG = {
    clientId: (process.env.TBO_CLIENT_ID || process.env.TBO_CLIENTID || process.env.TBO_CLIENT || process.env.CLIENT_ID || '').trim(),
    userName: (process.env.TBO_USERNAME || process.env.TBO_USER_NAME || process.env.USER_NAME || '').trim(),
    password: (process.env.TBO_PASSWORD || '').trim(),
    endUserIp: (process.env.TBO_END_USER_IP || process.env.END_USER_IP || process.env.TBO_IP || '').trim()
};

const hasLikelyPlaceholderTboConfig = () => {
    const client = TBO_CONFIG.clientId.toLowerCase();
    const user = TBO_CONFIG.userName.toLowerCase();
    const pass = TBO_CONFIG.password;
    return client === 'tboprod' || user === 'multi.1' || pass === 'multi@1234';
};

const GATEWAY_API_KEY = (process.env.GATEWAY_API_KEY || '').trim();

const URLS = {
    authenticate: 'https://api.travelboutiqueonline.com/SharedAPI/SharedData.svc/rest/Authenticate',
    flightSearch: 'https://tboapi.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/Search',
    fareRule: 'https://tboapi.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/FareRule',
    fareQuote: 'https://tboapi.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/FareQuote',
    ssr: 'https://tboapi.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/SSR',
    calendarFare: 'https://tboapi.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/GetCalendarFare',
    bookFlight: 'https://booking.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/Book',
    ticketFlight: 'https://booking.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/Ticket',
    flightBookingDetails: 'https://booking.travelboutiqueonline.com/AirAPI_V10/AirService.svc/rest/GetBookingDetails',
    hotelSearch: 'https://api.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GetHotelResult',
    hotelRoom: 'https://api.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GetHotelRoom',
    hotelInfo: 'https://api.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GetHotelInfo',
    blockRoom: 'https://api.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/BlockRoom',
    bookHotel: 'https://hotelbooking.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/Book',
    generateVoucher: 'https://hotelbooking.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GenerateVoucher',
    hotelBookingDetails: 'https://hotelbooking.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GetBookingDetail',
    destinationSearchStaticData: (process.env.TBO_DESTINATION_STATIC_URL || 'https://api.travelboutiqueonline.com/SharedAPI/StaticData.svc/rest/GetDestinationSearchStaticData').trim()
};

const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { error: 'Too many requests, please try again later.' }
});

const requireApiKey = (req, res, next) => {
    const apiKey = req.header('X-API-KEY');
    if (!apiKey || apiKey !== GATEWAY_API_KEY) {
        return res.status(401).json({ error: 'Unauthorized: Invalid API Key' });
    }
    next();
};

class TokenManager {
    constructor() {
        this.tokenId = null;
        this.expiresAt = 0;
        this.authPromise = null;
    }

    hasValidConfig() {
        return Boolean(TBO_CONFIG.clientId && TBO_CONFIG.userName && TBO_CONFIG.password && TBO_CONFIG.endUserIp);
    }

    async getToken() {
        if (this.tokenId && Date.now() < this.expiresAt) {
            return this.tokenId;
        }

        if (this.authPromise) {
            return this.authPromise;
        }

        this.authPromise = this.authenticate();
        try {
            return await this.authPromise;
        } finally {
            this.authPromise = null;
        }
    }

    async authenticate() {
        if (!this.hasValidConfig()) {
            throw new Error('TBO credentials are not configured on the gateway VM.');
        }

        if (hasLikelyPlaceholderTboConfig()) {
            logger.warn('Likely placeholder TBO credentials detected. Update middleware .env with production values.');
        }

        logger.info('Fetching TBO authenticate token');

        const payload = {
            ClientId: TBO_CONFIG.clientId,
            UserName: TBO_CONFIG.userName,
            Password: TBO_CONFIG.password,
            EndUserIp: TBO_CONFIG.endUserIp
        };

        const response = await axios.post(URLS.authenticate, payload, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 30000
        });

        const responseBody = response.data || {};
        const errorCode = responseBody?.Error?.ErrorCode;
        if (errorCode && errorCode !== 0) {
            const errorMessage = responseBody?.Error?.ErrorMessage || 'TBO authentication failed';
            if (/client.+not valid/i.test(errorMessage)) {
                throw new Error(`${errorMessage}. Verify TBO_CLIENT_ID in middleware environment configuration.`);
            }
            throw new Error(errorMessage);
        }

        if (!responseBody?.TokenId) {
            throw new Error('TBO authentication did not return TokenId');
        }

        this.tokenId = responseBody.TokenId;
        this.expiresAt = Date.now() + (11 * 60 * 60 * 1000);
        return this.tokenId;
    }
}

const tokenManager = new TokenManager();

const ensureObjectPayload = (payload) => {
    if (!payload || Array.isArray(payload) || typeof payload !== 'object') {
        throw new Error('Request body must be a JSON object.');
    }
    return payload;
};

const redactPayloadForLog = (value) => {
    try {
        return JSON.parse(JSON.stringify(value));
    } catch {
        return { note: 'Payload could not be serialized for logging.' };
    }
};

const validateJsonPayload = (payload) => {
    JSON.stringify(payload);
    return payload;
};

const LEGACY_HOTEL_CITY_ID_FIXES = {
    '111756': '130443',
    '109594': '111124',
    '118228': '145710',
    '110695': '127343',
    '130445': '144306',
    '130447': '111124',
    '130449': '145710',
    '130448': '127343',
    '149221': '144092',
    '132715': '132068',
    '134107': '131529',
    '140927': '138703',
    '125114': '124015',
    '115201': '124943'
};

const toDdMmYyyy = (inputDate) => {
    const raw = String(inputDate || '').trim();
    if (!raw) return '';
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
    const ymdMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ymdMatch) {
        return `${ymdMatch[3]}/${ymdMatch[2]}/${ymdMatch[1]}`;
    }
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
        const dd = String(parsed.getDate()).padStart(2, '0');
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const yyyy = parsed.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
    }
    return raw;
};

const normalizeHotelCityId = (value) => {
    const id = String(value || '').trim();
    if (!id) return null;
    const fixed = LEGACY_HOTEL_CITY_ID_FIXES[id] || id;
    if (!/^\d+$/.test(fixed)) return null;
    return Number(fixed);
};

const normalizeHotelSearchPayload = (payload) => {
    if (payload.PaxRooms || payload.HotelSearchRequest) {
        return payload;
    }

    const cityId = normalizeHotelCityId(payload.CityId || payload.cityId || payload.destination);
    if (!cityId) {
        throw new Error('CityId is required and must be numeric for hotel search.');
    }

    const checkInDate = toDdMmYyyy(payload.CheckInDate || payload.checkInDate || payload.checkIn);
    if (!checkInDate) {
        throw new Error('CheckInDate is required for hotel search.');
    }

    const noOfRooms = Number(payload.NoOfRooms || payload.rooms || (Array.isArray(payload.RoomGuests) ? payload.RoomGuests.length : 0) || 1);
    const roomGuests = Array.isArray(payload.RoomGuests)
        ? payload.RoomGuests.map((roomGuest) => ({
            NoOfAdults: Number(roomGuest?.NoOfAdults) || 1,
            NoOfChild: Number(roomGuest?.NoOfChild) || 0,
            ChildAge: Array.isArray(roomGuest?.ChildAge) ? roomGuest.ChildAge : []
        }))
        : [];

    return {
        ...payload,
        CheckInDate: checkInDate,
        CityId: cityId,
        NoOfRooms: noOfRooms,
        RoomGuests: roomGuests
    };
};

const normalizeCitySearchValue = (value) => String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();

const normalizeHotelCityPayload = (payload) => ({
    SearchTerm: String(payload.searchTerm || payload.SearchTerm || payload.SearchText || payload.CityName || '').trim(),
    CountryCode: String(payload.countryCode || payload.CountryCode || '').trim().toUpperCase(),
    ReturnNewCityCodes: payload.ReturnNewCityCodes ?? payload.returnNewCityCodes ?? true
});

const mapDestinationToCityRecord = (destination) => {
    const cityName = String(destination?.CityName || destination?.cityName || destination?.Name || destination?.name || '').trim();
    const cityId = String(destination?.DestinationId || destination?.CityId || destination?.CityCode || destination?.id || '').trim();
    if (!cityName || !cityId || !/^\d+$/.test(cityId)) {
        return null;
    }

    const rawType = Number(destination?.Type);
    return {
        CityId: cityId,
        CityCode: cityId,
        DestinationId: Number(cityId),
        CityName: cityName,
        CountryCode: String(destination?.CountryCode || destination?.countryCode || '').trim().toUpperCase(),
        CountryName: String(destination?.CountryName || destination?.countryName || destination?.Country || '').trim(),
        StateProvince: String(destination?.StateProvince || destination?.stateProvince || '').trim(),
        Type: Number.isFinite(rawType) ? rawType : undefined
    };
};

const transformDestinationResponseToCityList = (sourceData, requestPayload = {}) => {
    const rawDestinations = Array.isArray(sourceData?.Destinations)
        ? sourceData.Destinations
        : Array.isArray(sourceData?.DestinationList)
            ? sourceData.DestinationList
            : Array.isArray(sourceData?.CityList)
                ? sourceData.CityList
                : [];

    const searchTerm = normalizeCitySearchValue(requestPayload.SearchTerm || requestPayload.SearchText || requestPayload.CityName);
    const requestedCountryCode = String(requestPayload.CountryCode || '').trim().toUpperCase();

    let cityList = rawDestinations
        .map(mapDestinationToCityRecord)
        .filter(Boolean);

    if (requestedCountryCode) {
        cityList = cityList.filter((city) => !city.CountryCode || city.CountryCode === requestedCountryCode);
    }

    // Type 1 is city-level destination; keep legacy rows when supplier omits Type.
    cityList = cityList.filter((city) => city.Type === undefined || city.Type === 1);

    if (searchTerm) {
        cityList = cityList.filter((city) => {
            const name = normalizeCitySearchValue(city.CityName);
            const state = normalizeCitySearchValue(city.StateProvince);
            return name.includes(searchTerm) || state.includes(searchTerm);
        });
    }

    cityList.sort((a, b) => {
        if (searchTerm) {
            const aStarts = normalizeCitySearchValue(a.CityName).startsWith(searchTerm);
            const bStarts = normalizeCitySearchValue(b.CityName).startsWith(searchTerm);
            if (aStarts !== bStarts) return aStarts ? -1 : 1;
        }
        return a.CityName.localeCompare(b.CityName);
    });

    const deduped = [];
    const seen = new Set();
    for (const city of cityList) {
        if (seen.has(city.CityId)) continue;
        seen.add(city.CityId);
        deduped.push(city);
    }

    return {
        ...(sourceData || {}),
        CityList: deduped,
        cityList: deduped
    };
};

const normalizeBlockRoomPayload = (payload) => {
    if (!Array.isArray(payload?.HotelRoomsDetails)) {
        return payload;
    }

    return {
        ...payload,
        HotelRoomsDetails: payload.HotelRoomsDetails.map((room) => {
            if (!room || typeof room !== 'object') {
                return room;
            }

            if (typeof room.SmokingPreference === 'string') {
                return {
                    ...room,
                    SmokingPreference: 0
                };
            }

            return room;
        })
    };
};

const buildTboPayload = async (payload, options = {}) => {
    const normalizedPayload = ensureObjectPayload(payload);
    const finalPayload = {
        ...(options.includeAuth === false ? {} : {
            EndUserIp: TBO_CONFIG.endUserIp,
            TokenId: await tokenManager.getToken()
        }),
        ...normalizedPayload
    };

    return validateJsonPayload(finalPayload);
};

const callTbo = async (routeName, url, payload, options = {}) => {
    const outboundPayload = await buildTboPayload(payload, options);

    logger.info('TBO outbound request', {
        routeName,
        url,
        payload: redactPayloadForLog(outboundPayload)
    });

    try {
        const response = await axios.post(url, outboundPayload, {
            headers: { 'Content-Type': 'application/json' },
            timeout: options.timeout || 60000
        });

        logger.info('TBO inbound response', {
            routeName,
            status: response.status,
            bodyPreview: JSON.stringify(response.data).slice(0, 1000)
        });

        return response.data;
    } catch (error) {
        logger.error('TBO call failed', {
            routeName,
            url,
            status: error.response?.status,
            message: error.message,
            response: redactPayloadForLog(error.response?.data)
        });
        throw error;
    }
};

const proxyPost = (path, routeName, url, options = {}) => {
    router.post(path, async (req, res, next) => {
        try {
            const payload = options.transform ? options.transform(req.body || {}) : (req.body || {});
            const data = await callTbo(routeName, url, payload, options);
            res.json(data);
        } catch (error) {
            next(error);
        }
    });
};

router.use(apiRateLimiter);
router.use(requireApiKey);

proxyPost('/searchFlights', 'searchFlights', URLS.flightSearch);
proxyPost('/fareRule', 'fareRule', URLS.fareRule);
proxyPost('/fareQuote', 'fareQuote', URLS.fareQuote);
proxyPost('/ssr', 'ssr', URLS.ssr);
proxyPost('/getCalendarFare', 'getCalendarFare', URLS.calendarFare);
proxyPost('/bookFlight', 'bookFlight', URLS.bookFlight, { timeout: 90000 });
proxyPost('/ticketFlight', 'ticketFlight', URLS.ticketFlight, { timeout: 90000 });
proxyPost('/getBookingDetails', 'getBookingDetails', URLS.flightBookingDetails);

const handleDestinationCityLookup = async (req, res, next) => {
    try {
        const payload = normalizeHotelCityPayload(req.body || {});
        const supplierData = await callTbo(
            'destinationSearchStaticData',
            URLS.destinationSearchStaticData,
            payload,
            { timeout: 90000 }
        );
        res.json(transformDestinationResponseToCityList(supplierData, payload));
    } catch (error) {
        next(error);
    }
};

router.post('/hotelCityList', handleDestinationCityLookup);
router.post('/destinationCities', handleDestinationCityLookup);
proxyPost('/searchHotels', 'searchHotels', URLS.hotelSearch, { transform: normalizeHotelSearchPayload, timeout: 90000 });
proxyPost('/hotelRoom', 'hotelRoom', URLS.hotelRoom);
proxyPost('/hotelDetails', 'hotelDetails', URLS.hotelRoom);
proxyPost('/hotelInfo', 'hotelInfo', URLS.hotelInfo);
proxyPost('/blockRoom', 'blockRoom', URLS.blockRoom, { transform: normalizeBlockRoomPayload, timeout: 90000 });
proxyPost('/bookHotel', 'bookHotel', URLS.bookHotel, { timeout: 90000 });
proxyPost('/generateVoucher', 'generateVoucher', URLS.generateVoucher);
proxyPost('/getHotelBookingDetails', 'getHotelBookingDetails', URLS.hotelBookingDetails);

export default router;
