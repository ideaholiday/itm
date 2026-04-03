
import React, { useState, useRef, useEffect } from 'react';
import { Destination, CityVisit } from '../types';
import { Plus, X, ArrowUp, ArrowDown, Moon, Search, ChevronDown, RefreshCw } from 'lucide-react';

interface Props {
  destinations: Destination[]; // Available destinations for selected country
  selectedCities: CityVisit[];
  onChange: (cities: CityVisit[]) => void;
}

export const CityNightSelector: React.FC<Props> = ({ destinations, selectedCities, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddCity = (cityId: string) => {
    if (!cityId) return;
    const dest = destinations.find(d => d.id === cityId);
    if (!dest) return;

    const isReturn = selectedCities.length > 0 && selectedCities[0].cityId === dest.id;

    const newVisit: CityVisit = {
      id: `visit_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      cityId: dest.id,
      cityName: dest.name || 'Unnamed City',
      nights: isReturn ? 0 : 2, // Default 0 for return/drop-off, 2 for new stay
    };

    onChange([...selectedCities, newVisit]);
  };

  const handleRemoveCity = (index: number) => {
    const updated = selectedCities.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleUpdateNights = (index: number, nights: number) => {
    if (nights < 0) return;
    const updated = [...selectedCities];
    updated[index].nights = nights;
    onChange(updated);
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === selectedCities.length - 1) return;

    const updated = [...selectedCities];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [updated[index], updated[swapIndex]] = [updated[swapIndex], updated[index]];
    onChange(updated);
  };

  // Filter out already selected cities is handled by the user logic (allowing return visits A -> B -> A is valid in B2B)
  // For simplicity here, we show all options
  const filteredOptions = (destinations || []).filter(d => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const nameMatch = d.name ? d.name.toLowerCase().includes(searchLower) : false;
      const countryMatch = d.country ? d.country.toLowerCase().includes(searchLower) : false;
      return nameMatch || countryMatch;
    }
    return true;
  });

  const totalNights = selectedCities.reduce((sum, c) => sum + c.nights, 0);

  return (
    <div className="space-y-4">
      {/* Selector */}
      <div className="relative" ref={dropdownRef}>
        <div
          className="flex items-center justify-between w-full border border-slate-300 p-2.5 rounded-lg bg-white cursor-pointer hover:border-brand-500 transition-colors shadow-sm"
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="text-slate-500 text-sm flex items-center gap-2">
            <Plus size={16} className="text-brand-600" />
            <span className={selectedCities.length === 0 ? "font-medium text-brand-600" : ""}>
              Add City...
            </span>
          </span>
          <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>

        {isOpen && (
          <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="p-2 border-b border-slate-100 bg-slate-50 sticky top-0">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search city..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-1">
              {/* Quick Return Option */}
              {selectedCities.length > 0 && !searchTerm && selectedCities[0].cityId !== selectedCities[selectedCities.length - 1].cityId && (
                <button
                  className="w-full text-left px-3 py-2 bg-brand-50 hover:bg-brand-100 rounded-lg text-sm flex items-center gap-2 group transition-colors mb-1 border border-brand-100"
                  onClick={() => {
                    handleAddCity(selectedCities[0].cityId);
                    setIsOpen(false);
                  }}
                >
                  <RefreshCw size={14} className="text-brand-600" />
                  <span className="font-bold text-brand-700">Return to {selectedCities[0].cityName}</span>
                  <span className="text-[10px] bg-brand-200 text-brand-800 px-1.5 py-0.5 rounded ml-auto uppercase tracking-tighter">Quick Add</span>
                </button>
              )}

              {filteredOptions.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-xs">No cities found</div>
              ) : (
                filteredOptions.map(d => (
                  <button
                    key={d.id}
                    className="w-full text-left px-3 py-2 hover:bg-brand-50 rounded-lg text-sm flex items-center justify-between group transition-colors"
                    onClick={() => {
                      handleAddCity(d.id);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                  >
                    <span className="font-medium text-slate-700 group-hover:text-brand-700">{d.name || 'Unnamed City'}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected List */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
        {selectedCities.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-sm italic">
            No cities added. Select a city above to build the route.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {selectedCities.map((visit, idx) => (
              <div key={visit.id} className="p-3 flex items-center justify-between hover:bg-white transition-colors group">

                {/* Route Order Controls */}
                <div className="flex flex-col gap-1 mr-3">
                  <button
                    onClick={() => handleMove(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-30 transition"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    onClick={() => handleMove(idx, 'down')}
                    disabled={idx === selectedCities.length - 1}
                    className="p-1 rounded hover:bg-slate-200 text-slate-400 disabled:opacity-30 transition"
                  >
                    <ArrowDown size={12} />
                  </button>
                </div>

                {/* City Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-200 text-slate-600 text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">{idx + 1}</span>
                    <span className="font-bold text-slate-800">{visit.cityName}</span>
                  </div>
                </div>

                {/* Nights Input */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-white border border-slate-300 rounded-lg overflow-hidden">
                    <button
                      onClick={() => handleUpdateNights(idx, visit.nights - 1)}
                      className="px-2 py-1 hover:bg-slate-100 border-r border-slate-300 text-slate-500"
                    >
                      -
                    </button>
                    <div className="w-12 text-center text-sm font-bold text-slate-800 flex items-center justify-center gap-1">
                      {visit.nights} <Moon size={10} className="text-slate-400" />
                    </div>
                    <button
                      onClick={() => handleUpdateNights(idx, visit.nights + 1)}
                      className="px-2 py-1 hover:bg-slate-100 border-l border-slate-300 text-slate-500"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => handleRemoveCity(idx)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                    title="Remove City"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Summary */}
        {selectedCities.length > 0 && (
          <div className="bg-slate-100 p-3 border-t border-slate-200 flex justify-between items-center text-sm">
            <span className="font-medium text-slate-600">Total Duration:</span>
            <span className="font-bold text-brand-700">{totalNights} Nights / {totalNights + 1} Days</span>
          </div>
        )}
      </div>
    </div>
  );
};
