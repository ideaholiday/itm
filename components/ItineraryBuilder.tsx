
import React, { useState, useEffect } from 'react';
import { ItineraryItem, ItineraryService } from '../types';
import { adminService } from '../services/adminService';
import { currencyService } from '../services/currencyService';
import { calculatePriceFromNet } from '../utils/pricingEngine';
import { InventoryModal } from './builder/InventoryModal';
import { Save, Plus, Trash2, MapPin, Hotel, Camera, Car, X, Info, Settings, ToggleLeft, ToggleRight, User, Copy, ArrowUp, ArrowDown, GripVertical, Calendar, Image as ImageIcon, ShieldCheck, ArrowRight, Star, Bed, Utensils, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Props {
  initialItinerary: ItineraryItem[];
  destination: string;
  pax: number;
  startDate?: string;
  onSave: (itinerary: ItineraryItem[], financials?: { net: number, selling: number, currency: string }) => void;
  onCancel: () => void;
}

export const ItineraryBuilder: React.FC<Props> = ({ initialItinerary, destination, pax, startDate, onSave, onCancel }) => {
  const { user } = useAuth();
  // We keep pax as a prop or calculate it
  // adults and children are not directly in props anymore if we use pax, 
  // but InventoryModal might still need them.
  // Actually, ItineraryBuilder props were adults, children, childAges. 
  // Let's keep them and just add startDate.
  const [itinerary, setItinerary] = useState<ItineraryItem[]>(JSON.parse(JSON.stringify(initialItinerary)));
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'HOTEL' | 'ACTIVITY' | 'TRANSFER'>('HOTEL');
  const [financials, setFinancials] = useState({ net: 0, selling: 0, currency: 'INR' });
  
  // Drag and Drop State
  const [draggedDayIndex, setDraggedDayIndex] = useState<number | null>(null);
  
  // Pricing Controls - Initialize with user default if available, else 10
  const [markupPercent, setMarkupPercent] = useState<number>(user?.agentBranding?.defaultMarkup ?? 10);
  const [enableMarkup, setEnableMarkup] = useState<boolean>(true);

  // Recalculate price whenever itinerary changes or markup settings change
  useEffect(() => {
    let totalNet = 0;
    const rules = adminService.getPricingRuleSync();
    
    itinerary.forEach(day => {
        day.services?.forEach(svc => {
            const cost = Number(svc.cost) || 0;
            const currency = svc.currency || 'INR';
            const nights = Number(svc.duration_nights) || 1;

            // For hotels, quantity is rooms. For others, it's pax/item based.
            let qty = svc.type === 'HOTEL' ? (Number(svc.number_of_rooms) || 1) : (Number(svc.quantity) || 1);

            if (svc.type === 'HOTEL' && svc.meta?.costType === 'Per Person') {
                qty = pax; // Use the main itinerary pax count for 'Per Person' hotels
            }

            // Standardize to INR for calculation
            // For hotels, cost is per room per night. For others, nights is usually 1.
            totalNet += currencyService.convert(cost * qty * nights, currency, 'INR');
        });
    });

    const effectiveMarkup = enableMarkup ? markupPercent : 0;

    const calc = calculatePriceFromNet(totalNet, rules, pax, effectiveMarkup);
    setFinancials({
        net: calc.platformNetCost,
        selling: calc.finalPrice,
        currency: 'INR'
    });
  }, [itinerary, pax, markupPercent, enableMarkup]);

  // --- SERVICE ACTIONS ---

  const recalculateAllHotelNights = (items: ItineraryItem[]) => {
    // Collect all hotel placements
    const hotelPlacements: { dayIndex: number, serviceId: string }[] = [];
    items.forEach((day, dIdx) => {
        day.services?.forEach(svc => {
            if (svc.type === 'HOTEL') {
                hotelPlacements.push({ dayIndex: dIdx, serviceId: svc.id });
            }
        });
    });

    // Sort by day index
    hotelPlacements.sort((a, b) => a.dayIndex - b.dayIndex);

    // Update nights
    hotelPlacements.forEach((placement, idx) => {
        const nextPlacement = hotelPlacements[idx + 1];
        const day = items[placement.dayIndex];
        const service = day.services?.find(s => s.id === placement.serviceId);
        
        if (service) {
            if (nextPlacement) {
                // Nights = difference in days
                service.duration_nights = nextPlacement.dayIndex - placement.dayIndex;
            } else {
                // Last hotel: nights = until end of city or end of itinerary
                // For now, we'll keep its existing value or use a default
                // Better: Check city sequence
                let count = 1;
                for (let i = placement.dayIndex + 1; i < items.length; i++) {
                    if (items[i].cityId === day.cityId) count++;
                    else break;
                }
                // nights = days in city - 1 (departure/move day)
                service.duration_nights = count > 1 ? count - 1 : 1; 
            }
        }
    });

    return items;
  };

  const handleAddService = (item: any) => {
      const rawCost = item.estimated_cost || item.cost || item.costPrice || item.price || 0;
      
      const newService: ItineraryService = {
          id: item.id || `svc_${Date.now()}`,
          inventory_id: item.inventory_id || item.id, 
          type: item.type,
          name: item.name,
          cost: Number(rawCost),
          price: Number(rawCost), 
          currency: item.currency || 'INR',
          quantity: Number(item.quantity) || 1,
          duration_nights: Number(item.nights) || 1,
          number_of_rooms: Number(item.rooms) || 1,
          meta: item.meta || {}
      };

      let updated = [...itinerary];
      if (!updated[activeDayIndex].services) {
          updated[activeDayIndex].services = [];
      }
      
      // If adding a hotel, remove existing hotels on this day first? 
      // User might want to compare, but usually it's one. Let's just add for now.
      updated[activeDayIndex].services!.push(newService);

      // Trigger automatic nights calculation
      if (item.type === 'HOTEL') {
          updated = recalculateAllHotelNights(updated);
      }

      setItinerary(updated);
  };

  const handleRemoveService = (dayIndex: number, serviceId: string) => {
      let updated = [...itinerary];
      updated[dayIndex].services = updated[dayIndex].services?.filter(s => s.id !== serviceId);
      updated = recalculateAllHotelNights(updated);
      setItinerary(updated);
  };

  const handleMoveService = (dayIndex: number, serviceId: string, direction: 'UP' | 'DOWN') => {
      let updated = [...itinerary];
      const services = updated[dayIndex].services || [];
      const idx = services.findIndex(s => s.id === serviceId);
      
      if (idx === -1) return;
      if (direction === 'UP' && idx === 0) return;
      if (direction === 'DOWN' && idx === services.length - 1) return;
      
      const swapIdx = direction === 'UP' ? idx - 1 : idx + 1;
      [services[idx], services[swapIdx]] = [services[swapIdx], services[idx]];
      
      updated[dayIndex].services = services;
      updated = recalculateAllHotelNights(updated);
      setItinerary(updated);
  };

  // --- DAY ACTIONS ---

  const handleAddDay = () => {
      const newDayNumber = itinerary.length + 1;
      const newDay: ItineraryItem = {
          day: newDayNumber,
          title: `Day ${newDayNumber}`,
          description: 'Day at leisure.',
          services: []
      };
      let updated = [...itinerary, newDay];
      updated = recalculateAllHotelNights(updated);
      setItinerary(updated);
      setActiveDayIndex(itinerary.length); 
  };

  const handleCloneDay = (dayIndex: number, e: React.MouseEvent) => {
      e.stopPropagation(); 
      if (!confirm(`Duplicate Day ${itinerary[dayIndex].day}?`)) return;

      const dayToClone = itinerary[dayIndex];
      const clonedServices = dayToClone.services?.map(s => ({
          ...s,
          id: `svc_clone_${Date.now()}_${Math.random()}` 
      })) || [];

      const newDay: ItineraryItem = {
          ...dayToClone,
          day: itinerary.length + 1,
          title: dayToClone.title + ' (Copy)',
          services: clonedServices
      };

      setItinerary([...itinerary, newDay]);
      setActiveDayIndex(itinerary.length);
  };

  const handleDeleteDay = (index: number, e: React.MouseEvent) => {
      e.stopPropagation();
      if (itinerary.length <= 1) {
          alert("Itinerary must have at least one day.");
          return;
      }
      if (!confirm("Delete this day and all its services?")) return;

      let updated = itinerary.filter((_, i) => i !== index);
      // Reindex days
      updated.forEach((day, i) => { day.day = i + 1; });
      updated = recalculateAllHotelNights(updated);
      
      setItinerary(updated);
      setActiveDayIndex(Math.max(0, index - 1));
  };

  // --- DRAG AND DROP LOGIC (HTML5) ---
  const handleDragStart = (e: React.DragEvent, index: number) => {
      setDraggedDayIndex(index);
      // Effect for drag image (optional, standard browser one is usually fine)
      e.dataTransfer.effectAllowed = 'move';
      // Use setTimeOut to prevent the element from disappearing immediately in some browsers
      setTimeout(() => {
         const el = e.target as HTMLElement;
         el.classList.add('opacity-50'); 
      }, 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
      setDraggedDayIndex(null);
      const el = e.target as HTMLElement;
      el.classList.remove('opacity-50');
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
      e.preventDefault(); // Necessary to allow dropping
      if (draggedDayIndex === null || draggedDayIndex === index) return;
      
      // Perform the swap in real-time for visual feedback
      let updated = [...itinerary];
      const draggedItem = updated[draggedDayIndex];
      updated.splice(draggedDayIndex, 1);
      updated.splice(index, 0, draggedItem);

      // Fix day numbers immediately for UI consistency
      updated.forEach((day, i) => { day.day = i + 1; });
      updated = recalculateAllHotelNights(updated);

      setItinerary(updated);
      setDraggedDayIndex(index); 
      // Keep active index following the dragged item if it was active
      if (activeDayIndex === draggedDayIndex) setActiveDayIndex(index);
      else if (activeDayIndex === index) setActiveDayIndex(draggedDayIndex);
  };

  const handleOpenAdd = (type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER') => {
      setModalType(type);
      setIsModalOpen(true);
  };

  const activeDay = itinerary[activeDayIndex];
  const activeCityId = activeDay?.cityId || '';
  const perPersonPrice = pax > 0 ? Math.round(financials.selling / pax) : 0;

  // Logic: Calculate consecutive days in current city.
  // If sequence ends because itinerary ends -> likely a checkout/departure, subtract 1.
  // If sequence ends because city changes -> likely just a move, use full count.
  const calculateSuggestedNights = () => {
    if (!activeDay || !activeDay.cityId) return 1;
    
    let count = 1;
    let reachedEnd = true;

    for (let i = activeDayIndex + 1; i < itinerary.length; i++) {
        if (itinerary[i].cityId === activeDay.cityId) {
            count++;
        } else {
            reachedEnd = false; // Stopped because of city change, not end of trip
            break;
        }
    }
    
    // Always subtract 1 for the transition/departure day if count > 1
    return count > 1 ? count - 1 : 1;
  };

  const suggestedNights = calculateSuggestedNights();

  return (
    <div className="fixed inset-0 z-50 m-4 flex h-[calc(100vh-32px)] flex-col overflow-hidden rounded-[32px] border border-slate-200/80 bg-slate-50 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.45)] md:m-5">
        
        {/* TOP BAR */}
        <div className="z-10 border-b border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-xl">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 p-3 text-white shadow-lg shadow-brand-200">
                    <Calendar size={20} />
                </div>
                <div>
                    <h2 className="admin-title text-2xl font-extrabold text-slate-900">Itinerary Builder</h2>
                    <p className="text-sm font-medium text-slate-500">{destination} • {pax} Pax</p>
                </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
                
                {/* Pricing Controls */}
                <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 md:flex">
                    <div className="flex items-center gap-2 border-r border-slate-200 pr-3">
                        <span className="text-xs font-bold text-slate-500 uppercase">Markup</span>
                        <button onClick={() => setEnableMarkup(!enableMarkup)} className="text-brand-600 focus:outline-none">
                            {enableMarkup ? <ToggleRight size={24} /> : <ToggleLeft size={24} className="text-slate-400" />}
                        </button>
                    </div>
                    <div className="flex items-center gap-1">
                        <input 
                            type="number" 
                            min="0" 
                            max="100" 
                            value={markupPercent}
                            onChange={(e) => setMarkupPercent(Number(e.target.value))}
                            disabled={!enableMarkup}
                            className="w-12 text-center text-sm font-bold bg-white border border-slate-300 rounded focus:ring-1 focus:ring-brand-500 disabled:opacity-50 disabled:bg-slate-100 outline-none"
                        />
                        <span className="text-xs font-bold text-slate-500">%</span>
                    </div>
                </div>

                <div className="hidden rounded-2xl border border-slate-200 bg-white px-4 py-2 text-right sm:block">
                    <div className="flex items-center justify-end gap-2 text-xs font-bold text-slate-400 uppercase">
                        <span>Total Selling</span>
                    </div>
                    <p className="text-xl font-bold text-slate-900">{financials.currency} {financials.selling.toLocaleString()}</p>
                </div>
                
                {/* Per Person Display */}
                <div className="hidden rounded-2xl border border-slate-200 bg-white px-4 py-2 text-right lg:block">
                    <p className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 justify-end">
                       <User size={10} /> Per Person
                    </p>
                    <p className="text-lg font-bold text-brand-700">{financials.currency} {perPersonPrice.toLocaleString()}</p>
                </div>
                
                <div className="ml-0 flex gap-2 xl:ml-2">
                    <button onClick={onCancel} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-600 transition hover:bg-slate-100">Cancel</button>
                    <button 
                        onClick={() => onSave(itinerary, financials)} 
                        className="flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800"
                    >
                        <Save size={18} /> Save Quote
                    </button>
                </div>
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
            {/* SIDEBAR: DAYS LIST (DRAGGABLE) */}
            <div className="flex w-80 flex-col border-r border-slate-200 bg-white/95">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 p-4">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Itinerary Days</span>
                    <button 
                        onClick={handleAddDay} 
                        className="flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-brand-300 hover:text-brand-600"
                    >
                        <Plus size={12}/> Add Day
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {itinerary.map((day, idx) => (
                        <div 
                            key={idx} // Using index as key is acceptable for reorderable lists if items are transient
                            draggable
                            onDragStart={(e) => handleDragStart(e, idx)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => handleDragOver(e, idx)}
                            onClick={() => setActiveDayIndex(idx)}
                            className={`relative cursor-pointer border-b border-slate-100 p-4 transition-colors group ${
                                activeDayIndex === idx ? 'bg-blue-50/80 border-l-4 border-l-brand-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                            } ${draggedDayIndex === idx ? 'opacity-50 bg-slate-100' : ''}`}
                        >
                            <div className="flex justify-between items-center mb-1">
                                <div className="flex items-center gap-2">
                                    <GripVertical size={14} className="text-slate-300 cursor-grab active:cursor-grabbing" />
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${activeDayIndex === idx ? 'bg-brand-200 text-brand-800' : 'bg-slate-100 text-slate-500'}`}>
                                        Day {day.day}
                                    </span>
                                </div>
                                
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => handleCloneDay(idx, e)} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-white rounded" title="Duplicate"><Copy size={12}/></button>
                                    <button onClick={(e) => handleDeleteDay(idx, e)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-white rounded" title="Delete"><Trash2 size={12}/></button>
                                </div>
                            </div>
                            
                            <h4 className={`truncate pl-5 text-sm font-bold ${activeDayIndex === idx ? 'text-brand-900' : 'text-slate-700'}`}>{day.title}</h4>
                            <div className="flex justify-between items-end mt-2 pl-5">
                                <p className="text-[10px] text-slate-400">{day.services?.length || 0} Services</p>
                                {day.cityId && <MapPin size={12} className="text-slate-300"/>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* MAIN CONTENT: DAY EDITOR */}
            <div className="flex-1 overflow-y-auto bg-slate-50/70 p-8">
                {activeDay ? (
                    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-right-2 duration-300">
                        
                        {/* Day Header Config */}
                        <div className="admin-panel mb-6 rounded-[28px] p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Day Title</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-transparent py-2 text-lg font-bold outline-none transition-colors border-b-2 border-slate-200 focus:border-brand-500"
                                        value={activeDay.title}
                                        onChange={(e) => {
                                            const updated = [...itinerary];
                                            updated[activeDayIndex].title = e.target.value;
                                            setItinerary(updated);
                                        }}
                                        placeholder="e.g. Arrival in Dubai"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">City Context</label>
                                    {activeDay.cityId ? (
                                       <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                                           <MapPin size={16} className="text-brand-500" />
                                           <strong>{adminService.getDestinationsSync().find(d => d.id === activeDay.cityId)?.name || 'Unknown City'}</strong>
                                           <span className="text-xs text-slate-400 ml-auto">Inventory Filter</span>
                                       </div>
                                    ) : (
                                        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm italic text-slate-400">
                                            No specific city filter applied.
                                        </div>
                                    )}
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Description / Notes</label>
                                    <textarea 
                                        className="admin-input resize-none p-3 text-sm"
                                        rows={2}
                                        value={activeDay.description}
                                        onChange={(e) => {
                                            const updated = [...itinerary];
                                            updated[activeDayIndex].description = e.target.value;
                                            setItinerary(updated);
                                        }}
                                        placeholder="Enter day description for the client..."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Services List */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center mb-2 px-1">
                                <h4 className="font-bold text-slate-700 text-lg">Included Services</h4>
                                <div className="flex gap-2">
                                    <button onClick={() => handleOpenAdd('HOTEL')} className="flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"><Plus size={14}/> Hotel</button>
                                    <button onClick={() => handleOpenAdd('ACTIVITY')} className="flex items-center gap-1.5 rounded-full bg-pink-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-pink-200 transition hover:bg-pink-700"><Plus size={14}/> Activity</button>
                                    <button onClick={() => handleOpenAdd('TRANSFER')} className="flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700"><Plus size={14}/> Transfer</button>
                                </div>
                            </div>

                            {activeDay.services && activeDay.services.length > 0 ? (
                                <div className="space-y-3">
                                    {activeDay.services.map((svc, idx) => (
                                        <div key={svc.id} className="admin-panel relative flex items-start gap-4 rounded-[24px] p-4 transition hover:border-brand-200 hover:shadow-md group">
                                            {/* Icon Box */}
                                            <div className={`p-3 rounded-xl shrink-0 ${
                                                svc.type === 'HOTEL' ? 'bg-indigo-50 text-indigo-600' :
                                                svc.type === 'ACTIVITY' ? 'bg-pink-50 text-pink-600' :
                                                'bg-blue-50 text-blue-600'
                                            }`}>
                                                {svc.type === 'HOTEL' && <Hotel size={20}/>}
                                                {svc.type === 'ACTIVITY' && <Camera size={20}/>}
                                                {svc.type === 'TRANSFER' && <Car size={20}/>}
                                            </div>

                                            {/* Details Section */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h5 className="font-bold text-slate-800 text-sm line-clamp-1">{svc.name}</h5>
                                                    <div className="flex items-center gap-1">
                                                        {svc.type === 'HOTEL' && svc.meta?.star_rating && (
                                                            <div className="flex items-center">
                                                                {Array.from({ length: parseInt(svc.meta.star_rating) || 0 }).map((_, i) => (
                                                                    <Star key={i} size={10} className="fill-amber-400 text-amber-400" />
                                                                ))}
                                                            </div>
                                                        )}
                                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                                                            svc.type === 'HOTEL' ? 'bg-indigo-100 text-indigo-700' :
                                                            svc.type === 'ACTIVITY' ? 'bg-pink-100 text-pink-700' :
                                                            'bg-blue-100 text-blue-700'
                                                        }`}>
                                                            {svc.type}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex gap-3">
                                                    {svc.meta?.imageUrl && (
                                                        <img src={svc.meta.imageUrl} alt={svc.name} className="w-14 h-14 object-cover rounded-xl bg-slate-100 shadow-sm" />
                                                    )}
                                                    <div className="flex-1 min-w-0">
                                                        {/* Hotel Specific Badges */}
                                                        {svc.type === 'HOTEL' && (
                                                            <div className="flex flex-wrap gap-2 mb-1.5">
                                                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-bold border border-slate-200 flex items-center gap-1">
                                                                    <Bed size={10} /> {svc.meta.room_type || svc.meta.roomType || 'Standard Room'}
                                                                </span>
                                                                <span className="bg-orange-50 text-orange-700 px-1.5 py-0.5 rounded text-[10px] font-bold border border-orange-100 flex items-center gap-1">
                                                                    <Utensils size={10} /> {svc.meta.meal_plan || svc.meta.mealPlan || 'RO'}
                                                                </span>
                                                                <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] font-bold border border-indigo-100 flex items-center gap-1">
                                                                    <Moon size={10} /> {svc.duration_nights || 1} Night{(svc.duration_nights || 1) > 1 ? 's' : ''}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {/* Activity Meta */}
                                                        {svc.type === 'ACTIVITY' && (
                                                            <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-1 items-center">
                                                                {svc.meta?.paxDetails && (
                                                                    <span>Adults: {svc.meta.paxDetails.adult} {svc.meta.paxDetails.child > 0 && `, Kids: ${svc.meta.paxDetails.child}`}</span>
                                                                )}
                                                                {svc.meta?.transferMode && (
                                                                    <span className="px-1.5 py-0.5 rounded border bg-slate-100 text-slate-600 border-slate-200">
                                                                        {svc.meta.transferMode}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}

                                                        {/* Live API Badge */}
                                                        {svc.type === 'HOTEL' && svc.meta?.isLive && (
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                                                                    <ShieldCheck size={10} /> Live API
                                                                </span>
                                                                <a 
                                                                    href={`#/agent/hotels/checkout/${svc.meta.roomCode}?hotelCode=${svc.meta.hotelCode}&traceId=${svc.meta.traceId}&resultIndex=${svc.meta.resultIndex}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline flex items-center gap-1"
                                                                >
                                                                    Book <ArrowRight size={10} />
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Pricing & Actions */}
                                            <div className="flex items-center gap-6 pt-2">
                                                <div className="text-right">
                                                <p className="font-mono text-sm font-bold text-slate-700">
                                                    {svc.currency || 'INR'} {svc.cost.toLocaleString()}
                                                </p>
                                            </div>
                                                
                                                <div className="flex flex-col gap-1 border-l border-slate-100 pl-3">
                                                    <div className="flex gap-1">
                                                        <button 
                                                            onClick={() => handleMoveService(activeDayIndex, svc.id, 'UP')}
                                                            disabled={idx === 0}
                                                            className="p-1 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded disabled:opacity-20 transition"
                                                            title="Move Up"
                                                        >
                                                            <ArrowUp size={14} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleMoveService(activeDayIndex, svc.id, 'DOWN')}
                                                            disabled={idx === (activeDay.services?.length || 0) - 1}
                                                            className="p-1 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded disabled:opacity-20 transition"
                                                            title="Move Down"
                                                        >
                                                            <ArrowDown size={14} />
                                                        </button>
                                                    </div>
                                                    <button onClick={() => handleRemoveService(activeDayIndex, svc.id)} className="text-slate-400 hover:text-red-500 p-1 hover:bg-red-50 rounded transition flex items-center justify-center" title="Remove">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                (activeDayIndex === itinerary.length - 1) && (
                                    <div className="rounded-[24px] border-2 border-dashed border-slate-300 bg-slate-50/60 py-12 text-center">
                                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm">
                                            <Plus size={24} className="text-slate-300" />
                                        </div>
                                        <p className="text-slate-500 font-medium">No services added for this day.</p>
                                        <p className="text-xs text-slate-400 mt-1">Click the buttons above to build the itinerary.</p>
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                        <Calendar size={48} className="mb-4 opacity-20" />
                        <p>Select a day from the sidebar to edit.</p>
                    </div>
                )}
            </div>
        </div>

        {isModalOpen && (
            <InventoryModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                type={modalType}
                dayId={(activeDayIndex + 1).toString()}
                destinationId={activeCityId} 
                cityName={adminService.getDestinationsSync().find(d => d.id === activeCityId)?.name || ''}
                onSelect={handleAddService}
                currentServices={activeDay?.services || []} 
                defaultNights={modalType === 'HOTEL' ? suggestedNights : 1}
                startDate={startDate}
                adults={2} // Fallback or pass if available
                children={0}
            />
        )}
    </div>
  );
};
