
import React, { useState, useEffect, useMemo } from 'react';
import { adminService } from '../../services/adminService'; 
import { inventoryService } from '../../services/inventoryService';
import { tboApi } from '../../services/tboApi';
import { X, Search, Hotel, Camera, Car, Plus, ShieldCheck, User, MapPin, Globe, PenTool, CheckCircle, Image as ImageIcon, Loader2, Moon, Calendar, Bus, Ticket, Info, Briefcase, Users, BadgeCheck, Bed, RefreshCw, Star, Utensils, ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import { BuilderService } from './ItineraryBuilderContext';
import { ItineraryService, ActivityTransferOptions, OperatorInventoryItem, Destination } from '../../types';
import { buildDestinationOptions } from '../../utils/destinationMerge';
import { isDomestic } from '../../utils/geoUtils';
import { Autocomplete } from '../ui/Autocomplete';
import { TboCity, POPULAR_CITIES } from '../../data/tboData';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: any) => void;
  dayId: string;
  type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER';
  destinationId: string;
  cityName?: string; // The human-readable city name for the day (e.g. "Goa", "Manali")
  currentServices?: (any)[]; 
  defaultNights?: number;
  adults?: number;
  children?: number;
  childAges?: number[];
  startDate?: string;
}

const DEFAULT_ACTIVITY_OPTS: ActivityTransferOptions = {
    sic: { enabled: false, costPerPerson: 0 },
    pvt: { enabled: false, costPerVehicle: 0, vehicleCapacity: 4 }
};

// Inner Component for Item Row to manage local state (e.g. Nights, Pax, Transfer Mode)
const InventoryItemRow: React.FC<{
    item: any;
    type: string;
    onAdd: (item: any, nights: number, quantity: number, customMeta?: any, customCost?: number) => void;
    isAdded: boolean;
    defaultNights: number;
    defaultPax: number;
    getCityName: (id: string) => string;
}> = ({ item, type, onAdd, isAdded, defaultNights, defaultPax, getCityName }) => {
    
    // Config State
    const [nights, setNights] = useState(defaultNights);
    const [rooms, setRooms] = useState(1);
    // Pax state defaulting to itinerary total, but editable per activity row for flexibility
    const [pax, setPax] = useState({ adult: defaultPax, child: 0 }); 
    
    // Transfer Option State (Rayna Style)
    // TICKET_ONLY, SIC, PVT
    const [transferMode, setTransferMode] = useState<'TICKET_ONLY' | 'SIC' | 'PVT'>('TICKET_ONLY');

    // Sync nights if default changes (e.g. city duration calc)
    useEffect(() => {
        setNights(defaultNights);
    }, [defaultNights]);

    const name = item.name || item.activityName || item.transferName;
    const isPartner = !!item.operatorId || !!item.supplier_id; // Check if sourced from operator
    const locationName = getCityName(item.destinationId || item.location_id);
    const image = item.imageUrl;

    // Pricing Logic
    let displayCost = 0;
    
    // Extract Transfer Options safely
    const transferOpts: ActivityTransferOptions = item.transferOptions || DEFAULT_ACTIVITY_OPTS;

    // Calculate dynamic cost based on selection
    const calculateTotal = () => {
        // --- TRANSFER LOGIC ---
        if (type === 'TRANSFER') {
            const totalPax = pax.adult + pax.child;
            const capacity = item.maxPassengers || 4; // Default sedan capacity
            const vehiclesNeeded = Math.max(1, Math.ceil(totalPax / capacity));
            // For transfers, cost in DB is per vehicle
            const unitCost = item.cost || item.costPrice || 0;
            return unitCost * vehiclesNeeded;
        }

        // --- ACTIVITY LOGIC ---
        if (type === 'ACTIVITY') {
            // Base Ticket Cost
            const costAdult = item.costAdult || item.cost || 0; // Handle operator mapped items
            const costChild = item.costChild || item.cost || 0;

            const baseTicketCost = (costAdult * pax.adult) + (costChild * pax.child);

            if (transferMode === 'TICKET_ONLY') {
                return baseTicketCost;
            } 
            
            if (transferMode === 'SIC' && transferOpts.sic.enabled) {
                // SIC = Base Ticket + (SIC Cost * Total Pax)
                const totalPax = pax.adult + pax.child;
                const transferCost = totalPax * transferOpts.sic.costPerPerson;
                return baseTicketCost + transferCost;
            } 
            
            if (transferMode === 'PVT' && transferOpts.pvt.enabled) {
                // PVT = Base Ticket + (Vehicles * Vehicle Cost)
                const totalPax = pax.adult + pax.child;
                const capacity = transferOpts.pvt.vehicleCapacity || 4; 
                const vehiclesNeeded = Math.ceil(totalPax / capacity);
                const transferCost = vehiclesNeeded * transferOpts.pvt.costPerVehicle;
                
                return baseTicketCost + transferCost;
            }
            return baseTicketCost;
        }

        if (type === 'HOTEL') {
            const unitCost = item.cost || item.costPrice || 0;
            if (item.costType === 'Per Person') {
                const totalPax = pax.adult + pax.child;
                return unitCost * totalPax * nights;
            }
            // Default to 'Per Room'
            return unitCost * rooms * nights;
        }

        return item.cost || item.costPrice || 0;
    };

    displayCost = calculateTotal();

    const handleAddClick = () => {
        const customMeta: any = { paxDetails: pax };
        let quantity = 1;
        let finalUnitCost = displayCost; // Default behavior: Cost is Total, Qty is 1

        if (type === 'ACTIVITY') {
             customMeta.transferMode = transferMode;
             finalUnitCost = displayCost;
             quantity = 1;
        }

        if (type === 'TRANSFER') {
            const totalPax = pax.adult + pax.child;
            const capacity = item.maxPassengers || 4;
            const vehicles = Math.max(1, Math.ceil(totalPax / capacity));
            quantity = vehicles;
            finalUnitCost = item.cost || item.costPrice || 0;
            customMeta.vehicleCapacity = capacity;
            customMeta.paxCount = totalPax;
        }

        if (type === 'HOTEL') {
            finalUnitCost = item.cost || item.costPrice || 0;
            quantity = 1; 
            customMeta.costType = item.costType;
            customMeta.room_type = item.roomType;
            customMeta.meal_plan = item.mealPlan;
            customMeta.hotel_id = item.id;
            customMeta.star_rating = item.category;
            customMeta.city = locationName;
        }
        
        onAdd(item, nights, quantity, customMeta, finalUnitCost, rooms);
    };

    return (
        <div className={`group flex flex-col md:flex-row bg-white border rounded-xl overflow-hidden transition-all duration-200 ${isAdded ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-slate-200 hover:border-brand-300 hover:shadow-md'}`}>
            {/* Image Section */}
            <div className="w-full md:w-36 h-auto bg-slate-100 shrink-0 relative overflow-hidden flex flex-col justify-center">
                {image ? (
                    <img src={image} alt={name} className="w-full h-full object-cover min-h-[140px] transition-transform duration-500 group-hover:scale-105" />
                ) : (
                    <div className="w-full h-32 flex items-center justify-center text-slate-300">
                        <ImageIcon size={24} />
                    </div>
                )}
                {isAdded && (
                    <div className="absolute inset-0 bg-emerald-900/60 flex items-center justify-center backdrop-blur-[2px]">
                        <span className="text-white font-bold text-xs flex items-center gap-1"><CheckCircle size={14} /> Added</span>
                    </div>
                )}
                {isPartner && (
                    <div className="absolute top-2 left-2 bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm flex items-center gap-1">
                        <BadgeCheck size={10} /> DMC
                    </div>
                )}
            </div>

            {/* Details Section */}
            <div className="flex-1 p-4 flex flex-col justify-between">
                <div>
                    <div className="flex justify-between items-start mb-1">
                        <div>
                            <h4 className="font-bold text-slate-800 text-base">{name}</h4>
                            {type === 'HOTEL' && item.category && (
                                <div className="flex items-center gap-0.5 mt-0.5">
                                    {Array.from({ length: parseInt(item.category) || (item.category === 'Luxury' ? 5 : 0) }).map((_, i) => (
                                        <Star key={i} size={10} className="fill-amber-400 text-amber-400" />
                                    ))}
                                    <span className="text-[10px] font-bold text-slate-400 ml-1 uppercase">{item.category}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex gap-1 shrink-0 ml-2">
                            {isPartner && (
                                <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-100 font-bold flex items-center gap-1" title="Direct Operator Rate">
                                    <User size={10} /> Partner Rate
                                </span>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2 text-xs">
                        <span className="text-slate-500 flex items-center gap-1">
                            {type === 'HOTEL' ? <Bed size={12} className="text-slate-400" /> : <MapPin size={12} className="text-slate-400" />} {locationName}
                        </span>
                        {type === 'HOTEL' && (
                            <>
                                <span className="text-slate-300">•</span>
                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{rooms} Room{rooms > 1 ? 's' : ''} x {item.roomType || 'Standard'}</span>
                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{item.mealPlan || 'RO'}</span>
                                <span className="text-slate-300">•</span>
                                <span className="bg-indigo-50 text-indigo-700 font-medium px-1.5 py-0.5 rounded border border-indigo-100">{item.costType || 'Per Room'}</span>
                            </>
                        )}
                        {type === 'TRANSFER' && (
                            <>
                                <span className="text-slate-300">•</span>
                                <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100">{item.vehicleType}</span>
                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1" title="Max Capacity"><User size={10}/> {item.maxPassengers}</span>
                                {item.luggageCapacity && <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1"><Briefcase size={10}/> {item.luggageCapacity}</span>}
                            </>
                        )}
                        {type === 'ACTIVITY' && (
                            <>
                                <span className="text-slate-300">•</span>
                                <span className="bg-pink-50 text-pink-700 px-1.5 py-0.5 rounded border border-pink-100">{item.activityType || 'Activity'}</span>
                            </>
                        )}
                    </div>
                    
                    {/* Hotel Pax & Rooms Config */}
                    {type === 'HOTEL' && (
                         <div className="mt-2 bg-indigo-50 p-3 rounded-lg border border-indigo-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mb-3">
                             <div className="flex items-center gap-2">
                                 <label className="text-indigo-800 font-bold whitespace-nowrap">Adults:</label>
                                 <input type="number" min="1" value={pax.adult} onChange={e => setPax({...pax, adult: Math.max(1, Number(e.target.value))})} className="w-12 border border-indigo-200 rounded p-1 text-center font-bold text-indigo-900" />
                             </div>
                             <div className="flex items-center gap-2">
                                 <label className="text-indigo-800 font-bold whitespace-nowrap">Children:</label>
                                 <input type="number" min="0" value={pax.child} onChange={e => setPax({...pax, child: Math.max(0, Number(e.target.value))})} className="w-12 border border-indigo-200 rounded p-1 text-center font-bold text-indigo-900" />
                             </div>
                         </div>
                    )}

                    {/* Activity Config (Rayna Style) */}
                    {type === 'ACTIVITY' && (
                        <div className="mt-2 bg-slate-50 p-3 rounded-lg border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mb-3">
                             <div className="md:col-span-2">
                                 <label className="block text-slate-500 font-bold mb-1">Transfer Option</label>
                                 <div className="flex flex-wrap gap-2">
                                     <button 
                                        onClick={() => setTransferMode('TICKET_ONLY')}
                                        className={`px-2 py-1.5 rounded border transition ${transferMode === 'TICKET_ONLY' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}
                                     >
                                         Without Transfer
                                     </button>

                                     {transferOpts.sic.enabled && (
                                         <button 
                                            onClick={() => setTransferMode('SIC')}
                                            className={`px-2 py-1.5 rounded border transition flex items-center gap-1 ${transferMode === 'SIC' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}
                                         >
                                             <Bus size={10} /> Sharing Transfer
                                         </button>
                                     )}

                                     {transferOpts.pvt.enabled && (
                                         <button 
                                            onClick={() => setTransferMode('PVT')}
                                            className={`px-2 py-1.5 rounded border transition flex items-center gap-1 ${transferMode === 'PVT' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}
                                         >
                                             <Car size={10} /> Private Transfer
                                         </button>
                                     )}
                                 </div>
                             </div>
                             
                             <div className="flex items-center gap-2">
                                 <label className="text-slate-500 font-bold whitespace-nowrap">Adults:</label>
                                 <input type="number" min="1" value={pax.adult} onChange={e => setPax({...pax, adult: Math.max(1, Number(e.target.value))})} className="w-12 border border-slate-300 rounded p-1 text-center font-bold" />
                             </div>
                             <div className="flex items-center gap-2">
                                 <label className="text-slate-500 font-bold whitespace-nowrap">Children:</label>
                                 <input type="number" min="0" value={pax.child} onChange={e => setPax({...pax, child: Math.max(0, Number(e.target.value))})} className="w-12 border border-slate-300 rounded p-1 text-center font-bold" />
                             </div>
                        </div>
                    )}

                    {/* Transfer Config (New) */}
                    {type === 'TRANSFER' && (
                         <div className="mt-2 bg-blue-50 p-3 rounded-lg border border-blue-100 flex flex-wrap gap-4 text-xs mb-3">
                             <div className="flex items-center gap-2">
                                 <label className="text-blue-800 font-bold whitespace-nowrap">Adults:</label>
                                 <input type="number" min="1" value={pax.adult} onChange={e => setPax({...pax, adult: Math.max(1, Number(e.target.value))})} className="w-12 border border-blue-200 rounded p-1 text-center font-bold text-blue-900" />
                             </div>
                             <div className="flex items-center gap-2">
                                 <label className="text-blue-800 font-bold whitespace-nowrap">Children:</label>
                                 <input type="number" min="0" value={pax.child} onChange={e => setPax({...pax, child: Math.max(0, Number(e.target.value))})} className="w-12 border border-blue-200 rounded p-1 text-center font-bold text-blue-900" />
                             </div>
                             <div className="flex items-center gap-2 ml-auto">
                                 <Car size={14} className="text-blue-600"/>
                                 <span className="text-blue-800 font-medium">
                                     Vehicles Needed: <strong>{Math.ceil((pax.adult + pax.child) / (item.maxPassengers || 4))}</strong>
                                 </span>
                             </div>
                         </div>
                    )}

                    {/* Enhanced Description & Notes Display */}
                    <div className="space-y-2 mt-2">
                        {item.description && (
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                                {item.description.replace(/<[^>]*>?/gm, '')}
                            </p>
                        )}
                        {item.notes && (
                            <div className="flex gap-2 items-start text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-100">
                                <Info size={14} className="shrink-0 mt-0.5" /> 
                                <span className="font-medium">{item.notes}</span>
                            </div>
                        )}
                        {isPartner && item.operatorName && (
                             <div className="flex gap-2 items-start text-xs text-purple-700 bg-purple-50 p-2 rounded border border-purple-100 mt-1">
                                <User size={12} className="shrink-0 mt-0.5" /> 
                                <span className="font-medium">Provided by: {item.operatorName}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-between items-end mt-4 pt-3 border-t border-slate-50">
                    <div className="text-left">
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Total Net</p>
                        <p className="font-mono text-base font-bold text-slate-700">
                            {item.currency || 'INR'} {displayCost.toLocaleString()}
                        </p>
                        {type === 'HOTEL' && (
                            <p className="text-[10px] text-slate-500 font-medium -mt-0.5">
                                (@ {(item.cost || item.costPrice || 0).toLocaleString()} {item.costType === 'Per Person' ? 'p.p/night' : 'p.r/night'})
                            </p>
                        )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                         {type === 'HOTEL' && !isAdded && (
                             <div className="flex items-center gap-4">
                                 <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-md">
                                     <Users size={14} className="text-slate-500" title="Number of Rooms"/>
                                     <input 
                                         type="number" 
                                         min="1" 
                                         max="30" 
                                         value={rooms}
                                         onChange={(e) => setRooms(Number(e.target.value))}
                                         className="w-10 bg-transparent text-center font-bold text-slate-800 outline-none"
                                     />
                                 </div>
                                 <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-md">
                                     <Moon size={14} className="text-slate-500" title="Number of Nights"/>
                                     <input 
                                         type="number" 
                                         min="1" 
                                         max="30" 
                                         value={nights}
                                         onChange={(e) => setNights(Number(e.target.value))}
                                         className="w-10 bg-transparent text-center font-bold text-slate-800 outline-none"
                                     />
                                 </div>
                             </div>
                         )}
                         <button 
                            onClick={handleAddClick}
                            className={`${isAdded ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' : 'bg-slate-900 text-white hover:bg-brand-600 shadow-md'} px-5 py-2 rounded-lg transition text-xs font-bold flex items-center gap-1.5`}
                        >
                            {isAdded ? <><CheckCircle size={14} /> Added</> : <><Plus size={14} /> Add</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const InventoryModal: React.FC<Props> = ({ isOpen, onClose, onSelect, type, dayId, destinationId, cityName, currentServices = [], defaultNights = 1, adults = 2, children = 0, childAges = [], startDate }) => {
  const paxCount = adults + children;
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [allDestinations, setAllDestinations] = useState<Destination[]>([]);
  const [filterCityId, setFilterCityId] = useState(destinationId || '');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Custom Form State
  const [customItem, setCustomItem] = useState({ name: '', cost: '', desc: '', imageUrl: '' });

  // TBO Live Search State
  const [isTboMode, setIsTboMode] = useState(false);
  const [tboHotels, setTboHotels] = useState<any[]>([]);
  const [tboTraceId, setTboTraceId] = useState('');
  const [tboSearchId, setTboSearchId] = useState('');
  const [tboLoading, setTboLoading] = useState(false);
  const [activeTboHotel, setActiveTboHotel] = useState<any | null>(null);
  const [tboRooms, setTboRooms] = useState<any[]>([]);
  const [isTboRoomView, setIsTboRoomView] = useState(false);

  // --- PREMIUM TBO SEARCH STATES ---
  const [tboCityId, setTboCityId] = useState('');
  const [tboCityLabel, setTboCityLabel] = useState('');
  const [tboCountryCode, setTboCountryCode] = useState('IN');
  const [tboCityOptions, setTboCityOptions] = useState<TboCity[]>([]);
  const [tboCityLoading, setTboCityLoading] = useState(false);
  const [tboRoomsCount, setTboRoomsCount] = useState(1);
  const [tboAdults, setTboAdults] = useState(adults || 2);
  const [tboChildren, setTboChildren] = useState(children || 0);
  const [tboCheckIn, setTboCheckIn] = useState(() => {
    // If we have startDate and dayId, compute the actual date
    if (startDate && dayId) {
        const dayOffset = (parseInt(dayId) || 1) - 1; // dayId is 1-indexed string in props usually
        const d = new Date(startDate);
        d.setDate(d.getDate() + dayOffset);
        return d.toISOString().split('T')[0];
    }
    return new Date().toISOString().split('T')[0];
  });

  const [tboCheckOut, setTboCheckOut] = useState(() => {
    const nights = defaultNights || 1;
    const start = startDate && dayId ? (() => {
        const dayOffset = (parseInt(dayId) || 1) - 1;
        const d = new Date(startDate);
        d.setDate(d.getDate() + dayOffset);
        return d;
    })() : new Date();
    
    const end = new Date(start.getTime() + nights * 86400000);
    return end.toISOString().split('T')[0];
  });
  const [showTboGuestPicker, setShowTboGuestPicker] = useState(false);

  const tboNights = useMemo(() => {
    const start = new Date(tboCheckIn);
    const end = new Date(tboCheckOut);
    const diffTime = end.getTime() - start.getTime();
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }, [tboCheckIn, tboCheckOut]);

  // Synchronize dates when modal opens or context changes
  useEffect(() => {
    if (isOpen && startDate && dayId) {
        const match = dayId.match(/\d+/);
        const dayNum = match ? parseInt(match[0]) : 1;
        const dayOffset = Math.max(0, dayNum - 1);
        
        const start = new Date(startDate);
        start.setDate(start.getDate() + dayOffset);
        const checkIn = start.toISOString().split('T')[0];
        setTboCheckIn(checkIn);

        const end = new Date(start.getTime() + (defaultNights || 1) * 86400000);
        setTboCheckOut(end.toISOString().split('T')[0]);
    }
  }, [isOpen, startDate, dayId, defaultNights]);

  // Initialize TBO City from cityName prop (preferred) or filter city ID
  useEffect(() => {
    if (!isOpen) return;
    
    // Prefer explicit cityName prop — it's the most reliable source
    if (cityName && cityName.trim().length > 0 && !cityName.toLowerCase().includes('general') && !cityName.toLowerCase().includes('any')) {
        setTboCityLabel(cityName.trim());
        setTboCityId(''); // Will be resolved by loadTboCities
        loadTboCities(cityName.trim());
        return;
    }
    
    if (filterCityId && filterCityId !== 'ALL') {
        let name = getCityName(filterCityId);
        if (!name || name.toLowerCase().includes('general') || name.toLowerCase().includes('any')) {
            name = 'Delhi';
            setTboCityId('130443');
            setTboCountryCode('IN');
        } else {
            // Wait for loadTboCities to find the correct ID from API/DB
            setTboCityId(''); 
        }
        setTboCityLabel(name);
        loadTboCities(name);
    }
  }, [isOpen, cityName, filterCityId]);

  const loadTboCities = async (term: string = '') => {
    setTboCityLoading(true);
    try {
        const data = await tboApi.getHotelCities(term, tboCountryCode);
        if (data && data.length > 0) {
            setTboCityOptions(data);
            // Auto-select exact match if found
            const exactMatch = data.find((c: any) => c.name.toLowerCase() === term.toLowerCase());
            if (exactMatch) {
                setTboCityId(exactMatch.id);
                if (exactMatch.countryCode) setTboCountryCode(exactMatch.countryCode);
            }
        } else {
            const filtered = POPULAR_CITIES.filter(c => 
                c.name.toLowerCase().includes(term.toLowerCase())
            ).slice(0, 20);
            setTboCityOptions(filtered.length > 0 ? filtered : POPULAR_CITIES.slice(0, 50));
        }
    } catch (e) {
        setTboCityOptions(POPULAR_CITIES.slice(0, 50));
    } finally {
        setTboCityLoading(false);
    }
  };

  const destinationOptions = useMemo(
    () =>
      buildDestinationOptions(
        allDestinations.filter(
          (destination) => destination.isActive && destination.name && destination.name.trim().length > 0
        )
      ),
    [allDestinations]
  );

  const destinationOptionLookup = useMemo(
    () => new Map(destinationOptions.map((option) => [option.id, option])),
    [destinationOptions]
  );

  const destinationById = useMemo(() => {
    const byId = new Map<string, Destination>();
    allDestinations.forEach((destination) => {
      if (destination.id) {
        byId.set(destination.id, destination);
      }
    });
    return byId;
  }, [allDestinations]);

  const rawDestinationToOptionId = useMemo(() => {
    const map = new Map<string, string>();
    destinationOptions.forEach((option) => {
      option.sourceIds.forEach((sourceId) => {
        if (sourceId && !map.has(sourceId)) {
          map.set(sourceId, option.id);
        }
      });
    });
    return map;
  }, [destinationOptions]);

  const getDestinationLabel = (destination?: Partial<Destination> & { city?: string } | null) => {
    if (!destination) return '';
    return (destination.name || destination.city || '').trim();
  };

  const currentOptionId = useMemo(
    () => rawDestinationToOptionId.get(destinationId) || destinationId || '',
    [rawDestinationToOptionId, destinationId]
  );

  const currentOption = useMemo(
    () => destinationOptionLookup.get(currentOptionId),
    [destinationOptionLookup, currentOptionId]
  );

  const currentOptionIsDomestic = useMemo(() => {
    if (!currentOption) return undefined;
    return isDomestic(currentOption.country, currentOption.label);
  }, [currentOption]);

  const availableCityOptions = useMemo(() => {
    const itemDestinationIds = new Set(
      items
        .map((item) => item.destinationId || item.location_id)
        .filter(Boolean)
    );

    const options = destinationOptions.filter((option) => {
      const matchesRegion =
        currentOptionIsDomestic === undefined
          ? true
          : isDomestic(option.country, option.label) === currentOptionIsDomestic;
      const hasInventory = option.sourceIds.some((sourceId) => itemDestinationIds.has(sourceId));
      const isCurrentCity = option.id === currentOptionId || option.sourceIds.includes(destinationId);
      return matchesRegion && (hasInventory || isCurrentCity);
    });

    return options.sort((a, b) => a.label.localeCompare(b.label));
  }, [items, destinationOptions, currentOptionIsDomestic, currentOptionId, destinationId]);

  useEffect(() => {
    if (isOpen) {
        setFilterCityId(destinationId || ''); 
        loadItems();
    }
  }, [isOpen, type, destinationId]);

  useEffect(() => {
    if (!isOpen) return;

    setFilterCityId((previous) => {
      if (previous && availableCityOptions.some((option) => option.id === previous)) {
        return previous;
      }

      if (currentOptionId && availableCityOptions.some((option) => option.id === currentOptionId)) {
        return currentOptionId;
      }

      return availableCityOptions[0]?.id || currentOptionId || '';
    });
  }, [isOpen, availableCityOptions, currentOptionId]);

  const loadItems = async () => {
    setLoading(true);
    try {
        const dests = await adminService.getDestinations();
        setAllDestinations(dests);

        // 1. Load System Inventory (Standard Admin)
        let mergedItems: any[] = [];
        let systemItems: any[] = [];
        if (type === 'HOTEL') systemItems = await adminService.getHotels();
        else if (type === 'ACTIVITY') systemItems = await adminService.getActivities();
        else systemItems = await adminService.getTransfers();
        
        mergedItems = [...systemItems];

        // 2. Load Partner/Operator Inventory
        // Fetch approved items from inventory service
        // MAP OPERATOR ITEMS TO ADMIN STRUCTURE FOR UNIFORMITY
        const partnerItems = (await inventoryService.getApprovedItems()).filter(i => i.type === type);
        
        const mappedPartnerItems = partnerItems.map((i: OperatorInventoryItem) => {
            // Base Object
            const mapped: any = { ...i };
            
            // Map common fields based on Type to match InventoryItemRow expectations
            if (i.type === 'ACTIVITY') {
                mapped.activityName = i.name;
                mapped.activityType = i.activityType || 'Activity';
                // Cost Mapping if Operator used generic costPrice
                mapped.costAdult = i.costAdult || i.costPrice || 0;
                mapped.costChild = i.costChild || i.costPrice || 0;
            }
            
            if (i.type === 'TRANSFER') {
                mapped.transferName = i.name;
                mapped.transferType = 'PVT'; // Default for operator transfers usually
                mapped.vehicleType = i.vehicleType || 'Vehicle';
                mapped.maxPassengers = i.maxPassengers || 4;
                mapped.cost = i.costPrice; // Transfer row uses 'cost'
            }

            if (i.type === 'HOTEL') {
                mapped.cost = i.costPrice;
                mapped.roomType = i.roomType || 'Standard';
                mapped.mealPlan = i.mealPlan || 'RO';
            }

            return mapped;
        });

        mergedItems = [...mergedItems, ...mappedPartnerItems];

        setItems(mergedItems);
    } catch (e) {
        console.error("Failed to load inventory", e);
    } finally {
        setLoading(false);
    }
  };

  const searchTboHotels = async () => {
    let finalCityId = tboCityId;

    // 🎯 ROBUSTNESS: If ID is missing but label exists, try to find a match in current options
    if (!finalCityId && tboCityLabel) {
        const match = tboCityOptions.find(o => o.name.toLowerCase() === tboCityLabel.toLowerCase());
        if (match) {
            finalCityId = match.id;
            setTboCityId(match.id);
            if (match.countryCode) setTboCountryCode(match.countryCode);
        }
    }

    if (!finalCityId) {
        alert("Please select a city from the suggestion list.");
        return;
    }
    
    setTboLoading(true);
    setIsTboMode(true);
    setErrorStatus(null);
    
    try {
        const payload = {
            destination: finalCityId,
            destinationLabel: tboCityLabel, // Send label to backend for reverse lookup fallback
            checkInDate: tboCheckIn,
            checkOutDate: tboCheckOut,
            countryCode: tboCountryCode,
            rooms: tboRoomsCount,
            adultsPerRoom: Array(tboRoomsCount).fill(tboAdults),
            childrenPerRoom: Array(tboRoomsCount).fill(tboChildren),
            agentId: 'WIZARD_EXPERT'
        };

        const data = await tboApi.searchHotels(payload);

        if (data && data.status === 'SUCCESS') {
            setTboHotels(data.hotels || []);
            setTboTraceId(data.traceId);
            setTboSearchId(data.searchId);
            if (!data.hotels || data.hotels.length === 0) {
                setErrorStatus("No hotels found for these criteria.");
            }
        } else {
            setErrorStatus(data?.message || data?.error || "Failed to fetch live hotels.");
        }
    } catch (err: any) {
        console.error("TBO Search Error:", err);
        setErrorStatus(err?.response?.data?.message || "Server error during TBO search.");
    } finally {
        setTboLoading(false);
    }
  };

  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  const fetchTboRooms = async (hotel: any) => {
    setTboLoading(true);
    setActiveTboHotel(hotel);
    setErrorStatus(null);
    try {
        const data = await tboApi.hotelDetails(hotel.hotelId || hotel.HotelCode, {
            checkIn: tboCheckIn,
            checkInDate: tboCheckIn,
            checkOut: tboCheckOut,
            checkOutDate: tboCheckOut,
            rooms: tboRoomsCount,
            guestsPerRoom: tboAdults + tboChildren,
            searchId: tboSearchId,
            traceId: tboTraceId,
            resultIndex: hotel.resultIndex || hotel.ResultIndex
        });

        if (data && (data.status === 'SUCCESS' || data.success) && (data.rooms || data.Hotels || data.roomTypes)) {
            const rooms = data.roomTypes || data.rooms || data.Hotels?.[0]?.Rooms || [];
            setTboRooms(rooms);
            setIsTboRoomView(true);
            if (rooms.length === 0) {
                setErrorStatus("No available rooms found for these dates.");
            }
        } else {
            setErrorStatus(data?.message || data?.error || "Failed to fetch room rates.");
        }
    } catch (err: any) {
        console.error("TBO Room Fetch Error:", err);
        setErrorStatus(err?.response?.data?.message || "Server error while fetching rooms.");
    } finally {
        setTboLoading(false);
    }
  };

  const handleSelectTboRoom = (room: any) => {
    const hotel = activeTboHotel;
    const selection: any = {
        id: `tbo-${hotel.hotelId || hotel.HotelCode}-${room.roomIndex || room.RoomIndex}`,
        type: 'HOTEL',
        name: hotel.hotelName || hotel.HotelName,
        estimated_cost: room.totalPrice / tboNights,
        currency: 'INR',
        quantity: tboRoomsCount,
        nights: tboNights,
        duration_nights: tboNights,
        rooms: tboRoomsCount,
        meta: {
            hotel_id: hotel.hotelId || hotel.HotelCode,
            hotelCode: hotel.hotelId || hotel.HotelCode,
            room_type: room.roomType || room.RoomTypeName,
            roomCode: (room.roomIndex || room.RoomIndex)?.toString(),
            meal_plan: room.mealPlan || room.MealPlan || 'RO',
            resultIndex: room.resultIndex || hotel.resultIndex,
            traceId: tboTraceId,
            imageUrl: hotel.imageUrl || hotel.HotelPicture,
            description: `Live TBO Hotel: ${hotel.hotelName || hotel.HotelName}`,
            isLive: true,
            liveApi: true,
            star_rating: hotel.starRating || hotel.HotelRating,
            starRating: hotel.starRating || hotel.HotelRating,
            city: tboCityLabel,
            address: hotel.address || hotel.HotelAddress,
            checkIn: tboCheckIn,
            checkOut: tboCheckOut,
            pax: { adults: tboAdults, children: tboChildren }
        }
    };
    onSelect(selection); 
    onClose();
  };

  if (!isOpen) return null;

  const handleAddItem = (item: any, selectedNights: number, quantity: number, customMeta?: any, customCost?: number, rooms?: number) => {
      // Use passed custom cost (Total for all pax/nights) or base cost
      const finalCost = customCost !== undefined ? customCost : (item.cost || item.costAdult || item.costPrice || 0);

      const service: any = {
          id: `svc_${Date.now()}`,
          inventory_id: item.id,
          type: type,
          name: item.name || item.activityName || item.transferName,
          // CRITICAL: Ensure description and notes are passed correctly
          description: item.description,
          estimated_cost: finalCost,
          currency: item.currency || 'INR',
          quantity: quantity || 1, 
          nights: type === 'HOTEL' ? selectedNights : undefined,
          rooms: type === 'HOTEL' ? rooms : undefined,
          meta: { 
              ...customMeta,
              description: item.description, // Explicitly pass text fields
              notes: item.notes,
              roomType: type === 'HOTEL' ? item.roomType : undefined,
              mealPlan: type === 'HOTEL' ? item.mealPlan : undefined,
              imageUrl: item.imageUrl,
              vehicle: type === 'TRANSFER' ? item.vehicleType : undefined,
              capacity: type === 'TRANSFER' ? item.maxPassengers : undefined,
              // Operator Linkage
              operatorId: item.operatorId
          }
      };
      onSelect(service);
  };

  const handleAddCustom = () => {
      if (!customItem.name) return;
      const service: BuilderService = {
          id: `cust_${Date.now()}`,
          type: 'CUSTOM',
          name: customItem.name,
          description: customItem.desc || 'Custom Service',
          estimated_cost: Number(customItem.cost) || 0,
          currency: 'INR',
          quantity: 1,
          nights: type === 'HOTEL' ? 1 : undefined,
          meta: { 
              originalType: type, 
              imageUrl: customItem.imageUrl,
              description: customItem.desc 
          } 
      };
      onSelect(service);
      setCustomItem({ name: '', cost: '', desc: '', imageUrl: '' }); 
      setShowCustomForm(false);
  };

  const getCityName = (destId: string) => {
      if (!destId) return 'General';

      const optionId = rawDestinationToOptionId.get(destId) || destId;
      const option = destinationOptionLookup.get(optionId);
      if (option) {
          return option.label;
      }

      const destination = destinationById.get(destId);
      return getDestinationLabel(destination as Destination & { city?: string }) || 'General';
  };

  const filteredItems = items.filter(i => {
    const nameMatch = (i.name || i.activityName || i.transferName || '').toLowerCase();
    const matchesSearch = nameMatch.includes(searchTerm.toLowerCase());
    
    let matchesCity = true;
    if (filterCityId && filterCityId !== 'ALL') {
         const itemDestId = i.destinationId || i.location_id;
         const selectedOption = destinationOptionLookup.get(filterCityId);
         matchesCity = selectedOption
            ? selectedOption.sourceIds.includes(itemDestId)
            : itemDestId === filterCityId;
    }

    return matchesSearch && matchesCity;
  });

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/80 backdrop-blur">
            <div className="flex-1">
                <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
                    {type === 'HOTEL' && <Hotel size={20} className="text-indigo-600"/>}
                    {type === 'ACTIVITY' && <Camera size={20} className="text-pink-600"/>}
                    {type === 'TRANSFER' && <Car size={20} className="text-blue-600"/>}
                    {isTboMode ? `Live Hotels` : `Search ${type === 'HOTEL' ? 'Accommodation' : type === 'ACTIVITY' ? 'Activity' : 'Transfer'}`}
                    {isTboMode && (cityName || tboCityLabel) && (
                        <span className="ml-1 flex items-center gap-1 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold border border-indigo-200">
                            <MapPin size={10} />
                            {cityName || tboCityLabel}
                        </span>
                    )}
                </h3>
                {!isTboMode && (cityName || tboCityLabel) && (
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <MapPin size={11} /> {cityName || tboCityLabel}
                    </p>
                )}
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition"><X size={20} className="text-slate-500"/></button>
        </div>
        
        {/* TBO Expert Search Form */}
        {isTboMode && !isTboRoomView && (
            <div className="p-4 bg-indigo-50/50 border-b border-indigo-100 animate-in fade-in slide-in-from-top-1">
                {/* City context banner */}
                {tboCityLabel && (
                    <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-indigo-600 rounded-xl text-white text-xs font-bold shadow-sm">
                        <MapPin size={13} className="shrink-0" />
                        <span className="opacity-80">Searching hotels in:</span>
                        <span className="font-black text-sm tracking-tight">{tboCityLabel}</span>
                        <span className="ml-auto opacity-60 text-[10px] uppercase tracking-widest">Live TBO</span>
                    </div>
                )}
                <div className="grid gap-2 md:grid-cols-[1.2fr,2fr,1.3fr,140px] items-stretch">
                    {/* Location Autocomplete */}
                    <div className="bg-white border border-indigo-200 rounded-xl px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                        <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400 block mb-1">Destination</label>
                        <Autocomplete
                            options={tboCityOptions}
                            labelKey="name"
                            subLabelKey="country"
                            valueKey="id"
                            placeholder="Type city name..."
                            displayFormat="default"
                            showValueBadge={false}
                            onSelect={(val) => {
                                setTboCityId(val);
                                const match = tboCityOptions.find(c => c.id === val);
                                if (match) {
                                    setTboCityLabel(match.name);
                                    if (match.countryCode) setTboCountryCode(match.countryCode);
                                }
                            }}
                            onSearchTermChange={(term) => loadTboCities(term)}
                            initialValue={tboCityId}
                            initialLabel={tboCityLabel}
                            disableInternalFilter
                            icon={<MapPin size={14} className="text-indigo-500" />}
                            inputClassName="w-full text-sm font-bold bg-transparent border-0 p-0 focus:ring-0 outline-none text-slate-800 h-7"
                        />
                    </div>

                    {/* Dates */}
                    <div className="bg-white border border-indigo-200 rounded-xl px-3 py-1.5 shadow-sm grid grid-cols-2 flex-1">
                        <div className="flex flex-col min-w-0">
                            <label className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-0.5">Check In</label>
                            <input 
                                type="date" 
                                className="w-full text-xs font-bold bg-transparent border-0 p-0 focus:ring-0 outline-none text-slate-700 h-6 overflow-visible" 
                                value={tboCheckIn} 
                                onChange={e => setTboCheckIn(e.target.value)} 
                            />
                        </div>
                        <div className="flex flex-col border-l border-slate-100 pl-3 min-w-0">
                            <label className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-0.5">Check Out</label>
                            <input 
                                type="date" 
                                className="w-full text-xs font-bold bg-transparent border-0 p-0 focus:ring-0 outline-none text-slate-700 h-6 overflow-visible" 
                                value={tboCheckOut} 
                                onChange={e => setTboCheckOut(e.target.value)} 
                            />
                        </div>
                    </div>

                    {/* Guests */}
                    <div className="bg-white border border-indigo-200 rounded-xl px-4 py-2 shadow-sm relative focus-within:ring-2 focus-within:ring-indigo-100 transition-all cursor-pointer" onClick={() => setShowTboGuestPicker(!showTboGuestPicker)}>
                        <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400 block mb-1">Guests & Rooms</label>
                        <div className="flex items-center justify-between gap-2 h-7">
                            <span className="text-sm font-bold text-slate-800">{tboRoomsCount} Room • {tboAdults + tboChildren} Pax</span>
                            <User size={14} className="text-indigo-400" />
                        </div>
                        
                        {showTboGuestPicker && (
                            <div className="absolute top-full left-0 right-0 z-[60] mt-2 bg-white border border-slate-200 shadow-xl rounded-xl p-4 space-y-3 animate-in fade-in zoom-in-95">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold">Rooms</span>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setTboRoomsCount(Math.max(1, tboRoomsCount - 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">-</button>
                                        <span className="w-4 text-center font-bold">{tboRoomsCount}</span>
                                        <button onClick={() => setTboRoomsCount(Math.min(4, tboRoomsCount + 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">+</button>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold">Adults</span>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setTboAdults(Math.max(1, tboAdults - 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">-</button>
                                        <span className="w-4 text-center font-bold">{tboAdults}</span>
                                        <button onClick={() => setTboAdults(Math.min(12, tboAdults + 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">+</button>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold">Children</span>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setTboChildren(Math.max(0, tboChildren - 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">-</button>
                                        <span className="w-4 text-center font-bold">{tboChildren}</span>
                                        <button onClick={() => setTboChildren(Math.min(4, tboChildren + 1))} className="w-6 h-6 bg-slate-100 rounded flex items-center justify-center">+</button>
                                    </div>
                                </div>
                                <button onClick={() => setShowTboGuestPicker(false)} className="w-full py-1.5 bg-indigo-600 text-white rounded font-bold text-[10px] uppercase">Set Pax</button>
                            </div>
                        )}
                    </div>

                    {/* Search Button */}
                    <button 
                        onClick={searchTboHotels}
                        disabled={tboLoading}
                        className="bg-slate-900 hover:bg-indigo-600 text-white rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-100 disabled:opacity-70 h-full w-full transform active:scale-95 group"
                    >
                        {tboLoading ? <RefreshCw className="animate-spin" size={16} /> : <Search size={18} className="group-hover:scale-110 transition-transform" />}
                        <span className="font-black uppercase tracking-widest text-[10px]">Search</span>
                    </button>
                </div>

                {errorStatus && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 animate-in slide-in-from-top-2 duration-300">
                        <AlertTriangle size={16} className="text-red-500 shrink-0" />
                        <p className="text-[11px] font-bold text-red-600 leading-tight">Error: {errorStatus}</p>
                    </div>
                )}
            </div>
        )}

        {/* Mode Selection & Search */}
        <div className="p-4 bg-white border-b border-slate-100 flex flex-col gap-4">
            {type === 'HOTEL' && (
                <div className="flex p-0.5 bg-slate-100 rounded-xl self-center shadow-inner border border-slate-200">
                    <button 
                        onClick={() => {
                            setIsTboMode(false);
                            setIsTboRoomView(false);
                        }}
                        className={`px-8 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 ${!isTboMode ? 'bg-white text-indigo-600 shadow-md transform scale-[1.05]' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Contracted Hotels
                    </button>
                    <button 
                        onClick={() => {
                            setIsTboMode(true);
                            setIsTboRoomView(false);
                        }}
                        className={`px-8 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 ${isTboMode ? 'bg-white text-indigo-600 shadow-md transform scale-[1.05]' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Live API Search
                    </button>
                </div>
            )}

            {!isTboMode && (
                <div className="flex flex-col md:flex-row gap-3 items-center">
                    <div className="relative flex-1 w-full">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                        <input 
                            type="text" 
                            placeholder="Search contracted inventory by name or tag..."
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50/50 shadow-inner"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>
                    
                    <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                        <div className="relative">
                            <select 
                                value={filterCityId} 
                                onChange={(e) => setFilterCityId(e.target.value)}
                                className="appearance-none pl-9 pr-10 py-2.5 border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest bg-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition shadow-sm min-w-[160px]"
                            >
                                <option value="ALL">All Cities</option>
                                {availableCityOptions.map((option) => (
                                <option key={option.id} value={option.id}>{option.label}</option>
                                ))}
                            </select>
                            <Globe size={14} className="absolute left-3 top-3.5 text-indigo-500 pointer-events-none" />
                        </div>

                        <button 
                            onClick={() => setShowCustomForm(!showCustomForm)}
                            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all border shrink-0 ${showCustomForm ? 'bg-slate-900 text-white border-slate-800 shadow-lg' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-sm'}`}
                        >
                            {showCustomForm ? 'Close Custom' : 'Add Custom'}
                        </button>
                    </div>
                </div>
            )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
            
            {/* Custom Item Form */}
            {showCustomForm && (
                <div className="bg-white border border-brand-100 shadow-md rounded-2xl p-5 mb-6 animate-in fade-in slide-in-from-top-2">
                    <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <PenTool size={14} className="text-brand-600"/> Create Custom Item
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Item Name</label>
                            <input 
                                type="text" 
                                placeholder="e.g. Special Gala Dinner" 
                                className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                value={customItem.name}
                                onChange={e => setCustomItem({...customItem, name: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Net Cost (INR)</label>
                             <input 
                                type="number" 
                                placeholder="0.00" 
                                className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                value={customItem.cost}
                                onChange={e => setCustomItem({...customItem, cost: e.target.value})}
                            />
                        </div>
                         <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Image URL</label>
                             <input 
                                type="text" 
                                placeholder="https://..." 
                                className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                value={customItem.imageUrl}
                                onChange={e => setCustomItem({...customItem, imageUrl: e.target.value})}
                            />
                        </div>
                        <div className="md:col-span-4">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Description</label>
                            <input 
                                type="text" 
                                placeholder="Short details..." 
                                className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                value={customItem.desc}
                                onChange={e => setCustomItem({...customItem, desc: e.target.value})}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button 
                            onClick={handleAddCustom}
                            className="bg-slate-900 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-slate-800 transition shadow-sm"
                        >
                            Add Custom Item
                        </button>
                    </div>
                </div>
            )}

            {/* TBO Room View */}
            {isTboMode && isTboRoomView && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 pb-10">
                    <div className="flex items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>
                        <img src={activeTboHotel.imageUrl || activeTboHotel.HotelPicture} alt={activeTboHotel.hotelName || activeTboHotel.HotelName} className="w-24 h-24 object-cover rounded-xl shadow-inner bg-slate-100" />
                        <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-800 text-lg line-clamp-1">{activeTboHotel.hotelName || activeTboHotel.HotelName}</h4>
                            <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                                <MapPin size={12} className="text-slate-400" /> {activeTboHotel.address || activeTboHotel.HotelAddress}
                            </p>
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={() => setIsTboRoomView(false)} 
                                    className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-100 transition-all bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200 shadow-sm transform active:scale-95"
                                >
                                    <ArrowLeft size={12} /> Back to All Hotels
                                </button>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">{tboNights} Nights • {tboRoomsCount} Room • {tboAdults + tboChildren} Pax</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                                <Bed size={16} className="text-indigo-600" />
                                <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Available Room Variants</h5>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wider">Live Rates</span>
                        </div>
                        
                        {tboRooms.map((room, rIdx) => (
                            <div key={rIdx} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row justify-between items-center gap-6 hover:border-indigo-300 hover:shadow-md transition-all duration-300">
                                <div className="flex-1 w-full">
                                    <div className="flex flex-wrap items-center gap-3 mb-2">
                                        <p className="font-bold text-slate-800 text-base">{room.roomType || room.RoomTypeName}</p>
                                        <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded text-[10px] font-bold border border-orange-100 flex items-center gap-1">
                                            <Utensils size={10} /> {room.mealPlan || room.MealPlan || 'No Meals'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-4 text-[11px] text-slate-400 font-medium">
                                        <span className="flex items-center gap-1 text-slate-500"><Info size={12} /> {room.roomDescription || 'Instant Confirmation'}</span>
                                        <span className="flex items-center gap-1 text-emerald-600 font-bold"><CheckCircle size={12} /> Available Now</span>
                                    </div>
                                </div>
                                
                                <div className="text-right flex items-center justify-between md:justify-end gap-8 w-full md:w-auto border-t md:border-t-0 pt-4 md:pt-0 border-slate-50">
                                    <div className="text-left md:text-right">
                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider mb-1">Stay Total ({tboNights}N)</p>
                                        <div className="flex items-baseline gap-1 md:justify-end">
                                            <span className="text-[10px] font-bold text-slate-400">₹</span>
                                            <span className="text-xl font-black text-indigo-600">{Math.round(room.totalPrice || room.TotalFare || 0).toLocaleString()}</span>
                                        </div>
                                        <p className="text-[9px] text-slate-400 mt-1">₹ {Math.round((room.totalPrice || room.TotalFare || 0) / tboNights).toLocaleString()} / Night</p>
                                    </div>
                                    <button 
                                        onClick={() => handleSelectTboRoom(room)}
                                        className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition shadow-xl shadow-slate-100 shrink-0 transform active:scale-95"
                                    >
                                        Select & Add ⚡
                                    </button>
                                </div>
                            </div>
                        ))}

                        {tboRooms.length === 0 && (
                            <div className="bg-white border rounded-2xl p-10 text-center text-slate-400">
                                <Search size={40} className="mx-auto mb-4 opacity-10" />
                                <p className="text-sm font-bold">No rooms found for this selection.</p>
                                <button onClick={() => setIsTboRoomView(false)} className="mt-4 text-xs font-bold text-indigo-600 underline">Try another hotel</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TBO Hotel View */}
            {isTboMode && !isTboRoomView && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in pb-10">
                    {tboHotels.map((hotel, hIdx) => (
                        <div key={hIdx} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-indigo-400 hover:shadow-xl transition-all duration-300 group cursor-pointer shadow-sm relative h-full" onClick={() => fetchTboRooms(hotel)}>
                            <div className="h-44 shrink-0 bg-slate-100 relative overflow-hidden">
                                <img src={hotel.imageUrl || hotel.HotelPicture} alt={hotel.hotelName || hotel.HotelName} className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" />
                                <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded shadow-sm flex items-center gap-1 border border-white/50 z-10">
                                    <Star size={10} className="fill-amber-400 text-amber-400" />
                                    <span className="text-[10px] font-bold text-slate-800">{hotel.starRating || hotel.HotelRating}★</span>
                                </div>
                                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                                <div className="absolute bottom-3 left-3 right-3 z-10">
                                     <h4 className="font-bold text-white text-base line-clamp-1 drop-shadow-md">{hotel.hotelName || hotel.HotelName}</h4>
                                     <p className="text-[10px] text-white/80 line-clamp-1 flex items-center gap-1">
                                        <MapPin size={10} /> {hotel.address || hotel.HotelAddress}
                                     </p>
                                </div>
                            </div>
                            <div className="flex-1 p-4 flex flex-col justify-between bg-white">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex gap-1.5">
                                        <span className="bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase px-2 py-0.5 rounded border border-emerald-100 tracking-tighter">Best Price</span>
                                        <span className="bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase px-2 py-0.5 rounded border border-indigo-100 tracking-tighter">Live Rate</span>
                                    </div>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mb-0.5">Approx. Starts From</p>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-xs font-bold text-slate-500">₹</span>
                                            <span className="text-xl font-black text-indigo-600">{(hotel.finalPrice || hotel.Price?.OfferedPrice || 0).toLocaleString()}</span>
                                            <span className="text-[10px] text-slate-400 font-medium ml-1">/ Night</span>
                                        </div>
                                    </div>
                                    <button 
                                        className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100/50 transform active:scale-95"
                                    >
                                        {tboLoading && activeTboHotel?.hotelId === hotel.hotelId ? <RefreshCw size={12} className="animate-spin" /> : <>View Rates <ArrowRight size={12} /></>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {tboHotels.length === 0 && !tboLoading && (
                        <div className="md:col-span-2 py-20 text-center animate-in fade-in zoom-in-95">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search size={32} className="text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-1">No live hotels found</h3>
                            <p className="text-xs text-slate-400 max-w-[280px] mx-auto mb-6">Try searching for a different destination or adjusting your dates.</p>
                            <button 
                                onClick={() => setTboCityId('')} 
                                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg active:scale-95"
                            >
                                Reset Search
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Loading State */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                    <Loader2 size={32} className="animate-spin mb-4 text-brand-600" />
                    <p className="text-sm font-medium">Loading inventory...</p>
                </div>
            ) : (
                <>
                    {/* Inventory List Grid */}
                    <div className="grid grid-cols-1 gap-3">
                        {filteredItems.map(item => (
                            <InventoryItemRow 
                                key={item.id}
                                item={item}
                                type={type}
                                onAdd={handleAddItem}
                                isAdded={currentServices.some((s: any) => s.inventory_id === item.id)}
                                defaultNights={defaultNights}
                                defaultPax={paxCount}
                                getCityName={getCityName}
                            />
                        ))}
                    </div>
                    
                    {filteredItems.length === 0 && !showCustomForm && !isTboMode && (
                        <div className="text-center py-16 animate-in fade-in slide-in-from-bottom-4">
                            <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                                <Search size={36} className="text-slate-300" />
                            </div>
                            <h3 className="text-slate-900 font-extrabold text-xl mb-2">No local inventory found</h3>
                            <p className="text-slate-500 text-sm mb-8 max-w-xs mx-auto font-medium">We couldn't find any {type.toLowerCase()}s in your local catalog for this destination.</p>
                            <div className="flex flex-col sm:flex-row justify-center gap-3">
                                {type === 'HOTEL' && (
                                    <button 
                                        onClick={() => setIsTboMode(true)}
                                        className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-2"
                                    >
                                        <ShieldCheck size={16} strokeWidth={3} /> Live TBO Search
                                    </button>
                                )}
                                <button 
                                    onClick={() => setShowCustomForm(true)}
                                    className="px-8 py-3 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:border-slate-300 hover:bg-slate-50 transition-all active:scale-95"
                                >
                                    Add Custom {type === 'HOTEL' ? 'Hotel' : 'Service'}
                                </button>
                            </div>
                            {type === 'HOTEL' && (
                                <p className="mt-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Recommended: Use TBO for live rates & availability</p>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
      </div>
    </div>
  );
};
