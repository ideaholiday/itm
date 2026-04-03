import React, { useEffect, useState } from 'react';
import { TrendingUp, Users, Megaphone, Target, MessageSquare, Mail, Award, ArrowUpRight, BarChart3, PieChart } from 'lucide-react';
import { analyticsService, OmnichannelAnalytics } from '../../../services/analyticsService';
import { AdminPanel, AdminStatCard } from '../../../components/admin/AdminPrimitives';

export const OmnichannelDashboard: React.FC = () => {
    const [data, setData] = useState<OmnichannelAnalytics | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const res = await analyticsService.getOmnichannelStats();
            setData(res.data);
        } catch (error) {
            console.error('Failed to load analytics:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading || !data) {
        return <div className="p-10 text-center font-black text-slate-400 animate-pulse">GENERATING ANALYTICS...</div>;
    }

    return (
        <div className="space-y-8 pb-10 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 p-10 opacity-10">
                    <BarChart3 size={200} />
                </div>
                <div className="relative z-10">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-widest mb-6 border border-emerald-500/30">
                        <TrendingUp size={14} /> Performance Pulse
                    </div>
                    <h1 className="text-5xl font-black tracking-tighter mb-4 uppercase">Omnichannel Analytics</h1>
                    <p className="max-w-xl text-slate-400 font-bold leading-relaxed">
                        Real-time intelligence across WhatsApp and Email channels. Track conversions, monitor agent performance, and optimize your campaign engine.
                    </p>
                </div>
            </div>

            {/* Top Level Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <AdminStatCard 
                    title="Total Leads" 
                    value={data.summary.totalLeads.toString()} 
                    detail="Aggregated across channels" 
                    icon={<Users className="text-indigo-500" size={24} />} 
                />
                <AdminStatCard 
                    title="Conversions" 
                    value={data.summary.convertedLeads.toString()} 
                    detail="Finalized bookings" 
                    icon={<Target className="text-emerald-500" size={24} />} 
                />
                <AdminStatCard 
                    title="Conversion Rate" 
                    value={`${data.summary.conversionRate}%`} 
                    detail="Lead to booking ratio" 
                    icon={<TrendingUp className="text-amber-500" size={24} />} 
                />
                <AdminStatCard 
                    title="Active Campaigns" 
                    value={data.summary.activeCampaigns.toString()} 
                    detail="In-flight promotions" 
                    icon={<Megaphone className="text-rose-500" size={24} />} 
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Source Distribution */}
                <AdminPanel className="p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black text-slate-900 uppercase">Lead Sources</h3>
                            <p className="text-xs font-bold text-slate-400 mt-1">Acquisition channel breakdown</p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl">
                            <PieChart size={20} className="text-slate-400" />
                        </div>
                    </div>
                    
                    <div className="space-y-6">
                        {[
                            { label: 'WhatsApp Cloud', value: data.sourceStats.whatsapp, color: 'bg-emerald-500', icon: <MessageSquare size={14} /> },
                            { label: 'Gmail / Email', value: data.sourceStats.email, color: 'bg-blue-600', icon: <Mail size={14} /> },
                            { label: 'Manual Entry', value: data.sourceStats.manual, color: 'bg-slate-400', icon: <Users size={14} /> }
                        ].map((source, i) => (
                            <div key={i} className="group">
                                <div className="flex justify-between items-end mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-xl text-white ${source.color} shadow-lg`}>
                                            {source.icon}
                                        </div>
                                        <span className="font-extrabold text-slate-700 text-sm">{source.label}</span>
                                    </div>
                                    <span className="font-black text-slate-900">{source.value}</span>
                                </div>
                                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full ${source.color} transition-all duration-1000 group-hover:brightness-110`} 
                                        style={{ width: `${(source.value / (data.summary.totalLeads || 1)) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </AdminPanel>

                {/* Agent Performance Table */}
                <AdminPanel className="p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black text-slate-900 uppercase">Agent Efficiency</h3>
                            <p className="text-xs font-bold text-slate-400 mt-1">Lead processing & conversion ranking</p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl">
                            <Award size={20} className="text-amber-500" />
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto custom-scrollbar">
                        {data.agentPerformance.map((agent, i) => (
                            <div key={i} className="py-4 flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all">
                                        {agent.name[0]}
                                    </div>
                                    <div>
                                        <div className="font-extrabold text-slate-900 text-sm">{agent.name}</div>
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{agent.leads} Leads Managed</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-6">
                                    <div className="text-right">
                                        <div className="font-black text-slate-900">{agent.conversions}</div>
                                        <div className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter">Wins</div>
                                    </div>
                                    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 font-black text-xs">
                                        <ArrowUpRight size={16} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </AdminPanel>
            </div>
        </div>
    );
};
