const axios = require('axios');

const GATEWAY_URL = 'http://35.244.19.17';
const GATEWAY_API_KEY = process.env.GATEWAY_API_KEY || '';

async function testCityList() {
    try {
        const response = await axios.post(`${GATEWAY_URL}/hotelCityList`, {
            SearchTerm: 'Pattaya',
            CountryCode: '',
            ReturnNewCityCodes: true
        }, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
        });

        console.log('TBO Response:', JSON.stringify(response.data, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    }
}

testCityList();
