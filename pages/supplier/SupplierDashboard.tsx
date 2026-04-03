import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bookingService } from '../../services/bookingService';
import { inventoryService } from '../../services/inventoryService';
import { adminService } from '../../services/adminService';
import { profileService } from '../../services/profileService';
import { UserRole, Booking, OperatorInventoryItem, Hotel, BankDetails } from '../../types';
import {
    LayoutDashboard, CalendarRange, BedDouble,
    DollarSign, LogIn, User as UserIcon,
    CheckCircle, TrendingUp,
    MapPin, Save, Image as ImageIcon, Phone, Mail, Globe,
    CreditCard, Plus, Hotel as HotelIcon,
    X, Eye, Loader2, Star, Wifi, Coffee, Edit, Trash2, Power,
    FileText, Store, BookCheck, Activity, BarChart3
} from 'lucide-react';
import { RateCalendar } from '../../components/supplier/RateCalendar';
import { RichTextEditor } from '../../components/ui/RichTextEditor';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

// --- SUB-COMPONENTS ---
const KPICard = ({ title, value, sub, icon, color, trend }: any) => (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between relative overflow-hidden group hover:shadow-lg hover:border-slate-300 transition-all duration-300">
        <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity scale-150">
            {icon}
        </div>
        <div className="relative z-10">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-2">
                {title}
                {trend && <span className="text-green-600 bg-green-50 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center">{trend}</span>}
            </p>
            <h3 className="text-2xl font-bold text-slate-900 mt-2">{value}</h3>
            <p className="text-xs text-slate-400 mt-1">{sub}</p>
        </div>
        <div className={`p-3 rounded-xl ${color} text-white shadow-sm z-10 group-hover:scale-110 transition-transform`}>{icon}</div>
    </div>
);

// --- MAIN DASHBOARD ---
export const SupplierDashboard: React.FC = () => {
    const { user, reloadUser } = useAuth();
    const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'RESERVATIONS' | 'CALENDAR' | 'PROFILE' | 'ROOMS' | 'FINANCE'>('DASHBOARD');

    // Data States
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [inventory, setInventory] = useState<OperatorInventoryItem[]>([]);
    const [selectedRoomId, setSelectedRoomId] = useState<string>('');

    // Profile State
    const [myHotels, setMyHotels] = useState<Hotel[]>([]);
    const [selectedHotelId, setSelectedHotelId] = useState<string>('');

    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (user) loadData();
    }, [user]);

    const loadData = async () => {
        if (!user) return;
        setIsLoading(true);

        // 1. Get Inventory (Rooms) - For Calendar
        const items = await inventoryService.getItemsByOperator(user.id);
        setInventory(items);
        if (items.length > 0) setSelectedRoomId(items[0].id);

        // 2. Get Hotel Profiles
        const allHotels = await adminService.getHotels();

        // Determine which hotels belong to this partner
        const linked = allHotels.filter(h => h.operatorId === user.id || user.linkedInventoryIds?.includes(h.id));

        // Deduplicate by Name for Property Selector
        const uniqueMap = new Map<string, Hotel>();
        linked.forEach(h => { if (!uniqueMap.has(h.name)) uniqueMap.set(h.name, h); });
        const uniqueProperties = Array.from(uniqueMap.values());

        setMyHotels(uniqueProperties);
        if (uniqueProperties.length > 0 && !selectedHotelId) setSelectedHotelId(uniqueProperties[0].id);

        // 3. Get Bookings
        const allBookings = await bookingService.getAllBookings();
        const myBookings = allBookings.filter(b => {
            if (b.operatorId === user.id) return true;
            const hasMyInventory = b.itinerary?.some(day =>
                day.services?.some(svc => svc.meta?.operatorId === user.id || (user.linkedInventoryIds || []).includes(svc.inventory_id || ''))
            );
            return hasMyInventory;
        });

        setBookings(myBookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        setIsLoading(false);
    };

    // --- 1. HOTEL PROFILE VIEW ---
    const HotelProfileView = () => {
        const [form, setForm] = useState<Hotel | null>(null);

        useEffect(() => {
            if (selectedHotelId) {
                const h = myHotels.find(x => x.id === selectedHotelId);
                if (h) setForm(h);
            }
        }, [selectedHotelId]);

        const handleSave = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!form) return;
            await adminService.saveHotel(form);
            alert("Hotel Profile Updated Successfully!");
            loadData();
        };

        if (!form) return <div className="p-8 text-center text-slate-400">No hotel selected. Please contact admin to link a property.</div>;

        return (
            <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">Hotel Profile</h2>
                        <p className="text-slate-500">Manage property details, images, and amenities.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <select
                            value={selectedHotelId}
                            onChange={(e) => setSelectedHotelId(e.target.value)}
                            className="border border-slate-300 rounded-lg p-2 text-sm font-bold text-slate-700 outline-none"
                        >
                            {myHotels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                        </select>
                        <button onClick={handleSave} className="bg-brand-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-brand-700 transition shadow-sm">
                            <Save size={18} /> Save Changes
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Basic Info */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                                <HotelIcon size={18} className="text-brand-600" /> General Information
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hotel Name</label>
                                    <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Star Category</label>
                                    <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as any })} className="w-full border p-2.5 rounded-lg text-sm bg-white">
                                        <option>3 Star</option><option>4 Star</option><option>5 Star</option><option>Luxury</option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Address</label>
                                    <input type="text" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" placeholder="Full street address" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Contact Phone</label>
                                    <input type="text" value={form.contactPhone || ''} onChange={e => setForm({ ...form, contactPhone: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Contact Email</label>
                                    <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border p-2.5 rounded-lg text-sm" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                                <FileText size={18} className="text-brand-600" /> Description & Policy
                            </h3>
                            <RichTextEditor label="Property Description" value={form.description || ''} onChange={val => setForm({ ...form, description: val })} />
                        </div>
                    </div>

                    {/* Right: Media & Amenities */}
                    <div className="space-y-6">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <ImageIcon size={18} className="text-brand-600" /> Main Image
                            </h3>
                            <div className="aspect-video bg-slate-100 rounded-lg overflow-hidden mb-4 relative group">
                                {form.imageUrl ? (
                                    <img src={form.imageUrl} alt="Hotel" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-slate-400">No Image</div>
                                )}
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                    <span className="text-white text-xs font-bold">Preview</span>
                                </div>
                            </div>
                            <input
                                type="text"
                                placeholder="Image URL..."
                                value={form.imageUrl || ''}
                                onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                                className="w-full border p-2 rounded text-sm mb-2"
                            />
                            <p className="text-[10px] text-slate-400">Enter a direct link to a hosted image (JPG/PNG).</p>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <Star size={18} className="text-brand-600" /> Amenities
                            </h3>
                            <div className="space-y-2">
                                {['Free WiFi', 'Swimming Pool', 'Spa', 'Restaurant', 'Gym', 'Parking'].map(am => (
                                    <label key={am} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded cursor-pointer border border-transparent hover:border-slate-200 transition">
                                        <input type="checkbox" className="rounded text-brand-600 focus:ring-brand-500" />
                                        <span className="text-sm text-slate-700">{am}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // --- 2. ROOM LIST VIEW (INVENTORY) ---
    const RoomListView = () => {
        const [isModalOpen, setIsModalOpen] = useState(false);
        const [editingRoom, setEditingRoom] = useState<OperatorInventoryItem | null>(null);

        // Filter Inventory to only show HOTEL types linked to selected hotel name logic
        // In this mocked environment, we filter by name matching or direct ID
        const rooms = inventory.filter(i => i.type === 'HOTEL');

        const handleToggleStatus = async (item: OperatorInventoryItem) => {
            const newStatus = item.isActive ? false : true;
            // In real app, toggle API. Here we mock update via adminService
            await adminService.saveHotel({ ...item, isActive: newStatus } as any);
            loadData(); // Refresh
        };

        return (
            <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">Room List</h2>
                        <p className="text-slate-500">Manage room types, base rates, and publish status.</p>
                    </div>
                    <button
                        onClick={() => { setEditingRoom(null); setIsModalOpen(true); }}
                        className="bg-brand-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-brand-700 transition shadow-lg shadow-brand-200"
                    >
                        <Plus size={20} /> Add Room Type
                    </button>
                </div>

                {/* Room Grid */}
                <div className="grid grid-cols-1 gap-4">
                    {rooms.map(room => (
                        <div key={room.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-6 group hover:border-brand-300 transition">

                            {/* Image */}
                            <div className="w-full md:w-48 h-32 bg-slate-100 rounded-lg overflow-hidden shrink-0 relative">
                                {room.imageUrl ? (
                                    <img src={room.imageUrl} className="w-full h-full object-cover" alt={room.name} />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-slate-300"><BedDouble size={32} /></div>
                                )}
                                <div className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold text-white ${room.isActive ? 'bg-green-500' : 'bg-red-500'}`}>
                                    {room.isActive ? 'PUBLISHED' : 'UNPUBLISHED'}
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 w-full text-left">
                                <h3 className="text-lg font-bold text-slate-900">{room.name}</h3>
                                <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-500">
                                    <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 flex items-center gap-1"><Coffee size={12} /> {room.mealPlan || 'RO'}</span>
                                    <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 flex items-center gap-1"><BedDouble size={12} /> {room.roomType || 'Standard'}</span>
                                </div>
                                <p className="text-sm text-slate-600 mt-3 line-clamp-2">{room.description || 'No description provided.'}</p>
                            </div>

                            {/* Pricing & Actions */}
                            <div className="flex flex-col items-end gap-3 min-w-[150px]">
                                <div className="text-right">
                                    <p className="text-xs text-slate-400 uppercase font-bold">Base Rate</p>
                                    <p className="text-2xl font-bold text-slate-900 font-mono">₹ {room.costPrice.toLocaleString()}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleToggleStatus(room)}
                                        className={`p-2 rounded-lg border transition ${room.isActive ? 'text-green-600 border-green-200 hover:bg-green-50' : 'text-slate-400 border-slate-200 hover:bg-slate-50'}`}
                                        title={room.isActive ? "Unpublish" : "Publish"}
                                    >
                                        <Power size={18} />
                                    </button>
                                    <button className="p-2 text-brand-600 border border-brand-200 hover:bg-brand-50 rounded-lg transition" title="Edit">
                                        <Edit size={18} />
                                    </button>
                                    <button className="p-2 text-red-400 border border-transparent hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}

                    {rooms.length === 0 && (
                        <div className="text-center py-16 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                            <BedDouble size={48} className="mx-auto mb-4 text-slate-300" />
                            <p className="text-slate-500 font-medium">No rooms listed.</p>
                            <p className="text-sm text-slate-400 mb-4">Create your first room type to start selling.</p>
                            <button onClick={() => setIsModalOpen(true)} className="text-brand-600 font-bold hover:underline">Create Room</button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // --- RESERVATIONS VIEW (Simple Table) ---
    const ReservationsView = () => (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-800">Booking History</h3>
                <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded-full font-bold">{bookings.length} Records</span>
            </div>
            <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                        <th className="px-6 py-3">Guest Name</th>
                        <th className="px-6 py-3">Dates</th>
                        <th className="px-6 py-3">Room Info</th>
                        <th className="px-6 py-3">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {bookings.map(b => (
                        <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-6 py-4 font-medium text-slate-900">
                                {b.travelers[0]?.firstName} {b.travelers[0]?.lastName}
                                <div className="text-xs text-slate-400 mt-0.5">{b.uniqueRefNo}</div>
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                                {new Date(b.travelDate).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                                {b.paxCount} Pax
                            </td>
                            <td className="px-6 py-4">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${b.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                                    {b.status}
                                </span>
                            </td>
                        </tr>
                    ))}
                    {bookings.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">No bookings yet.</td></tr>}
                </tbody>
            </table>
        </div>
    );

    // --- FINANCIALS VIEW ---
    const FinanceView = () => (
        <div className="max-w-2xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Bank & Finance</h2>

            <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Pending Payout</p>
                    <h3 className="text-4xl font-bold">₹ 42,500</h3>
                    <div className="mt-6 flex gap-4 text-sm">
                        <div>
                            <span className="block text-slate-500">Last Payout</span>
                            <span className="font-bold">₹ 12,000</span>
                        </div>
                        <div>
                            <span className="block text-slate-500">Date</span>
                            <span className="font-bold">12 Oct 2023</span>
                        </div>
                    </div>
                </div>
                <div className="absolute right-0 bottom-0 p-6 opacity-10">
                    <DollarSign size={100} />
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><CreditCard size={18} /> Bank Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <label className="block text-xs text-slate-500">Bank Name</label>
                        <p className="font-medium text-slate-900">{user?.bankDetails?.bankName || 'Not Set'}</p>
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500">Account Number</label>
                        <p className="font-medium text-slate-900 font-mono">{user?.bankDetails?.accountNumber || '****'}</p>
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500">IFSC Code</label>
                        <p className="font-medium text-slate-900 font-mono">{user?.bankDetails?.ifscCode || '****'}</p>
                    </div>
                    <div>
                        <label className="block text-xs text-slate-500">Beneficiary</label>
                        <p className="font-medium text-slate-900">{user?.bankDetails?.accountName || '-'}</p>
                    </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100">
                    <button className="text-xs font-bold text-brand-600 hover:underline">Update Bank Details</button>
                </div>
            </div>
        </div>
    );

    if (!user) return null;

    return (
        <div className="flex bg-slate-100 min-h-screen font-sans">
            {/* SIDEBAR */}
            <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen fixed left-0 top-0 border-r border-slate-800 z-20">
                <div className="p-6 border-b border-slate-800">
                    <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                        <Store className="text-brand-500" /> Partner Portal
                    </h1>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <CheckCircle size={10} className="text-green-500" /> {user.companyName || 'Hotel Partner'}
                    </p>
                </div>
                <nav className="flex-1 py-6 space-y-1">
                    <button onClick={() => setActiveTab('DASHBOARD')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'DASHBOARD' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><LayoutDashboard size={18} /> Dashboard</button>
                    <button onClick={() => setActiveTab('PROFILE')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'PROFILE' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><HotelIcon size={18} /> Hotel Profile</button>
                    <button onClick={() => setActiveTab('ROOMS')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'ROOMS' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><BedDouble size={18} /> Room List</button>
                    <button onClick={() => setActiveTab('CALENDAR')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'CALENDAR' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><CalendarRange size={18} /> Rate Calendar</button>
                    <button onClick={() => setActiveTab('RESERVATIONS')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'RESERVATIONS' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><BookCheck size={18} /> Reservations</button>
                    <button onClick={() => setActiveTab('FINANCE')} className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4 ${activeTab === 'FINANCE' ? 'bg-slate-800 text-white border-brand-500' : 'hover:bg-slate-800 hover:text-white border-transparent'}`}><CreditCard size={18} /> Financials</button>
                </nav>
            </aside>

            {/* MAIN CONTENT */}
            <main className="ml-64 flex-1 p-8 overflow-y-auto h-screen">
                {activeTab === 'DASHBOARD' && (
                    <div className="space-y-6 animate-in fade-in">
                        <h1 className="text-2xl font-bold text-slate-900">Front Desk Overview</h1>
                        <p className="text-slate-500">Welcome back, {user.name}.</p>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <KPICard title="Arrivals" value="0" sub="Expected Today" icon={<LogIn size={24} />} color="bg-blue-500" />
                            <KPICard title="In House" value="0" sub="Current Guests" icon={<UserIcon size={24} />} color="bg-purple-500" trend="+12%" />
                            <KPICard title="Occupancy" value="78%" sub="18 Rooms Available" icon={<BedDouble size={24} />} color="bg-orange-500" />
                            <KPICard title="RevPAR" value="₹ 4,250" sub="Avg. Revenue / Room" icon={<TrendingUp size={24} />} color="bg-green-500" />
                        </div>
                    </div>
                )}

                {activeTab === 'PROFILE' && <HotelProfileView />}
                {activeTab === 'ROOMS' && <RoomListView />}

                {activeTab === 'CALENDAR' && (
                    <div className="animate-in fade-in">
                        <h1 className="text-2xl font-bold text-slate-900 mb-6">Rate & Inventory Calendar</h1>
                        {inventory.length > 0 ? (
                            <RateCalendar hotelId="h_mock" roomTypeId={selectedRoomId || inventory[0].id} roomName={inventory.find(i => i.id === selectedRoomId)?.name || 'Standard'} currency="INR" />
                        ) : (
                            <div className="p-12 text-center text-slate-400 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50">No rooms configured. Go to Room List to create room types first.</div>
                        )}
                    </div>
                )}

                {activeTab === 'RESERVATIONS' && <ReservationsView />}
                {activeTab === 'FINANCE' && <FinanceView />}
            </main>
        </div>
    );
};