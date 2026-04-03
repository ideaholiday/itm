import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Calendar,
    CheckCircle,
    ChevronRight,
    Clock,
    Copy,
    Info,
    Plane,
    IndianRupee,
    MessageSquare,
    Link2,
    Check,
    Briefcase,
    Luggage,
    ShieldCheck,
    HelpCircle,
    FileText,
    Share2,
    SlidersHorizontal,
    Users,
    X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { tboApi } from '../../../services/tboApi';
import { useAuth } from '@/hooks/useAuth';
import { TravelEmptyState, TravelPage, TravelPanel, TravelPanelSoft, cn } from '@/components/travel/TravelPrimitives';

export const FlightResults: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();

    const { searchId, flights, queryParams } = location.state || {};
    const isRoundTrip = queryParams?.tripType === 'ROUNDTRIP' || queryParams?.tripType === '2' || !!queryParams?.returnDate;
    const outboundResults = Array.isArray(flights?.[0]) ? flights[0] : (flights || []);
    const inboundResults = Array.isArray(flights?.[1]) ? flights[1] : [];

    const [activeTab, setActiveTab] = useState<'outbound' | 'inbound'>('outbound');
    const [selectedOutbound, setSelectedOutbound] = useState<any>(null);
    const [selectedReturn, setSelectedReturn] = useState<any>(null);
    const [maxPrice, setMaxPrice] = useState(200000);
    const [stopsFilter, setStopsFilter] = useState<string>('all');
    const [airlineFilter, setAirlineFilter] = useState<string[]>([]);
    const [timeFilter, setTimeFilter] = useState<string[]>([]);
    const [sortBy, setSortBy] = useState<'price' | 'time' | 'recommended'>('recommended');
    const [isProceeding, setIsProceeding] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [expandedResult, setExpandedResult] = useState<string | null>(null);
    const [fareRulesData, setFareRulesData] = useState<any>(null);
    const [isRulesLoading, setIsRulesLoading] = useState(false);
    const [showRulesModal, setShowRulesModal] = useState(false);
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

    if (!searchId || !queryParams) {
        return (
            <TravelPage>
                <TravelEmptyState
                    title="No search data found"
                    body="Run a new search to view live flight results."
                    action={
                        <button onClick={() => navigate('/agent/flights')} className="travel-cta rounded-full px-5 py-3 text-sm font-black uppercase tracking-[0.2em]">
                            Back to search
                        </button>
                    }
                />
            </TravelPage>
        );
    }

    const origin = queryParams?.departureCity || queryParams?.origin || 'N/A';
    const destination = queryParams?.arrivalCity || queryParams?.destination || 'N/A';
    const adults = parseInt(queryParams?.adults || '1');
    const children = parseInt(queryParams?.children || '0');
    const infants = parseInt(queryParams?.infants || '0');
    const departureDate = queryParams?.departureDate || 'N/A';
    const returnDate = queryParams?.returnDate;
    const allAirlines = useMemo(
        () => Array.from(new Set((activeTab === 'outbound' ? outboundResults : inboundResults).map((row: any) => row.Segments[0][0].Airline.AirlineName))).sort(),
        [outboundResults, inboundResults, activeTab]
    );

    const processFlights = (flights: any[]) => {
        return flights
            .filter((flightRow: any) => {
                const segments = flightRow.Segments[0];
                if (!segments || segments.length === 0) return false;
                const hour = new Date(segments[0].Origin.DepTime).getHours();
                const totalStops = segments.length - 1;
                const price = flightRow.Fare.PublishedFare;

                if (price > maxPrice) return false;
                if (stopsFilter === '0' && totalStops !== 0) return false;
                if (stopsFilter === '1' && totalStops !== 1) return false;
                if (stopsFilter === '2+' && totalStops < 2) return false;
                const airline = segments[0].Airline.AirlineName;
                if (airlineFilter.length > 0 && !airlineFilter.includes(airline)) return false;
                
                if (timeFilter.length > 0) {
                    let matches = false;
                    if (timeFilter.includes('early') && hour >= 0 && hour < 6) matches = true;
                    if (timeFilter.includes('morning') && hour >= 6 && hour < 12) matches = true;
                    if (timeFilter.includes('afternoon') && hour >= 12 && hour < 18) matches = true;
                    if (timeFilter.includes('evening') && hour >= 18 && hour < 24) matches = true;
                    if (!matches) return false;
                }
                return true;
            })
            .sort((a: any, b: any) => {
                if (sortBy === 'price') return a.Fare.PublishedFare - b.Fare.PublishedFare;
                if (sortBy === 'time') return new Date(a.Segments[0][0].Origin.DepTime).getTime() - new Date(b.Segments[0][0].Origin.DepTime).getTime();
                const aStops = a.Segments[0].length - 1;
                const bStops = b.Segments[0].length - 1;
                if (aStops !== bStops) return aStops - bStops;
                return a.Fare.PublishedFare - b.Fare.PublishedFare;
            });
    };

    const groupFlights = (sorted: any[]) => {
        return sorted.reduce((acc: any[], flight: any) => {
            const segments = flight.Segments[0];
            if (!segments) return acc;
            const signature = segments.map((s: any) => `${s.Airline.AirlineCode}${s.Airline.FlightNumber}${s.Origin.DepTime}`).join('|');
            const existing = acc.find((group) => group.signature === signature);
            if (existing) existing.fares.push(flight);
            else acc.push({ signature, main: flight, fares: [flight] });
            return acc;
        }, []);
    };

    const outboundLegData = useMemo(() => groupFlights(processFlights(outboundResults)), [outboundResults, maxPrice, stopsFilter, airlineFilter, timeFilter, sortBy]);
    const inboundLegData = useMemo(() => groupFlights(processFlights(inboundResults)), [inboundResults, maxPrice, stopsFilter, airlineFilter, timeFilter, sortBy]);

    const currentLegResults = activeTab === 'outbound' ? outboundResults : inboundResults;
    const currentGroupedFlights = activeTab === 'outbound' ? outboundLegData : inboundLegData;

    const highlights = useMemo(() => {
        if (!currentLegResults.length) return [];
        const prices = currentLegResults.map((f: any) => f.Fare.PublishedFare);
        const cheapestPrice = Math.min(...prices);
        let minDuration = Infinity;
        currentLegResults.forEach((f: any) => {
            const d = (new Date(f.Segments[0][f.Segments[0].length - 1].Destination.ArrTime).getTime() - new Date(f.Segments[0][0].Origin.DepTime).getTime()) / 60000;
            if (d < minDuration) minDuration = d;
        });
        const fastestDurationStr = `${Math.floor(minDuration / 60)}h ${Math.round(minDuration % 60)}m`;
        const nonStopFlights = currentLegResults.filter((f: any) => f.Segments[0].length === 1);
        const nonStopPrice = nonStopFlights.length ? Math.min(...nonStopFlights.map((f: any) => f.Fare.PublishedFare)) : cheapestPrice;
        return [
            { id: 'cheapest', icon: <IndianRupee size={16} />, label: 'Cheapest', price: cheapestPrice, duration: 'Best price', color: 'slate' },
            { id: 'fastest', icon: <Plane size={16} />, label: 'Fastest', price: nonStopPrice, duration: fastestDurationStr, color: 'slate' },
            { id: 'smart', icon: <Info size={16} />, label: 'Smart Choice', price: cheapestPrice + 250, duration: 'Recommended', color: 'orange' },
        ];
    }, [currentLegResults]);

    const FlightLegList = ({ flights: rawFlights, activeSelection, onSelect, leg }: any) => {
        const data = leg === 'outbound' ? outboundLegData : inboundLegData;
        const isSplit = isRoundTrip && inboundResults.length > 0;

        return (
            <div className="space-y-3">
                {data.map((group) => {
                    const flight = group.main;
                    const segments = flight.Segments[0];
                    const firstSegment = segments[0];
                    const lastSegment = segments[segments.length - 1];
                    const depTime = new Date(firstSegment.Origin.DepTime);
                    const arrTime = new Date(lastSegment.Destination.ArrTime);
                    const stops = segments.length - 1;

                    return (
                        <div key={group.signature} className={cn(
                            "rounded-lg border bg-white hover:shadow-md transition-shadow group/card relative overflow-hidden",
                            activeSelection?.ResultIndex === flight.ResultIndex ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200",
                            isSplit ? "p-3" : "p-4"
                        )}>
                             <div className={cn("grid", isSplit ? "grid-cols-1 gap-3" : "grid-cols-[120px,1fr,100px,1fr,2.5fr,120px] items-center gap-4")}>
                                {/* Airline & Info */}
                                <div className={cn("flex flex-wrap items-center gap-2", isSplit ? "justify-between border-b border-slate-50 pb-2" : "flex-col items-start")}>
                                    <div className="flex items-center gap-2 font-bold text-slate-900 text-[11px]">
                                        <div className="h-8 w-8 flex items-center justify-center rounded border border-slate-100 p-1 bg-slate-50"><Plane className="text-blue-600" size={14} /></div>
                                        <div className="flex flex-col">
                                            <span>{firstSegment.Airline.AirlineName}</span>
                                            <span className="text-[10px] font-bold text-red-500">{firstSegment.Airline.AirlineCode}-{firstSegment.Airline.FlightNumber}</span>
                                        </div>
                                    </div>
                                    {isSplit && <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter bg-slate-50 px-2 py-0.5 rounded">{firstSegment.CabinClass || 'Economy'}</div>}
                                </div>
                                
                                {/* Path Details (Compact for Split) */}
                                <div className={cn("flex items-center justify-between", isSplit ? "px-1" : "col-span-3 grid grid-cols-[1fr,100px,1fr] items-center gap-4 text-center")}>
                                    <div className={isSplit ? "text-left" : "text-center"}>
                                        <div className="text-lg font-black text-slate-900 leading-none">{depTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</div>
                                        <div className="text-[11px] font-bold text-slate-500 uppercase mt-1">{firstSegment.Origin.Airport.CityCode}</div>
                                    </div>

                                    <div className="flex flex-col items-center gap-1 px-4 min-w-[80px]">
                                        <div className="text-[10px] text-slate-400 font-bold">{formatDuration(segments)}</div>
                                        <div className="relative flex w-full items-center justify-center h-[1px] bg-slate-200">
                                            <Plane size={12} className="text-blue-600 rotate-90" />
                                        </div>
                                        <div className="text-[9px] font-bold text-slate-400 uppercase">{stops === 0 ? 'Non-stop' : `${stops} Stop${stops > 1 ? 's' : ''}`}</div>
                                    </div>

                                    <div className={isSplit ? "text-right" : "text-center"}>
                                        <div className="text-lg font-black text-slate-900 leading-none">{arrTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</div>
                                        <div className="text-[11px] font-bold text-slate-500 uppercase mt-1">{lastSegment.Destination.Airport.CityCode}</div>
                                    </div>
                                </div>

                                {/* Fares & Actions */}
                                <div className={cn("bg-slate-50/50 rounded-lg p-2 space-y-1", isSplit ? "" : "col-span-2 grid grid-cols-[1fr,100px] items-center gap-4 bg-transparent p-0")}>
                                    {(expandedResult === group.signature ? group.fares : group.fares.slice(0, 1)).map((fare: any) => {
                                        const seg0 = fare.Segments[0][0];
                                        const isRefundable = typeof fare.Fare.IsRefundable === 'boolean' ? fare.Fare.IsRefundable : (fare.Fare.Refundable === 'Refundable');
                                        const cbRaw = seg0.CabinBaggage || fare.Fare.CabinBaggage || '7kg';
                                        const ibRaw = seg0.Baggage || fare.Fare.Baggage || '15kg';
                                        const formatBaggage = (val: string) => {
                                            if (!val) return '';
                                            const num = val.match(/\d+/);
                                            return num ? `${num[0]}kg` : val.toLowerCase().replace(/\s+/g, '');
                                        };
                                        const cb = formatBaggage(cbRaw);
                                        const ib = formatBaggage(ibRaw);

                                        return (
                                            <div key={fare.ResultIndex} className="flex items-center justify-between gap-3 text-[10px] py-1">
                                                <div className="flex items-center gap-2">
                                                    <input type="radio" checked={activeSelection?.ResultIndex === fare.ResultIndex}
                                                        onChange={() => onSelect(fare)} className="h-4 w-4 accent-blue-600 cursor-pointer" />
                                                    <div className="font-bold text-slate-900 flex flex-col">
                                                        <span className="text-sm">₹{fare.Fare.PublishedFare.toLocaleString()}</span>
                                                        <span className="text-[8px] font-medium text-slate-400">₹{fare.Fare.OfferedFare.toLocaleString()} B2B</span>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex items-center gap-2">
                                                    <div className="flex items-center gap-1 text-slate-500 font-bold uppercase tracking-tighter" title={`${cb} Cabin | ${ib} Check-in`}>
                                                        <Luggage size={12} className="text-slate-300" /> {ib}
                                                    </div>
                                                    <div className={cn("px-1.5 py-0.5 rounded text-[8px] font-black uppercase text-white shadow-sm w-9 text-center", 
                                                        isRefundable ? "bg-emerald-500" : "bg-red-400")}>
                                                        {isRefundable ? 'REF' : 'NON'}
                                                    </div>
                                                    <button title="Fare Rules" onClick={(e) => { e.stopPropagation(); fetchFareRules(fare); }} className="p-1 hover:bg-slate-200 rounded text-blue-600">
                                                        <FileText size={14} />
                                                    </button>
                                                    <button 
                                                        title="Copy Details" 
                                                        onClick={(e) => { e.stopPropagation(); handleCopyToClipboard(fare); }} 
                                                        className={cn("p-1 hover:bg-slate-200 rounded transition-colors", copiedIndex === fare.ResultIndex ? "text-emerald-600" : "text-slate-400 hover:text-blue-600")}
                                                    >
                                                        {copiedIndex === fare.ResultIndex ? <Check size={14} /> : <Copy size={14} />}
                                                    </button>
                                                    <button 
                                                        title="Share on WhatsApp" 
                                                        onClick={(e) => { e.stopPropagation(); handleWhatsAppShare(fare); }} 
                                                        className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-emerald-600 transition-colors"
                                                    >
                                                        <MessageSquare size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {group.fares.length > 1 && (
                                        <button onClick={() => setExpandedResult(expandedResult === group.signature ? null : group.signature)} className="text-[9px] text-blue-600 font-bold flex items-center gap-1 pt-1">
                                            {expandedResult === group.signature ? 'Show Less' : `+${group.fares.length - 1} more fares`}
                                        </button>
                                    )}
                                    {!isSplit && (
                                        <button onClick={() => handleProceedToBooking(flight)} className="h-9 w-full rounded bg-blue-600 text-xs font-black uppercase text-white hover:bg-blue-700 shadow-sm transition-all mt-2 lg:mt-0">Book</button>
                                    )}
                                </div>
                             </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const handleSelectFlight = (flightRow: any) => {
        if (activeTab === 'outbound') {
            setSelectedOutbound(flightRow);
            if (isRoundTrip && inboundResults.length > 0) {
                setTimeout(() => {
                    setActiveTab('inbound');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 250);
            }
            return;
        }
        setSelectedReturn(flightRow);
    };

    const handleProceedToBooking = async (directFlight?: any) => {
        const outbound = activeTab === 'outbound' ? (directFlight || selectedOutbound) : selectedOutbound;
        const inbound = activeTab === 'inbound' ? (directFlight || selectedReturn) : selectedReturn;

        if (!outbound) return;

        setIsProceeding(true);
        try {
            const pricing = {
                publishedFare: (outbound?.Fare?.PublishedFare || 0) + (inbound?.Fare?.PublishedFare || 0),
                offeredFare: (outbound?.Fare?.OfferedFare || 0) + (inbound?.Fare?.OfferedFare || 0),
                currency: 'INR',
            };

            const selectionData = JSON.parse(JSON.stringify({
                agentId: user?.uid || 'AGENT_PROD_1',
                searchId,
                selectedFlight: { outbound, inbound },
                pricing,
                passengers: { adults, children, infants },
                queryParams,
            }));

            const response = await tboApi.saveFlightSelection(selectionData);
            if (response.success) navigate(`/agent/flights/booking?selection=${response.selection.id}`);
            else alert('Failed to save selection. Please try again.');
        } catch (error: any) {
            alert(error?.response?.data?.details || 'Selection save failed.');
        } finally {
            setIsProceeding(false);
        }
    };

    const fetchFareRules = async (fare: any) => {
        setIsRulesLoading(true);
        setShowRulesModal(true);
        try {
            const rules = await tboApi.fareRule({
                searchId,
                resultIndex: fare.ResultIndex,
            });
            setFareRulesData(rules);
        } catch (error) {
            console.error('Failed to fetch rules', error);
        } finally {
            setIsRulesLoading(false);
        }
    };

    const handleCopyToClipboard = (flight: any) => {
        const segments = flight.Segments[0];
        const origin = segments[0].Origin.Airport;
        const destination = segments[segments.length-1].Destination.Airport;
        const depTime = new Date(segments[0].Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const arrTime = new Date(segments[segments.length-1].Destination.ArrTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const date = new Date(segments[0].Origin.DepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const duration = formatDuration(segments);

        const text = `✈️ *FLIGHT OPTION*
━━━━━━━━━━━━━━
🏢 ${segments[0].Airline.AirlineName} (${segments[0].Airline.AirlineCode}-${segments[0].Airline.FlightNumber})
📍 ${origin.CityName} (${origin.AirportCode}) ➔ ${destination.CityName} (${destination.AirportCode})
📅 Date: ${date}
🕒 Time: ${depTime} - ${arrTime} (${duration})
🧳 Baggage: ${flight.Segments[0][0].Baggage || '15kg'}
💰 *Fare: ₹${flight.Fare.PublishedFare.toLocaleString()}*
━━━━━━━━━━━━━━`;
        
        navigator.clipboard.writeText(text);
        setCopiedIndex(flight.ResultIndex);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handleCopyFullTrip = () => {
        if (!selectedOutbound && !selectedReturn) return;

        let text = `✈️ *TRIP DETAILS: ${origin} ➔ ${destination}*
━━━━━━━━━━━━━━\n`;

        if (selectedOutbound) {
            const seg = selectedOutbound.Segments[0];
            const date = new Date(seg[0].Origin.DepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
            const dep = new Date(seg[0].Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            const arr = new Date(seg[seg.length-1].Destination.ArrTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            const duration = formatDuration(seg);
            const airline = `${seg[0].Airline.AirlineName} (${seg[0].Airline.AirlineCode}-${seg[0].Airline.FlightNumber})`;
            const route = `${seg[0].Origin.Airport.AirportCode} ➔ ${seg[seg.length-1].Destination.Airport.AirportCode}`;
            
            text += `🛫 *OUTBOUND*\n🏢 ${airline}\n📍 ${route}\n📅 ${date} | 🕒 ${dep} - ${arr} (${duration})\n🧳 Baggage: ${selectedOutbound.Segments[0][0].Baggage || '15kg'}\n💰 ₹${selectedOutbound.Fare.PublishedFare.toLocaleString()}\n\n`;
        }

        if (selectedReturn) {
            const seg = selectedReturn.Segments[0];
            const date = new Date(seg[0].Origin.DepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
            const dep = new Date(seg[0].Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            const arr = new Date(seg[seg.length-1].Destination.ArrTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            const duration = formatDuration(seg);
            const airline = `${seg[0].Airline.AirlineName} (${seg[0].Airline.AirlineCode}-${seg[0].Airline.FlightNumber})`;
            const route = `${seg[0].Origin.Airport.AirportCode} ➔ ${seg[seg.length-1].Destination.Airport.AirportCode}`;
            
            text += `🛬 *RETURN*\n🏢 ${airline}\n📍 ${route}\n📅 ${date} | 🕒 ${dep} - ${arr} (${duration})\n🧳 Baggage: ${selectedReturn.Segments[0][0].Baggage || '15kg'}\n💰 ₹${selectedReturn.Fare.PublishedFare.toLocaleString()}\n\n`;
        }

        if (selectedOutbound && selectedReturn) {
            const total = selectedOutbound.Fare.PublishedFare + selectedReturn.Fare.PublishedFare;
            text += `📑 *TOTAL FARE: ₹${total.toLocaleString()}*`;
        }
        
        text += `\n━━━━━━━━━━━━━━`;
        
        navigator.clipboard.writeText(text);
        setCopiedIndex('full-trip');
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handleShareAllOptions = () => {
        const topOptions = currentLegResults.slice(0, 3);
        if (topOptions.length === 0) return;

        let text = `🌟 *FLIGHT OPTIONS: ${origin} ➔ ${destination}*
📅 Date: ${new Date(departureDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}\n\n`;

        topOptions.forEach((f: any, i: number) => {
            const seg = f.Segments[0];
            const airline = seg[0].Airline.AirlineName;
            const flightNo = `${seg[0].Airline.AirlineCode}-${seg[0].Airline.FlightNumber}`;
            const dep = new Date(seg[0].Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const arr = new Date(seg[seg.length-1].Destination.ArrTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            text += `${i+1}. *${airline}* (${flightNo})\n   🕒 ${dep} - ${arr} | 💰 *₹${f.Fare.PublishedFare.toLocaleString()}*\n\n`;
        });

        text += `━━━━━━━━━━━━━━\nContact for booking! ✈️`;
        
        navigator.clipboard.writeText(text);
        alert('Top 3 options summary copied to clipboard!');
    };

    const handleWhatsAppShare = (flight: any) => {
        const segments = flight.Segments[0];
        const origin = segments[0].Origin.Airport;
        const destination = segments[segments.length-1].Destination.Airport;
        const depTime = new Date(segments[0].Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const date = new Date(segments[0].Origin.DepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const duration = formatDuration(segments);

        const text = encodeURIComponent(`✈️ *FLIGHT OPTION*
🏢 *${segments[0].Airline.AirlineName}* (${segments[0].Airline.AirlineCode}-${segments[0].Airline.FlightNumber})
📍 ${origin.AirportCode} ➔ ${destination.AirportCode}
📅 ${date} | 🕒 ${depTime} (${duration})
💰 *Fare: ₹${flight.Fare.PublishedFare.toLocaleString()}*`);
        window.open(`https://wa.me/?text=${text}`, '_blank');
    };

    const formatDuration = (segments: any[]) => {
        const start = new Date(segments[0].Origin.DepTime).getTime();
        const end = new Date(segments[segments.length - 1].Destination.ArrTime).getTime();
        const minutes = Math.max(0, Math.round((end - start) / 60000));
        return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    };

    const Filters = (
        <div className="space-y-4 font-sans text-xs">
            <div className="flex items-center justify-between px-1">
                <div className="text-[11px] font-bold uppercase text-slate-900">Filter</div>
                <button onClick={() => {
                    setMaxPrice(200000); setStopsFilter('all'); setAirlineFilter([]); setTimeFilter([]);
                }} className="text-[10px] text-blue-600">Clear all filters</button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-6">
                <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-3 text-left">Stops</div>
                    <div className="grid grid-cols-2 gap-2">
                        {[ ['0', '0'], ['1', '1'] ].map(([value, label]) => (
                            <button key={value} onClick={() => setStopsFilter(stopsFilter === value ? 'all' : value)}
                                className={cn('rounded border py-2 text-[11px] font-bold transition-all',
                                    stopsFilter === value ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-600')}>{label} ₹{Math.min(...currentLegResults.filter((f: any) => (f.Segments[0].length - 1) === parseInt(value)).map((f: any) => f.Fare.PublishedFare) || [0]).toLocaleString()}</button>
                        ))}
                    </div>
                </div>

                <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-3">Airlines</div>
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {allAirlines.map((airline) => {
                            const minPrice = Math.min(...currentLegResults.filter((f: any) => f.Segments[0][0].Airline.AirlineName === airline).map((f: any) => f.Fare.PublishedFare));
                            return (
                                <label key={airline} className="flex items-center justify-between cursor-pointer">
                                    <div className="flex items-center gap-2">
                                        <input type="checkbox" checked={airlineFilter.includes(airline)} onChange={() => setAirlineFilter((current) => current.includes(airline) ? current.filter((item) => item !== airline) : [...current, airline])} className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600" />
                                        <span className="text-[11px] text-slate-700">{airline}</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400">₹{minPrice.toLocaleString()}</span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-2">Fare Limit (PUB)</div>
                    <input type="range" min="6000" max="100000" step="500" value={maxPrice} onChange={(e) => setMaxPrice(parseInt(e.target.value))} className="w-full accent-blue-600 h-1.5" />
                    <div className="mt-1 flex justify-between text-[10px] font-bold text-slate-400">
                        <span>₹6,000</span>
                        <span>₹{maxPrice.toLocaleString()}</span>
                    </div>
                </div>

                <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-2">Flight Times</div>
                    <div className="space-y-1.5">
                        {[ ['early', 'Morning'], ['morning', 'Afternoon'], ['afternoon', 'Evening'], ['evening', 'Night'] ].map(([value, label]) => (
                            <label key={value} className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={timeFilter.includes(value)} onChange={() => setTimeFilter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value])} className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600" />
                                <span className="text-[11px] text-slate-500">{label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <TravelPage className="pb-12 font-sans overflow-x-hidden">
            <div className="mx-auto max-w-[1440px] px-4 md:px-6">
                
                {/* 1. Header Search Info & Tabs */}
                <div className="mb-6 space-y-4">
                    <div className="flex items-center gap-6 border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">1</span> Flight Search
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">2</span> Flight Results
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase opacity-40">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] text-slate-500">3</span> Passenger Details
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-3 text-[11px] font-bold text-slate-600">
                        <div className="flex gap-4">
                            <div className="bg-slate-50 px-3 py-1.5 rounded uppercase">Search Criteria</div>
                            <div className="px-3 py-1.5">{origin} → {destination}</div>
                            <div className="px-3 py-1.5 border-l border-slate-100">Departure: {new Date(departureDate).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            <div className="px-3 py-1.5 border-l border-slate-100">Passenger(s): {adults + children + infants}</div>
                        </div>
                        <div className="flex gap-2">
                            <button 
                                onClick={handleShareAllOptions} 
                                className="h-8 rounded border border-emerald-600 px-4 text-[10px] uppercase text-emerald-600 hover:bg-emerald-50 transition-colors flex items-center gap-2"
                            >
                                <Share2 size={12} /> Share Summary
                            </button>
                            <button onClick={() => navigate('/agent/flights')} className="h-8 rounded border border-blue-600 px-4 text-[10px] uppercase text-blue-600 hover:bg-blue-50 transition-colors">Modify Search</button>
                        </div>
                    </div>

                    {isRoundTrip && (
                        <div className="flex gap-2">
                            {['outbound', 'inbound'].map((tab) => (
                                <button key={tab} onClick={() => tab === 'inbound' && inboundResults.length === 0 ? null : setActiveTab(tab as any)}
                                    className={cn('h-10 rounded-t-lg px-8 text-xs font-bold uppercase transition-all',
                                        activeTab === tab ? 'bg-white border-x border-t border-slate-200 text-blue-600 -mb-[1px] z-10' : 'text-slate-400 hover:text-slate-600')}>
                                    {tab === 'outbound' ? 'Outbound' : 'Inbound'} Flight
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* 2. Main Content Grid (2 Columns) */}
                <div className="grid gap-6 lg:grid-cols-[280px,1fr]">
                    <div className="hidden lg:block shrink-0">{Filters}</div>

                    <div className="space-y-4">
                        {/* Comparison Highlight */}
                        <div className="grid grid-cols-3 gap-2">
                           {highlights.map((item) => (
                               <div key={item.id} className={cn("flex flex-col gap-1 rounded-lg border-2 p-3 transition-all", item.color === 'orange' ? "bg-orange-50/50 border-orange-100" : "bg-white border-slate-50")}>
                                   <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                                       {item.icon} {item.label}
                                   </div>
                                   <div className="text-sm font-bold text-slate-900">₹{item.price.toLocaleString()}</div>
                                   <div className="text-[10px] text-slate-400">{item.duration}</div>
                               </div>
                           ))}
                        </div>

                        {/* Flight Lists Columns */}
                        <div className={cn("grid gap-4", (isRoundTrip && inboundResults.length > 0) ? "xl:grid-cols-2" : "grid-cols-1")}>
                            {/* Outbound Column */}
                            <div className={cn("space-y-4", (isRoundTrip && inboundResults.length > 0 && activeTab !== 'outbound') ? "hidden xl:block" : "block")}>
                                {(isRoundTrip && inboundResults.length > 0) && (
                                    <div className="flex items-center justify-between px-2 py-1 bg-slate-100 rounded text-[10px] font-black uppercase text-slate-500 tracking-widest">
                                        <span>Outbound: {origin} → {destination}</span>
                                        <span>{outboundResults.length} Flights</span>
                                    </div>
                                )}
                                <FlightLegList 
                                    flights={outboundResults}
                                    activeSelection={selectedOutbound}
                                    onSelect={(f: any) => { setSelectedOutbound(f); if (isRoundTrip && inboundResults.length > 0) { setActiveTab('inbound'); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}
                                    leg="outbound"
                                />
                            </div>

                            {/* Inbound Column (Split View Only) */}
                            {(isRoundTrip && inboundResults.length > 0) && (
                                <div className={cn("space-y-4", activeTab !== 'inbound' ? "hidden xl:block" : "block")}>
                                    <div className="flex items-center justify-between px-2 py-1 bg-slate-100 rounded text-[10px] font-black uppercase text-slate-500 tracking-widest">
                                        <span>Inbound: {destination} → {origin}</span>
                                        <span>{inboundResults.length} Flights</span>
                                    </div>
                                    <FlightLegList 
                                        flights={inboundResults}
                                        activeSelection={selectedReturn}
                                        onSelect={(f: any) => setSelectedReturn(f)}
                                        leg="inbound"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Constant Bottom Selection Bar (For RoundTrip) */}
                {isRoundTrip && (selectedOutbound || selectedReturn) && (
                    <motion.div initial={{ y: 100 }} animate={{ y: 0 }} className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 p-4 shadow-2xl">
                        <div className="mx-auto max-w-5xl flex items-center justify-between">
                            <div className="flex gap-12">
                                {selectedOutbound && (
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded bg-emerald-50 flex items-center justify-center"><CheckCircle size={16} className="text-emerald-500" /></div>
                                        <div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase">Outbound Selected</div>
                                            <div className="text-xs font-bold text-slate-900">{selectedOutbound.Segments[0][0].Origin.Airport.CityCode} → {selectedOutbound.Segments[0][0].Destination.Airport.CityCode}</div>
                                        </div>
                                    </div>
                                )}
                                {selectedReturn && (
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded bg-emerald-50 flex items-center justify-center"><CheckCircle size={16} className="text-emerald-500" /></div>
                                        <div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase">Inbound Selected</div>
                                            <div className="text-xs font-bold text-slate-900">{selectedReturn.Segments[0][0].Origin.Airport.CityCode} → {selectedReturn.Segments[0][0].Destination.Airport.CityCode}</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-8">
                                <div className="text-right">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase">Total Estimated Fare</div>
                                    <div className="text-xl font-bold text-slate-900">₹{((selectedOutbound?.Fare?.PublishedFare || 0) + (selectedReturn?.Fare?.PublishedFare || 0)).toLocaleString()}</div>
                                </div>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={handleCopyFullTrip}
                                    className={cn(
                                        "flex h-12 items-center gap-2 rounded-full border-2 px-6 text-sm font-black uppercase tracking-widest transition-all",
                                        copiedIndex === 'full-trip' 
                                            ? "border-emerald-500 text-emerald-500 bg-emerald-50" 
                                            : "border-slate-200 text-slate-600 hover:border-blue-600 hover:text-blue-600"
                                    )}
                                >
                                    {copiedIndex === 'full-trip' ? <Check size={16} /> : <Copy size={16} />}
                                    {copiedIndex === 'full-trip' ? 'Copied' : 'Copy Details'}
                                </button>
                                <button
                                    onClick={() => handleProceedToBooking()}
                                    disabled={!selectedOutbound || (isRoundTrip && inboundResults.length > 0 && !selectedReturn) || isProceeding}
                                    className="travel-cta-primary h-12 rounded-full px-12 text-sm font-black uppercase tracking-[0.2em] disabled:opacity-40"
                                >
                                    {isProceeding ? 'Processing...' : 'Continue to Booking'}
                                </button>
                            </div>
                            </div>
                        </div>
                    </motion.div>
                )}
                
                {/* 3. Fare Rules Modal */}
                <AnimatePresence>
                    {showRulesModal && (
                        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                                className="w-full max-w-2xl max-h-[80vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
                                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                                            <ShieldCheck size={20} />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-black text-slate-900">Fare Policy & Rules</h3>
                                            <p className="text-xs font-bold text-slate-400 uppercase">Flight Identification & Restrictions</p>
                                        </div>
                                    </div>
                                    <button onClick={() => { setShowRulesModal(false); setFareRulesData(null); }} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"><X size={20} /></button>
                                </div>
                                
                                <div className="p-6 overflow-y-auto space-y-6">
                                    {isRulesLoading ? (
                                        <div className="flex flex-col items-center justify-center py-12 gap-4">
                                            <div className="h-8 w-8 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
                                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Fetching live fare rules...</div>
                                        </div>
                                    ) : fareRulesData ? (
                                        <div className="space-y-6">
                                            {/* Handle both FareRules array and single Rule property */}
                                            {(fareRulesData.FareRules || (fareRulesData.Response?.FareRules) || [])?.map((rule: any, idx: number) => (
                                                <div key={idx} className="space-y-2">
                                                    <div className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-1 rounded inline-block">
                                                        {rule.FareRuleDetail || rule.Origin || 'Fare Policy'}
                                                    </div>
                                                    <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-lg border border-slate-100 shadow-inner">
                                                        {rule.FareRuleText || rule.FareRuleDetail}
                                                    </div>
                                                </div>
                                            ))}
                                            {/* Fallback if rules is empty but has a message */}
                                            {(!fareRulesData.FareRules && !fareRulesData.Response?.FareRules) && (
                                                <div className="text-center py-8">
                                                    <div className="mx-auto h-12 w-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-3">
                                                        <FileText size={24} />
                                                    </div>
                                                    <p className="text-sm text-slate-500 italic">No specific rule text available for this fare in the current response.</p>
                                                    <p className="text-[10px] text-slate-300 mt-1 uppercase font-bold tracking-tighter">Reference Index: {fareRulesData.ResultIndex || 'N/A'}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-slate-400 text-sm">
                                            <HelpCircle size={32} className="mx-auto mb-4 opacity-20" />
                                            Failed to load fare rules. Please close and try again.
                                        </div>
                                    )}
                                </div>

                                <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                                    <button onClick={() => { setShowRulesModal(false); setFareRulesData(null); }} className="px-6 py-2 bg-slate-900 text-white text-xs font-black uppercase rounded-lg hover:bg-slate-800 transition-colors">Close Rules</button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </TravelPage>
    );
};
