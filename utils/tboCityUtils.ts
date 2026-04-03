/**
 * Normalizes city names for consistent mapping and search.
 */
export const normalizeCityName = (name: string): string => {
    if (!name) return '';
    return name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ');
};

/**
 * Common city aliases to handle variations in user input or API differences.
 */
export const CITY_ALIAS_MAP: Record<string, string> = {
    'bombay': 'mumbai',
    'bengaluru': 'bangalore',
    'madras': 'chennai',
    'calcutta': 'kolkata',
    'gurgaon': 'gurugram',
    'benares': 'varanasi',
    'banaras': 'varanasi',
    'kashi': 'varanasi',
    'prayagraj': 'allahabad',
    'pondicherry': 'puducherry',
    'cochin': 'kochi',
    'trivandrum': 'thiruvananthapuram',
    'baroda': 'vadodara',
    'gauhati': 'guwahati',
    'krung thep': 'bangkok',
    'krung thep maha nakhon': 'bangkok',
    'saigon': 'ho chi minh city',
    'peking': 'beijing',
    'canton': 'guangzhou',
};

/**
 * Resolves a city name to its primary canonical name if an alias exists.
 */
export const resolveCityAlias = (name: string): string => {
    const normalized = normalizeCityName(name);
    return CITY_ALIAS_MAP[normalized] || normalized;
};
