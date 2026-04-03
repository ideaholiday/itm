
import React, { useState, useEffect } from 'react';
import { ItineraryBuilderProvider, useBuilder } from '../../components/builder/ItineraryBuilderContext';
import { InventoryModal } from '../../components/builder/InventoryModal';
import { Plus, Trash2, MapPin, Loader2, Save, Calendar, Hotel, Camera, Car, Info, Map, Globe, ArrowRight, ArrowLeft, Users, Navigation, X, Zap, User, ChevronDown } from 'lucide-react';
import { adminService } from '../../services/adminService'; 
import { inventoryService } from '../../services/inventoryService';
import { ItineraryCategory, DomesticType, Vehicle, Destination } from '../../types';
import { isDomestic } from '../../utils/geoUtils';
import { getDistanceBetweenCities, calculateRouteDistance } from '../../utils/distanceUtils';

const BuilderContent: React.FC = () => {
  const { state, initDestination, addService, removeService, updateService, updateTransport, saveItinerary } = useBuilder();
  const [modalConfig, setModalConfig] = useState<{ isOpen: boolean, dayId: string, type: any, destId: string } | null>(null);
  const [showTransportSettings, setShowTransportSettings] = useState(false);
  
  // Builder Wizard State
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<ItineraryCategory>('DOMESTIC');
  const [domesticType, setDomesticType] = useState<DomesticType>('MULTI_CITY');
  
  // New Multi-City Route Legs (Like MyTaxiIndia)
  const [routeLegs, setRouteLegs] = useState<any[]>([
    { id: 'leg_1', pickupId: '', dropId: '', nights: 1, date: new Date().toISOString().split('T')[0] }
  ]);

  const [setup, setSetup] = useState({ 
    destId: '', 
    originId: '',
    days: 3,
    route: [] as string[],
    pax: 2,
    selectedVehicleId: '',
    vehicleCount: 1,
    distanceKm: 0
  });

  const destinations = adminService.getDestinationsSync().filter(d => d.id && d.name);
  const vehicles = adminService.getVehiclesSync();

  const domesticDestinations = destinations.filter(d => isDomestic(d.country, d.name));
  const internationalDestinations = destinations.filter(d => !isDomestic(d.country, d.name));

  const addLeg = () => {
    const lastLeg = routeLegs[routeLegs.length - 1];
    const newDate = new Date(lastLeg.date);
    newDate.setDate(newDate.getDate() + lastLeg.nights);
    
    setRouteLegs([...routeLegs, { 
        id: `leg_${Date.now()}`, 
        pickupId: lastLeg.dropId, 
        dropId: '', 
        nights: 1, 
        date: newDate.toISOString().split('T')[0] 
    }]);
  };

  const removeLeg = (id: string) => {
      if (routeLegs.length > 1) {
          setRouteLegs(routeLegs.filter(l => l.id !== id));
      }
  };

  const updateLeg = (id: string, updates: any) => {
      setRouteLegs(routeLegs.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const handleStart = () => {
      if (category === 'DOMESTIC' && domesticType === 'MULTI_CITY') {
          // Build Route from Legs
          const route = [];
          const routeNames = [];
          if (routeLegs.length > 0) {
              route.push(routeLegs[0].pickupId);
              routeNames.push(destinations.find(d => d.id === routeLegs[0].pickupId)?.name || '');
              
              routeLegs.forEach(l => {
                  route.push(l.dropId);
                  routeNames.push(destinations.find(d => d.id === l.dropId)?.name || '');
              });
          }

          const totalNights = routeLegs.reduce((sum, l) => sum + l.nights, 0);

          initDestination(
              totalNights, 
              routeLegs[0].pickupId, 
              category, 
              routeLegs[0].date,
              domesticType,
              {
                  vehicleId: setup.selectedVehicleId,
                  vehicleCount: setup.vehicleCount,
                  distanceKm: setup.distanceKm,
                  route: route,
                  routeNames: routeNames,
                  name: routeNames[0]
              }
          );
      } else {
          const finalRoute = domesticType === 'ROUND_TRIP' ? [setup.originId, setup.destId, setup.originId] :
                            [setup.destId];
          
          const finalRouteNames = finalRoute.map(id => destinations.find(d => d.id === id)?.name || '');

          initDestination(
              setup.days, 
              setup.destId || setup.route[0], 
              category, 
              setup.date || new Date().toISOString().split('T')[0],
              category === 'DOMESTIC' ? domesticType : undefined,
              {
                  vehicleId: setup.selectedVehicleId,
                  vehicleCount: setup.vehicleCount,
                  distanceKm: setup.distanceKm,
                  route: finalRoute,
                  routeNames: finalRouteNames,
                  name: destinations.find(d => d.id === (setup.destId || setup.route[0]))?.name || ''
              }
          );
      }
  };

  const autoCalculateDistance = () => {
    if (category !== 'DOMESTIC') return;

    let totalKm = 0;
    
    if (domesticType === 'ONE_CITY') {
        totalKm = 0; // Local sightseeing only, usually covered by min KM
    } else if (domesticType === 'ROUND_TRIP') {
        if (setup.originId && setup.destId) {
            const origin = destinations.find(d => d.id === setup.originId)?.name || '';
            const dest = destinations.find(d => d.id === setup.destId)?.name || '';
            // Round trip is 2x the distance
            totalKm = getDistanceBetweenCities(origin, dest) * 2;
        }
    } else if (domesticType === 'MULTI_CITY') {
        if (setup.route.length >= 2) {
            const cityNames = setup.route.map(id => destinations.find(d => d.id === id)?.name || '');
            totalKm = calculateRouteDistance(cityNames);
        }
    }

    setSetup(prev => ({ ...prev, distanceKm: totalKm }));
  };

  const getVehiclePrice = () => {
    const vehicle = vehicles.find(v => v.id === setup.selectedVehicleId);
    if (!vehicle) return 0;

    const days = setup.days;
    const distance = Math.max(setup.distanceKm, vehicle.minKmPerDay * days);
    
    const baseFare = distance * vehicle.chargePerKm;
    const driverAllowance = vehicle.driverAllowance * days;
    const nightCharges = vehicle.nightCharges * (days - 1);
    
    return (baseFare + driverAllowance + nightCharges) * setup.vehicleCount;
  };

  const handleOpenModal = (dayId: string, type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER', destId: string) => {
      setModalConfig({ isOpen: true, dayId, type, destId });
  };

  const getInventoryCounts = (destId: string) => {
      const hotels = adminService.getHotelsSync().filter(h => h.destinationId === destId).length;
      const activities = adminService.getActivitiesSync().filter(a => a.destinationId === destId).length;
      return { hotels, activities };
  };

  const calculateSuggestedNights = (dayId: string, destId: string): number => {
      const dayIndex = state.days.findIndex(d => d.id === dayId);
      if (dayIndex === -1) return 1;

      let count = 1;
      let reachedEnd = true;

      for (let i = dayIndex + 1; i < state.days.length; i++) {
          if (state.days[i].destination_id === destId) {
              count++;
          } else {
              reachedEnd = false;
              break;
          }
      }

      if (reachedEnd && count > 1) {
          return count - 1;
      }
      
      return count;
  };

  if (state.days.length === 0) {
      return (
          <div className="min-h-screen bg-slate-50/50 pb-20">
              {/* Header */}
              <div className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center sticky top-0 z-50">
                  <div className="flex items-center gap-3">
                      <div className="bg-brand-600 p-2 rounded-lg">
                          <Map className="text-white w-5 h-5" />
                      </div>
                      <h1 className="text-xl font-bold text-slate-900">Smart Itinerary Builder</h1>
                  </div>
                  <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-full text-sm font-bold shadow-sm">
                          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
                          Route
                      </div>
                      <ArrowRight size={16} className="text-slate-300" />
                      <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-400 rounded-full text-sm font-bold">
                          <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px]">2</span>
                          Services
                      </div>
                  </div>
              </div>

              <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Form */}
                  <div className="lg:col-span-2 space-y-6">
                      
                      {/* Trip Category */}
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
                              <Globe size={18} className="text-brand-600" />
                              <h3 className="font-bold text-slate-800">Trip Category</h3>
                          </div>
                          <div className="p-6 space-y-8">
                              <div>
                                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-4 ml-1">Where are your travelers heading?</label>
                                  <div className="grid grid-cols-2 gap-4">
                                      <button 
                                          onClick={() => setCategory('DOMESTIC')}
                                          className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left group ${category === 'DOMESTIC' ? 'border-brand-500 bg-brand-50/50 shadow-md' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                      >
                                          <div className={`p-3 rounded-xl transition-colors ${category === 'DOMESTIC' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                              <MapPin size={24} />
                                          </div>
                                          <div>
                                              <span className={`block font-bold ${category === 'DOMESTIC' ? 'text-brand-900' : 'text-slate-900'}`}>Domestic</span>
                                              <span className="text-[10px] text-slate-500 font-medium">India & Neighboring States</span>
                                          </div>
                                      </button>
                                      <button 
                                          onClick={() => setCategory('INTERNATIONAL')}
                                          className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left group ${category === 'INTERNATIONAL' ? 'border-brand-500 bg-brand-50/50 shadow-md' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                      >
                                          <div className={`p-3 rounded-xl transition-colors ${category === 'INTERNATIONAL' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                              <Globe size={24} />
                                          </div>
                                          <div>
                                              <span className={`block font-bold ${category === 'INTERNATIONAL' ? 'text-brand-900' : 'text-slate-900'}`}>International</span>
                                              <span className="text-[10px] text-slate-500 font-medium">Global Destinations</span>
                                          </div>
                                      </button>
                                  </div>
                              </div>
                              
                              {category === 'DOMESTIC' && (
                                  <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-4 ml-1">Select Domestic Tour Structure</label>
                                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                          {[
                                              { id: 'ONE_CITY', label: 'One City', icon: <Hotel size={20}/>, desc: 'Single city stay' },
                                              { id: 'ROUND_TRIP', label: 'Round Trip', icon: <Navigation size={20}/>, desc: 'Return to origin' },
                                              { id: 'MULTI_CITY', label: 'Multi City', icon: <Map size={20}/>, desc: 'Complex route' }
                                          ].map(t => (
                                              <button 
                                                  key={t.id}
                                                  onClick={() => setDomesticType(t.id as DomesticType)}
                                                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all group ${domesticType === t.id ? 'border-brand-500 bg-brand-50/50 shadow-md' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                              >
                                                  <div className={`p-2.5 rounded-full transition-colors ${domesticType === t.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                                      {t.icon}
                                                  </div>
                                                  <div className="text-center">
                                                      <span className={`block text-xs font-bold ${domesticType === t.id ? 'text-brand-900' : 'text-slate-900'}`}>{t.label}</span>
                                                      <span className="text-[10px] text-slate-500 font-medium">{t.desc}</span>
                                                  </div>
                                              </button>
                                          ))}
                                      </div>
                                  </div>
                              )}
                          </div>
                      </div>

                      {/* Build Route */}
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                              <div className="flex items-center gap-2">
                                  <Navigation size={18} className="text-brand-600" />
                                  <h3 className="font-bold text-slate-800">Build Route</h3>
                              </div>
                              {category === 'DOMESTIC' && domesticType === 'MULTI_CITY' && (
                                  <button 
                                    onClick={addLeg}
                                    className="text-xs bg-brand-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-brand-700 transition flex items-center gap-1.5"
                                  >
                                      <Plus size={14} /> Add More Cities
                                  </button>
                              )}
                          </div>
                          <div className="p-6 space-y-8">
                              {/* Route Selection UI based on Domestic Type */}
                              {category === 'DOMESTIC' && domesticType === 'MULTI_CITY' ? (
                                  <div className="space-y-4">
                                      {routeLegs.map((leg, idx) => (
                                          <div key={leg.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end p-5 rounded-2xl border border-slate-100 bg-slate-50/30 animate-in fade-in slide-in-from-top-2">
                                              <div className="md:col-span-3">
                                                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 ml-1">Pickup Point</label>
                                                  <div className="relative">
                                                      <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                                                      <select 
                                                          className="w-full border border-slate-200 pl-9 pr-4 py-2.5 rounded-xl bg-white focus:ring-2 focus:ring-brand-500 outline-none text-xs font-bold appearance-none transition-all"
                                                          value={leg.pickupId}
                                                          onChange={e => updateLeg(leg.id, { pickupId: e.target.value })}
                                                      >
                                                          <option value="">Pickup City...</option>
                                                          {domesticDestinations.map(d => (
                                                              <option key={d.id} value={d.id}>{d.name || 'Unnamed City'}</option>
                                                          ))}
                                                      </select>
                                                  </div>
                                              </div>
                                              <div className="md:col-span-3">
                                                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 ml-1">Drop Point</label>
                                                  <div className="relative">
                                                      <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                                                      <select 
                                                          className="w-full border border-slate-200 pl-9 pr-4 py-2.5 rounded-xl bg-white focus:ring-2 focus:ring-brand-500 outline-none text-xs font-bold appearance-none transition-all"
                                                          value={leg.dropId}
                                                          onChange={e => updateLeg(leg.id, { dropId: e.target.value })}
                                                      >
                                                          <option value="">Drop City...</option>
                                                          {domesticDestinations.map(d => (
                                                              <option key={d.id} value={d.id}>{d.name || 'Unnamed City'}</option>
                                                          ))}
                                                      </select>
                                                  </div>
                                              </div>
                                              <div className="md:col-span-3">
                                                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 ml-1">Pickup Date</label>
                                                  <input 
                                                      type="date" 
                                                      className="w-full border border-slate-200 p-2.5 rounded-xl bg-white focus:ring-2 focus:ring-brand-500 outline-none text-xs font-bold transition-all"
                                                      value={leg.date}
                                                      onChange={e => updateLeg(leg.id, { date: e.target.value })}
                                                  />
                                              </div>
                                              <div className="md:col-span-2">
                                                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 ml-1">Nights</label>
                                                  <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden">
                                                      <button onClick={() => updateLeg(leg.id, { nights: Math.max(1, leg.nights - 1) })} className="px-3 py-2.5 hover:bg-slate-50 text-slate-400 transition">-</button>
                                                      <span className="flex-1 text-center text-xs font-bold">{leg.nights}</span>
                                                      <button onClick={() => updateLeg(leg.id, { nights: leg.nights + 1 })} className="px-3 py-2.5 hover:bg-slate-50 text-slate-400 transition">+</button>
                                                  </div>
                                              </div>
                                              <div className="md:col-span-1 flex justify-center">
                                                  <button 
                                                      onClick={() => removeLeg(leg.id)}
                                                      className="p-2.5 text-slate-300 hover:text-red-500 transition"
                                                      disabled={routeLegs.length === 1}
                                                  >
                                                      <Trash2 size={18} />
                                                  </button>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              ) : category === 'DOMESTIC' && domesticType === 'ROUND_TRIP' ? (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                                      <div className="space-y-2">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase ml-1">From (Origin)</label>
                                          <div className="relative">
                                              <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-500" />
                                              <select 
                                                  className="w-full border border-slate-200 pl-12 pr-4 py-3 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none text-sm font-bold appearance-none transition-all"
                                                  value={setup.originId}
                                                  onChange={e => setSetup({...setup, originId: e.target.value})}
                                              >
                                                  <option value="">Select Pickup City...</option>
                                                  {domesticDestinations.map(d => (
                                                      <option key={d.id} value={d.id}>{d.name}</option>
                                                  ))}
                                              </select>
                                          </div>
                                      </div>
                                      <div className="space-y-2">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase ml-1">To (Destination)</label>
                                          <div className="relative">
                                              <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-500" />
                                              <select 
                                                  className="w-full border border-slate-200 pl-12 pr-4 py-3 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none text-sm font-bold appearance-none transition-all"
                                                  value={setup.destId}
                                                  onChange={e => setSetup({...setup, destId: e.target.value})}
                                              >
                                                  <option value="">Select Drop City...</option>
                                                  {domesticDestinations.map(d => (
                                                      <option key={d.id} value={d.id}>{d.name}</option>
                                                  ))}
                                              </select>
                                          </div>
                                      </div>
                                      {/* Connector Icon */}
                                      <div className="hidden md:flex absolute left-1/2 top-[55%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white border border-slate-200 rounded-full items-center justify-center shadow-sm z-10">
                                          <ArrowRight size={14} className="text-brand-500" />
                                      </div>
                                  </div>
                              ) : category === 'DOMESTIC' && domesticType === 'ONE_CITY' ? (
                                  <div className="space-y-6">
                                      <div className="space-y-2">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase ml-1">Destination City</label>
                                          <div className="relative">
                                              <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-500" />
                                              <select 
                                                  className="w-full border border-slate-200 pl-12 pr-4 py-3 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none text-sm font-bold appearance-none transition-all"
                                                  value={setup.destId}
                                                  onChange={e => setSetup({...setup, destId: e.target.value})}
                                              >
                                                  <option value="">Select City...</option>
                                                  {domesticDestinations.map(d => (
                                                      <option key={d.id} value={d.id}>{d.name}</option>
                                                  ))}
                                              </select>
                                          </div>
                                      </div>
                                      
                                      <div className="p-4 rounded-2xl bg-brand-50/30 border border-brand-100 flex items-center justify-between">
                                          <div className="flex items-center gap-3">
                                              <div className="p-2 bg-white rounded-lg shadow-sm">
                                                  <Car size={16} className="text-brand-600" />
                                              </div>
                                              <div>
                                                  <p className="text-xs font-bold text-slate-800">Local Sightseeing Included</p>
                                                  <p className="text-[10px] text-slate-500 font-medium">Daily 80km / 8hrs limit applies</p>
                                              </div>
                                          </div>
                                          <div className="relative inline-flex items-center cursor-pointer">
                                              <input type="checkbox" className="sr-only peer" defaultChecked />
                                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                                          </div>
                                      </div>
                                  </div>
                              ) : (
                                  <div className="space-y-4">
                                      <div className="relative">
                                          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                              <Plus size={18} className="text-brand-500" />
                                          </div>
                                          <select 
                                              className="w-full border border-slate-200 pl-12 pr-4 py-3.5 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none text-sm font-bold transition-all appearance-none"
                                              onChange={e => {
                                                  if (!e.target.value) return;
                                                  setSetup({...setup, route: [...setup.route, e.target.value]});
                                                  e.target.value = '';
                                              }}
                                          >
                                              <option value="">Add Next City to Route...</option>
                                              {(category === 'DOMESTIC' ? domesticDestinations : internationalDestinations).filter(d => d.id && d.name).map(d => (
                                                  <option key={d.id} value={d.id}>{d.name || 'Unnamed City'}</option>
                                              ))}
                                          </select>
                                      </div>

                                      <div className="space-y-3">
                                          {setup.route.map((cityId, idx) => {
                                              const city = destinations.find(d => d.id === cityId);
                                              return (
                                                  <div key={idx} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/30 group animate-in fade-in slide-in-from-left-2">
                                                      <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shadow-sm">
                                                          {idx + 1}
                                                      </div>
                                                      <div className="flex-1">
                                                          <p className="font-bold text-slate-800">{city?.name || 'Unnamed City'}</p>
                                                          <p className="text-[10px] text-slate-400 font-medium uppercase">{city?.country}</p>
                                                      </div>
                                                      <button 
                                                          onClick={() => setSetup({...setup, route: setup.route.filter((_, i) => i !== idx)})}
                                                          className="p-2 text-slate-300 hover:text-red-500 transition"
                                                      >
                                                          <X size={16} />
                                                      </button>
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  </div>
                              )}

                              <div className="pt-6 border-t border-slate-100 flex justify-between items-center">
                                  <div className="flex items-center gap-2 text-slate-500">
                                      <Calendar size={16} />
                                      <span className="text-sm font-medium">Total Duration:</span>
                                  </div>
                                  <span className="text-sm font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-full">{setup.days} Nights / {setup.days + 1} Days</span>
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* Right Column: Summary Sidebar */}
                  <div className="lg:col-span-1">
                      <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl sticky top-24 border border-slate-800">
                          <div className="flex items-center justify-between mb-8">
                              <h2 className="text-2xl font-bold">Trip Summary</h2>
                              <div className="bg-brand-500/20 text-brand-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-brand-500/30">
                                  Draft
                              </div>
                          </div>
                          
                          <div className="space-y-5 mb-10">
                              <div className="flex justify-between items-center text-sm group">
                                  <div className="flex items-center gap-2 text-slate-400">
                                      <Users size={14} />
                                      <span>Guest</span>
                                  </div>
                                  <span className="font-bold text-slate-100">{setup.guestName}</span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                  <div className="flex items-center gap-2 text-slate-400">
                                      <User size={14} />
                                      <span>Travelers</span>
                                  </div>
                                  <span className="font-bold text-slate-100">{setup.pax} Adults</span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                  <div className="flex items-center gap-2 text-slate-400">
                                      <Calendar size={14} />
                                      <span>Duration</span>
                                  </div>
                                  <span className="font-bold text-slate-100">{setup.days} Nights</span>
                              </div>
                          </div>

                          {/* Route Preview in Sidebar */}
                          <div className="mb-10">
                              <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-5 tracking-widest">Route Timeline</h4>
                              <div className="space-y-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                                  {(domesticType === 'MULTI_CITY' ? 
                                    [routeLegs[0]?.pickupId, ...routeLegs.map(l => l.dropId)].filter(Boolean) : 
                                    [setup.originId, setup.destId].filter(Boolean)
                                  ).map((cityId, i, arr) => (
                                      <div key={i} className="flex items-center justify-between text-xs relative pl-6">
                                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-slate-900 border-2 border-brand-500 z-10 shadow-[0_0_10px_rgba(var(--brand-500),0.3)]"></div>
                                           <div className="flex flex-col">
                                               <span className="text-slate-100 font-bold">{destinations.find(d => d.id === cityId)?.name || 'Unnamed City'}</span>
                                              <span className="text-[10px] text-slate-500 uppercase font-medium">
                                                  {i === 0 ? 'Pickup' : i === arr.length - 1 ? 'Final Drop' : 'Stopover'}
                                              </span>
                                          </div>
                                          {i < arr.length - 1 && (
                                              <div className="bg-slate-800 px-2 py-0.5 rounded text-[10px] font-bold text-slate-400 border border-slate-700">
                                                  {domesticType === 'MULTI_CITY' ? routeLegs[i]?.nights : setup.days}N
                                              </div>
                                          )}
                                      </div>
                                  ))}
                              </div>
                          </div>

                          <button 
                              onClick={handleStart}
                              disabled={category === 'DOMESTIC' && domesticType === 'MULTI_CITY' ? routeLegs.some(l => !l.pickupId || !l.dropId) : !setup.destId}
                              className="w-full bg-brand-600 text-white py-5 rounded-2xl font-bold hover:bg-brand-700 transition transform active:scale-[0.98] shadow-[0_10px_30px_rgba(var(--brand-600),0.4)] flex items-center justify-center gap-3 group"
                          >
                              <Zap size={20} className="group-hover:animate-pulse" /> Generate Itinerary
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  return (
      <div className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8 sticky top-20 z-10 bg-slate-50 py-4 border-b border-slate-200">
              <div>
                  <h1 className="text-2xl font-bold text-slate-900">Itinerary Builder</h1>
                  <p className="text-slate-500 text-sm">Drafting for {state.days.length} Days</p>
              </div>

              {/* ROUTE PREVIEW */}
              {state.category === 'DOMESTIC' && state.route.length > 0 && (
                  <div className="hidden lg:flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm max-w-md overflow-hidden">
                      <Map size={14} className="text-brand-500 shrink-0" />
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap">
                          {state.route.map((cityId, i) => {
                              const city = destinations.find(d => d.id === cityId)?.name || '...';
                              return (
                                  <React.Fragment key={i}>
                                      <span className="text-[11px] font-bold text-slate-700">{city}</span>
                                      {i < state.route.length - 1 && <ArrowRight size={10} className="text-slate-300" />}
                                  </React.Fragment>
                              );
                          })}
                      </div>
                  </div>
              )}

              <div className="flex items-center gap-6">
                  {/* NET COST */}
                  <div className="text-right border-r border-slate-200 pr-6 hidden sm:block">
                      <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-end gap-1">
                          Net B2B Cost <Info size={10} className="text-slate-300"/>
                      </p>
                      <span className="text-lg font-mono font-medium text-slate-600">
                          {state.currency} {state.netCost.toLocaleString()}
                      </span>
                  </div>

                  {/* SELLING PRICE */}
                  <div className="text-right">
                      <p className="text-xs font-bold text-brand-600 uppercase">Client Price</p>
                      <div className="flex items-center gap-2">
                          {state.isCalculating && <Loader2 size={16} className="animate-spin text-brand-600"/>}
                          <span className="text-2xl font-mono font-bold text-slate-900">
                              {state.currency} {state.totalPrice.toLocaleString()}
                          </span>
                      </div>
                  </div>

                  <div className="flex items-center gap-4">
                      {/* PRINT OPTION */}
                      <button 
                        onClick={() => window.print()}
                        className="p-3 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition shadow-sm"
                        title="Print Itinerary"
                      >
                          <Zap size={18} />
                      </button>

                      <button 
                        onClick={() => {
                            const destId = state.days[0]?.destination_id || setup.destId;
                            const dest = destinations.find(d => d.id === destId);
                            const destName = dest ? `${dest.name || 'Unnamed City'}, ${dest.country}` : 'Unknown Destination';
                             saveItinerary('New Itinerary', destName);
                        }} 
                        className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 flex items-center gap-2 shadow-lg"
                      >
                          <Save size={18}/> Save
                      </button>
                  </div>
              </div>
          </div>

          <div className="space-y-6">
              {state.days.map((day, idx) => (
                  <div key={day.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                          <h3 className="font-bold text-slate-700 flex items-center gap-2">
                              <span className="bg-white border border-slate-200 px-2 py-1 rounded text-xs">Day {day.day_number}</span>
                              {day.title}
                          </h3>
                          <div className="flex gap-2">
                              <button onClick={() => handleOpenModal(day.id, 'HOTEL', day.destination_id)} className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded font-bold hover:bg-indigo-100 transition border border-indigo-100">+ Hotel</button>
                              <button onClick={() => handleOpenModal(day.id, 'ACTIVITY', day.destination_id)} className="text-xs bg-pink-50 text-pink-700 px-3 py-1.5 rounded font-bold hover:bg-pink-100 transition border border-pink-100">+ Activity</button>
                              <button onClick={() => handleOpenModal(day.id, 'TRANSFER', day.destination_id)} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded font-bold hover:bg-blue-100 transition border border-blue-100">+ Transfer</button>
                          </div>
                      </div>
                      
                      <div className="p-6 space-y-4">
                          {day.services.length === 0 && (
                              <div className="text-center text-slate-400 text-sm italic py-4 border-2 border-dashed border-slate-100 rounded-lg">
                                  No services added for this day.
                              </div>
                          )}
                          
                          {/* Day Image (Placeholder or from first service) */}
                          <div className="relative h-48 rounded-xl overflow-hidden mb-4 group">
                              <img 
                                src={`https://picsum.photos/seed/${day.destination_id}_${day.day_number}/800/400`} 
                                alt={day.title}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                                   <div className="text-white">
                                       <p className="text-xs font-bold uppercase tracking-wider opacity-80">Day {day.day_number}</p>
                                       <h4 className="text-lg font-bold">{destinations.find(d => d.id === day.destination_id)?.name || 'Unnamed City'}</h4>
                                   </div>
                              </div>
                              <button className="absolute top-3 right-3 p-2 bg-white/20 backdrop-blur-md rounded-full text-white opacity-0 group-hover:opacity-100 transition">
                                  <Camera size={16} />
                              </button>
                          </div>

                          <div className="space-y-3">
                              {day.services.map(svc => (
                                  <div key={svc.id} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:border-brand-200 transition bg-white group shadow-sm">
                                      <div className="flex items-center gap-4">
                                          <div className={`p-2.5 rounded-xl ${svc.type === 'HOTEL' ? 'bg-indigo-100 text-indigo-600' : svc.type === 'ACTIVITY' ? 'bg-pink-100 text-pink-600' : 'bg-blue-100 text-blue-600'}`}>
                                              {svc.type === 'HOTEL' && <Hotel size={18}/>}
                                              {svc.type === 'ACTIVITY' && <Camera size={18}/>}
                                              {svc.type === 'TRANSFER' && <Car size={18}/>}
                                          </div>
                                          <div>
                                              <div className="flex items-center gap-2">
                                                  <p className="font-bold text-slate-800 text-sm">{svc.name}</p>
                                                  {svc.meta?.isLive && <span className="text-[10px] bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded font-bold border border-amber-100 flex items-center gap-1"><Zap size={10} /> Live</span>}
                                                  {svc.type === 'TRANSFER' && <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold">Included</span>}
                                              </div>
                                              <textarea 
                                                  className="text-xs text-slate-500 mt-1 bg-transparent border-none p-0 focus:ring-0 w-full resize-none h-auto min-h-[1.5rem]"
                                                  value={svc.description}
                                                  onChange={e => updateService(day.id, svc.id, { description: e.target.value })}
                                                  rows={1}
                                              />
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-4">
                                          <div className="text-right">
                                              <span className="block font-mono text-xs font-bold text-slate-600">{state.currency} {svc.estimated_cost?.toLocaleString()}</span>
                                              {svc.type === 'HOTEL' && <span className="text-[10px] text-slate-400">Per Night</span>}
                                          </div>
                                          <button onClick={() => removeService(day.id, svc.id)} className="p-2 text-slate-300 hover:text-red-500 transition opacity-0 group-hover:opacity-100">
                                              <Trash2 size={16} />
                                          </button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                          
                          {/* Distance Covered (Domestic Only) */}
                          {state.category === 'DOMESTIC' && idx > 0 && (
                              <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                                  <Navigation size={12} className="text-brand-500" />
                                  Distance Covered: <span className="text-brand-600">~{Math.floor(Math.random() * 150) + 50} KM</span>
                              </div>
                          )}
                      </div>
                  </div>
              ))}
          </div>

          {modalConfig && (
              <InventoryModal 
                  isOpen={modalConfig.isOpen}
                  onClose={() => setModalConfig(null)}
                  onSelect={(svc) => addService(modalConfig.dayId, svc)}
                  dayId={modalConfig.dayId}
                  type={modalConfig.type}
                  destinationId={modalConfig.destId}
                  cityName={state.days.find(d => d.id === modalConfig.dayId)?.name || ''}
                  // Calculate default nights if Hotel, otherwise default to 1
                  defaultNights={modalConfig.type === 'HOTEL' ? calculateSuggestedNights(modalConfig.dayId, modalConfig.destId) : 1}
                  startDate={state.travelDate}
                  // New Prop for visual feedback
                  currentServices={state.days.find(d => d.id === modalConfig.dayId)?.services || []}
              />
          )}


      </div>
  );
};

export const NewItineraryBuilder: React.FC = () => (
  <ItineraryBuilderProvider>
      <BuilderContent />
  </ItineraryBuilderProvider>
);
