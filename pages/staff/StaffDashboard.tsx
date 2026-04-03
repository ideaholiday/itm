
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingService } from '../../services/bookingService';
import { adminService } from '../../services/adminService';
import { Booking, User as UserType } from '../../types';
import { BRANDING } from '../../constants';
import {
    ClipboardList,
    Calendar,
    AlertTriangle,
    CheckCircle,
    Clock,
    Plane,
    ArrowRight,
    Search,
    Plus,
    User,
    MapPin,
    Loader2,
    Scan,
    Hotel,
    Users,
    Briefcase,
    Layers,
    Globe,
    Building2,
    FileText,
    Activity
} from 'lucide-react';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

// Explicit styling maps to prevent Tailwind purge issues
const STYLE_MAP = {
    blue: {
        active: 'bg-blue-50 border-blue-500 ring-1 ring-blue-500',
        inactive: 'bg-white border-slate-200 hover:border-blue-300',
        text: 'group-hover:text-blue-600',
        iconActive: 'bg-blue-600 text-white',
        iconInactive: 'bg-blue-50 text-blue-600'
    },
    green: {
        active: 'bg-green-50 border-green-500 ring-1 ring-green-500',
        inactive: 'bg-white border-slate-200 hover:border-green-300',
        text: 'group-hover:text-green-600',
        iconActive: 'bg-green-600 text-white',
        iconInactive: 'bg-green-50 text-green-600'
    },
    red: {
        active: 'bg-red-50 border-red-500 ring-1 ring-red-500',
        inactive: 'bg-white border-slate-200 hover:border-red-300',
        text: 'group-hover:text-red-600',
        iconActive: 'bg-red-600 text-white',
        iconInactive: 'bg-red-50 text-red-600'
    },
    purple: {
        active: 'bg-purple-50 border-purple-500 ring-1 ring-purple-500',
        inactive: 'bg-white border-slate-200 hover:border-purple-300',
        text: 'group-hover:text-purple-600',
        iconActive: 'bg-purple-600 text-white',
        iconInactive: 'bg-purple-50 text-purple-600'
    }
};

export const StaffDashboard: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [agentMap, setAgentMap] = useState<Record<string, UserType>>({});
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState<'INBOX' | 'LIVE' | 'ISSUES' | 'ALL'>('INBOX');
    const [loading, setLoading] = useState(true);

    // Load Data
    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                // Fetch bookings and users in parallel
                const [bookingData, userData] = await Promise.all([
                    bookingService.getAllBookings(),
                    adminService.getUsers()
                ]);

                if (bookingData && Array.isArray(bookingData)) {
                    // Sort by creation date descending
                    bookingData.sort((a, b) => {
                        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                        return dateB - dateA;
                    });
                    setBookings(bookingData);
                } else {
                    setBookings([]);
                }

                if (userData && Array.isArray(userData)) {
                    const map: Record<string, UserType> = {};
                    userData.forEach(u => {
                        map[u.id] = u;
                    });
                    setAgentMap(map);
                }
            } catch (err: any) {
                console.error("Staff Dashboard Data Load Error:", err);
                setBookings([]);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    // Helper to safely get guest name
    const getGuestName = (b: Booking) => {
        if (b.travelers && b.travelers.length > 0) {
            return `${b.travelers[0].firstName} ${b.travelers[0].lastName}`.trim();
        }
        return 'Guest';
    };

    if (!user) return null;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <Loader2 className="w-10 h-10 text-brand-600 animate-spin mb-4" />
                <p className="text-slate-500 font-medium">Loading Operations Console...</p>
            </div>
        );
    }

    // --- DATA PROCESSING ---
    const todayStr = new Date().toISOString().split('T')[0];
    const todayDate = new Date();

    // 1. Logistics (Arrivals/Departures Today)
    // SAFE GUARD: Check b.status exists before calling includes
    const arrivalsToday = bookings.filter(b => b.travelDate === todayStr && !(b.status || '').includes('CANCEL'));

    // 2. Buckets
    const inbox = bookings.filter(b => b.status === 'REQUESTED');

    const liveOps = bookings.filter(b => {
        const s = b.status || ''; // SAFE GUARD
        if (s === 'CANCELLED_NO_REFUND' || s === 'CANCELLED_WITH_REFUND' || s === 'REJECTED') return false;
        if (s === 'IN_PROGRESS') return true;
        // Upcoming in next 7 days
        const travelDate = new Date(b.travelDate);
        const diff = travelDate.getTime() - todayDate.getTime();
        const days = Math.ceil(diff / (1000 * 3600 * 24));
        return days >= 0 && days <= 7;
    }).sort((a, b) => new Date(a.travelDate).getTime() - new Date(b.travelDate).getTime());

    const issues = bookings.filter(b => {
        const s = b.status || ''; // SAFE GUARD
        const isCancel = s === 'CANCELLATION_REQUESTED';
        const isDeclined = b.operatorStatus === 'DECLINED';
        const isPaymentRisk = b.balanceAmount > 0 && s !== 'CANCELLED_NO_REFUND' && s !== 'CANCELLED_WITH_REFUND' && (new Date(b.travelDate).getTime() - todayDate.getTime() < 15 * 86400000);
        return isCancel || isDeclined || isPaymentRisk;
    });

    // Filter Logic
    let displayList: Booking[] = [];
    if (activeTab === 'INBOX') displayList = inbox;
    else if (activeTab === 'LIVE') displayList = liveOps;
    else if (activeTab === 'ISSUES') displayList = issues;
    else displayList = bookings; // ALL

    if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        displayList = displayList.filter(b => {
            const guestName = getGuestName(b).toLowerCase();
            const agent = agentMap[b.agentId];
            const agencyName = (agent?.agentBranding?.agencyName || agent?.companyName || b.agentName || '').toLowerCase();
            return (
                (b.uniqueRefNo?.toLowerCase() || '').includes(lower) ||
                (b.destination?.toLowerCase() || '').includes(lower) ||
                (b.agentName?.toLowerCase() || '').includes(lower) ||
                agencyName.includes(lower) ||
                guestName.includes(lower)
            );
        });
    }

    const StatCard = ({ title, count, color, icon, onClick, active }: { title: string, count: number, color: keyof typeof STYLE_MAP, icon: any, onClick: () => void, active: boolean }) => {
        const animated = useAnimatedCounter(count, 1200);
        const styles = STYLE_MAP[color];
        return (
            <div
                onClick={onClick}
                className={`p-5 rounded-xl border cursor-pointer transition-all hover:shadow-lg flex items-center justify-between group ${active ? styles.active : styles.inactive
                    }`}
            >
                <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{title}</p>
                    <h3 className={`text-2xl font-extrabold text-slate-900 ${styles.text}`}>{animated}</h3>
                </div>
                <div className={`p-3 rounded-lg ${active ? styles.iconActive : styles.iconInactive} group-hover:scale-110 transition-transform`}>
                    {icon}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6 pb-12 w-full max-w-7xl mx-auto">

            {/* 1. BRANDED HEADER & STAFF INFO */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    {/* Left: Staff Greeting */}
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-brand-200">
                            {user.name.charAt(0)}
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">
                                Hello, <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600">{user.name}</span>
                            </h1>
                            <p className="text-slate-500 text-sm flex items-center gap-2">
                                <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-bold uppercase">Staff Active</span>
                                <span>•</span>
                                <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                            </p>
                        </div>
                    </div>

                    {/* Right: Company Branding */}
                    <div className="flex items-center gap-4 bg-slate-50 px-6 py-3 rounded-xl border border-slate-100">
                        <div className="text-right hidden sm:block">
                            <h2 className="font-bold text-slate-900 text-sm">{BRANDING.legalName}</h2>
                            <p className="text-xs text-slate-500">Operations Panel</p>
                        </div>
                        {BRANDING.logoUrl ? (
                            <img src={BRANDING.logoUrl} alt="Logo" className="h-10 w-auto object-contain" />
                        ) : (
                            <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center text-white shadow-sm">
                                <Globe size={20} />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 2. QUICK ACTIONS GRID */}
            <div>
                <h3 className="font-bold text-slate-800 mb-3 ml-1 text-sm uppercase tracking-wide">Quick Actions</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Link to="/agent/create" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-brand-400 hover:shadow-md transition flex flex-col items-center gap-2 group text-center">
                        <div className="bg-brand-50 text-brand-600 p-3 rounded-full group-hover:scale-110 transition-transform">
                            <Plus size={20} />
                        </div>
                        <span className="font-bold text-slate-700 text-sm">Create Quote</span>
                    </Link>

                    <Link to="/admin/visiting-cards" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-purple-400 hover:shadow-md transition flex flex-col items-center gap-2 group text-center">
                        <div className="bg-purple-50 text-purple-600 p-3 rounded-full group-hover:scale-110 transition-transform">
                            <Scan size={20} />
                        </div>
                        <span className="font-bold text-slate-700 text-sm">Scan Cards</span>
                    </Link>

                    <Link to="/admin/hotels" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-blue-400 hover:shadow-md transition flex flex-col items-center gap-2 group text-center">
                        <div className="bg-blue-50 text-blue-600 p-3 rounded-full group-hover:scale-110 transition-transform">
                            <Hotel size={20} />
                        </div>
                        <span className="font-bold text-slate-700 text-sm">Inventory</span>
                    </Link>

                    <Link to="/admin/agents" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-emerald-400 hover:shadow-md transition flex flex-col items-center gap-2 group text-center">
                        <div className="bg-emerald-50 text-emerald-600 p-3 rounded-full group-hover:scale-110 transition-transform">
                            <Users size={20} />
                        </div>
                        <span className="font-bold text-slate-700 text-sm">Agents</span>
                    </Link>
                </div>
            </div>

            {/* 3. OPERATIONS SEARCH */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="bg-slate-100 p-2 rounded-lg text-slate-500">
                    <ClipboardList size={20} />
                </div>
                <div className="relative flex-1">
                    <Search size={18} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search Booking Ref, Guest Name, or Agent..."
                        className="w-full pl-8 py-2 text-sm outline-none placeholder-slate-400 font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* 4. KPI STATS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard
                    title="Inbox / Requests"
                    count={inbox.length}
                    color="blue"
                    icon={<Clock size={24} />}
                    active={activeTab === 'INBOX'}
                    onClick={() => setActiveTab('INBOX')}
                />
                <StatCard
                    title="Live Operations"
                    count={liveOps.length}
                    color="green"
                    icon={<Plane size={24} />}
                    active={activeTab === 'LIVE'}
                    onClick={() => setActiveTab('LIVE')}
                />
                <StatCard
                    title="Attention Needed"
                    count={issues.length}
                    color="red"
                    icon={<AlertTriangle size={24} />}
                    active={activeTab === 'ISSUES'}
                    onClick={() => setActiveTab('ISSUES')}
                />
                <StatCard
                    title="Total Bookings"
                    count={bookings.length}
                    color="purple"
                    icon={<Layers size={24} />}
                    active={activeTab === 'ALL'}
                    onClick={() => setActiveTab('ALL')}
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

                {/* MAIN LIST */}
                <div className="xl:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                        <h3 className="font-bold text-lg text-slate-800">
                            {activeTab === 'INBOX' ? 'New Booking Requests' :
                                activeTab === 'LIVE' ? 'Upcoming & Active Trips' :
                                    activeTab === 'ISSUES' ? 'Issues & Alerts' : 'All Bookings'}
                        </h3>
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{displayList.length} items</span>
                    </div>

                    {displayList.length === 0 ? (
                        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-12 text-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                                <CheckCircle size={32} />
                            </div>
                            <h3 className="text-slate-900 font-bold">All Caught Up!</h3>
                            <p className="text-slate-500 text-sm">No bookings found in this category.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {displayList.map(b => {
                                const isLatePay = b.balanceAmount > 0 && activeTab === 'ISSUES';
                                const isOpDeclined = b.operatorStatus === 'DECLINED';
                                const guestName = getGuestName(b);

                                // SAFE STATUS ACCESS: Guard against undefined status
                                const status = b.status || 'REQUESTED';

                                return (
                                    <div key={b.id} onClick={() => navigate(`/booking/${b.id}`)} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group relative overflow-hidden">
                                        {/* Status Stripe */}
                                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${isOpDeclined || status.includes('CANCEL') ? 'bg-red-500' :
                                                status === 'IN_PROGRESS' ? 'bg-blue-500' :
                                                    status === 'CONFIRMED' ? 'bg-green-500' : 'bg-amber-500'
                                            }`}></div>

                                        <div className="flex flex-col md:flex-row justify-between gap-4 ml-2">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{b.uniqueRefNo}</span>
                                                    <span className="text-xs font-bold text-brand-600 uppercase tracking-wide">{b.destination}</span>
                                                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                                                            status === 'REQUESTED' ? 'bg-amber-100 text-amber-700' :
                                                                'bg-slate-100 text-slate-600'
                                                        }`}>{status.replace('_', ' ')}</span>
                                                </div>
                                                <h4 className="font-bold text-slate-900 text-lg">{guestName}</h4>
                                                <div className="flex items-center gap-4 text-sm text-slate-500 mt-2">
                                                    <span className="flex items-center gap-1"><Calendar size={14} /> {new Date(b.travelDate).toLocaleDateString()}</span>
                                                    <span className="flex items-center gap-1"><User size={14} /> {b.paxCount} Pax</span>
                                                    <span className="flex items-center gap-1" title={b.agentName}>
                                                        <Briefcase size={14} /> 
                                                        <span className="font-bold text-slate-700">
                                                            {agentMap[b.agentId]?.agentBranding?.agencyName || agentMap[b.agentId]?.companyName || b.agentName}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="text-right flex flex-col items-end justify-center min-w-[140px]">
                                                {activeTab === 'INBOX' && (
                                                    <span className="inline-block bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full mb-2">New Request</span>
                                                )}
                                                {isOpDeclined && (
                                                    <span className="inline-block bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full mb-2">Ops Declined</span>
                                                )}
                                                {isLatePay && (
                                                    <span className="inline-block bg-orange-100 text-orange-800 text-xs font-bold px-3 py-1 rounded-full mb-2">Payment Due</span>
                                                )}

                                                <div className="text-sm font-bold text-brand-600">
                                                    {b.currency || 'INR'} {(b.netCost || 0).toLocaleString()} <span className="text-[10px] text-slate-400 font-normal ml-1">B2B NET</span>
                                                </div>
                                                <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 group-hover:text-brand-600 transition">
                                                    View Details <ArrowRight size={12} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* SIDEBAR: LOGISTICS */}
                <div className="space-y-6">

                    {/* Today's Logistics */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                            <h3 className="font-bold flex items-center gap-2"><MapPin size={18} /> Today's Logistics</h3>
                            <span className="text-xs bg-slate-700 px-2 py-0.5 rounded">{new Date().toLocaleDateString()}</span>
                        </div>

                        <div className="p-4">
                            {arrivalsToday.length === 0 ? (
                                <div className="text-center py-6 text-slate-400 text-sm">No arrivals scheduled for today.</div>
                            ) : (
                                <div className="space-y-3">
                                    {arrivalsToday.map(b => (
                                        <div key={b.id} onClick={() => navigate(`/booking/${b.id}`)} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-brand-50 transition border border-slate-100 hover:border-brand-200">
                                            <div className="bg-green-100 text-green-700 p-2 rounded-full">
                                                <Plane size={16} className="rotate-90" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-slate-800 truncate">{getGuestName(b)}</p>
                                                <p className="text-xs text-slate-500 truncate">{b.destination} • {b.paxCount} Pax</p>
                                            </div>
                                            <ArrowRight size={14} className="text-slate-400" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Company Info Mini Widget */}
                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
                        <h3 className="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider flex items-center gap-2">
                            <Building2 size={14} /> Internal Info
                        </h3>
                        <div className="space-y-2 text-sm text-slate-600">
                            <div className="flex justify-between border-b border-slate-200 pb-2">
                                <span>Support Line</span>
                                <span className="font-medium text-slate-800">{BRANDING.supportPhone.split('|')[0]}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-200 pb-2">
                                <span>Support Email</span>
                                <span className="font-medium text-slate-800">{BRANDING.email}</span>
                            </div>
                            <div className="pt-1 text-xs text-slate-400 italic">
                                Reference these details when coordinating with clients.
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};
