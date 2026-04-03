import React, { useState, useEffect } from 'react';
import { User, Phone, Mail, MapPin, Calendar, Search, Filter, MoreHorizontal, UserCheck, Shield, Zap, MailOpen, MessageSquare } from 'lucide-react';
import { leadService } from '../../../services/leadService';
import { Lead } from '../../../types';
import { format } from 'date-fns';

export const LeadManager: React.FC = () => {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
    const [statusFilter, setStatusFilter] = useState('');
    const [sourceFilter, setSourceFilter] = useState('');
    const [search, setSearch] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState<{ leadId: string; currentAgentId?: string | null } | null>(null);

    useEffect(() => {
        loadLeads();
        loadStaff();
    }, [statusFilter, search, sourceFilter]);

    const loadLeads = async () => {
        setIsLoading(true);
        try {
            const res = await leadService.getLeads({ 
                status: statusFilter || undefined, 
                search: search || undefined, 
                source: sourceFilter || undefined 
            });
            setLeads(res.data);
        } catch (error) {
            console.error('Failed to load leads:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const loadStaff = async () => {
        try {
            const res = await leadService.getStaff();
            setStaff(res.data);
        } catch (error) {
            console.error('Failed to load staff:', error);
        }
    };

    const handleAssign = async (agentId: string) => {
        if (!showAssignModal) return;
        try {
            await leadService.assignLead(showAssignModal.leadId, agentId);
            setShowAssignModal(null);
            loadLeads();
        } catch (error) {
            alert('Failed to assign lead.');
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Converted': return 'bg-emerald-500 shadow-emerald-200';
            case 'Interested': return 'bg-amber-500 shadow-amber-200';
            case 'Follow-up': return 'bg-indigo-500 shadow-indigo-200';
            case 'New': return 'bg-blue-500 shadow-blue-200';
            default: return 'bg-slate-400 shadow-slate-200';
        }
    };

    const getSourceIcon = (source: string) => {
        switch (source) {
            case 'whatsapp': return <MessageSquare size={14} className="text-emerald-500" />;
            case 'email': return <MailOpen size={14} className="text-blue-500" />;
            case 'satte_import': return <Zap size={14} className="text-purple-500" />;
            default: return <User size={14} className="text-slate-400" />;
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200">
                            <Shield size={24} />
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Unified CRM</h1>
                    </div>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Omnichannel Lead Management & Auto-Assignment</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    {/* Search & Filters */}
                    <div className="relative group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
                        <input 
                            type="text" 
                            placeholder="Name, Phone or Email..." 
                            className="pl-12 pr-6 py-4 bg-white/70 backdrop-blur-sm border border-slate-200 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold text-slate-700 w-72 shadow-xl shadow-slate-200/50 transition-all text-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select 
                        className="px-6 py-4 bg-white/70 backdrop-blur-sm border border-slate-200 rounded-[1.5rem] outline-none font-black text-slate-600 shadow-xl shadow-slate-200/50 text-xs uppercase tracking-widest cursor-pointer hover:border-indigo-500 transition-all"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Statuses</option>
                        <option value="New">New</option>
                        <option value="Interested">Interested</option>
                        <option value="Follow-up">Follow-up</option>
                        <option value="Converted">Converted</option>
                    </select>

                    <select 
                        className="px-6 py-4 bg-white/70 backdrop-blur-sm border border-slate-200 rounded-[1.5rem] outline-none font-black text-slate-600 shadow-xl shadow-slate-200/50 text-xs uppercase tracking-widest cursor-pointer hover:border-indigo-500 transition-all"
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                    >
                        <option value="">All Sources</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="email">Email</option>
                        <option value="satte_import">SATTE Flow</option>
                    </select>
                </div>
            </div>

            {/* Leads Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {leads.map((lead) => (
                    <div key={lead.id} className="bg-white/80 backdrop-blur-md rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 border border-white hover:border-indigo-200 hover:-translate-y-2 transition-all duration-500 group relative overflow-hidden">
                        {/* Status Badge */}
                        <div className="flex justify-between items-start mb-8">
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full w-fit">
                                    {getSourceIcon(lead.source)}
                                    <span className="text-[10px] font-black text-slate-500 capitalize">{lead.source}</span>
                                </div>
                            </div>
                            <span className={`${getStatusStyles(lead.status)} text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest flex items-center gap-2 shadow-lg`}>
                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                                {lead.status}
                            </span>
                        </div>

                        {/* Profile Info */}
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-16 h-16 rounded-[1.5rem] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center text-slate-400 group-hover:from-indigo-500 group-hover:to-purple-600 group-hover:text-white group-hover:rotate-6 transition-all duration-500 shadow-inner">
                                <User size={32} />
                            </div>
                            <div className="flex-1 truncate">
                                <h3 className="text-xl font-black text-slate-900 truncate">{lead.name || 'Anonymous Traveler'}</h3>
                                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-0.5">Contact Profile</p>
                            </div>
                        </div>

                        {/* Contact Details */}
                        <div className="grid grid-cols-1 gap-4 mb-8">
                            <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/50 border border-slate-100/50 group-hover:bg-white transition-colors">
                                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                    <Phone size={14} />
                                </div>
                                <span className="text-sm font-bold text-slate-600">{lead.mobile || 'No Mobile'}</span>
                            </div>
                            <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/50 border border-slate-100/50 group-hover:bg-white transition-colors">
                                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <Mail size={14} />
                                </div>
                                <span className="text-sm font-bold text-slate-600 truncate">{lead.email || 'No Email Added'}</span>
                            </div>
                        </div>

                        {/* Assignment Section */}
                        <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <UserCheck size={16} className={lead.assigned_agent_id ? 'text-indigo-500' : 'text-slate-300'} />
                                {lead.assigned_agent_id ? (
                                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter">
                                        Agent: {staff.find(s => s.id === lead.assigned_agent_id)?.name || 'Processing...'}
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Unassigned</span>
                                )}
                            </div>
                            
                            <button 
                                onClick={() => setShowAssignModal({ leadId: lead.id, currentAgentId: lead.assigned_agent_id })}
                                className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all transform active:scale-95"
                            >
                                {lead.assigned_agent_id ? 'Reassign' : 'Assign Now'}
                            </button>
                        </div>

                        {/* Timestamp */}
                        <div className="absolute top-2 right-8 opacity-0 group-hover:opacity-100 transition-opacity">
                             <div className="flex items-center gap-1.5 text-slate-300">
                                <Calendar size={10} />
                                <span className="text-[8px] font-bold">{lead.updatedAt ? format(new Date(lead.updatedAt), 'dd MMM HH:mm') : 'Just now'}</span>
                             </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State */}
            {leads.length === 0 && !isLoading && (
                <div className="bg-white/50 backdrop-blur-md rounded-[3rem] p-32 text-center border-4 border-dashed border-slate-200 mt-12 flex flex-col items-center animate-in zoom-in-95 duration-500">
                    <div className="w-24 h-24 bg-slate-100 rounded-[2rem] flex items-center justify-center text-slate-300 mb-6">
                        <Users size={48} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-2">No Leads Found</h2>
                    <p className="text-slate-400 font-bold mb-8 max-w-sm">We couldn't find any travelers matching your current search or filters. Try adjusting your query.</p>
                    <button 
                        onClick={() => { setSearch(''); setStatusFilter(''); setSourceFilter(''); }} 
                        className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-200 hover:rotate-2 transition-all"
                    >
                         Clear All Filters
                    </button>
                </div>
            )}

            {/* Loader */}
            {isLoading && (
                <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
                </div>
            )}

            {/* Assignment Modal */}
            {showAssignModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="bg-white rounded-[3rem] p-10 max-w-md w-full shadow-2xl animate-in slide-in-from-bottom-8 duration-500">
                        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6">
                            <UserCheck size={32} />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 mb-2">Select Agent</h2>
                        <p className="text-slate-500 font-bold mb-8 text-sm">Choose which staff member will handle this traveler.</p>
                        
                        <div className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar mb-8">
                            {staff.map(s => (
                                <button
                                    key={s.id}
                                    onClick={() => handleAssign(s.id)}
                                    className={`w-full p-5 rounded-2xl text-left font-bold transition-all flex items-center justify-between group ${showAssignModal.currentAgentId === s.id ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                                >
                                    <span>{s.name}</span>
                                    {showAssignModal.currentAgentId === s.id && <Zap size={16} className="text-indigo-200" />}
                                </button>
                            ))}
                        </div>

                        <button 
                            onClick={() => setShowAssignModal(null)}
                            className="w-full py-4 text-slate-400 font-black uppercase tracking-widest text-xs hover:text-slate-600"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const Users = ({ size, className }: { size: number, className?: string }) => <User size={size} className={className} />;
