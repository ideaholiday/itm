import React, { useState, useEffect } from 'react';
import { History, Search, RefreshCw, CheckCircle2, XCircle, Clock, BarChart3, ChevronRight } from 'lucide-react';
import axios from 'axios';
import { format } from 'date-fns';

export default function Promotions() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/v1/admin/whatsapp/promotions');
      setCampaigns(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const filteredCampaigns = campaigns.filter(c => {
    const id = (c.id || '').toLowerCase();
    const name = (c.name || '').toLowerCase();
    const status = (c.status || '').toLowerCase();
    const search = (searchTerm || '').toLowerCase();
    
    return id.includes(search) || name.includes(search) || status.includes(search);
  });

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
              <BarChart3 size={32} className="text-sky-600" /> Campaign History
            </h1>
            <p className="mt-1 text-slate-500 font-medium italic">Track your bulk broadcasts and individual message status.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all text-sm font-medium"
              />
            </div>
            <button
              onClick={fetchCampaigns}
              className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-slate-600"
              title="Refresh"
            >
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
              <RefreshCw size={40} className="animate-spin text-sky-500 mb-4" />
              <p className="text-slate-500 font-bold">Loading campaign data...</p>
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 text-center">
              <div className="bg-slate-50 p-6 rounded-full mb-4">
                <History size={40} className="text-slate-300" />
              </div>
              <p className="text-slate-500 font-bold text-lg">No campaigns found</p>
              <p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto">Start by sending an individual message or launching a bulk broadcast.</p>
            </div>
          ) : (
            filteredCampaigns.map((campaign) => (
              <div key={campaign.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6 group">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-2xl ${
                    campaign.status === 'completed' ? 'bg-emerald-50 text-emerald-600' :
                    campaign.status === 'processing' ? 'bg-sky-50 text-sky-600' : 'bg-slate-50 text-slate-400'
                  }`}>
                    {campaign.status === 'completed' ? <CheckCircle2 size={24} /> :
                     campaign.status === 'processing' ? <RefreshCw size={24} className="animate-spin" /> : 
                     campaign.status === 'failed' ? <XCircle size={24} className="text-rose-500" /> : <Clock size={24} />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors">{campaign.name || campaign.id}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 font-medium">
                      <span>{campaign.createdAt?.seconds ? format(new Date(campaign.createdAt.seconds * 1000), 'PPpp') : 'Recent'}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      <span className="uppercase tracking-wider font-black">{campaign.status}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 md:gap-8 pl-12 md:pl-0">
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">Total</p>
                    <p className="text-xl font-black text-slate-900">{campaign.totalContacts || campaign.total || 0}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-widest font-black text-emerald-400 mb-1">Sent</p>
                    <p className="text-xl font-black text-emerald-600">{campaign.sentCount || campaign.sent || 0}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-widest font-black text-rose-400 mb-1">Failed</p>
                    <p className="text-xl font-black text-rose-500">{campaign.failedCount || campaign.failed || 0}</p>
                  </div>
                  
                  {((campaign.failedCount || campaign.failed || 0) > 0) && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Retry failed messages for this campaign?')) {
                          try {
                            await axios.post('/api/v1/admin/whatsapp/retry-failed', { campaignId: campaign.id });
                            alert('Retry broadcast started!');
                            fetchCampaigns();
                          } catch (e) {
                            alert('Failed to retry');
                          }
                        }
                      }}
                      className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-rose-600 hover:text-white transition-all border border-rose-100"
                    >
                      Retry Failed
                    </button>
                  )}

                  <div className="hidden sm:block">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-300 group-hover:bg-sky-50 group-hover:text-sky-500 transition-all">
                      <ChevronRight size={20} />
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

const Loader2 = ({ size, className }: { size: number, className: string }) => (
  <RefreshCw size={size} className={className} />
);
