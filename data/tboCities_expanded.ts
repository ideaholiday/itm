export interface Airport {
    code: string;
    name: string;
    city: string;
    country: string;
}

export interface TboCity {
    id: string;
    name: string;
    country?: string;
    countryCode?: string;
}

export const POPULAR_AIRPORTS: Airport[] = []; // (Omitted for brevity, keep existing if needed)

export const POPULAR_CITIES: TboCity[] = [];
