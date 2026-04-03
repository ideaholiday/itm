import axios from 'axios';
const TBO_URL = "https://api.travelboutiqueonline.com/SharedAPI/SharedData.svc/rest/Authenticate";
const TBO_HOTEL = "https://api.travelboutiqueonline.com/HotelAPI_V10/HotelService.svc/rest/GetDestinationCityList";

async function run() {
    try {
        const authRes = await axios.post(TBO_URL, {
            ClientId: 'tboprod',
            UserName: 'LKOM258',
            Password: 'New@api/LKO$582',
            EndUserIp: '35.244.19.17'
        });
        const token = authRes.data.TokenId;
        console.log("Token:", token.substring(0, 10) + "...");

        const cityRes = await axios.post(TBO_HOTEL, {
            TokenId: token,
            EndUserIp: '35.244.19.17',
            CountryCode: 'TH',
            ReturnNewCityCodes: true
        });

        const cities = cityRes.data.CityList || [];
        const match = cities.filter(c => c.CityName && c.CityName.toLowerCase().includes('pattaya'));
        console.log("Pattaya matches:", match);
    } catch (e) {
        console.error(e.response ? e.response.data : e.message);
    }
}
run();
