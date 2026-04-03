import axios from 'axios';

const gatewayApiKey = process.env.GATEWAY_API_KEY || '';

async function deepTest() {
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

        console.log("1. Hitting TBO Search...");
        const res = await axios.post('http://api.ideaholiday.com/searchHotels', payload, {
            headers: { 'X-API-KEY': gatewayApiKey },
            timeout: 60000
        });

        const traceId = res.data.HotelSearchResult?.TraceId;
        const hotels = res.data.HotelSearchResult?.HotelResults || [];
        if (hotels.length === 0) return console.log("No hotels");
        
        for(let i=0; i<Math.min(5, hotels.length); i++) {
            const h = hotels[i];
            const categoryId = h.SupplierHotelCodes?.[0]?.CategoryId || "";
            
            console.log(`\n--- Testing Hotel: ${h.HotelCode}, Index: ${h.ResultIndex}, CategoryId: ${categoryId} ---`);

            const roomReq = { TraceId: traceId, ResultIndex: h.ResultIndex, HotelCode: h.HotelCode };
            const roomRes = await axios.post('http://api.ideaholiday.com/hotelRoom', roomReq, {
                headers: { 'X-API-KEY': gatewayApiKey },
                timeout: 20000
            });
            console.log("Room Result:", JSON.stringify(roomRes.data.GetHotelRoomResult, null, 2));

            const infoReq = { TraceId: traceId, ResultIndex: h.ResultIndex, HotelCode: h.HotelCode, CategoryId: categoryId };
            const infoRes = await axios.post('http://api.ideaholiday.com/hotelInfo', infoReq, {
                headers: { 'X-API-KEY': gatewayApiKey },
                timeout: 20000
            });
            
            if (infoRes.data.HotelInfoResult?.Error?.ErrorCode !== 0) {
                console.error("Info Error:", infoRes.data.HotelInfoResult?.Error);
            } else {
                console.log("Info Success! HotelName:", infoRes.data.HotelInfoResult?.HotelDetails?.HotelName);
            }
        }

    } catch (err: any) {
        if(err.response) console.error(err.response.data);
        else console.error("Error:", err.message);
    }
}

deepTest();
