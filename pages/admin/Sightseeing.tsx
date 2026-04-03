

import React, { useState, useMemo, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { UserRole, Activity, Destination, ActivityTransferOptions } from '../../types';
import {
    Edit2, Trash2, Plus, X, Camera, Clock, Search, DollarSign,
    Check, MapPin, Loader2, Bus, Car, Ticket, LayoutGrid, List,
    ChevronDown, ChevronUp, Globe, Tag, Filter
} from 'lucide-react';
import { InventoryImportExport } from '../../components/admin/InventoryImportExport';
import { RichTextEditor } from '../../components/ui/RichTextEditor';
import { buildDestinationOptions } from '../../utils/destinationMerge';

const DEFAULT_OPTIONS: ActivityTransferOptions = {
    sic: { enabled: false, costPerPerson: 0 },
    pvt: { enabled: false, costPerVehicle: 0, vehicleCapacity: 4 }
};

const ACTIVITY_TYPES = ['City Tour', 'Heritage', 'Adventure', 'Cruise', 'Show', 'Theme Park', 'Wildlife', 'Religious', 'Nature', 'Other'];
const SEASON_COLORS: Record<string, string> = {
    'Peak': 'bg-orange-100 text-orange-700 border-orange-200',
    'Off-Peak': 'bg-blue-100 text-blue-700 border-blue-200',
    'Shoulder': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    'All Year': 'bg-green-100 text-green-700 border-green-200',
};
const TYPE_COLORS: Record<string, string> = {
    'Heritage': 'bg-amber-50 text-amber-700',
    'Adventure': 'bg-red-50 text-red-700',
    'City Tour': 'bg-blue-50 text-blue-700',
    'Cruise': 'bg-cyan-50 text-cyan-700',
    'Wildlife': 'bg-emerald-50 text-emerald-700',
    'Religious': 'bg-purple-50 text-purple-700',
    'Nature': 'bg-green-50 text-green-700',
};

export const Sightseeing: React.FC = () => {
    const { user } = useAuth();

    const [allDestinations, setAllDestinations] = useState<Destination[]>([]);
    const [allActivities, setAllActivities] = useState<Activity[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const canEdit = user?.role === UserRole.ADMIN || user?.role === UserRole.STAFF || user?.role === UserRole.OPERATOR;
    const showCost = user?.role !== UserRole.AGENT;

    useEffect(() => { refreshData(); }, []);

    const refreshData = async () => {
        setIsLoading(true);
        try {
            const [activitiesData, destinationsData] = await Promise.all([
                adminService.getActivities(),
                adminService.getDestinations()
            ]);
            setAllActivities(activitiesData || []);
            setAllDestinations(destinationsData || []);
        } catch (error) {
            console.error("Failed to load sightseeing data", error);
        } finally {
            setIsLoading(false);
        }
    };

    const displayedActivities = useMemo(() => {
        if (user?.role === UserRole.OPERATOR) {
            return allActivities.filter(a => a.operatorId === user.id);
        }
        return allActivities;
    }, [allActivities, user]);

    const [activities, setActivities] = useState<Activity[]>(displayedActivities);
    useEffect(() => { setActivities(displayedActivities); }, [displayedActivities]);

    // UI state
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
    const [expandedDesc, setExpandedDesc] = useState<string | null>(null);

    // Filters
    const [search, setSearch] = useState('');
    const [filterDest, setFilterDest] = useState('ALL');
    const [filterType, setFilterType] = useState('ALL');
    const [filterSeason, setFilterSeason] = useState('ALL');

    const [formData, setFormData] = useState<Partial<Activity>>({});
    const [transferOpts, setTransferOpts] = useState<ActivityTransferOptions>(DEFAULT_OPTIONS);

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

    const resolveActivityDestination = (activity: Partial<Activity> & { city?: string }) => {
        const directMatch = activity.destinationId ? destinationLookup.byId.get(activity.destinationId) : undefined;
        if (directMatch) return directMatch;

        const fallbackKey = normalizeLookup(activity.destinationId || activity.city);
        if (!fallbackKey) return undefined;

        return destinationLookup.byKey.get(fallbackKey);
    };

    const getActivityDestinationLabel = (activity: Partial<Activity> & { city?: string }) => {
        const destination = resolveActivityDestination(activity);
        if (destination) {
            return getDestinationLabel(destination) || 'Unknown';
        }

        const legacyCity = normalizeLookup(activity.destinationId) ? activity.destinationId : activity.city;
        return legacyCity || 'Unknown';
    };

    const handleOpenModal = (activity?: Activity) => {
        if (activity) {
            setEditingActivity(activity);
            setFormData({ ...activity });
            setTransferOpts(activity.transferOptions || DEFAULT_OPTIONS);
        } else {
            setEditingActivity(null);
            setFormData({
                isActive: true,
                destinationId: destinationOptions.length > 0 ? destinationOptions[0].id : '',
                activityName: '',
                activityType: 'City Tour',
                currency: 'INR',
                description: '',
                notes: '',
                duration: '3 Hours',
                startTime: 'Flexible',
                imageUrl: '',
                season: 'All Year',
                costAdult: 0,
                costChild: 0,
                validFrom: new Date().toISOString().split('T')[0],
                validTo: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
            });
            setTransferOpts(DEFAULT_OPTIONS);
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.activityName?.trim()) { alert("Activity Name is required."); return; }
        if (!formData.destinationId) { alert("Please select a Destination."); return; }
        setIsSaving(true);
        try {
            const payload: Activity = {
                id: editingActivity?.id || '',
                activityName: formData.activityName,
                name: formData.activityName,
                destinationId: formData.destinationId,
                activityType: (formData.activityType || 'City Tour') as any,
                costAdult: Number(formData.costAdult) || 0,
                costChild: Number(formData.costChild) || 0,
                costPrice: Number(formData.costAdult) || 0,
                transferOptions: transferOpts,
                currency: 'INR',
                ticketIncluded: true,
                transferIncluded: false,
                isActive: formData.isActive !== undefined ? formData.isActive : true,
                operatorId: user?.role === UserRole.OPERATOR ? user.id : (editingActivity?.operatorId || 'admin'),
                operatorName: user?.role === UserRole.OPERATOR ? user.name : (editingActivity?.operatorName || 'System Admin'),
                description: formData.description || '',
                notes: formData.notes || '',
                duration: formData.duration || '3 Hours',
                startTime: formData.startTime || 'Flexible',
                imageUrl: formData.imageUrl || '',
                season: (formData.season || 'All Year') as any,
                validFrom: formData.validFrom || new Date().toISOString().split('T')[0],
                validTo: formData.validTo || new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
                type: 'ACTIVITY',
                status: editingActivity?.status || 'APPROVED',
                version: editingActivity?.version || 1,
                isCurrent: true,
                productId: editingActivity?.productId || '',
                createdAt: editingActivity?.createdAt || new Date().toISOString()
            };
            await adminService.saveActivity(payload);
            await refreshData();
            setIsModalOpen(false);
        } catch (error: any) {
            alert(`Failed to save activity: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Delete this activity?')) {
            try {
                await adminService.deleteActivity(id);
                await refreshData();
            } catch { alert("Failed to delete activity."); }
        }
    };

    const updateSic = (field: string, value: any) => setTransferOpts(prev => ({ ...prev, sic: { ...prev.sic, [field]: value } }));
    const updatePvt = (field: string, value: any) => setTransferOpts(prev => ({ ...prev, pvt: { ...prev.pvt, [field]: value } }));

    // ── Filtered display ─────────────────────────────────────
    const filteredData = useMemo(() => {
        return activities.filter(a => {
            const matchesSearch = (a.activityName?.toLowerCase() || '').includes(search.toLowerCase()) ||
                (a.description?.toLowerCase() || '').includes(search.toLowerCase());
            const resolvedDestination = resolveActivityDestination(a);
            const selectedOption = destinationOptionLookup.get(filterDest);
            const matchesSelectedDestination = selectedOption
                ? selectedOption.sourceIds.includes(resolvedDestination?.id || '') || selectedOption.sourceIds.includes(a.destinationId || '')
                : resolvedDestination?.id === filterDest || a.destinationId === filterDest;
            const matchesDest = filterDest === 'ALL' || matchesSelectedDestination;
            const matchesType = filterType === 'ALL' || a.activityType === filterType;
            const matchesSeason = filterSeason === 'ALL' || a.season === filterSeason;
            return matchesSearch && matchesDest && matchesType && matchesSeason;
        });
    }, [activities, search, filterDest, filterType, filterSeason, destinationLookup, destinationOptionLookup]);

    // Strip HTML for preview
    const stripHtml = (html: string) => html?.replace(/<[^>]+>/g, '') || '';

    const stats = {
        total: displayedActivities.length,
        active: displayedActivities.filter(a => a.isActive).length,
        destinations: new Set(displayedActivities.map(a => a.destinationId)).size,
        types: new Set(displayedActivities.map(a => a.activityType)).size,
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Sightseeing & Tours</h1>
                    <p className="text-slate-500 mt-1">Manage activities, excursions and tourism catalog for all destinations.</p>
                </div>
                {canEdit && (
                    <div className="flex gap-2 flex-wrap">
                        <InventoryImportExport
                            data={displayedActivities}
                            headers={['id', 'activityName', 'destinationId', 'activityType', 'costAdult', 'costChild', 'currency', 'isActive']}
                            filename="activities"
                            onImport={() => refreshData()}
                        />
                        <button
                            onClick={() => handleOpenModal()}
                            disabled={isLoading}
                            className="bg-brand-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-brand-700 transition shadow-lg shadow-brand-200 font-medium text-sm disabled:opacity-50"
                        >
                            <Plus size={18} /> Add Activity
                        </button>
                    </div>
                )}
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total Activities', value: stats.total, icon: Ticket, color: 'brand', bg: 'bg-brand-50 text-brand-600' },
                    { label: 'Active', value: stats.active, icon: Check, color: 'emerald', bg: 'bg-emerald-50 text-emerald-600' },
                    { label: 'Destinations', value: stats.destinations, icon: MapPin, color: 'blue', bg: 'bg-blue-50 text-blue-600' },
                    { label: 'Activity Types', value: stats.types, icon: Tag, color: 'purple', bg: 'bg-purple-50 text-purple-600' },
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

            {/* Filters & View Toggle */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by name or description..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none bg-white shadow-sm transition-all"
                    />
                </div>
                <div className="flex gap-2 w-full md:w-auto overflow-x-auto items-center">
                    <Filter size={16} className="text-slate-400 flex-shrink-0" />
                    <select value={filterDest} onChange={e => setFilterDest(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm min-w-[150px]">
                        <option value="ALL">All Destinations</option>
                        {destinationOptions.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                    </select>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm min-w-[130px]">
                        <option value="ALL">All Types</option>
                        {ACTIVITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select value={filterSeason} onChange={e => setFilterSeason(e.target.value)}
                        className="px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none shadow-sm min-w-[120px]">
                        <option value="ALL">All Seasons</option>
                        <option>Peak</option><option>Off-Peak</option><option>Shoulder</option><option>All Year</option>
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
                    <p>Loading activities...</p>
                </div>
            ) : filteredData.length === 0 ? (
                <div className="p-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                    <Camera size={56} className="mx-auto mb-4 text-slate-300" />
                    <p className="font-bold text-lg mb-1">No sightseeing activities found.</p>
                    <p className="text-sm text-slate-400">Try adjusting your filters or adding a new activity.</p>
                </div>
            ) : viewMode === 'grid' ? (
                /* ── GRID VIEW ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredData.map(activity => {
                        const opts = activity.transferOptions || DEFAULT_OPTIONS;
                        const isExpanded = expandedDesc === activity.id;
                        const plainDesc = stripHtml(activity.description || '');
                        return (
                            <div key={activity.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all overflow-hidden group flex flex-col">
                                {/* Image */}
                                <div className="relative h-48 bg-slate-100 overflow-hidden">
                                    {activity.imageUrl ? (
                                        <img
                                            src={activity.imageUrl}
                                            alt={activity.activityName}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Camera size={40} className="text-slate-300" />
                                        </div>
                                    )}
                                    {/* Overlays */}
                                    <div className="absolute top-3 left-3 flex gap-1.5">
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${activity.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-white'}`}>
                                            {activity.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold border ${SEASON_COLORS[activity.season || 'All Year'] || 'bg-white text-slate-600'}`}>
                                            {activity.season || 'All Year'}
                                        </span>
                                    </div>
                                    {canEdit && (
                                        <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleOpenModal(activity)} className="w-8 h-8 bg-white rounded-lg shadow flex items-center justify-center text-slate-600 hover:text-brand-600 transition">
                                                <Edit2 size={14} />
                                            </button>
                                            <button onClick={() => handleDelete(activity.id)} className="w-8 h-8 bg-white rounded-lg shadow flex items-center justify-center text-slate-600 hover:text-red-600 transition">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    )}
                                    {/* Type badge */}
                                    <div className="absolute bottom-3 left-3">
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${TYPE_COLORS[activity.activityType] || 'bg-white text-slate-700'} border border-white/30`}>
                                            {activity.activityType}
                                        </span>
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="p-4 flex-1 flex flex-col">
                                    <h3 className="font-bold text-slate-900 text-sm leading-tight mb-1">{activity.activityName}</h3>
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                                        <MapPin size={10} /><span>{getActivityDestinationLabel(activity)}</span>
                                        <span>·</span>
                                        <Clock size={10} /><span>{activity.duration || '-'}</span>
                                    </div>

                                    {/* Description */}
                                    {plainDesc && (
                                        <div className="mb-3">
                                            <p className={`text-xs text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-3'}`}>
                                                {plainDesc}
                                            </p>
                                            {plainDesc.length > 120 && (
                                                <button
                                                    onClick={() => setExpandedDesc(isExpanded ? null : activity.id)}
                                                    className="text-xs text-brand-600 font-medium mt-1 flex items-center gap-1 hover:underline"
                                                >
                                                    {isExpanded ? <><ChevronUp size={12} />Less</> : <><ChevronDown size={12} />Read more</>}
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <div className="mt-auto">
                                        {/* Transfer options */}
                                        <div className="flex gap-1.5 mb-3">
                                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">TKT</span>
                                            {opts.sic?.enabled && <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">SIC</span>}
                                            {opts.pvt?.enabled && <span className="text-[10px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full border border-purple-100">PVT</span>}
                                        </div>

                                        {/* Price */}
                                        {showCost && (
                                            <div className="bg-slate-50 rounded-lg px-3 py-2 flex justify-between items-center">
                                                <span className="text-xs text-slate-500">Adult</span>
                                                <span className="text-sm font-black text-slate-900 font-mono">
                                                    {activity.costAdult === 0 ? 'Catalog' : `INR ${activity.costAdult.toLocaleString()}`}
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
                                <th className="px-5 py-4 w-20">Image</th>
                                <th className="px-5 py-4">Activity</th>
                                <th className="px-5 py-4">Description</th>
                                <th className="px-5 py-4">Season</th>
                                {showCost && <th className="px-5 py-4">Cost</th>}
                                <th className="px-5 py-4">Options</th>
                                <th className="px-5 py-4">Status</th>
                                {canEdit && <th className="px-5 py-4 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredData.map(activity => {
                                const opts = activity.transferOptions || DEFAULT_OPTIONS;
                                return (
                                    <tr key={activity.id} className="hover:bg-brand-50/30 transition-colors group">
                                        <td className="px-5 py-3">
                                            <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                                                {activity.imageUrl ? (
                                                    <img src={activity.imageUrl} alt={activity.activityName} className="w-full h-full object-cover" />
                                                ) : <Camera size={18} className="text-slate-400 m-auto mt-4" />}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="font-bold text-slate-900">{activity.activityName}</div>
                                            <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                                                <MapPin size={10} />{getActivityDestinationLabel(activity)}
                                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${TYPE_COLORS[activity.activityType] || 'bg-slate-100 text-slate-600'}`}>{activity.activityType}</span>
                                                <Clock size={10} />{activity.duration}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 max-w-xs">
                                            <p className="text-xs text-slate-500 line-clamp-2">{stripHtml(activity.description || '-')}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-[10px] px-2 py-1 rounded-full border font-bold ${SEASON_COLORS[activity.season || 'All Year'] || ''}`}>
                                                {activity.season || 'All Year'}
                                            </span>
                                        </td>
                                        {showCost && (
                                            <td className="px-5 py-3 font-mono font-bold text-slate-900 text-sm">
                                                {activity.costAdult === 0 ? <span className="text-slate-400 font-normal text-xs">Catalog</span> : `INR ${activity.costAdult.toLocaleString()}`}
                                            </td>
                                        )}
                                        <td className="px-5 py-3 text-xs">
                                            <div className="flex gap-1">
                                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">TKT</span>
                                                {opts.sic?.enabled && <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">SIC</span>}
                                                {opts.pvt?.enabled && <span className="bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded border border-purple-100">PVT</span>}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${activity.isActive ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                                                <div className={`w-1.5 h-1.5 rounded-full ${activity.isActive ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                                                {activity.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        {canEdit && (
                                            <td className="px-5 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => handleOpenModal(activity)} className="p-2 text-slate-500 hover:text-brand-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition">
                                                        <Edit2 size={15} />
                                                    </button>
                                                    <button onClick={() => handleDelete(activity.id)} className="p-2 text-slate-500 hover:text-red-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition">
                                                        <Trash2 size={15} />
                                                    </button>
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
                    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 sticky top-0 z-10 backdrop-blur-md">
                            <h2 className="text-xl font-bold text-slate-900">{editingActivity ? 'Edit Activity' : 'New Activity'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-7">
                            {/* Basics */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Activity Name *</label>
                                    <input required type="text" value={formData.activityName || ''}
                                        onChange={e => setFormData({ ...formData, activityName: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-medium shadow-sm"
                                        placeholder="e.g. Taj Mahal Sunrise Visit" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Destination *</label>
                                        <div className="relative">
                                            <MapPin size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                                            <select required value={formData.destinationId}
                                                onChange={e => setFormData({ ...formData, destinationId: e.target.value })}
                                                className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none appearance-none">
                                                <option value="">Select Destination...</option>
                                                {destinationOptions.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Activity Type</label>
                                        <select value={formData.activityType} onChange={e => setFormData({ ...formData, activityType: e.target.value as any })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none">
                                            {ACTIVITY_TYPES.map(t => <option key={t}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Duration</label>
                                        <input type="text" value={formData.duration || ''} onChange={e => setFormData({ ...formData, duration: e.target.value })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                            placeholder="e.g. 3 Hours / Full Day" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Start Time</label>
                                        <input type="text" value={formData.startTime || ''} onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                                            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                            placeholder="e.g. 07:00 AM / Flexible" />
                                    </div>
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Pricing */}
                            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <DollarSign size={14} /> Pricing Configuration
                                </h3>
                                {/* Base Ticket */}
                                <div className="p-4 rounded-lg border bg-white border-brand-300 shadow-sm mb-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="bg-brand-100 text-brand-600 p-1.5 rounded"><Ticket size={18} /></div>
                                        <span className="font-bold text-slate-800">Base Ticket (Without Transfer)</span>
                                        <span className="text-xs text-slate-400 ml-auto">Set 0 for catalog mode</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Adult Price (INR)</label>
                                            <input type="number" min="0" value={formData.costAdult}
                                                onChange={e => setFormData({ ...formData, costAdult: Number(e.target.value) })}
                                                className="w-full border border-slate-300 rounded-lg p-2 font-mono" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Child Price (INR)</label>
                                            <input type="number" min="0" value={formData.costChild}
                                                onChange={e => setFormData({ ...formData, costChild: Number(e.target.value) })}
                                                className="w-full border border-slate-300 rounded-lg p-2 font-mono" />
                                        </div>
                                    </div>
                                </div>
                                {/* SIC */}
                                <div className={`p-4 rounded-lg border mb-3 transition-all ${transferOpts.sic.enabled ? 'bg-white border-blue-300 shadow-sm' : 'bg-slate-100 border-slate-200 opacity-75'}`}>
                                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                                        <input type="checkbox" checked={transferOpts.sic.enabled} onChange={e => updateSic('enabled', e.target.checked)}
                                            className="rounded text-blue-600" />
                                        <Bus size={16} className="text-blue-500" />
                                        <span className="font-bold text-slate-800 text-sm">Shared Transfer (SIC) Add-on</span>
                                    </label>
                                    {transferOpts.sic.enabled && (
                                        <div className="pl-6">
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cost Per Person (INR)</label>
                                            <input type="number" min="0" value={transferOpts.sic.costPerPerson}
                                                onChange={e => updateSic('costPerPerson', Number(e.target.value))}
                                                className="w-full border border-slate-300 rounded-lg p-2 font-mono" />
                                        </div>
                                    )}
                                </div>
                                {/* PVT */}
                                <div className={`p-4 rounded-lg border transition-all ${transferOpts.pvt.enabled ? 'bg-white border-purple-300 shadow-sm' : 'bg-slate-100 border-slate-200 opacity-75'}`}>
                                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                                        <input type="checkbox" checked={transferOpts.pvt.enabled} onChange={e => updatePvt('enabled', e.target.checked)}
                                            className="rounded text-purple-600" />
                                        <Car size={16} className="text-purple-500" />
                                        <span className="font-bold text-slate-800 text-sm">Private Transfer (PVT) Add-on</span>
                                    </label>
                                    {transferOpts.pvt.enabled && (
                                        <div className="grid grid-cols-2 gap-4 pl-6">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cost Per Vehicle (INR)</label>
                                                <input type="number" min="0" value={transferOpts.pvt.costPerVehicle}
                                                    onChange={e => updatePvt('costPerVehicle', Number(e.target.value))}
                                                    className="w-full border border-slate-300 rounded-lg p-2 font-mono" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vehicle Capacity</label>
                                                <input type="number" min="1" value={transferOpts.pvt.vehicleCapacity}
                                                    onChange={e => updatePvt('vehicleCapacity', Number(e.target.value))}
                                                    className="w-full border border-slate-300 rounded-lg p-2 font-mono" />
                                            </div>
                                        </div>
                                    )}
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

                            {/* Image URL with preview */}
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
                                        <img src={formData.imageUrl} alt="preview" className="w-16 h-12 rounded-lg object-cover border border-slate-200 shadow-sm"
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                    )}
                                </div>
                            </div>

                            {/* Description */}
                            <RichTextEditor
                                label="Description"
                                value={formData.description || ''}
                                onChange={val => setFormData({ ...formData, description: val })}
                                placeholder="Detailed description with history, highlights, tips..."
                            />

                            {/* Active toggle */}
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                                <span className="text-sm text-slate-600">Show this activity to agents and in the itinerary builder.</span>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <div className="relative flex items-center">
                                        <input type="checkbox" checked={formData.isActive !== undefined ? formData.isActive : true}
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
                                    {isSaving ? 'Saving...' : 'Save Activity'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
