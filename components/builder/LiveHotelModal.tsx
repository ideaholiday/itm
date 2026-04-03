
import React, { useState, useEffect } from 'react';
import { X, Search, Hotel, Bed, Star, MapPin, Loader2, Plus, Info, CheckCircle, ArrowRight } from 'lucide-react';
import axios from 'axios';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (hotel: any) => void;
    dayId: string;
    cityName: string;
    checkInDate: string;
    nights: number;
    paxCount: number;
}

export const LiveHotelModal: React.FC<Props> = ({ isOpen, onClose, onSelect, cityName, checkInDate, nights, paxCount }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [hotels, setHotels] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);
    const [traceId, setTraceId] = useState('');
    const [selectedHotel, setSelectedHotel] = useState<any>(null);
    const [rooms, setRooms] = useState<any[]>([]);
    const [loadingRooms, setLoadingRooms] = useState(false);

    useEffect(() => {
        if (isOpen && cityName) {
            handleSearch();
        }
    }, [isOpen, cityName]);

    const handleSearch = async () => {
        setSearching(true);
        setHotels([]);
        setSelectedHotel(null);
        try {
            const response = await axios.post('/api/v1/agent/hotels/search', {
                city_name: cityName,
                check_in: checkInDate,
                check_out: new Date(new Date(checkInDate).getTime() + nights * 86400000).toISOString().split('T')[0],
                rooms: 1, // Default to 1 room
                adults: paxCount,
                children: 0
            });

            if (response.data.status === 'SUCCESS') {
                setHotels(response.data.data.HotelResults || []);
                setTraceId(response.data.data.TraceId);
            }
        } catch (error) {
            console.error("Search failed", error);
        } finally {
            setSearching(false);
        }
    };

    const fetchRooms = async (hotel: any) => {
        setSelectedHotel(hotel);
        setLoadingRooms(true);
        setRooms([]);
        try {
            const response = await axios.post('/api/v1/agent/hotels/rooms', {
                trace_id: traceId,
                result_index: hotel.ResultIndex,
                hotel_code: hotel.HotelCode
            });

            if (response.data.GetHotelRoomResponse?.HotelRooms) {
                setRooms(response.data.GetHotelRoomResponse.HotelRooms);
            }
        } catch (error) {
            console.error("Fetch rooms failed", error);
        } finally {
            setLoadingRooms(false);
        }
    };

    const handleRoomSelect = (room: any) => {
        const service = {
            id: `tbo_${Date.now()}`,
            type: 'HOTEL',
            name: selectedHotel.HotelName,
            inventory_id: selectedHotel.HotelCode,
            description: room.RoomTypeName,
            estimated_cost: room.Price.PublishedPriceRoundedOff || room.Price.PublishedPrice,
            currency: 'INR',
            quantity: 1,
            nights: nights,
            meta: {
                isLive: true,
                traceId: traceId,
                resultIndex: selectedHotel.ResultIndex,
                hotelCode: selectedHotel.HotelCode,
                hotelName: selectedHotel.HotelName,
                hotelAddress: selectedHotel.HotelAddress,
                hotelPicture: selectedHotel.HotelPicture,
                starRating: selectedHotel.StarRating,
                roomIndex: room.RoomIndex,
                roomTypeCode: room.RoomTypeCode,
                ratePlanCode: room.RatePlanCode,
                roomName: room.RoomTypeName,
                mealPlan: room.MealType,
            }
        };
        onSelect(service);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100">
                {/* Header */}
                <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
                    <div>
                        <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
                            <Hotel size={20} className="text-brand-600"/>
                            Live Hotels in {cityName}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                            {checkInDate} • {nights} Nights • {paxCount} Adults
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition"><X size={20}/></button>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Hotel List */}
                    <div className={`flex-1 flex flex-col ${selectedHotel ? 'hidden md:flex' : ''}`}>
                        {searching ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                                <Loader2 size={32} className="animate-spin mb-4 text-brand-600" />
                                <p className="text-sm font-medium">Searching TBO for best rates...</p>
                            </div>
                        ) : (
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                                {hotels.map(hotel => (
                                    <div 
                                        key={hotel.ResultIndex} 
                                        className={`group flex bg-white border rounded-xl overflow-hidden cursor-pointer transition-all hover:border-brand-300 hover:shadow-md ${selectedHotel?.ResultIndex === hotel.ResultIndex ? 'border-brand-500 ring-1 ring-brand-100' : 'border-slate-200'}`}
                                        onClick={() => fetchRooms(hotel)}
                                    >
                                        <div className="w-40 h-auto shrink-0 bg-slate-100">
                                            <img src={hotel.HotelPicture} alt={hotel.HotelName} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 p-4 flex flex-col justify-between">
                                            <div>
                                                <div className="flex justify-between items-start">
                                                    <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{hotel.HotelName}</h4>
                                                    <div className="flex items-center text-amber-500">
                                                        <Star size={12} fill="currentColor" />
                                                        <span className="text-xs font-bold ml-1">{hotel.StarRating}</span>
                                                    </div>
                                                </div>
                                                <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-1">
                                                    <MapPin size={10} /> {hotel.HotelAddress}
                                                </p>
                                            </div>
                                            <div className="flex justify-between items-end mt-4">
                                                <div className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">Free Cancellation Available</div>
                                                <div className="text-right">
                                                    <p className="text-[10px] text-slate-400 uppercase font-bold">Starting from</p>
                                                    <p className="font-mono text-base font-bold text-brand-600">
                                                        ₹ {hotel.Price.PublishedPriceRoundedOff || hotel.Price.PublishedPrice}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Room Selection Sidebar */}
                    {selectedHotel && (
                        <div className="w-full md:w-96 border-l border-slate-100 flex flex-col bg-white">
                            <div className="p-4 border-b border-slate-100 bg-slate-50/30">
                                <button className="md:hidden text-brand-600 text-xs font-bold flex items-center gap-1 mb-2" onClick={() => setSelectedHotel(null)}>
                                    <ArrowRight size={14} className="rotate-180" /> Back to Hotels
                                </button>
                                <h4 className="font-bold text-slate-800 text-sm">{selectedHotel.HotelName}</h4>
                                <p className="text-[10px] text-slate-500 font-medium">Available Rooms & Rates</p>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                                {loadingRooms ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                                        <Loader2 size={24} className="animate-spin mb-2" />
                                        <p className="text-xs">Fetching live room rates...</p>
                                    </div>
                                ) : (
                                    rooms.map((room, idx) => (
                                        <div key={idx} className="border border-slate-100 rounded-xl p-3 hover:border-brand-200 transition bg-slate-50/30">
                                            <div className="flex justify-between items-start mb-2">
                                                <h5 className="text-xs font-bold text-slate-700 leading-tight">{room.RoomTypeName}</h5>
                                                <div className="flex items-center gap-1 bg-white px-1.5 py-0.5 rounded border border-slate-100 text-[10px] font-bold text-slate-500">
                                                     <Bed size={10} /> {room.MealType}
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-end mt-4">
                                                <div>
                                                    <p className="text-[9px] text-slate-400 font-bold uppercase">Net Price</p>
                                                    <p className="text-sm font-bold text-slate-900">₹ {room.Price.PublishedPriceRoundedOff || room.Price.PublishedPrice}</p>
                                                </div>
                                                <button 
                                                    onClick={() => handleRoomSelect(room)}
                                                    className="bg-brand-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-brand-700 shadow-sm"
                                                >
                                                    Select
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
