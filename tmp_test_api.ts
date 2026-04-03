import axios from 'axios';

async function testHotelDetails() {
    const url = 'https://idea-tour-maker-468639922528.asia-southeast1.run.app/api/agent/hotels/1736923?checkIn=2026-03-20&checkOut=2026-03-21&rooms=1&searchId=HOTEL_SEARCH_1773554062778&resultIndex=293';
    try {
        console.log("Fetching hotel details...");
        const res = await axios.get(url);
        console.log("Success:", res.data);
    } catch (err: any) {
        if (err.response) {
            console.error("HTTP ERROR:", err.response.status);
            console.error("Response data:", JSON.stringify(err.response.data, null, 2));
        } else {
            console.error("Error:", err.message);
        }
    }
}

testHotelDetails();
