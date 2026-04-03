import axios from 'axios';

const gatewayApiKey = process.env.GATEWAY_API_KEY || '';

async function testTboSearch() {
    try {
        const payload = {
            CheckInDate: '20/03/2026',
            NoOfNights: 1,
            CountryCode: 'IN',
            CityId: '130443',
            PreferredCurrency: 'INR',
            GuestNationality: 'IN',
            NoOfRooms: 1,
            RoomGuests: [{ NoOfAdults: 2, NoOfChild: 0, ChildAge: [] }],
            MaxRating: 5,
            MinRating: 1,
            IsNearBySearchAllowed: false
        };

        console.log("Hitting TBO Middleware Search...");
        const res = await axios.post('http://api.ideaholiday.com/searchHotels', payload, {
            headers: { 'X-API-KEY': gatewayApiKey },
            timeout: 60000
        });

        const hotels = res.data.HotelSearchResult?.HotelResults || [];
        console.log(`Found ${hotels.length} hotels.`);
        if (hotels.length > 0) {
            console.log("First hotel data snippet:", JSON.stringify(hotels[0], null, 2));
        }

    } catch (err: any) {
        console.error("Error:", err.message);
    }
}

testTboSearch();
