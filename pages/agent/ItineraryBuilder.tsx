import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, MapPin, Users, ArrowRight, Hotel as HotelIcon, Car, Check, Map as MapIcon, FileText, DollarSign, Star, Plus, Trash2, ChevronRight, ChevronLeft, Save, Download, Loader2, Clock, Camera, Activity as ActivityIcon, Info, X, Search, GripVertical, RotateCcw, Navigation, IndianRupee, Eye, Printer, RefreshCw, Utensils, CheckCircle, Bed, Info as InfoIcon } from 'lucide-react';
import { City, SightseeingPoint, Activity, Transfer, Destination, Hotel } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { tboApi } from '../../services/tboApi';
import { PricingRule } from '../../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
    haversineDistance, estimateTravelHours, calculateRouteLegs, RouteLeg,
    VEHICLE_DATA, calculateVehicleCost, VehicleCost,
    HOTEL_RATES, DEFAULT_SIGHTSEEING,
    generateDayWise, WizardDay, CityNight, SightseeingItem
} from '../../utils/tourWizardUtils';

// ─── Constants ──────────────────────────────────────────────────────────────
const TOTAL_STEPS = 9;
const STEP_LABELS = ['Tour Basics', 'Route Builder', 'Distance', 'Vehicle', 'Hotels', 'Sightseeing', 'Itinerary', 'Pricing', 'Export'];

// ─── Step Indicator ─────────────────────────────────────────────────────────
const StepBar = ({ step }: { step: number }) => (
    <div className="flex items-center justify-between gap-1 mb-12 overflow-x-auto px-4 py-2 bg-slate-50/50 rounded-2xl border border-slate-100 backdrop-blur-sm">
        {STEP_LABELS.map((label, i) => (
            <React.Fragment key={i}>
                <div className="flex flex-col items-center min-w-[70px] relative z-10">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-black transition-all duration-500 transform ${i + 1 < step ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100 rotate-3' : i + 1 === step ? 'bg-slate-900 text-white shadow-xl shadow-slate-200 -rotate-3 scale-110' : 'bg-white text-slate-300 border border-slate-200'}`}>
                        {i + 1 < step ? <Check size={16} strokeWidth={3} /> : i + 1}
                    </div>
                    <span className={`text-[9px] mt-2 font-bold uppercase tracking-tighter transition-colors duration-300 ${i + 1 === step ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                    <div className="flex-1 min-w-[20px] h-[2px] mt-[-18px] relative bg-slate-200 rounded-full overflow-hidden">
                        <div className={`absolute left-0 top-0 h-full bg-emerald-400 transition-all duration-700 ease-in-out ${i + 1 < step ? 'w-full' : 'w-0'}`} />
                    </div>
                )}
            </React.Fragment>
        ))}
    </div>
);

// ─── Main Component ─────────────────────────────────────────────────────────
export const ItineraryBuilder = () => {
    const { user } = useAuth();

    // Core state
    const [step, setStep] = useState(1);
    const [tourName, setTourName] = useState('');
    const [clientName, setClientName] = useState('');
    const [clientEmail, setClientEmail] = useState('');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [adults, setAdults] = useState(2);
    const [children, setChildren] = useState(0);
    const [tripType, setTripType] = useState('Standard');
    const [vehicleKey, setVehicleKey] = useState('sedan');
    const [returnToStart, setReturnToStart] = useState(true);
    const [pricingRule, setPricingRule] = useState<PricingRule>(adminService.getPricingRuleSync());

    // Cities & Route
    const [allCities, setAllCities] = useState<City[]>([]);
    const [routeCities, setRouteCities] = useState<City[]>([]);
    const [citySearch, setCitySearch] = useState('');
    const [cityFilter, setCityFilter] = useState<'Domestic' | 'International' | 'All'>('Domestic');

    // Distance
    const [legs, setLegs] = useState<RouteLeg[]>([]);
    const [totalKm, setTotalKm] = useState(0);

    // Vehicle cost
    const [vehicleCost, setVehicleCost] = useState<VehicleCost>({ perKmTotal: 0, driverTotal: 0, tollParking: 0, total: 0 });

    // Hotels
    const [hotelCategory, setHotelCategory] = useState<string>('4 Star');
    const [cityNights, setCityNights] = useState<CityNight[]>([]);

    // Day-wise
    const [dayWise, setDayWise] = useState<WizardDay[]>([]);

    // Catalog Services
    const [catalogActivities, setCatalogActivities] = useState<Activity[]>([]);
    const [catalogTransfers, setCatalogTransfers] = useState<Transfer[]>([]);
    const [catalogHotels, setCatalogHotels] = useState<Hotel[]>([]);
    const [adminDestinations, setAdminDestinations] = useState<Destination[]>([]);

    // Pricing
    const [markupPercent, setMarkupPercent] = useState(10);
    const [serviceCharge, setServiceCharge] = useState(0);
    const [discount, setDiscount] = useState(0);
    const [guideFee, setGuideFee] = useState(0);
    const [gstEnabled, setGstEnabled] = useState(false);
    const [gstPercent, setGstPercent] = useState(5);

    const [loading, setLoading] = useState(false);
    const [dragIdx, setDragIdx] = useState<number | null>(null); // For route builder cities
    const [dragSvcParams, setDragSvcParams] = useState<{ dayIdx: number, svcIdx: number } | null>(null); // For added services list

    // Add Service Panel state
    const [addServiceDayIdx, setAddServiceDayIdx] = useState<number | null>(null);
    const [addHotelDayIdx, setAddHotelDayIdx] = useState<number | null>(null);
    const [svcSearch, setSvcSearch] = useState('');
    const [svcTab, setSvcTab] = useState<'ACTIVITY' | 'TRANSFER' | 'HOTEL' | 'CUSTOM'>('ACTIVITY');
    const [customSvc, setCustomSvc] = useState({ name: '', type: 'ACTIVITY' as 'ACTIVITY' | 'TRANSFER', cost: 0, description: '' });
    
    // Live Hotels Wizard related
    const [livePrices, setLivePrices] = useState<Record<string, { minPrice: number, traceId: string, loading: boolean }>>({});
    const [selectedLiveHotels, setSelectedLiveHotels] = useState<Record<string, { 
        hotelName: string, 
        hotelCode: string, 
        roomName: string, 
        roomCode: string, 
        price: number, 
        image?: string,
        starRating?: string
    }>>({});
    const [isHotelModalOpen, setIsHotelModalOpen] = useState(false);
    const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
    const [modalCity, setModalCity] = useState('');
    const [modalHotels, setModalHotels] = useState<any[]>([]);
    const [modalRooms, setModalRooms] = useState<any[]>([]);
    const [modalTraceId, setModalTraceId] = useState('');
    const [modalLoading, setModalLoading] = useState(false);
    const [activeHotelIndex, setActiveHotelIndex] = useState<number | null>(null);

    const fetchLivePrice = useCallback(async (cityName: string, category: string) => {
        setLivePrices(prev => ({ ...prev, [cityName]: { ...prev[cityName], loading: true } }));
        try {
            // 1. Resolve City
            const cities = await tboApi.getHotelCities(cityName);
            if (!cities || cities.length === 0) throw new Error("City not found");
            const cityId = cities[0].id;

            // 2. Search
            const data = await tboApi.searchHotels({
                destination: cityId.toString(),
                checkIn: startDate,
                checkOut: new Date(new Date(startDate).getTime() + (cityNights.find(cn => cn.cityName === cityName)?.nights || 1) * 86400000).toISOString().split('T')[0],
                rooms: 1,
                adultsPerRoom: [adults],
                childrenPerRoom: [children],
                agentId: 'WIZARD'
            });

            if (data?.success && data.hotels?.[0]) {
                setLivePrices(prev => ({
                    ...prev,
                    [cityName]: { minPrice: data.hotels[0].finalPrice, traceId: data.searchId, loading: false }
                }));
            } else {
                setLivePrices(prev => ({ ...prev, [cityName]: { ...prev[cityName] || {}, loading: false } }));
            }
        } catch (error) {
            console.error('Fetch live price error:', error);
            setLivePrices(prev => ({ ...prev, [cityName]: { ...prev[cityName] || {}, loading: false } }));
        }
    }, [startDate, cityNights, adults, children]);

    const openHotelModal = async (cityName: string) => {
        setModalCity(cityName);
        setModalLoading(true);
        setIsHotelModalOpen(true);
        try {
            const cities = await tboApi.getHotelCities(cityName);
            if (!cities || cities.length === 0) throw new Error("City not found");
            const cityId = cities[0].id;

            const data = await tboApi.searchHotels({
                destination: cityId.toString(),
                checkIn: startDate,
                checkOut: new Date(new Date(startDate).getTime() + (cityNights.find(cn => cn.cityName === cityName)?.nights || 1) * 86400000).toISOString().split('T')[0],
                rooms: 1,
                adultsPerRoom: [adults],
                childrenPerRoom: [children],
                agentId: 'WIZARD'
            });

            if (data?.success) {
                setModalHotels(data.hotels);
                setModalTraceId(data.searchId);
            }
        } catch (err) {
            console.error("Failed to fetch hotels:", err);
        } finally {
            setModalLoading(false);
        }
    };

    const fetchRooms = async (hotel: any, index: number) => {
        setModalLoading(true);
        setActiveHotelIndex(index);
        try {
            const nights = cityNights.find(cn => cn.cityName === modalCity)?.nights || 1;
            const checkOut = new Date(new Date(startDate).getTime() + (nights * 86400000)).toISOString().split('T')[0];
            const data = await tboApi.hotelDetails(hotel.hotelId || hotel.HotelCode, {
                checkIn: startDate,
                checkOut,
                rooms: 1,
                guestsPerRoom: adults + children,
                searchId: modalTraceId,
                resultIndex: hotel.resultIndex !== undefined ? hotel.resultIndex : hotel.ResultIndex
            });

            if (data && (data.success || data.status === 'SUCCESS') && (data.rooms || data.Hotels?.[0]?.Rooms)) {
                setModalRooms(data.rooms || data.Hotels[0].Rooms);
                setIsRoomModalOpen(true);
            } else {
                alert(data?.message || data?.error || "No rates available for this selection.");
            }
        } catch (error) {
            console.error("Fetch rooms failed:", error);
            alert("Connection error while fetching rates.");
        } finally {
            setModalLoading(false);
        }
    };

    const handleSelectRoom = async (room: any) => {
        const hotel = modalHotels[activeHotelIndex!];
        
        const selection = {
            hotelName: hotel.hotelName || hotel.HotelName,
            hotelCode: hotel.hotelId || hotel.HotelCode,
            roomName: room.roomType || room.RoomTypeName,
            roomCode: (room.roomIndex || room.RoomIndex || 0).toString(),
            price: room.totalPrice || room.Price?.PublishedPriceRoundedOff || 0,
            image: hotel.imageUrl || hotel.HotelPicture,
            starRating: hotel.starRating || hotel.StarRating,
            city: modalCity,
            days: cityNights.find(cn => cn.cityName === modalCity)?.nights || 1,
            nights: cityNights.find(cn => cn.cityName === modalCity)?.nights || 1,
            traceId: modalTraceId,
            resultIndex: room.resultIndex !== undefined ? room.resultIndex : (hotel.resultIndex !== undefined ? hotel.resultIndex : hotel.ResultIndex),
            mealPlan: room.mealPlan || room.MealPlan
        };

        if (addHotelDayIdx !== null) {
            const u = [...dayWise];
            if (!u[addHotelDayIdx].addedServices) u[addHotelDayIdx].addedServices = [];
            u[addHotelDayIdx].addedServices!.push({
                type: 'HOTEL',
                id: `tbo-${hotel.hotelId}-${room.roomIndex}`,
                name: `${hotel.hotelName} (${room.roomType})`,
                cost: selection.price / (selection.nights || 1), // Store unit cost
                currency: 'INR',
                description: `Live TBO Hotel in ${modalCity}. Room: ${room.roomType}`,
                imageUrl: hotel.imageUrl,
                hotelCode: hotel.hotelId,
                roomCode: room.roomIndex.toString(),
                resultIndex: selection.resultIndex,
                traceId: modalTraceId,
                checkIn: u[addHotelDayIdx].date,
                nights: 1,
                starRating: hotel.starRating,
                liveApi: true,
                mealPlan: room.mealPlan
            });
            setDayWise(u);
            setAddHotelDayIdx(null);
            setAddServiceDayIdx(null);
        } else {
            setSelectedLiveHotels(prev => ({ ...prev, [modalCity]: selection }));
        }

        setIsRoomModalOpen(false);
        setIsHotelModalOpen(false);

        // Notify backend of selection
        tboApi.saveFlightSelection(selection).catch(console.error); // Reuse save selector if needed or use dedicated endpoint
    };

    // ─── Fetch Cities & Rules ───────────────────────────────────────────────
    useEffect(() => {
        fetch('/api/v1/agent/cities').then(r => r.json()).then(setAllCities).catch(console.error);
        adminService.getPricingRule().then(setPricingRule).catch(console.error);
        adminService.getActivities().then(setCatalogActivities).catch(console.error);
        adminService.getTransfers().then(setCatalogTransfers).catch(console.error);
        adminService.getHotels().then(setCatalogHotels).catch(console.error);
        adminService.getDestinations().then(setAdminDestinations).catch(console.error);
    }, []);

    // ─── Recalculate Route Legs ─────────────────────────────────────────────
    useEffect(() => {
        if (routeCities.length >= 2) {
            const l = calculateRouteLegs(routeCities);
            setLegs(l);
            setTotalKm(l.reduce((s, leg) => s + leg.distanceKm, 0));
        } else {
            setLegs([]); setTotalKm(0);
        }
    }, [routeCities]);

    // ─── Recalculate Vehicle Cost ───────────────────────────────────────────
    useEffect(() => {
        const totalDays = dayWise.length || Math.max(1, cityNights.reduce((s, cn) => s + cn.nights, 0) + routeCities.length - 1);

        // Use pricingRule rates if available, else fallback to defaults
        const vRates = pricingRule.wizardSettings?.vehicleRates?.[vehicleKey] || VEHICLE_DATA[vehicleKey];
        const rawCost = calculateVehicleCost(totalKm, totalDays, vehicleKey, vRates);
        setVehicleCost(rawCost);
    }, [totalKm, vehicleKey, dayWise.length, cityNights, pricingRule]);

    // ─── Build CityNights when route changes ────────────────────────────────
    useEffect(() => {
        const intermediate = routeCities.filter((_, i) => i > 0 && i < routeCities.length - (returnToStart ? 1 : 0));
        setCityNights(prev => {
            return intermediate.map(c => {
                const existing = prev.find(cn => cn.cityName === c.name);
                if (existing) return existing;

                // Resolve destination for this city
                const dest = adminDestinations.find(d =>
                    d.name.toLowerCase() === c.name.toLowerCase() ||
                    (d as any).city?.toLowerCase() === c.name.toLowerCase()
                );

                // Build sightseeing list from admin/DMC catalog first
                let sightseeing: SightseeingItem[] = [];
                if (dest && catalogActivities.length > 0) {
                    const catalogItems = catalogActivities
                        .filter(a =>
                            a.destinationId === dest.id &&
                            a.isActive &&
                            (a.activityType === 'Sightseeing' || a.activityType === 'Activity' || a.activityType === 'Excursion')
                        )
                        .map(a => ({
                            name: a.activityName || a.name || '',
                            fee: a.costAdult || 0,
                            selected: true,
                            description: a.description,
                            duration: a.duration,
                            imageUrl: a.imageUrl,
                            source: 'catalog' as const,
                            activityId: a.id,
                        }));
                    sightseeing = catalogItems;
                }

                // Fall back to hardcoded defaults if catalog has nothing
                if (sightseeing.length === 0) {
                    sightseeing = (DEFAULT_SIGHTSEEING[c.name] || []).map(s => ({
                        ...s,
                        selected: true,
                        source: 'default' as const,
                    }));
                }

                return { cityName: c.name, nights: 1, sightseeing };
            });
        });
    }, [routeCities, returnToStart, catalogActivities, adminDestinations]);

    // ─── Generate Day-wise ──────────────────────────────────────────────────
    useEffect(() => {
        if (routeCities.length >= 2 && legs.length > 0) {
            setDayWise(generateDayWise(routeCities, cityNights, startDate, legs));
        }
    }, [routeCities, cityNights, startDate, legs]);

    // ─── Handle Trip Style Auto-Config ───────────────────────────────────────
    useEffect(() => {
        if (tripType === 'Luxury') setHotelCategory('Luxury');
        else if (tripType === 'Honeymoon') setHotelCategory('5 Star');
        else if (tripType === 'Standard') setHotelCategory('3 Star');
        else if (tripType === 'Adventure') setHotelCategory('3 Star');
        else if (tripType === 'Family') setHotelCategory('4 Star');
    }, [tripType]);

    // ─── Computed Prices ────────────────────────────────────────────────────
    const rooms = Math.ceil(adults / 2);
    const totalNights = cityNights.reduce((s, cn) => s + cn.nights, 0);

    // Dynamic Hotel Rates from Admin
    const activeHotelRate = pricingRule.wizardSettings?.hotelRates?.[hotelCategory] || HOTEL_RATES[hotelCategory] || 4000;
    
    // Calculate total hotel cost, replacing static rates with live ones if selected
    const hotelCost = cityNights.reduce((acc, cn) => {
        if (selectedLiveHotels[cn.cityName]) {
            return acc + (selectedLiveHotels[cn.cityName].price);
        }
        return acc + (cn.nights * rooms * activeHotelRate);
    }, 0);

    const sightseeingCost = cityNights.reduce((s, cn) => s + cn.sightseeing.filter(x => x.selected).reduce((a, x) => a + x.fee, 0), 0) * (adults + children);
    const addedServicesCost = dayWise.reduce((daySum, day) => daySum + (day.addedServices?.reduce((s, svc) => s + svc.cost, 0) || 0), 0);
    const subtotal = vehicleCost.total + hotelCost + sightseeingCost + addedServicesCost + guideFee;
    const markupAmt = Math.round(subtotal * markupPercent / 100);
    const preTaxTotal = subtotal + markupAmt + serviceCharge - discount;
    const gstAmt = gstEnabled ? Math.round(preTaxTotal * gstPercent / 100) : 0;
    const grandTotal = preTaxTotal + gstAmt;
    const perPerson = Math.round(grandTotal / Math.max(adults + children, 1));

    // ─── Helpers ────────────────────────────────────────────────────────────
    const addCity = (city: City) => {
        let r = [...routeCities];
        if (returnToStart && r.length >= 2 && r[r.length - 1].id === r[0].id) {
            r.splice(r.length - 1, 0, city);
        } else {
            r.push(city);
            if (returnToStart && r.length >= 2) r.push(r[0]);
        }
        setRouteCities(r);
    };

    const removeRouteCity = (idx: number) => {
        const r = [...routeCities]; r.splice(idx, 1); setRouteCities(r);
    };

    const handleDragStart = (idx: number) => setDragIdx(idx);
    const handleDragOver = (e: React.DragEvent, idx: number) => {
        e.preventDefault();
        if (dragIdx === null || dragIdx === idx) return;
        const r = [...routeCities];
        const [item] = r.splice(dragIdx, 1);
        r.splice(idx, 0, item);
        setRouteCities(r);
        setDragIdx(idx);
    };
    const handleDragEnd = () => setDragIdx(null);

    // Added Services Drag & Drop
    const handleSvcDragStart = (e: React.DragEvent, dayIdx: number, svcIdx: number) => {
        e.dataTransfer.effectAllowed = 'move';
        // Setting dataTransfer is needed for Firefox
        e.dataTransfer.setData('text/plain', `${dayIdx}:${svcIdx}`);
        setDragSvcParams({ dayIdx, svcIdx });
    };

    const handleSvcDrop = (e: React.DragEvent, targetDayIdx: number, targetSvcIdx?: number) => {
        e.preventDefault();
        if (!dragSvcParams) return;

        const { dayIdx: srcDayIdx, svcIdx: srcSvcIdx } = dragSvcParams;

        // Prevent dropping on self
        if (srcDayIdx === targetDayIdx && srcSvcIdx === targetSvcIdx) {
            setDragSvcParams(null);
            return;
        }

        const newDayWise = [...dayWise];
        const scrService = newDayWise[srcDayIdx].addedServices![srcSvcIdx];

        // Remove from source
        newDayWise[srcDayIdx].addedServices!.splice(srcSvcIdx, 1);

        // Add to destination
        if (!newDayWise[targetDayIdx].addedServices) {
            newDayWise[targetDayIdx].addedServices = [];
        }

        if (targetSvcIdx !== undefined) {
            // Insert at specific position
            newDayWise[targetDayIdx].addedServices!.splice(targetSvcIdx, 0, scrService);
        } else {
            // Push to end of target day
            newDayWise[targetDayIdx].addedServices!.push(scrService);
        }

        setDayWise(newDayWise);
        setDragSvcParams(null);
    };

    const filteredCities = allCities.filter(c => c.category === 'Domestic' && c.name.toLowerCase().includes(citySearch.toLowerCase()));

    const nextStep = () => { if (step < TOTAL_STEPS) setStep(step + 1); };
    const prevStep = () => { if (step > 1) setStep(step - 1); };

    // ─── STEP 1: Tour Basics ────────────────────────────────────────────────
    const renderStep1 = () => (
        <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                <h2 className="text-2xl font-bold text-slate-800 mb-1">🗺️ Tour Basics</h2>
                <p className="text-slate-500 text-sm mb-6">Set up the foundation for your domestic tour package</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Tour Name</label>
                        <input type="text" value={tourName} onChange={e => setTourName(e.target.value)} placeholder="e.g. Golden Triangle Tour" className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-lg" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Client Name</label>
                        <input type="text" value={clientName} onChange={e => setClientName(e.target.value)} placeholder="e.g. Rajesh Sharma" className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Client Email</label>
                        <input type="email" value={clientEmail} onChange={e => setClientEmail(e.target.value)} placeholder="e.g. rajesh@email.com" className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Start Date</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Adults</label>
                            <input type="number" min={1} value={adults} onChange={e => setAdults(+e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Children</label>
                            <input type="number" min={0} value={children} onChange={e => setChildren(+e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-slate-700 mb-3 text-indigo-600">Trip Style</label>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                            {['Standard', 'Honeymoon', 'Family', 'Adventure', 'Luxury'].map(t => (
                                <button key={t} onClick={() => setTripType(t)}
                                    className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition-all ${tripType === t ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-500 hover:border-indigo-200'}`}>
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-slate-700 mb-3 text-indigo-600">Vehicle Type</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {Object.entries(VEHICLE_DATA).map(([key, v]) => (
                                <button key={key} onClick={() => setVehicleKey(key)}
                                    className={`p-4 rounded-xl border-2 text-center transition-all ${vehicleKey === key ? 'border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100 scale-[1.02]' : 'border-slate-100 hover:border-indigo-200'}`}>
                                    <div className="text-2xl mb-1">{v.icon}</div>
                                    <div className="font-bold text-sm text-slate-800">{v.label}</div>
                                    <div className="text-[10px] text-slate-400 font-medium">{v.capacity}</div>
                                    <div className="text-xs font-black text-indigo-600 mt-1">₹{pricingRule.wizardSettings?.vehicleRates?.[key]?.perKm || v.perKm}/km</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    // ─── STEP 2: Route Builder ──────────────────────────────────────────────
    const renderStep2 = () => (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">🗺️ Route Builder</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Select your starting point and stops in order</p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-4">
                    <div className="relative group">
                        <Search className="absolute left-3 top-2.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                        <input type="text" placeholder="Search cities..." value={citySearch} onChange={e => setCitySearch(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm" />
                    </div>

                    <div className="flex bg-slate-100 p-1 rounded-xl">
                        {['Domestic', 'International', 'All'].map(f => (
                            <button key={f} onClick={() => setCityFilter(f as any)}
                                className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${cityFilter === f ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                                {f}
                            </button>
                        ))}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-2 max-h-[350px] overflow-y-auto shadow-sm custom-scrollbar">
                        {filteredCities.map(city => (
                            <button key={city.id} onClick={() => addCity(city)}
                                className="w-full text-left p-3 hover:bg-slate-50 rounded-lg flex items-center justify-between group transition-colors">
                                <span className="text-sm font-semibold text-slate-700 group-hover:text-indigo-600">{city.name}</span>
                                <Plus size={14} className="text-slate-300 group-hover:text-indigo-400" />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Route Timeline */}
                <div className="md:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 h-[480px] flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2"><Navigation size={16} className="text-indigo-600" /> Route</h3>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={returnToStart} onChange={e => {
                                setReturnToStart(e.target.checked);
                                if (e.target.checked && routeCities.length >= 2 && routeCities[routeCities.length - 1].id !== routeCities[0].id) {
                                    setRouteCities(prev => [...prev, prev[0]]);
                                } else if (!e.target.checked && routeCities.length >= 3 && routeCities[routeCities.length - 1].id === routeCities[0].id) {
                                    setRouteCities(prev => prev.slice(0, -1));
                                }
                            }} className="w-4 h-4 rounded text-indigo-600" />
                            <span className="text-xs font-bold text-slate-600">Return to Start</span>
                            <RotateCcw size={12} className="text-slate-400" />
                        </label>
                    </div>
                    {routeCities.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-100 rounded-xl">
                            <MapIcon size={40} className="opacity-20 mb-3" />
                            <p className="text-sm">Add cities from the left to build your route</p>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto space-y-2">
                            {routeCities.map((city, idx) => {
                                const isReturn = returnToStart && idx === routeCities.length - 1 && idx > 0 && city.id === routeCities[0].id;
                                return (
                                    <div key={`${city.id}-${idx}`} draggable={!isReturn} onDragStart={() => handleDragStart(idx)} onDragOver={e => handleDragOver(e, idx)} onDragEnd={handleDragEnd}
                                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all group ${dragIdx === idx ? 'bg-indigo-50 border-indigo-300 shadow-lg' : 'bg-slate-50 border-slate-200'}`}>
                                        {!isReturn && <GripVertical size={16} className="text-slate-300 cursor-grab active:cursor-grabbing" />}
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${isReturn ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white'}`}>
                                            {isReturn ? <RotateCcw size={14} /> : idx + 1}
                                        </div>
                                        <div className="flex-1">
                                            <span className="font-bold text-slate-800 text-sm">{city.name}</span>
                                            {idx === 0 && <span className="ml-2 text-[10px] font-bold text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded">START</span>}
                                            {isReturn && <span className="ml-2 text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded">RETURN</span>}
                                        </div>
                                        {idx < routeCities.length - 1 && legs[idx] && (
                                            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">{legs[idx].distanceKm} km</span>
                                        )}
                                        {!isReturn && idx > 0 && (
                                            <button onClick={() => removeRouteCity(idx)} className="p-1 text-slate-300 hover:text-red-500 transition"><Trash2 size={14} /></button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {routeCities.length >= 2 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
                            <span className="text-slate-500">Route: <strong className="text-slate-800">{routeCities.map(c => c.name).join(' → ')}</strong></span>
                            <span className="font-bold text-indigo-600">{totalKm} km total</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    // ─── STEP 3: Distance & Travel Time ─────────────────────────────────────
    const renderStep3 = () => (
        <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">📏 Distance & Travel Time</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Auto-calculated based on coordinates with 1.3× road factor</p>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                {legs.map((leg, i) => (
                    <div key={i} className="flex items-center p-5 border-b border-slate-100 last:border-b-0 hover:bg-slate-50 transition">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm mr-4">{i + 1}</div>
                        <div className="flex-1">
                            <div className="font-bold text-slate-800">{leg.from.name} → {leg.to.name}</div>
                        </div>
                        <div className="text-right">
                            <div className="font-bold text-lg text-slate-800">{leg.distanceKm} km</div>
                            <div className="text-xs text-slate-500 flex items-center justify-end gap-1"><Clock size={12} /> ~{leg.travelHours} hours</div>
                        </div>
                    </div>
                ))}
                <div className="p-5 bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between">
                    <span className="font-bold text-slate-700">Total Route Distance</span>
                    <span className="text-2xl font-black text-indigo-600">{totalKm} km</span>
                </div>
            </div>
        </div>
    );

    // ─── STEP 4: Vehicle Pricing ────────────────────────────────────────────
    const renderStep4 = () => {
        const v = VEHICLE_DATA[vehicleKey];
        const totalDays = dayWise.length || Math.max(1, cityNights.reduce((s, cn) => s + cn.nights, 0) + routeCities.length - 1);
        return (
            <div className="max-w-3xl mx-auto">
                <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">🚗 Vehicle Pricing</h2>
                <p className="text-center text-slate-500 text-sm mb-6">Transport cost for {v.label} ({v.capacity})</p>
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                        {Object.entries(VEHICLE_DATA).map(([key, vd]) => (
                            <button key={key} onClick={() => setVehicleKey(key)} className={`p-3 rounded-xl border-2 text-center transition ${vehicleKey === key ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200'}`}>
                                <div className="text-xl">{vd.icon}</div>
                                <div className="text-xs font-bold text-slate-700">{vd.label}</div>
                                <div className="text-xs text-indigo-600 font-bold">₹{vd.perKm}/km</div>
                            </button>
                        ))}
                    </div>
                    <div className="space-y-3 border-t border-slate-100 pt-5">
                        <div className="flex justify-between text-sm"><span className="text-slate-600">Distance × Rate</span><span className="font-bold text-slate-800">{Math.max(totalKm, totalDays * 250)} km × ₹{v.perKm} = ₹{vehicleCost.perKmTotal.toLocaleString()}</span></div>
                        <div className="flex justify-between text-sm"><span className="text-slate-600">Driver Allowance</span><span className="font-bold text-slate-800">{totalDays} days × ₹{v.driverAllowance} = ₹{vehicleCost.driverTotal.toLocaleString()}</span></div>
                        <div className="flex justify-between text-sm"><span className="text-slate-600">Toll / Parking (est.)</span><span className="font-bold text-slate-800">{totalDays} days × ₹500 = ₹{vehicleCost.tollParking.toLocaleString()}</span></div>
                        <div className="flex justify-between pt-3 border-t border-slate-200 text-lg"><span className="font-bold text-slate-700">Total Transport</span><span className="font-black text-indigo-600">₹{vehicleCost.total.toLocaleString()}</span></div>
                    </div>
                </div>
            </div>
        );
    };

    // ─── STEP 5: Hotel Nights ───────────────────────────────────────────────
    const renderStep5 = () => (
        <div className="max-w-3xl mx-auto pb-10">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">🏨 Hotel Selection</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Choose how you want to price your hotels</p>
            
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-4">
                <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-semibold text-slate-700">Default Category (Offline/Manual)</label>
                    <span className="text-xs text-slate-400 font-medium">Used as fallback if live hotel is not selected</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                    {Object.entries(HOTEL_RATES).map(([cat, rate]) => (
                        <button key={cat} onClick={() => setHotelCategory(cat)} className={`px-4 py-2 rounded-xl border-2 text-sm font-bold transition-all transform active:scale-95 ${hotelCategory === cat ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-600 hover:border-slate-200'}`}>
                            {cat} <span className="text-xs opacity-70 ml-1">₹{rate}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                {cityNights.map((cn, idx) => {
                    const live = livePrices[cn.cityName];
                    const selected = selectedLiveHotels[cn.cityName];
                    
                    return (
                        <div key={cn.cityName} className={`bg-white rounded-2xl shadow-sm border transition-all ${selected ? 'border-emerald-200 ring-1 ring-emerald-100' : 'border-slate-200'}`}>
                            <div className="p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold shadow-sm"><HotelIcon size={20} /></div>
                                        <div>
                                            <div className="font-bold text-slate-800 text-lg leading-tight">{cn.cityName}</div>
                                            <div className="text-xs text-slate-400 font-medium">{cn.nights} nights stay</div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                                        <button onClick={() => { const u = [...cityNights]; u[idx].nights = Math.max(0, u[idx].nights - 1); setCityNights(u); }} className="px-3 py-2 hover:bg-slate-200 text-slate-500 transition-colors font-bold">−</button>
                                        <span className="px-3 py-2 text-sm font-bold w-10 text-center text-slate-700">{cn.nights}</span>
                                        <button onClick={() => { const u = [...cityNights]; u[idx].nights += 1; setCityNights(u); }} className="px-3 py-2 hover:bg-slate-200 text-slate-500 transition-colors font-bold">+</button>
                                    </div>
                                </div>

                                {selected ? (
                                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100 relative group">
                                        <button onClick={() => setSelectedLiveHotels(prev => { const n = {...prev}; delete n[cn.cityName]; return n; })} className="absolute top-2 right-2 p-1.5 bg-white text-emerald-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm border border-emerald-100"><X size={14} /></button>
                                        <div className="flex gap-4">
                                            {selected.image && <img src={selected.image} className="w-20 h-20 rounded-lg object-cover shadow-sm bg-white" alt="" />}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-1.5 mb-0.5">
                                                    <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">Live Select</span>
                                                    <div className="flex text-amber-400">
                                                        {Array.from({ length: Number(selected.starRating) || 3 }).map((_, i) => <Star key={i} size={10} fill="currentColor" />)}
                                                    </div>
                                                </div>
                                                <h4 className="font-bold text-slate-800 truncate">{selected.hotelName}</h4>
                                                <p className="text-xs text-slate-500 truncate mb-2">{selected.roomName}</p>
                                                <div className="text-lg font-black text-emerald-700 flex items-baseline gap-1">
                                                    <IndianRupee size={14} /> {selected.price.toLocaleString()}
                                                    <span className="text-[10px] text-emerald-600 font-bold ml-1 opacity-70">TOTAL FOR {cn.nights} NIGHTS</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col md:flex-row gap-3">
                                        <div className="flex-1 bg-slate-50 rounded-xl border border-dashed border-slate-200 p-4 flex flex-col justify-center items-center text-center group cursor-pointer hover:bg-indigo-50/50 hover:border-indigo-200 transition-all active:scale-[0.98]"
                                             onClick={() => fetchLivePrice(cn.cityName, hotelCategory)}>
                                            {live?.loading ? (
                                                <div className="flex flex-col items-center py-2">
                                                    <Loader2 size={24} className="animate-spin text-indigo-500 mb-2" />
                                                    <span className="text-xs font-bold text-slate-400 animate-pulse">Fetching TBO rates...</span>
                                                </div>
                                            ) : live?.minPrice ? (
                                                <div className="py-1">
                                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">Starting from</span>
                                                    <div className="text-2xl font-black text-slate-800 flex items-center justify-center gap-1">
                                                        <IndianRupee size={18} /> {live.minPrice.toLocaleString()}
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 font-bold group-hover:text-indigo-500 transition-colors mt-1 block">Click to Refresh Rate</span>
                                                </div>
                                            ) : (
                                                <div className="py-2">
                                                    <div className="flex items-center justify-center gap-2 mb-1">
                                                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                                                        <span className="text-sm font-black text-indigo-600 uppercase tracking-tight">Check Live TBO Rates</span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 font-bold">Category: {hotelCategory}</span>
                                                </div>
                                            )}
                                        </div>

                                        <button onClick={() => openHotelModal(cn.cityName)}
                                                className="md:w-44 bg-slate-900 text-white rounded-xl shadow-lg border border-slate-800 flex flex-col items-center justify-center p-4 hover:bg-slate-800 hover:translate-y-[-2px] transition-all transform active:scale-95 group">
                                            <Search size={22} className="mb-2 text-indigo-400 group-hover:scale-110 transition-transform" />
                                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-0.5 leading-none">Tour Wizard</span>
                                            <span className="text-sm font-bold leading-tight">Pick Specific Hotel</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {cityNights.length > 0 && (
                <div className="mt-8 p-6 bg-indigo-600 rounded-3xl text-white shadow-xl shadow-indigo-100 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="text-center md:text-left">
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200 mb-1">Accommodation Total</div>
                        <div className="text-sm font-bold text-indigo-100">{totalNights} Nights • {rooms} Room(s) for {adults + children} pax</div>
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold opacity-60">₹</span>
                        <span className="text-4xl font-black">{hotelCost.toLocaleString()}</span>
                    </div>
                </div>
            )}
        </div>
    );

    // ─── STEP 6: Sightseeing Planner ────────────────────────────────────────
    const renderStep6 = () => (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">📸 Sightseeing Planner</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Select attractions for each city</p>
            <div className="space-y-4">
                {cityNights.map((cn, cIdx) => (
                    <div key={cn.cityName} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between">
                            <div>
                                <h3 className="font-bold text-slate-800">{cn.cityName}</h3>
                                <p className="text-xs text-slate-500">{cn.sightseeing.filter(s => s.selected).length} of {cn.sightseeing.length} selected</p>
                            </div>
                            <div className="text-sm font-bold text-indigo-600">
                                ₹{cn.sightseeing.filter(s => s.selected).reduce((a, s) => a + s.fee, 0) * (adults + children)} total
                            </div>
                        </div>
                        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {cn.sightseeing.map((s, sIdx) => (
                                <label key={s.name} className={`flex gap-3 p-3 rounded-xl border-2 cursor-pointer transition group ${s.selected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-indigo-200'}`}>
                                    <input type="checkbox" checked={s.selected} onChange={() => {
                                        const u = [...cityNights];
                                        u[cIdx].sightseeing[sIdx].selected = !s.selected;
                                        setCityNights(u);
                                    }} className="w-4 h-4 rounded text-indigo-600 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                            <span className="font-bold text-sm text-slate-800 truncate">{s.name}</span>
                                            {s.source === 'catalog' && (
                                                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 flex-shrink-0">Admin</span>
                                            )}
                                        </div>
                                        {s.description && (
                                            <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2 mb-1">{s.description}</p>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-slate-500 font-medium">{s.fee > 0 ? `₹${s.fee}/person` : 'Free'}</span>
                                            {s.duration && <span className="text-[10px] text-slate-400 flex items-center gap-0.5"><Clock size={9} /> {s.duration}</span>}
                                        </div>
                                    </div>
                                </label>
                            ))}
                            {cn.sightseeing.length === 0 && (
                                <div className="col-span-3 py-6 text-center text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-xl">
                                    No sightseeing data available for {cn.cityName}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    // ─── STEP 7: Day-wise Itinerary ─────────────────────────────────────────
    const renderStep7 = () => (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">📅 Day-wise Itinerary</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Auto-generated. Edit titles and descriptions inline. Add activities & transfers per day.</p>
            <div className="space-y-4">
                {dayWise.map((day, idx) => (
                    <div key={idx}
                        className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleSvcDrop(e, idx)}
                    >
                        {/* ── Day Header ── */}
                        <div className={`flex items-center gap-4 px-5 py-3 ${day.isTransferDay ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                            <div className="flex-shrink-0 flex flex-col items-center justify-center w-12 h-12 bg-white/20 rounded-xl">
                                <span className="text-[9px] uppercase tracking-wider text-white/70 font-bold">Day</span>
                                <span className="text-2xl leading-none font-black text-white">{day.day}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <input
                                    type="text"
                                    value={day.title}
                                    onChange={e => { const u = [...dayWise]; u[idx].title = e.target.value; setDayWise(u); }}
                                    className="w-full font-bold text-white text-base bg-transparent border-b border-white/30 hover:border-white/60 focus:border-white outline-none pb-0.5 placeholder:text-white/50"
                                />
                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                    <span className="text-xs text-white/60 font-medium">{day.date}</span>
                                    {day.isTransferDay && day.transferKm ? (
                                        <span className="text-xs font-bold text-white bg-white/20 px-2 py-0.5 rounded-full">{day.transferKm} km drive</span>
                                    ) : null}
                                    {day.overnightCity && (
                                        <span className="text-xs text-white bg-white/20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium">
                                            <HotelIcon size={10} /> {day.overnightCity}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ── Day Body ── */}
                        <div className="px-5 py-4">
                            <textarea
                                value={day.description}
                                onChange={e => { const u = [...dayWise]; u[idx].description = e.target.value; setDayWise(u); }}
                                className="w-full text-sm text-slate-600 border border-slate-200 hover:border-slate-300 focus:border-indigo-400 outline-none bg-slate-50/60 rounded-xl px-4 py-2.5 resize-none focus:bg-white transition leading-relaxed"
                                rows={2}
                            />

                            {/* Sightseeing chips */}
                            {day.sightseeing.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-3">
                                    {day.sightseeing.map(s => (
                                        <span key={s} className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1">
                                            <MapPin size={10} /> {s}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* ── Added Services ── */}
                            {day.addedServices && day.addedServices.length > 0 && (
                                <div className="mt-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="flex-1 h-px bg-slate-100" />
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Added Services ({day.addedServices.length})</span>
                                        <div className="flex-1 h-px bg-slate-100" />
                                    </div>
                                    <div className="space-y-3">
                                        {day.addedServices.map((svc, sIdx) => (
                                            <div
                                                key={sIdx}
                                                draggable
                                                onDragStart={(e) => handleSvcDragStart(e, idx, sIdx)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={(e) => { e.stopPropagation(); handleSvcDrop(e, idx, sIdx); }}
                                                className={`rounded-xl border overflow-hidden cursor-grab active:cursor-grabbing transition-all shadow-sm ${dragSvcParams?.dayIdx === idx && dragSvcParams?.svcIdx === sIdx
                                                    ? 'opacity-50 border-dashed border-indigo-400 scale-95'
                                                    : svc.type === 'ACTIVITY'
                                                        ? 'border-emerald-100 hover:border-emerald-300 hover:shadow-md'
                                                        : 'border-blue-100 hover:border-blue-300 hover:shadow-md'}`}
                                            >
                                                <div className="flex">
                                                    {/* Image panel */}
                                                    {svc.imageUrl ? (
                                                        <div className="w-32 h-28 flex-shrink-0 overflow-hidden">
                                                            <img src={svc.imageUrl} alt={svc.name} className="w-full h-full object-cover" />
                                                        </div>
                                                    ) : (
                                                        <div className={`w-32 h-28 flex-shrink-0 flex flex-col items-center justify-center gap-1 ${svc.type === 'ACTIVITY' ? 'bg-emerald-50' : 'bg-blue-50'}`}>
                                                            {svc.type === 'ACTIVITY'
                                                                ? <Camera size={28} className="text-emerald-400" />
                                                                : <Car size={28} className="text-blue-400" />}
                                                            <span className={`text-[9px] font-bold uppercase tracking-wider ${svc.type === 'ACTIVITY' ? 'text-emerald-500' : 'text-blue-500'}`}>{svc.type}</span>
                                                        </div>
                                                    )}
                                                    {/* Content panel */}
                                                    <div className={`flex-1 p-3 flex flex-col justify-between min-w-0 ${svc.type === 'ACTIVITY' ? 'bg-emerald-50/40' : 'bg-blue-50/40'}`}>
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-1.5 mb-1.5">
                                                                    <GripVertical size={12} className="text-slate-300 flex-shrink-0" />
                                                                    <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full ${svc.type === 'ACTIVITY' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                                                                        {svc.type}
                                                                    </span>
                                                                </div>
                                                                <p className="font-bold text-slate-800 text-sm leading-snug">{svc.name}</p>
                                                                {svc.description && (
                                                                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{svc.description}</p>
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={() => { const u = [...dayWise]; u[idx].addedServices?.splice(sIdx, 1); setDayWise(u); }}
                                                                className="flex-shrink-0 w-7 h-7 rounded-lg bg-white text-slate-400 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition border border-slate-200 hover:border-red-200 shadow-sm"
                                                            >
                                                                <Trash2 size={12} />
                                                            </button>
                                                        </div>
                                                        <div className="flex items-center justify-between mt-2">
                                                            <span className="text-xs font-mono font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-lg border border-indigo-100 shadow-sm">
                                                                ₹{svc.cost.toLocaleString()}
                                                            </span>
                                                            <span className="text-[9px] text-slate-400 italic">drag to reorder</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Add Service Button ── */}
                            <button
                                onClick={() => { setAddServiceDayIdx(idx); setSvcSearch(''); setSvcTab('ACTIVITY'); }}
                                className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-500 hover:bg-indigo-50/40 transition group"
                            >
                                <div className="w-6 h-6 rounded-full bg-slate-100 group-hover:bg-indigo-100 flex items-center justify-center transition">
                                    <Plus size={14} />
                                </div>
                                Add Activity or Transfer
                                {day.addedServices && day.addedServices.length > 0 && (
                                    <span className="ml-1 text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full font-bold">
                                        {day.addedServices.length} added
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    // ─── Add Service Panel (slide-up bottom sheet) ──────────────────────────
    const renderAddServicePanel = () => {
        if (addServiceDayIdx === null) return null;
        const day = dayWise[addServiceDayIdx];

        const filteredActivities = catalogActivities.filter(a => {
            const destName = adminDestinations.find(d => d.id === a.destinationId)?.name || a.destinationId;
            const matchCity = destName.toLowerCase() === day.cityName.toLowerCase() || a.destinationId === 'Any';
            const matchSearch = !svcSearch || (a.activityName || a.name || '').toLowerCase().includes(svcSearch.toLowerCase());
            return matchCity && matchSearch;
        });

        const filteredTransfers = catalogTransfers.filter(t => {
            const destName = adminDestinations.find(d => d.id === t.destinationId)?.name || t.destinationId;
            const matchCity = destName.toLowerCase() === day.cityName.toLowerCase() || t.destinationId === 'Any';
            const matchSearch = !svcSearch || (t.transferName || t.name || '').toLowerCase().includes(svcSearch.toLowerCase());
            return matchCity && matchSearch;
        });

        const addSvcToDay = (type: 'ACTIVITY' | 'TRANSFER', item: any) => {
            const u = [...dayWise];
            if (!u[addServiceDayIdx].addedServices) u[addServiceDayIdx].addedServices = [];
            if (u[addServiceDayIdx].addedServices!.some(s => s.id === item.id)) return;
            const cost = type === 'ACTIVITY'
                ? (item.costAdult * adults) + (item.costChild * children)
                : item.costBasis === 'Per Vehicle' ? item.costPrice : item.costPrice * (adults + children);
            const name = type === 'ACTIVITY' ? (item.activityName || item.name || 'Activity') : (item.transferName || item.name || 'Transfer');
            u[addServiceDayIdx].addedServices!.push({ type, id: item.id, name, cost, currency: item.currency, description: item.description, imageUrl: item.imageUrl });
            setDayWise(u);
        };

        const isAdded = (id: string) => day.addedServices?.some(s => s.id === id) ?? false;
        const addedCount = day.addedServices?.length || 0;

        return (
            <div className="fixed inset-0 z-50 flex items-end justify-center">
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setAddServiceDayIdx(null)} />
                <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 32, stiffness: 320 }}
                    className="relative w-full max-w-2xl bg-white rounded-t-3xl shadow-2xl flex flex-col"
                    style={{ maxHeight: '82vh' }}
                >
                    {/* Drag handle */}
                    <div className="flex justify-center pt-3 pb-1">
                        <div className="w-10 h-1 bg-slate-200 rounded-full" />
                    </div>

                    {/* Header */}
                    <div className="flex items-center justify-between px-6 pt-2 pb-3 border-b border-slate-100">
                        <div>
                            <h3 className="font-black text-slate-800 text-lg">Add Services</h3>
                            <p className="text-xs text-slate-400 mt-0.5">Day {day.day} · <span className="font-semibold text-slate-500">{day.cityName}</span></p>
                        </div>
                        <button
                            onClick={() => setAddServiceDayIdx(null)}
                            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Search */}
                    <div className="px-6 pt-3 pb-3 border-b border-slate-100 space-y-3">
                        <div className="relative">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder={`Search ${svcTab === 'ACTIVITY' ? 'activities' : 'transfers'} in ${day.cityName}...`}
                                value={svcSearch}
                                onChange={e => setSvcSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-400 focus:bg-white transition"
                                autoFocus
                            />
                        </div>
                        {/* Tabs */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSvcTab('ACTIVITY')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${svcTab === 'ACTIVITY' ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'}`}
                            >
                                <Camera size={14} /> Activities
                                <span className={`text-xs px-1.5 py-0.5 rounded-full font-black ${svcTab === 'ACTIVITY' ? 'bg-white/30 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                    {filteredActivities.length}
                                </span>
                            </button>
                            <button
                                onClick={() => setSvcTab('TRANSFER')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${svcTab === 'TRANSFER' ? 'bg-blue-500 text-white shadow-sm shadow-blue-200' : 'bg-slate-100 text-slate-500 hover:bg-blue-50 hover:text-blue-600'}`}
                            >
                                <Car size={14} /> Transfers
                                <span className={`text-xs px-1.5 py-0.5 rounded-full font-black ${svcTab === 'TRANSFER' ? 'bg-white/30 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                    {filteredTransfers.length}
                                </span>
                            </button>
                            <button
                                onClick={() => setSvcTab('HOTEL')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${svcTab === 'HOTEL' ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-200' : 'bg-slate-100 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'}`}
                            >
                                <HotelIcon size={14} /> Hotels
                                <span className={`text-xs px-1.5 py-0.5 rounded-full font-black ${svcTab === 'HOTEL' ? 'bg-white/30 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                    {catalogHotels.filter(h => h.destinationId === day.cityName || h.destinationId === 'Any').length}
                                </span>
                            </button>
                            <button
                                onClick={() => setSvcTab('CUSTOM')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${svcTab === 'CUSTOM' ? 'bg-amber-500 text-white shadow-sm shadow-amber-200' : 'bg-slate-100 text-slate-500 hover:bg-amber-50 hover:text-amber-600'}`}
                            >
                                <Plus size={14} /> Custom
                            </button>
                        </div>
                    </div>

                    {/* Service list */}
                    <div className="overflow-y-auto flex-1 px-6 py-4 space-y-3">
                        {svcTab === 'ACTIVITY' && (
                            filteredActivities.length === 0
                                ? <div className="text-center py-16 text-slate-400">
                                    <Camera size={36} className="mx-auto mb-3 opacity-25" />
                                    <p className="font-semibold text-sm">No activities found</p>
                                    <p className="text-xs mt-1 text-slate-300">{svcSearch ? 'Try a different search term' : `No catalog activities for ${day.cityName}`}</p>
                                </div>
                                : filteredActivities.map(act => {
                                    const cost = (act.costAdult * adults) + (act.costChild * children);
                                    const added = isAdded(act.id);
                                    return (
                                        <div key={act.id} className={`flex gap-3 rounded-2xl border transition-all overflow-hidden ${added ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/30 hover:shadow-sm'}`}>
                                            {act.imageUrl ? (
                                                <div className="w-24 h-24 flex-shrink-0 overflow-hidden">
                                                    <img src={act.imageUrl} alt={act.activityName || act.name} className="w-full h-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-24 h-24 flex-shrink-0 bg-emerald-100 flex items-center justify-center">
                                                    <Camera size={28} className="text-emerald-400" />
                                                </div>
                                            )}
                                            <div className="flex-1 py-3 pr-3 flex flex-col justify-between min-w-0">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-bold text-slate-800 text-sm leading-snug">{act.activityName || act.name}</p>
                                                        {act.description && (
                                                            <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{act.description}</p>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() => addSvcToDay('ACTIVITY', act)}
                                                        className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition font-bold shadow-sm ${added ? 'bg-emerald-100 text-emerald-600 cursor-default' : 'bg-emerald-500 text-white hover:bg-emerald-600 hover:scale-105'}`}
                                                    >
                                                        {added ? <Check size={16} strokeWidth={3} /> : <Plus size={16} strokeWidth={3} />}
                                                    </button>
                                                </div>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg">₹{cost.toLocaleString()}</span>
                                                    {added && <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5"><Check size={10} strokeWidth={3} /> Added</span>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                        )}
                        {svcTab === 'TRANSFER' && (
                            filteredTransfers.length === 0
                                ? <div className="text-center py-16 text-slate-400">
                                    <Car size={36} className="mx-auto mb-3 opacity-25" />
                                    <p className="font-semibold text-sm">No transfers found</p>
                                    <p className="text-xs mt-1 text-slate-300">{svcSearch ? 'Try a different search term' : `No catalog transfers for ${day.cityName}`}</p>
                                </div>
                                : filteredTransfers.map(trn => {
                                    const cost = trn.costBasis === 'Per Vehicle' ? trn.costPrice : trn.costPrice * (adults + children);
                                    const added = isAdded(trn.id);
                                    return (
                                        <div key={trn.id} className={`flex gap-3 rounded-2xl border transition-all overflow-hidden ${added ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/30 hover:shadow-sm'}`}>
                                            {trn.imageUrl ? (
                                                <div className="w-24 h-24 flex-shrink-0 overflow-hidden">
                                                    <img src={trn.imageUrl} alt={trn.transferName || trn.name} className="w-full h-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-24 h-24 flex-shrink-0 bg-blue-100 flex items-center justify-center">
                                                    <Car size={28} className="text-blue-400" />
                                                </div>
                                            )}
                                            <div className="flex-1 py-3 pr-3 flex flex-col justify-between min-w-0">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-bold text-slate-800 text-sm leading-snug">{trn.transferName || trn.name}</p>
                                                        {trn.description && (
                                                            <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{trn.description}</p>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() => addSvcToDay('TRANSFER', trn)}
                                                        className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition font-bold shadow-sm ${added ? 'bg-blue-100 text-blue-600 cursor-default' : 'bg-blue-500 text-white hover:bg-blue-600 hover:scale-105'}`}
                                                    >
                                                        {added ? <Check size={16} strokeWidth={3} /> : <Plus size={16} strokeWidth={3} />}
                                                    </button>
                                                </div>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-lg">₹{cost.toLocaleString()}</span>
                                                    {added && <span className="text-[10px] text-blue-600 font-bold flex items-center gap-0.5"><Check size={10} strokeWidth={3} /> Added</span>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                        )}
                        {svcTab === 'HOTEL' && (
                            <div className="py-12 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
                                <div className="relative w-24 h-24 mx-auto">
                                    <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-2xl animate-pulse"></div>
                                    <div className="relative bg-white border-2 border-indigo-100 w-24 h-24 rounded-full flex items-center justify-center shadow-lg shadow-indigo-100/50">
                                        <HotelIcon size={48} className="text-indigo-600" />
                                    </div>
                                </div>
                                <div className="max-w-[280px] mx-auto">
                                    <h4 className="font-extrabold text-slate-900 text-xl tracking-tight">Professional Live Hotels</h4>
                                    <p className="text-xs text-slate-500 font-bold mt-3 leading-relaxed">Search live TBO inventory to add premium accommodations for {day.cityName} on Day {day.day}.</p>
                                </div>
                                <div className="pt-2">
                                    <button
                                        onClick={() => { setAddHotelDayIdx(addServiceDayIdx); openHotelModal(day.cityName); }}
                                        className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-200 hover:bg-indigo-600 hover:shadow-indigo-100 transition-all active:scale-95 flex items-center gap-3 mx-auto"
                                    >
                                        <Search size={18} strokeWidth={3} /> Search Live TBO
                                    </button>
                                </div>
                            </div>
                        )}
                        {svcTab === 'CUSTOM' && (
                            <div className="py-4 space-y-4">
                                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-700 font-semibold">
                                    Add a custom service not found in the catalog — e.g. a local guide, special meal, monument entry, etc.
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Service Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Local Guide for Amber Fort"
                                        value={customSvc.name}
                                        onChange={e => setCustomSvc(p => ({ ...p, name: e.target.value }))}
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-400 focus:bg-white transition"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Type</label>
                                        <div className="flex gap-2">
                                            {(['ACTIVITY', 'TRANSFER'] as const).map(t => (
                                                <button key={t} onClick={() => setCustomSvc(p => ({ ...p, type: t }))}
                                                    className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition ${customSvc.type === t ? (t === 'ACTIVITY' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-blue-500 bg-blue-50 text-blue-700') : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                                    {t === 'ACTIVITY' ? '🎯 Activity' : '🚗 Transfer'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Cost (₹)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            placeholder="0"
                                            value={customSvc.cost || ''}
                                            onChange={e => setCustomSvc(p => ({ ...p, cost: +e.target.value }))}
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-400 focus:bg-white transition"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description (optional)</label>
                                    <textarea
                                        placeholder="Short description..."
                                        value={customSvc.description}
                                        onChange={e => setCustomSvc(p => ({ ...p, description: e.target.value }))}
                                        rows={2}
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-400 focus:bg-white transition resize-none"
                                    />
                                </div>
                                <button
                                    disabled={!customSvc.name.trim()}
                                    onClick={() => {
                                        if (!customSvc.name.trim()) return;
                                        const u = [...dayWise];
                                        if (!u[addServiceDayIdx!].addedServices) u[addServiceDayIdx!].addedServices = [];
                                        u[addServiceDayIdx!].addedServices!.push({
                                            type: customSvc.type,
                                            id: `custom-${Date.now()}`,
                                            name: customSvc.name.trim(),
                                            cost: customSvc.cost,
                                            currency: 'INR',
                                            description: customSvc.description || undefined,
                                        });
                                        setDayWise(u);
                                        setCustomSvc({ name: '', type: 'ACTIVITY', cost: 0, description: '' });
                                    }}
                                    className="w-full py-3 bg-amber-500 text-white rounded-xl font-bold text-sm hover:bg-amber-600 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    <Plus size={16} /> Add Custom Service
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/80 rounded-b-3xl">
                        <span className="text-sm text-slate-500">
                            {addedCount > 0
                                ? <span className="font-bold text-indigo-600">{addedCount} service{addedCount !== 1 ? 's' : ''}</span>
                                : 'No services'} added to Day {day.day}
                        </span>
                        <button
                            onClick={() => setAddServiceDayIdx(null)}
                            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-700 transition"
                        >
                            Done ✓
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    };

    // ─── STEP 8: Price Summary ──────────────────────────────────────────────
    const renderStep8 = () => (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">💰 Commercials & Profitability</h2>
            <p className="text-center text-slate-500 text-sm mb-8">Set your margins and finalize the quote for the client</p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* LEFT: COST BREAKDOWN */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
                        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                            <FileText size={20} className="text-indigo-600" /> Ground Services Costing
                        </h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-md hover:border-indigo-100">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2.5 rounded-xl shadow-sm"><Car size={18} className="text-indigo-500" /></div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-700">Transport & Fuel</div>
                                        <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{VEHICLE_DATA[vehicleKey].label} • {totalKm} Km • {dayWise.length} Days</div>
                                    </div>
                                </div>
                                <div className="text-right font-mono font-bold text-slate-700">₹{vehicleCost.total.toLocaleString()}</div>
                            </div>

                            <div className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-md hover:border-indigo-100">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2.5 rounded-xl shadow-sm"><HotelIcon size={18} className="text-amber-500" /></div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-700">Accommodation</div>
                                        <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{totalNights} Nights • {rooms} Rooms • {hotelCategory}</div>
                                    </div>
                                </div>
                                <div className="text-right font-mono font-bold text-slate-700">₹{hotelCost.toLocaleString()}</div>
                            </div>

                            <div className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-md hover:border-indigo-100">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2.5 rounded-xl shadow-sm"><Camera size={18} className="text-emerald-500" /></div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-700">Sightseeing & Entry</div>
                                        <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">All Selected Activities included</div>
                                    </div>
                                </div>
                                <div className="text-right font-mono font-bold text-slate-700">₹{sightseeingCost.toLocaleString()}</div>
                            </div>

                            {dayWise.some(d => d.addedServices && d.addedServices.length > 0) && (
                                <div className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-md hover:border-indigo-100">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-white p-2.5 rounded-xl shadow-sm"><ActivityIcon size={18} className="text-pink-500" /></div>
                                        <div>
                                            <div className="text-sm font-bold text-slate-700">Add-on Services</div>
                                            <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Extra Sightseeing & Transfers</div>
                                        </div>
                                    </div>
                                    <div className="text-right font-mono font-bold text-slate-700">₹{addedServicesCost.toLocaleString()}</div>
                                </div>
                            )}

                            <div className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-md hover:border-indigo-100">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2.5 rounded-xl shadow-sm"><Users size={18} className="text-blue-500" /></div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-700">Guide & Professional Fees</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 font-bold text-xs">₹</span>
                                    <input type="number" value={guideFee} onChange={e => setGuideFee(+e.target.value)}
                                        className="w-24 text-right bg-transparent border-b-2 border-slate-200 focus:border-indigo-500 outline-none font-mono font-bold text-slate-700" />
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-end">
                            <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Base Net Cost</span>
                                <div className="text-lg font-black text-slate-800">B2B Ground Total</div>
                            </div>
                            <div className="text-2xl font-black text-indigo-600 font-mono">₹{subtotal.toLocaleString()}</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT: PROFITABILITY & FINAL QUOTE */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-slate-900 rounded-3xl p-8 text-white shadow-2xl shadow-indigo-100">
                        <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                            <DollarSign size={20} className="text-brand-400" /> Yield Management
                        </h3>

                        <div className="space-y-6">
                            <div>
                                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                                    <span>Agent Markup</span>
                                    <span className="text-brand-400">{markupPercent}%</span>
                                </div>
                                <input type="range" min="0" max="50" step="1" value={markupPercent} onChange={e => setMarkupPercent(+e.target.value)}
                                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                                <div className="mt-2 text-right">
                                    <span className="text-[10px] text-slate-400">Profit: </span>
                                    <span className="font-mono font-bold text-emerald-400 text-sm">+₹{markupAmt.toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-slate-800">
                                <div className="flex justify-between items-center bg-slate-800/50 p-3 rounded-2xl">
                                    <span className="text-xs text-slate-400">Service Fee</span>
                                    <input type="number" value={serviceCharge} onChange={e => setServiceCharge(+e.target.value)}
                                        className="w-24 bg-transparent text-right outline-none font-mono font-bold text-sm" />
                                </div>
                                <div className="flex justify-between items-center bg-slate-800/50 p-3 rounded-2xl">
                                    <span className="text-xs text-rose-400">Discount</span>
                                    <input type="number" value={discount} onChange={e => setDiscount(+e.target.value)}
                                        className="w-24 bg-transparent text-right outline-none font-mono font-bold text-sm text-rose-400" />
                                </div>
                                <div className="flex justify-between items-center bg-slate-800/50 p-3 rounded-2xl">
                                    <div className="flex items-center gap-2">
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={gstEnabled} onChange={e => setGstEnabled(e.target.checked)} className="sr-only peer" />
                                            <div className="w-9 h-5 bg-slate-600 peer-checked:bg-emerald-500 rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"></div>
                                        </label>
                                        <span className="text-xs text-slate-400">GST</span>
                                    </div>
                                    {gstEnabled ? (
                                        <div className="flex items-center gap-1">
                                            <input type="number" min={0} max={28} value={gstPercent} onChange={e => setGstPercent(+e.target.value)}
                                                className="w-14 bg-transparent text-right outline-none font-mono font-bold text-sm" />
                                            <span className="text-xs text-slate-400">%</span>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-slate-500">Off</span>
                                    )}
                                </div>
                            </div>

                            <div className="pt-6 border-t border-slate-700 space-y-2 text-xs text-slate-400">
                                <div className="flex justify-between"><span>Transport</span><span className="font-mono text-slate-300">₹{vehicleCost.total.toLocaleString()}</span></div>
                                <div className="flex justify-between"><span>Hotels</span><span className="font-mono text-slate-300">₹{hotelCost.toLocaleString()}</span></div>
                                <div className="flex justify-between"><span>Sightseeing</span><span className="font-mono text-slate-300">₹{sightseeingCost.toLocaleString()}</span></div>
                                {addedServicesCost > 0 && <div className="flex justify-between"><span>Add-ons</span><span className="font-mono text-slate-300">₹{addedServicesCost.toLocaleString()}</span></div>}
                                <div className="flex justify-between text-emerald-400"><span>Markup ({markupPercent}%)</span><span className="font-mono">+₹{markupAmt.toLocaleString()}</span></div>
                                {gstEnabled && <div className="flex justify-between text-amber-400"><span>GST ({gstPercent}%)</span><span className="font-mono">+₹{gstAmt.toLocaleString()}</span></div>}
                                {discount > 0 && <div className="flex justify-between text-rose-400"><span>Discount</span><span className="font-mono">-₹{discount.toLocaleString()}</span></div>}
                            </div>

                            <div className="pt-4 border-t border-slate-700">
                                <div className="text-center">
                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Final Selling Price</div>
                                    <div className="text-4xl font-black text-brand-400 mb-2">₹{grandTotal.toLocaleString()}</div>
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-500/10 rounded-full">
                                        <Users size={12} className="text-brand-400" />
                                        <span className="text-[10px] font-bold text-brand-400">₹{perPerson.toLocaleString()} / Person</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    // ─── STEP 9: Generate PDF ───────────────────────────────────────────────
    const generatePDF = async () => {
        setLoading(true);
        try {
            const doc = new jsPDF('p', 'mm', 'a4');
            const W = doc.internal.pageSize.getWidth();
            const brand = user?.agentBranding;
            const companyName = brand?.agencyName || 'Idea Holiday Pvt Ltd';
            const primaryColor = brand?.primaryColor || '#1e293b'; // Slate 800
            const accentColor = '#6366f1'; // Indigo 500

            // Base64 Preloader function
            const loadImgBase64 = (url: string): Promise<string> => {
                return new Promise((resolve, reject) => {
                    const img = new Image();
                    img.crossOrigin = 'Anonymous';
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.drawImage(img, 0, 0);
                            resolve(canvas.toDataURL('image/jpeg'));
                        } else {
                            reject('No DB context');
                        }
                    };
                    img.onerror = () => reject('Load error');
                    img.src = url;
                });
            };

            // ── PDF text helpers ──────────────────────────────────────────────
            // Strip HTML tags and decode basic HTML entities
            const stripHtml = (raw: string | undefined): string => {
                if (!raw) return '';
                return raw
                    .replace(/<[^>]+>/g, ' ')           // remove tags
                    .replace(/&amp;/g, '&')
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/&nbsp;/g, ' ')
                    .replace(/&quot;/g, '"')
                    .replace(/\s{2,}/g, ' ')             // collapse whitespace
                    .trim();
            };
            // Remove emoji / non-latin-1 chars that helvetica can't render
            const p = (raw: string | undefined): string => {
                if (!raw) return '';
                return stripHtml(raw)
                    .replace(/[^\x00-\xFF]/g, '')        // keep only latin-1 range
                    .replace(/\s{2,}/g, ' ')
                    .trim();
            };
            // Rs. instead of ₹ (latin-1 safe)
            const rs = (n: number) => `Rs.${n.toLocaleString()}`;

            // Preload Add-on images into dictionary
            const imageCache: Record<string, string> = {};
            for (const day of dayWise) {
                if (day.addedServices) {
                    for (const svc of day.addedServices) {
                        if (svc.imageUrl && !imageCache[svc.imageUrl]) {
                            try {
                                const base64 = await loadImgBase64(svc.imageUrl);
                                imageCache[svc.imageUrl] = base64;
                            } catch (e) {
                                console.warn("Failed to preload image for PDF: ", svc.imageUrl);
                            }
                        }
                    }
                }
            }

            let y = 0;

            // Header Background
            doc.setFillColor(30, 41, 59); // dark slate
            doc.rect(0, 0, W, 45, 'F');

            // Brand Line
            doc.setFillColor(99, 102, 241); // indigo
            doc.rect(0, 44, W, 1, 'F');

            // Agency Logo/Name
            doc.setTextColor(255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(22);
            doc.text(companyName.toUpperCase(), 15, 20);

            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(200);
            doc.text(brand?.contactPhone || 'Contact: +91 9999999999', 15, 28);
            doc.text(brand?.contactEmail || 'Email: support@ideaholiday.com', 15, 33);
            doc.text(brand?.officeAddress || 'India', 15, 38);

            // Quote Title Ribbon
            doc.setFillColor(248, 250, 252);
            doc.rect(0, 45, W, 25, 'F');
            doc.setTextColor(30, 41, 59);
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text(tourName || 'CURATED TRAVEL PROPOSAL', 15, 62);

            // Date & Ref
            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100);
            const refText = clientEmail ? `${p(clientEmail)} | Ref: ${Date.now().toString().slice(-6)}` : `Ref: ${Date.now().toString().slice(-6)}`;
            doc.text(refText, W - 15, 62, { align: 'right' });

            y = 80;

            // Trip Context Info
            doc.setFillColor(241, 245, 249);
            doc.roundedRect(15, y, W - 30, 20, 3, 3, 'F');

            doc.setTextColor(100);
            doc.setFontSize(8);
            doc.text('PREPARED FOR', 20, y + 7);
            doc.text('START DATE', 60, y + 7);
            doc.text('GUESTS', 100, y + 7);
            doc.text('TRAVEL STYLE', 145, y + 7);

            doc.setTextColor(30, 41, 59);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.text(p(clientName) || 'Valued Guest', 20, y + 13);
            doc.text(startDate, 60, y + 13);
            doc.text(`${adults} Adults, ${children} Children`, 100, y + 13);
            doc.text(tripType.toUpperCase(), 145, y + 13);

            y += 35;

            // Itinerary Section
            doc.setFontSize(14);
            doc.setTextColor(30, 41, 59);
            doc.text('PROPOSED ITINERARY', 15, y);
            y += 5;

            const tableBody: any[] = [];

            dayWise.forEach((d) => {
                const daySpan = d.addedServices && d.addedServices.length > 0 ? d.addedServices.length + 1 : 1;

                // Row 1: The standard day info
                // Enrich sightseeing with descriptions from cityNights catalog data
                const cityNightData = cityNights.find(cn => cn.cityName === d.cityName);
                const sightText = d.sightseeing.length > 0
                    ? '\n' + d.sightseeing.map(sName => {
                        const item = cityNightData?.sightseeing.find(s => s.name === sName);
                        const desc = item?.description ? `: ${item.description.slice(0, 80)}` : '';
                        return `- ${sName}${desc}`;
                    }).join('\n')
                    : '';
                const hotelContent = d.overnightCity && selectedLiveHotels[d.overnightCity] 
                    ? `[LIVE] ${selectedLiveHotels[d.overnightCity].hotelName}` 
                    : d.overnightCity ? hotelCategory : 'Return Journey';

                tableBody.push([
                    { content: `${d.day}`, rowSpan: daySpan, styles: { halign: 'center', valign: 'top', fontStyle: 'bold', fontSize: 11, textColor: d.isTransferDay ? [37, 99, 235] : [5, 150, 105] } },
                    { content: p(d.cityName), rowSpan: daySpan, styles: { fontStyle: 'bold', valign: 'top' } },
                    { content: `${p(d.title)}\n${p(d.description)}${sightText}`, styles: { fontStyle: d.isTransferDay ? 'bold' : 'normal' } },
                    { content: hotelContent, rowSpan: daySpan, styles: { valign: 'top' } }
                ]);

                // Additional Rows: Added services (one row per service)
                if (d.addedServices && d.addedServices.length > 0) {
                    d.addedServices.forEach((svc: NonNullable<WizardDay['addedServices']>[number]) => {
                        const hasImg = svc.imageUrl && imageCache[svc.imageUrl];
                        const imgPad = hasImg ? '\n\n\n\n\n\n' : '';
                        const typeLabel = svc.type === 'ACTIVITY' ? '[Activity]' : '[Transfer]';
                        const desc = p(svc.description);
                        const textContent = `${imgPad}${typeLabel} ${p(svc.name)}${desc ? '\n' + desc : ''}\nCost: ${rs(svc.cost)}`;

                        tableBody.push([
                            {
                                content: textContent,
                                colSpan: 1,
                                styles: {
                                    textColor: svc.type === 'ACTIVITY' ? [5, 150, 105] : [37, 99, 235],
                                    fontSize: 8,
                                    fillColor: svc.type === 'ACTIVITY' ? [240, 253, 244] : [239, 246, 255],
                                    fontStyle: 'normal',
                                    cellPadding: { top: 4, right: 4, bottom: 4, left: hasImg ? 46 : 4 }
                                },
                                _serviceImageBase64: hasImg ? imageCache[svc.imageUrl!] : null,
                            } as any
                        ]);
                    });
                }
            });

            autoTable(doc, {
                startY: y,
                head: [['DAY', 'DESTINATION', 'PLAN & HIGHLIGHTS', 'ACCOMMODATION']],
                body: tableBody,
                styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
                headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
                columnStyles: {
                    0: { cellWidth: 14 },
                    1: { cellWidth: 34 },
                    3: { cellWidth: 36 }
                },
                didDrawCell: (data) => {
                    const raw = data.cell.raw as any;
                    // Draw service image on left side of the service row (col index 2 is PLAN & HIGHLIGHTS)
                    if (data.column.index === 2 && raw && raw._serviceImageBase64) {
                        try {
                            const imgW = 38;
                            const imgH = 26;
                            const pad = 3;
                            doc.addImage(
                                raw._serviceImageBase64,
                                'JPEG',
                                data.cell.x + pad,
                                data.cell.y + pad,
                                imgW,
                                imgH
                            );
                            // Draw a subtle border around the image
                            doc.setDrawColor(200, 200, 200);
                            doc.setLineWidth(0.2);
                            doc.rect(data.cell.x + pad, data.cell.y + pad, imgW, imgH);
                        } catch (err) {
                            console.error("PDF Image insert failed", err);
                        }
                    }
                }
            });

            y = (doc as any).lastAutoTable.finalY + 15;

            // Add page for Price & Terms
            if (y > 200) { doc.addPage(); y = 20; }

            doc.setFontSize(14);
            doc.text('INVESTMENT DETAILS', 15, y);
            y += 5;

            autoTable(doc, {
                startY: y,
                head: [['SERVICES INCLUDED', 'NET PACKAGE VALUATION']],
                body: [
                    [`• Accommodation: ${totalNights} Nights in ${hotelCategory} Category`, rs(hotelCost)],
                    [`• Transport: ${VEHICLE_DATA[vehicleKey].label} (${totalKm} Km incl. Fuel/State Tax)`, rs(vehicleCost.total)],
                    [`• Sightseeing: Entry/Activities for ${adults + children} Pax`, rs(sightseeingCost)],
                    ...(dayWise.some(d => d.addedServices && d.addedServices.length > 0) ? [[`• Extra Add-on Services (Transfers & Activities)`, rs(addedServicesCost)]] : []),
                    [`• Guides & Management Fees`, rs(guideFee + markupAmt + serviceCharge)],
                    ...(gstEnabled ? [[`• GST @ ${gstPercent}%`, rs(gstAmt)]] : []),
                    ...(discount > 0 ? [[`• Discount Applied`, `- ${rs(discount)}`]] : []),
                    [{ content: 'TOTAL CURATED PRICE', styles: { fontStyle: 'bold', fontSize: 10, fillColor: [241, 245, 249] } }, { content: rs(grandTotal), styles: { fontStyle: 'bold', fontSize: 12, textColor: [99, 102, 241] } }],
                    [{ content: `PER PERSON COST (${adults + children} Pax)`, styles: { fontStyle: 'normal', fontSize: 8 } }, { content: rs(perPerson), styles: { fontStyle: 'bold', fontSize: 9 } }],
                ],
                theme: 'plain',
                styles: { fontSize: 9, cellPadding: 5 },
                headStyles: { fillColor: [248, 250, 252], textColor: [30, 41, 59] },
            });

            y = (doc as any).lastAutoTable.finalY + 20;

            // Policy Section
            doc.setFillColor(254, 252, 232); // Light yellow
            doc.rect(15, y, W - 30, 35, 'F');
            doc.setTextColor(133, 77, 14); // Dark brown
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.text('IMPORTANT POLICIES', 20, y + 8);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            const policies = [
                '• Standard Check-in 14:00 | Check-out 11:00.',
                '• Quoted prices are dynamic and subject to availability at the time of final confirmation.',
                '• 50% Advance is required to initiate the bookings.',
                '• Vehicle is available as per the pre-defined itinerary, not at disposal.'
            ];
            policies.forEach((p, i) => doc.text(p, 20, y + 16 + (i * 4)));

            // Footer
            doc.setFontSize(7);
            doc.setTextColor(150);
            doc.text(`Doc Ref: ITM-WIZ-${Date.now().toString().slice(-4)} | Generated by Idea Tour Maker 1.0`, W / 2, 285, { align: 'center' });

            doc.save(`${(tourName || 'Proposal').replace(/\s+/g, '_')}.pdf`);
        } catch (error) {
            console.error("PDF Generation failed", error);
        } finally {
            setLoading(false);
        }
    };

    const renderStep9 = () => (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">📄 Generate Documents</h2>
            <p className="text-center text-slate-500 text-sm mb-6">Preview and export your tour quotation</p>
            {/* Quick Preview */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-4">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Eye size={16} /> Quick Preview</h3>
                <div className="bg-slate-50 rounded-xl p-5 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-slate-600">Tour</span><span className="font-bold">{tourName || 'Untitled Tour'}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Route</span><span className="font-bold">{routeCities.map(c => c.name).join(' → ')}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Duration</span><span className="font-bold">{dayWise.length} Days / {totalNights} Nights</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Vehicle</span><span className="font-bold">{VEHICLE_DATA[vehicleKey].label}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Travelers</span><span className="font-bold">{adults} Adults, {children} Children</span></div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-lg"><span className="font-bold text-slate-700">Grand Total</span><span className="font-black text-indigo-600">₹{grandTotal.toLocaleString()}</span></div>
                </div>
            </div>
            {/* Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onClick={generatePDF} className="p-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-lg shadow-indigo-200 hover:shadow-xl transition flex items-center justify-center gap-3 font-bold text-lg">
                    <Download size={22} /> Download PDF
                </button>
                <button onClick={() => { alert('Tour saved as draft!'); }} className="p-6 bg-white border-2 border-slate-200 rounded-2xl hover:border-indigo-300 hover:bg-indigo-50 transition flex items-center justify-center gap-3 font-bold text-lg text-slate-700">
                    <Save size={22} /> Save as Draft
                </button>
            </div>
        </div>
    );

    // ─── Main Render ────────────────────────────────────────────────────────
    const renderCurrentStep = () => {
        switch (step) {
            case 1: return renderStep1();
            case 2: return renderStep2();
            case 3: return renderStep3();
            case 4: return renderStep4();
            case 5: return renderStep5();
            case 6: return renderStep6();
            case 7: return renderStep7();
            case 8: return renderStep8();
            case 9: return renderStep9();
            default: return null;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/30 pb-24">
            <div className="max-w-6xl mx-auto px-4 pt-6">
                {/* Title */}
                <div className="text-center mb-6">
                    <h1 className="text-3xl font-black text-slate-800">Tour Wizard</h1>
                    <p className="text-slate-500 text-sm mt-1">Create stunning domestic tour packages in minutes</p>
                </div>
                {/* Step Bar */}
                <StepBar step={step} />
                {/* Current Step */}
                <AnimatePresence mode="wait">
                    <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
                        {renderCurrentStep()}
                    </motion.div>
                </AnimatePresence>
            </div>
            {/* Add Service Panel */}
            <AnimatePresence>
                {addServiceDayIdx !== null && renderAddServicePanel()}
            </AnimatePresence>
            {/* Navigation */}
            <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-200 py-4 px-6 z-50">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <button onClick={prevStep} disabled={step === 1} className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm disabled:opacity-30 bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
                        <ChevronLeft size={16} /> Previous
                    </button>
                    <span className="text-sm text-slate-400 font-medium">Step {step} of {TOTAL_STEPS}</span>
                    {step < TOTAL_STEPS ? (
                        <button onClick={nextStep} className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-lg hover:shadow-indigo-200 transition">
                            Next <ChevronRight size={16} />
                        </button>
                    ) : (
                        <button onClick={generatePDF} className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:shadow-lg transition">
                            <Download size={16} /> Export PDF
                        </button>
                    )}
                </div>
            </div>

            {/* Hotel Selection Modal */}
            <AnimatePresence>
                {isHotelModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsHotelModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-white w-full max-w-5xl h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                                <div>
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Select Hotel - {modalCity}</h3>
                                    <p className="text-sm text-slate-500 font-bold">Showing top results for {hotelCategory} category</p>
                                </div>
                                <button onClick={() => setIsHotelModalOpen(false)} className="p-3 hover:bg-slate-200 rounded-2xl transition-all"><X size={24} className="text-slate-500" /></button>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-50/30">
                                {modalLoading && modalHotels.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center py-20">
                                        <div className="relative">
                                            <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full scale-150 animate-pulse"></div>
                                            <RefreshCw size={48} className="animate-spin text-indigo-600 relative z-10" />
                                        </div>
                                        <p className="text-slate-500 font-black mt-8 tracking-widest uppercase text-xs animate-pulse">Syncing with Live TBO Inventory...</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
                                        {modalHotels.map((hotel, idx) => (
                                            <div key={idx} className="bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm hover:shadow-2xl hover:border-indigo-300 transition-all duration-500 flex flex-col group cursor-pointer" onClick={() => fetchRooms(hotel, idx)}>
                                                <div className="relative h-56 overflow-hidden">
                                                    <img src={hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" alt="" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity"></div>
                                                    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-2xl flex items-center gap-1 shadow-sm border border-white/50">
                                                        <Star size={10} className="text-amber-500" fill="currentColor" />
                                                        <span className="text-[10px] font-black text-slate-800">{hotel.starRating}★</span>
                                                    </div>
                                                    <div className="absolute bottom-4 left-4">
                                                        <div className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-1">Starting from</div>
                                                        <div className="text-2xl font-black text-white drop-shadow-lg">
                                                            ₹{hotel.finalPrice.toLocaleString()}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="p-6 flex-1 flex flex-col">
                                                    <h4 className="font-extrabold text-slate-900 text-lg leading-tight mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">{hotel.hotelName}</h4>
                                                    <p className="text-[11px] text-slate-500 font-bold mb-6 flex items-start gap-1.5"><MapPin size={12} className="shrink-0 mt-0.5 text-indigo-400" /> {hotel.address}</p>
                                                    
                                                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-50">
                                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">TBO Verified</span>
                                                        <button className="bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest px-6 py-2.5 rounded-xl group-hover:bg-indigo-600 transition-all shadow-lg active:scale-95">
                                                            {modalLoading && activeHotelIndex === idx ? <RefreshCw size={14} className="animate-spin" /> : 'View Rates'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Room Selection Modal */}
            <AnimatePresence>
                {isRoomModalOpen && (
                    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsRoomModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[80vh]">
                            <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                                <div>
                                    <h4 className="text-xl font-black text-slate-900 mb-0.5">Select Your Room</h4>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{modalHotels[activeHotelIndex!]?.hotelName}</p>
                                </div>
                                <button onClick={() => setIsRoomModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-xl transition-all"><X size={20} /></button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                                {modalRooms.map((room, idx) => (
                                    <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between hover:border-indigo-500 hover:shadow-lg transition-all cursor-pointer group shadow-sm active:scale-[0.99]" onClick={() => handleSelectRoom(room)}>
                                        <div className="flex-1">
                                            <h5 className="font-extrabold text-slate-800 text-base mb-2 group-hover:text-indigo-600 transition-colors">{room.roomType}</h5>
                                            <div className="flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-wider">
                                                <span className="bg-indigo-50 text-indigo-600 px-2 py-1 rounded-lg border border-indigo-100 flex items-center gap-1">
                                                    <Utensils size={10} /> {room.mealPlan || 'No Meals'}
                                                </span>
                                                <span className="bg-slate-50 text-slate-400 px-2 py-1 rounded-lg border border-slate-100 flex items-center gap-1">
                                                    <CheckCircle size={10} className="text-emerald-500" /> Instant Confirm
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right pl-6">
                                            <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Stay Price</div>
                                            <div className="text-2xl font-black text-slate-900 leading-none">₹{room.totalPrice.toLocaleString()}</div>
                                            <button className="mt-3 text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1 ml-auto group-hover:translate-x-1 transition-all">Select <ArrowRight size={14} /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
