import React, { useState, useEffect } from 'react';
import { QrCode, Download, Link as LinkIcon, Copy, Check, RefreshCw, Users, Clock, MessageSquare, ExternalLink, Calendar, Plus, Trash2, Save, Send, CheckCircle, Flame } from 'lucide-react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '@/services/firebase';
import { collection, query, orderBy, onSnapshot, limit, doc, getDoc, setDoc } from 'firebase/firestore';
import { format, formatDistanceToNow } from 'date-fns';

export default function QRGenerator() {
  const [qrLink, setQrLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [leads, setLeads] = useState<any[]>([]);
  const [dripSteps, setDripSteps] = useState<any[]>([]);
  const [savingDrip, setSavingDrip] = useState(false);
  const [source, setSource] = useState('B2C');
  const [stats, setStats] = useState({ total: 0, new: 0, replied: 0, converted: 0 });
  const [filter, setFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [newReplyAlert, setNewReplyAlert] = useState<string | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [newTemplate, setNewTemplate] = useState({ 
    name: '', 
    header: '', 
    content: '', 
    footer: '', 
    buttons: [] as { type: 'URL' | 'PHONE_NUMBER', text: string, value: string }[] 
  });
  const [savingTemplate, setSavingTemplate] = useState(false);

  const fetchTemplates = async () => {
    try {
      const q = query(collection(db, 'whatsapp_templates'), orderBy('name', 'asc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTemplates(docs);
      });
      return unsubscribe;
    } catch (err) {
      console.error('Error fetching templates:', err);
    }
  };

  const fetchQRLink = async (currentSource: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/v1/admin/whatsapp/qr?source=${currentSource}`);
      setQrLink(res.data.qrLink);
    } catch (err) {
      console.error('Failed to fetch QR link', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/v1/admin/whatsapp/stats');
      setStats(res.data.stats);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchDripCampaign = async () => {
    try {
      const docRef = doc(db, 'drip_campaigns', 'welcome_drip');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setDripSteps(docSnap.data().steps || []);
      }
    } catch (err) {
      console.error('Error fetching drip campaign:', err);
    }
  };

  useEffect(() => {
    console.log('[QR] Setting up snapshot listener for qr_leads');
    const q = query(collection(db, 'qr_leads'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // Check for new replies to alert
      const lastDoc = docs[0];
      if (lastDoc && lastDoc.status === 'replied' && (!leads.length || lastDoc.id !== leads[0].id)) {
        setNewReplyAlert(lastDoc.name);
        setTimeout(() => setNewReplyAlert(null), 5000);
      }

      setLeads(docs);
      // Update stats and drip campaign info in real-time if needed
      fetchStats();
    });

    fetchQRLink(source);
    fetchDripCampaign();
    fetchStats();
    const unsubTemplates = fetchTemplates();
    return () => {
      unsubscribe();
      if (unsubTemplates && typeof unsubTemplates === 'function') (unsubTemplates as any)();
    };
  }, [source]);

  const handleSourceChange = (newSource: string) => {
    setSource(newSource);
    fetchQRLink(newSource);
  };

  const markAsConverted = async (phone: string) => {
    try {
      await axios.post('/api/v1/admin/whatsapp/mark-converted', { phone });
      alert('Lead marked as converted! 💰');
      fetchStats();
    } catch (err) {
      console.error('Failed to mark as converted', err);
    }
  };

  const resendTemplate = async (phone: string, name: string) => {
    try {
      await axios.post('/api/v1/admin/whatsapp/resend', { 
        phone, 
        templateName: 'satte_followup',
        name 
      });
      alert('Template resent successfully! 🚀');
    } catch (err) {
      console.error('Failed to resend template', err);
    }
  };

  const saveDripCampaign = async () => {
    setSavingDrip(true);
    try {
      const docRef = doc(db, 'drip_campaigns', 'welcome_drip');
      await setDoc(docRef, {
        name: 'Welcome & Follow-up Drip',
        steps: dripSteps.sort((a, b) => a.day - b.day),
        updatedAt: new Date()
      }, { merge: true });
      alert('Drip settings saved successfully!');
    } catch (err) {
      console.error('Error saving drip campaign:', err);
      alert('Failed to save drip settings.');
    } finally {
      setSavingDrip(false);
    }
  };

  const addDripStep = () => {
    setDripSteps([...dripSteps, { day: 1, template: 'satte_followup' }]);
  };

  const removeDripStep = (index: number) => {
    setDripSteps(dripSteps.filter((_, i) => i !== index));
  };

  const updateDripStep = (index: number, field: string, value: any) => {
    const newSteps = [...dripSteps];
    newSteps[index][field] = field === 'day' ? parseInt(value) : value;
    setDripSteps(newSteps);
  };

  const saveTemplate = async () => {
    if (!newTemplate.name || !newTemplate.content) {
      alert('Please provide both name and content for the template.');
      return;
    }
    setSavingTemplate(true);
    try {
      await setDoc(doc(db, 'whatsapp_templates', newTemplate.name), {
        ...newTemplate,
        updatedAt: new Date()
      }, { merge: true });
      setNewTemplate({ name: '', header: '', content: '', footer: '', buttons: [] });
      alert('Template saved successfully! ✨');
    } catch (err) {
      console.error('Error saving template:', err);
      alert('Failed to save template.');
    } finally {
      setSavingTemplate(false);
    }
  };

  const addTemplateButton = () => {
    if (newTemplate.buttons.length >= 3) return;
    setNewTemplate({
      ...newTemplate,
      buttons: [...newTemplate.buttons, { type: 'URL', text: 'Visit Website', value: 'https://' }]
    });
  };

  const removeTemplateButton = (index: number) => {
    setNewTemplate({
      ...newTemplate,
      buttons: newTemplate.buttons.filter((_, i) => i !== index)
    });
  };

  const updateTemplateButton = (index: number, field: string, value: string) => {
    const newButtons = [...newTemplate.buttons];
    (newButtons[index] as any)[field] = value;
    setNewTemplate({ ...newTemplate, buttons: newButtons });
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    try {
      // Logic for deleting from Firestore if needed, or just let users manage it.
      // For now, I'll just use setDoc with a delete flag or actually delete.
      // Since it's a simple system, I'll use setDoc merge false or deleteDoc.
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'whatsapp_templates', id));
    } catch (err) {
      console.error('Error deleting template:', err);
    }
  };

  const refreshLeads = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/v1/admin/whatsapp/debug-leads');
      if (res.data.success) {
        setLeads(res.data.data);
      }
      fetchStats();
    } catch (err) {
      console.error('Failed to refresh leads', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(qrLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    const svg = document.querySelector('.qr-code svg') as SVGGraphicsElement;
    if (!svg) return;
    
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20);
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `whatsapp-qr-${source}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const filteredLeads = leads.filter(lead => {
    const statusMatch = filter === 'All' || lead.status?.toLowerCase() === filter.toLowerCase();
    const sourceMatch = sourceFilter === 'All' || lead.source?.toLowerCase() === sourceFilter.toLowerCase();
    return statusMatch && sourceMatch;
  });

  const getStatusBadge = (status: string) => {
    const s = status?.toLowerCase() || 'new';
    switch(s) {
      case 'replied': return <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase">🟢 Replied</span>;
      case 'in_drip': return <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase">🟡 In Drip</span>;
      case 'converted': return <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-black uppercase">💰 Converted</span>;
      default: return <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase">🔵 New</span>;
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      {/* Real-time Notification */}
      {newReplyAlert && (
        <div className="fixed top-24 right-6 z-50 animate-bounce">
          <div className="bg-orange-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4">
            <Flame className="animate-pulse" />
            <div>
              <p className="font-black text-sm uppercase tracking-wider">New Reply Received!</p>
              <p className="text-xs opacity-90">{newReplyAlert} just messaged you.</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Leads', value: stats.total, color: 'slate' },
          { label: 'New', value: stats.new, color: 'blue' },
          { label: 'Replied', value: stats.replied, color: 'emerald' },
          { label: 'Converted', value: stats.converted, color: 'indigo' }
        ].map((stat, i) => (
          <div key={i} className={`bg-white p-6 rounded-3xl border border-${stat.color}-100 shadow-sm`}>
            <p className={`text-[10px] font-black text-${stat.color}-400 uppercase tracking-widest mb-1`}>{stat.label}</p>
            <p className="text-3xl font-black text-slate-800">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-slate-800 to-slate-950 p-8 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <QrCode size={24} /> WhatsApp QR Generator
              </h1>
              <p className="mt-2 text-slate-400 opacity-90">Generate a QR code for lead generation with a pre-filled message.</p>
            </div>
            <div className="bg-white/10 p-4 rounded-2xl border border-white/10 backdrop-blur-sm">
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Select Source</label>
                <div className="flex gap-2">
                  {['AGENTS', 'WEBSITES', 'INSTAGRAM', 'B2C'].map(src => (
                    <button
                      key={src}
                      onClick={() => handleSourceChange(src)}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${source === src ? 'bg-white text-slate-900 shadow-lg' : 'hover:bg-white/10'}`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
            </div>
          </div>
        </div>

        <div className="p-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <RefreshCw size={40} className="animate-spin text-slate-300 mb-4" />
              <p className="text-slate-400 font-bold">Generating link for {source}...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-black uppercase tracking-widest text-slate-400 mb-3 ml-1">Generated WA Link ({source})</label>
                  <div className="flex items-center gap-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl group relative overflow-hidden">
                    <LinkIcon size={18} className="text-slate-400 shrink-0" />
                    <code className="text-xs font-mono text-slate-600 truncate flex-1">{qrLink}</code>
                    <button
                      onClick={copyToClipboard}
                      className="p-2 bg-white rounded-xl border border-slate-200 text-slate-600 hover:text-sky-600 transition-all shadow-sm"
                    >
                      {copied ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
                    </button>
                  </div>
                </div>

                <div className="bg-sky-50/50 rounded-2xl p-6 border border-sky-100/50">
                  <h3 className="font-bold text-sky-900 mb-1">Source Tracking Active</h3>
                  <p className="text-sm text-sky-700 leading-relaxed">
                    This QR code is pre-tagged with <strong>"{source}"</strong>. You can see this in the leads table below.
                  </p>
                </div>

                <button
                  onClick={downloadQR}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg"
                >
                  <Download size={20} /> Download QR for {source}
                </button>
              </div>

              <div className="flex flex-col items-center justify-center p-10 bg-slate-50 rounded-3xl border border-slate-200 qr-code">
                 <div className="p-6 bg-white rounded-[2rem] shadow-2xl shadow-slate-300/40 relative">
                   <QRCodeSVG 
                    value={qrLink} 
                    size={200} 
                    level="H"
                    includeMargin={false}
                   />
                   <div className="absolute inset-0 flex items-center justify-center opacity-5">
                      <QrCode size={100} />
                   </div>
                 </div>
                 <p className="mt-8 text-xs text-slate-400 font-black uppercase tracking-[0.2em]">{source} QR Code</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drip Campaign Management Section */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                <div className="bg-indigo-600 p-2 rounded-xl text-white">
                  <Calendar size={24} />
                </div>
                Drip Campaign Settings
              </h2>
              <p className="text-sm text-slate-500 font-medium">Capture leads and automatically send these scheduled templates.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={addDripStep}
                className="flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-4 py-2 rounded-xl text-xs font-bold transition-all"
              >
                <Plus size={14} />
                Add Step
              </button>
              <button
                onClick={saveDripCampaign}
                disabled={savingDrip}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
              >
                <Save size={14} />
                {savingDrip ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            {dripSteps.map((step, index) => (
              <div key={index} className="group relative bg-slate-50 rounded-2xl p-5 border border-slate-100 hover:border-indigo-200 transition-all">
                <button
                  onClick={() => removeDripStep(index)}
                  className="absolute -top-2 -right-2 bg-white text-red-500 p-1.5 rounded-full shadow-sm border border-slate-100 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50"
                >
                  <Trash2 size={12} />
                </button>
                
                <div className="mb-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Schedule</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-600">Day</span>
                    <input
                      type="number"
                      value={step.day}
                      onChange={(e) => updateDripStep(index, 'day', e.target.value)}
                      className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-indigo-600 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">WhatsApp Template</label>
                  <select
                    value={step.template}
                    onChange={(e) => updateDripStep(index, 'template', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
                  >
                    <option value="">Select Template</option>
                    <option value="satte_followup">satte_followup (Default)</option>
                    {templates.map(t => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
            
            {dripSteps.length === 0 && (
              <div className="col-span-full py-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 shadow-inner mb-8">
                <p className="text-slate-400 font-medium">No drip steps configured. Click "Add Step" to start.</p>
              </div>
            )}
          </div>

          {/* Template Manager Sub-section */}
          <div className="border-t border-slate-100 pt-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                  <div className="bg-emerald-500 p-2 rounded-xl text-white shadow-lg shadow-emerald-100">
                    <MessageSquare size={24} />
                  </div>
                  Premium Template Designer
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-1">Design attractive Meta-style templates with live preview.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
              {/* Editor Side */}
              <div className="xl:col-span-7 space-y-6">
                <div className="bg-white rounded-[2rem] p-8 border border-slate-200 shadow-xl shadow-slate-200/50 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Internal Name</label>
                      <input
                        type="text"
                        value={newTemplate.name}
                        onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                        placeholder="e.g. welcome_offer_2024"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Header (Optional)</label>
                      <input
                        type="text"
                        value={newTemplate.header}
                        onChange={(e) => setNewTemplate({ ...newTemplate, header: e.target.value })}
                        placeholder="Bold title at top"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Body Content (Required)</label>
                    <textarea
                      value={newTemplate.content}
                      onChange={(e) => setNewTemplate({ ...newTemplate, content: e.target.value })}
                      placeholder="Type your main message here..."
                      rows={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-3xl px-6 py-4 text-sm font-medium outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none placeholder:text-slate-300 leading-relaxed"
                    />
                    <div className="flex items-center justify-between mt-2 px-1">
                      <p className="text-[10px] text-slate-400 font-medium italic">Supports {"{{name}}"} variable</p>
                      <span className={`text-[10px] font-bold ${newTemplate.content.length > 1024 ? 'text-red-500' : 'text-slate-400'}`}>
                        {newTemplate.content.length} / 1024
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Footer (Optional)</label>
                    <input
                      type="text"
                      value={newTemplate.footer}
                      onChange={(e) => setNewTemplate({ ...newTemplate, footer: e.target.value })}
                      placeholder="e.g. Team Idea Holiday"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-xs font-medium text-slate-500 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300"
                    />
                  </div>

                  {/* Buttons Section */}
                  <div className="pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Interactive Buttons</label>
                      {newTemplate.buttons.length < 3 && (
                        <button
                          onClick={addTemplateButton}
                          className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1 hover:text-indigo-700 transition-colors"
                        >
                          <Plus size={12} strokeWidth={3} /> Add Button
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      {newTemplate.buttons.map((btn, i) => (
                        <div key={i} className="flex gap-2 items-start group">
                          <select
                            value={btn.type}
                            onChange={(e) => updateTemplateButton(i, 'type', e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black uppercase outline-none focus:border-indigo-500"
                          >
                            <option value="URL">Link</option>
                            <option value="PHONE_NUMBER">Call</option>
                          </select>
                          <input
                            type="text"
                            value={btn.text}
                            onChange={(e) => updateTemplateButton(i, 'text', e.target.value)}
                            placeholder="Button Text"
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold outline-none focus:border-indigo-500"
                          />
                          <input
                            type="text"
                            value={btn.value}
                            onChange={(e) => updateTemplateButton(i, 'value', e.target.value)}
                            placeholder={btn.type === 'URL' ? 'https://...' : 'Phone Number'}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium outline-none focus:border-indigo-500"
                          />
                          <button
                            onClick={() => removeTemplateButton(i)}
                            className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={saveTemplate}
                    disabled={savingTemplate}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs transition-all shadow-2xl shadow-slate-300 disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {savingTemplate ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
                    {savingTemplate ? 'Saving...' : 'Save & Register Template'}
                  </button>
                </div>
              </div>

              {/* Preview Side */}
              <div className="xl:col-span-5">
                <div className="sticky top-8">
                   <div className="flex items-center justify-between mb-4 ml-2">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Live Preview</h4>
                      <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full">
                        <CheckCircle size={10} /> WhatsApp Style
                      </span>
                   </div>
                   
                   <div className="bg-[#e5ddd5] rounded-[3rem] p-6 shadow-2xl border-[12px] border-slate-900 aspect-[9/16] max-w-[340px] mx-auto overflow-hidden relative group">
                      {/* WhatsApp Header Mockup */}
                      <div className="absolute top-0 left-0 right-0 bg-[#075e54] p-4 flex items-center gap-3">
                         <div className="w-8 h-8 bg-white/20 rounded-full" />
                         <div>
                            <p className="text-white text-xs font-bold">Idea Holiday</p>
                            <p className="text-white/70 text-[8px]">Online</p>
                         </div>
                      </div>

                      <div className="mt-16 space-y-4">
                        <div className="bg-white rounded-2xl p-3 shadow-md max-w-[85%] relative ml-2">
                           {/* Message Bubble Content */}
                           {newTemplate.header && (
                             <p className="font-extrabold text-[13px] text-slate-900 mb-1 leading-tight">{newTemplate.header}</p>
                           )}
                           <p className="text-[12px] text-slate-800 whitespace-pre-wrap leading-relaxed">
                             {newTemplate.content || 'Start typing in the editor to see your message here...'}
                           </p>
                           {newTemplate.footer && (
                             <p className="text-[9px] text-slate-400 mt-2 font-medium border-t pt-1 border-slate-50">{newTemplate.footer}</p>
                           )}
                           
                           {/* Buttons in Preview */}
                           {newTemplate.buttons.length > 0 && (
                             <div className="mt-3 space-y-1 pt-2 border-t border-slate-100/50">
                               {newTemplate.buttons.map((btn, i) => (
                                 <div key={i} className="bg-slate-50/50 text-sky-600 text-[10px] font-bold py-2 rounded-lg text-center border border-slate-100 flex items-center justify-center gap-2">
                                   {btn.type === 'URL' ? <ExternalLink size={10} /> : <Send size={10} className="rotate-45" />}
                                   {btn.text || (btn.type === 'URL' ? 'Visit Website' : 'Call')}
                                 </div>
                               ))}
                             </div>
                           )}

                           <span className="absolute bottom-1 right-2 text-[8px] text-slate-400">12:34 PM</span>
                        </div>
                      </div>
                   </div>
                </div>
              </div>
            </div>

            {/* Template List Redesigned */}
            <div className="mt-20 border-t border-slate-100 pt-12">
               <h3 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-2">
                 <Users size={20} className="text-indigo-600" /> Saved Library
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 {templates.map(t => (
                   <div key={t.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:translate-y-[-4px] transition-all group relative">
                     <div className="flex items-center justify-between mb-4">
                       <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{t.name}</span>
                       <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          <button 
                            onClick={() => setNewTemplate(t)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                            title="Edit"
                          >
                           <ExternalLink size={14} />
                          </button>
                          <button 
                            onClick={() => deleteTemplate(t.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                            title="Delete"
                          >
                           <Trash2 size={14} />
                          </button>
                       </div>
                     </div>
                     <p className="text-[11px] text-slate-600 line-clamp-4 font-medium leading-relaxed bg-slate-50/50 p-4 rounded-2xl italic">
                       {t.content}
                     </p>
                     
                     <div className="mt-4 flex items-center gap-2">
                        {t.buttons?.length > 0 && (
                          <span className="bg-indigo-50 text-indigo-600 text-[8px] font-black px-2 py-0.5 rounded-full uppercase">
                            {t.buttons.length} Buttons
                          </span>
                        )}
                        {t.header && (
                           <span className="bg-slate-100 text-slate-400 text-[8px] font-black px-2 py-0.5 rounded-full uppercase">Header</span>
                        )}
                     </div>
                   </div>
                 ))}
                 
                 {templates.length === 0 && (
                   <div className="col-span-full py-20 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-[3rem]">
                     <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                        <MessageSquare size={24} className="text-slate-200" />
                     </div>
                     <p className="text-slate-500 font-bold">No custom templates yet.</p>
                     <p className="text-slate-400 text-sm mt-1">Design your first template using the editor above.</p>
                   </div>
                 )}
               </div>
            </div>
          </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users size={24} className="text-indigo-600" /> Scanned Leads
            </h2>
            <p className="text-sm text-slate-500 font-medium">Real-time list of travelers who scanned your QR code.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
               {['All', 'New', 'Replied', 'Converted'].map(f => (
                 <button
                   key={f}
                   onClick={() => setFilter(f)}
                   className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${filter === f ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                 >
                   {f}
                 </button>
               ))}
            </div>

            <select 
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-600 outline-none"
            >
              <option value="All">All Sources</option>
              <option value="AGENTS">AGENTS</option>
              <option value="WEBSITES">WEBSITES</option>
              <option value="INSTAGRAM">INSTAGRAM</option>
              <option value="B2C">B2C</option>
            </select>

            <button 
              onClick={refreshLeads}
              disabled={loading}
              className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        <div className="p-0 overflow-x-auto">
          {filteredLeads.length === 0 ? (
            <div className="p-20 text-center">
              <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users size={32} className="text-slate-300" />
              </div>
              <p className="text-slate-500 font-bold">No leads found</p>
              <p className="text-slate-400 text-sm">Try changing the filters or generating a new scan.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">Customer</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">Status</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">Source</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">Activity</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredLeads.map((lead) => (
                  <tr 
                    key={lead.id} 
                    className={`transition-colors ${
                      lead.status === 'replied' ? 'bg-emerald-50/30' : 
                      lead.status === 'in_drip' ? 'bg-amber-50/30' : 
                      'hover:bg-slate-50/50'
                    }`}
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${lead.status === 'replied' ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
                          {lead.name?.charAt(0) || 'T'}
                        </div>
                        <div>
                           <p className="font-extrabold text-slate-900">{lead.name || 'Traveler'}</p>
                           <p className="text-[10px] font-mono text-slate-400">+{lead.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      {getStatusBadge(lead.status)}
                    </td>
                    <td className="px-8 py-5">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold">{lead.source || 'Unknown'}</span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Clock size={12} />
                          <span className="text-[10px] font-medium">
                            {lead.last_activity_at?.seconds ? formatDistanceToNow(new Date(lead.last_activity_at.seconds * 1000)) + ' ago' : 
                             lead.timestamp?.seconds ? formatDistanceToNow(new Date(lead.timestamp.seconds * 1000)) + ' ago' : 'Just now'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-500 italic max-w-[250px] truncate">
                          <MessageSquare size={10} className="shrink-0" />
                          <span className="text-[10px] truncate" title={lead.message}>{lead.message || 'Hi Idea Holiday'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => resendTemplate(lead.phone, lead.name)}
                          className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all border border-blue-100 shadow-sm shadow-blue-50"
                          title="Resend Template"
                        >
                          <RefreshCw size={14} />
                        </button>
                        {lead.status !== 'converted' && (
                          <button
                            onClick={() => markAsConverted(lead.phone)}
                            className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all text-[10px] font-black uppercase shadow-lg shadow-indigo-100"
                          >
                            <CheckCircle size={14} />
                            Mark Booked
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
