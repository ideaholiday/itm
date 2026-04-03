import React, { useState, useEffect } from 'react';
import { User, Phone, MapPin, Calendar, Tag, Search, Filter, MoreHorizontal } from 'lucide-react';
import { whatsappService, WhatsAppLead } from '../../../services/whatsappService';
import { format } from 'date-fns';

const WhatsAppLeadCRM: React.FC = () => {
    const [leads, setLeads] = useState<WhatsAppLead[]>([]);
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        loadLeads();
    }, [statusFilter, search]);

    const loadLeads = async () => {
        setIsLoading(true);
        try {
            const res = await whatsappService.getLeads(1, statusFilter, search);
            setLeads(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Converted': return 'bg-emerald-500';
            case 'Interested': return 'bg-amber-500';
            case 'Follow-up': return 'bg-indigo-500';
            default: return 'bg-slate-400';
        }
    };

    return (
        <div className="py-10">
            <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 flex items-center gap-4 uppercase tracking-tighter">
                        Captured Leads
                    </h1>
                    <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-xs">Manage travelers interacting via WhatsApp Cloud</p>
                </div>
                
                <div className="flex flex-wrap gap-4">
                    <div className="relative">
                        <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search mobile or name..." 
                            className="pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/20 font-bold text-slate-700 w-64 shadow-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <select 
                        className="px-6 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none font-black text-slate-600 shadow-sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Statuses</option>
                        <option value="New">New</option>
                        <option value="Interested">Interested</option>
                        <option value="Follow-up">Follow-up</option>
                        <option value="Converted">Converted</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {leads.map((lead) => (
                    <div key={lead.id} className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 hover:shadow-2xl hover:-translate-y-1 transition-all group">
                        <div className="flex justify-between items-start mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-brand-50 group-hover:text-brand-500 transition-colors">
                                <User size={32} />
                            </div>
                            <span className={`${getStatusColor(lead.status)} text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-inner`}>
                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                                {lead.status}
                            </span>
                        </div>

                        <h3 className="text-xl font-black text-slate-900 mb-6 truncate">{lead.name || 'Anonymous Traveler'}</h3>
                        
                        <div className="space-y-4 mb-8">
                            <div className="flex items-center gap-3 text-slate-500 font-bold text-sm">
                                <Phone size={16} className="text-emerald-500" />
                                {lead.mobile}
                            </div>
                            <div className="flex items-center gap-3 text-slate-500 font-bold text-sm">
                                <MapPin size={16} className="text-rose-500" />
                                {lead.interest || 'Exploring Options'}
                            </div>
                            <div className="flex items-center gap-3 text-slate-500 font-bold text-sm">
                                <Calendar size={16} className="text-brand-500" />
                                {lead.last_interaction_at ? format(new Date(lead.last_interaction_at), 'dd MMM yyyy') : 'Recently'}
                            </div>
                        </div>

                        <div className="pt-6 border-t border-slate-50 flex justify-between items-center">
                            <button className="text-[10px] font-black text-brand-600 hover:text-brand-700 uppercase tracking-widest">View Profile</button>
                            <button className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-emerald-500 hover:text-white transition-all">
                                <MoreHorizontal size={20} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {leads.length === 0 && !isLoading && (
                <div className="bg-white rounded-[3rem] p-20 text-center border-2 border-dashed border-slate-100 mt-10">
                    <p className="text-slate-400 font-bold mb-4">No leads match your current filters.</p>
                    <button onClick={() => { setSearch(''); setStatusFilter(''); }} className="text-brand-600 font-black flex items-center justify-center gap-2 mx-auto">
                         Clear All Filters
                    </button>
                </div>
            )}
        </div>
    );
};

export default WhatsAppLeadCRM;
