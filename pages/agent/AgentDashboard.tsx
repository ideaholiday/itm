
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { agentService } from '../../services/agentService';
import { adminService } from '../../services/adminService';
import { bookingService } from '../../services/bookingService';
import { Plus, FileText, CheckCircle, Clock, DollarSign, ChevronRight, Map as MapIcon, Palette, TrendingUp, Book, Loader2, Package, Layout, FileCheck, Wallet, Search, Hotel, BedDouble, Calendar, User, History, Car, Activity, Plane, Bed } from 'lucide-react';
import { Quote, FixedPackage, SystemNotification, Booking } from '../../types';
import { NotificationTicker } from '../../components/ui/NotificationTicker';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

export const AgentDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalQuotes: 0,
    activeQuotes: 0,
    confirmedQuotes: 0,
    totalRevenue: 0,
    conversionRate: 0
  });
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [featuredPackages, setFeaturedPackages] = useState<FixedPackage[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Toggle between Quotes and Bookings
  const [activeList, setActiveList] = useState<'QUOTES' | 'BOOKINGS'>('QUOTES');

  useEffect(() => {
    if (user) {
      const loadData = async () => {
        try {
          // Background Task: Auto-delete old drafts (>30 days)
          agentService.cleanupOldDrafts(user.id).catch(console.warn);

          const [s, q, b, pkgs, notes] = await Promise.all([
            agentService.getStats(user.id),
            agentService.fetchQuotes(user.id),
            bookingService.getBookingsForAgent(user.id),
            adminService.getFixedPackages(),
            adminService.getActiveNotifications()
          ]);

          setStats(s);
          // Sort quotes by newest
          setQuotes(q.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()));

          // Sort bookings by newest
          setBookings(b.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));

          setFeaturedPackages(pkgs.filter(p => p.isActive).slice(0, 3));
          setNotifications(notes);
        } finally {
          setLoading(false);
        }
      };
      loadData();
    }
  }, [user]);

  if (!user) return null;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-brand-600" size={32} />
      </div>
    );
  }

  const StatCard = ({ label, rawValue, prefix = '', subtext, icon, color, gradient }: any) => {
    const animated = useAnimatedCounter(typeof rawValue === 'number' ? rawValue : 0, 1400);
    const display = typeof rawValue === 'number' ? `${prefix}${animated.toLocaleString()}` : rawValue;
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-start justify-between hover:shadow-lg hover:border-slate-300 transition-all duration-300 group relative overflow-hidden">
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${gradient || 'bg-gradient-to-br from-blue-50/50 to-transparent'}`}></div>
        <div className="relative z-10">
          <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
          <h3 className="text-2xl font-bold text-slate-900">{display}</h3>
          {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color} text-white shadow-sm group-hover:scale-110 transition-transform relative z-10`}>
          {icon}
        </div>
      </div>
    );
  };

  const walletBalance = user.walletBalance || 0;

  // Filter Lists
  const displayedQuotes = searchTerm
    ? quotes.filter(q =>
      (q.uniqueRefNo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (q.destination?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (q.status?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    )
    : quotes.slice(0, 10); // Show top 10

  const displayedBookings = searchTerm
    ? bookings.filter(b =>
      (b.uniqueRefNo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (b.destination?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (b.travelers[0]?.firstName.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (b.travelers[0]?.lastName.toLowerCase() || '').includes(searchTerm.toLowerCase())
    )
    : bookings.slice(0, 10); // Show top 10

  return (
    <div className="container mx-auto px-4 py-8 pb-16">
      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-600 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-200">
              <Activity size={20} />
            </div>
            Agent Dashboard
          </h1>
          <p className="text-slate-500 mt-1">Welcome back, {user.name} ({user.companyName})</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/agent/quotes" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <FileText size={18} /> All Quotes
          </Link>
          <Link to="/agent/packages" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <Package size={18} /> Fixed Departure
          </Link>
          <Link to="/agent/flights" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <Plane size={18} /> Flight Search
          </Link>
          <Link to="/agent/hotels" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <BedDouble size={18} /> Hotel Booking
          </Link>
          <Link to="/agent/builder" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <Layout size={18} /> Itinerary Builder
          </Link>
          <Link to="/agent/history" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition flex items-center gap-2 shadow-sm">
            <History size={18} /> Booking History
          </Link>
          <Link to="/agent/tour-wizard" className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-500 hover:to-indigo-500 font-medium transition flex items-center gap-2 shadow-lg shadow-purple-200">
            <MapIcon size={18} /> Tour Wizard
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard
          label="Total Quotes"
          rawValue={stats.totalQuotes}
          subtext="Lifetime generated"
          icon={<FileText size={24} />}
          color="bg-blue-500"
          gradient="bg-gradient-to-br from-blue-50/50 to-transparent"
        />
        <StatCard
          label="Active Inquiries"
          rawValue={stats.activeQuotes}
          subtext="Pending confirmation"
          icon={<Clock size={24} />}
          color="bg-amber-500"
          gradient="bg-gradient-to-br from-amber-50/50 to-transparent"
        />
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300">
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-emerald-50/50 to-transparent"></div>
          <div className="relative z-10">
            <p className="text-sm font-medium text-slate-500 mb-1">Wallet Balance</p>
            <h3 className="text-2xl font-bold text-slate-900">₹ {walletBalance.toLocaleString()}</h3>
            <Link to="/agent/wallet" className="text-xs text-brand-600 font-bold mt-1 flex items-center gap-1 hover:underline">
              Add Funds <ChevronRight size={10} />
            </Link>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500 text-white shadow-sm group-hover:scale-110 transition-transform relative z-10">
            <Wallet size={24} />
          </div>
        </div>
        <StatCard
          label="Total Sales Value"
          rawValue={stats.totalRevenue}
          prefix="$"
          subtext="Gross Selling Price"
          icon={<DollarSign size={24} />}
          color="bg-purple-500"
          gradient="bg-gradient-to-br from-purple-50/50 to-transparent"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Main Column: Activity */}
        <div className="lg:col-span-2 space-y-8">

          {/* Recent Activity Table */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50">
              <div className="flex gap-4">
                <button
                  onClick={() => setActiveList('QUOTES')}
                  className={`text-sm font-bold pb-1 border-b-2 transition ${activeList === 'QUOTES' ? 'text-brand-600 border-brand-600' : 'text-slate-500 border-transparent hover:text-slate-700'}`}
                >
                  Recent Quotes
                </button>
                <button
                  onClick={() => setActiveList('BOOKINGS')}
                  className={`text-sm font-bold pb-1 border-b-2 transition ${activeList === 'BOOKINGS' ? 'text-brand-600 border-brand-600' : 'text-slate-500 border-transparent hover:text-slate-700'}`}
                >
                  Recent Bookings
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
                    {activeList === 'BOOKINGS' && <th className="px-6 py-3 font-semibold">Travel Date</th>}
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {activeList === 'QUOTES' ? (
                    displayedQuotes.map((quote) => (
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
                    displayedBookings.map((booking) => (
                      <tr key={booking.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 font-mono text-slate-600 font-medium">{booking.uniqueRefNo}</td>
                        <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-2">
                          <User size={14} className="text-slate-400" />
                          {booking.travelers[0] ? `${booking.travelers[0].firstName} ${booking.travelers[0].lastName}` : 'Guest'}
                        </td>
                        <td className="px-6 py-4 text-slate-600">{booking.destination}</td>
                        <td className="px-6 py-4 text-slate-600 flex items-center gap-1 text-xs">
                          <Calendar size={12} className="text-slate-400" /> {booking.travelDate}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                            booking.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                              booking.status === 'CANCELLED_NO_REFUND' ? 'bg-red-100 text-red-700' :
                                'bg-slate-100 text-slate-600'
                            }`}>
                            {booking.status.replace(/_/g, ' ')}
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

                  {activeList === 'QUOTES' && displayedQuotes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                        {searchTerm ? 'No quotes found.' : 'No quotes generated yet.'}
                        {!searchTerm && <Link to="/agent/builder" className="text-brand-600 hover:underline ml-1">Create your first one.</Link>}
                      </td>
                    </tr>
                  )}
                  {activeList === 'BOOKINGS' && displayedBookings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                        No bookings found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 border-t border-slate-100 bg-slate-50 text-center">
              <Link to="/agent/history" className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center justify-center gap-1">
                View Transaction History <ChevronRight size={12} />
              </Link>
            </div>
          </div>

          {/* Featured Packages (New) */}
          {featuredPackages.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-slate-800">Available Group Departures</h2>
                <Link to="/agent/packages" className="text-sm text-brand-600 hover:text-brand-700 font-medium">View All</Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {featuredPackages.map(pkg => (
                  <Link key={pkg.id} to="/agent/packages" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition group">
                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-500">
                      <Package size={14} className="text-brand-600" /> FIXED DEPARTURE
                    </div>
                    <h3 className="font-bold text-slate-900 mb-1 group-hover:text-brand-600 transition">{pkg.packageName}</h3>
                    <p className="text-sm text-slate-500 mb-3">{pkg.nights} Nights</p>
                    <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                      <span className="font-mono font-bold text-slate-800">₹ {pkg.fixedPrice.toLocaleString()}</span>
                      <span className="text-xs text-brand-600 font-bold flex items-center gap-1">Details <ChevronRight size={12} /></span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Quick Actions */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg">
            <h3 className="font-bold text-lg mb-4">Quick Tools</h3>
            <div className="space-y-3">
              <Link to="/agent/flights" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <Plane size={18} /> Flight Search
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/hotels" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <BedDouble size={18} /> Hotel Booking
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/history" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <History size={18} /> Transaction History
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/templates" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <Layout size={18} /> Browse Templates
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/branding" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <Palette size={18} /> Branding Settings
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/visa" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <FileCheck size={18} /> Check Visa Req.
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
              <Link to="/agent/reports" className="flex items-center justify-between p-3 bg-white/10 rounded-lg hover:bg-white/20 transition">
                <span className="flex items-center gap-3">
                  <TrendingUp size={18} /> P&L Reports
                </span>
                <ChevronRight size={16} className="opacity-50" />
              </Link>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Support & Help</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-slate-600">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                  <Book size={16} />
                </div>
                <Link to="/agent/guidebook" className="hover:text-brand-600 hover:underline">Platform Guide Book</Link>
              </div>
              <div className="text-xs text-slate-400 mt-4 pt-4 border-t border-slate-100">
                Need urgent help? Call +91 9696 777 391
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ticker at the bottom */}
      <NotificationTicker notifications={notifications} />
    </div>
  );
};
