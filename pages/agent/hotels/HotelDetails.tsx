import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Clock,
    Coffee,
    Copy,
    Image as ImageIcon,
    MapPin,
    Phone,
    Share2,
    ShieldCheck,
    Sparkles,
    Star,
    Wifi,
    ChevronRight,
    MessageCircle,
    Info,
    Users,
    Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TravelNotice, TravelPage, TravelPanel, TravelPanelSoft, cn } from '@/components/travel/TravelPrimitives';
import { cleanHotelHtml, formatAmenities } from '@/utils/stringUtils';

const FALLBACK_HOTEL_IMAGE = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1200';

export const HotelDetails: React.FC = () => {
    const { hotelId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { details, queryParams, searchId, resultIndex } = location.state || {};

    const [activeImage, setActiveImage] = useState(details?.imageUrls?.[0] || FALLBACK_HOTEL_IMAGE);

    if (!details) {
        return (
            <TravelPage>
                <TravelPanel className="flex min-h-[50vh] items-center justify-center p-10 border-0 shadow-xl">
                    <div className="text-center">
                        <motion.div 
                            animate={{ rotate: 360, scale: [1, 1.1, 1] }} 
                            transition={{ repeat: Infinity, duration: 2 }} 
                            className="mx-auto mb-6 h-16 w-16 rounded-full border-4 border-slate-100 border-t-blue-600" 
                        />
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Syncing property records</p>
                    </div>
                </TravelPanel>
            </TravelPage>
        );
    }

    const cleanedDescription = useMemo(() => cleanHotelHtml(details.description), [details.description]);
    const amenitiesList = useMemo(() => formatAmenities(details.amenities), [details.amenities]);
    const getRoomMealPlan = (room: any) => room?.mealPlan || room?.pricing?.mealPlan || room?._raw?.MealPlan || 'RO';
    const getRoomPricePerNight = (room: any) => room?.pricePerNight || room?.pricing?.pricePerNight || 0;
    const getRoomTotalPrice = (room: any) => room?.totalPrice || room?.pricing?.totalPrice || 0;

    const handleRoomSelect = (room: any) => {
        navigate(`/agent/hotels/booking`, {
            state: {
                hotelId,
                hotelName: details.hotelName,
                address: details.address,
                selectedRoom: room,
                queryParams,
                searchId,
                resultIndex,
                cancellationPolicy: details.cancellationPolicy,
            },
        });
    };

    const totals = useMemo(() => {
        const adults = queryParams?.adultsPerRoom?.reduce((sum: number, val: any) => sum + (Number(val) || 0), 0) || 0;
        const children = queryParams?.childrenPerRoom?.reduce((sum: number, val: any) => sum + (Number(val) || 0), 0) || 0;
        const nights = Math.max(
            1,
            Math.ceil(
                (new Date(queryParams?.checkOut || queryParams?.checkOutDate).getTime() -
                    new Date(queryParams?.checkIn || queryParams?.checkInDate).getTime()) /
                (1000 * 60 * 60 * 24)
            )
        );
        return { adults, children, nights };
    }, [queryParams]);

    const formatRoomDetails = (room: any) => {
        const checkInStr = new Date(queryParams?.checkIn || queryParams?.checkInDate).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
        const checkOutStr = new Date(queryParams?.checkOut || queryParams?.checkOutDate).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
        const totalAmount = getRoomTotalPrice(room) || (getRoomPricePerNight(room) * totals.nights);

        return `Destination: ${queryParams?.destinationLabel || details.cityName || details.city || details.address.split(',').pop()?.trim()}
Hotel: ${details.hotelName}
Occupancy: ${totals.adults} Adults, ${totals.children} Children
Check-in: ${checkInStr}
Check-out: ${checkOutStr}
Room: ${room.roomTypeName} (${getRoomMealPlan(room)})
Grand Total: ₹${totalAmount.toLocaleString('en-IN')}`;
    };

    const handleCopyRoom = (room: any) => navigator.clipboard.writeText(formatRoomDetails(room));
    const handleWhatsAppShareRoom = (room: any) => window.open(`https://wa.me/?text=${encodeURIComponent(formatRoomDetails(room))}`, '_blank');

    return (
        <TravelPage className="pb-24">
            <div className="space-y-12">
                {/* Hero section */}
                <TravelPanel className="overflow-hidden border-0 shadow-2xl p-0 bg-white">
                    <div className="grid gap-0 lg:grid-cols-[1fr,420px]">
                        <div className="p-6 md:p-12 space-y-10">
                            <div className="flex flex-col gap-8">
                                <button 
                                    onClick={() => navigate(-1)} 
                                    className="inline-flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-700 transition-colors"
                                >
                                    <ArrowLeft size={14} />
                                    Property Results
                                </button>
                                
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="flex gap-0.5">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star key={i} size={16} className={i < (details.starRating || 0) ? "fill-amber-400 text-amber-400" : "text-slate-100"} />
                                            ))}
                                        </div>
                                        <div className="h-4 w-px bg-slate-200" />
                                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-500 bg-blue-50 px-3 py-1 rounded-full">B2B Preferred Property</div>
                                    </div>
                                    <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
                                        {details.hotelName}
                                    </h1>
                                    <div className="flex items-start gap-2 text-base font-semibold text-slate-400 max-w-2xl">
                                        <MapPin size={20} className="text-blue-500 shrink-0 mt-0.5" />
                                        {details.address}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-[1fr,140px] gap-6">
                                <div className="relative aspect-[16/10] overflow-hidden rounded-[40px] shadow-2xl group">
                                    <img 
                                        src={activeImage} 
                                        alt={details.hotelName} 
                                        onError={(e) => (e.currentTarget.src = FALLBACK_HOTEL_IMAGE)}
                                        className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" 
                                    />
                                </div>
                                <div className="flex flex-col gap-4">
                                    {(details.imageUrls || []).slice(0, 3).map((image: string, index: number) => (
                                        <button
                                            key={image || index}
                                            onClick={() => setActiveImage(image)}
                                            className={cn(
                                                "relative aspect-square overflow-hidden rounded-[20px] border-4 transition-all duration-300",
                                                activeImage === image ? "border-blue-500 scale-95 shadow-lg" : "border-transparent opacity-60 hover:opacity-100 hover:scale-105"
                                            )}
                                        >
                                            <img 
                                                src={image} 
                                                alt={`Preview ${index + 1}`} 
                                                onError={(e) => (e.currentTarget.src = FALLBACK_HOTEL_IMAGE)}
                                                className="h-full w-full object-cover" 
                                            />
                                        </button>
                                    ))}
                                    {details.imageUrls?.length > 3 && (
                                        <div className="aspect-square flex flex-col items-center justify-center bg-slate-100 rounded-[20px] text-[10px] font-black uppercase tracking-widest text-slate-400">
                                            +{details.imageUrls.length - 3} More
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50/50 p-6 md:p-12 lg:border-l border-slate-100 flex flex-col justify-between">
                            <div className="space-y-10">
                                <div className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-6 flex items-center justify-between">
                                    Stay Configuration
                                    <Info size={14} className="text-slate-300" />
                                </div>
                                
                                <div className="grid gap-6">
                                    <div className="rounded-[32px] bg-white p-8 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-3 flex items-center gap-2">
                                            <Calendar size={12} />
                                            Travel Window
                                        </div>
                                        <div className="text-xl font-black text-slate-900 leading-tight">
                                            {totals.nights} Night{totals.nights > 1 ? 's' : ''} Stay
                                        </div>
                                        <div className="mt-3 text-sm font-bold text-slate-400">
                                            {new Date(queryParams?.checkIn || queryParams?.checkInDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            {' - '}
                                            {new Date(queryParams?.checkOut || queryParams?.checkOutDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </div>
                                    </div>

                                    <div className="rounded-[32px] bg-white p-8 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-indigo-500 mb-3 flex items-center gap-2">
                                            <Users size={12} />
                                            Group Occupancy
                                        </div>
                                        <div className="text-xl font-black text-slate-900 leading-tight">
                                            {totals.adults} Adults, {totals.children} Child
                                        </div>
                                        <div className="mt-3 text-sm font-bold text-slate-400">
                                            Allocation: {queryParams?.rooms || 1} Room Private Suites
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-12 space-y-4">
                                <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-emerald-700">
                                    <ShieldCheck size={18} />
                                    Instant Confirmation Available
                                </div>
                                <div className="flex items-center gap-3 rounded-2xl bg-blue-50 px-5 py-4 text-[11px] font-black uppercase tracking-widest text-blue-700">
                                    <Sparkles size={18} />
                                    Best Available Market Rate
                                </div>
                            </div>
                        </div>
                    </div>
                </TravelPanel>

                <div className="grid gap-12 lg:grid-cols-[1fr,360px]">
                    <div className="space-y-16">
                        {/* Section 1: Overview */}
                        <div id="overview" className="space-y-8">
                            <div className="flex items-center gap-4">
                                <h2 className="text-[11px] font-black uppercase tracking-widest text-slate-400 shrink-0">Property Overview</h2>
                                <div className="h-px w-full bg-slate-100" />
                            </div>
                            <div className="prose prose-slate max-w-none">
                                <div 
                                    className="text-lg font-semibold leading-relaxed text-slate-500 whitespace-pre-wrap"
                                    dangerouslySetInnerHTML={{ __html: cleanedDescription || 'Information for this property is being synchronized.' }}
                                />
                            </div>
                        </div>

                        {/* Section 2: Amenities */}
                        {amenitiesList?.length > 0 && (
                            <div id="amenities" className="space-y-10">
                                <div className="flex items-center gap-4">
                                    <h2 className="text-[11px] font-black uppercase tracking-widest text-slate-400 shrink-0">Amenities & Facilities</h2>
                                    <div className="h-px w-full bg-slate-100" />
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {amenitiesList.map((item: string, index: number) => (
                                        <div key={item + index} className="flex items-center gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm group hover:border-blue-200 hover:shadow-md transition-all duration-300">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors duration-300">
                                                <CheckCircle2 size={18} />
                                            </div>
                                            <div className="text-sm font-bold text-slate-700 leading-tight">{item}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Section 3: Rooms */}
                        <div id="rooms" className="space-y-10">
                            <div className="flex items-center justify-between">
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Room Selections</h2>
                                <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-50 px-3 py-1.5 rounded-full flex items-center gap-2">
                                    <Clock size={12} className="animate-pulse" />
                                    Live Inventory
                                </div>
                            </div>

                            <div className="grid gap-10">
                                {details.roomTypes.map((room: any, index: number) => (
                                    <TravelPanelSoft key={room.roomTypeId || index} className="overflow-hidden p-0 border-0 shadow-xl hover:shadow-2xl transition-all duration-500 bg-white rounded-[40px]">
                                        <div className="grid gap-0 md:grid-cols-[340px,1fr]">
                                            <div className="relative aspect-[4/3] md:aspect-auto overflow-hidden">
                                                <img
                                                    src={room.imageUrl || details.imageUrls?.[index % details.imageUrls.length]}
                                                    alt={room.roomTypeName}
                                                    onError={(e) => (e.currentTarget.src = FALLBACK_HOTEL_IMAGE)}
                                                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-110"
                                                />
                                                <div className="absolute top-6 left-6 rounded-2xl bg-white/95 backdrop-blur-md px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-900 shadow-xl border border-white/20">
                                                    {getRoomMealPlan(room)}
                                                </div>
                                            </div>

                                            <div className="p-8 md:p-12 flex flex-col justify-between space-y-10">
                                                <div className="flex flex-col xl:flex-row justify-between gap-8">
                                                    <div className="space-y-6">
                                                        <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">
                                                            {room.roomTypeName}
                                                        </h3>
                                                        <div className="flex flex-wrap gap-3">
                                                            <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-600">
                                                                <Users size={14} className="text-blue-500" />
                                                                Max {room.maxOccupancy} Pers
                                                            </div>
                                                            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-emerald-600">
                                                                <Coffee size={14} />
                                                                {getRoomMealPlan(room)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="xl:text-right border-l-4 xl:border-l-0 xl:border-r-4 border-blue-500 pl-6 xl:pr-6 py-2">
                                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Net Rate / Night</div>
                                                        <div className="text-5xl font-black text-slate-900 tracking-tighter">₹{getRoomPricePerNight(room).toLocaleString()}</div>
                                                        <div className="mt-2 text-xs font-bold text-slate-400">Incl. Taxes & Fees</div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-slate-50 pt-10">
                                                    <div className="flex gap-3">
                                                        <button 
                                                            onClick={() => handleCopyRoom(room)} 
                                                            className="h-14 w-14 flex items-center justify-center rounded-[20px] bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white transition-all duration-300"
                                                            title="Copy Information"
                                                        >
                                                            <Copy size={20} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleWhatsAppShareRoom(room)} 
                                                            className="h-14 w-14 flex items-center justify-center rounded-[20px] bg-emerald-50 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all duration-300"
                                                            title="WhatsApp Share"
                                                        >
                                                            <MessageCircle size={20} />
                                                        </button>
                                                    </div>

                                                    <button
                                                        onClick={() => handleRoomSelect(room)}
                                                        className="group flex flex-1 sm:flex-none items-center shadow-2xl justify-center gap-6 rounded-[24px] bg-slate-900 px-12 py-5 text-[11px] font-black uppercase tracking-widest text-white transition-all hover:bg-blue-600 hover:translate-y-[-4px]"
                                                    >
                                                        Finalize Selection
                                                        <ChevronRight size={18} className="transition-transform group-hover:translate-x-2" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </TravelPanelSoft>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-8">
                        <div className="sticky top-24 space-y-8">
                            <TravelPanel className="p-10 space-y-10 border-0 shadow-2xl bg-slate-900 text-white overflow-hidden rounded-[40px]">
                                <div className="absolute -top-10 -right-10 p-10 opacity-5">
                                    <Info size={240} />
                                </div>
                                
                                <div className="relative z-10 space-y-10">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-3">
                                        <ShieldCheck size={18} />
                                        Agency Advisory
                                    </div>
                                    
                                    <div className="space-y-6">
                                        <h3 className="text-2xl font-black tracking-tight leading-tight">Property Policy & Guidelines</h3>
                                        <p className="text-base font-medium leading-relaxed text-slate-400">
                                            {details.cancellationPolicy || 'Standard non-refundable or part-refundable timelines apply based on the selected rate plan. Property rules will be reinforced at the checkout stage.'}
                                        </p>
                                    </div>

                                    <div className="h-px bg-slate-800" />

                                    <div className="space-y-4">
                                        <div className="text-[11px] font-black uppercase tracking-widest text-slate-500">Concierge Desk</div>
                                        <div className="flex items-center gap-4 group">
                                            <div className="h-14 w-14 flex items-center justify-center rounded-[20px] bg-slate-800 group-hover:bg-blue-600 transition-colors">
                                                <Phone size={20} />
                                            </div>
                                            <div>
                                                <div className="text-lg font-black text-white">+91 91522 66737</div>
                                                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Business Elite Support</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </TravelPanel>

                            <TravelNotice tone="info" className="p-8 rounded-[32px] border-blue-50 bg-blue-50/30 text-blue-800 font-semibold text-sm leading-relaxed">
                                Rate logic is verified by the TBO Global Gateway. Pricing is secured for 15 minutes post selection.
                            </TravelNotice>
                        </div>
                    </div>
                </div>
            </div>
        </TravelPage>
    );
};
