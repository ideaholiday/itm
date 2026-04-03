import { City } from '../types';

// --- Distance & Time ---
export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    // Guard against undefined/NaN coordinates
    if (!lat1 || !lon1 || !lat2 || !lon2 || isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return 0;
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.3);
}

export function estimateTravelHours(distanceKm: number): number {
    return Math.round((distanceKm / 55) * 10) / 10; // avg 55 km/h Indian roads
}

export interface RouteLeg {
    from: City;
    to: City;
    distanceKm: number;
    travelHours: number;
}

export function calculateRouteLegs(cities: City[]): RouteLeg[] {
    const legs: RouteLeg[] = [];
    for (let i = 0; i < cities.length - 1; i++) {
        if (!cities[i] || !cities[i + 1]) continue;
        const d = haversineDistance(cities[i].latitude, cities[i].longitude, cities[i + 1].latitude, cities[i + 1].longitude);
        legs.push({ from: cities[i], to: cities[i + 1], distanceKm: d, travelHours: estimateTravelHours(d) });
    }
    return legs;
}

// --- Vehicle Pricing ---
export const VEHICLE_DATA: Record<string, { label: string; perKm: number; base: number; driverAllowance: number; capacity: string; icon: string }> = {
    sedan: { label: 'Sedan', perKm: 12, base: 2500, driverAllowance: 300, capacity: '4 Pax', icon: '🚗' },
    suv: { label: 'SUV', perKm: 16, base: 3500, driverAllowance: 350, capacity: '6 Pax', icon: '🚙' },
    tempo: { label: 'Tempo Traveller', perKm: 22, base: 5000, driverAllowance: 400, capacity: '12 Pax', icon: '🚐' },
    minibus: { label: 'Mini Bus', perKm: 30, base: 7000, driverAllowance: 500, capacity: '20 Pax', icon: '🚌' },
};

export interface VehicleCost {
    perKmTotal: number;
    driverTotal: number;
    tollParking: number;
    total: number;
}

export function calculateVehicleCost(totalKm: number, totalDays: number, vehicleKey: string, overrideRates?: any): VehicleCost {
    const v = overrideRates || VEHICLE_DATA[vehicleKey] || VEHICLE_DATA.sedan;
    const minKm = Math.max(totalKm, totalDays * 250);
    const perKmTotal = minKm * v.perKm;
    const driverTotal = totalDays * v.driverAllowance;
    const tollParking = totalDays * 500;
    return { perKmTotal, driverTotal, tollParking, total: perKmTotal + driverTotal + tollParking };
}

// --- Hotel Rates ---
export const HOTEL_RATES: Record<string, number> = {
    'Budget': 2500, '3 Star': 4000, '4 Star': 6500, '5 Star': 12000, 'Luxury': 25000,
};

// --- Sightseeing Defaults ---
export const DEFAULT_SIGHTSEEING: Record<string, { name: string; fee: number; duration: string }[]> = {
    'Delhi': [
        { name: 'Red Fort', fee: 35, duration: '1.5h' },
        { name: 'Qutub Minar', fee: 35, duration: '1h' },
        { name: 'India Gate', fee: 0, duration: '30min' },
        { name: 'Humayun\'s Tomb', fee: 35, duration: '1h' },
        { name: 'Lotus Temple', fee: 0, duration: '45min' },
        { name: 'Akshardham Temple', fee: 0, duration: '2h' },
        { name: 'Jama Masjid', fee: 0, duration: '45min' },
        { name: 'Chandni Chowk', fee: 0, duration: '1.5h' },
    ],
    'Agra': [
        { name: 'Taj Mahal', fee: 50, duration: '2h' },
        { name: 'Agra Fort', fee: 35, duration: '1.5h' },
        { name: 'Mehtab Bagh', fee: 25, duration: '1h' },
        { name: 'Fatehpur Sikri', fee: 40, duration: '2h' },
        { name: 'Itmad-ud-Daulah', fee: 25, duration: '1h' },
    ],
    'Jaipur': [
        { name: 'Amber Fort', fee: 100, duration: '2h' },
        { name: 'City Palace', fee: 200, duration: '1.5h' },
        { name: 'Hawa Mahal', fee: 50, duration: '30min' },
        { name: 'Jal Mahal', fee: 0, duration: '30min' },
        { name: 'Nahargarh Fort', fee: 50, duration: '1.5h' },
        { name: 'Jantar Mantar', fee: 50, duration: '1h' },
    ],
    'Udaipur': [
        { name: 'City Palace', fee: 300, duration: '2h' },
        { name: 'Lake Pichola Boat Ride', fee: 400, duration: '1h' },
        { name: 'Jagdish Temple', fee: 0, duration: '30min' },
        { name: 'Saheliyon Ki Bari', fee: 10, duration: '45min' },
    ],
    'Jodhpur': [
        { name: 'Mehrangarh Fort', fee: 100, duration: '2h' },
        { name: 'Jaswant Thada', fee: 30, duration: '45min' },
        { name: 'Umaid Bhawan Palace', fee: 100, duration: '1h' },
        { name: 'Clock Tower Market', fee: 0, duration: '1h' },
    ],
    'Varanasi': [
        { name: 'Ganga Aarti', fee: 0, duration: '1h' },
        { name: 'Boat Ride on Ganges', fee: 300, duration: '1h' },
        { name: 'Kashi Vishwanath Temple', fee: 0, duration: '1h' },
        { name: 'Sarnath', fee: 20, duration: '2h' },
    ],
    'Goa': [
        { name: 'Basilica of Bom Jesus', fee: 0, duration: '1h' },
        { name: 'Fort Aguada', fee: 0, duration: '1h' },
        { name: 'Dudhsagar Falls', fee: 400, duration: '4h' },
        { name: 'Anjuna Flea Market', fee: 0, duration: '2h' },
    ],
    'Manali': [
        { name: 'Solang Valley', fee: 0, duration: '3h' },
        { name: 'Rohtang Pass', fee: 500, duration: '5h' },
        { name: 'Hadimba Temple', fee: 0, duration: '1h' },
        { name: 'Old Manali', fee: 0, duration: '2h' },
    ],
    'Shimla': [
        { name: 'Mall Road', fee: 0, duration: '2h' },
        { name: 'Jakhoo Temple', fee: 0, duration: '1h' },
        { name: 'Christ Church', fee: 0, duration: '30min' },
        { name: 'Kufri', fee: 0, duration: '3h' },
    ],
    'Mussoorie': [
        { name: 'Kempty Falls', fee: 50, duration: '1.5h' },
        { name: 'Gun Hill', fee: 75, duration: '1h' },
        { name: 'Mall Road', fee: 0, duration: '2h' },
        { name: 'Lal Tibba', fee: 0, duration: '1h' },
    ],
};

// --- Day-wise Itinerary Generation ---
export interface WizardDay {
    day: number;
    date: string;
    cityName: string;
    title: string;
    description: string;
    isTransferDay: boolean;
    transferFrom?: string;
    transferTo?: string;
    transferKm?: number;
    sightseeing: string[];
    overnightCity: string;
    addedServices?: { 
        type: 'ACTIVITY' | 'TRANSFER' | 'HOTEL'; 
        id: string; 
        name: string; 
        cost: number; 
        currency: string; 
        description?: string; 
        imageUrl?: string;
        hotelCode?: string;
        roomCode?: string;
        resultIndex?: string;
        traceId?: string;
        checkIn?: string;
        nights?: number;
    }[];
}

export interface SightseeingItem {
    name: string;
    fee: number;
    selected: boolean;
    description?: string;
    duration?: string;
    imageUrl?: string;
    source?: 'catalog' | 'default';
    activityId?: string;
}

export interface CityNight {
    cityName: string;
    nights: number;
    sightseeing: SightseeingItem[];
}

export function generateDayWise(
    routeCities: City[],
    cityNights: CityNight[],
    startDate: string,
    legs: RouteLeg[]
): WizardDay[] {
    const days: WizardDay[] = [];
    let dayNum = 1;
    const date = new Date(startDate);
    const fmt = () => date.toISOString().split('T')[0];

    for (let i = 0; i < routeCities.length - 1; i++) {
        const fromCity = routeCities[i].name;
        const toCity = routeCities[i + 1].name;
        const leg = legs[i];
        const nightsInfo = cityNights.find(cn => cn.cityName === toCity);
        const nights = nightsInfo?.nights || 0;
        const selectedSight = nightsInfo?.sightseeing.filter(s => s.selected).map(s => s.name) || [];

        // Transfer day
        const legKm = leg?.distanceKm ?? 0;
        const legHours = leg?.travelHours ?? 0;
        const transferDay: WizardDay = {
            day: dayNum, date: fmt(), cityName: toCity,
            title: i === 0 ? `Departure from ${fromCity} → ${toCity}` : `${fromCity} → ${toCity}`,
            description: `Drive from ${fromCity} to ${toCity} (${legKm} km, ~${legHours}h).`,
            isTransferDay: true, transferFrom: fromCity, transferTo: toCity, transferKm: legKm,
            sightseeing: nights === 0 ? selectedSight.slice(0, 2) : [],
            overnightCity: nights > 0 ? toCity : (i < routeCities.length - 2 ? routeCities[i + 2].name : toCity),
        };
        days.push(transferDay);
        dayNum++; date.setDate(date.getDate() + 1);

        // Sightseeing days
        const sightPerDay = nights > 0 ? Math.ceil(selectedSight.length / Math.max(nights, 1)) : 0;
        for (let n = 0; n < nights; n++) {
            const isLast = n === nights - 1 && i < routeCities.length - 2;
            const daySights = selectedSight.slice(n * sightPerDay, (n + 1) * sightPerDay);
            days.push({
                day: dayNum, date: fmt(), cityName: toCity,
                title: `${toCity} Sightseeing${isLast ? ' & Checkout' : ''}`,
                description: daySights.length > 0 ? `Visit: ${daySights.join(', ')}.` : `Free day in ${toCity}.`,
                isTransferDay: false, sightseeing: daySights,
                overnightCity: isLast ? '' : toCity,
            });
            dayNum++; date.setDate(date.getDate() + 1);
        }
    }

    // If last city is same as first (return trip), last transfer day becomes departure
    if (days.length > 0) {
        const last = days[days.length - 1];
        if (last.isTransferDay && last.transferTo === routeCities[0].name) {
            last.title = `Return to ${routeCities[0].name}`;
            last.description += ' Tour concludes.';
            last.overnightCity = '';
        }
    }

    return days;
}
