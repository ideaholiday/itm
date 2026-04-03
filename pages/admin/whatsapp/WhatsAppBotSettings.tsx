import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Zap, Check, AlertCircle, ToggleLeft, ToggleRight, HelpCircle } from 'lucide-react';
import { whatsappService, WhatsAppBotRule } from '../../../services/whatsappService';

const WhatsAppBotSettings: React.FC = () => {
    const [rules, setRules] = useState<WhatsAppBotRule[]>([]);
    const [newRule, setNewRule] = useState({ keyword: '', response: '', is_lead_trigger: false });
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        loadRules();
    }, []);

    const loadRules = async () => {
        try {
            const res = await whatsappService.getBotRules();
            setRules(res);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSave = async () => {
        if (!newRule.keyword || !newRule.response) return;
        try {
            await whatsappService.saveBotRule(newRule);
            setNewRule({ keyword: '', response: '', is_lead_trigger: false });
            setIsAdding(false);
            loadRules();
        } catch (error) {
            alert('Failed to save rule');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure?')) return;
        try {
            await whatsappService.deleteBotRule(id);
            loadRules();
        } catch (error) {
            alert('Failed to delete rule');
        }
    };

    return (
        <div className="max-w-5xl mx-auto py-10">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 flex items-center gap-4">
                        <Zap className="text-amber-500" size={40} />
                        Auto-Reply Bot
                    </h1>
                    <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-xs">Configure your rule-based automated assistant</p>
                </div>
                <button 
                    onClick={() => setIsAdding(!isAdding)}
                    className="bg-brand-600 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-3 hover:bg-brand-700 transition shadow-xl shadow-brand-100"
                >
                    {isAdding ? 'CANCEL' : <><Plus size={20} /> ADD NEW RULE</>}
                </button>
            </div>

            {isAdding && (
                <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl border border-slate-100 mb-10">
                    <h2 className="text-xl font-black text-slate-800 mb-8 uppercase tracking-tighter">Define Target Logic</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Trigger Keyword</label>
                            <input 
                                type="text"
                                className="w-full px-6 py-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/20 font-bold text-slate-700"
                                placeholder="e.g. Dubai, Package, Offers"
                                value={newRule.keyword}
                                onChange={(e) => setNewRule({...newRule, keyword: e.target.value})}
                            />
                        </div>
                        <div className="flex items-center gap-4 pt-8">
                            <button 
                                onClick={() => setNewRule({...newRule, is_lead_trigger: !newRule.is_lead_trigger})}
                                className={`flex items-center gap-3 px-6 py-3 rounded-xl font-black text-sm transition ${newRule.is_lead_trigger ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100' : 'bg-slate-100 text-slate-500'}`}
                            >
                                {newRule.is_lead_trigger ? <Check size={18} /> : <div className="w-4.5 h-4.5" />}
                                MARK AS LEAD TRIGGER
                            </button>
                            <div className="group relative cursor-pointer">
                                <HelpCircle size={20} className="text-slate-300" />
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-60 p-4 bg-slate-900 text-white text-[10px] font-bold rounded-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all pointer-events-none">
                                    If enabled, users triggering this rule will automatically be tagged as 'Interested' in the CRM.
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="mb-10">
                        <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Automated Response Content</label>
                        <textarea 
                            rows={4}
                            className="w-full px-6 py-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/20 font-medium text-slate-700"
                            placeholder="Write the message that should be sent..."
                            value={newRule.response}
                            onChange={(e) => setNewRule({...newRule, response: e.target.value})}
                        />
                    </div>
                    <div className="flex justify-end">
                        <button 
                            onClick={handleSave}
                            className="bg-slate-900 text-white px-12 py-4 rounded-2xl font-black hover:bg-black transition shadow-2xl"
                        >
                            ACTIVATE RULE
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6">
                {rules.map((rule) => {
                    const ruleId = rule.id as unknown as string; // Handle Firestore string ID
                    return (
                        <div key={ruleId} className={`bg-white p-8 rounded-[2rem] shadow-sm border ${rule.is_active ? 'border-slate-100' : 'border-slate-200 opacity-60'} flex items-center gap-8 group hover:shadow-xl hover:border-brand-500/20 transition-all`}>
                            <div className={`w-16 h-16 rounded-2xl ${rule.is_active ? 'bg-slate-50 text-slate-400 group-hover:text-brand-500' : 'bg-slate-100 text-slate-300'} flex items-center justify-center transition`}>
                                <Zap size={32} />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter">IF: "{rule.keyword}"</h3>
                                    {rule.is_lead_trigger && <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">LEAD TRIGGER</span>}
                                    {!rule.is_active && <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">INACTIVE</span>}
                                </div>
                                <p className="text-slate-500 font-medium">{rule.response}</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <button className="p-3 text-slate-300 hover:text-rose-500 transition" onClick={() => handleDelete(ruleId)}>
                                    <Trash2 size={24} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default WhatsAppBotSettings;
