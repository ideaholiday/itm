import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { profileService } from '../../services/profileService';
import { adminService } from '../../services/adminService';
import { bookingService } from '../../services/bookingService';
import { useAuth } from '../../context/AuthContext';
import { Booking, SystemNotification, User, UserRole } from '../../types';
import {
    Activity,
    AlertCircle,
    ArrowRight,
    BookCheck,
    Briefcase,
    Calendar,
    Camera,
    Car,
    DollarSign,
    Hotel,
    Map as MapIcon,
    Megaphone,
    Plus,
    Trash2,
    TrendingUp,
    Users,
} from 'lucide-react';
import { SupplierDashboard } from '../supplier/SupplierDashboard';
import { StaffDashboard } from '../staff/StaffDashboard';
import { isDomestic } from '../../utils/geoUtils';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';
import { AdminPanel, AdminPanelDark, AdminStatCard } from '../../components/admin/AdminPrimitives';

export const AdminDashboard: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState<any>({ activeBookings: 0, totalRevenue: 0, totalAgents: 0, totalOperators: 0, pendingPayments: 0 });
    const [counts, setCounts] = useState({ destinations: 0, domesticDestinations: 0, internationalDestinations: 0, hotels: 0, activities: 0, transfers: 0 });
    const [agentMap, setAgentMap] = useState<Record<string, User>>({});
    const [notifications, setNotifications] = useState<SystemNotification[]>([]);
    const [newNote, setNewNote] = useState({ content: '', link: '', type: 'INFO' as 'INFO' | 'URGENT' | 'PROMO' | 'MEETING' });
    const [isNoteSubmitting, setIsNoteSubmitting] = useState(false);
    const [todaysBookings, setTodaysBookings] = useState<Booking[]>([]);

    useEffect(() => {
        if (user && user.role === UserRole.ADMIN) {
            loadStats();
            loadNotifications();
            loadRecentBookings();
        }
    }, [user]);

    const loadStats = async () => {
        const dashboardStats = await profileService.getAdminDashboardStats();
        const users = await adminService.getUsers();
        const [dests, hotels, acts, trans] = await Promise.all([
            adminService.getDestinations(),
            adminService.getHotels(),
            adminService.getActivities(),
            adminService.getTransfers(),
        ]);

        const domestic = dests.filter((d) => isDomestic(d.country, d.name)).length;
        const international = dests.length - domestic;

        const map: Record<string, User> = {};
        users.forEach(u => map[u.id] = u);
        setAgentMap(map);

        setStats(dashboardStats);
        setCounts({
            destinations: dests.length,
            domesticDestinations: domestic,
            internationalDestinations: international,
            hotels: hotels.length,
            activities: acts.length,
            transfers: trans.length,
        });
    };

    const loadRecentBookings = async () => {
        const allBookings = await bookingService.getAllBookings();
        const todayStr = new Date().toISOString().split('T')[0];
        const today = allBookings
            .filter((booking) => booking.createdAt && booking.createdAt.startsWith(todayStr))
            .sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return dateB - dateA;
            });
        setTodaysBookings(today);
    };

    const loadNotifications = async () => {
        const notes = adminService.getNotificationsSync() || [];
        if (notes.length === 0) setNotifications(await adminService.getActiveNotifications());
        else setNotifications(notes);
    };

    const handleAddNotification = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newNote.content) return;
        setIsNoteSubmitting(true);
        try {
            await adminService.saveNotification({ ...newNote, isActive: true });
            setNewNote({ content: '', link: '', type: 'INFO' });
            setNotifications(await adminService.getActiveNotifications());
        } catch (error) {
            console.error('Failed to post notification', error);
            alert('Failed to post notification. Check console.');
        } finally {
            setIsNoteSubmitting(false);
        }
    };

    const handleDeleteNotification = async (id: string) => {
        if (!confirm('Stop broadcasting this message?')) return;
        await adminService.deleteNotification(id);
        setNotifications(await adminService.getActiveNotifications());
    };

    if (!user) return null;
    if (user.role === UserRole.HOTEL_PARTNER) return <SupplierDashboard />;
    if (user.role === UserRole.STAFF) return <StaffDashboard />;

    const revenueValue = useAnimatedCounter(stats.totalRevenue || 0, 1400);
    const bookingsValue = useAnimatedCounter(stats.activeBookings || 0, 1400);
    const agentsValue = useAnimatedCounter(stats.totalAgents || 0, 1400);
    const dmcsValue = useAnimatedCounter(stats.totalOperators || 0, 1400);

    return (
        <div className="space-y-8 pb-10">
            <AdminPanelDark className="overflow-hidden p-6 md:p-8">
                <div className="grid gap-8 lg:grid-cols-[1.15fr,0.85fr] lg:items-end">
                    <div className="space-y-5">
                        <div className="admin-chip bg-white/10 text-sky-200">Admin command center</div>
                        <div>
                            <h1 className="admin-title text-4xl font-extrabold text-white md:text-5xl">Master Control Center</h1>
                            <p className="mt-3 max-w-2xl text-base font-medium text-slate-300">
                                Monitor system health, bookings, inventory coverage, and partner activity from a cleaner admin workspace.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <button
                                onClick={() => navigate('/agent/builder')}
                                className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-black uppercase tracking-[0.18em] text-white transition hover:bg-white/15"
                            >
                                Open builder
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
                            <div className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Inventory footprint</div>
                            <div className="mt-3 admin-title text-3xl font-extrabold text-white">{counts.destinations}</div>
                            <div className="mt-2 text-sm text-slate-300">{counts.domesticDestinations} domestic, {counts.internationalDestinations} international</div>
                        </div>
                        <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
                            <div className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Supply catalog</div>
                            <div className="mt-3 admin-title text-3xl font-extrabold text-white">{counts.hotels + counts.activities + counts.transfers}</div>
                            <div className="mt-2 text-sm text-slate-300">{counts.hotels} hotels, {counts.activities} activities, {counts.transfers} transfers</div>
                        </div>
                    </div>
                </div>
            </AdminPanelDark>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                <AdminStatCard title="Active Bookings" value={bookingsValue.toLocaleString()} detail="In progress or confirmed" icon={<BookCheck size={22} />} />
                <AdminStatCard title="Total Revenue" value={`$${revenueValue.toLocaleString()}`} detail="Gross booking value" icon={<DollarSign size={22} />} />
                <AdminStatCard title="Agents" value={agentsValue.toLocaleString()} detail="Registered partners" icon={<Users size={22} />} />
                <AdminStatCard title="DMCs" value={dmcsValue.toLocaleString()} detail="Ground partners" icon={<Briefcase size={22} />} />
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr,0.75fr]">
                <AdminPanel className="overflow-hidden">
                    <div className="border-b border-slate-100 px-6 py-5">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <div className="admin-title text-2xl font-extrabold text-slate-900">Today’s bookings</div>
                                <p className="mt-1 text-sm font-medium text-slate-500">Fresh booking pulse with quick access to transaction detail.</p>
                            </div>
                            <div className="admin-chip">
                                <Calendar size={14} />
                                {todaysBookings.length} today
                            </div>
                        </div>
                    </div>

                    <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto custom-scrollbar">
                        {todaysBookings.length === 0 ? (
                            <div className="p-10 text-center text-sm font-medium text-slate-500">No new bookings created today.</div>
                        ) : (
                            todaysBookings.map((booking) => (
                                <div key={booking.id} className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-slate-50">
                                    <div className="flex items-center gap-4">
                                        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white ${booking.paymentStatus === 'PAID_IN_FULL' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                                            {booking.paymentStatus === 'PAID_IN_FULL' ? '$' : '%'}
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-slate-900">
                                                {booking.destination}
                                                <span className="ml-2 text-slate-400">({booking.uniqueRefNo})</span>
                                            </div>
                                            <div className="mt-1 text-xs font-semibold text-slate-500">
                                                <span className="text-brand-600 font-bold">{agentMap[booking.agentId]?.agentBranding?.agencyName || agentMap[booking.agentId]?.companyName || booking.agentName}</span> • {booking.paxCount} pax • {booking.createdAt ? new Date(booking.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <div className="text-sm font-bold text-slate-900">{booking.currency || 'INR'} {(booking.netCost || 0).toLocaleString()} <span className="text-[10px] text-slate-400 font-normal ml-1">B2B NET</span></div>
                                            <div className={`text-[11px] font-black uppercase tracking-[0.16em] ${booking.status === 'CONFIRMED' ? 'text-emerald-600' : 'text-slate-400'}`}>
                                                {booking.status}
                                            </div>
                                        </div>
                                        <Link to={`/booking/${booking.id}`} className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition hover:bg-slate-900 hover:text-white">
                                            <ArrowRight size={16} />
                                        </Link>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {todaysBookings.length > 0 ? (
                        <div className="border-t border-slate-100 px-6 py-4">
                            <Link to="/admin/bookings" className="text-sm font-bold text-sky-700 hover:text-sky-900">View all transactions</Link>
                        </div>
                    ) : null}
                </AdminPanel>

                <AdminPanelDark className="p-6">
                    <div className="space-y-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300">
                                <Megaphone size={20} />
                            </div>
                            <div>
                                <div className="admin-title text-2xl font-extrabold text-white">Broadcast Center</div>
                                <p className="mt-1 text-sm text-slate-400">Send system messages to agents and operators.</p>
                            </div>
                        </div>

                        <form onSubmit={handleAddNotification} className="space-y-3">
                            <input
                                type="text"
                                placeholder="Message content"
                                className="admin-input bg-slate-900/80 px-4 py-3 text-white placeholder:text-slate-500"
                                value={newNote.content}
                                onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                                required
                            />
                            <div className="grid grid-cols-[120px,1fr] gap-3">
                                <select
                                    className="admin-input bg-slate-900/80 px-4 py-3 text-white"
                                    value={newNote.type}
                                    onChange={(e) => setNewNote({ ...newNote, type: e.target.value as any })}
                                >
                                    <option value="INFO">Info</option>
                                    <option value="URGENT">Urgent</option>
                                    <option value="PROMO">Promo</option>
                                </select>
                                <button
                                    type="submit"
                                    disabled={isNoteSubmitting}
                                    className="rounded-2xl bg-sky-500 px-4 py-3 text-sm font-black uppercase tracking-[0.18em] text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
                                >
                                    {isNoteSubmitting ? 'Posting...' : 'Post message'}
                                </button>
                            </div>
                        </form>

                        <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                            <div className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-slate-500">Active broadcasts</div>
                            <div className="max-h-60 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
                                {notifications.length === 0 ? (
                                    <div className="text-sm font-medium text-slate-400">No active system messages.</div>
                                ) : (
                                    notifications.map((note) => (
                                        <div key={note.id} className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                                            <div>
                                                <div className="text-xs font-black uppercase tracking-[0.16em] text-sky-300">{note.type}</div>
                                                <div className="mt-1 text-sm font-medium text-slate-200">{note.content}</div>
                                            </div>
                                            <button onClick={() => handleDeleteNotification(note.id)} className="text-slate-500 transition hover:text-red-400">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </AdminPanelDark>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <div className="admin-title text-2xl font-extrabold text-slate-900">Quick actions</div>
                        <p className="mt-1 text-sm font-medium text-slate-500">Jump straight into inventory and commercial management.</p>
                    </div>
                    <div className="admin-chip">
                        <TrendingUp size={14} />
                        High-traffic controls
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {[
                        {
                            title: 'Destinations',
                            subtitle: `DOM ${counts.domesticDestinations} • INT ${counts.internationalDestinations}`,
                            icon: MapIcon,
                            tone: 'from-emerald-500 to-teal-500',
                            path: '/admin/destinations',
                        },
                        {
                            title: 'Hotels & Rates',
                            subtitle: `${counts.hotels} live records`,
                            icon: Hotel,
                            tone: 'from-indigo-500 to-sky-500',
                            path: '/admin/hotels',
                        },
                        {
                            title: 'Activities',
                            subtitle: `${counts.activities} managed items`,
                            icon: Camera,
                            tone: 'from-pink-500 to-rose-500',
                            path: '/admin/sightseeing',
                        },
                        {
                            title: 'Transfers',
                            subtitle: `${counts.transfers} transport entries`,
                            icon: Car,
                            tone: 'from-blue-500 to-cyan-500',
                            path: '/admin/transfers',
                        },
                    ].map((card) => (
                        <button
                            key={card.title}
                            onClick={() => navigate(card.path)}
                            className="admin-panel group overflow-hidden p-5 text-left transition-transform duration-300 hover:-translate-y-1"
                        >
                            <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${card.tone} text-white shadow-lg`}>
                                <card.icon size={24} />
                            </div>
                            <div className="admin-title text-2xl font-extrabold text-slate-900">{card.title}</div>
                            <div className="mt-2 text-sm font-medium text-slate-500">{card.subtitle}</div>
                            <div className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-sky-700">
                                <Plus size={14} />
                                Open management
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            <AdminPanel className="p-5 md:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="admin-title text-2xl font-extrabold text-slate-900">Builder and content tools</div>
                        <p className="mt-1 text-sm font-medium text-slate-500">Move from operations into itinerary creation or inventory curation without leaving the control workspace.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button onClick={() => navigate('/agent/builder')} className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-black uppercase tracking-[0.18em] text-white transition hover:bg-slate-800">
                            Open itinerary builder
                        </button>
                        <button onClick={() => navigate('/admin/templates')} className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-black uppercase tracking-[0.18em] text-slate-900 transition hover:bg-slate-50">
                            Manage templates
                        </button>
                        <button onClick={() => navigate('/admin/quick-templates')} className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-black uppercase tracking-[0.18em] text-slate-900 transition hover:bg-slate-50">
                            Quick quote templates
                        </button>
                    </div>
                </div>
                {stats.pendingPayments > 0 ? (
                    <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                        <span className="inline-flex items-center gap-2"><AlertCircle size={16} /> Pending payment follow-up exists for the current cycle.</span>
                    </div>
                ) : null}
            </AdminPanel>
        </div>
    );
};
