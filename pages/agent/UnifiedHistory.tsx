import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingService } from '../../services/bookingService';
import { 
    Search, 
    Filter, 
    Calendar, 
    MapPin, 
    Plane, 
    Building2, 
    Package, 
    ChevronRight,
    Loader2,
    RefreshCw,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const UnifiedHistory: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    
    const [bookings, setBookings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Initialize filter from query param if present
    const initialType = searchParams.get('type')?.toUpperCase() as any;
    const [typeFilter, setTypeFilter] = useState<'ALL' | 'FLIGHT' | 'HOTEL' | 'PACKAGE'>(
        ['FLIGHT', 'HOTEL', 'PACKAGE'].includes(initialType) ? initialType : 'ALL'
    );
    const [statusFilter, setStatusFilter] = useState('ALL');

    useEffect(() => {
        loadBookings();
    }, [user]);

    useEffect(() => {
        const type = searchParams.get('type')?.toUpperCase();
        if (type && ['FLIGHT', 'HOTEL', 'PACKAGE'].includes(type)) {
            setTypeFilter(type as any);
        }
    }, [searchParams]);

    const loadBookings = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const data = await bookingService.getAllAgentBookings(user.id);
            setBookings(data);
        } catch (error) {
            console.error("Failed to load bookings:", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredBookings = bookings.filter(b => {
        const matchesSearch = 
            b.uniqueRefNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            b.destination?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            b.hotelName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            b.pnr?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesType = typeFilter === 'ALL' || b.type === typeFilter;
        const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
    });

    const exportToCSV = () => {
        if (filteredBookings.length === 0) return;

        const headers = ['Date', 'Reference No', 'Type', 'Destination/Hotel', 'Details', 'Status', 'Amount'];
        const rows = filteredBookings.map(b => [
            new Date(b.createdAt).toLocaleDateString(),
            b.uniqueRefNo || 'N/A',
            b.type,
            b.destination || b.hotelName || 'N/A',
            b.type === 'FLIGHT' ? `${b.origin} → ${b.destination}` : b.hotelName || 'N/A',
            b.status,
            (b.sellingPrice || b.grandTotal || b.totalAmount || 0).toFixed(2)
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(val => `"${val}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `bookings_history_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'CONFIRMED':
            case 'TICKETED':
            case 'BOOKED':
                return 'bg-emerald-50 text-emerald-700 border-emerald-100';
            case 'CANCELLED':
            case 'FAILED':
                return 'bg-red-50 text-red-700 border-red-100';
            case 'DRAFT':
            case 'PENDING':
                return 'bg-amber-50 text-amber-700 border-amber-100';
            default:
                return 'bg-slate-50 text-slate-700 border-slate-100';
        }
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'FLIGHT': return <Plane size={16} className="text-blue-500" />;
            case 'HOTEL': return <Building2 size={16} className="text-orange-500" />;
            case 'PACKAGE': return <Package size={16} className="text-purple-500" />;
            default: return <Package size={16} />;
        }
    };

    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">
                        {user?.role === 'OPERATOR' ? 'DMC Booking History' : 'Booking History'}
                    </h1>
                    <p className="text-slate-500 mt-1">Manage and view all your transactions in one place</p>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={exportToCSV}
                        disabled={loading || filteredBookings.length === 0}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>
                    <button 
                        onClick={loadBookings}
                        className="flex items-center gap-2 text-sm font-bold text-brand-600 hover:text-brand-700 transition"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        Refresh List
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[300px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                        type="text"
                        placeholder="Search by Ref No, Destination, Hotel or PNR..."
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-3">
                    <Filter size={18} className="text-slate-400" />
                    <select 
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value as any)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500 transition"
                    >
                        <option value="ALL">All Categories</option>
                        <option value="FLIGHT">Flights</option>
                        <option value="HOTEL">Hotels</option>
                        <option value="PACKAGE">Packages</option>
                    </select>

                    <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500 transition"
                    >
                        <option value="ALL">All Status</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="PENDING">Pending</option>
                        <option value="CANCELLED">Cancelled</option>
                        <option value="DRAFT">Draft</option>
                    </select>
                </div>
            </div>

            {/* List */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                    <Loader2 size={40} className="text-brand-600 animate-spin mb-4" />
                    <p className="text-slate-500 font-medium">Loading your transactions...</p>
                </div>
            ) : filteredBookings.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                    <AnimatePresence mode='popLayout'>
                        {filteredBookings.map((item, idx) => (
                            <motion.div
                                key={item.id}
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ delay: idx * 0.05 }}
                                onClick={() => navigate(`/booking/${item.id}`, { state: { type: item.type } })}
                                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-300 hover:shadow-md transition cursor-pointer group"
                            >
                                <div className="flex flex-col md:flex-row justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <div className={`p-3 rounded-xl ${item.type === 'FLIGHT' ? 'bg-blue-50' : item.type === 'HOTEL' ? 'bg-orange-50' : 'bg-purple-50'}`}>
                                            {getTypeIcon(item.type)}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.type}</span>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusStyle(item.status)}`}>
                                                    {item.status?.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                                {item.uniqueRefNo}
                                                <ChevronRight size={16} className="text-slate-300 group-hover:text-brand-500 transition translate-x-0 group-hover:translate-x-1" />
                                            </h3>
                                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-slate-500">
                                                <span className="flex items-center gap-1.5">
                                                    <MapPin size={14} /> 
                                                    {item.type === 'FLIGHT' ? `${item.origin} → ${item.destination}` : (item.destination || item.hotelName || 'N/A')}
                                                </span>
                                                <span className="flex items-center gap-1.5"><Calendar size={14} /> {new Date(item.createdAt).toLocaleDateString()}</span>
                                                {item.paxCount && <span className="flex items-center gap-1.5"><Clock size={14} /> {item.paxCount} Pax</span>}
                                                {item.pnr && <span className="flex items-center gap-1.5 font-mono text-emerald-600 bg-emerald-50 px-1.5 rounded">PNR: {item.pnr}</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-row md:flex-col justify-between md:justify-center items-end gap-2 pr-2">
                                        <div className="text-right">
                                            <p className="text-xs text-slate-400 font-medium">Total Amount</p>
                                            <p className="text-xl font-black text-slate-900">
                                                ₹{(item.sellingPrice || item.grandTotal || item.totalAmount || 0).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            ) : (
                <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                    <div className="bg-slate-100 p-4 rounded-full w-fit mx-auto mb-4">
                        <AlertCircle size={32} className="text-slate-400" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-700">No transactions found</h3>
                    <p className="text-slate-500 mt-1 max-w-xs mx-auto">We couldn't find any bookings matching your current filters.</p>
                    <button 
                        onClick={() => { setTypeFilter('ALL'); setStatusFilter('ALL'); setSearchTerm(''); }}
                        className="mt-6 text-brand-600 font-bold hover:underline"
                    >
                        Clear all filters
                    </button>
                </div>
            )}
        </div>
    );
};
