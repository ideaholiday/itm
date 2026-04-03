import axios from 'axios';

async function testFullFlow() {
    const baseUrl = 'http://localhost:3000';
    
    try {
        console.log("1. Performing Hotel Search...");
        const searchPayload = {
            destination: '130443', // Delhi
            checkIn: '2026-03-20',
            checkOut: '2026-03-21',
            rooms: 1,
            guestsPerRoom: 2
        };
        
        const searchRes = await axios.post(`${baseUrl}/api/agent/hotels/search`, searchPayload);
        const hotels = searchRes.data.hotels;
        
        if (!hotels || hotels.length === 0) {
            console.log("No hotels found in search.");
            return;
        }
        
        const testHotel = hotels[0];
        console.log(`Search successful. Found ${hotels.length} hotels. Testing hotel: ${testHotel.hotelName} (ID: ${testHotel.hotelId}, Index: ${testHotel.resultIndex}, Category: ${testHotel.categoryId})`);
        
        console.log("2. Fetching Hotel Details...");
        const detailsUrl = `${baseUrl}/api/agent/hotels/${testHotel.hotelId}?checkIn=2026-03-20&checkOut=2026-03-21&rooms=1&searchId=${searchRes.data.searchId}&resultIndex=${testHotel.resultIndex}`;
        
        const detailsRes = await axios.get(detailsUrl);
        console.log("Details fetch successful!");
        const rooms = detailsRes.data.roomTypes || [];
        console.log(`Rooms found: ${rooms.length}`);

        if (rooms.length > 0) {
            console.log("3. Blocking First Room...");
            const blockPayload = {
                hotelId: testHotel.hotelId,
                selectedRoom: rooms[0],
                searchId: searchRes.data.searchId,
                resultIndex: testHotel.resultIndex,
                price: rooms[0].pricing.pricePerNight
            };

            const blockRes = await axios.post(`${baseUrl}/api/agent/hotels/block-room`, blockPayload);
            console.log("Block room successful:", JSON.stringify(blockRes.data, null, 2));
        }
        
    } catch (err: any) {
        if (err.response) {
            console.error("HTTP ERROR:", err.response.status);
            console.error("Response data:", JSON.stringify(err.response.data, null, 2));
        } else {
            console.error("Error:", err.message);
        }
    }
}

testFullFlow();
