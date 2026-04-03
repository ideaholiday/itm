import axios from 'axios';

const gatewayApiKey = process.env.GATEWAY_API_KEY || '';

async function testBlock() {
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
        
        for (const h of hotels) {
            console.log(`\nTesting Hotel: ${h.HotelCode}, Index: ${h.ResultIndex}`);
            
            const roomReq = { TraceId: traceId, ResultIndex: h.ResultIndex, HotelCode: h.HotelCode };
            const roomRes = await axios.post('http://api.ideaholiday.com/hotelRoom', roomReq, {
                headers: { 'X-API-KEY': gatewayApiKey }, timeout: 20000
            });
            const rooms = roomRes.data.GetHotelRoomResult?.HotelRoomsDetails || [];
            
            if (rooms.length > 0) {
                const r = rooms[0];
                console.log(`Room selected: ${r.RoomTypeName}, Price: ${r.Price.OfferedPriceRoundedOff}`);

                const blockReq = {
                    ResultIndex: h.ResultIndex,
                    HotelCode: h.HotelCode,
                    HotelName: h.HotelName || 'Hotel',
                    GuestNationality: 'IN',
                    NoOfRooms: 1,
                    ClientReferenceNumber: `REF_TEST_${Date.now()}`,
                    IsVoucherBooking: true,
                    HotelRoomsDetails: [{
                        RoomIndex: r.RoomIndex,
                        RoomTypeCode: r.RoomTypeCode,
                        RoomTypeName: r.RoomTypeName,
                        RatePlanCode: r.RatePlanCode,
                        BedTypeCode: r.BedTypeCode || null,
                        SmokingPreference: 0,
                        Supplements: null,
                        Price: r.Price
                    }],
                    TraceId: traceId
                };
                
                const blockRes = await axios.post('http://api.ideaholiday.com/blockRoom', blockReq, {
                    headers: { 'X-API-KEY': gatewayApiKey }, timeout: 20000
                });
                console.log("\nPreBook Response:", JSON.stringify(blockRes.data, null, 2));
                return; // Stop after first successful block test
            } else {
                console.log("No rooms found for this hotel, trying next...");
            }
        }
        console.log("None of the hotels had rooms.");

    } catch (err: any) {
        if(err.response) {
            console.error("HTTP:", err.response.status);
            console.error(err.response.data);
        } else {
            console.error("Error:", err.message);
        }
    }
}

testBlock();
