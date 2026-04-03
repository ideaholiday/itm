import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { promotionService, PromotionCampaign } from '../../../services/promotionService';
import { ChevronLeft, BarChart3, Clock, CheckCircle2, AlertCircle, Eye, Share2, RefreshCw, MessageSquare, Users, Sparkles } from 'lucide-react';
import { format } from 'date-fns';

export const CampaignReport: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [campaign, setCampaign] = useState<PromotionCampaign | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        loadCampaign();
        const interval = setInterval(loadCampaign, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, [id]);

    const loadCampaign = async () => {
        try {
            const res = await promotionService.getCampaign(id!);
            setCampaign(res);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-400 font-bold italic animate-pulse">Loading report...</div>;
    if (!campaign) return <div className="p-12 text-center text-rose-500 font-bold italic">Campaign not found.</div>;

    const progress = Math.round((campaign.sentCount / campaign.totalContacts) * 100);
    const stats = campaign.stats || { sent: 0, delivered: 0, read: 0, failed: 0 };

    return (
        <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-500">
            <button 
                onClick={() => navigate('/admin/dashboard')}
                className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm mb-8 transition-colors"
            >
                <ChevronLeft size={20} />
                Promotions Dashboard
            </button>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-sm ${
                            campaign.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 
                            campaign.status === 'processing' ? 'bg-indigo-50 text-indigo-600 animate-pulse' :
                            'bg-slate-100 text-slate-400'
                        }`}>
                            {campaign.status}
                        </span>
                        <h1 className="text-4xl font-black text-slate-800 tracking-tight">{campaign.name}</h1>
                    </div>
                    <p className="text-slate-500 font-medium flex items-center gap-2">
                        <Clock size={16} />
                        Started on {campaign.createdAt ? format(new Date(campaign.createdAt), 'MMM dd, yyyy HH:mm') : 'Unknown Date'}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2">
                        <Share2 size={18} />
                        Export Log
                    </button>
                    <button 
                        onClick={loadCampaign}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2"
                    >
                        <RefreshCw size={18} />
                        Refresh
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                <StatCard label="Total Contacts" value={campaign.totalContacts} icon={<Users className="text-slate-400" size={24} />} />
                <StatCard label="Messages Sent" value={stats.sent} icon={<Share2 className="text-indigo-500" size={24} />} color="indigo" />
                <StatCard label="Delivered" value={stats.delivered} icon={<CheckCircle2 className="text-emerald-500" size={24} />} color="emerald" />
                <StatCard label="Read" value={stats.read} icon={<Eye className="text-blue-500" size={24} />} color="blue" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Progress & Analytics */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white/70 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/50 shadow-xl">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
                                <BarChart3 size={20} />
                                Delivery Progress
                            </h3>
                            <span className="text-2xl font-black text-indigo-600">{progress}%</span>
                        </div>
                        <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden mb-6">
                            <div 
                                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 transition-all duration-1000"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <p className="text-slate-400 text-sm font-medium italic">
                            {campaign.status === 'processing' ? 'Sending messages at 10 requests per second...' : 
                             campaign.status === 'completed' ? 'All messages processed successfully.' : 'Waiting for system queue...'}
                        </p>
                    </div>

                    <div className="bg-white/70 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/50 shadow-xl">
                        {campaign.isWhatsAppTemplate ? (
                            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 mb-6">
                                <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest mb-2">
                                    <Sparkles size={14} /> Official Meta Template
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white/50 p-3 rounded-xl border border-emerald-100">
                                        <div className="text-[10px] font-black text-emerald-700 uppercase mb-1">Name</div>
                                        <div className="text-sm font-bold text-slate-700">{campaign.whatsappTemplateName}</div>
                                    </div>
                                    <div className="bg-white/50 p-3 rounded-xl border border-emerald-100">
                                        <div className="text-[10px] font-black text-emerald-700 uppercase mb-1">Language</div>
                                        <div className="text-sm font-bold text-slate-700">{campaign.whatsappTemplateLanguage}</div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-slate-600 font-medium whitespace-pre-wrap leading-relaxed italic mb-6">
                                "{campaign.message}"
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Stats */}
                <div className="space-y-6">
                    <div className="bg-rose-50 p-6 rounded-[2.5rem] border border-rose-100 border-dashed">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xs font-black text-rose-600 uppercase tracking-widest">Failures</h3>
                            <AlertCircle className="text-rose-400" size={20} />
                        </div>
                        <div className="text-4xl font-black text-rose-600">{stats.failed}</div>
                        <p className="text-rose-600/60 text-[10px] font-bold mt-2 leading-tight uppercase tracking-tighter">
                            Non-WhatsApp numbers, blocked accounts, or connectivity issues.
                        </p>
                    </div>

                    <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2.5rem] border border-white/50 shadow-xl flex flex-col items-center text-center">
                        <div className="w-24 h-24 rounded-full border-8 border-indigo-50 border-t-indigo-500 flex items-center justify-center mb-4 rotate-[15deg]">
                             <span className="text-2xl font-black text-indigo-600 -rotate-[15deg]">{Math.round((stats.delivered/campaign.totalContacts)*100 || 0)}%</span>
                        </div>
                        <h4 className="text-slate-800 font-black text-sm uppercase tracking-tighter">Delivery Rate</h4>
                        <p className="text-slate-400 text-[10px] font-medium leading-tight mt-1">Percentage of successfully delivered messages.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; color?: string }> = ({ label, value, icon, color = 'slate' }) => (
    <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/50 shadow-lg flex items-center gap-4 transition-all hover:scale-105 duration-300">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center bg-${color}-50`}>
            {icon}
        </div>
        <div>
            <div className="text-2xl font-black text-slate-800 tracking-tight">{value}</div>
            <div className="text-xs font-black text-slate-400 uppercase tracking-widest">{label}</div>
        </div>
    </div>
);


