import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, RefreshCw, Search, Users, Plus, Minus, X, Clock } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { tboApi, HotelSearchPayload } from '@/services/tboApi';
import { Autocomplete } from '@/components/ui/Autocomplete';
import { TboCity, POPULAR_CITIES } from '@/data/tboData';
import { useAuth } from '@/hooks/useAuth';
import { TravelHero, TravelNotice, TravelPage, TravelPanel, TravelButton, cn } from '@/components/travel/TravelPrimitives';

interface RoomConfig {
    adults: number;
    children: number;
}

const LEGACY_CITY_ID_FIXES: Record<string, string> = {
    '111756': '130443',
    '109594': '111124',
    '118228': '145710',
    '110695': '127343',
    '130445': '144306',
    '130447': '111124',
    '130449': '145710',
    '130448': '127343',
    '149221': '144092',
    '132715': '132068',
    '134107': '131529',
    '140927': '138703',
    '125114': '124015',
    '115201': '124943',
};

const CITY_NAME_ID_HINTS: Record<string, string> = {
    'delhi': '130443',
    'new delhi': '130443',
    'mumbai': '144306',
    'bombay': '144306',
    'bangalore': '111124',
    'bengaluru': '111124',
    'hyderabad': '145710',
    'chennai': '127343',
    'goa': '119805',
    'dubai': '115936',
    'bangkok': '144092',
    'pattaya': '132068',
    'phuket': '131529',
    'singapore': '138703',
    'krabi': '124015',
    'koh samui': '124943',
    'kuala lumpur': '123768',
};

const normalizeCityHintKey = (rawLabel?: string): string => {
    return String(rawLabel || '')
        .toLowerCase()
        .replace(/\(\s*\d+\s*\)\s*$/, '')
        .replace(/\s+/g, ' ')
        .trim();
};

const sanitizeCityId = (rawId: string | number | undefined, rawLabel?: string): string => {
    const normalizedLabel = normalizeCityHintKey(rawLabel);
    const baseId = String(rawId || '').trim();
    const fixedFromId = LEGACY_CITY_ID_FIXES[baseId] || baseId;
    if (/^\d+$/.test(fixedFromId)) return fixedFromId;
    const hintedId = normalizedLabel ? CITY_NAME_ID_HINTS[normalizedLabel] : '';
    return /^\d+$/.test(hintedId) ? hintedId : '';
};

export const HotelSearch: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const editData = location.state?.editData;

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const defaultCity = useMemo(() => {
        return POPULAR_CITIES.find((c) => c.name.toLowerCase() === 'delhi') || POPULAR_CITIES[0];
    }, []);

    const [cityId, setCityId] = useState(
        sanitizeCityId(editData?.destination || defaultCity?.id, editData?.destinationLabel || defaultCity?.name || 'Delhi')
    );
    const [cityLabel, setCityLabel] = useState(editData?.destinationLabel || defaultCity?.name || 'Delhi');
    const [countryCode, setCountryCode] = useState<'IN' | string>(editData?.countryCode || defaultCity?.countryCode || 'IN');
    const [cityOptions, setCityOptions] = useState<TboCity[]>([]);
    const [cityLoading, setCityLoading] = useState(false);
    
    // Multi-room state configuration
    const [roomConfigs, setRoomConfigs] = useState<RoomConfig[]>(
        editData?.adultsPerRoom?.map((a: number, i: number) => ({
            adults: a,
            children: editData.childrenPerRoom?.[i] || 0
        })) || [{ adults: 2, children: 0 }]
    );
    
    const [showGuestPicker, setShowGuestPicker] = useState(false);
    const guestPickerRef = useRef<HTMLDivElement>(null);

    const checkInRef = useRef<HTMLInputElement>(null);
    const checkOutRef = useRef<HTMLInputElement>(null);

    const formatDate = (date: Date) => date.toISOString().split('T')[0];
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    const [checkIn, setCheckIn] = useState(editData?.checkInDate || editData?.checkIn || formatDate(today));
    const [checkOut, setCheckOut] = useState(editData?.checkOutDate || editData?.checkOut || formatDate(tomorrow));

    // Close guest picker on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (guestPickerRef.current && !guestPickerRef.current.contains(event.target as Node)) {
                setShowGuestPicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const countryOptions = [
        { code: 'IN', name: 'India' },
        { code: 'AE', name: 'UAE' },
        { code: 'SG', name: 'Singapore' },
        { code: 'TH', name: 'Thailand' },
        { code: 'MY', name: 'Malaysia' },
        { code: 'ID', name: 'Indonesia' },
        { code: 'US', name: 'USA' },
        { code: 'GB', name: 'UK' },
    ];

    const nights = useMemo(() => {
        const start = new Date(checkIn);
        const end = new Date(checkOut);
        const diffTime = end.getTime() - start.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > 0 ? diffDays : 0;
    }, [checkIn, checkOut]);

    const totalAdults = roomConfigs.reduce((acc, r) => acc + r.adults, 0);
    const totalChildren = roomConfigs.reduce((acc, r) => acc + r.children, 0);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const sanitizedDestination = sanitizeCityId(cityId, cityLabel);

        if (!sanitizedDestination || sanitizedDestination.length < 3) {
            setLoading(false);
            setError('Please select a valid destination from the suggestions.');
            return;
        }

        if (sanitizedDestination !== cityId) {
            setCityId(sanitizedDestination);
        }

        if (nights <= 0) {
            setLoading(false);
            setError('Check-out date must be after check-in date.');
            return;
        }

        const payload: HotelSearchPayload = {
            destination: sanitizedDestination,
            destinationLabel: cityLabel,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            countryCode,
            rooms: roomConfigs.length,
            adultsPerRoom: roomConfigs.map(r => r.adults),
            childrenPerRoom: roomConfigs.map(r => r.children),
            agentId: user?.uid || 'AGENT_PROD_1',
        };

        try {
            const data = await tboApi.searchHotels(payload);
            if (data && data.status === 'SUCCESS') {
                if (!data.hotels || data.hotels.length === 0) {
                    setError('No properties found for these dates. Try different dates or city.');
                } else {
                    navigate('/agent/hotels/results', {
                        state: {
                            searchId: data.searchId,
                            traceId: data.traceId,
                            hotels: data.hotels,
                            total: data.total,
                            queryParams: {
                                ...payload,
                                nights: data.nights,
                                destinationLabel: cityLabel,
                            },
                        },
                    });
                }
            } else {
                setError(data?.message || data?.error || 'No hotels found.');
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || err.message || 'Hotel search failed');
        } finally {
            setLoading(false);
        }
    };

    const getDateLabel = (value: string) =>
        new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', weekday: 'short' });

    const loadCities = async (term: string = '') => {
        setCityLoading(true);
        try {
            const data = await tboApi.getHotelCities(term, countryCode);
            setCityOptions(Array.isArray(data) && data.length > 0 ? data : POPULAR_CITIES.slice(0, 50));
        } catch (error) {
            setCityOptions(POPULAR_CITIES.slice(0, 50));
        } finally {
            setCityLoading(false);
        }
    };

    useEffect(() => { loadCities(cityLabel); }, []);

    useEffect(() => {
        if (!cityOptions.length || !cityLabel) return;

        const correctedId = sanitizeCityId(cityId, cityLabel);
        if (correctedId && correctedId !== cityId) {
            setCityId(correctedId);
            return;
        }

        const idExistsInOptions = cityOptions.some((c) => c.id === cityId);
        if (idExistsInOptions) return;

        const label = cityLabel.toLowerCase().trim();
        const byLabel =
            cityOptions.find((c) => c.name.toLowerCase().trim() === label && (!countryCode || !c.countryCode || c.countryCode === countryCode)) ||
            cityOptions.find((c) => c.name.toLowerCase().trim() === label);

        if (byLabel?.id && byLabel.id !== cityId) {
            setCityId(byLabel.id);
            if (byLabel.countryCode) setCountryCode(byLabel.countryCode);
        }
    }, [cityId, cityLabel, cityOptions, countryCode]);

    return (
        <TravelPage className="pb-20">
            <div className="space-y-8">
                <TravelHero className="bg-slate-900 border-none">
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <span className="inline-block px-3 py-1 rounded-full bg-slate-800 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                                    Global Hotel Service
                                </span>
                                <button 
                                    onClick={() => navigate('/agent/history?type=HOTEL')}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-slate-300 rounded-full text-[10px] font-black uppercase tracking-wider hover:bg-slate-700 transition border border-slate-700"
                                >
                                    <Clock size={12} />
                                    View My Hotels
                                </button>
                            </div>
                            <h1 className="text-4xl font-black tracking-tight text-white md:text-5xl">
                                Smart Stay <span className="text-slate-500">Search</span>
                            </h1>
                            <p className="max-w-md text-base font-medium text-slate-400">
                                Unified access to over 200,000 properties worldwide with direct B2B pricing.
                            </p>
                        </div>
                        <div className="hidden lg:flex gap-4">
                            {[
                                { label: 'Inventory', val: '200k+', sub: 'Global' },
                                { label: 'Status', val: 'Direct', sub: 'B2B Connect' }
                            ].map(item => (
                                <div key={item.label} className="rounded-2xl bg-slate-800/50 p-5 border border-slate-700/50 backdrop-blur-sm">
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{item.label}</div>
                                    <div className="text-2xl font-black text-white">{item.val}</div>
                                    <div className="text-xs font-semibold text-slate-500">{item.sub}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </TravelHero>

                <TravelPanel className="relative -mt-12 overflow-visible p-6 shadow-2xl border border-slate-100">
                    <form onSubmit={handleSearch} className="space-y-6">
                        <div className="grid gap-4 lg:grid-cols-[1.5fr,1fr,1fr,1.5fr]">
                            {/* Destination */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Destination</label>
                                <div className="group relative transition-all focus-within:ring-2 focus-within:ring-slate-900/5 rounded-2xl">
                                    <Autocomplete
                                        options={cityOptions}
                                        labelKey="name"
                                        subLabelKey="country"
                                        valueKey="id"
                                        placeholder="City, region, or area"
                                        onSelect={(value) => {
                                            const match = cityOptions.find(item => item.id === value);
                                            const resolvedLabel = match?.name || cityLabel;
                                            setCityId(sanitizeCityId(value, resolvedLabel));
                                            if (match) {
                                                setCityLabel(match.name);
                                                if (match.countryCode) setCountryCode(match.countryCode);
                                            }
                                        }}
                                        onSearchTermChange={loadCities}
                                        disableInternalFilter
                                        initialValue={cityId}
                                        initialLabel={cityLabel}
                                        icon={<MapPin size={18} className="text-slate-400" />}
                                        inputClassName="h-14 w-full rounded-2xl border-slate-200 bg-white pl-11 pr-4 text-sm font-bold text-slate-900 transition-colors focus:border-slate-900"
                                        dropdownClassName="rounded-2xl mt-2 overflow-hidden border-slate-100 shadow-2xl"
                                    />
                                </div>
                            </div>

                            {/* Check-in */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Check-in</label>
                                <button 
                                    type="button" 
                                    onClick={() => checkInRef.current?.showPicker()} 
                                    className="flex h-14 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 transition-all hover:border-slate-400 focus:border-slate-900"
                                >
                                    <div className="flex items-center gap-3">
                                        <Calendar size={18} className="text-slate-400" />
                                        <span>{getDateLabel(checkIn)}</span>
                                    </div>
                                </button>
                                <input ref={checkInRef} type="date" className="sr-only" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} min={formatDate(today)} />
                            </div>

                            {/* Check-out */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Check-out</label>
                                <button 
                                    type="button" 
                                    onClick={() => checkOutRef.current?.showPicker()} 
                                    className="flex h-14 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 transition-all hover:border-slate-400 focus:border-slate-900"
                                >
                                    <div className="flex items-center gap-3">
                                        <Calendar size={18} className="text-slate-400" />
                                        <span>{getDateLabel(checkOut)}</span>
                                    </div>
                                    <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-black">{nights}N</span>
                                </button>
                                <input ref={checkOutRef} type="date" className="sr-only" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} min={checkIn} />
                            </div>

                            {/* Guests & Rooms */}
                            <div className="space-y-2 relative" ref={guestPickerRef}>
                                <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Guests & Rooms</label>
                                <button
                                    type="button"
                                    onClick={() => setShowGuestPicker(!showGuestPicker)}
                                    className="flex h-14 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 transition-all hover:border-slate-400 focus:border-slate-900"
                                >
                                    <div className="flex items-center gap-3 text-left">
                                        <Users size={18} className="text-slate-400" />
                                        <div className="truncate">
                                            {totalAdults + totalChildren} Guests, {roomConfigs.length} Room
                                        </div>
                                    </div>
                                </button>

                                <AnimatePresence>
                                    {showGuestPicker && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute right-0 top-full z-[100] mt-3 w-80 overflow-hidden rounded-[26px] border border-slate-100 bg-white p-6 shadow-2xl"
                                        >
                                            <div className="max-h-[300px] overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                                                {roomConfigs.map((room, idx) => (
                                                    <div key={idx} className="space-y-4 border-b border-slate-50 pb-4 last:border-0 last:pb-0">
                                                        <div className="flex items-center justify-between">
                                                            <div className="text-xs font-black uppercase tracking-widest text-slate-400">Room {idx + 1}</div>
                                                            {roomConfigs.length > 1 && (
                                                                <button 
                                                                    type="button" 
                                                                    onClick={() => setRoomConfigs(roomConfigs.filter((_, i) => i !== idx))}
                                                                    className="text-red-500 hover:text-red-700 p-1"
                                                                >
                                                                    <X size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-bold text-slate-700">Adults (12y+)</span>
                                                            <div className="flex items-center gap-4">
                                                                <button type="button" onClick={() => {
                                                                    const newRooms = [...roomConfigs];
                                                                    newRooms[idx].adults = Math.max(1, newRooms[idx].adults - 1);
                                                                    setRoomConfigs(newRooms);
                                                                }} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"><Minus size={14} /></button>
                                                                <span className="w-4 text-center font-bold text-slate-900">{room.adults}</span>
                                                                <button type="button" onClick={() => {
                                                                    const newRooms = [...roomConfigs];
                                                                    newRooms[idx].adults = Math.min(4, newRooms[idx].adults + 1);
                                                                    setRoomConfigs(newRooms);
                                                                }} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"><Plus size={14} /></button>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-bold text-slate-700">Children (2-11y)</span>
                                                            <div className="flex items-center gap-4">
                                                                <button type="button" onClick={() => {
                                                                    const newRooms = [...roomConfigs];
                                                                    newRooms[idx].children = Math.max(0, newRooms[idx].children - 1);
                                                                    setRoomConfigs(newRooms);
                                                                }} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"><Minus size={14} /></button>
                                                                <span className="w-4 text-center font-bold text-slate-900">{room.children}</span>
                                                                <button type="button" onClick={() => {
                                                                    const newRooms = [...roomConfigs];
                                                                    newRooms[idx].children = Math.min(4, newRooms[idx].children + 1);
                                                                    setRoomConfigs(newRooms);
                                                                }} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"><Plus size={14} /></button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            
                                            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col gap-3">
                                                {roomConfigs.length < 4 && (
                                                    <button 
                                                        type="button" 
                                                        onClick={() => setRoomConfigs([...roomConfigs, { adults: 2, children: 0 }])}
                                                        className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 py-2.5 text-[11px] font-black uppercase tracking-widest text-slate-500 hover:border-slate-400 hover:text-slate-700 transition-all"
                                                    >
                                                        <Plus size={14} /> Add another room
                                                    </button>
                                                )}
                                                <TravelButton onClick={() => setShowGuestPicker(false)} className="w-full">
                                                    Apply Guests
                                                </TravelButton>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between pt-2">
                             <div className="flex flex-wrap items-center gap-3">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 whitespace-nowrap">Popular:</span>
                                {POPULAR_CITIES.slice(0, 5).map(city => (
                                    <button
                                        key={city.id}
                                        type="button"
                                        onClick={() => {
                                            setCityId(city.id);
                                            setCityLabel(city.name);
                                            if (city.countryCode) setCountryCode(city.countryCode);
                                        }}
                                        className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 border border-slate-100"
                                    >
                                        {city.name}
                                    </button>
                                ))}
                             </div>

                             <TravelButton 
                                type="submit" 
                                disabled={loading} 
                                className="min-w-[220px] h-14 rounded-2xl shadow-xl shadow-slate-200"
                             >
                                {loading ? (
                                    <span className="flex items-center gap-2"><RefreshCw className="animate-spin" size={18} /> Syncing...</span>
                                ) : (
                                    <span className="flex items-center gap-2"><Search size={18} /> Explore stays</span>
                                )}
                             </TravelButton>
                        </div>

                        {error && (
                            <TravelNotice tone="error" className="animate-in fade-in slide-in-from-top-4">
                                <span className="font-black">Inventory Rejection:</span> {error}
                            </TravelNotice>
                        )}
                    </form>
                </TravelPanel>

                {/* Additional context for B2B Agents */}
                <div className="grid gap-6 md:grid-cols-3">
                    {[
                        { title: 'Markup Control', desc: 'Set your own margins and generate beautiful branded PDF quotes for clients.', icon: '🎯' },
                        { title: 'Voucher Express', desc: 'Instant voucher generation upon successful payment processing.', icon: '📄' },
                        { title: '24/7 Support', desc: 'Direct escalation path for active bookings and special requests.', icon: '🛎️' }
                    ].map(card => (
                        <div key={card.title} className="rounded-[26px] bg-white border border-slate-100 p-6 transition-all hover:shadow-lg">
                            <div className="mb-4 text-3xl">{card.icon}</div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 mb-2">{card.title}</h3>
                            <p className="text-xs font-medium leading-relaxed text-slate-500">{card.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </TravelPage>
    );
};
