import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, Calendar, Clock, MapPin, Search, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { tboApi, FlightSearchPayload } from '@/services/tboApi';
import { Autocomplete } from '@/components/ui/Autocomplete';
import { POPULAR_AIRPORTS } from '@/data/tboData';
import { useAuth } from '@/hooks/useAuth';
import { TravelHero, TravelNotice, TravelPage, TravelPanel, cn } from '@/components/travel/TravelPrimitives';

export const FlightSearch: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const editData = location.state?.editData;

    const [origin, setOrigin] = useState(editData?.origin || editData?.departureCity || 'DEL');
    const [destination, setDestination] = useState(editData?.destination || editData?.arrivalCity || 'BOM');
    const [departureDate, setDepartureDate] = useState(editData?.departureDate || new Date().toISOString().split('T')[0]);
    const [returnDate, setReturnDate] = useState(editData?.returnDate || '');
    const [tripType, setTripType] = useState<'ONEWAY' | 'ROUNDTRIP' | 'MULTICITY'>(editData?.tripType || 'ONEWAY');
    const [adults, setAdults] = useState(editData?.adults || 1);
    const [children, setChildren] = useState(editData?.children || 0);
    const [infants, setInfants] = useState(editData?.infants || 0);
    const [cabinClass, setCabinClass] = useState(editData?.cabin === 'BUSINESS' ? '4' : editData?.cabin === 'FIRST' ? '5' : editData?.cabin === 'PREMIUM' ? '3' : '2');
    const [showGuestPicker, setShowGuestPicker] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [duration, setDuration] = useState<number | null>(null);

    useEffect(() => {
        if (departureDate && returnDate && tripType === 'ROUNDTRIP') {
            const start = new Date(departureDate);
            const end = new Date(returnDate);
            const diffTime = Math.abs(end.getTime() - start.getTime());
            setDuration(Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        } else {
            setDuration(null);
        }
    }, [departureDate, returnDate, tripType]);

    const setQuickDate = (days: number) => {
        const next = new Date();
        next.setDate(next.getDate() + days);
        setDepartureDate(next.toISOString().split('T')[0]);
    };

    const handleSwap = () => {
        setOrigin(destination);
        setDestination(origin);
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();

        if (origin === destination) {
            alert('Origin and Destination cannot be the same city.');
            return;
        }

        setLoading(true);
        setError(null);

        const payload: FlightSearchPayload = {
            departureCity: origin.toUpperCase(),
            arrivalCity: destination.toUpperCase(),
            departureDate,
            returnDate: tripType === 'ROUNDTRIP' ? returnDate : null,
            adults,
            children,
            infants,
            tripType: tripType === 'MULTICITY' ? 'ONEWAY' : (tripType as any),
            cabin: cabinClass === '2' ? 'ECONOMY' : cabinClass === '4' ? 'BUSINESS' : cabinClass === '5' ? 'FIRST' : 'ECONOMY',
            agentId: user?.uid || 'AGENT_PROD_1',
        };

        try {
            const data = await tboApi.searchFlights(payload);
            if (data && data.status === 'SUCCESS') {
                navigate('/agent/flights/results', {
                    state: { searchId: data.searchId, flights: data.flights, queryParams: payload },
                });
            } else {
                setError(data?.message || data?.error || 'No flights found. Try different dates or cities.');
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || 'An error occurred during search.');
        } finally {
            setLoading(false);
        }
    };

    const totalPassengers = adults + children + infants;
    const tripOptions = [
        { id: 'ONEWAY', label: 'One Way' },
        { id: 'ROUNDTRIP', label: 'Round Trip' },
        { id: 'MULTICITY', label: 'Multi-City' },
    ] as const;
    const cabinOptions = [
        { id: '2', label: 'Economy' },
        { id: '3', label: 'Premium' },
        { id: '4', label: 'Business' },
        { id: '5', label: 'First' },
    ];
    const highlightRoutes = [
        { label: 'Delhi → Dubai', value: ['DEL', 'DXB'] },
        { label: 'Mumbai → Singapore', value: ['BOM', 'SIN'] },
        { label: 'Delhi → London', value: ['DEL', 'LHR'] },
    ];

    return (
        <TravelPage className="pb-12">
            <div className="space-y-6">
                <TravelHero className="px-0 py-0">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center gap-3">
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Flight desk</p>
                                <button 
                                    onClick={() => navigate('/agent/history?type=FLIGHT')}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-wider hover:bg-blue-100 transition"
                                >
                                    <Clock size={12} />
                                    View My Flights
                                </button>
                            </div>
                            <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">Search and book faster with a calmer surface</h1>
                            <p className="text-sm text-slate-600">Same TBO payloads, less chrome. Edit trips, swap sectors, and launch results in a click.</p>
                        </div>
                        <div className="hidden gap-4 text-sm text-slate-600 md:flex">
                            <div className="simple-card">
                                <div className="travel-label mb-1">Defaults</div>
                                <div className="text-base font-semibold">Round / One-way</div>
                            </div>
                            <div className="simple-card">
                                <div className="travel-label mb-1">Cabins</div>
                                <div className="text-base font-semibold">Economy – First</div>
                            </div>
                        </div>
                    </div>
                </TravelHero>

                <TravelPanel className="p-4 md:p-6">
                    <form onSubmit={handleSearch} className="space-y-5">
                        <div className="flex flex-wrap gap-2">
                            {tripOptions.map((option) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => setTripType(option.id)}
                                    className={cn('pill-tab', tripType === option.id && 'pill-tab-active')}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <div className="grid gap-4 md:grid-cols-[1fr,auto,1fr]">
                            <div className="simple-card simple-field">
                                <span className="travel-label">From</span>
                                <Autocomplete
                                    options={POPULAR_AIRPORTS}
                                    labelKey="city"
                                    subLabelKey="name"
                                    valueKey="code"
                                    placeholder="Departure airport"
                                    onSelect={setOrigin}
                                    initialValue={origin}
                                    icon={<MapPin size={16} className="text-slate-400" />}
                                    inputClassName="simple-input pl-8"
                                    dropdownClassName="simple-card mt-2"
                                    suggestionLabel="Popular airports"
                                />
                            </div>

                            <div className="flex items-center justify-center">
                                <button
                                    type="button"
                                    onClick={handleSwap}
                                    className="simple-card flex h-full items-center justify-center px-4"
                                >
                                    <ArrowLeftRight size={18} className="text-slate-600" />
                                </button>
                            </div>

                            <div className="simple-card simple-field">
                                <span className="travel-label">To</span>
                                <Autocomplete
                                    options={POPULAR_AIRPORTS}
                                    labelKey="city"
                                    subLabelKey="name"
                                    valueKey="code"
                                    placeholder="Arrival airport"
                                    onSelect={setDestination}
                                    initialValue={destination}
                                    icon={<MapPin size={16} className="text-slate-400" />}
                                    inputClassName="simple-input pl-8"
                                    dropdownClassName="simple-card mt-2"
                                    suggestionLabel="Popular airports"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="simple-card simple-field">
                                <span className="travel-label">Departure</span>
                                <input
                                    type="date"
                                    className="simple-input"
                                    value={departureDate}
                                    onChange={(e) => setDepartureDate(e.target.value)}
                                    required
                                />
                                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                                    {[['Today', 0], ['Tomorrow', 1], ['+3 days', 3]].map(([label, days]) => (
                                        <button
                                            key={label}
                                            type="button"
                                            onClick={() => setQuickDate(Number(days))}
                                            className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-slate-300"
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="simple-card simple-field">
                                <span className="travel-label">Return</span>
                                {tripType === 'ROUNDTRIP' ? (
                                    <>
                                        <input
                                            type="date"
                                            className="simple-input"
                                            value={returnDate}
                                            onChange={(e) => setReturnDate(e.target.value)}
                                            min={departureDate}
                                            required
                                        />
                                        <p className="muted-hint">{duration ? `${duration} night itinerary` : 'Choose a return date'}</p>
                                    </>
                                ) : (
                                    <p className="muted-hint">Add a return by switching to round trip.</p>
                                )}
                            </div>

                            <div className="simple-card simple-field relative">
                                <span className="travel-label">Travellers</span>
                                <button
                                    type="button"
                                    onClick={() => setShowGuestPicker((value) => !value)}
                                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-3 text-left text-sm font-semibold text-slate-800"
                                >
                                    <div>
                                        {totalPassengers} passengers
                                        <div className="muted-hint">{adults} adult, {children} child, {infants} infant</div>
                                    </div>
                                    <ArrowRight size={16} className="text-slate-400" />
                                </button>

                                <AnimatePresence>
                                    {showGuestPicker && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 8 }}
                                            className="simple-card absolute left-0 right-0 z-20 mt-3 space-y-4 shadow-sm"
                                        >
                                            {[
                                                { label: 'Adults', value: adults, setValue: setAdults, min: 1, max: 9, sub: '12+ years' },
                                                { label: 'Children', value: children, setValue: setChildren, min: 0, max: 6, sub: '2-12 years' },
                                                { label: 'Infants', value: infants, setValue: setInfants, min: 0, max: 4, sub: 'Under 2 years' },
                                            ].map((item) => (
                                                <div key={item.label} className="flex items-center justify-between">
                                                    <div>
                                                        <div className="text-sm font-semibold text-slate-900">{item.label}</div>
                                                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{item.sub}</div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => item.setValue(Math.max(item.min, item.value - 1))}
                                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg font-bold text-slate-700"
                                                        >
                                                            -
                                                        </button>
                                                        <span className="w-6 text-center text-base font-semibold text-slate-900">{item.value}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => item.setValue(Math.min(item.max, item.value + 1))}
                                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg font-bold text-slate-700"
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() => setShowGuestPicker(false)}
                                                className="w-full rounded-lg bg-slate-900 py-3 text-xs font-black uppercase tracking-[0.18em] text-white"
                                            >
                                                Done
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="simple-card simple-field">
                                <span className="travel-label">Cabin</span>
                                <select
                                    className="simple-input"
                                    value={cabinClass}
                                    onChange={(e) => setCabinClass(e.target.value)}
                                >
                                    {cabinOptions.map((option) => (
                                        <option key={option.id} value={option.id}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="simple-card simple-field md:col-span-2">
                                <span className="travel-label">Quick routes</span>
                                <div className="flex flex-wrap gap-2">
                                    {highlightRoutes.map((route) => (
                                        <button
                                            key={route.label}
                                            type="button"
                                            onClick={() => {
                                                setOrigin(route.value[0]);
                                                setDestination(route.value[1]);
                                            }}
                                            className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
                                        >
                                            {route.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {error ? <TravelNotice tone="error">{error}</TravelNotice> : null}

                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <p className="muted-hint">Clean visuals only. Backend, navigation, and payloads stay identical.</p>
                            <button
                                type="submit"
                                disabled={loading}
                                className="travel-cta flex items-center justify-center gap-3 rounded-lg px-6 py-4 text-sm font-black uppercase tracking-[0.2em] disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                        Searching
                                    </>
                                ) : (
                                    <>
                                        <Search size={18} />
                                        Find flights
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </TravelPanel>
            </div>
        </TravelPage>
    );
};
