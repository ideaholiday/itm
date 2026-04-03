import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { promotionService, PromotionContact } from '../../../services/promotionService';
import { Upload, Search, Filter, Trash2, CheckSquare, Square, Download, Plus, RefreshCw, History, MoreVertical, Edit2, X, UserPlus } from 'lucide-react';
import { format } from 'date-fns';

export const ContactManager: React.FC = () => {
    const navigate = useNavigate();
    const [contacts, setContacts] = useState<PromotionContact[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedTag, setSelectedTag] = useState('All');
    const [selectedStatus, setSelectedStatus] = useState<'All' | 'Subscribed' | 'Unsubscribed'>('All');
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isUploading, setIsUploading] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingContact, setEditingContact] = useState<PromotionContact | null>(null);
    const [newContact, setNewContact] = useState<Omit<PromotionContact, 'id' | 'updatedAt'>>({
        name: '',
        phone: '',
        email: '',
        city: '',
        tag: 'Manual'
    });
    const [newTag, setNewTag] = useState('Group_' + format(new Date(), 'MMM_dd'));
    const [globalStats, setGlobalStats] = useState<any>(null);

    useEffect(() => {
        loadContacts();
        loadStats();
    }, [selectedTag]);

    const loadStats = async () => {
        try {
            const res = await promotionService.getStats();
            setGlobalStats(res);
        } catch (error) {
            console.error(error);
        }
    };

    const loadContacts = async () => {
        setLoading(true);
        try {
            const res = await promotionService.getContacts(selectedTag === 'All' ? undefined : selectedTag);
            setContacts(res);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const res = await promotionService.importContacts(file, newTag);
            alert(`Successfully imported ${res.count} contacts!`);
            setShowUploadModal(false);
            loadContacts();
        } catch (error) {
            alert('Upload failed. Please check the file format.');
        } finally {
            setIsUploading(false);
        }
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredContacts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredContacts.map(c => c.id)));
        }
    };

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const handleAddOrUpdateContact = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingContact) {
                await promotionService.updateContact(editingContact.id, newContact);
            } else {
                await promotionService.addContact(newContact);
            }
            setShowAddModal(false);
            setEditingContact(null);
            setNewContact({ name: '', phone: '', email: '', city: '', tag: 'Manual' });
            loadContacts();
        } catch (err) {
            console.error('Failed to save contact:', err);
            alert('Failed to save contact. Please check the data.');
        }
    };

    const handleDeleteContact = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this contact?')) return;
        try {
            await promotionService.deleteContact(id);
            loadContacts();
        } catch (err) {
            console.error('Failed to delete contact:', err);
        }
    };

    const openEditModal = (contact: PromotionContact) => {
        setEditingContact(contact);
        setNewContact({
            name: contact.name,
            phone: contact.phone,
            email: contact.email,
            city: contact.city,
            tag: contact.tag
        });
        setShowAddModal(true);
    };

    const filteredContacts = contacts.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || 
                              c.phone.includes(search) ||
                              c.city.toLowerCase().includes(search.toLowerCase());
        
        const matchesStatus = selectedStatus === 'All' || 
                             (selectedStatus === 'Subscribed' && !c.isUnsubscribed) ||
                             (selectedStatus === 'Unsubscribed' && c.isUnsubscribed);
        
        return matchesSearch && matchesStatus;
    });

    const tags = ['All', ...Array.from(new Set(contacts.map(c => c.tag)))];

    return (
        <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 tracking-tight">Promotion Contacts</h1>
                    <p className="text-slate-500 font-medium">Manage and segment your travelers for WhatsApp campaigns.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setShowUploadModal(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        <Upload size={18} />
                        Import Excel
                    </button>
                    <button 
                        onClick={() => navigate('/admin/whatsapp/campaigns')}
                        className="bg-white hover:bg-slate-50 text-slate-600 px-5 py-2.5 rounded-xl font-bold border border-slate-200 shadow-sm transition-all flex items-center gap-2"
                    >
                        <History size={18} />
                        History
                    </button>
                    <button 
                        onClick={() => {
                            setEditingContact(null);
                            setNewContact({ name: '', phone: '', email: '', city: '', tag: 'Manual' });
                            setShowAddModal(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold border border-indigo-500 shadow-sm transition-all flex items-center gap-2"
                    >
                        <UserPlus size={18} />
                        Add Contact
                    </button>
                    {selectedIds.size > 0 && (
                        <button 
                            onClick={() => navigate('/admin/whatsapp/campaigns/new', { state: { selectedIds: Array.from(selectedIds) } })}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-200 animate-in zoom-in"
                        >
                            <Plus size={18} />
                            Create Campaign ({selectedIds.size})
                        </button>
                    )}
                </div>
            </div>

            {/* Global Stats Overview */}
            {globalStats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                    <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] border border-white/50 shadow-sm transition-all hover:shadow-indigo-100 hover:scale-[1.02]">
                        <div className="text-3xl font-black text-slate-800 tracking-tighter">{globalStats.totalContacts}</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Total Reach</div>
                    </div>
                    <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] border border-white/50 shadow-sm transition-all hover:shadow-indigo-100 hover:scale-[1.02]">
                        <div className="text-3xl font-black text-indigo-600 tracking-tighter">{globalStats.totalCampaigns}</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Campaigns</div>
                    </div>
                    <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] border border-white/50 shadow-sm transition-all hover:shadow-indigo-100 hover:scale-[1.02]">
                        <div className="text-3xl font-black text-emerald-600 tracking-tighter">{globalStats.totalSent}</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Msgs Sent</div>
                    </div>
                    <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] border border-white/50 shadow-sm transition-all hover:shadow-indigo-100 hover:scale-[1.02]">
                        <div className="text-3xl font-black text-rose-500 tracking-tighter">{globalStats.efficiency}%</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Read Rate</div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Sidebar Filters */}
                <div className="space-y-6">
                    <div className="bg-white/70 backdrop-blur-md p-5 rounded-3xl border border-white/50 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Search</h3>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input 
                                type="text"
                                placeholder="Search by name, phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                            />
                        </div>
                    </div>

                    <div className="bg-white/70 backdrop-blur-md p-5 rounded-3xl border border-white/50 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Subscription</h3>
                        <div className="flex flex-wrap gap-2">
                            {['All', 'Subscribed', 'Unsubscribed'].map(status => (
                                <button
                                    key={status}
                                    onClick={() => setSelectedStatus(status as any)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        selectedStatus === status 
                                        ? 'bg-rose-500 text-white shadow-md shadow-rose-100' 
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white/70 backdrop-blur-md p-5 rounded-3xl border border-white/50 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Segment / Tags</h3>
                        <div className="flex flex-wrap gap-2">
                            {tags.map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => setSelectedTag(tag)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        selectedTag === tag 
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' 
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {tag}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main Table */}
                <div className="md:col-span-3">
                    <div className="bg-white/70 backdrop-blur-md rounded-[2.5rem] border border-white/50 shadow-xl overflow-hidden">
                        <table className="w-full text-left border-separate border-spacing-0">
                            <thead>
                                <tr className="bg-slate-50/50">
                                    <th className="p-5 border-b border-slate-100 first:pl-8">
                                        <button onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-600 transition-colors">
                                            {selectedIds.size === filteredContacts.length && filteredContacts.length > 0 ? (
                                                <CheckSquare size={20} className="text-indigo-600" />
                                            ) : (
                                                <Square size={20} />
                                            )}
                                        </button>
                                    </th>
                                    <th className="p-5 border-b border-slate-100 text-xs font-black text-slate-400 uppercase tracking-widest">Name</th>
                                    <th className="p-5 border-b border-slate-100 text-xs font-black text-slate-400 uppercase tracking-widest">Contact</th>
                                    <th className="p-5 border-b border-slate-100 text-xs font-black text-slate-400 uppercase tracking-widest">City</th>
                                    <th className="p-5 border-b border-slate-100 text-xs font-black text-slate-400 uppercase tracking-widest">Tag</th>
                                    <th className="p-5 border-b border-slate-100 text-xs font-black text-slate-400 uppercase tracking-widest text-right pr-8">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="p-12 text-center text-slate-400 font-medium italic">
                                            Loading contacts...
                                        </td>
                                    </tr>
                                ) : filteredContacts.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-12 text-center text-slate-400 font-medium italic">
                                            No contacts found.
                                        </td>
                                    </tr>
                                ) : filteredContacts.map(contact => (
                                    <tr key={contact.id} className="group hover:bg-indigo-50/30 transition-colors">
                                        <td className="p-5 first:pl-8">
                                            <button onClick={() => toggleSelect(contact.id)} className="text-slate-300 group-hover:text-slate-400 transition-colors">
                                                {selectedIds.has(contact.id) ? (
                                                    <CheckSquare size={20} className="text-indigo-600" />
                                                ) : (
                                                    <Square size={20} />
                                                )}
                                            </button>
                                        </td>
                                        <td className="p-5">
                                            <div className="flex items-center gap-2">
                                                <div className="font-bold text-slate-700">{contact.name}</div>
                                                {contact.isUnsubscribed && (
                                                    <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[8px] font-black uppercase tracking-widest border border-rose-100">
                                                        Unsubscribed
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-medium lowercase tracking-tight">{contact.email}</div>
                                        </td>
                                        <td className="p-5 font-mono text-sm text-slate-500">+{contact.phone}</td>
                                        <td className="p-5 text-sm font-medium text-slate-600">{contact.city}</td>
                                        <td className="p-5">
                                            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-tighter shadow-sm">
                                                {contact.tag}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right pr-8">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => openEditModal(contact)}
                                                    className="p-2 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteContact(contact.id)}
                                                    className="p-2 hover:bg-slate-100 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Upload Modal */}
            {showUploadModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in duration-300">
                        <div className="text-center mb-8">
                            <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-600">
                                <Upload size={32} />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Import Contacts</h2>
                            <p className="text-slate-500 text-sm font-medium mt-1">Upload .xlsx or .csv (Name, Phone, Email, City)</p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Group Tag</label>
                                <input 
                                    type="text" 
                                    value={newTag}
                                    onChange={(e) => setNewTag(e.target.value)}
                                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                                    placeholder="e.g. Dubai_Leads_Jan"
                                />
                            </div>

                            <div className="relative group">
                                <input 
                                    type="file" 
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleFileUpload}
                                    disabled={isUploading}
                                    className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
                                />
                                <div className={`border-2 border-dashed rounded-3xl p-8 text-center transition-all ${isUploading ? 'bg-slate-50 border-slate-200' : 'border-slate-200 group-hover:border-indigo-400 group-hover:bg-indigo-50/30'}`}>
                                    {isUploading ? (
                                        <div className="flex flex-col items-center gap-2">
                                            <RefreshCw className="animate-spin text-indigo-600" size={32} />
                                            <span className="text-sm font-bold text-indigo-600">Uploading...</span>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-2 text-slate-400 group-hover:text-indigo-600">
                                            <Upload size={32} />
                                            <span className="text-sm font-bold uppercase tracking-widest">Select File</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <button 
                                onClick={() => setShowUploadModal(false)}
                                className="w-full py-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Contact Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in duration-300">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                                {editingContact ? 'Edit Contact' : 'Add New Contact'}
                            </h2>
                            <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleAddOrUpdateContact} className="space-y-5">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Full Name</label>
                                <input 
                                    type="text" 
                                    required
                                    value={newContact.name}
                                    onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                                    placeholder="e.g. Rahul Sharma"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">WhatsApp Number</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">+</span>
                                    <input 
                                        type="tel" 
                                        required
                                        disabled={!!editingContact}
                                        value={newContact.phone}
                                        onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                                        className="w-full pl-8 pr-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold disabled:opacity-50"
                                        placeholder="919876543210"
                                    />
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1 font-medium italic">* Include country code without any symbols.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">City</label>
                                    <input 
                                        type="text" 
                                        value={newContact.city}
                                        onChange={(e) => setNewContact({...newContact, city: e.target.value})}
                                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                                        placeholder="e.g. Delhi"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Tag/Group</label>
                                    <input 
                                        type="text" 
                                        value={newContact.tag}
                                        onChange={(e) => setNewContact({...newContact, tag: e.target.value})}
                                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                                        placeholder="e.g. VIP"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Email Address</label>
                                <input 
                                    type="email" 
                                    value={newContact.email}
                                    onChange={(e) => setNewContact({...newContact, email: e.target.value})}
                                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                                    placeholder="example@mail.com"
                                />
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-3.5 rounded-2xl bg-slate-50 text-slate-500 font-bold hover:bg-slate-100 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-[2] py-3.5 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all font-black uppercase tracking-widest text-sm"
                                >
                                    {editingContact ? 'Update Contact' : 'Save Contact'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
