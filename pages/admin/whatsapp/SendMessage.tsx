import React, { useState } from 'react';
import { Send, User, Phone, CheckCircle2, AlertCircle, Loader2, Eye, CheckCheck } from 'lucide-react';
import axios from 'axios';
import { db } from '../../../services/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export default function SendMessage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string, detail?: string } | null>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;

    setLoading(true);
    setStatus(null);
    setMessageId(null);
    setLiveStatus(null);

    try {
      const res = await axios.post('/api/v1/admin/whatsapp/send', { name, phone });
      const mId = res.data.response?.messages?.[0]?.id;
      
      setStatus({ type: 'success', message: 'Request sent to Meta!' });
      
      if (mId) {
        setMessageId(mId);
        // Start listening for status updates
        onSnapshot(doc(db, 'whatsapp_messages', mId), (snapshot) => {
          if (snapshot.exists()) {
            setLiveStatus(snapshot.data().status);
          }
        });
      }
      
      setName('');
      setPhone('');
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Failed to send message' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-sky-600 to-indigo-600 p-8 text-white">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Send size={24} /> Send WhatsApp Message
          </h1>
          <p className="mt-2 text-sky-100 opacity-90">Send the SATTE 2026 Follow-up template to a single contact.</p>
        </div>

        <form onSubmit={handleSend} className="p-8 space-y-6">
          {status && (
            <div className={`p-4 rounded-2xl flex items-center gap-3 ${status.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
              {status.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              <p className="font-semibold">{status.message}</p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">Customer Name</label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all font-medium text-slate-900"
                  placeholder="Enter full name"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">Phone Number</label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Phone size={18} />
                </div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all font-medium text-slate-900"
                  placeholder="e.g. 91XXXXXXXXXX"
                  required
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500 italic ml-1">* Format: 91 followed by 10-digit number</p>
            </div>
          </div>

          {messageId && (
            <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Status:</span>
              <div className="flex items-center gap-2">
                {liveStatus === 'sent' && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-sky-100 text-sky-700 rounded-full text-xs font-bold animate-pulse">
                    <CheckCircle2 size={14} /> Sent
                  </span>
                )}
                {liveStatus === 'delivered' && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                    <CheckCheck size={14} /> Delivered
                  </span>
                )}
                {liveStatus === 'read' && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold">
                    <Eye size={14} /> Read
                  </span>
                )}
                {liveStatus === 'failed' && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold">
                    <AlertCircle size={14} /> Failed
                  </span>
                )}
                {!liveStatus && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold animate-pulse">
                    Waiting for status...
                  </span>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-slate-900/10 flex items-center justify-center gap-2 mt-4"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            {loading ? 'Sending...' : 'Send Template Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
