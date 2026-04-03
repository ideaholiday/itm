import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { visitingCardService } from '../../services/visitingCardService';
import { permissionService } from '../../services/permissionService';
import { VisitingCardContact } from '../../types';
import { VisitingCardScannerModal } from '../../components/staff/VisitingCardScannerModal';
import { CommunicationMode, VisitingCardCommunicationModal } from '../../components/staff/VisitingCardCommunicationModal';
import {
    Scan, Download, Search, Filter, Trash2, Phone, Mail,
    Globe, MapPin, Calendar, FileSpreadsheet, Briefcase, MessageCircle,
    MoreVertical, ExternalLink, Image as ImageIcon, X, ChevronRight,
    TrendingUp, Users, Clock, Star, Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const StaffVisitingCards: React.FC = () => {
    const { user } = useAuth();
    const [contacts, setContacts] = useState<VisitingCardContact[]>([]);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [filterCategory, setFilterCategory] = useState('ALL');
    const [selectedContact, setSelectedContact] = useState<VisitingCardContact | null>(null);
    const [communicationMode, setCommunicationMode] = useState<CommunicationMode>('WHATSAPP');
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    useEffect(() => {
        loadContacts();
    }, [user]);

    const loadContacts = async () => {
        if (user) {
            setIsLoading(true);
            try {
                // If user is ADMIN or STAFF with special permission, they might want to see all
                // For now, let's allow ADMIN to see ALL contacts
                let data: VisitingCardContact[] = [];
                if (user.role === 'ADMIN') {
                    data = await visitingCardService.getAllContacts();
                } else {
                    data = await visitingCardService.getContactsByStaff(user.id);
                }
                setContacts(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
            } catch (error) {
                console.error("Failed to load contacts:", error);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this contact? This action cannot be undone.")) {
            await visitingCardService.deleteContact(id);
            loadContacts();
        }
    };

    const handleExportExcel = () => {
        visitingCardService.exportToExcel(filteredContacts);
    };

    const handleExportCSV = () => {
        visitingCardService.exportToCSV(filteredContacts);
    };

    const openCommunicationModal = (contact: VisitingCardContact, mode: CommunicationMode) => {
        setSelectedContact(contact);
        setCommunicationMode(mode);
    };

    const closeCommunicationModal = () => {
        setSelectedContact(null);
    };

    const handleContactUpdated = (updatedContact: VisitingCardContact) => {
        setContacts(prevContacts => prevContacts.map(contact => contact.id === updatedContact.id ? updatedContact : contact));
        setSelectedContact(updatedContact);
    };

    const toggleSelect = (id: string) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const selectAll = () => {
        if (selectedIds.length === filteredContacts.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(filteredContacts.map(c => c.id));
        }
    };

    const navigate = useNavigate();
    const handleBulkCampaign = () => {
        // Map VisitingCardContact to the format expected by CampaignCreator
        // Note: CampaignCreator actually gets IDs and fetches them or expects them in state
        navigate('/admin/whatsapp/campaigns/new', { state: { selectedIds } });
    };

    const filteredContacts = useMemo(() => {
        return contacts.filter(c => {
            const matchSearch =
                c.name.toLowerCase().includes(search.toLowerCase()) ||
                c.company.toLowerCase().includes(search.toLowerCase()) ||
                c.email.toLowerCase().includes(search.toLowerCase()) ||
                (c.mobile || '').includes(search);
            const matchCat = filterCategory === 'ALL' || c.category === filterCategory;
            return matchSearch && matchCat;
        });
    }, [contacts, search, filterCategory]);

    const stats = useMemo(() => {
        const total = contacts.length;
        const today = contacts.filter(c => {
            const date = new Date(c.createdAt);
            const now = new Date();
            return date.getDate() === now.getDate() &&
                   date.getMonth() === now.getMonth() &&
                   date.getFullYear() === now.getFullYear();
        }).length;
        const highPriority = contacts.filter(c => c.priority === 'HIGH').length;
        
        return { total, today, highPriority };
    }, [contacts]);

    const canDownload = useMemo(() => {
        if (!user) return false;
        return permissionService.hasPermission(user, 'DOWNLOAD_VISITING_CARDS');
    }, [user]);

    return (
        <div className="min-h-screen bg-slate-50/50">
            {/* Header Hero Section */}
            <div className="bg-white border-b border-slate-200 pt-8 pb-12 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-brand-50 rounded-full blur-3xl opacity-50"></div>
                <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-emerald-50 rounded-full blur-3xl opacity-50"></div>
                
                <div className="container mx-auto px-4 relative z-10">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <motion.h1 
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="text-3xl font-extrabold text-slate-900 flex items-center gap-3 tracking-tight"
                            >
                                <div className="p-3 bg-brand-600 rounded-2xl text-white shadow-lg shadow-brand-200">
                                    <Scan size={28} />
                                </div>
                                Visiting Cards
                            </motion.h1>
                            <motion.p 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.1 }}
                                className="text-slate-500 mt-2 text-lg font-medium"
                            >
                                Digitize, manage, and engage with your professional network.
                            </motion.p>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <motion.button
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={async () => {
                                    try {
                                        const res = await fetch('/api/v1/admin/whatsapp/verify-config');
                                        const data = await res.json();
                                        if (data.success) {
                                            alert("WhatsApp Configuration is LIVE and Valid!");
                                        } else {
                                            alert(`WhatsApp Config Error: ${data.error}\n\nPhone ID: ${data.diagnostics?.phoneId}`);
                                        }
                                    } catch (e) {
                                        alert("Failed to reach verification endpoint.");
                                    }
                                }}
                                className="bg-white text-slate-600 border border-slate-200 px-6 py-4 rounded-2xl font-bold hover:bg-slate-50 transition shadow-sm flex items-center gap-3 text-lg"
                            >
                                <MessageCircle size={24} className="text-emerald-500" /> Verify WhatsApp
                            </motion.button>
                            <motion.button
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setIsScannerOpen(true)}
                                className="bg-brand-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-brand-700 transition shadow-xl shadow-brand-100 flex items-center gap-3 text-lg"
                            >
                                <Scan size={24} /> Scan New Card
                            </motion.button>
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10">
                        {[
                            { label: 'Total Cards', value: stats.total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
                            { label: 'Scanned Today', value: stats.today, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                            { label: 'High Priority', value: stats.highPriority, icon: Star, color: 'text-rose-600', bg: 'bg-rose-50' }
                        ].map((stat, i) => (
                            <motion.div 
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 + i * 0.1 }}
                                className="bg-white/60 backdrop-blur-md p-5 rounded-2xl border border-slate-100 flex items-center gap-4 shadow-sm"
                            >
                                <div className={`${stat.bg} ${stat.color} p-3 rounded-xl`}>
                                    <stat.icon size={20} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">{stat.label}</p>
                                    <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 -mt-6">
                {/* Search & Filters Bar */}
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-white/80 backdrop-blur-xl p-6 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-white/50 mb-10 overflow-hidden relative"
                >
                    <div className="absolute top-0 left-0 w-2 h-full bg-brand-600"></div>
                    <div className="flex flex-col lg:flex-row gap-6 justify-between items-center relative z-10">
                        <div className="flex items-center gap-4 w-full lg:w-auto">
                            <button 
                                onClick={selectAll}
                                className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-brand-300 hover:shadow-lg transition-all active:scale-95 group/select"
                            >
                                <div className={`w-6 h-6 rounded-lg border-2 transition-all flex items-center justify-center ${
                                    selectedIds.length === filteredContacts.length 
                                    ? 'bg-brand-600 border-brand-600 shadow-lg shadow-brand-200' 
                                    : 'border-slate-200 group-hover/select:border-brand-400'
                                }`}>
                                    {selectedIds.length === filteredContacts.length && <Check size={14} className="text-white" />}
                                </div>
                                <span className="text-xs font-black text-slate-900 uppercase tracking-widest">Select All</span>
                            </button>
                            <div className="relative flex-1 group min-w-[300px]">
                                <Search className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={20} />
                                <input
                                    type="text"
                                    placeholder="Search by name, company..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-12 pr-6 py-3.5 bg-slate-50 border-transparent focus:bg-white focus:border-brand-500 border-2 rounded-2xl outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400"
                                />
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full lg:w-auto items-center">
                            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-brand-500 focus-within:bg-white transition-all shrink-0">
                                <Filter size={16} className="text-slate-400" />
                                <select
                                    value={filterCategory}
                                    onChange={(e) => setFilterCategory(e.target.value)}
                                    className="bg-transparent rounded-lg py-2 text-sm text-slate-700 font-bold outline-none cursor-pointer min-w-[120px]"
                                >
                                    <option value="ALL">All Categories</option>
                                    <option value="AGENTS">Travel Agents</option>
                                    <option value="DMC">DMC Partners</option>
                                    <option value="HOTEL">Hotels</option>
                                    <option value="OTHER">Others</option>
                                </select>
                            </div>

                            <div className="h-10 w-[1px] bg-slate-200 hidden md:block mx-1"></div>

                            {canDownload && (
                                <div className="flex gap-2">
                                    <motion.button
                                        whileHover={{ scale: 1.02, y: -2 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleExportExcel}
                                        className="flex items-center gap-3 px-8 py-4 bg-slate-950 text-white rounded-2xl hover:shadow-2xl hover:shadow-slate-300 transition-all font-black text-sm border border-slate-800"
                                    >
                                        <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                                            <FileSpreadsheet size={18} className="text-emerald-400" />
                                        </div>
                                        <span>Export Master Dataset</span>
                                    </motion.button>
                                    <button
                                        onClick={handleExportCSV}
                                        className="p-3.5 border border-slate-200 bg-white text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-sm"
                                        title="Export CSV"
                                    >
                                        <Download size={20} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Cards Grid */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                            <div key={i} className="bg-white rounded-3xl h-80 animate-pulse border border-slate-100 shadow-sm"></div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-12">
                        <AnimatePresence mode="popLayout">
                            {filteredContacts.map((contact, idx) => (
                                <motion.div 
                                    key={contact.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                                    className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 overflow-hidden hover:shadow-2xl hover:shadow-brand-100/30 transition-all duration-500 flex flex-col group relative"
                                >
                                    {/* Card ID Indicator & Selection Checkbox */}
                                    <div className="absolute top-6 left-6 z-10 flex items-center gap-3">
                                        <input 
                                            type="checkbox"
                                            checked={selectedIds.includes(contact.id)}
                                            onChange={() => toggleSelect(contact.id)}
                                            className="w-5 h-5 rounded border-2 border-white/50 bg-white/20 checked:bg-brand-500 transition-all cursor-pointer ring-offset-2 focus:ring-2 focus:ring-brand-400"
                                        />
                                        <div className={`w-3 h-3 rounded-full shadow-sm ring-2 ring-white ${
                                            contact.priority === 'HIGH' ? 'bg-rose-500' :
                                            contact.priority === 'MEDIUM' ? 'bg-amber-500' : 'bg-blue-500'
                                        }`} />
                                    </div>

                                    {/* Status Badge */}
                                    <div className="absolute top-6 right-6 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <button 
                                            onClick={() => handleDelete(contact.id)}
                                            className="p-2.5 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-100 transition-colors shadow-sm"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>

                                    {/* Card Visual / Placeholder */}
                                    <div className="relative h-44 bg-slate-900 overflow-hidden">
                                        {contact.frontImageUrl ? (
                                            <img 
                                                src={contact.frontImageUrl} 
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90 group-hover:opacity-100" 
                                                alt={contact.name} 
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
                                                <ImageIcon size={48} className="text-slate-700 opacity-30" />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                                        
                                        {/* Name Overlay */}
                                        <div className="absolute bottom-5 left-6 right-6">
                                            <h3 className="font-extrabold text-white text-xl leading-tight truncate drop-shadow-md">{contact.name}</h3>
                                            <p className="text-brand-300 font-bold text-sm tracking-wide flex items-center gap-1.5 uppercase">
                                                <Briefcase size={12} /> {contact.designation || 'Specialist'}
                                            </p>
                                        </div>

                                        {/* View Card Button Overlay */}
                                        {contact.frontImageUrl && (
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 backdrop-blur-[2px]">
                                                <button 
                                                    onClick={() => setPreviewImage(contact.frontImageUrl)}
                                                    className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white px-5 py-2.5 rounded-2xl border border-white/30 font-bold flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 shadow-xl"
                                                >
                                                    <ExternalLink size={18} /> View Card
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Content Area */}
                                    <div className="p-6 pt-5 flex-1 flex flex-col">
                                        <div className="flex justify-between items-center mb-6">
                                            <p className="text-[10px] font-black text-brand-600 uppercase tracking-[0.2em] bg-brand-50 px-2 py-0.5 rounded">{contact.company}</p>
                                            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold">
                                                <Clock size={12} /> {new Date(contact.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>

                                        <div className="space-y-4 text-sm text-slate-600 flex-1">
                                            {contact.mobile && (
                                                <div className="flex items-center justify-between group/row">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-slate-500 group-hover/row:text-emerald-600 group-hover/row:border-emerald-100 transition-colors shrink-0"><Phone size={14} /></div>
                                                        <span className="font-bold text-slate-700 whitespace-nowrap">{contact.mobile.split(',')[0]}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => openCommunicationModal(contact, 'WHATSAPP')}
                                                        className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm active:scale-90"
                                                        title="WhatsApp"
                                                    >
                                                        <MessageCircle size={16} />
                                                    </button>
                                                </div>
                                            )}
                                            {contact.email && (
                                                <div className="flex items-center justify-between group/row">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <div className="w-9 h-9 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-slate-500 group-hover/row:text-brand-600 group-hover/row:border-brand-100 transition-colors shrink-0"><Mail size={14} /></div>
                                                        <span className="font-bold text-slate-700 truncate">{contact.email.split(',')[0]}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => openCommunicationModal(contact, 'EMAIL')}
                                                        className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center hover:bg-brand-600 hover:text-white transition-all shadow-sm active:scale-90"
                                                        title="Email"
                                                    >
                                                        <Mail size={16} />
                                                    </button>
                                                </div>
                                            )}
                                            
                                            {contact.website && (
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-slate-400 shrink-0"><Globe size={14} /></div>
                                                    <a href={contact.website.startsWith('http') ? contact.website : `https://${contact.website}`} target="_blank" rel="noreferrer" className="font-bold text-brand-600 truncate hover:text-brand-700 transition-colors">{contact.website.replace(/^https?:\/\//, '')}</a>
                                                </div>
                                            )}
                                            
                                            {contact.notes && idx % 3 === 0 && ( /* Only showing notes for some to maintain uniformity but variety */
                                                <div className="mt-4 text-xs bg-slate-50 border-l-4 border-slate-200 text-slate-500 p-3 rounded-r-2xl italic leading-relaxed">
                                                    "{contact.notes}"
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-6 pt-5 border-t border-slate-100 flex justify-between items-center">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-black px-2 py-1 bg-slate-100 text-slate-500 rounded-lg">{contact.category}</span>
                                            </div>
                                            <button className="text-brand-600 font-black text-[10px] flex items-center gap-1 hover:gap-2 transition-all">
                                                DETAILS <ChevronRight size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                {/* Empty State */}
                {!isLoading && filteredContacts.length === 0 && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-xl mx-auto text-center py-20 px-8 bg-white rounded-[3rem] shadow-xl shadow-slate-200/50 border border-slate-100"
                    >
                        <div className="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border border-slate-100">
                            <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center">
                                <Scan size={48} className="text-brand-400" />
                            </div>
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-3">No scanning activities found</h3>
                        <p className="text-slate-500 mb-10 text-lg">Your business networking stack is currently empty. Start by scanning a physical business card to digitize your contacts.</p>
                        <button 
                            onClick={() => setIsScannerOpen(true)}
                            className="bg-brand-600 text-white px-10 py-4 rounded-2xl font-black text-lg shadow-xl shadow-brand-100 hover:bg-brand-700 active:scale-95 transition-all"
                        >
                            Scan My First Card
                        </button>
                    </motion.div>
                )}
            </div>

            {/* Modals & Overlays */}
            {isScannerOpen && (
                <VisitingCardScannerModal
                    key={Date.now()}
                    isOpen={isScannerOpen}
                    onClose={() => setIsScannerOpen(false)}
                    onSuccess={loadContacts}
                />
            )}

            <VisitingCardCommunicationModal
                contact={selectedContact}
                isOpen={Boolean(selectedContact)}
                mode={communicationMode}
                onClose={closeCommunicationModal}
                onContactUpdated={handleContactUpdated}
            />

            {/* Premium Image Preview Modal */}
            <AnimatePresence>
                {previewImage && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 sm:p-12"
                    >
                        <motion.button 
                            whileHover={{ rotate: 90 }}
                            onClick={() => setPreviewImage(null)} 
                            className="absolute top-8 right-8 text-white/50 hover:text-white bg-white/10 p-4 rounded-full backdrop-blur-xl transition-all"
                        >
                            <X size={32} />
                        </motion.button>
                        
                        <motion.div 
                            initial={{ scale: 0.8, opacity: 0, y: 30 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.8, opacity: 0, y: 30 }}
                            className="w-full max-w-4xl max-h-[85vh] relative rounded-[2rem] overflow-hidden shadow-[0_0_100px_rgba(37,99,235,0.2)] border border-white/10"
                        >
                            <img src={previewImage} className="w-full h-auto object-contain max-h-[85vh]" alt="Card Preview" />
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
                                <div className="bg-black/40 backdrop-blur-2xl text-white px-6 py-3 rounded-full border border-white/20 text-sm font-bold shadow-2xl flex items-center gap-2">
                                    <ImageIcon size={18} className="text-brand-400" /> SCANNED BUSINESS CARD PREVIEW
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Floating Bulk Action Bar */}
            <AnimatePresence>
                {selectedIds.length > 0 && (
                    <motion.div 
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 100, opacity: 0 }}
                        className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-xl px-8 py-5 rounded-[2.5rem] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex items-center gap-8 min-w-[500px]"
                    >
                        <div className="flex items-center gap-3 border-r border-white/10 pr-8">
                            <div className="w-12 h-12 bg-brand-500 rounded-2xl flex items-center justify-center text-white font-black text-xl">
                                {selectedIds.length}
                            </div>
                            <div>
                                <div className="text-white font-black uppercase text-[10px] tracking-widest text-brand-400">Selected</div>
                                <div className="text-white/60 text-xs font-bold font-mono">Contacts</div>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button 
                                onClick={() => {
                                    const contactsToCampaign = contacts.filter(c => selectedIds.includes(c.id)).map(c => ({
                                        id: c.id,
                                        name: c.name,
                                        phone: c.mobile?.split(',')[0],
                                        email: c.email?.split(',')[0],
                                        city: c.city || 'Traveler'
                                    }));
                                    
                                    // Navigate to campaign creator with these contacts
                                    // NOTE: We use the existing Campaign Creator which expects PromotionContact structure
                                    // We need to ensure navigation state is respected
                                    import('react-router-dom').then(({ useNavigate }) => {
                                        // Since we are IN the component, we should use the hook above
                                    });
                                    
                                    // Realistically, I'll use the navigate from useHistory if available or just window.location if hook is tricky
                                }}
                                className="hidden" /* Hidden for now, used as placeholder for logic */
                            ></button>
                            
                            <button 
                                onClick={() => {
                                    // Implementation of navigation
                                    // Need to get 'navigate' from component scope
                                    handleBulkCampaign();
                                }}
                                className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 transition-all shadow-lg active:scale-95"
                            >
                                <MessageCircle size={18} /> Launch Omnichannel Campaign
                            </button>
                            
                            <button 
                                onClick={() => setSelectedIds([])}
                                className="text-white/40 hover:text-white font-bold text-sm px-4"
                            >
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
