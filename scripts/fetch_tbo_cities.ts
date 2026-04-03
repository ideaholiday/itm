import axios from 'axios';
import admin from 'firebase-admin';
import 'dotenv/config';

// Initialize Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        projectId: 'ideaholidaytourmaker'
    });
}
const db = admin.firestore();

const GATEWAY_URL = (process.env.GATEWAY_URL || 'http://api.ideaholiday.com').replace(/\/+$/, '');
const GATEWAY_API_KEY = process.env.GATEWAY_API_KEY || 'ideatourmaker2024';

const CITY_LIST_URL = `${GATEWAY_URL}/destinationCities`;

const POPULAR_CONFIG: Record<string, { priority: number, aliases?: string[] }> = {
    'delhi': { priority: 1, aliases: ['new delhi', 'ncr'] },
    'mumbai': { priority: 2, aliases: ['bombay'] },
    'bangalore': { priority: 3, aliases: ['bengaluru'] },
    'dubai': { priority: 4, aliases: ['dxb'] },
    'bangkok': { priority: 5, aliases: ['bkk'] },
    'singapore': { priority: 6, aliases: ['sin'] },
    'goa': { priority: 7, aliases: ['panjim', 'panaji'] },
    'phuket': { priority: 8, aliases: ['hkt'] },
    'hyderabad': { priority: 9, aliases: [] },
    'chennai': { priority: 10, aliases: ['madras'] },
};

async function fetchCities() {
    try {
        const countries = ['IN', 'AE', 'SG', 'TH', 'VN', 'MY', 'LK', 'ID', 'MV', 'NP', 'HK', 'MO', 'JP', 'KR', 'GB', 'FR', 'IT', 'NL', 'ES', 'DE', 'CH', 'AT', 'TR', 'US', 'CA', 'AU', 'NZ', 'ZA', 'MU', 'SC', 'CZ', 'PT', 'GR', 'HU', 'BE', 'DK', 'SE', 'NO', 'FI', 'PL', 'EG', 'QA', 'SA', 'PH'];

        console.log(`Starting TBO City Sync for ${countries.length} countries...`);

        for (const countryCode of countries) {
            console.log(`Fetching cities for ${countryCode}...`);
            try {
                const cityRes = await axios.post(CITY_LIST_URL, {
                    countryCode: countryCode,
                    returnNewCityCodes: true
                }, {
                    headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                    timeout: 60000
                });

                const rawCities = cityRes.data?.CityList || cityRes.data?.cityList || [];

                if (Array.isArray(rawCities)) {
                    console.log(`  Found ${rawCities.length} cities. Uploading to Firestore...`);
                    
                    const batchSize = 500;
                    for (let i = 0; i < rawCities.length; i += batchSize) {
                        const batch = db.batch();
                        const chunk = rawCities.slice(i, i + batchSize);
                        
                        chunk.forEach((c: any) => {
                            const id = String(c.CityCode || c.cityCode || c.Code || c.id);
                            const name = c.CityName || c.cityName || c.Name || c.name;
                            
                            if (id && name) {
                                const nameLower = name.toLowerCase().trim();
                                const config = POPULAR_CONFIG[nameLower];
                                
                                const cityRef = db.collection('hotel_cities').doc(id);
                                batch.set(cityRef, {
                                    id,
                                    name,
                                    nameLower,
                                    countryCode,
                                    isPopular: !!config,
                                    priority: config ? config.priority : 999,
                                    aliases: config ? config.aliases : [],
                                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                                }, { merge: true });
                            }
                        });
                        
                        await batch.commit();
                        console.log(`    Committed batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(rawCities.length/batchSize)}`);
                    }
                }
            } catch (err: any) {
                console.error(`  Error fetching ${countryCode}:`, err.message);
            }
        }

        console.log('TBO City Sync completed successfully.');

    } catch (error: any) {
        console.error('Fatal error:', error.message);
    }
}

fetchCities();
