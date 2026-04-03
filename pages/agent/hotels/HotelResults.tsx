import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Coffee, Filter, MapPin, RefreshCw, Search, ShieldCheck, SlidersHorizontal, Star, Users, Wifi, Percent, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { tboApi } from '@/services/tboApi';
import { TravelEmptyState, TravelNotice, TravelPage, TravelPanel, TravelPanelSoft, cn, TravelButton } from '@/components/travel/TravelPrimitives';

export const HotelResults: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const { searchId, hotels: initialHotels, queryParams, total: initialTotal } = location.state || {};

    const [hotels, setHotels] = useState<any[]>(initialHotels || []);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(initialTotal || (initialHotels?.length || 0));
    const [maxPrice, setMaxPrice] = useState(500000);
    const [minRating, setMinRating] = useState<number>(1);
    const [fetchingDetails, setFetchingDetails] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [sortBy, setSortBy] = useState('recommended');
    
    // B2B Pricing Toggle
    const [showPublished, setShowPublished] = useState(true);

    useEffect(() => {
        if (!searchId || !queryParams) navigate('/agent/hotels');
    }, [navigate, queryParams, searchId]);

    if (!searchId || !queryParams) return null;

    const { checkIn: qCheckIn, checkInDate: qCheckInDate, checkOut: qCheckOut, checkOutDate: qCheckOutDate, rooms, guestsPerRoom, adultsPerRoom, destination } = queryParams;
    const finalCheckIn = qCheckIn || qCheckInDate;
    const finalCheckOut = qCheckOut || qCheckOutDate;

    const nights = useMemo(() => {
        if (!finalCheckIn || !finalCheckOut) return 1;
        const start = new Date(finalCheckIn);
        const end = new Date(finalCheckOut);
        return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    }, [finalCheckIn, finalCheckOut]);

    const totalGuests = useMemo(() => {
        if (Array.isArray(adultsPerRoom)) return adultsPerRoom.reduce((a, b) => a + b, 0) + (queryParams.childrenPerRoom?.reduce((a: number, b: number) => a + b, 0) || 0);
        return guestsPerRoom || 1;
    }, [adultsPerRoom, guestsPerRoom, queryParams.childrenPerRoom]);

    const handleSortChange = async (nextSort: string) => {
        setSortBy(nextSort);
        setLoading(true);
        setPage(1);
        try {
            const data = await tboApi.searchHotels({
                ...queryParams,
                sortBy: nextSort,
                priceMin: 0,
                priceMax: maxPrice,
                starRating: minRating,
                page: 1,
            });
            if (data.status === 'SUCCESS') {
                setHotels(data.hotels);
                setTotal(data.total);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLoadMore = async () => {
        if (loadingMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        try {
            const data = await tboApi.searchHotels({
                ...queryParams,
                sortBy,
                priceMin: 0,
                priceMax: maxPrice,
                starRating: minRating,
                page: nextPage,
            });
            if (data.status === 'SUCCESS') {
                setHotels((current) => [...current, ...data.hotels]);
                setPage(nextPage);
                setTotal(data.total);
            }
        } finally {
            setLoadingMore(false);
        }
    };

    const handleFetchDetails = async (hotelId: string, resultIndex: number) => {
        setFetchingDetails(hotelId);
        setError(null);
        try {
            const data = await tboApi.hotelDetails(hotelId, {
                checkIn: finalCheckIn,
                checkOut: finalCheckOut,
                rooms: rooms || 1,
                adultsPerRoom: queryParams.adultsPerRoom,
                childrenPerRoom: queryParams.childrenPerRoom,
                searchId,
                resultIndex,
            });

            if (data.success) {
                navigate(`/agent/hotels/${hotelId}`, {
                    state: { details: data, queryParams, searchId, resultIndex },
                });
            } else {
                setError(data.error || 'Property inventory sync failed.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Rate fetch timeout.');
        } finally {
            setFetchingDetails(null);
        }
    };

    const filteredHotels = hotels.filter((hotel: any) => (hotel.finalPrice || hotel.Price?.PublishedPriceRoundedOff) <= maxPrice && hotel.starRating >= minRating);

    const FiltersContent = (
        <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                    <Filter size={14} className="text-slate-500" />
                    Market Filter
                </div>
                <button
                    onClick={() => {
                        setMaxPrice(500000);
                        setMinRating(1);
                    }}
                    className="text-[10px] font-bold text-slate-400 hover:text-slate-900 transition-colors"
                >
                    Reset
                </button>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nightly Cap</span>
                    <span className="text-sm font-black text-slate-900">₹{maxPrice.toLocaleString()}</span>
                </div>
                <input
                    type="range"
                    min="1000"
                    max="100000"
                    step="1000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                    className="w-full accent-slate-900 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            <div className="space-y-4">
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Minimum Rating</div>
                <div className="grid grid-cols-2 gap-2">
                    {[5, 4, 3, 2].map((star) => (
                        <button
                            key={star}
                            onClick={() => setMinRating(star)}
                            className={cn(
                                'flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold transition-all border',
                                minRating === star 
                                    ? 'bg-slate-900 border-slate-900 text-white shadow-xl' 
                                    : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                            )}
                        >
                            <span>{star}★</span>
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="rounded-2xl bg-slate-900 p-6 text-white overflow-hidden relative group">
                <div className="absolute right-0 top-0 opacity-10 translate-x-4 -translate-y-4 scale-150 rotate-12 group-hover:rotate-0 transition-transform duration-700">
                    <Percent size={80} />
                </div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">B2B Margin</div>
                <div className="text-xl font-black mb-1">Direct Connect</div>
                <p className="text-[10px] font-medium text-slate-400 leading-relaxed">
                    Access net rates and add your own markups directly in the checkout stage.
                </p>
            </div>
        </div>
    );

    return (
        <TravelPage className="pb-20">
            <div className="grid gap-8 lg:grid-cols-[280px,1fr]">
                <aside className="hidden lg:block">
                    <div className="sticky top-12 space-y-6">
                        <TravelPanel className="p-6 border-slate-100/50 shadow-xl">
                            {FiltersContent}
                        </TravelPanel>
                    </div>
                </aside>

                <div className="space-y-6">
                    {/* Results Header */}
                    <TravelPanel className="p-0 overflow-hidden shadow-2xl border-none">
                        <div className="flex flex-col md:flex-row bg-white">
                            <div className="flex-1 p-8 space-y-6">
                                <button 
                                    onClick={() => navigate('/agent/hotels')} 
                                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-colors"
                                >
                                    <ArrowLeft size={14} /> Back to Search
                                </button>
                                
                                <div className="space-y-4">
                                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900">
                                        {queryParams?.destinationLabel || destination}
                                    </h1>
                                    <div className="flex flex-wrap gap-2 pt-2">
                                        <div className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white">
                                            <Calendar size={12} />
                                            {new Date(finalCheckIn).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - {new Date(finalCheckOut).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                        </div>
                                        <div className="flex items-center gap-2 rounded-full bg-slate-50 border border-slate-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                                            {nights} Night{nights > 1 ? 's' : ''} • {rooms} Room{rooms > 1 ? 's' : ''} • {totalGuests} Guest{totalGuests > 1 ? 's' : ''}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50/50 p-8 md:w-[320px] flex flex-col justify-center gap-6 border-t md:border-t-0 md:border-l border-slate-100">
                                <div className="space-y-2">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pricing View</div>
                                    <div className="flex rounded-2xl bg-white p-1.5 border border-slate-200">
                                        <button onClick={() => setShowPublished(true)} className={cn("flex-1 rounded-xl py-2.5 text-[10px] font-black uppercase tracking-widest transition-all", showPublished ? "bg-slate-900 text-white shadow-lg" : "text-slate-400")}>Official</button>
                                        <button onClick={() => setShowPublished(false)} className={cn("flex-1 rounded-xl py-2.5 text-[10px] font-black uppercase tracking-widest transition-all", !showPublished ? "bg-blue-600 text-white shadow-lg" : "text-slate-400")}>B2B Net</button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Found</div>
                                        <div className="text-sm font-black text-slate-900">{total} stays</div>
                                    </div>
                                    <button onClick={() => setShowFilters(true)} className="w-full lg:hidden flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600">
                                        <SlidersHorizontal size={14} /> Filter Market
                                    </button>
                                </div>
                            </div>
                        </div>
                    </TravelPanel>

                    {error && <TravelNotice tone="error" className="animate-in fade-in slide-in-from-top-4">{error}</TravelNotice>}

                    {loading ? (
                        <div className="flex flex-col items-center justify-center gap-4 py-24">
                            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                                <RefreshCw className="h-12 w-12 text-slate-900" />
                            </motion.div>
                            <div className="text-[11px] font-black uppercase tracking-widest text-slate-500">Syncing live inventory...</div>
                        </div>
                    ) : filteredHotels.length === 0 ? (
                        <TravelEmptyState
                            title="No Properties In Range"
                            body="Try adjusting your budget or star rating filters to see more properties."
                            action={<TravelButton onClick={() => navigate('/agent/hotels')}>Modify Search</TravelButton>}
                        />
                    ) : (
                        <div className="space-y-8">
                            {filteredHotels.map((hotel: any, index) => {
                                const netPrice = hotel.Price?.OfferedPriceRoundedOff || hotel.finalPrice * 0.95;
                                const pubPrice = hotel.Price?.PublishedPriceRoundedOff || hotel.finalPrice;
                                const currentPrice = showPublished ? pubPrice : netPrice;

                                return (
                                    <motion.div 
                                        key={hotel.hotelId + index}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index % 5 * 0.05 }}
                                    >
                                        <TravelPanel className="p-0 overflow-hidden group hover:shadow-2xl transition-all duration-500 border-none shadow-xl bg-white">
                                            <div className="grid gap-0 xl:grid-cols-[380px,minmax(0,1fr),300px]">
                                                {/* Image Section */}
                                                <div className="relative h-72 xl:h-auto overflow-hidden">
                                                    <img 
                                                        src={hotel.imageUrl || '/hotel-placeholder.jpg'} 
                                                        alt={hotel.hotelName} 
                                                        className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                                                    />
                                                    <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-md px-4 py-2 shadow-2xl">
                                                        <div className="flex items-center gap-0.5">
                                                            {Array.from({ length: 5 }).map((_, i) => (
                                                                <Star key={i} size={11} className={cn("transition-colors", i < hotel.starRating ? "fill-amber-400 text-amber-400" : "text-slate-200")} />
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div className="absolute left-6 bottom-6 flex flex-wrap gap-2 pointer-events-none">
                                                        <div className="rounded-lg bg-emerald-500/90 backdrop-blur-sm px-3 py-1 text-[9px] font-black uppercase tracking-widest text-white shadow-lg">Instant Sync</div>
                                                    </div>
                                                </div>

                                                {/* Details Section */}
                                                <div className="flex flex-col p-8 lg:p-10 space-y-8 border-b xl:border-b-0 xl:border-r border-slate-50">
                                                    <div className="space-y-4">
                                                        <h3 className="text-2xl lg:text-3xl font-black text-slate-900 leading-tight group-hover:text-slate-700 transition-colors">
                                                            {hotel.hotelName}
                                                        </h3>
                                                        <div className="flex items-start gap-2 text-sm font-semibold text-slate-400">
                                                            <MapPin size={16} className="mt-0.5 text-slate-400 shrink-0" />
                                                            <span className="line-clamp-2">{hotel.address}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap gap-3">
                                                        {[
                                                            { icon: Wifi, label: 'Fast Wi-Fi' },
                                                            { icon: Coffee, label: 'Breakfast' },
                                                            { icon: ShieldCheck, label: 'Verified' }
                                                        ].map((amenity, i) => (
                                                            <div key={i} className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                                                                <amenity.icon size={12} className="text-slate-400" />
                                                                {amenity.label}
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div className="rounded-2xl bg-slate-50/80 p-5 border border-slate-100">
                                                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Check In</div>
                                                            <div className="text-sm font-black text-slate-900">{new Date(finalCheckIn).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                                                        </div>
                                                        <div className="rounded-2xl bg-slate-50/80 p-5 border border-slate-100">
                                                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Check Out</div>
                                                            <div className="text-sm font-black text-slate-900">{new Date(finalCheckOut).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Price Section */}
                                                <div className="flex flex-col justify-between p-8 lg:p-10 bg-slate-50/30">
                                                    <div className="space-y-6">
                                                        <div className="text-right">
                                                            <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                                                                {showPublished ? 'Best Available Rate' : 'Net B2B Rate'}
                                                                <Info size={10} className="text-slate-300" />
                                                            </div>
                                                            <div className={cn("text-4xl font-black tracking-tight", showPublished ? "text-slate-900" : "text-blue-600")}>
                                                                ₹{currentPrice.toLocaleString()}
                                                            </div>
                                                            <div className="text-[10px] font-bold text-slate-400">avg / night</div>
                                                        </div>
                                                        
                                                        <div className="space-y-3">
                                                            <div className="flex items-center justify-between text-[11px] font-bold">
                                                                <span className="text-slate-400">Package ({nights}N)</span>
                                                                <span className="text-slate-900">₹{(currentPrice * nights).toLocaleString()}</span>
                                                            </div>
                                                            <div className="flex items-center justify-between text-[11px] font-bold">
                                                                <span className="text-slate-400">Margin Potential</span>
                                                                <span className="text-emerald-600">₹{Math.round((pubPrice - netPrice) * nights).toLocaleString()}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <TravelButton
                                                        onClick={() => handleFetchDetails(hotel.hotelId, hotel.resultIndex)}
                                                        disabled={!!fetchingDetails}
                                                        variant="primary"
                                                        className="h-16 w-full rounded-2xl shadow-xl shadow-slate-200"
                                                    >
                                                        {fetchingDetails === hotel.hotelId ? (
                                                            <span className="flex items-center gap-2"><RefreshCw className="animate-spin" size={18} /> Best Rates</span>
                                                        ) : (
                                                            <span className="flex items-center gap-2">View Deals <ArrowRight size={18} /></span>
                                                        )}
                                                    </TravelButton>
                                                </div>
                                            </div>
                                        </TravelPanel>
                                    </motion.div>
                                );
                            })}

                            {total > hotels.length && (
                                <div className="flex justify-center pt-10">
                                    <TravelButton onClick={handleLoadMore} disabled={loadingMore} variant="outline" className="px-12 h-16 shadow-lg">
                                        {loadingMore ? <RefreshCw className="animate-spin mr-2" /> : <Search className="mr-2" />}
                                        Discover More Stays
                                    </TravelButton>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showFilters && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md p-4 lg:hidden flex items-end"
                    >
                        <motion.div 
                            initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
                            className="w-full max-w-lg mx-auto bg-white rounded-[40px] p-8 shadow-2xl"
                        >
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-2xl font-black uppercase tracking-tight">Market Filter</h2>
                                <button onClick={() => setShowFilters(false)} className="h-12 w-12 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:text-slate-900 transition-colors">✕</button>
                            </div>
                            <div className="pb-8">{FiltersContent}</div>
                            <TravelButton onClick={() => setShowFilters(false)} className="w-full h-16 rounded-2xl">Apply Filters</TravelButton>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </TravelPage>
    );
};
