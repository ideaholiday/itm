

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingService } from '../../services/bookingService';
import { agentService } from '../../services/agentService';
import { currencyService } from '../../services/currencyService';
import { inventoryService } from '../../services/inventoryService';
import { Booking, Quote, ItineraryItem, OperatorInventoryItem } from '../../types';
import {
    Briefcase, Calendar, Clock, AlertTriangle, RefreshCw,
    ArrowRight, FileText, PlayCircle, Book, DollarSign,
    MapPin, User, Car, Camera, Hotel, CheckCircle2,
    TrendingUp, Package, ChevronRight, AlertCircle, Phone, Plus, Activity, Plane, Wallet, Search
} from 'lucide-react';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

export const OperatorDashboard: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // Data State
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [quotes, setQuotes] = useState<Quote[]>([]);
    const [inventoryStats, setInventoryStats] = useState({ total: 0, pending: 0, rejected: 0 });
    const [stats, setStats] = useState({
        totalQuotes: 0,
        activeQuotes: 0,
        confirmedQuotes: 0,
        totalRevenue: 0,
        conversionRate: 0
    });
    const [activeList, setActiveList] = useState<'QUOTES' | 'BOOKINGS'>('QUOTES');
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // Operational View State
    const [todaysTasks, setTodaysTasks] = useState<{
        time: string;
        type: string;
        name: string;
        guest: string;
        pax: number;
        ref: string;
        id: string;
        location?: string;
        status: string;
        driverAssigned: boolean;
        contact: string;
    }[]>([]);

    useEffect(() => {
        loadData();
    }, [user]);

    const loadData = () => {
        if (user) {
            setIsLoading(true);
            Promise.all([
                bookingService.getBookingsForOperator(user.id),
                agentService.getOperatorAssignments(user.id),
                inventoryService.getItemsByOperator(user.id),
                agentService.getStats(user.id)
            ]).then(([bookingData, quoteData, inventoryData, agentStats]) => {
                setStats(agentStats);

                setBookings(bookingData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
                setQuotes(quoteData.sort((a, b) => new Date(b.travelDate).getTime() - new Date(a.travelDate).getTime()));

                setInventoryStats({
                    total: inventoryData.length,
                    pending: inventoryData.filter(i => i.status === 'PENDING_APPROVAL').length,
                    rejected: inventoryData.filter(i => i.status === 'REJECTED').length
                });

                processTodaysTasks(bookingData);
                setIsLoading(false);
            }).catch(err => {
                console.error("Dashboard Load Error:", err);
                setIsLoading(false);
            });
        }
    };

    const processTodaysTasks = (allBookings: Booking[]) => {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        const tasks: any[] = [];

        allBookings.forEach(b => {
            if (['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status)) {
                const startDate = new Date(b.travelDate);

                b.itinerary?.forEach((day: ItineraryItem) => {
                    const serviceDate = new Date(startDate);
                    serviceDate.setDate(startDate.getDate() + (day.day - 1));

                    if (serviceDate.toISOString().split('T')[0] === todayStr) {
                        day.services?.forEach(svc => {
                            const isMyService = !b.operatorId || b.operatorId === user?.id;
                            if (isMyService) {
                                tasks.push({
                                    time: svc.meta?.startTime || '09:00', // Default if missing
                                    type: svc.type,
                                    name: svc.name,
                                    guest: b.travelers?.[0] ? `${b.travelers[0].firstName} ${b.travelers[0].lastName}` : 'Guest',
                                    pax: b.paxCount,
                                    ref: b.uniqueRefNo,
                                    id: b.id,
                                    location: b.destination,
                                    status: b.status,
                                    driverAssigned: !!b.driverDetails, // Fleet logic
                                    contact: b.travelers?.[0]?.phone || '' // Assuming we had traveler phone
                                });
                            }
                        });
                    }
                });
            }
        });

        // Sort by time
        setTodaysTasks(tasks.sort((a, b) => a.time.localeCompare(b.time)));
    };

    if (!user) return null;

    // --- DERIVED METRICS ---

    const pendingQuotes = quotes.filter(q => q.operatorStatus === 'ASSIGNED' || q.operatorStatus === 'PENDING');
    const pendingBookings = bookings.filter(b => b.operatorStatus === 'ASSIGNED');
    const actionItems = [...pendingQuotes, ...pendingBookings];

    const activeJobs = bookings.filter(b => b.status === 'IN_PROGRESS');

    const calculateEarnings = (statusList: string[]) => {
        return bookings.reduce((sum, b) => {
            if (statusList.includes(b.status)) {
                const rawPrice = b.operatorPrice !== undefined ? b.operatorPrice : (b.netCostVisibleToOperator ? b.netCost : 0);
                return sum + currencyService.convert(rawPrice, b.currency || 'INR', 'INR');
            }
            return sum;
        }, 0);
    };

    const realizedEarnings = calculateEarnings(['COMPLETED']);
    const pipelineEarnings = calculateEarnings(['CONFIRMED', 'IN_PROGRESS']);


    return (
        <div className="container mx-auto px-4 py-8 pb-24">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-brand-600 to-amber-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-200">
                            <Briefcase size={20} />
                        </div>
                        Operations Center
                    </h1>
                    <p className="text-slate-500 mt-1">
                        {user.assignedDestinations?.length
                            ? `Managing ${user.assignedDestinations.length} Regions`
                            : 'Manage your ground operations and fleet.'}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link to="/operator/inventory" className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-50 transition shadow-sm">
                        <Package size={18} /> Inventory
                    </Link>
                    <Link to="/operator/work-queue" className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition shadow-sm">
                        <Clock size={18} /> View Queue
                    </Link>
                </div>
            </div>

            {/* KPI STATS ROW */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {/* 1. Wallet Balance (Agent Feature) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300">
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-emerald-50/50 to-transparent"></div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-slate-500 mb-1">Wallet Balance</p>
                        <h3 className="text-2xl font-bold text-slate-900">₹ {(user.walletBalance || 0).toLocaleString()}</h3>
                        <Link to="/agent/wallet" className="text-xs text-brand-600 font-bold mt-1 flex items-center gap-1 hover:underline">
                            Add Funds <ChevronRight size={10} />
                        </Link>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500 text-white shadow-sm group-hover:scale-110 transition-transform relative z-10">
                        <Wallet size={24} />
                    </div>
                </div>

                {/* 2. Operational Needs (Operator Feature) */}
                <div className={`bg-white p-6 rounded-xl shadow-sm border ${actionItems.length > 0 ? "border-amber-200 ring-1 ring-amber-100" : "border-slate-200"} flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300`}>
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-amber-50/50 to-transparent"></div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-slate-500 mb-1">Pending Review</p>
                        <h3 className="text-2xl font-bold text-slate-900">{actionItems.length} Requests</h3>
                        <Link to="/operator/work-queue" className="text-xs text-amber-600 font-bold mt-1 flex items-center gap-1 hover:underline">
                            View Queue <ChevronRight size={10} />
                        </Link>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-500 text-white shadow-sm group-hover:scale-110 transition-transform relative z-10">
                        <AlertCircle size={24} />
                    </div>
                </div>

                {/* 3. Total Sales (Agent Feature) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300">
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-purple-50/50 to-transparent"></div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-slate-500 mb-1">Total Sales</p>
                        <h3 className="text-2xl font-bold text-slate-900">₹ {stats.totalRevenue.toLocaleString()}</h3>
                        <p className="text-xs text-slate-400 mt-1">Gross Selling Price</p>
                    </div>
                    <div className="p-3 rounded-xl bg-purple-500 text-white shadow-sm group-hover:scale-110 transition-transform relative z-10">
                        <DollarSign size={24} />
                    </div>
                </div>

                {/* 4. Live Jobs (Operator Feature) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300">
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-blue-50/50 to-transparent"></div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-slate-500 mb-1">Live Operations</p>
                        <h3 className="text-2xl font-bold text-slate-900">{activeJobs.length} Active</h3>
                        <p className="text-xs text-slate-400 mt-1">Currently in progress</p>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-500 text-white shadow-sm group-hover:scale-110 transition-transform relative z-10">
                        <PlayCircle size={24} />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* LEFT COLUMN: 2/3 */}
                <div className="lg:col-span-2 space-y-8">

                    {/* 1. RECENT ACTIVITY (Direct Inject from Agent Features) */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50">
                            <div className="flex gap-4">
                                <button
                                    onClick={() => setActiveList('QUOTES')}
                                    className={`text-sm font-bold pb-1 border-b-2 transition ${activeList === 'QUOTES' ? 'text-brand-600 border-brand-600' : 'text-slate-500 border-transparent hover:text-slate-700'}`}
                                >
                                    My Quotes
                                </button>
                                <button
                                    onClick={() => setActiveList('BOOKINGS')}
                                    className={`text-sm font-bold pb-1 border-b-2 transition ${activeList === 'BOOKINGS' ? 'text-brand-600 border-brand-600' : 'text-slate-500 border-transparent hover:text-slate-700'}`}
                                >
                                    My Bookings
                                </button>
                            </div>
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-64">
                                    <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                    <input
                                        type="text"
                                        placeholder={activeList === 'QUOTES' ? "Search quotes..." : "Search bookings..."}
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-white text-slate-500 border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3 font-semibold">Ref No</th>
                                        {activeList === 'BOOKINGS' && <th className="px-6 py-3 font-semibold">Guest</th>}
                                        <th className="px-6 py-3 font-semibold">Destination</th>
                                        <th className="px-6 py-3 font-semibold">Status</th>
                                        <th className="px-6 py-3 font-semibold text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {activeList === 'QUOTES' ? (
                                        (searchTerm ? quotes.filter(q => q.uniqueRefNo?.toLowerCase().includes(searchTerm.toLowerCase()) || q.destination?.toLowerCase().includes(searchTerm.toLowerCase())) : quotes.slice(0, 5)).map((quote) => (
                                            <tr key={quote.id} className="hover:bg-slate-50 transition">
                                                <td className="px-6 py-4 font-mono text-slate-600 font-medium">{quote.uniqueRefNo}</td>
                                                <td className="px-6 py-4 font-medium text-slate-900">{quote.destination}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${quote.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                                                        quote.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                                                            'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {quote.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Link to={`/quote/${quote.id}`} className="text-brand-600 hover:text-brand-800 font-medium text-xs">
                                                        Open
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        (searchTerm ? bookings.filter(b => b.uniqueRefNo?.toLowerCase().includes(searchTerm.toLowerCase()) || b.destination?.toLowerCase().includes(searchTerm.toLowerCase())) : bookings.slice(0, 5)).map((booking) => (
                                            <tr key={booking.id} className="hover:bg-slate-50 transition">
                                                <td className="px-6 py-4 font-mono text-slate-600 font-medium">{booking.uniqueRefNo}</td>
                                                <td className="px-6 py-4 font-medium text-slate-900">
                                                    {booking.travelers?.[0] ? `${booking.travelers[0].firstName} ${booking.travelers[0].lastName}` : 'Guest'}
                                                </td>
                                                <td className="px-6 py-4 text-slate-600">{booking.destination}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                                                        booking.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                                                            'bg-slate-100 text-slate-600'
                                                        }`}>
                                                        {booking.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Link to={`/booking/${booking.id}`} className="text-brand-600 hover:text-brand-800 font-medium text-xs">
                                                        Manage
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-3 border-t border-slate-100 bg-slate-50 text-center">
                            <Link to="/agent/history" className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center justify-center gap-1">
                                View Full Transaction History <ChevronRight size={12} />
                            </Link>
                        </div>
                    </div>

                    {/* 2. PRIORITY ACTION FEED (Operational) */}
                    {actionItems.length > 0 && (
                        <div className="bg-white rounded-xl shadow-sm border border-amber-100 overflow-hidden">
                            <div className="bg-amber-50 px-6 py-3 border-b border-amber-100 flex justify-between items-center">
                                <h3 className="font-bold text-amber-900 flex items-center gap-2 text-sm">
                                    <AlertTriangle size={16} /> Needs Attention
                                </h3>
                                <span className="text-xs font-bold bg-white text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                                    {actionItems.length} Requests
                                </span>
                            </div>
                            <div className="divide-y divide-amber-50">
                                {actionItems.slice(0, 3).map((item: any, idx) => (
                                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-amber-50/50 transition group">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg ${item.type === 'QUOTE' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                                                {item.type === 'QUOTE' ? <FileText size={18} /> : <Briefcase size={18} />}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800 text-sm">
                                                    {item.type === 'QUOTE' ? 'Pricing Request' : 'Booking Confirmation'}
                                                    <span className="font-normal text-slate-500 ml-1">#{item.uniqueRefNo}</span>
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {item.destination} • {item.paxCount} Pax • Travel: {item.travelDate}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => navigate(item.type === 'QUOTE' ? `/quote/${item.id}` : `/booking/${item.id}`)}
                                            className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600 transition"
                                        >
                                            Review
                                        </button>
                                    </div>
                                ))}
                                {actionItems.length > 3 && (
                                    <div className="p-2 text-center border-t border-amber-50 bg-amber-50/30">
                                        <Link to="/operator/work-queue" className="text-xs font-bold text-amber-700 hover:underline">
                                            View {actionItems.length - 3} more pending items
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 2. LIVE OPERATIONS TIMELINE */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[400px]">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <Calendar size={18} className="text-brand-600" /> Today's Operations
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Assigned</span>
                                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Missing Driver</span>
                            </div>
                        </div>

                        <div className="p-0">
                            {todaysTasks.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                    <Clock size={48} className="mb-3 opacity-20" />
                                    <p className="font-medium">No operations scheduled for today.</p>
                                    <p className="text-xs">Enjoy the downtime!</p>
                                </div>
                            ) : (
                                <div className="relative">
                                    {/* Vertical Line */}
                                    <div className="absolute left-8 top-6 bottom-6 w-0.5 bg-slate-100 z-0"></div>

                                    {todaysTasks.map((task, idx) => (
                                        <div key={idx} className="relative z-10 flex items-start gap-4 p-4 hover:bg-slate-50 transition group border-b border-slate-50 last:border-0">
                                            {/* Time Bubble */}
                                            <div className="w-16 flex flex-col items-end shrink-0">
                                                <span className="font-bold text-slate-700 text-sm">{task.time}</span>
                                                <span className="text-[10px] text-slate-400 uppercase tracking-wider">{task.type}</span>
                                            </div>

                                            {/* Status Dot */}
                                            <div className={`w-3 h-3 rounded-full mt-1.5 ring-4 ring-white ${task.driverAssigned ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></div>

                                            {/* Details */}
                                            <div className="flex-1 min-w-0 bg-white border border-slate-100 p-3 rounded-lg shadow-sm group-hover:border-slate-300 transition">
                                                <div className="flex justify-between items-start mb-1">
                                                    <h4 className="font-bold text-slate-900 text-sm truncate">{task.name}</h4>
                                                    <Link to={`/booking/${task.id}`} className="text-slate-300 hover:text-brand-600 transition">
                                                        <ArrowRight size={16} />
                                                    </Link>
                                                </div>

                                                <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1 mb-2">
                                                    <span className="flex items-center gap-1"><User size={12} /> {task.guest} ({task.pax})</span>
                                                    <span className="flex items-center gap-1 font-mono bg-slate-100 px-1 rounded">#{task.ref}</span>
                                                </div>

                                                {!task.driverAssigned ? (
                                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-50">
                                                        <span className="text-[10px] font-bold text-red-600 flex items-center gap-1">
                                                            <AlertCircle size={10} /> Driver Not Assigned
                                                        </span>
                                                        <Link to={`/booking/${task.id}`} className="text-[10px] font-bold text-brand-600 hover:underline">
                                                            Assign Now
                                                        </Link>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1 mt-2 text-[10px] text-green-600 font-bold bg-green-50 px-2 py-1 rounded w-fit">
                                                        <Car size={10} /> Driver Ready
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                </div>

                {/* RIGHT COLUMN: 1/3 */}
                <div className="lg:col-span-1 space-y-8">

                    {/* Inventory Health */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Package size={18} /> Inventory Health
                        </h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-slate-600">Total Products</span>
                                <span className="font-bold text-slate-900">{inventoryStats.total}</span>
                            </div>

                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden flex">
                                <div className="bg-green-500 h-full" style={{ width: `${(inventoryStats.total - inventoryStats.pending - inventoryStats.rejected) / inventoryStats.total * 100}%` }}></div>
                                <div className="bg-amber-500 h-full" style={{ width: `${inventoryStats.pending / inventoryStats.total * 100}%` }}></div>
                                <div className="bg-red-500 h-full" style={{ width: `${inventoryStats.rejected / inventoryStats.total * 100}%` }}></div>
                            </div>

                            <div className="flex gap-2 text-[10px] font-bold uppercase text-slate-400">
                                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Active</div>
                                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div> Reviewing ({inventoryStats.pending})</div>
                                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Rejected ({inventoryStats.rejected})</div>
                            </div>

                            {inventoryStats.rejected > 0 && (
                                <div className="bg-red-50 p-3 rounded-lg border border-red-100 text-xs text-red-700">
                                    <strong>Action Needed:</strong> {inventoryStats.rejected} items were rejected by Admin.
                                    <Link to="/operator/inventory" className="underline ml-1 font-bold">Fix Now</Link>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* UNIFIED QUICK ACTIONS & TOOLS */}
                    <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                        <div className="bg-slate-900 px-6 py-4">
                            <h3 className="font-bold text-white flex items-center gap-2">
                                <Activity size={18} className="text-brand-400" /> Actions & Tools
                            </h3>
                        </div>
                        
                        <div className="p-4 space-y-4">
                            {/* Booking Tools */}
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Booking Suite</p>
                                <div className="grid grid-cols-1 gap-1.5">
                                    <Link to="/agent/flights" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-brand-50 hover:text-brand-700 transition group">
                                        <span className="flex items-center gap-3 text-sm font-bold text-slate-700 group-hover:text-brand-700">
                                            <Plane size={16} /> Flight Search
                                        </span>
                                        <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                    <Link to="/agent/hotels" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-brand-50 hover:text-brand-700 transition group">
                                        <span className="flex items-center gap-3 text-sm font-bold text-slate-700 group-hover:text-brand-700">
                                            <Hotel size={16} /> Hotel Booking
                                        </span>
                                        <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                    <Link to="/agent/tour-wizard" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-brand-50 hover:text-brand-700 transition group">
                                        <span className="flex items-center gap-3 text-sm font-bold text-slate-700 group-hover:text-brand-700">
                                            <MapPin size={16} /> Tour Wizard
                                        </span>
                                        <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                    <Link to="/agent/builder" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-brand-50 hover:text-brand-700 transition group">
                                        <span className="flex items-center gap-3 text-sm font-bold text-slate-700 group-hover:text-brand-700">
                                            <Plus size={16} /> Smart Builder
                                        </span>
                                        <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                </div>
                            </div>

                            {/* Financial Tools */}
                            <div className="pt-2 border-t border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Financial & History</p>
                                <div className="grid grid-cols-1 gap-1.5">
                                    <Link to="/agent/wallet" className="flex items-center justify-between p-2.5 bg-emerald-50/50 rounded-lg hover:bg-emerald-50 transition group border border-transparent hover:border-emerald-100">
                                        <span className="flex items-center gap-3 text-sm font-bold text-emerald-900">
                                            <Wallet size={16} /> Wallet & Payments
                                        </span>
                                        <ChevronRight size={14} className="text-emerald-400" />
                                    </Link>
                                    <Link to="/agent/history" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100 transition group">
                                        <span className="flex items-center gap-3 text-sm font-bold text-slate-700">
                                            <RefreshCw size={16} /> Transaction History
                                        </span>
                                    </Link>
                                </div>
                            </div>

                            {/* Operator Tools */}
                            <div className="pt-2 border-t border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Operation Center</p>
                                <div className="grid grid-cols-1 gap-1.5">
                                    <Link to="/operator/inventory" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                        <span className="flex items-center gap-3 text-sm font-medium text-slate-700">
                                            <Plus size={16} /> Inventory Manager
                                        </span>
                                    </Link>
                                    <Link to="/operator/guidebook" className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                                        <span className="flex items-center gap-3 text-sm font-medium text-slate-700">
                                            <Book size={16} /> Operating Guide
                                        </span>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50 p-4 border-t border-slate-100">
                            <p className="text-[10px] text-slate-400 font-bold mb-2">OPERATIONS SUPPORT</p>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-lg shadow-sm">
                                    <Phone size={16} className="text-brand-600" />
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 font-bold leading-none">Need Help?</p>
                                    <p className="text-sm font-black text-slate-900">+91 9696 777 391</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};