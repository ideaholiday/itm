import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { promotionService, PromotionCampaign } from '../../../services/promotionService';
import { ChevronLeft, Plus, BarChart3, Clock, CheckCircle2, AlertCircle, RefreshCw, Send, Users, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

export const CampaignList: React.FC = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState<PromotionCampaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadCampaigns();
    }, []);

    const loadCampaigns = async () => {
        setLoading(true);
        try {
            const res = await promotionService.getCampaigns();
            setCampaigns(res);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            case 'processing': return 'bg-indigo-50 text-indigo-600 border-indigo-100 animate-pulse';
            case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100';
            case 'error': return 'bg-rose-50 text-rose-600 border-rose-100';
            default: return 'bg-slate-50 text-slate-500 border-slate-100';
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
                <div>
                    <h1 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                        <Send size={32} className="text-indigo-600" />
                        WhatsApp Campaigns
                    </h1>
                    <p className="text-slate-500 font-medium">History and performance of your promotional broadcasts.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => navigate('/admin/dashboard')}
                        className="bg-white hover:bg-slate-50 text-slate-600 px-5 py-2.5 rounded-xl font-bold border border-slate-200 shadow-sm transition-all flex items-center gap-2"
                    >
                        <Users size={18} />
                        Contacts
                    </button>
                    <button 
                        onClick={loadCampaigns}
                        className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors"
                        title="Refresh List"
                    >
                        <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button 
                        onClick={() => navigate('/admin/dashboard')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        <Plus size={18} />
                        New Campaign
                    </button>
                </div>
            </div>

            {loading && campaigns.length === 0 ? (
                <div className="p-20 text-center">
                    <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-slate-400 font-bold italic">Loading your campaigns...</p>
                </div>
            ) : campaigns.length === 0 ? (
                <div className="bg-white/70 backdrop-blur-md rounded-[3rem] border border-white/50 shadow-xl p-20 text-center">
                    <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-slate-200">
                        <BarChart3 size={48} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">No Campaigns Yet</h2>
                    <p className="text-slate-500 font-medium mb-8 max-w-md mx-auto">
                        Start your first campaign by selecting contacts from the promotion dashboard.
                    </p>
                    <button 
                        onClick={() => navigate('/admin/dashboard')}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black shadow-xl shadow-indigo-200 hover:scale-105 transition-transform"
                    >
                        Go to Contacts
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {campaigns.map((campaign) => (
                        <div 
                            key={campaign.id}
                            onClick={() => navigate(`/admin/whatsapp/campaigns/${campaign.id}`)}
                            className="group bg-white/70 backdrop-blur-md rounded-[2.5rem] border border-white/50 shadow-sm hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer overflow-hidden flex flex-col"
                        >
                            <div className="p-8 pb-4">
                                <div className="flex items-start justify-between mb-4">
                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getStatusStyles(campaign.status)}`}>
                                        {campaign.status}
                                    </span>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                        <Clock size={12} />
                                        {format(new Date(campaign.createdAt), 'MMM dd, HH:mm')}
                                    </div>
                                </div>
                                <h3 className="text-xl font-black text-slate-800 tracking-tight mb-2 group-hover:text-indigo-600 transition-colors">
                                    {campaign.name}
                                </h3>
                                <p className="text-slate-500 text-sm font-medium line-clamp-2 italic mb-4">
                                    "{campaign.message}"
                                </p>
                            </div>

                            <div className="mt-auto border-t border-slate-50 p-6 bg-slate-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recipients</span>
                                        <span className="text-lg font-black text-slate-800 tracking-tighter">{campaign.totalContacts}</span>
                                    </div>
                                    <div className="w-px h-8 bg-slate-200" />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sent</span>
                                        <span className="text-lg font-black text-indigo-600 tracking-tighter">{campaign.sentCount}</span>
                                    </div>
                                    {campaign.stats?.read && (
                                        <>
                                            <div className="w-px h-8 bg-slate-200" />
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Read</span>
                                                <span className="text-lg font-black text-emerald-600 tracking-tighter">{campaign.stats.read}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                                
                                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                    <ArrowRight size={20} />
                                </div>
                            </div>

                            {/* Progress bar at the bottom */}
                            <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-1000 ${
                                        campaign.status === 'completed' ? 'bg-emerald-500' : 
                                        campaign.status === 'error' ? 'bg-rose-500' : 'bg-indigo-500'
                                    }`}
                                    style={{ width: `${Math.round((campaign.sentCount / campaign.totalContacts) * 100)}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
