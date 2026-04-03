
import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

import { ItineraryCategory, DomesticType } from '../../types';

// --- TYPES ---
export interface BuilderService {
  id: string; // Temp ID for UI
  inventory_id?: string;
  type: 'HOTEL' | 'ACTIVITY' | 'TRANSFER' | 'CUSTOM' | 'VEHICLE';
  name: string;
  description?: string;
  estimated_cost: number; 
  currency: string;
  quantity: number; // e.g. Rooms, Vehicles, Pax
  nights?: number; // Only for Hotels
  meta?: any;
  selling_price?: number; // Populated by backend calc
}

export interface BuilderDay {
  id: string; // Temp ID
  day_number: number;
  destination_id: string; // City
  name?: string; // City Name (Refactored from 'city')
  title: string;
  services: BuilderService[];
}

interface BuilderState {
  days: BuilderDay[];
  totalPrice: number; // Selling Price
  netCost: number;    // B2B Agent Cost (New)
  currency: string;
  isCalculating: boolean;
  isSaving: boolean;
  paxCount: number;
  markupPercent: number; // Added to state
  
  // New Fields for Domestic/International Logic
  category: ItineraryCategory;
  domesticType?: DomesticType;
  route: string[]; // Sequence of destination IDs
  travelDate: string;
  vehicleId?: string;
  vehicleCount: number;
  distanceKm: number;
}

// --- ACTIONS ---
type Action = 
  | { type: 'INIT_DAYS'; payload: { days: number, destination_id: string, name?: string, category: ItineraryCategory, domesticType?: DomesticType, route?: string[], routeNames?: string[], vehicleId?: string, vehicleCount?: number, distanceKm?: number, travelDate: string } }
  | { type: 'ADD_SERVICE'; payload: { dayId: string, service: BuilderService } }
  | { type: 'REMOVE_SERVICE'; payload: { dayId: string, serviceId: string } }
  | { type: 'UPDATE_SERVICE'; payload: { dayId: string, serviceId: string, updates: Partial<BuilderService> } }
  | { type: 'SET_PRICE'; payload: { total: number, net: number, currency: string, line_items?: any[] } }
  | { type: 'SET_PAX'; payload: number }
  | { type: 'SET_MARKUP'; payload: number }
  | { type: 'SET_CALCULATING'; payload: boolean }
  | { type: 'UPDATE_TRANSPORT'; payload: { vehicleId?: string, vehicleCount?: number, distanceKm?: number } };

const initialState: BuilderState = {
  days: [],
  totalPrice: 0,
  netCost: 0,
  currency: 'INR', // Default to INR
  isCalculating: false,
  isSaving: false,
  paxCount: 2,
  markupPercent: 10,
  category: 'DOMESTIC',
  route: [],
  vehicleCount: 1,
  distanceKm: 0,
  travelDate: new Date().toISOString().split('T')[0]
};

const reducer = (state: BuilderState, action: Action): BuilderState => {
  switch (action.type) {
    case 'INIT_DAYS':
      const { days: totalDays, destination_id, name, category, domesticType, route, routeNames, vehicleId, vehicleCount, distanceKm, travelDate } = action.payload;
      
      const newDays = Array.from({ length: totalDays }, (_, i) => {
        const dayNum = i + 1;
        const dayId = `day_${Date.now()}_${i}`;
        
        // Determine which city this day belongs to based on route and nights
        const currentCityId = route && route.length > 0 ? (route[Math.min(i, route.length - 1)]) : destination_id;
        const currentCityName = routeNames && routeNames.length > 0 ? (routeNames[Math.min(i, routeNames.length - 1)]) : name;
        
        const services: BuilderService[] = [];
        
        if (category === 'DOMESTIC') {
            // Auto-populate services for Domestic
            if (dayNum === 1) {
                services.push({
                    id: `svc_${Date.now()}_arr`,
                    type: 'TRANSFER',
                    name: 'Arrival Transfer',
                    description: 'Pickup from Airport/Station and transfer to hotel.',
                    estimated_cost: 0,
                    currency: 'INR',
                    quantity: 1
                });
                services.push({
                    id: `svc_${Date.now()}_sight`,
                    type: 'ACTIVITY',
                    name: 'Evening Local Sightseeing',
                    description: 'Visit local markets and nearby attractions.',
                    estimated_cost: 0,
                    currency: 'INR',
                    quantity: 1
                });
            } else {
                services.push({
                    id: `svc_${Date.now()}_bf`,
                    type: 'ACTIVITY',
                    name: 'Breakfast at Hotel',
                    description: 'Enjoy a delicious breakfast before starting the day.',
                    estimated_cost: 0,
                    currency: 'INR',
                    quantity: 1
                });
                services.push({
                    id: `svc_${Date.now()}_sight_${dayNum}`,
                    type: 'ACTIVITY',
                    name: 'Full Day Sightseeing',
                    description: 'Explore the major attractions of the city.',
                    estimated_cost: 0,
                    currency: 'INR',
                    quantity: 1
                });
            }
        }

        return {
          id: dayId,
          day_number: dayNum,
          destination_id: currentCityId,
          name: currentCityName,
          title: `Day ${dayNum} - ${category === 'DOMESTIC' ? 'Tour' : 'Stay'}`,
          services: services
        };
      });

      return { 
        ...state, 
        days: newDays,
        category: category,
        domesticType: domesticType,
        route: route || [destination_id],
        vehicleId: vehicleId,
        vehicleCount: vehicleCount || 1,
        distanceKm: distanceKm || 0,
        travelDate: travelDate
      };

    case 'ADD_SERVICE':
      return {
        ...state,
        days: state.days.map(d => 
          d.id === action.payload.dayId 
            ? { ...d, services: [...d.services, action.payload.service] }
            : d
        )
      };

    case 'REMOVE_SERVICE':
      return {
        ...state,
        days: state.days.map(d => 
          d.id === action.payload.dayId
            ? { ...d, services: d.services.filter(s => s.id !== action.payload.serviceId) }
            : d
        )
      };

    case 'UPDATE_SERVICE':
      return {
        ...state,
        days: state.days.map(d => 
          d.id === action.payload.dayId
            ? { 
                ...d, 
                services: d.services.map(s => s.id === action.payload.serviceId ? { ...s, ...action.payload.updates } : s)
              }
            : d
        )
      };

    case 'SET_PRICE':
      return {
        ...state,
        totalPrice: action.payload.total,
        netCost: action.payload.net,
        currency: action.payload.currency,
      };

    case 'SET_PAX':
        return { ...state, paxCount: action.payload };

    case 'SET_MARKUP':
        return { ...state, markupPercent: action.payload };

    case 'SET_CALCULATING':
        return { ...state, isCalculating: action.payload };

    case 'UPDATE_TRANSPORT':
        return { 
            ...state, 
            ...action.payload 
        };

    default:
      return state;
  }
};

const BuilderContext = createContext<{
  state: BuilderState;
  initDestination: (days: number, destId: string, category: ItineraryCategory, travelDate: string, domesticType?: DomesticType, transport?: { vehicleId?: string, vehicleCount?: number, distanceKm?: number, route?: string[], routeNames?: string[], name?: string }) => void;
  addService: (dayId: string, service: BuilderService) => void;
  removeService: (dayId: string, serviceId: string) => void;
  updateService: (dayId: string, serviceId: string, updates: Partial<BuilderService>) => void;
  setPaxCount: (count: number) => void;
  setMarkup: (percent: number) => void;
  updateTransport: (updates: { vehicleId?: string, vehicleCount?: number, distanceKm?: number }) => void;
  saveItinerary: (title: string, destinationSummary: string, travelDate: string) => Promise<void>;
} | undefined>(undefined);

export const ItineraryBuilderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);

  // Initialize Markup from User Defaults
  useEffect(() => {
    if (user?.agentBranding?.defaultMarkup) {
        dispatch({ type: 'SET_MARKUP', payload: user.agentBranding.defaultMarkup });
    }
  }, [user]);

  // Auto-Calculate Effect
  useEffect(() => {
    if (state.days.length > 0) {
        dispatch({ type: 'SET_CALCULATING', payload: true });
        
        // Payload strictly sends IDs and Quantities. Backend does the math.
        const payload = {
            days: state.days.map(d => ({
                day_number: d.day_number,
                services: d.services.map(s => ({
                    inventory_id: s.inventory_id,
                    type: s.type,
                    quantity: s.quantity,
                    nights: s.nights,
                    cost: s.estimated_cost,
                    currency: s.currency
                }))
            })),
            pax: state.paxCount,
            currency: state.currency,
            markup: state.markupPercent,
            
            // New Transport Fields for Backend Logic
            category: state.category,
            domestic_type: state.domesticType,
            route: state.route,
            vehicle_id: state.vehicleId,
            vehicle_count: state.vehicleCount,
            distance_km: state.distanceKm
        };

        apiClient.request('/builder/calculate', {
            method: 'POST',
            body: JSON.stringify(payload)
        }).then((res: any) => {
            dispatch({ 
                type: 'SET_PRICE', 
                payload: { 
                    total: res.selling_price, 
                    net: res.net_cost, 
                    currency: res.currency, 
                    line_items: res.line_items 
                } 
            });
        }).finally(() => {
            dispatch({ type: 'SET_CALCULATING', payload: false });
        });
    }
  }, [state.days, state.paxCount, state.currency, state.markupPercent, state.category, state.domesticType, state.vehicleId, state.vehicleCount, state.distanceKm]);

  const initDestination = (days: number, destId: string, category: ItineraryCategory, travelDate: string, domesticType?: DomesticType, transport?: { vehicleId?: string, vehicleCount?: number, distanceKm?: number, route?: string[], routeNames?: string[], name?: string }) => {
    dispatch({ 
        type: 'INIT_DAYS', 
        payload: { 
            days, 
            destination_id: destId, 
            category, 
            domesticType,
            travelDate,
            ...transport
        } 
    });
  };

  const addService = (dayId: string, service: BuilderService) => {
    dispatch({ type: 'ADD_SERVICE', payload: { dayId, service } });
  };

  const removeService = (dayId: string, serviceId: string) => {
    dispatch({ type: 'REMOVE_SERVICE', payload: { dayId, serviceId } });
  };

  const updateService = (dayId: string, serviceId: string, updates: Partial<BuilderService>) => {
    dispatch({ type: 'UPDATE_SERVICE', payload: { dayId, serviceId, updates } });
  };

  const setPaxCount = (count: number) => {
      dispatch({ type: 'SET_PAX', payload: count });
  };

  const setMarkup = (percent: number) => {
      dispatch({ type: 'SET_MARKUP', payload: percent });
  };

  const updateTransport = (updates: { vehicleId?: string, vehicleCount?: number, distanceKm?: number }) => {
      dispatch({ type: 'UPDATE_TRANSPORT', payload: updates });
  };

  const saveItinerary = async (title: string, destinationSummary: string, travelDate: string) => {
      const daysPayload = state.days.map(d => ({
        ...d,
        services: d.services.map(s => ({
            ...s,
            cost: s.estimated_cost
        }))
      }));

      await apiClient.request('/builder/save', {
          method: 'POST',
          body: JSON.stringify({
              title,
              destination_summary: destinationSummary,
              travel_date: travelDate,
              pax: state.paxCount,
              days: daysPayload,
              currency: state.currency,
              markup: state.markupPercent,
              category: state.category,
              domestic_type: state.domesticType,
              route: state.route,
              vehicle_id: state.vehicleId,
              vehicle_count: state.vehicleCount,
              distance_km: state.distanceKm
          })
      });
  };

  return (
    <BuilderContext.Provider value={{ state, initDestination, addService, removeService, updateService, setPaxCount, setMarkup, updateTransport, saveItinerary }}>
      {children}
    </BuilderContext.Provider>
  );
};

export const useBuilder = () => {
  const ctx = useContext(BuilderContext);
  if (!ctx) throw new Error("useBuilder must be used within ItineraryBuilderProvider");
  return ctx;
};
