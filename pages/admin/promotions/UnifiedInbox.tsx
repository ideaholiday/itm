import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, User, MessageCircle, Mail, Clock, ShieldCheck, MoreVertical, Zap, MailOpen, MessageSquare, AlertCircle } from 'lucide-react';
import { inboxService, InboxConversation, InboxMessage } from '../../../services/inboxService';
import { format } from 'date-fns';

export const UnifiedInbox: React.FC = () => {
    const [conversations, setConversations] = useState<InboxConversation[]>([]);
    const [selectedConv, setSelectedConv] = useState<InboxConversation | null>(null);
    const [messages, setMessages] = useState<InboxMessage[]>([]);
    const [reply, setReply] = useState('');
    const [emailSubject, setEmailSubject] = useState('');
    const [activeChannel, setActiveChannel] = useState<'whatsapp' | 'email'>('whatsapp');
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadConversations();
        const interval = setInterval(loadConversations, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (selectedConv) {
            loadHistory(selectedConv.phone);
            setActiveChannel(selectedConv.type);
            const interval = setInterval(() => loadHistory(selectedConv.phone), 5000);
            return () => clearInterval(interval);
        }
    }, [selectedConv]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadConversations = async () => {
        try {
            const res = await inboxService.getConversations();
            setConversations(res.data);
        } catch (error) {
            console.error('Failed to load inbox:', error);
        }
    };

    const loadHistory = async (phone: string) => {
        try {
            const res = await inboxService.getHistory(phone);
            setMessages(res.data);
        } catch (error) {
            console.error('Failed to load history:', error);
        }
    };

    const handleSend = async () => {
        if (!selectedConv || !reply.trim() || isSending) return;
        setIsSending(true);
        try {
            await inboxService.sendMessage({
                phone: selectedConv.phone,
                channel: activeChannel,
                message: reply,
                subject: activeChannel === 'email' ? emailSubject || `Re: Update for ${selectedConv.name}` : undefined,
                email: (selectedConv as any).email // Backend fallback if not in object
            });
            setReply('');
            setEmailSubject('');
            await loadHistory(selectedConv.phone);
        } catch (error) {
            console.error('Failed to send:', error);
            alert('Failed to send message.');
        } finally {
            setIsSending(false);
        }
    };

    const filteredConversations = conversations.filter(c => 
        (c.phone || '').includes(searchTerm) || (c.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex bg-slate-50/50 rounded-[3rem] shadow-2xl overflow-hidden border border-white/80 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-700" style={{ height: 'calc(100vh - 140px)' }}>
            {/* Conversations Sidebar */}
            <div className="w-[400px] border-r border-slate-200 flex flex-col bg-white">
                <div className="p-8 border-b border-slate-100">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Omni-Inbox</h1>
                            <p className="text-[10px] font-black text-slate-400 gap-1 flex items-center mt-2 uppercase tracking-widest">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> 
                                Real-time Aggregation
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl">
                            <Zap size={20} />
                        </div>
                    </div>
                    <div className="relative group">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" size={20} />
                        <input 
                            type="text" 
                            placeholder="Universal Search..." 
                            className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all font-bold text-slate-700 text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
                    {filteredConversations.map((conv) => (
                        <div 
                            key={conv.id}
                            onClick={() => setSelectedConv(conv)}
                            className={`p-5 rounded-[2rem] flex items-center gap-4 cursor-pointer transition-all duration-300 relative group overflow-hidden ${selectedConv?.phone === conv.phone ? 'bg-slate-900 text-white shadow-2xl shadow-slate-900/20 translate-x-2' : 'hover:bg-slate-50 text-slate-600'}`}
                        >
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl border transition-all duration-500 ${selectedConv?.phone === conv.phone ? 'bg-white/10 border-white/20 text-white' : 'bg-slate-50 border-slate-100 text-slate-400 group-hover:bg-white group-hover:scale-110'}`}>
                                {(conv.name || conv.phone)[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center mb-1">
                                    <h3 className="font-extrabold truncate text-sm">{conv.name || conv.phone}</h3>
                                    <div className="flex items-center gap-1.5 opacity-60">
                                        {conv.type === 'whatsapp' ? <MessageSquare size={10} className="text-emerald-500" /> : <MailOpen size={10} className="text-blue-500" />}
                                        <span className="text-[9px] font-black uppercase tracking-tighter">
                                            {conv.lastTime ? format(new Date(conv.lastTime), 'HH:mm') : '--:--'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className={`text-xs truncate font-bold ${selectedConv?.phone === conv.phone ? 'text-slate-300' : 'text-slate-400'}`}>
                                        {conv.lastMessage}
                                    </p>
                                    {conv.unreadCount > 0 && (
                                        <span className="bg-emerald-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full border-2 border-white shadow-lg animate-bounce">{conv.unreadCount}</span>
                                    )}
                                </div>
                            </div>
                            {selectedConv?.phone === conv.phone && (
                                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white" />
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Display Area */}
            <div className="flex-1 flex flex-col bg-[#F8FAFC]">
                {selectedConv ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-8 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between shadow-sm z-10">
                            <div className="flex items-center gap-6">
                                <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center text-white font-black text-2xl shadow-xl ${selectedConv.type === 'whatsapp' ? 'bg-emerald-500 shadow-emerald-200' : 'bg-blue-600 shadow-blue-200'}`}>
                                    {selectedConv.phone.slice(-1)}
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 tracking-tight mb-1">{selectedConv.phone}</h2>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                            Encrypted Sync
                                        </span>
                                        <div className="h-1 w-1 rounded-full bg-slate-300" />
                                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest capitalize">{selectedConv.type} Mode</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-4">
                                <button className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all shadow-inner">
                                    <Clock size={20} />
                                </button>
                                <button className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-indigo-600 hover:text-white transition-all shadow-inner">
                                    <MoreVertical size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Chronological Messages Container */}
                        <div className="flex-1 overflow-y-auto p-12 space-y-10 custom-scrollbar relative">
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                                    <div className={`max-w-xl group relative`}>
                                        <div className={`p-6 rounded-[2rem] shadow-2xl relative transition-all duration-300 ${
                                            msg.direction === 'outbound' 
                                            ? 'bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-tr-none border border-slate-100/10' 
                                            : 'bg-white text-slate-800 rounded-tl-none border border-slate-200/50 hover:border-slate-300'
                                        }`}>
                                            {/* Channel Marker */}
                                            <div className={`absolute -top-3 ${msg.direction === 'outbound' ? '-left-3' : '-right-3'} w-8 h-8 rounded-xl flex items-center justify-center shadow-lg border-2 border-white scale-0 group-hover:scale-100 transition-transform duration-300 ${msg.channel === 'whatsapp' ? 'bg-emerald-500' : 'bg-blue-600'}`}>
                                                {msg.channel === 'whatsapp' ? <MessageSquare size={14} className="text-white" /> : <MailOpen size={14} className="text-white" />}
                                            </div>

                                            <p className="font-bold leading-relaxed whitespace-pre-wrap text-sm">{msg.body}</p>
                                            
                                            <div className={`text-[10px] mt-4 font-black uppercase tracking-widest flex items-center justify-between gap-6 ${msg.direction === 'outbound' ? 'text-slate-400' : 'text-slate-400'}`}>
                                                <div className="flex items-center gap-2">
                                                    <span>{format(new Date(msg.createdAt), 'HH:mm')}</span>
                                                    {msg.isBotReply && <span className="bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded text-[8px]">AI BOT</span>}
                                                </div>
                                                {msg.direction === 'outbound' && (
                                                    <div className="flex items-center gap-1">
                                                        <ShieldCheck size={12} className={msg.status === 'read' ? 'text-emerald-500' : 'text-slate-600'} />
                                                        <span className={msg.status === 'read' ? 'text-emerald-500' : ''}>{msg.status || 'SENT'}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Dynamic Omnichannel Input */}
                        <div className="p-8 bg-white border-t border-slate-200">
                            {/* Channel Switcher */}
                            <div className="flex gap-2 mb-6 p-1 bg-slate-100 rounded-2xl w-fit border border-slate-200/50">
                                <button 
                                    onClick={() => setActiveChannel('whatsapp')}
                                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeChannel === 'whatsapp' ? 'bg-white text-emerald-600 shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <MessageSquare size={14} /> WhatsApp
                                </button>
                                <button 
                                    onClick={() => setActiveChannel('email')}
                                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeChannel === 'email' ? 'bg-white text-blue-600 shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <Mail size={14} /> Gmail
                                </button>
                            </div>

                            <div className="space-y-4">
                                {activeChannel === 'email' && (
                                    <div className="animate-in slide-in-from-top-2 duration-300">
                                        <input 
                                            type="text" 
                                            placeholder="Email Subject..." 
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 font-bold text-slate-700 text-sm mb-2 transition-all"
                                            value={emailSubject}
                                            onChange={(e) => setEmailSubject(e.target.value)}
                                        />
                                    </div>
                                )}
                                
                                <div className="flex gap-4 items-end bg-slate-50 p-3 rounded-[2.5rem] border border-slate-200 focus-within:border-slate-400 transition-all focus-within:bg-white focus-within:shadow-xl group">
                                    <textarea 
                                        className="flex-1 px-6 py-4 bg-transparent outline-none resize-none font-bold text-slate-700 max-h-48 text-sm"
                                        placeholder={activeChannel === 'whatsapp' ? "Reply via WhatsApp Cloud..." : "Compose Email Content..."}
                                        rows={1}
                                        value={reply}
                                        onChange={(e) => setReply(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                                    />
                                    <button 
                                        onClick={handleSend}
                                        disabled={isSending || !reply.trim()}
                                        className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center transition-all shadow-2xl active:scale-90 ${isSending ? 'bg-slate-200' : activeChannel === 'whatsapp' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'} text-white group-focus-within:rotate-6`}
                                    >
                                        {isSending ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={24} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-300 p-20 text-center animate-in fade-in duration-1000">
                        <div className="w-56 h-56 rounded-[3rem] bg-white flex items-center justify-center mb-12 shadow-2xl border border-slate-50 rotate-3 animate-pulse">
                            <MessageCircle size={100} className="text-slate-100" />
                        </div>
                        <h2 className="text-4xl font-black text-slate-900 mb-4 uppercase tracking-tighter">Engagement Hub</h2>
                        <p className="max-w-md font-bold text-slate-400 text-sm leading-relaxed">Choose a conversation from the sidebar to engage with your traveler leads. Syncing across WhatsApp and Gmail in real-time.</p>
                        
                        <div className="mt-12 flex gap-4">
                            <div className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                <AlertCircle size={16} className="text-amber-500" />
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">3 New replies</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
