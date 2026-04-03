import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const GATEWAY_URL = (process.env.GATEWAY_URL || 'http://35.244.19.17').trim().replace(/\/\+$/, '');
const GATEWAY_API_KEY = process.env.GATEWAY_API_KEY || '';

async function run() {
    try {
        console.log(`Hitting ${GATEWAY_URL}/destinationCities...`);
        const res = await axios.post(`${GATEWAY_URL}/destinationCities`, {
            countryCode: 'TH',
            returnNewCityCodes: true
        }, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
            timeout: 90000
        });
        
        const cities = res.data.CityList || res.data.cityList || [];
        console.log(`Found ${cities.length} cities in TH.`);
        
        const pattaya = cities.filter(c => c.CityName.toLowerCase().includes('pattaya'));
        console.log(`Pattaya data:`, JSON.stringify(pattaya, null, 2));

        const bangkok = cities.filter(c => c.CityName.toLowerCase().includes('bangkok'));
        console.log(`Bangkok data:`, JSON.stringify(bangkok, null, 2));

    } catch(e) {
        console.error('Error:', e.response?.data || e.message);
    }
}
run();
