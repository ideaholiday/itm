import React, { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, Play, Table, Users, Layout } from 'lucide-react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { db } from '@/services/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';

export default function Broadcast() {
  const [contacts, setContacts] = useState<{ name: string, phone: string }[]>([]);
  const [campaignName, setCampaignName] = useState('');
  const [loading, setLoading] = useState(false);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('satte_followup');

  useEffect(() => {
    const q = query(collection(db, 'whatsapp_templates'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTemplates(docs);
    });
    return () => unsubscribe();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];

      const validated = data.map(row => ({
        name: row.Name || row.name || 'Customer',
        phone: String(row.Phone || row.phone || row.Mobile || row.mobile || '').replace(/\D/g, '')
      })).filter(c => c.phone.length >= 10);

      setContacts(validated);
      setError(validated.length === 0 ? 'No valid contacts found in file' : null);
    };
    reader.readAsBinaryString(file);
  };

  const startBroadcast = async () => {
    if (contacts.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const res = await axios.post('/api/v1/admin/whatsapp/broadcast', { 
        contacts,
        campaignName: campaignName || 'Bulk Broadcast',
        templateId: selectedTemplateId
      });
      setCampaignId(res.data.campaignId);
      setContacts([]);
      setCampaignName('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start broadcast');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-8 text-white">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Upload size={24} /> Bulk Broadcast
            </h1>
            <p className="mt-2 text-indigo-100 opacity-90">Upload an Excel file to send bulk messages with delivery tracking.</p>
          </div>

          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 font-outfit uppercase tracking-wider text-[11px]">Campaign Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. SATTE March Followup"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 font-outfit uppercase tracking-wider text-[11px]">Select WhatsApp Template</label>
                <div className="relative">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none font-bold text-slate-700 cursor-pointer"
                  >
                    <option value="satte_followup">SATTE_Followup (Default)</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                    {templates.length === 0 && <option value="">No templates found</option>}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <Layout size={18} />
                  </div>
                </div>
              </div>
            </div>
            {campaignId && (
              <div className="mb-8 p-6 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 flex items-start gap-4">
                <div className="bg-emerald-100 p-2 rounded-xl">
                  <CheckCircle2 size={24} className="text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Broadcast Started!</h3>
                  <p className="mt-1">Campaign ID: <span className="font-mono text-sm underline">{campaignId}</span></p>
                  <p className="mt-2 text-sm text-emerald-600 font-bold bg-white/50 p-2 rounded-lg border border-emerald-100/50 flex items-center gap-2">
                    <Users size={14} /> Master contact list updated automatically!
                  </p>
                  <p className="mt-2 text-sm text-emerald-600">You can track the progress in the Promotions history page.</p>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-8 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 flex items-center gap-3">
                <AlertCircle size={20} />
                <p className="font-semibold">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">Step 1: Upload Excel File</label>
                <div className="relative group">
                  <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="border-2 border-dashed border-slate-200 group-hover:border-indigo-500 group-hover:bg-indigo-50/10 rounded-3xl p-10 flex flex-col items-center justify-center transition-all bg-slate-50/50">
                    <div className="bg-white p-4 rounded-2xl shadow-sm mb-4 border border-slate-100 text-slate-400 group-hover:text-indigo-500 transition-colors">
                      <FileText size={32} />
                    </div>
                    <p className="text-slate-600 font-bold">Select Excel file</p>
                    <p className="text-slate-400 text-xs mt-1">(Columns: Name, Phone)</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">Step 2: Review & Send</label>
                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 min-h-[220px] flex flex-col">
                  {contacts.length > 0 ? (
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 text-slate-900 font-bold flex items-center gap-2">
                          <Users size={16} className="text-indigo-600" />
                          {contacts.length} Contacts
                        </div>
                      </div>
                      
                      <div className="max-h-[140px] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                        {contacts.slice(0, 5).map((c, i) => (
                          <div key={i} className="text-xs font-medium text-slate-600 bg-white p-2 rounded-lg border border-slate-100 flex justify-between">
                            <span>{c.name}</span>
                            <span className="text-slate-400">{c.phone}</span>
                          </div>
                        ))}
                        {contacts.length > 5 && <p className="text-[10px] text-slate-400 text-center">...and {contacts.length - 5} more</p>}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                      <Table size={40} strokeWidth={1.5} className="opacity-20 mb-3" />
                      <p className="text-sm font-medium">No file selected yet</p>
                    </div>
                  )}

                  <button
                    onClick={startBroadcast}
                    disabled={contacts.length === 0 || loading}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-4 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 mt-auto"
                  >
                    {loading ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} />}
                    {loading ? 'Starting...' : 'Start Bulk Broadcast'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
