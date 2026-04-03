import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, Plus, Trash2, Image as ImageIcon, Save, Search, Edit2, X, Camera, Car, Ticket, Upload, Loader, Globe } from 'lucide-react';
import { Destination, TourismActivity, TourismTransfer, SightseeingPoint, Activity, Transfer } from '../../types';
import { adminService } from '../../services/adminService';
import { useSearchParams } from 'react-router-dom';
import { mergeDestinations } from '../../utils/destinationMerge';

interface CityCardProps {
    city: Destination;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onEdit: (city: Destination) => void;
}

const CityCard: React.FC<CityCardProps> = ({ city, isSelected, onSelect, onEdit }) => (
    <div 
        onClick={() => onSelect(city.id)}
        className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-4 group relative ${isSelected ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:border-brand-300 bg-white'}`}
    >
        <div className="w-16 h-16 rounded-lg bg-slate-200 overflow-hidden flex-shrink-0">
            {city.imageUrl ? (
                <img src={city.imageUrl} alt={city.name} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><MapPin size={20}/></div>
            )}
        </div>
        <div className="flex-1 overflow-hidden">
            <h3 className="font-bold text-slate-900 truncate">{city.name || 'Unnamed City'}</h3>
            <p className="text-xs text-slate-500 truncate">{city.country}</p>
            <div className="flex gap-1 mt-1">
                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] rounded-full uppercase font-bold tracking-wider">
                    {city.tourism_type || 'General'}
                </span>
                <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase font-bold tracking-wider ${city.category === 'Domestic' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                    {city.category}
                </span>
            </div>
        </div>
        <button 
            onClick={(e) => { e.stopPropagation(); onEdit(city); }}
            className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition hover:text-brand-600"
        >
            <Edit2 size={14} />
        </button>
    </div>
);

const ClockIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
);

const ActivityCard: React.FC<{ activity: Activity; onEdit: (a: Activity) => void }> = ({ activity, onEdit }) => (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex gap-4 group relative">
        <div className="w-24 h-24 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
            {activity.imageUrl ? (
                <img src={activity.imageUrl} alt={activity.activityName} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><Ticket size={24}/></div>
            )}
        </div>
        <div className="flex-1">
            <div className="flex justify-between items-start">
                <h3 className="font-bold text-slate-900 pr-8">{activity.activityName}</h3>
                <span className="text-sm font-bold text-green-600">₹{activity.costAdult}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{activity.description}</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><ClockIcon size={12}/> {activity.duration || 'N/A'}</span>
                <span className="px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full uppercase text-[10px] font-bold">{activity.activityType}</span>
            </div>
        </div>
        <button 
            onClick={() => onEdit(activity)}
            className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition hover:text-brand-600 border border-slate-100"
        >
            <Edit2 size={14} />
        </button>
    </div>
);

const TransferCard: React.FC<{ transfer: Transfer; onEdit: (t: Transfer) => void }> = ({ transfer, onEdit }) => (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex gap-4 group relative">
        <div className="w-24 h-24 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
            {transfer.imageUrl ? (
                <img src={transfer.imageUrl} alt={transfer.transferName} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><Car size={24}/></div>
            )}
        </div>
        <div className="flex-1">
            <div className="flex justify-between items-start">
                <h3 className="font-bold text-slate-900 pr-8">{transfer.transferName}</h3>
                <span className="text-sm font-bold text-green-600">₹{transfer.costPrice}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{transfer.description}</p>
            <div className="mt-3 flex gap-2">
                <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-[10px] font-bold flex items-center gap-1 w-fit">
                    <Car size={12}/> {transfer.vehicleType}
                </span>
                <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded-md text-[10px] font-bold uppercase tracking-wider w-fit">
                    {transfer.transferType}
                </span>
            </div>
        </div>
        <button 
            onClick={() => onEdit(transfer)}
            className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition hover:text-brand-600 border border-slate-100"
        >
            <Edit2 size={14} />
        </button>
    </div>
);

const SightseeingCard: React.FC<{ point: SightseeingPoint; onEdit: (p: SightseeingPoint) => void }> = ({ point, onEdit }) => (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex gap-4 group relative">
        <div className="w-24 h-24 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
            {point.image_url ? (
                <img src={point.image_url} alt={point.name} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><Camera size={24}/></div>
            )}
        </div>
        <div className="flex-1">
            <h3 className="font-bold text-slate-900 pr-8">{point.name}</h3>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{point.description}</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-slate-500">
                {point.best_time_to_visit && <span className="flex items-center gap-1"><ClockIcon size={12}/> {point.best_time_to_visit}</span>}
                {point.entry_fee && <span className="px-2 py-0.5 bg-slate-100 rounded-full uppercase text-[10px] font-bold">Fee: {point.entry_fee}</span>}
            </div>
        </div>
        <button 
            onClick={() => onEdit(point)}
            className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition hover:text-brand-600 border border-slate-100"
        >
            <Edit2 size={14} />
        </button>
    </div>
);

// --- MODALS ---

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>
            <div className="p-6">
                {children}
            </div>
        </div>
    </div>
);

const ImageInput: React.FC<{ value?: string; onChange: (val: string) => void }> = ({ value, onChange }) => {
    const [mode, setMode] = useState<'URL' | 'UPLOAD'>('URL');
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                onChange(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">Image</label>
            <div className="flex gap-2 mb-2">
                <button 
                    type="button"
                    onClick={() => setMode('URL')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-lg border ${mode === 'URL' ? 'bg-brand-50 border-brand-200 text-brand-700' : 'border-slate-200 text-slate-600'}`}
                >
                    Image URL
                </button>
                <button 
                    type="button"
                    onClick={() => setMode('UPLOAD')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-lg border ${mode === 'UPLOAD' ? 'bg-brand-50 border-brand-200 text-brand-700' : 'border-slate-200 text-slate-600'}`}
                >
                    Upload
                </button>
            </div>
            
            {mode === 'URL' ? (
                <input 
                    type="url" 
                    value={value && !value.startsWith('data:') ? value : ''} 
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
            ) : (
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center hover:bg-slate-50 transition cursor-pointer relative">
                    <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
                    <Upload className="mx-auto text-slate-400 mb-2" size={24} />
                    <p className="text-xs text-slate-500">Click to upload or drag and drop</p>
                    <p className="text-[10px] text-slate-400 mt-1">Square image (1:1) recommended</p>
                </div>
            )}

            {value && (
                <div className="mt-2 relative w-full h-40 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                    <img src={value} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                        type="button"
                        onClick={() => onChange('')}
                        className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-red-500 transition"
                    >
                        <X size={14}/>
                    </button>
                </div>
            )}
        </div>
    );
};

export const DestinationManagement = () => {
    const [searchParams] = useSearchParams();
    const cityIdParam = searchParams.get('cityId');
    
    const [activeTab, setActiveTab] = useState<'CITIES' | 'ACTIVITIES' | 'TRANSFERS' | 'SIGHTSEEING'>('CITIES');
    const [cities, setCities] = useState<Destination[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [transfers, setTransfers] = useState<Transfer[]>([]);
    const [sightseeing, setSightseeing] = useState<SightseeingPoint[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const mergedCities = useMemo(() => mergeDestinations(cities), [cities]);
    const selectedCity = useMemo(
        () => mergedCities.find((city) => city.id === selectedCityId || city.sourceIds.includes(selectedCityId || '')) || null,
        [mergedCities, selectedCityId]
    );
    const selectedCitySourceIds = selectedCity?.sourceIds || (selectedCityId ? [selectedCityId] : []);

    // Form States
    const [showCityForm, setShowCityForm] = useState(false);
    const [editingCity, setEditingCity] = useState<Destination | null>(null);
    const [cityImage, setCityImage] = useState('');
    
    const [showActivityForm, setShowActivityForm] = useState(false);
    const [editingActivity, setEditingActivity] = useState<TourismActivity | null>(null);
    const [activityImage, setActivityImage] = useState('');

    const [showTransferForm, setShowTransferForm] = useState(false);
    const [editingTransfer, setEditingTransfer] = useState<TourismTransfer | null>(null);
    const [transferImage, setTransferImage] = useState('');

    const [showSightseeingForm, setShowSightseeingForm] = useState(false);
    const [editingSightseeing, setEditingSightseeing] = useState<SightseeingPoint | null>(null);
    const [sightseeingImage, setSightseeingImage] = useState('');

    useEffect(() => {
        fetchCities();
    }, []);

    useEffect(() => {
        if (selectedCitySourceIds.length > 0) {
            fetchActivities(selectedCitySourceIds);
            fetchTransfers(selectedCitySourceIds);
            fetchSightseeing(selectedCitySourceIds);
        }
    }, [selectedCityId, selectedCitySourceIds.join(',')]);

    // Reset image state when opening forms
    useEffect(() => { if (showCityForm && editingCity) setCityImage(editingCity.imageUrl || ''); else if (showCityForm) setCityImage(''); }, [showCityForm, editingCity]);
    useEffect(() => { if (showActivityForm && editingActivity) setActivityImage(editingActivity.image_url || ''); else if (showActivityForm) setActivityImage(''); }, [showActivityForm, editingActivity]);
    useEffect(() => { if (showTransferForm && editingTransfer) setTransferImage(editingTransfer.image_url || ''); else if (showTransferForm) setTransferImage(''); }, [showTransferForm, editingTransfer]);
    useEffect(() => { if (showSightseeingForm && editingSightseeing) setSightseeingImage(editingSightseeing.image_url || ''); else if (showSightseeingForm) setSightseeingImage(''); }, [showSightseeingForm, editingSightseeing]);

    useEffect(() => {
        if (cityIdParam) {
            setSelectedCityId(cityIdParam);
        }
    }, [cityIdParam]);

    const fetchCities = async () => {
        setLoading(true);
        try {
            const data = await adminService.getDestinations();
            setCities(data);
            const merged = mergeDestinations(data);
            if (merged.length > 0 && !selectedCityId && !cityIdParam) setSelectedCityId(merged[0].id);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchActivities = async (cityIds: string[]) => {
        try {
            const all = await adminService.getActivities();
            setActivities(all.filter(a => cityIds.includes(a.destinationId)));
        } catch (err) {
            console.error(err);
        }
    };

    const fetchTransfers = async (cityIds: string[]) => {
        try {
            const all = await adminService.getTransfers();
            setTransfers(all.filter(t => cityIds.includes(t.destinationId)));
        } catch (err) {
            console.error(err);
        }
    };

    const fetchSightseeing = async (cityIds: string[]) => {
        try {
            const datasets = await Promise.all(
                cityIds.map(async (cityId) => {
                    const res = await fetch(`/api/v1/agent/cities/${cityId}/sightseeing`);
                    if (!res.ok) throw new Error('Failed to fetch sightseeing');
                    const data = await res.json();
                    return Array.isArray(data) ? data : [];
                })
            );

            setSightseeing(
                datasets
                    .flat()
                    .filter((item, index, array) => array.findIndex((entry) => entry.id === item.id) === index)
            );
        } catch (err) {
            console.error(err);
            setSightseeing([]);
        }
    };

    const handleSaveCity = async (e: React.FormEvent) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const payload: Destination = { 
            id: editingCity?.id || '',
            name: data.name as string,
            category: data.category as any,
            country: data.country as string,
            tourism_type: data.tourism_type as any,
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
            currency: data.currency as string,
            timezone: data.timezone as string,
            description: data.description as string,
            imageUrl: cityImage,
            isActive: true
        };

        try {
            await adminService.saveDestination(payload);
            setShowCityForm(false);
            setEditingCity(null);
            fetchCities();
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveActivity = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCity?.id) return;
        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const payload: Activity = { 
            id: editingActivity?.id || '',
            destinationId: selectedCity.id,
            activityName: data.activity_name as string,
            activityType: data.activity_type as any,
            costAdult: Number(data.price),
            costChild: Number(data.price) * 0.7, // Default child price
            currency: 'INR',
            ticketIncluded: true,
            transferIncluded: false,
            isActive: true,
            description: data.description as string,
            imageUrl: activityImage,
            season: 'All Year',
            validFrom: new Date().toISOString().split('T')[0],
            validTo: '2025-12-31'
        };

        try {
            await adminService.saveActivity(payload);
            setShowActivityForm(false);
            setEditingActivity(null);
            fetchActivities(selectedCitySourceIds);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveTransfer = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCity?.id) return;
        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const payload: Transfer = { 
            id: editingTransfer?.id || '',
            destinationId: selectedCity.id,
            transferName: data.transfer_name as string,
            transferType: data.transfer_type as any,
            vehicleType: data.vehicle_type as string,
            costPrice: Number(data.price),
            currency: 'INR',
            costBasis: 'Per Vehicle',
            maxPassengers: 4,
            luggageCapacity: 2,
            nightSurcharge: 0,
            isActive: true,
            description: data.description as string,
            imageUrl: transferImage,
            season: 'All Year',
            validFrom: new Date().toISOString().split('T')[0],
            validTo: '2025-12-31'
        };

        try {
            await adminService.saveTransfer(payload);
            setShowTransferForm(false);
            setEditingTransfer(null);
            fetchTransfers(selectedCitySourceIds);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSaveSightseeing = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCity?.id) return;
        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const payload = { ...data, image_url: sightseeingImage };

        try {
            const url = editingSightseeing ? `/api/v1/agent/sightseeing/${editingSightseeing.id}` : `/api/v1/agent/cities/${selectedCity.id}/sightseeing`;
            const method = editingSightseeing ? 'PUT' : 'POST';
            
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (res.ok) {
                setShowSightseeingForm(false);
                setEditingSightseeing(null);
                fetchSightseeing(selectedCitySourceIds);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Destination Management</h1>
                    <p className="text-slate-500">Manage cities, activities, and transfers</p>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={() => { setEditingCity(null); setShowCityForm(true); }}
                        className="bg-brand-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-brand-700 transition"
                    >
                        <Plus size={18} /> Add City
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Left Sidebar: City List */}
                <div className="lg:col-span-1 flex flex-col h-[calc(100vh-200px)]">
                    <div className="mb-4 relative">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search cities..." 
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                        />
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                        {mergedCities.filter(c => 
                            (c.name?.toLowerCase() || '').includes(search.toLowerCase()) || 
                            (c.country?.toLowerCase() || '').includes(search.toLowerCase())
                        ).map(city => (
                            <CityCard 
                                key={city.id} 
                                city={city} 
                                isSelected={selectedCity?.id === city.id}
                                onSelect={setSelectedCityId}
                                onEdit={(c) => { setEditingCity(c); setShowCityForm(true); }}
                            />
                        ))}
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="lg:col-span-3 bg-slate-50 rounded-2xl p-6 border border-slate-200 h-[calc(100vh-200px)] overflow-hidden flex flex-col">
                    {selectedCity ? (
                        <>
                            <div className="flex items-center gap-4 border-b border-slate-200 pb-4 mb-6">
                                <button 
                                    onClick={() => setActiveTab('ACTIVITIES')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'ACTIVITIES' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
                                >
                                    Activities ({activities.length})
                                </button>
                                <button 
                                    onClick={() => setActiveTab('TRANSFERS')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'TRANSFERS' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
                                >
                                    Transfers ({transfers.length})
                                </button>
                                <button 
                                    onClick={() => setActiveTab('SIGHTSEEING')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'SIGHTSEEING' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
                                >
                                    Sightseeing ({sightseeing.length})
                                </button>
                                <div className="ml-auto flex items-center">
                                    {selectedCity.duplicateCount > 1 && (
                                        <span className="mr-4 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                            Merged {selectedCity.duplicateCount} duplicate city records
                                        </span>
                                    )}
                                    {activeTab === 'ACTIVITIES' && (
                                        <button 
                                            onClick={() => { setEditingActivity(null); setShowActivityForm(true); }}
                                            className="text-sm bg-brand-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-brand-700 flex items-center gap-2"
                                        >
                                            <Plus size={14}/> Add Activity
                                        </button>
                                    )}
                                    {activeTab === 'TRANSFERS' && (
                                        <button 
                                            onClick={() => { setEditingTransfer(null); setShowTransferForm(true); }}
                                            className="text-sm bg-brand-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-brand-700 flex items-center gap-2"
                                        >
                                            <Plus size={14}/> Add Transfer
                                        </button>
                                    )}
                                    {activeTab === 'SIGHTSEEING' && (
                                        <button 
                                            onClick={() => { setEditingSightseeing(null); setShowSightseeingForm(true); }}
                                            className="text-sm bg-brand-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-brand-700 flex items-center gap-2"
                                        >
                                            <Plus size={14}/> Add Sightseeing
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto pr-2">
                                {activeTab === 'ACTIVITIES' ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {activities.map(activity => (
                                            <ActivityCard 
                                                key={activity.id} 
                                                activity={activity} 
                                                onEdit={(a) => { setEditingActivity(a); setShowActivityForm(true); }}
                                            />
                                        ))}
                                        {activities.length === 0 && (
                                            <div className="col-span-2 text-center py-12 text-slate-400">
                                                No activities found for this city.
                                            </div>
                                        )}
                                    </div>
                                ) : activeTab === 'TRANSFERS' ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {transfers.map(transfer => (
                                            <TransferCard 
                                                key={transfer.id} 
                                                transfer={transfer} 
                                                onEdit={(t) => { setEditingTransfer(t); setShowTransferForm(true); }}
                                            />
                                        ))}
                                        {transfers.length === 0 && (
                                            <div className="col-span-2 text-center py-12 text-slate-400">
                                                No transfers found for this city.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {sightseeing.map(point => (
                                            <SightseeingCard 
                                                key={point.id} 
                                                point={point} 
                                                onEdit={(p) => { setEditingSightseeing(p); setShowSightseeingForm(true); }}
                                            />
                                        ))}
                                        {sightseeing.length === 0 && (
                                            <div className="col-span-2 text-center py-12 text-slate-400">
                                                No sightseeing points found for this city.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400">
                            <MapPin size={48} className="mb-4 opacity-20" />
                            <p>Select a city to manage details</p>
                        </div>
                    )}
                </div>
            </div>

            {/* CITY FORM MODAL */}
            {showCityForm && (
                <Modal title={editingCity ? 'Edit Destination' : 'Add Destination'} onClose={() => setShowCityForm(false)}>
                    <form onSubmit={handleSaveCity} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Name</label>
                                <input name="name" defaultValue={editingCity?.name} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Category</label>
                                <select name="category" defaultValue={editingCity?.category || 'Domestic'} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                                    <option value="Domestic">Domestic</option>
                                    <option value="International">International</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Country</label>
                                <input name="country" defaultValue={editingCity?.country || 'India'} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Tourism Type</label>
                                <select name="tourism_type" defaultValue={editingCity?.tourism_type} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                                    <option value="heritage">Heritage</option>
                                    <option value="hill_station">Hill Station</option>
                                    <option value="beach">Beach</option>
                                    <option value="metro">Metro</option>
                                    <option value="religious">Religious</option>
                                    <option value="wildlife">Wildlife</option>
                                    <option value="nature">Nature</option>
                                    <option value="adventure">Adventure</option>
                                    <option value="cultural">Cultural</option>
                                    <option value="desert">Desert</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Latitude</label>
                                <input name="latitude" type="number" step="any" defaultValue={editingCity?.latitude} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Longitude</label>
                                <input name="longitude" type="number" step="any" defaultValue={editingCity?.longitude} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Currency</label>
                                <input name="currency" defaultValue={editingCity?.currency || 'INR'} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Timezone</label>
                                <input name="timezone" defaultValue={editingCity?.timezone || 'GMT+5:30'} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700">Description</label>
                            <textarea name="description" defaultValue={editingCity?.description} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" rows={2} />
                        </div>
                        
                        <ImageInput value={cityImage} onChange={setCityImage} />

                        <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => setShowCityForm(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Save City</button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* ACTIVITY FORM MODAL */}
            {showActivityForm && (
                <Modal title={editingActivity ? 'Edit Activity' : 'Add Activity'} onClose={() => setShowActivityForm(false)}>
                    <form onSubmit={handleSaveActivity} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Activity Name</label>
                            <input name="activity_name" defaultValue={editingActivity?.activity_name} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Price (₹)</label>
                                <input name="price" type="number" defaultValue={editingActivity?.price} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Duration (Hours)</label>
                                <input name="duration_hours" type="number" step="0.5" defaultValue={editingActivity?.duration_hours} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Category</label>
                            <select name="activity_type" defaultValue={editingActivity?.activityType} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                                <option value="Sightseeing">Sightseeing</option>
                                <option value="Activity">Activity</option>
                                <option value="Excursion">Excursion</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Description</label>
                            <textarea name="description" defaultValue={editingActivity?.description} rows={3} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        
                        <ImageInput value={activityImage} onChange={setActivityImage} />

                        <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => setShowActivityForm(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Save Activity</button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* TRANSFER FORM MODAL */}
            {showTransferForm && (
                <Modal title={editingTransfer ? 'Edit Transfer' : 'Add Transfer'} onClose={() => setShowTransferForm(false)}>
                    <form onSubmit={handleSaveTransfer} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Transfer Name</label>
                            <input name="transfer_name" defaultValue={editingTransfer?.transfer_name} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Vehicle Type</label>
                                <select name="vehicle_type" defaultValue={editingTransfer?.vehicle_type} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                                    <option value="Sedan">Sedan</option>
                                    <option value="SUV">SUV</option>
                                    <option value="Innova">Innova</option>
                                    <option value="Tempo Traveller">Tempo Traveller</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Transfer Type</label>
                                <select name="transfer_type" defaultValue={editingTransfer?.transferType} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                                    <option value="Arrival">Arrival</option>
                                    <option value="Departure">Departure</option>
                                    <option value="Local">Local</option>
                                    <option value="Intercity">Intercity</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Price (₹)</label>
                            <input name="price" type="number" defaultValue={editingTransfer?.price} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Description</label>
                            <textarea name="description" defaultValue={editingTransfer?.description} rows={3} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        
                        <ImageInput value={transferImage} onChange={setTransferImage} />

                        <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => setShowTransferForm(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Save Transfer</button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* SIGHTSEEING FORM MODAL */}
            {showSightseeingForm && (
                <Modal title={editingSightseeing ? 'Edit Sightseeing' : 'Add Sightseeing'} onClose={() => setShowSightseeingForm(false)}>
                    <form onSubmit={handleSaveSightseeing} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Point Name</label>
                            <input name="name" defaultValue={editingSightseeing?.name} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Best Time to Visit</label>
                                <input name="best_time_to_visit" defaultValue={editingSightseeing?.best_time_to_visit} placeholder="e.g. Morning, Sunset" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Entry Fee</label>
                                <input name="entry_fee" defaultValue={editingSightseeing?.entry_fee} placeholder="e.g. Free, ₹200" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Description</label>
                            <textarea name="description" defaultValue={editingSightseeing?.description} rows={3} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                        </div>
                        
                        <ImageInput value={sightseeingImage} onChange={setSightseeingImage} />

                        <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => setShowSightseeingForm(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700">Save Sightseeing</button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
};
