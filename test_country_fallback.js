const axios = require('axios');

async function test() {
    try {
        console.log("Testing 132715 (Pattaya) without CountryCode to test static fallback...");
        const res = await axios.post('http://localhost:3000/api/agent/hotels/search', {
            destination: "132715",
            checkInDate: "2026-05-01",
            checkOutDate: "2026-05-02",
            rooms: 1,
            adultsPerRoom: [2],
            childrenPerRoom: [0],
            agentId: "TEST_SCRIPT"
        });
        
        console.log("SUCCESS");
        console.log("Hotels returned: ", res.data.hotels ? res.data.hotels.length : 0);
    } catch (e) {
        console.error("FAILED");
        console.error(e.response ? e.response.data : e.message);
    }
}

test();
