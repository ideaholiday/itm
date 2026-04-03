
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { inventoryService } from '../../services/inventoryService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { useAuth } from '../../context/AuthContext';
import { useClientBranding } from '../../hooks/useClientBranding';
import { OperatorInventoryItem, Destination, Quote, Booking, UserRole } from '../../types';
import { generateHotelVoucherPDF } from '../../utils/pdfGenerator';
import { 
    Search, MapPin, Calendar, Star, 
    CheckCircle, Hotel, DollarSign, 
    Loader2, BedDouble, X, Minus, Plus, Building2, 
    Download, FileText, ShieldCheck, History, List, User, Globe, Bell, Utensils, Info, Filter
} from 'lucide-react';

// --- TYPES ---
interface GuestConfig {
    rooms: number;
    adults: number;
    children: number;
    infants: number;
    childAges: number[];
}

interface PendingSelection {
    hotel: OperatorInventoryItem;
    action: 'HOLD' | 'BOOK';
}

// Helper interface for grouped display
interface GroupedHotel {
    id: string; // Use the ID of the first item as group ID
    name: string;
    destinationId: string;
    category: string;
    imageUrl?: string;
    operatorName?: string;
    operatorId?: string; // Track supplier ID
    variants: OperatorInventoryItem[]; // All room/meal options
    lowestPrice: number; // Calculated selling price
    currency: string;
}

export const AgentHotels: React.FC = () => {
  const { user } = useAuth();
  const { primaryColor } = useClientBranding(); 
  const navigate = useNavigate();
  
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [rawHotels, setRawHotels] = useState<OperatorInventoryItem[]>([]); // All rates flat list
  const [loading, setLoading] = useState(true);
  
  // Search State
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [checkIn, setCheckIn] = useState(new Date().toISOString().split('T')[0]);
  const [checkOut, setCheckOut] = useState(() => {
      const tmrw = new Date();
      tmrw.setDate(tmrw.getDate() + 1);
      return tmrw.toISOString().split('T')[0];
  });
  const [guests, setGuests] = useState<GuestConfig>({ rooms: 1, adults: 2, children: 0, infants: 0, childAges: [] });
  
  // UI Toggles
  const [activeTab, setActiveTab] = useState<'SEARCH' | 'HISTORY'>('SEARCH');
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  
  // Booking Logic State
  const [selectedHotelGroup, setSelectedHotelGroup] = useState<GroupedHotel | null>(null); // For Room Modal
  const [roomSearchQuery, setRoomSearchQuery] = useState(''); // NEW: Room Filter
  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null); // For Confirmation Modal
  const [guestName, setGuestName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  
  // History State
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // --- DATA LOADING ---
  useEffect(() => {
    const load = async () => {
        setLoading(true);
        try {
            const [dests, operatorItems, adminHotels] = await Promise.all([
                adminService.getDestinations(),
                inventoryService.getApprovedItems(),
                adminService.getHotels()
            ]);

            // 1. Operator Inventory Items (Type HOTEL)
            const opHotels = operatorItems.filter(i => i.type === 'HOTEL');
            
            // 2. Admin/Supplier Managed Hotels (Hotels Collection)
            const mappedAdminHotels = adminHotels
                .filter(h => h.isActive)
                .map(h => ({
                    id: h.id,
                    productId: h.productId || h.id,
                    version: h.version || 1,
                    isCurrent: true,
                    operatorId: h.operatorId || 'admin',
                    operatorName: h.operatorName || 'System',
                    type: 'HOTEL' as const,
                    name: h.name,
                    destinationId: h.destinationId,
                    description: h.description || '',
                    currency: h.currency,
                    costPrice: h.costPrice,
                    status: h.status || 'APPROVED',
                    createdAt: h.createdAt || new Date().toISOString(),
                    isActive: h.isActive,
                    roomType: h.roomType,
                    mealPlan: h.mealPlan,
                    category: h.category,
                    imageUrl: h.imageUrl
                } as OperatorInventoryItem));

            setDestinations(dests.filter(d => d.isActive));
            setRawHotels([...opHotels, ...mappedAdminHotels]);
        } catch (e) {
            console.error("Failed to load hotel inventory", e);
        } finally {
            setLoading(false);
        }
    };
    load();
  }, []);

  // Load History
  useEffect(() => {
      if (activeTab === 'HISTORY' && user) {
          loadHistory();
      }
  }, [activeTab, user]);

  const loadHistory = async () => {
      if (!user) return;
      setHistoryLoading(true);
      try {
          const all = await bookingService.getBookingsForAgent(user.id);
          const hotelBookings = all.filter(b => b.itinerary.some(day => day.services?.some(s => s.type === 'HOTEL')));
          hotelBookings.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setMyBookings(hotelBookings);
      } catch (e) { console.error(e); } finally { setHistoryLoading(false); }
  };

  // --- CALCULATION LOGIC ---
  const calculateNights = (): number => {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
  };

  const calculatePricing = (hotel: OperatorInventoryItem) => {
      const nights = calculateNights();
      const rooms = guests.rooms;
      const baseRate = hotel.costPrice || 0;
      const totalNetCost = baseRate * rooms * nights; 
      
      const agentMarkupPercent = user?.agentBranding?.defaultMarkup || 10;
      const agentMarkupValue = totalNetCost * (agentMarkupPercent / 100);
      return { 
          nights, 
          rooms, 
          baseRate, 
          totalNetCost, 
          sellingPrice: totalNetCost + agentMarkupValue, 
          currency: hotel.currency || 'INR' 
      };
  };

  // --- GROUPING LOGIC ---
  const groupedHotels = useMemo(() => {
      const groups: Record<string, GroupedHotel> = {};
      
      // Filter raw list first
      let filtered = rawHotels;
      if (selectedDestination) {
          filtered = filtered.filter(h => h.destinationId === selectedDestination.id);
      } else if (locationQuery) {
          const q = locationQuery.toLowerCase();
          filtered = filtered.filter(h => 
              h.name.toLowerCase().includes(q) || 
              (h.description || '').toLowerCase().includes(q)
          );
      }

      // Group by Name + Destination (Composite Key to avoid cross-city name collision)
      filtered.forEach(item => {
          const key = `${item.name}|${item.destinationId}`;
          const price = calculatePricing(item).sellingPrice;

          if (!groups[key]) {
              groups[key] = {
                  id: item.id,
                  name: item.name,
                  destinationId: item.destinationId,
                  category: item.category || 'Standard',
                  imageUrl: item.imageUrl,
                  operatorName: item.operatorName,
                  operatorId: item.operatorId,
                  variants: [],
                  lowestPrice: Infinity,
                  currency: item.currency || 'INR'
              };
          }

          groups[key].variants.push(item);
          if (price < groups[key].lowestPrice) {
              groups[key].lowestPrice = price;
          }
      });

      return Object.values(groups);
  }, [rawHotels, selectedDestination, locationQuery, guests, checkIn, checkOut]);

  // --- HANDLERS ---

  const handleGuestChange = (field: keyof GuestConfig, delta: number) => {
      setGuests(prev => {
          const newVal = (prev[field] as number) + delta;
          if (newVal < 0) return prev;
          let newAges = [...prev.childAges];
          if (field === 'children') { if (delta > 0) newAges.push(5); else newAges.pop(); }
          return { ...prev, [field]: newVal, childAges: newAges };
      });
  };

  const handleSelectDestination = (dest: Destination) => {
      setSelectedDestination(dest);
      setLocationQuery(`${dest.name}, ${dest.country}`);
      setShowLocationPopup(false);
  };
  
  const handleSearchClick = () => {
      setShowLocationPopup(false);
      setShowGuestPopup(false);
  };

  const openRoomSelection = (group: GroupedHotel) => {
      setRoomSearchQuery(''); // Reset filter
      setSelectedHotelGroup(group);
  };

  const initiateBooking = (hotel: OperatorInventoryItem, action: 'HOLD' | 'BOOK') => {
      setSelectedHotelGroup(null); // Close room selection modal
      setPendingSelection({ hotel, action });
      setGuestName('');
  };

  const finalizeBooking = async () => {
      if (!user || !pendingSelection || !guestName) return;
      setIsProcessing(true);
      const { hotel, action } = pendingSelection;
      try {
          const pricing = calculatePricing(hotel);
          const refNo = `HTL-${Date.now().toString().slice(-6)}`;
          const itineraryItem = {
              day: 1, title: `Check-in at ${hotel.name}`, description: `Stay for ${pricing.nights} Nights.`, cityId: hotel.destinationId,
              services: [{ id: `svc_${Date.now()}`, type: 'HOTEL', name: hotel.name, cost: pricing.totalNetCost, price: pricing.sellingPrice, currency: pricing.currency, quantity: pricing.rooms, duration_nights: pricing.nights, inventory_id: hotel.id, meta: { roomType: hotel.roomType, mealPlan: hotel.mealPlan, imageUrl: hotel.imageUrl, guests: guests } }]
          };
          
          // Determine status and note
          const initialStatus = action === 'HOLD' ? 'ON_HOLD' : 'REQUESTED';
          const publicNote = action === 'HOLD' ? `Booking Held for 48 Hours. Ref: ${refNo}.` : `Instant Booking Request.`;

          const quoteData: Quote = {
              id: `htl_bk_${Date.now()}`, 
              uniqueRefNo: refNo, 
              version: 1, 
              isLocked: true, 
              destination: selectedDestination?.name || locationQuery || 'Hotel Booking', 
              travelDate: checkIn, 
              paxCount: guests.adults + guests.children, 
              leadGuestName: guestName, 
              serviceDetails: `${hotel.name} - ${pricing.nights} Nights`,
              itinerary: [itineraryItem] as any, 
              currency: pricing.currency, 
              price: pricing.totalNetCost, 
              cost: pricing.totalNetCost, // Raw Cost for B2B
              sellingPrice: pricing.sellingPrice, 
              agentId: user.id, 
              agentName: user.name, 
              
              // Map Inventory Owner for Notification Logic
              operatorId: hotel.operatorId || 'admin', 
              operatorName: hotel.operatorName || 'System',
              operatorStatus: 'ASSIGNED',
              netCostVisibleToOperator: true, // Allow supplier to see cost they provided

              status: 'CONFIRMED', 
              messages: [], 
              createdAt: new Date().toISOString(), 
              updatedAt: new Date().toISOString(),
              publicNote: publicNote
          };
          
          // Create Booking with correct initial status
          let booking = await bookingService.createBookingFromQuote(quoteData, user, undefined, initialStatus as any);
          
          if (action === 'BOOK') {
               await new Promise<void>((resolve, reject) => {
                   paymentService.initiatePayment(booking, 'FULL', primaryColor || '#0ea5e9',
                       async () => {
                           await bookingService.updateBooking({ ...booking, status: 'CONFIRMED', paymentStatus: 'PAID_IN_FULL' });
                           booking = (await bookingService.getBooking(booking.id)) || booking;
                           resolve();
                       },
                       (error) => {
                           if (error === "Payment cancelled by user.") {
                               alert("Payment cancelled. Booking created as pending.");
                               navigate(`/booking/${booking.id}`);
                               reject(new Error("SILENT_CANCEL")); // Reject to stop further execution but silently
                           } else {
                               reject(new Error("Payment Failed: " + error));
                           }
                       },
                       pricing.sellingPrice
                   );
               });
          }
          setConfirmedBooking(booking);
          setPendingSelection(null); 
      } catch (e: any) {
          if (e.message !== "SILENT_CANCEL") {
              alert("Process failed: " + e.message);
          }
      } finally { 
          setIsProcessing(false); 
      }
  };

  const handleDownloadVoucher = (bookingData?: Booking) => {
      const target = bookingData || confirmedBooking;
      if (!target || !user) return;
      generateHotelVoucherPDF(target, UserRole.AGENT, user);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 relative font-sans">
        {/* TOP NAVBAR */}
        <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
            <div className="container mx-auto px-4 py-3 flex justify-between items-center">
                 <div className="flex items-center gap-2">
                    <div className="bg-brand-600 p-1.5 rounded-lg text-white shadow-sm">
                        <Globe size={20} />
                    </div>
                    <span className="font-bold text-xl text-slate-800 tracking-tight">Idea Holiday <span className="text-slate-400 text-sm font-normal">Engine</span></span>
                 </div>

                 <div className="flex items-center gap-4">
                     <button className="text-slate-400 hover:text-slate-600 relative">
                         <Bell size={20} />
                         <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                     </button>
                     <button className="flex items-center gap-2 text-slate-600 hover:text-brand-600 font-bold text-sm bg-slate-50 px-3 py-1.5 rounded-lg transition" onClick={() => navigate('/agent/dashboard')}>
                        <List size={16} /> Dashboard
                     </button>
                     <div className="text-right hidden md:block leading-tight">
                         <p className="text-xs font-bold text-slate-900">{user?.name}</p>
                         <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider text-brand-600">AGENT</p>
                     </div>
                 </div>
            </div>

            {/* HEADER AREA */}
            <div className="bg-[#0f172a] py-6 px-4 shadow-lg relative z-20"> 
                <div className="container mx-auto max-w-6xl">
                    
                    {/* TABS */}
                    <div className="flex items-center gap-4 mb-6">
                        <button 
                            onClick={() => setActiveTab('SEARCH')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition ${activeTab === 'SEARCH' ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/50' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}
                        >
                            <Search size={16} /> Find Hotels
                        </button>
                         <button 
                            onClick={() => setActiveTab('HISTORY')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition ${activeTab === 'HISTORY' ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/50' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}
                        >
                            <History size={16} /> Booking History
                        </button>
                    </div>

                    {/* SEARCH INTERFACE */}
                    {activeTab === 'SEARCH' ? (
                        <div className="bg-white rounded-lg p-1 flex flex-col md:flex-row shadow-2xl items-center divide-y md:divide-y-0 md:divide-x divide-slate-100 animate-in fade-in slide-in-from-bottom-2">
                            
                            {/* Destination */}
                            <div className="flex-1 relative w-full md:w-auto p-2">
                                <div className="flex items-center px-2 cursor-pointer hover:bg-slate-50 rounded transition" onClick={() => { setShowLocationPopup(!showLocationPopup); setShowGuestPopup(false); }}>
                                    <div className="flex-1">
                                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Destination</p>
                                         <div className="font-bold text-slate-800 text-sm truncate flex items-center justify-between h-6">
                                            {locationQuery || <span className="text-slate-400">Select City or Hotel</span>}
                                            {locationQuery && <X size={14} className="text-slate-400 hover:text-red-500" onClick={(e) => { e.stopPropagation(); setLocationQuery(''); setSelectedDestination(null); }} />}
                                         </div>
                                    </div>
                                </div>
                                {showLocationPopup && (
                                    <div className="absolute top-full left-0 mt-2 w-full md:w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95">
                                        <div className="p-2 bg-slate-50 border-b border-slate-100"><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={16}/><input autoFocus type="text" className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white" placeholder="Type city..." value={locationQuery} onChange={(e) => setLocationQuery(e.target.value)}/></div></div>
                                        <div className="max-h-60 overflow-y-auto">
                                            {destinations.filter(d => d.name.toLowerCase().includes(locationQuery.toLowerCase()) || d.country.toLowerCase().includes(locationQuery.toLowerCase())).map(d => (
                                                <div key={d.id} onClick={() => handleSelectDestination(d)} className="px-4 py-3 hover:bg-brand-50 cursor-pointer flex items-center gap-3 border-b border-slate-50 last:border-0 group">
                                                    <div className="bg-slate-100 p-1.5 rounded-full text-slate-400 group-hover:bg-brand-100 group-hover:text-brand-600"><MapPin size={14}/></div>
                                                    <div><p className="text-sm font-bold text-slate-800 group-hover:text-brand-700">{d.name}</p><p className="text-xs text-slate-500">{d.country}</p></div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Dates */}
                            <div className="flex-none w-full md:w-auto flex p-2 gap-2">
                                <div className="px-2 hover:bg-slate-50 rounded transition">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Check In</p>
                                    <input type="date" min={new Date().toISOString().split('T')[0]} className="font-bold text-slate-800 text-sm outline-none bg-transparent w-32 cursor-pointer h-6" value={checkIn} onChange={e => setCheckIn(e.target.value)} />
                                </div>
                                <div className="px-2 border-l border-slate-100 hover:bg-slate-50 rounded transition">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Check Out</p>
                                    <input type="date" min={checkIn} className="font-bold text-slate-800 text-sm outline-none bg-transparent w-32 cursor-pointer h-6" value={checkOut} onChange={e => setCheckOut(e.target.value)} />
                                </div>
                            </div>

                            {/* Guests */}
                            <div className="flex-none w-full md:w-auto p-2 relative">
                                 <div className="px-4 cursor-pointer hover:bg-slate-50 rounded transition" onClick={() => { setShowGuestPopup(!showGuestPopup); setShowLocationPopup(false); }}>
                                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Guests</p>
                                     <p className="font-bold text-slate-800 text-sm truncate h-6 flex items-center">
                                         {guests.adults} Adults, {guests.children} Child, {guests.rooms} Room
                                     </p>
                                 </div>
                                 {showGuestPopup && (
                                    <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4 animate-in fade-in zoom-in-95">
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center"><div><p className="font-bold text-sm text-slate-800">Rooms</p></div><div className="flex items-center gap-3"><button onClick={() => handleGuestChange('rooms', -1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Minus size={14}/></button><span className="font-mono font-bold w-4 text-center">{guests.rooms}</span><button onClick={() => handleGuestChange('rooms', 1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Plus size={14}/></button></div></div>
                                            <div className="flex justify-between items-center"><div><p className="font-bold text-sm text-slate-800">Adults</p></div><div className="flex items-center gap-3"><button onClick={() => handleGuestChange('adults', -1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Minus size={14}/></button><span className="font-mono font-bold w-4 text-center">{guests.adults}</span><button onClick={() => handleGuestChange('adults', 1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Plus size={14}/></button></div></div>
                                            <div className="flex justify-between items-center"><div><p className="font-bold text-sm text-slate-800">Children</p></div><div className="flex items-center gap-3"><button onClick={() => handleGuestChange('children', -1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Minus size={14}/></button><span className="font-mono font-bold w-4 text-center">{guests.children}</span><button onClick={() => handleGuestChange('children', 1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"><Plus size={14}/></button></div></div>
                                        </div>
                                        <button onClick={() => setShowGuestPopup(false)} className="w-full mt-4 bg-brand-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-brand-700 transition">Done</button>
                                    </div>
                                )}
                            </div>

                            {/* Search Button */}
                            <div className="p-2 h-full">
                                <button onClick={handleSearchClick} className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white rounded-md px-6 py-3 h-full font-bold transition shadow-sm w-full md:w-auto flex items-center justify-center gap-2">
                                    <Search size={20} /> Search
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-white pb-2 animate-in fade-in">
                             <h2 className="text-2xl font-bold">My Hotel Bookings</h2>
                             <p className="text-slate-400 text-sm">Track your hotel reservations, vouchers, and hold status.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* RESULTS AREA */}
        <div className="container mx-auto px-4 py-8 max-w-6xl">
            {activeTab === 'SEARCH' && (
                <>
                {loading ? <div className="flex flex-col items-center justify-center py-20"><Loader2 size={40} className="animate-spin text-brand-600 mb-4" /><p className="text-slate-500">Finding best rates...</p></div> : 
                groupedHotels.length === 0 ? <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-300">No hotels found.</div> : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {groupedHotels.map(group => {
                            const pricing = { nights: calculateNights(), sellingPrice: group.lowestPrice, currency: group.currency };
                            return (
                                <div 
                                    key={group.id} 
                                    className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300 group flex flex-col h-full cursor-pointer"
                                    onClick={() => openRoomSelection(group)}
                                >
                                    {/* IMAGE AREA */}
                                    <div className="h-56 relative bg-slate-100 overflow-hidden">
                                        {group.imageUrl ? (
                                            <img src={group.imageUrl} alt={group.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                <Hotel size={48} strokeWidth={1} />
                                            </div>
                                        )}
                                        
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60"></div>

                                        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2 py-1 rounded shadow-sm flex items-center gap-1 text-slate-800 border border-white/50">
                                            <Star size={12} className="text-yellow-500 fill-yellow-500" />
                                            <span className="text-xs font-bold">{group.category}</span>
                                        </div>

                                        {group.operatorName && group.operatorName !== 'System' && (
                                            <div className="absolute top-3 right-3 bg-[#8b5cf6] text-white px-3 py-1 rounded text-[10px] font-bold shadow-md uppercase tracking-wide flex items-center gap-1">
                                                <Building2 size={10} /> {group.operatorName} Direct
                                            </div>
                                        )}
                                    </div>

                                    {/* CONTENT AREA */}
                                    <div className="p-5 flex flex-col flex-1">
                                        <h3 className="font-bold text-slate-900 text-lg mb-2 line-clamp-1 group-hover:text-brand-600 transition-colors" title={group.name}>
                                            {group.name}
                                        </h3>
                                        
                                        <div className="mt-auto pt-4 border-t border-slate-100">
                                            <div className="flex justify-between items-end">
                                                <div>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Starts From ({pricing.nights} Nights)</p>
                                                    <p className="text-2xl font-extrabold text-[#0ea5e9] tracking-tight">
                                                        {pricing.currency} {pricing.sellingPrice.toLocaleString()}
                                                    </p>
                                                </div>
                                                <button className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-bold group-hover:bg-brand-50 group-hover:text-brand-600 transition">
                                                    View Rates
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                </>
            )}

            {activeTab === 'HISTORY' && (
                <div className="space-y-6">
                    {historyLoading ? (
                        <div className="text-center py-20"><Loader2 className="animate-spin inline-block text-brand-600 mb-2"/> Loading booking history...</div>
                    ) : myBookings.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-200">No Booking History Found</div>
                    ) : (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-xs">
                                    <tr>
                                        <th className="px-6 py-4 font-semibold">Ref No</th>
                                        <th className="px-6 py-4 font-semibold">Hotel & Location</th>
                                        <th className="px-6 py-4 font-semibold">Dates</th>
                                        <th className="px-6 py-4 font-semibold">Guest</th>
                                        <th className="px-6 py-4 font-semibold">Status</th>
                                        <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {myBookings.map(b => {
                                        const hotelService = b.itinerary?.flatMap(day => day.services).find(s => s.type === 'HOTEL');
                                        const hotelName = hotelService?.name || b.serviceDetails || 'Hotel Booking';
                                        
                                        return (
                                        <tr key={b.id} className="hover:bg-slate-50 transition">
                                            <td className="px-6 py-4">
                                                <div className="font-mono font-medium text-brand-600">{b.uniqueRefNo}</div>
                                                <div className="text-xs text-slate-400 mt-1">{new Date(b.createdAt).toLocaleDateString()}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-slate-900">{hotelName}</div>
                                                <div className="text-xs text-slate-500 flex items-center gap-1 mt-1"><MapPin size={10} /> {b.destination}</div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">
                                                <div className="flex items-center gap-2">
                                                    <Calendar size={14} className="text-slate-400" /> 
                                                    <span>{new Date(b.travelDate).toLocaleDateString()}</span>
                                                </div>
                                                <div className="text-xs text-slate-400 mt-1">{hotelService?.duration_nights || 1} Nights</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 font-medium text-slate-800">
                                                    <User size={14} className="text-slate-400" /> 
                                                    {b.travelers?.[0] ? `${b.travelers[0].firstName} ${b.travelers[0].lastName}` : 'Guest'}
                                                </div>
                                                <div className="text-xs text-slate-500 pl-5">{b.paxCount} Pax</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                                                    b.status === 'CONFIRMED' ? 'bg-green-100 text-green-700 border border-green-200' : 
                                                    b.status.includes('CANCEL') ? 'bg-red-100 text-red-700 border border-red-200' :
                                                    'bg-slate-100 text-slate-600 border border-slate-200'
                                                }`}>
                                                    {b.status === 'CONFIRMED' && <CheckCircle size={10} />}
                                                    {b.status.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => navigate(`/booking/${b.id}`)} className="p-2 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded transition" title="View Details"><FileText size={16} /></button>
                                                    {b.status === 'CONFIRMED' && (
                                                        <button onClick={() => handleDownloadVoucher(b)} className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded transition" title="Download Voucher"><Download size={16} /></button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* --- ROOM SELECTION MODAL --- */}
        {selectedHotelGroup && (
             <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
                    <div className="p-6 bg-white border-b border-slate-100 flex justify-between items-start sticky top-0 z-10">
                        <div className="flex items-center gap-4">
                            {selectedHotelGroup.imageUrl && (
                                <img src={selectedHotelGroup.imageUrl} alt="" className="w-16 h-16 rounded-lg object-cover bg-slate-100" />
                            )}
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">{selectedHotelGroup.name}</h2>
                                <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                                    <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-bold text-slate-700">{selectedHotelGroup.category}</span>
                                    <span>•</span>
                                    <span>{selectedDestination?.name || 'City Hotel'}</span>
                                    {selectedHotelGroup.operatorName && (
                                        <span className="text-purple-600 font-medium text-xs bg-purple-50 px-2 py-0.5 rounded">
                                            Sold by {selectedHotelGroup.operatorName}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setSelectedHotelGroup(null)} className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-50 rounded-full transition"><X size={24}/></button>
                    </div>
                    
                    {/* Room Search / Filter */}
                    <div className="bg-slate-50 px-6 py-3 border-b border-slate-100">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                            <input 
                                type="text" 
                                placeholder="Search room type (e.g. Deluxe, Suite)..." 
                                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                value={roomSearchQuery}
                                onChange={(e) => setRoomSearchQuery(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <BedDouble size={18} className="text-brand-600" /> Available Rooms
                        </h3>
                        <div className="space-y-3">
                            {selectedHotelGroup.variants
                                .filter(v => 
                                    v.roomType?.toLowerCase().includes(roomSearchQuery.toLowerCase()) || 
                                    v.mealPlan?.toLowerCase().includes(roomSearchQuery.toLowerCase())
                                )
                                .map(variant => {
                                const price = calculatePricing(variant);
                                return (
                                    <div key={variant.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 hover:border-brand-300 transition">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h4 className="font-bold text-slate-900 text-lg">{variant.roomType || 'Standard Room'}</h4>
                                                <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded text-xs font-bold border border-orange-100 flex items-center gap-1">
                                                    <Utensils size={10} /> {variant.mealPlan || 'RO'}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-500 line-clamp-1">{variant.description || 'Comfortable room with standard amenities.'}</p>
                                            <div className="flex gap-4 mt-3 text-xs text-slate-400">
                                                <span className="flex items-center gap-1"><Info size={12}/> Instant Confirmation</span>
                                                <span className="flex items-center gap-1"><CheckCircle size={12} className="text-green-500"/> Free Cancellation</span>
                                            </div>
                                        </div>

                                        <div className="text-right min-w-[150px]">
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Total for {price.nights} Nights</p>
                                            <p className="text-2xl font-extrabold text-[#0ea5e9] tracking-tight">
                                                {price.currency} {price.sellingPrice.toLocaleString()}
                                            </p>
                                            <p className="text-[10px] text-slate-400 mt-1">Incl. Taxes & Fees</p>
                                        </div>

                                        <div className="flex flex-col gap-2 w-full md:w-auto">
                                            <button 
                                                onClick={() => initiateBooking(variant, 'BOOK')}
                                                className="px-6 py-2.5 bg-[#0ea5e9] text-white rounded-lg font-bold text-sm hover:bg-[#0284c7] transition shadow-sm w-full md:w-32"
                                            >
                                                Book Now
                                            </button>
                                            <button 
                                                onClick={() => initiateBooking(variant, 'HOLD')}
                                                className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-bold text-sm hover:bg-slate-50 transition w-full md:w-32"
                                            >
                                                Hold
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                            {selectedHotelGroup.variants.filter(v => 
                                v.roomType?.toLowerCase().includes(roomSearchQuery.toLowerCase()) || 
                                v.mealPlan?.toLowerCase().includes(roomSearchQuery.toLowerCase())
                            ).length === 0 && (
                                <div className="text-center py-8 text-slate-400 text-sm">
                                    No rooms found matching "{roomSearchQuery}".
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* CONFIRMATION MODAL */}
        {pendingSelection && (
             <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
                    <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                        <h3 className="font-bold text-slate-900 text-lg">Confirm Booking</h3>
                        <button onClick={() => setPendingSelection(null)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
                    </div>
                    <div className="p-6">
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm mb-6 flex gap-4 items-start">
                             <Hotel size={24} className="text-brand-600 mt-1" />
                             <div>
                                 <h4 className="font-bold text-slate-900 text-lg leading-tight">{pendingSelection.hotel.name}</h4>
                                 <p className="text-sm text-slate-500 mt-1">{pendingSelection.hotel.roomType} • {pendingSelection.hotel.mealPlan}</p>
                             </div>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 ml-1">Lead Guest Name</label>
                                <input 
                                    type="text" 
                                    autoFocus 
                                    className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-bold text-slate-900 bg-white shadow-sm" 
                                    placeholder="e.g. Mr. John Doe" 
                                    value={guestName} 
                                    onChange={(e) => setGuestName(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                        <button onClick={() => setPendingSelection(null)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-200 rounded-xl text-sm font-bold transition">Cancel</button>
                        <button onClick={finalizeBooking} disabled={!guestName || isProcessing} className="px-8 py-2.5 bg-[#0ea5e9] text-white rounded-xl text-sm font-bold hover:bg-[#0284c7] transition flex items-center gap-2 disabled:opacity-70 shadow-lg">
                            {isProcessing ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                            Confirm & {pendingSelection.action === 'HOLD' ? 'Hold' : 'Pay'}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* SUCCESS MODAL */}
        {confirmedBooking && (
            <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in zoom-in-95">
                <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden relative">
                    <div className="bg-slate-900 text-white p-8 relative overflow-hidden text-center">
                        <div className="mx-auto w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg border-4 border-slate-800 mb-4 animate-in zoom-in duration-300">
                            <CheckCircle size={32} strokeWidth={3} />
                        </div>
                        <h2 className="text-2xl font-bold">Booking Successful!</h2>
                        <p className="text-slate-400 text-sm mt-2">Your reservation has been secured.</p>
                    </div>
                    <div className="p-8 bg-white space-y-4">
                        <button onClick={() => handleDownloadVoucher()} className="w-full py-4 bg-[#0ea5e9] text-white rounded-xl font-bold hover:bg-[#0284c7] transition flex items-center justify-center gap-2 shadow-lg shadow-brand-200 text-lg">
                            <Download size={20} /> Download Official Voucher
                        </button>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => navigate(`/booking/${confirmedBooking.id}`)} className="w-full py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition flex items-center justify-center gap-2"><FileText size={18} /> View Details</button>
                            <button onClick={() => { setConfirmedBooking(null); navigate('/agent/dashboard'); }} className="w-full py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};
