

import React, { useState, useMemo, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { UserRole, Transfer, Destination } from '../../types';
import {
    Edit2, Trash2, Plus, X, Car, MapPin, Search, DollarSign,
    Check, Loader2, LayoutGrid, List, Users, Luggage,
    Plane, ArrowDownToLine, ArrowUpFromLine, Navigation, Globe, Filter
} from 'lucide-react';
import { InventoryImportExport } from '../../components/admin/InventoryImportExport';
import { RichTextEditor } from '../../components/ui/RichTextEditor';
import { buildDestinationOptions } from '../../utils/destinationMerge';

const TRANSFER_TYPE_META: Record<string, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
    'PVT': { label: 'Private', icon: <Car size={12} />, color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
    'SIC': { label: 'Shared (SIC)', icon: <Users size={12} />, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
};

const VEHICLE_ICONS: Record<string, React.ReactNode> = {
    'Sedan': <Car size={20} />,
    'SUV': <Car size={20} />,
    'Innova': <Car size={20} />,
    'Tempo Traveller': <Navigation size={20} />,
    'Volvo Bus': <Navigation size={20} />,
    'Other': <Car size={20} />,
};

const VEHICLE_COLORS: Record<string, string> = {
    'Sedan': 'bg-blue-50 text-blue-600',
    'SUV': 'bg-purple-50 text-purple-600',
    'Innova': 'bg-indigo-50 text-indigo-600',
    'Tempo Traveller': 'bg-orange-50 text-orange-600',
    'Volvo Bus': 'bg-green-50 text-green-600',
    'Other': 'bg-slate-50 text-slate-600',
};

export const Transfers: React.FC = () => {
    const { user } = useAuth();

    const [allDestinations, setAllDestinations] = useState<Destination[]>([]);
    const [allTransfers, setAllTransfers] = useState<Transfer[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const canEdit = user?.role === UserRole.ADMIN || user?.role === UserRole.STAFF || user?.role === UserRole.OPERATOR || user?.role === UserRole.HOTEL_PARTNER;
    const showCost = user?.role !== UserRole.AGENT;

    useEffect(() => { refreshData(); }, []);

    const refreshData = async () => {
        setIsLoading(true);
        try {
            const [transfers, dests] = await Promise.all([
                adminService.getTransfers(),
                adminService.getDestinations()
            ]);
            setAllTransfers(transfers || []);
            setAllDestinations(dests || []);
        } catch (error) {
            console.error("Failed to load transfers", error);
        } finally {
            setIsLoading(false);
        }
    };

    const displayedTransfers = useMemo(() => {
        if (user?.role === UserRole.OPERATOR) return allTransfers.filter(t => t.operatorId === user.id || (t as any).createdBy === user.id);
        if (user?.role === UserRole.HOTEL_PARTNER) return allTransfers.filter(t => user.linkedInventoryIds?.includes(t.id));
        return allTransfers;
    }, [allTransfers, user]);

    const [transfers, setTransfers] = useState<Transfer[]>(displayedTransfers);
    useEffect(() => { setTransfers(displayedTransfers); }, [displayedTransfers]);

    // UI state
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingTransfer, setEditingTransfer] = useState<Transfer | null>(null);

    // Filters
    const [search, setSearch] = useState('');
    const [filterDest, setFilterDest] = useState('ALL');
    const [filterType, setFilterType] = useState('ALL');
    const [filterVehicle, setFilterVehicle] = useState('ALL');

    const [formData, setFormData] = useState<Partial<Transfer> & { cost?: number }>({});

    const normalizeLookup = (value?: string) => (value || '').trim().toLowerCase();
    const getDestinationLabel = (destination?: Destination | null) => {
        if (!destination) return '';

        const rawCity = (destination as Destination & { city?: string }).city;
        return (destination.name || rawCity || '').trim();
    };

    const destinationOptions = useMemo(() => {
        return buildDestinationOptions(allDestinations);
    }, [allDestinations]);

    const destinationOptionLookup = useMemo(() => {
        return new Map(destinationOptions.map((option) => [option.id, option]));
    }, [destinationOptions]);

    const destinationLookup = useMemo(() => {
        const byId = new Map<string, Destination>();
        const byKey = new Map<string, Destination>();

        allDestinations.forEach((destination) => {
            if (destination.id) {
                byId.set(destination.id, destination);
            }

            const rawCity = (destination as Destination & { city?: string }).city;
            [destination.id, destination.name, rawCity]
                .map((value) => normalizeLookup(value))
                .filter(Boolean)
                .forEach((key) => {
                    if (!byKey.has(key)) {
                        byKey.set(key, destination);
                    }
                });
        });

        return { byId, byKey };
    }, [allDestinations]);

    const resolveTransferDestination = (transfer: Partial<Transfer> & { city?: string }) => {
        const directMatch = transfer.destinationId ? destinationLookup.byId.get(transfer.destinationId) : undefined;
        if (directMatch) return directMatch;

        const fallbackKey = normalizeLookup(transfer.destinationId || transfer.city);
        if (!fallbackKey) return undefined;

        return destinationLookup.byKey.get(fallbackKey);
    };

    const getTransferDestinationLabel = (transfer: Partial<Transfer> & { city?: string }) => {
        const destination = resolveTransferDestination(transfer);
        if (destination) {
            return getDestinationLabel(destination) || 'Unknown';
        }

        const legacyCity = normalizeLookup(transfer.destinationId) ? transfer.destinationId : transfer.city;
        return legacyCity || 'Unknown';
    };

    const handleOpenModal = (transfer?: Transfer) => {
        if (transfer) {
            setEditingTransfer(transfer);
            setFormData({ ...transfer, cost: transfer.costPrice });
        } else {
            if (user?.role === UserRole.HOTEL_PARTNER) { alert("Partners cannot create new inventory."); return; }
            setEditingTransfer(null);
            setFormData({
                isActive: true,
                destinationId: destinationOptions.length > 0 ? destinationOptions[0].id : '',
                transferName: '',
                transferType: 'PVT',
                vehicleType: 'Sedan',
                maxPassengers: 3,
                luggageCapacity: 2,
                costBasis: 'Per Vehicle',
                nightSurcharge: 0,
                cost: 0,
                currency: 'INR',
                description: '',
                notes: '',
                meetingPoint: 'Airport Arrival Hall',
                imageUrl: '',
                season: 'All Year',
                validFrom: new Date().toISOString().split('T')[0],
                validTo: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.transferName?.trim()) { alert("Transfer Name is required"); return; }
        if (!formData.destinationId) { alert("Destination is required"); return; }
        setIsSaving(true);
        try {
            await adminService.saveTransfer({
                id: editingTransfer?.id || '',
                transferName: formData.transferName,
                name: formData.transferName,
                destinationId: formData.destinationId,
                transferType: (formData.transferType || 'PVT') as any,
                vehicleType: formData.vehicleType || 'Sedan',
                maxPassengers: Number(formData.maxPassengers) || 1,
                luggageCapacity: Number(formData.luggageCapacity) || 0,
                costPrice: Number(formData.cost) || 0,
                currency: 'INR',
                costBasis: (formData.costBasis || 'Per Vehicle') as any,
                nightSurcharge: Number(formData.nightSurcharge) || 0,
                isActive: formData.isActive !== undefined ? formData.isActive : true,
                operatorId: user?.role === UserRole.OPERATOR ? user.id : (editingTransfer?.operatorId || 'admin'),
                operatorName: user?.role === UserRole.OPERATOR ? user.name : (editingTransfer?.operatorName || 'System Admin'),
                type: 'TRANSFER',
                status: editingTransfer?.status || 'APPROVED',
                version: editingTransfer?.version || 1,
                isCurrent: true,
                productId: editingTransfer?.productId || '',
                createdAt: editingTransfer?.createdAt || new Date().toISOString(),
                description: formData.description || '',
                notes: formData.notes || '',
                meetingPoint: formData.meetingPoint || '',
                imageUrl: formData.imageUrl || '',
                season: (formData.season || 'All Year') as any,
                validFrom: formData.validFrom || new Date().toISOString().split('T')[0],
                validTo: formData.validTo || new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
            });
            await refreshData();
            setIsModalOpen(false);
        } catch (error: any) {
            alert(`Error saving transfer: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Delete this transfer?')) {
            try { await adminService.deleteTransfer(id); await refreshData(); }
            catch { alert("Failed to delete transfer"); }
        }
    };

    // ── Filters ─────────────────────────────────────────────
    const filteredTransfers = useMemo(() => {
        return transfers.filter(t => {
            const ms = (t.transferName?.toLowerCase() || '').includes(search.toLowerCase()) ||
                (t.vehicleType?.toLowerCase() || '').includes(search.toLowerCase());
            const resolvedDestination = resolveTransferDestination(t);
            const selectedOption = destinationOptionLookup.get(filterDest);
            const matchesSelectedDestination = selectedOption
                ? selectedOption.sourceIds.includes(resolvedDestination?.id || '') || selectedOption.sourceIds.includes(t.destinationId || '')
                : resolvedDestination?.id === filterDest || t.destinationId === filterDest;
            const md = filterDest === 'ALL' || matchesSelectedDestination;
            const mt = filterType === 'ALL' || t.transferType === filterType;
            const mv = filterVehicle === 'ALL' || t.vehicleType === filterVehicle;
            return ms && md && mt && mv;
        });
    }, [transfers, search, filterDest, filterType, filterVehicle, destinationLookup, destinationOptionLookup]);

    const stripHtml = (html: string) => html?.replace(/<[^>]+>/g, '') || '';
    const getTransferName = (transfer: Partial<Transfer>) => transfer.transferName || transfer.name || 'Unnamed Transfer';
    const getTransferVehicle = (transfer: Partial<Transfer>) => transfer.vehicleType || 'Other';
    const getTransferCost = (transfer: Partial<Transfer>) => Number(transfer.costPrice || 0);

    const stats = {
        total: displayedTransfers.length,
        active: displayedTransfers.filter(t => t.isActive).length,
        pvt: displayedTransfers.filter(t => t.transferType === 'PVT').length,
        sic: displayedTransfers.filter(t => t.transferType === 'SIC').length,
    };

    const uniqueVehicles = [...new Set(displayedTransfers.map(t => t.vehicleType).filter(Boolean))];

    // Detect if transfer is airport arrival/departure based on name
    const getTransferTag = (name: string) => {
        const n = name.toLowerCase();
        if (n.includes('arrival')) return { label: 'Arrival', icon: <ArrowDownToLine size={10} />, cls: 'bg-emerald-100 text-emerald-700' };
        if (n.includes('departure')) return { label: 'Departure', icon: <ArrowUpFromLine size={10} />, cls: 'bg-amber-100 text-amber-700' };
        if (n.includes('airport') || n.includes('flight')) return { label: 'Airport', icon: <Plane size={10} />, cls: 'bg-blue-100 text-blue-700' };
        return null;
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Transfers & Fleet</h1>
                    <p className="text-slate-500 mt-1">Airport arrivals, departures, local transfers and intercity routes.</p>
                </div>
                {canEdit && (
                    <div className="flex gap-2 flex-wrap">
                        {user?.role !== UserRole.HOTEL_PARTNER && (
                            <InventoryImportExport
                                data={displayedTransfers}
                                headers={['id', 'transferName', 'destinationId', 'transferType', 'vehicleType', 'maxPassengers', 'luggageCapacity', 'costPrice', 'currency', 'costBasis', 'nightSurcharge', 'meetingPoint', 'imageUrl', 'season', 'validFrom', 'validTo', 'isActive']}
                                filename="transfers"
                                onImport={() => { refreshData(); }}
                            />
                        )}
                        <button
                            onClick={() => handleOpenModal()}
                            className="bg-brand-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-brand-700 transition shadow-lg shadow-brand-200 font-medium text-sm"
                        >
                            <Plus size={18} /> {user?.role === UserRole.HOTEL_PARTNER ? 'Edit Selected' : 'Add Transfer'}
                        </button>
                    </div>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total Transfers', value: stats.total, icon: Car, bg: 'bg-brand-50 text-brand-600' },
                    { label: 'Active', value: stats.active, icon: Check, bg: 'bg-emerald-50 text-emerald-600' },
                    { label: 'Private (PVT)', value: stats.pvt, icon: Car, bg: 'bg-purple-50 text-purple-600' },
                    { label: 'Shared (SIC)', value: stats.sic, icon: Users, bg: 'bg-blue-50 text-blue-600' },
                ].map(({ label, value, icon: Icon, bg }) => (
                    <div key={label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-all">
                        <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center`}>
                            <Icon size={22} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</p>
                            <p className="text-2xl font-black text-slate-900">{value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input type="text" placeholder="Search by name or vehicle type..."
                        value={search} onChange={e => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none bg-white shadow-sm" />
                </div>
                <div className="flex gap-2 w-full md:w-auto overflow-x-auto items-center">
                    <Filter size={16} className="text-slate-400 flex-shrink-0" />
                    <select value={filterDest} onChange={e => setFilterDest(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm min-w-[150px]">
                        <option value="ALL">All Destinations</option>
                        {destinationOptions.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                    </select>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm">
                        <option value="ALL">All Types</option>
                        <option value="PVT">Private (PVT)</option>
                        <option value="SIC">Shared (SIC)</option>
                    </select>
                    <select value={filterVehicle} onChange={e => setFilterVehicle(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm min-w-[130px]">
                        <option value="ALL">All Vehicles</option>
                        {uniqueVehicles.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <div className="flex border border-slate-300 rounded-xl overflow-hidden shadow-sm ml-1">
                        <button onClick={() => setViewMode('grid')} className={`p-2.5 ${viewMode === 'grid' ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'} transition`}>
                            <LayoutGrid size={16} />
                        </button>
                        <button onClick={() => setViewMode('list')} className={`p-2.5 ${viewMode === 'list' ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'} transition`}>
                            <List size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center h-64 text-slate-400 bg-white rounded-2xl border border-slate-200">
                    <Loader2 size={32} className="animate-spin mb-2 text-brand-600" />
                    <p>Loading fleet data...</p>
                </div>
            ) : filteredTransfers.length === 0 ? (
                <div className="p-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                    <Car size={56} className="mx-auto mb-4 text-slate-300" />
                    <p className="font-bold text-lg mb-1">No transfers found.</p>
                    <p className="text-sm text-slate-400">Adjust filters or add a new transfer.</p>
                </div>
            ) : viewMode === 'grid' ? (
                /* ── GRID VIEW ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredTransfers.map(transfer => {
                        const dest = resolveTransferDestination(transfer);
                        const transferName = getTransferName(transfer);
                        const transferVehicle = getTransferVehicle(transfer);
                        const transferCost = getTransferCost(transfer);
                        const tag = getTransferTag(transferName);
                        const typeMeta = TRANSFER_TYPE_META[transfer.transferType] || TRANSFER_TYPE_META['PVT'];
                        const vehicleColor = VEHICLE_COLORS[transferVehicle] || VEHICLE_COLORS['Other'];
                        return (
                            <div key={transfer.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all overflow-hidden group flex flex-col">
                                {/* Image */}
                                <div className="relative h-44 bg-slate-100 overflow-hidden">
                                    {transfer.imageUrl ? (
                                        <img src={transfer.imageUrl} alt={transferVehicle}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Car size={40} className="text-slate-300" />
                                        </div>
                                    )}
                                    {/* Badges */}
                                    <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${transfer.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-white'}`}>
                                            {transfer.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold border ${typeMeta.bg} ${typeMeta.color}`}>
                                            {typeMeta.label}
                                        </span>
                                        {tag && (
                                            <span className={`text-[10px] px-2 py-1 rounded-full font-bold flex items-center gap-0.5 ${tag.cls}`}>
                                                {tag.icon}{tag.label}
                                            </span>
                                        )}
                                    </div>
                                    {canEdit && (
                                        <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleOpenModal(transfer)} className="w-8 h-8 bg-white rounded-lg shadow flex items-center justify-center text-slate-600 hover:text-brand-600">
                                                <Edit2 size={14} />
                                            </button>
                                            {user?.role !== UserRole.HOTEL_PARTNER && (
                                                <button onClick={() => handleDelete(transfer.id)} className="w-8 h-8 bg-white rounded-lg shadow flex items-center justify-center text-slate-600 hover:text-red-600">
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                    {/* Vehicle type */}
                                    <div className="absolute bottom-3 left-3">
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold flex items-center gap-1 ${vehicleColor} border border-white/30`}>
                                            {VEHICLE_ICONS[transferVehicle] || <Car size={10} />} {transferVehicle}
                                        </span>
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="p-4 flex-1 flex flex-col">
                                    <h3 className="font-bold text-slate-900 text-sm leading-tight mb-1">{transferName}</h3>
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                                        <MapPin size={10} /><span>{getTransferDestinationLabel(transfer)}</span>
                                        <span>·</span>
                                        <Users size={10} /><span>{transfer.maxPassengers || 0} Pax</span>
                                        <Luggage size={10} /><span>{transfer.luggageCapacity || 0} Bags</span>
                                    </div>

                                    {/* Description preview */}
                                    {transfer.description && (
                                        <p className="text-xs text-slate-500 line-clamp-3 mb-3 leading-relaxed">
                                            {stripHtml(transfer.description)}
                                        </p>
                                    )}

                                    {/* Meeting point */}
                                    {transfer.meetingPoint && (
                                        <div className="flex items-start gap-1.5 mb-3">
                                            <Navigation size={11} className="text-slate-400 mt-0.5 flex-shrink-0" />
                                            <p className="text-[11px] text-slate-500 leading-tight">{transfer.meetingPoint}</p>
                                        </div>
                                    )}

                                    <div className="mt-auto">
                                        {showCost && (
                                            <div className="bg-slate-50 rounded-lg px-3 py-2 flex justify-between items-center">
                                                <span className="text-xs text-slate-500">Rate / {transfer.costBasis === 'Per Vehicle' ? 'Vehicle' : 'Person'}</span>
                                                <span className="text-sm font-black text-slate-900 font-mono">
                                                    {transferCost === 0 ? 'Catalog' : `INR ${transferCost.toLocaleString()}`}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* ── LIST VIEW ── */
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-5 py-4 w-20">Vehicle</th>
                                <th className="px-5 py-4">Transfer Details</th>
                                <th className="px-5 py-4">Description</th>
                                <th className="px-5 py-4">Capacity</th>
                                {showCost && <th className="px-5 py-4">Cost</th>}
                                <th className="px-5 py-4">Status</th>
                                {canEdit && <th className="px-5 py-4 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredTransfers.map(transfer => {
                                const dest = resolveTransferDestination(transfer);
                                const transferName = getTransferName(transfer);
                                const transferVehicle = getTransferVehicle(transfer);
                                const transferCost = getTransferCost(transfer);
                                const tag = getTransferTag(transferName);
                                const typeMeta = TRANSFER_TYPE_META[transfer.transferType] || TRANSFER_TYPE_META['PVT'];
                                return (
                                    <tr key={transfer.id} className="hover:bg-brand-50/30 transition-colors group">
                                        <td className="px-5 py-3">
                                            <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                {transfer.imageUrl
                                                    ? <img src={transfer.imageUrl} alt={transferVehicle} className="w-full h-full object-cover" />
                                                    : <Car size={18} className="text-slate-400 m-auto mt-4" />}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="font-bold text-slate-900">{transferName}</div>
                                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 flex-wrap">
                                                <MapPin size={10} />{getTransferDestinationLabel(transfer)}
                                                <span className={`px-1.5 py-0.5 rounded text-[10px] border ${typeMeta.bg} ${typeMeta.color}`}>{typeMeta.label}</span>
                                                {tag && <span className={`px-1.5 py-0.5 rounded text-[10px] flex items-center gap-0.5 ${tag.cls}`}>{tag.icon}{tag.label}</span>}
                                                <span className={`px-1.5 py-0.5 rounded text-[10px] ${VEHICLE_COLORS[transferVehicle] || VEHICLE_COLORS['Other']}`}>{transferVehicle}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 max-w-xs">
                                            <p className="text-xs text-slate-500 line-clamp-2">{stripHtml(transfer.description || '-')}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-3 text-sm">
                                                <span className="flex items-center gap-1 text-slate-600"><Users size={13} /> {transfer.maxPassengers || 0}</span>
                                                <span className="flex items-center gap-1 text-slate-600"><Luggage size={13} /> {transfer.luggageCapacity || 0}</span>
                                            </div>
                                        </td>
                                        {showCost && (
                                            <td className="px-5 py-3 font-mono font-bold text-slate-900">
                                                {transferCost === 0
                                                    ? <span className="text-slate-400 font-normal text-xs">Catalog</span>
                                                    : <>{transfer.currency || 'INR'} {transferCost.toLocaleString()} <span className="text-xs text-slate-400 font-normal">/{transfer.costBasis === 'Per Vehicle' ? 'Veh' : 'Pax'}</span></>}
                                            </td>
                                        )}
                                        <td className="px-5 py-3">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${transfer.isActive ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                                                <div className={`w-1.5 h-1.5 rounded-full ${transfer.isActive ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                                                {transfer.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        {canEdit && (
                                            <td className="px-5 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => handleOpenModal(transfer)} className="p-2 text-slate-500 hover:text-brand-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition">
                                                        <Edit2 size={15} />
                                                    </button>
                                                    {user?.role !== UserRole.HOTEL_PARTNER && (
                                                        <button onClick={() => handleDelete(transfer.id)} className="p-2 text-slate-500 hover:text-red-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition">
                                                            <Trash2 size={15} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── ADD/EDIT MODAL ── */}
            {isModalOpen && canEdit && (
                <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 sticky top-0 z-10 backdrop-blur-md">
                            <h2 className="text-xl font-bold text-slate-900">{editingTransfer ? 'Edit Transfer' : 'Add Transfer'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-7">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Transfer Name *</label>
                                    <input required type="text" disabled={user?.role === UserRole.HOTEL_PARTNER}
                                        value={formData.transferName || ''} onChange={e => setFormData({ ...formData, transferName: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-medium disabled:bg-slate-50"
                                        placeholder="e.g. Delhi Airport Arrival - Sedan (1-3 Pax)" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Destination *</label>
                                        <div className="relative">
                                            <MapPin size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                                            <select disabled={user?.role === UserRole.HOTEL_PARTNER}
                                                value={formData.destinationId} onChange={e => setFormData({ ...formData, destinationId: e.target.value })}
                                                className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none appearance-none disabled:bg-slate-50">
                                                <option value="">Select Destination...</option>
                                                {destinationOptions.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Transfer Type</label>
                                        <select disabled={user?.role === UserRole.HOTEL_PARTNER}
                                            value={formData.transferType} onChange={e => setFormData({ ...formData, transferType: e.target.value as any })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-50">
                                            <option value="PVT">Private (PVT)</option>
                                            <option value="SIC">Shared (SIC)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Vehicle Type</label>
                                        <select disabled={user?.role === UserRole.HOTEL_PARTNER}
                                            value={formData.vehicleType || 'Sedan'} onChange={e => setFormData({ ...formData, vehicleType: e.target.value })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-50">
                                            <option>Sedan</option>
                                            <option>SUV</option>
                                            <option>Innova</option>
                                            <option>Tempo Traveller</option>
                                            <option>Volvo Bus</option>
                                            <option>Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Meeting Point</label>
                                        <input type="text" value={formData.meetingPoint || ''}
                                            onChange={e => setFormData({ ...formData, meetingPoint: e.target.value })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                            placeholder="e.g. Arrival Hall Gate 3" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Max Passengers</label>
                                        <input required type="number" min="1" disabled={user?.role === UserRole.HOTEL_PARTNER}
                                            value={formData.maxPassengers || ''} onChange={e => setFormData({ ...formData, maxPassengers: Number(e.target.value) })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-50" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Luggage (Bags)</label>
                                        <input required type="number" min="0"
                                            value={formData.luggageCapacity || ''} onChange={e => setFormData({ ...formData, luggageCapacity: Number(e.target.value) })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                                    </div>
                                </div>

                                <RichTextEditor
                                    label="Description"
                                    value={formData.description || ''}
                                    onChange={val => setFormData({ ...formData, description: val })}
                                    placeholder="Describe the transfer service, inclusions, meeting instructions..."
                                />
                            </div>

                            <hr className="border-slate-100" />

                            {/* Pricing */}
                            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                                    <DollarSign size={14} /> Pricing &amp; Rate Basis
                                </label>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Cost Rate (INR)</label>
                                        <div className="flex gap-2">
                                            <div className="w-16 border border-slate-200 bg-slate-100 rounded-xl px-2 py-2.5 text-sm font-bold text-slate-600 flex items-center justify-center text-xs">INR</div>
                                            <input required type="number" min="0"
                                                value={formData.cost || ''} onChange={e => setFormData({ ...formData, cost: Number(e.target.value), currency: 'INR' })}
                                                className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-lg focus:ring-2 focus:ring-brand-500 outline-none font-mono font-bold" />
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1">Set 0 for catalog mode</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Rate Basis</label>
                                        <select disabled={user?.role === UserRole.HOTEL_PARTNER}
                                            value={formData.costBasis} onChange={e => setFormData({ ...formData, costBasis: e.target.value as any })}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-100">
                                            <option value="Per Vehicle">Per Vehicle</option>
                                            <option value="Per Person">Per Person</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Night Surcharge (INR)</label>
                                        <input required type="number" min="0"
                                            value={formData.nightSurcharge || ''} onChange={e => setFormData({ ...formData, nightSurcharge: Number(e.target.value) })}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-mono" />
                                    </div>
                                </div>
                            </div>

                            {/* Seasonality */}
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Season</label>
                                    <select value={formData.season} onChange={e => setFormData({ ...formData, season: e.target.value as any })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none">
                                        <option>All Year</option><option>Peak</option><option>Off-Peak</option><option>Shoulder</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Valid From</label>
                                    <input type="date" value={formData.validFrom || ''} onChange={e => setFormData({ ...formData, validFrom: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Valid To</label>
                                    <input type="date" value={formData.validTo || ''} onChange={e => setFormData({ ...formData, validTo: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                                </div>
                            </div>

                            {/* Image URL */}
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1.5">Image URL</label>
                                <div className="flex gap-3">
                                    <div className="relative flex-1">
                                        <Globe size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                                        <input type="text" value={formData.imageUrl || ''} onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                                            className="w-full border border-slate-300 rounded-xl pl-11 pr-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                            placeholder="https://images.unsplash.com/..." />
                                    </div>
                                    {formData.imageUrl && (
                                        <img src={formData.imageUrl} alt="preview" className="w-16 h-12 rounded-lg object-cover border border-slate-200"
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                    )}
                                </div>
                            </div>

                            {/* Active toggle */}
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                                <span className="text-sm text-slate-600">Make this transfer available for booking and itinerary selection.</span>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <div className="relative flex items-center">
                                        <input type="checkbox" checked={formData.isActive !== false}
                                            onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                                            className="peer h-5 w-5 cursor-pointer appearance-none rounded border-2 border-slate-300 checked:bg-green-600 checked:border-green-600 transition-all" />
                                        <Check size={14} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100" strokeWidth={4} />
                                    </div>
                                    <span className="text-sm font-bold text-slate-700">Active</span>
                                </label>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 bg-white pb-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 text-slate-700 hover:bg-slate-100 rounded-xl font-bold border border-slate-200">Cancel</button>
                                <button type="submit" disabled={isSaving}
                                    className="px-8 py-3 bg-brand-600 text-white rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-200 flex items-center gap-2 disabled:opacity-50">
                                    {isSaving && <Loader2 size={18} className="animate-spin" />}
                                    {isSaving ? 'Saving...' : 'Save Transfer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
