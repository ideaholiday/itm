import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, User, MessageCircle, Filter, Clock, CheckCircle, MoreVertical } from 'lucide-react';
import { whatsappService, WhatsAppConversation, WhatsAppMessage } from '../../../services/whatsappService';
import { format } from 'date-fns';

const WhatsAppInbox: React.FC = () => {
    const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
    const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
    const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
    const [reply, setReply] = useState('');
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
        if (selectedPhone) {
            loadChatHistory(selectedPhone);
            const interval = setInterval(() => loadChatHistory(selectedPhone), 5000);
            return () => clearInterval(interval);
        }
    }, [selectedPhone]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadConversations = async () => {
        try {
            const res = await whatsappService.getInbox();
            setConversations(res);
        } catch (error) {
            console.error(error);
        }
    };

    const loadChatHistory = async (phone: string) => {
        try {
            const res = await whatsappService.getChatHistory(phone);
            setMessages(res);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSend = async () => {
        if (!selectedPhone || !reply.trim() || isSending) return;
        setIsSending(true);
        try {
            await whatsappService.sendReply(selectedPhone, reply);
            setReply('');
            await loadChatHistory(selectedPhone);
        } catch (error) {
            console.error('Failed to send:', error);
        } finally {
            setIsSending(false);
        }
    };

    const filteredConversations = conversations.filter(c => 
        c.phone.includes(searchTerm) || c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100" style={{ height: 'calc(100vh - 120px)' }}>
            {/* Sidebar */}
            <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/50">
                <div className="p-6 border-b border-slate-100 bg-white">
                    <h1 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3">
                        <MessageCircle className="text-emerald-500" size={32} />
                        WhatsApp Inbox
                    </h1>
                    <div className="relative">
                        <Search className="absolute left-4 top-3 text-slate-400" size={20} />
                        <input 
                            type="text" 
                            placeholder="Search chats..." 
                            className="w-full pl-12 pr-4 py-3 bg-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-bold text-slate-700"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {filteredConversations.map((conv) => (
                        <div 
                            key={conv.phone}
                            onClick={() => setSelectedPhone(conv.phone)}
                            className={`p-5 flex items-center gap-4 cursor-pointer transition-all border-l-4 ${selectedPhone === conv.phone ? 'bg-emerald-50 border-emerald-500 shadow-inner' : 'hover:bg-white border-transparent'}`}
                        >
                            <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-emerald-500 font-black text-xl border border-slate-100 uppercase">
                                {(conv.name || conv.phone)[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-black text-slate-800 truncate">{conv.name || conv.phone}</h3>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                                        {format(new Date(conv.lastMessageTime), 'HH:mm')}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-slate-500 truncate font-bold">{conv.lastMessage}</p>
                                    {conv.unreadCount > 0 && (
                                        <span className="bg-emerald-500 text-white text-[10px] font-black px-2 py-1 rounded-full">{conv.unreadCount}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col bg-[#F0F2F5]/30">
                {selectedPhone ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-5 bg-white border-b border-slate-100 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center text-white font-black text-xl">
                                    {selectedPhone.slice(-1)}
                                </div>
                                <div>
                                    <h2 className="font-black text-slate-900">{selectedPhone}</h2>
                                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                        Active Conversation
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-10 space-y-6">
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-md p-5 rounded-3xl shadow-sm relative ${
                                        msg.direction === 'outbound' 
                                        ? 'bg-emerald-600 text-white rounded-tr-none' 
                                        : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                                    }`}>
                                        <p className="font-medium leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                                        <div className={`text-[9px] mt-2 font-black uppercase tracking-tighter flex items-center justify-between gap-4 ${msg.direction === 'outbound' ? 'text-emerald-100/70' : 'text-slate-400'}`}>
                                            <span>
                                                {format(new Date(msg.createdAt), 'HH:mm')} {msg.isBotReply && '· BOT'}
                                            </span>
                                            {msg.direction === 'outbound' && (
                                                <span className="flex items-center gap-0.5">
                                                    {msg.status === 'read' ? '✓✓' : '✓'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-6 bg-white border-t border-slate-100">
                            <div className="flex gap-4 items-center bg-slate-50 p-2 rounded-[2rem] border border-slate-100 focus-within:border-emerald-500 transition-all">
                                <textarea 
                                    className="flex-1 px-6 py-3 bg-transparent outline-none resize-none font-bold text-slate-700 max-h-32"
                                    placeholder="Type your message..."
                                    rows={1}
                                    value={reply}
                                    onChange={(e) => setReply(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                                />
                                <button 
                                    onClick={handleSend}
                                    disabled={isSending}
                                    className={`w-14 h-14 ${isSending ? 'bg-slate-300' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100'} text-white rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-all`}
                                >
                                    {isSending ? <Clock size={24} className="animate-spin" /> : <Send size={24} />}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-20 text-center">
                        <div className="w-40 h-40 rounded-full bg-white flex items-center justify-center mb-8 shadow-xl border border-slate-50">
                            <MessageCircle size={80} className="text-slate-100" />
                        </div>
                        <h2 className="text-3xl font-black text-slate-900 mb-4 uppercase tracking-tighter">No Conversation Selected</h2>
                        <p className="max-w-md font-bold text-slate-400">Choose a chat from the sidebar to view message history and engage with your traveler leads.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default WhatsAppInbox;
