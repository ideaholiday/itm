import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { promotionService } from '../../../services/promotionService';
import { Send, Users, MessageSquare, ChevronLeft, Sparkles, Wand2, Info } from 'lucide-react';
import { EMAIL_TEMPLATES } from '../../../constants/emailTemplates';

export const CampaignCreator: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const selectedIds = location.state?.selectedIds || [];
    
    const [name, setName] = useState('SATTE_Followup_' + new Date().toLocaleDateString());
    const [channels, setChannels] = useState<string[]>(['whatsapp']);
    const [message, setMessage] = useState('Hi {{name}},\n\nGreat meeting you at SATTE 2026! 🙌\n\nQuick ask: Have you signed up on Idea Holiday\'s B2B platform yet? 🚀\n\nYou can create tour packages in 60 seconds & access 2000+ DMC rates.\n\nLet me know if you need any help! 😊\n\nRegards,\nIdea Holiday Pvt Ltd\n+91 9696777391');
    const [emailSubject, setEmailSubject] = useState('Great meeting you at SATTE 2026 - Idea Holiday');
    const [emailBody, setEmailBody] = useState('<p>Hi {{name}},</p><p>It was a pleasure meeting you at <strong>SATTE 2026</strong>! 🙌</p><p>We wanted to follow up and see if you\'ve had a chance to explore our B2B platform. You can create custom tour packages in under 60 seconds and get direct access to 2000+ DMC rates.</p><p><strong>Register here:</strong> <a href="https://b2b.ideaholiday.com">Register Now</a></p><p>Let us know if you have any questions!</p><p>Best Regards,<br/><strong>Idea Holiday Pvt Ltd</strong><br/>+91 9696777391</p>');
    const [mediaUrl, setMediaUrl] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [previewChannel, setPreviewChannel] = useState<'whatsapp' | 'email'>('whatsapp');
    const [isWhatsAppTemplate, setIsWhatsAppTemplate] = useState(true);
    const [whatsappTemplateName, setWhatsappTemplateName] = useState('satte_followup');
    const [whatsappTemplateLanguage, setWhatsappTemplateLanguage] = useState('en_US');

    if (selectedIds.length === 0) {
        return (
            <div className="p-12 text-center">
                <p className="text-slate-500 font-bold mb-4">No contacts selected for campaign.</p>
                <button onClick={() => navigate('/admin/dashboard')} className="text-indigo-600 font-black uppercase text-xs tracking-widest">Go Back</button>
            </div>
        );
    }

    const handleLaunch = async () => {
        if (!name) return alert('Please enter a campaign name.');
        if (channels.includes('whatsapp') && !isWhatsAppTemplate && !message) return alert('Please enter a WhatsApp message.');
        if (channels.includes('whatsapp') && isWhatsAppTemplate && !whatsappTemplateName) return alert('Please enter a template name.');
        if (channels.includes('email') && !emailBody) return alert('Please design your email.');
        
        setIsSending(true);
        try {
            const res = await promotionService.createCampaign({
                name,
                message: channels.includes('whatsapp') ? message : undefined,
                contactIds: selectedIds,
                mediaUrl: mediaUrl || undefined,
                channels,
                emailSubject: channels.includes('email') ? emailSubject : undefined,
                emailBody: channels.includes('email') ? emailBody : undefined,
                isWhatsAppTemplate: channels.includes('whatsapp') ? isWhatsAppTemplate : undefined,
                whatsappTemplateName: (channels.includes('whatsapp') && isWhatsAppTemplate) ? whatsappTemplateName : undefined,
                whatsappTemplateLanguage: (channels.includes('whatsapp') && isWhatsAppTemplate) ? whatsappTemplateLanguage : undefined
            });
            navigate(`/admin/whatsapp/campaigns/${res.campaignId}`);
        } catch (error) {
            alert('Failed to launch campaign.');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto animate-in slide-in-from-bottom-4 duration-500">
            <button 
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm mb-8 transition-colors"
            >
                <ChevronLeft size={20} />
                Back to Contacts
            </button>

            <div className="flex items-center gap-4 mb-10">
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[2rem] flex items-center justify-center text-white shadow-xl shadow-indigo-200">
                    <Send size={28} />
                </div>
                <div>
                    <h1 className="text-3xl font-black text-slate-800 tracking-tight">Omnichannel Campaign</h1>
                    <p className="text-slate-500 font-medium">Draft messages for {selectedIds.length} travelers across multiple channels.</p>
                </div>
            </div>

            <div className="flex items-center gap-4 mb-8">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest block w-full mb-3">Select Channels</label>
                <div className="flex gap-4">
                    <button 
                        onClick={() => {
                            const newChannels = channels.includes('whatsapp') ? channels.filter(c => c !== 'whatsapp') : [...channels, 'whatsapp'];
                            if (newChannels.length > 0) setChannels(newChannels);
                        }}
                        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${channels.includes('whatsapp') ? 'bg-emerald-50 text-emerald-600 border-2 border-emerald-200' : 'bg-slate-50 text-slate-400 border-2 border-transparent'}`}
                    >
                        <MessageSquare size={18} /> WhatsApp
                    </button>
                    <button 
                        onClick={() => {
                            const newChannels = channels.includes('email') ? channels.filter(c => c !== 'email') : [...channels, 'email'];
                            if (newChannels.length > 0) setChannels(newChannels);
                        }}
                        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${channels.includes('email') ? 'bg-blue-50 text-blue-600 border-2 border-blue-200' : 'bg-slate-50 text-slate-400 border-2 border-transparent'}`}
                    >
                        <Send size={18} /> Email (Gmail)
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Editor */}
                <div className="space-y-6">
                    <div className="bg-white/70 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/50 shadow-xl space-y-6">
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Campaign Name</label>
                            <input 
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-lg font-bold text-slate-700"
                                placeholder="Summer Vacation 2024..."
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Campaign Image URL (Optional)</label>
                            <input 
                                type="url"
                                value={mediaUrl}
                                onChange={(e) => setMediaUrl(e.target.value)}
                                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold text-slate-700"
                                placeholder="https://example.com/image.jpg"
                            />
                            <p className="text-[10px] text-slate-400 mt-2 font-medium italic">Provide a public direct link to an image (JPG/PNG).</p>
                        </div>

                        {channels.includes('whatsapp') && (
                            <div className="space-y-4 animate-in fade-in duration-300">
                                <div className="flex items-center justify-between mb-4">
                                    <label className="block text-xs font-black text-emerald-600 uppercase tracking-widest">WhatsApp Configuration</label>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={() => setIsWhatsAppTemplate(!isWhatsAppTemplate)}
                                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-2 ${isWhatsAppTemplate ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}
                                        >
                                            <Sparkles size={12} /> {isWhatsAppTemplate ? 'Official Meta Template' : 'Use Meta Template'}
                                        </button>
                                    </div>
                                </div>

                                {isWhatsAppTemplate ? (
                                    <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100 space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[10px] font-black text-emerald-700 uppercase mb-2 ml-1">Template Name</label>
                                                <input 
                                                    type="text"
                                                    value={whatsappTemplateName}
                                                    onChange={(e) => setWhatsappTemplateName(e.target.value)}
                                                    className="w-full px-4 py-3 rounded-xl bg-white border-2 border-emerald-100 focus:border-emerald-500 text-xs font-bold text-slate-700 outline-none"
                                                    placeholder="e.g. campaign_offer"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-black text-emerald-700 uppercase mb-2 ml-1">Language Code</label>
                                                <input 
                                                    type="text"
                                                    value={whatsappTemplateLanguage}
                                                    onChange={(e) => setWhatsappTemplateLanguage(e.target.value)}
                                                    className="w-full px-4 py-3 rounded-xl bg-white border-2 border-emerald-100 focus:border-emerald-500 text-xs font-bold text-slate-700 outline-none"
                                                    placeholder="e.g. en_US"
                                                />
                                            </div>
                                        </div>
                                        <div className="bg-white/60 p-4 rounded-2xl flex items-start gap-3">
                                            <Info size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                                                Variable Mapping: <strong>{"{{1}}"}</strong> will be set to Traveler Name. Ensure your Meta Template supports this variable.
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Free-form Message (24h Limit)</label>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => setMessage(m => m + ' {{name}}')} className="text-[10px] font-black bg-emerald-50 text-emerald-600 px-2 py-1 rounded-lg border border-emerald-100">+ Name</button>
                                            </div>
                                        </div>
                                        <textarea 
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            rows={5}
                                            className="w-full px-5 py-4 rounded-3xl bg-slate-50 border-none focus:ring-2 focus:ring-emerald-500 text-sm font-medium text-slate-600 leading-relaxed resize-none"
                                            placeholder="Write your WhatsApp message here..."
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {channels.includes('email') && (
                            <div className="space-y-6 animate-in fade-in duration-300">
                                <label className="block text-xs font-black text-blue-600 uppercase tracking-widest">Email Designer</label>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                                    {EMAIL_TEMPLATES.map(temp => (
                                        <button
                                            key={temp.id}
                                            onClick={() => {
                                                setEmailSubject(temp.subject);
                                                setEmailBody(temp.body);
                                            }}
                                            className="p-3 rounded-xl border-2 border-slate-100 hover:border-blue-200 transition-all text-left group"
                                        >
                                            <div className="text-[10px] font-black text-slate-400 uppercase mb-1">{temp.category}</div>
                                            <div className="text-xs font-bold text-slate-700 group-hover:text-blue-600">{temp.name}</div>
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => {
                                            setEmailSubject('Quick Update from Idea Holiday');
                                            setEmailBody('<p>Hi {{name}},</p><p>We wanted to share a quick update with you...</p>');
                                        }}
                                        className="p-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-200 transition-all text-left"
                                    >
                                        <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Custom</div>
                                        <div className="text-xs font-bold text-slate-500">Blank Layout</div>
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <input 
                                        type="text"
                                        value={emailSubject}
                                        onChange={(e) => setEmailSubject(e.target.value)}
                                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-blue-500 text-sm font-bold text-slate-700"
                                        placeholder="Email Subject..."
                                    />
                                    <textarea 
                                        value={emailBody}
                                        onChange={(e) => setEmailBody(e.target.value)}
                                        rows={8}
                                        className="w-full px-5 py-4 rounded-3xl bg-slate-50 border-none focus:ring-2 focus:ring-blue-500 text-sm font-medium text-slate-600 leading-relaxed resize-none"
                                        placeholder="Write your Email (HTML supported)..."
                                    />
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleLaunch}
                            disabled={isSending}
                            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white py-5 rounded-[2rem] font-black text-lg shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {isSending ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Launching...
                                </>
                            ) : (
                                <>
                                    <Sparkles size={24} />
                                    Launch Campaign
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Preview */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between pl-2">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Live Preview</h3>
                        <div className="flex bg-slate-100 p-1 rounded-xl">
                            <button 
                                onClick={() => setPreviewChannel('whatsapp')}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${previewChannel === 'whatsapp' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                            >
                                WhatsApp
                            </button>
                            <button 
                                onClick={() => setPreviewChannel('email')}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${previewChannel === 'email' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                            >
                                Email
                            </button>
                        </div>
                    </div>

                    {previewChannel === 'whatsapp' ? (
                        <div className="bg-[#e5ddd5] dark:bg-slate-900 rounded-[3rem] p-6 shadow-2xl relative overflow-hidden min-h-[400px] border-8 border-slate-800 animate-in fade-in duration-300">
                            {/* WhatsApp Header */}
                            <div className="bg-[#075e54] absolute top-0 left-0 right-0 h-14 flex items-center px-6 gap-3">
                                <div className="w-8 h-8 bg-slate-200 rounded-full" />
                                <div>
                                    <div className="text-white font-bold text-sm">Preview Traveler</div>
                                    <div className="text-white/70 text-[10px]">online</div>
                                </div>
                            </div>

                            <div className="mt-16 space-y-4">
                                <div className="bg-white rounded-2xl rounded-tl-none overflow-hidden max-w-[85%] shadow-sm relative animate-in slide-in-from-left duration-700">
                                    <div className="absolute top-0 -left-2 w-0 h-0 border-t-[10px] border-t-white border-l-[10px] border-l-transparent" />
                                    
                                    {mediaUrl && (
                                        <div className="w-full aspect-video bg-slate-100 overflow-hidden">
                                            <img 
                                                src={mediaUrl} 
                                                alt="Preview" 
                                                className="w-full h-full object-cover"
                                                onError={(e) => (e.currentTarget.style.display = 'none')}
                                            />
                                        </div>
                                    )}
                                    
                                    <div className="p-3">
                                        {isWhatsAppTemplate ? (
                                            <div className="space-y-2">
                                                <div className="text-[10px] font-black text-emerald-600 uppercase mb-1 flex items-center gap-1">
                                                    <Sparkles size={10} /> Meta Template: {whatsappTemplateName}
                                                </div>
                                                <div className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                                                    Hi <strong>Rahul</strong>,
                                                    {"\n\n"}Great meeting you at SATTE 2026! 🙌
                                                    {"\n\n"}Quick ask: Have you signed up on Idea Holiday's B2B platform yet? 🚀
                                                    {"\n\n"}You can create tour packages in 60 seconds & access 2000+ DMC rates.
                                                    {"\n\n"}Regards,
                                                    {"\n"}Idea Holiday Pvt Ltd
                                                </div>
                                                <div className="mt-2 pt-2 border-t border-slate-100 flex justify-center">
                                                    <span className="text-[10px] font-bold text-indigo-600">Register Now</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <p className="text-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
                                                {message.replace(/{{name}}/g, 'Rahul')}
                                                </p>
                                                <div className="text-[10px] text-slate-400 text-right mt-1">10:45 AM</div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-[3rem] shadow-2xl relative overflow-hidden min-h-[400px] border-8 border-slate-800 flex flex-col animate-in fade-in duration-300">
                             {/* Email Header */}
                             <div className="bg-slate-50 border-b border-slate-100 p-6">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Subject</div>
                                <div className="text-sm font-bold text-slate-800">{emailSubject.replace(/{{name}}/g, 'Rahul')}</div>
                             </div>
                             <div className="p-8 flex-1 bg-white overflow-y-auto">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Body</div>
                                <div 
                                    className="text-sm text-slate-600 leading-relaxed prose prose-sm max-w-none"
                                    dangerouslySetInnerHTML={{ __html: emailBody.replace(/{{name}}/g, 'Rahul') }}
                                />
                             </div>
                        </div>
                    )}

                    <div className="bg-indigo-50 p-6 rounded-[2.5rem] border border-indigo-100">
                        <div className="flex items-center gap-3 mb-2">
                             <Users className="text-indigo-600" size={20} />
                             <span className="text-sm font-black text-indigo-900 uppercase tracking-tighter">Audience Details</span>
                        </div>
                        <p className="text-indigo-600/70 text-xs font-medium">
                            Your campaign will be sent to <strong>{selectedIds.length}</strong> recipients. 
                            The system will process them in batches of 10/sec to ensure delivery success.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
