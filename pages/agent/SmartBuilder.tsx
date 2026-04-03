import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { agentService } from '../../services/agentService';
import { adminService } from '../../services/adminService';
import { ItineraryBuilder } from '../../components/ItineraryBuilder';
import { CityNightSelector } from '../../components/CityNightSelector';
import { CitySequencePreview } from '../../components/CitySequencePreview';
import { CityVisit, DomesticType, ItineraryCategory, ItineraryItem, Quote } from '../../types';
import { ArrowRight, Calendar, Layout, Map as MapIcon, MapPin, Sparkles, Users } from 'lucide-react';
import { calculatePriceFromNet } from '../../utils/pricingEngine';
import { currencyService } from '../../services/currencyService';
import { isDomestic } from '../../utils/geoUtils';
import { mergeDestinations } from '../../utils/destinationMerge';
import { TravelHero, TravelMetric, TravelNotice, TravelPage, TravelPanel, TravelPanelSoft, TravelStepBar, cn } from '@/components/travel/TravelPrimitives';

export const SmartBuilder: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState<1 | 2>(1);
    const [basics, setBasics] = useState({
        travelDate: new Date().toISOString().split('T')[0],
        adults: 2,
        children: 0,
        childAges: [] as number[],
        guestName: '',
        guestSalutation: 'Mr',
    });

    const [category, setCategory] = useState<ItineraryCategory>('DOMESTIC');
    const [domesticType] = useState<DomesticType>('MULTI_CITY');
    const [selectedCities, setSelectedCities] = useState<CityVisit[]>([]);
    const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);

    const allDestinations = useMemo(
        () =>
            mergeDestinations(
                adminService
                    .getDestinationsSync()
                    .filter((destination) => destination.isActive && destination.name && destination.name.trim().length > 0)
                    .map((destination) => ({ ...destination, name: destination.name.trim() }))
            )
                .filter((destination) => destination.id && destination.name)
                .map((destination) => ({ ...destination, name: destination.name.trim() }))
                .sort((a, b) => a.name.localeCompare(b.name)),
        []
    );

    const filteredDestinations = useMemo(() => {
        if (category === 'DOMESTIC') return allDestinations.filter((destination) => isDomestic(destination.country, destination.name));
        return allDestinations.filter((destination) => !isDomestic(destination.country, destination.name));
    }, [allDestinations, category]);

    const showToast = (message: string) => alert(message);

    const handleClearRoute = () => setSelectedCities([]);

    const handleGenerateItinerary = () => {
        if (selectedCities.length === 0) {
            showToast('Please select at least one city.');
            return;
        }

        const generated: ItineraryItem[] = [];
        let dayCount = 1;

        selectedCities.forEach((visit, index) => {
            generated.push({
                day: dayCount,
                title: index === 0 ? `Arrival in ${visit.cityName}` : `Transfer to ${visit.cityName}`,
                description: index === 0 ? `Welcome to ${visit.cityName}. Transfer to hotel.` : `Drive to ${visit.cityName} and check-in.`,
                cityId: visit.cityId,
                inclusions: ['Breakfast'],
                services: [],
            });

            for (let night = 1; night < visit.nights; night++) {
                dayCount++;
                generated.push({
                    day: dayCount,
                    title: `${visit.cityName} Sightseeing`,
                    description: `Full day sightseeing in ${visit.cityName}.`,
                    cityId: visit.cityId,
                    inclusions: ['Breakfast'],
                    services: [],
                });
            }

            dayCount++;
        });

        generated.push({
            day: dayCount,
            title: 'Departure',
            description: 'Transfer to airport/station for your onward journey.',
            cityId: selectedCities[selectedCities.length - 1].cityId,
            inclusions: ['Breakfast'],
            services: [],
        });

        setItinerary(generated);
        setStep(2);
    };

    const handleSaveQuote = async (finalItinerary: ItineraryItem[], financialsInput?: { net: number; selling: number; currency: string }) => {
        setItinerary(finalItinerary);

        let price = 0;
        let sellingPrice = 0;
        const currency = financialsInput?.currency || 'INR';

        if (financialsInput) {
            price = financialsInput.net;
            sellingPrice = financialsInput.selling;
        } else {
            const pricingRules = adminService.getPricingRuleSync();
            let totalRawCost = 0;
            finalItinerary.forEach((day) => {
                day.services?.forEach((service) => {
                    if (!service.isRef) totalRawCost += currencyService.convert(service.cost, service.currency || 'USD', currency);
                });
            });

            const calc = calculatePriceFromNet(totalRawCost, pricingRules, basics.adults + basics.children, undefined, currency);
            price = calc.platformNetCost;
            sellingPrice = calc.finalPrice;
        }

        const fullGuestName = `${basics.guestSalutation}. ${basics.guestName}`;
        const destinationName = selectedCities.map((city) => city.cityName).join(' - ');

        const newQuote = await agentService.createQuote(user!, destinationName, basics.travelDate, basics.adults + basics.children, fullGuestName);

        const updatedQuote: Quote = {
            ...newQuote,
            childCount: basics.children,
            childAges: basics.childAges,
            itinerary: finalItinerary,
            price,
            sellingPrice,
            currency,
            serviceDetails: `${selectedCities.reduce((sum, city) => sum + city.nights, 0)} Nights Trip: ${destinationName}`,
            cityVisits: selectedCities,
        };

        await agentService.updateQuote(updatedQuote);
        showToast('Quote saved.');
        setTimeout(() => navigate(`/quote/${newQuote.id}`), 500);
    };

    const totalNights = selectedCities.reduce((sum, city) => sum + city.nights, 0);
    const totalDays = selectedCities.length > 0 ? totalNights + 1 : 0;

    return (
        <TravelPage className="pb-12">
            {step === 1 ? (
                <div className="space-y-6">
                    <TravelHero className="travel-panel">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="travel-pill">
                                        <Layout size={14} />
                                        Agent itinerary builder
                                    </div>
                                    <div className="flex items-center gap-1 rounded-full bg-slate-100 p-0.5">
                                        {[
                                            { id: 'DOMESTIC', label: 'Domestic' },
                                            { id: 'INTERNATIONAL', label: 'International' },
                                        ].map((option) => (
                                            <button
                                                key={option.id}
                                                onClick={() => setCategory(option.id as ItineraryCategory)}
                                                className={cn(
                                                    'rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] transition-all',
                                                    category === option.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                                )}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <h1 className="travel-title text-3xl md:text-4xl font-extrabold tracking-tight">Route first. Details next.</h1>
                                <p className="text-sm font-medium text-slate-500 max-w-xl">
                                    Define your city sequence and nights below. We'll generate the full day-by-day framework in the next step.
                                </p>
                            </div>
                            <TravelStepBar
                                activeKey="route"
                                steps={[
                                    { key: 'route', label: 'Route & basics' },
                                    { key: 'detail', label: 'Services & pricing' },
                                ]}
                            />
                        </div>

                        {/* Unified Basics Bar */}
                        <div className="mt-8 grid gap-4 rounded-[26px] bg-slate-900/5 p-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div className="lg:col-span-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 block mb-1.5 ml-1">Guest details</label>
                                <div className="flex gap-2">
                                    <select 
                                        className="h-11 rounded-xl border-none bg-white px-3 text-sm font-bold text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-brand-500 w-20"
                                        value={basics.guestSalutation} 
                                        onChange={(e) => setBasics({ ...basics, guestSalutation: e.target.value })}
                                    >
                                        <option>Mr</option>
                                        <option>Ms</option>
                                        <option>Mrs</option>
                                    </select>
                                    <input
                                        type="text"
                                        className="h-11 flex-1 rounded-xl border-none bg-white px-4 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-brand-500"
                                        value={basics.guestName}
                                        onChange={(e) => setBasics({ ...basics, guestName: e.target.value })}
                                        placeholder="Enter guest name"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 block mb-1.5 ml-1">Travel date</label>
                                <div className="relative">
                                    <Calendar className="absolute left-3.5 top-3 text-slate-400" size={16} />
                                    <input 
                                        type="date" 
                                        className="h-11 w-full rounded-xl border-none bg-white pl-10 pr-4 text-sm font-bold text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-brand-500" 
                                        value={basics.travelDate} 
                                        onChange={(e) => setBasics({ ...basics, travelDate: e.target.value })} 
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 block mb-1.5 ml-1">Adults</label>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="number" 
                                        min="1" 
                                        className="h-11 w-full rounded-xl border-none bg-white px-4 text-sm font-bold text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-brand-500" 
                                        value={basics.adults} 
                                        onChange={(e) => setBasics({ ...basics, adults: Number(e.target.value) })} 
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 block mb-1.5 ml-1">Children</label>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="number" 
                                        min="0" 
                                        className="h-11 w-full rounded-xl border-none bg-white px-4 text-sm font-bold text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-brand-500" 
                                        value={basics.children} 
                                        onChange={(e) => setBasics({ ...basics, children: Number(e.target.value) })} 
                                    />
                                </div>
                            </div>
                        </div>
                    </TravelHero>

                    <div className="grid gap-8 lg:grid-cols-[1fr,380px] items-start">
                        {/* Main Route Area */}
                        <div className="space-y-6">
                            <TravelPanel className="p-6 md:p-8">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
                                    <div>
                                        <div className="travel-section-title text-2xl mb-1">Route builder</div>
                                        <div className="text-sm font-medium text-slate-500">Search and add cities to your itinerary.</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="travel-pill bg-slate-100 text-slate-600">
                                            <MapIcon size={14} />
                                            {filteredDestinations.length} destinations
                                        </div>
                                        {selectedCities.length > 0 && (
                                            <button
                                                onClick={handleClearRoute}
                                                className="rounded-full border border-slate-200 px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 hover:bg-slate-50 hover:text-red-600 transition-all shadow-sm bg-white"
                                            >
                                                Clear route
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <CityNightSelector destinations={filteredDestinations} selectedCities={selectedCities} onChange={setSelectedCities} />

                                {selectedCities.length > 0 && (
                                    <div className="mt-8 pt-8 border-t border-slate-100">
                                        <div className="flex items-center gap-2 mb-4">
                                            <Sparkles size={16} className="text-brand-500" />
                                            <div className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Quick sequence reorder</div>
                                        </div>
                                        <CitySequencePreview currentVisits={selectedCities} onApply={setSelectedCities} />
                                    </div>
                                )}
                            </TravelPanel>
                        </div>

                        {/* Summary & Sticky CTA Sidebar */}
                        <div className="space-y-6 lg:sticky lg:top-8">
                            <TravelPanel className="p-6 overflow-hidden">
                                <div className="relative -mx-6 -mt-6 mb-6 bg-slate-900 px-6 py-6 text-white overflow-hidden">
                                    <div className="relative z-10">
                                        <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 opacity-80 mb-1">Itinerary summary</div>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-4xl font-black text-white">{totalNights}</span>
                                            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nights</span>
                                            <span className="mx-1 text-slate-600">/</span>
                                            <span className="text-xl font-bold text-slate-300">{totalDays} Days</span>
                                        </div>
                                    </div>
                                    <MapPin size={120} className="absolute -right-8 -top-8 text-white/5 rotate-12" />
                                </div>

                                <div className="space-y-6">
                                    {selectedCities.length === 0 ? (
                                        <div className="text-center py-8">
                                            <div className="mx-auto w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mb-4">
                                                <MapPin size={24} />
                                            </div>
                                            <p className="text-sm font-medium text-slate-400">Add at least one city to continue.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-5">
                                            <div>
                                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">City sequence</div>
                                                <div className="space-y-2">
                                                    {selectedCities.map((city, idx) => (
                                                        <div key={`${city.cityId}-${idx}`} className="flex items-center gap-3">
                                                            <div className="w-5 h-5 rounded-full bg-brand-50 text-[10px] font-bold text-brand-600 flex items-center justify-center border border-brand-100 flex-shrink-0">
                                                                {idx + 1}
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="text-sm font-bold text-slate-800">{city.cityName}</div>
                                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{city.nights} nights</div>
                                                            </div>
                                                            {idx < selectedCities.length - 1 && (
                                                                <ArrowRight size={14} className="text-slate-200" />
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="pt-4 border-t border-slate-100">
                                                <button
                                                    onClick={handleGenerateItinerary}
                                                    className="travel-cta group flex w-full items-center justify-center gap-4 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-[0.18em] transition-all hover:translate-y-[-2px] hover:shadow-xl shadow-brand-500/20 active:translate-y-0"
                                                >
                                                    Build Itinerary
                                                    <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                                                </button>
                                                <p className="mt-4 text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                                    No quote created until next step
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </TravelPanel>

                            <TravelNotice tone="info" className="bg-slate-50 border-slate-100 text-xs text-slate-500 leading-relaxed py-4 rounded-[26px]">
                                <strong>Tip:</strong> Domestic mode includes all Indian cities. Switch to International for global destinations.
                            </TravelNotice>
                        </div>
                    </div>
                </div>
            ) : (
                <ItineraryBuilder
                    initialItinerary={itinerary}
                    destination={selectedCities.map((city) => city.cityName).join(' - ')}
                    startDate={basics.travelDate}
                    pax={basics.adults + basics.children}
                    onSave={handleSaveQuote}
                    onCancel={() => setStep(1)}
                />
            )}
        </TravelPage>
    );
};
