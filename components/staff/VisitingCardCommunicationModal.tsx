import React, { useEffect, useState } from 'react';
import { Loader2, Mail, MessageCircle, RotateCcw, Save, Send, X, Smartphone, User, Terminal } from 'lucide-react';
import { VisitingCardContact } from '../../types';
import { visitingCardService } from '../../services/visitingCardService';
import { motion, AnimatePresence } from 'framer-motion';
import { EMAIL_TEMPLATES } from '../../constants/emailTemplates';

export type CommunicationMode = 'WHATSAPP' | 'EMAIL';

interface Props {
    contact: VisitingCardContact | null;
    isOpen: boolean;
    mode: CommunicationMode;
    onClose: () => void;
    onContactUpdated: (contact: VisitingCardContact) => void;
}

export const VisitingCardCommunicationModal: React.FC<Props> = ({
    contact,
    isOpen,
    mode,
    onClose,
    onContactUpdated
}) => {
    const [whatsAppRecipient, setWhatsAppRecipient] = useState('');
    const [whatsAppMessage, setWhatsAppMessage] = useState('');
    const [emailRecipient, setEmailRecipient] = useState('');
    const [emailSubject, setEmailSubject] = useState('');
    const [emailBody, setEmailBody] = useState('');
    const [isSavingTemplate, setIsSavingTemplate] = useState(false);
    const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    useEffect(() => {
        if (!contact || !isOpen) return;

        setWhatsAppRecipient(visitingCardService.getPrimaryPhoneNumber(contact.mobile));
        setWhatsAppMessage(contact.whatsappMessageTemplate || '');
        setEmailRecipient(contact.email || visitingCardService.getPrimaryEmail(contact.email));
        setEmailSubject(contact.emailSubjectTemplate || '');
        setEmailBody(contact.emailBodyTemplate || '');
    }, [contact, isOpen, mode]);

    if (!isOpen || !contact) return null;

    const handleSaveTemplate = async () => {
        setIsSavingTemplate(true);
        try {
            const updatedContact = await visitingCardService.updateContactTemplates(contact, {
                whatsappMessageTemplate: whatsAppMessage,
                emailSubjectTemplate: emailSubject,
                emailBodyTemplate: emailBody
            });
            onContactUpdated(updatedContact);
            alert('Templates saved successfully.');
        } catch (error: any) {
            alert(`Failed to save templates: ${error.message || 'Please try again.'}`);
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleUseSavedTemplate = () => {
        setWhatsAppMessage(contact.whatsappMessageTemplate || '');
        setEmailSubject(contact.emailSubjectTemplate || '');
        setEmailBody(contact.emailBodyTemplate || '');
    };

    const handleSendWhatsApp = async () => {
        if (!whatsAppRecipient.trim()) {
            alert('WhatsApp number is required.');
            return;
        }

        if (!whatsAppMessage.trim()) {
            alert('WhatsApp message is required.');
            return;
        }

        setIsSendingWhatsApp(true);
        try {
            const result = await visitingCardService.sendWhatsApp({
                phone: whatsAppRecipient,
                message: whatsAppMessage
            });

            if (result.success) {
                alert(result.message || 'WhatsApp message sent successfully.');
                onClose();
                return;
            }

            alert(result.message || 'Failed to send WhatsApp message.');
        } catch (error: any) {
            const diag = error.details?.diagnostics || error.diagnostics;
            let msg = `Failed to send WhatsApp message: ${error.message || 'Please try again.'}`;
            if (diag) {
                msg += `\n\nDiagnostics:\n- Phone ID: ${diag.phoneId}\n- API Version: ${diag.apiVersion}`;
            }
            alert(msg);
        } finally {
            setIsSendingWhatsApp(false);
        }
    };

    const handleSendEmail = async () => {
        if (!emailRecipient.trim()) {
            alert('Email recipient is required.');
            return;
        }

        if (!emailSubject.trim()) {
            alert('Email subject is required.');
            return;
        }

        if (!emailBody.trim()) {
            alert('Email body is required.');
            return;
        }

        setIsSendingEmail(true);
        try {
            const result = await visitingCardService.sendEmail({
                to: emailRecipient,
                subject: emailSubject,
                body: emailBody,
                contactName: contact.name
            });

            if (result.success) {
                alert(result.message || 'Email sent successfully.');
                onClose();
                return;
            }

            alert(result.message || 'Failed to send email.');
        } catch (error: any) {
            alert(`Failed to send email: ${error.message || 'Please try again.'}`);
        } finally {
            setIsSendingEmail(false);
        }
    };

    const isWhatsAppMode = mode === 'WHATSAPP';

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
            >
                <motion.div 
                    initial={{ scale: 0.9, y: 20, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.9, y: 20, opacity: 0 }}
                    className="w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
                >
                    {/* Left Panel: Inputs */}
                    <div className="flex-1 p-8 overflow-y-auto border-r border-slate-100">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                                    {isWhatsAppMode ? <MessageCircle className="text-emerald-600" size={28} /> : <Mail className="text-brand-600" size={28} />}
                                    {isWhatsAppMode ? 'WhatsApp Engagement' : 'Email Outreach'}
                                </h2>
                                <p className="text-slate-500 font-bold text-sm mt-1">{contact.name} · {contact.company}</p>
                            </div>
                            <button onClick={onClose} className="md:hidden p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Recipient</label>
                                    <div className="relative">
                                        <div className="absolute left-4 top-3.5 text-slate-400 pointer-events-none">
                                            {isWhatsAppMode ? <Smartphone size={18} /> : <Mail size={18} />}
                                        </div>
                                        <input
                                            type="text"
                                            value={isWhatsAppMode ? whatsAppRecipient : emailRecipient}
                                            onChange={(e) => isWhatsAppMode ? setWhatsAppRecipient(e.target.value) : setEmailRecipient(e.target.value)}
                                            placeholder={isWhatsAppMode ? "+91 9876543210" : "contact@example.com"}
                                            className="w-full pl-12 pr-6 py-3.5 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-brand-500 rounded-2xl outline-none transition-all font-bold text-slate-900"
                                        />
                                    </div>
                                </div>

                                {!isWhatsAppMode && (
                                    <div>
                                        <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Subject</label>
                                        <input
                                            type="text"
                                            value={emailSubject}
                                            onChange={(e) => setEmailSubject(e.target.value)}
                                            placeholder="Enter email subject..."
                                            className="w-full px-6 py-3.5 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-brand-500 rounded-2xl outline-none transition-all font-bold text-slate-900"
                                        />
                                    </div>
                                )}

                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Message Content</label>
                                        <button 
                                            onClick={handleUseSavedTemplate}
                                            className="text-xs font-black text-brand-600 hover:text-brand-700 flex items-center gap-1 transition-colors"
                                        >
                                            <RotateCcw size={12} /> RESTORE TEMPLATE
                                        </button>
                                    </div>

                                    {!isWhatsAppMode && (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                                            {EMAIL_TEMPLATES.map(temp => (
                                                <button
                                                    key={temp.id}
                                                    onClick={() => {
                                                        const subject = temp.subject
                                                            .replace(/{{name}}/g, contact.name)
                                                            .replace(/{{city}}/g, contact.city || 'Traveler');
                                                        const body = temp.body
                                                            .replace(/{{name}}/g, contact.name)
                                                            .replace(/{{city}}/g, contact.city || 'Traveler')
                                                            .replace(/{{image}}/g, 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=800&q=80');
                                                        
                                                        setEmailSubject(subject);
                                                        setEmailBody(body);
                                                    }}
                                                    className="p-2 rounded-xl border-2 border-slate-100 hover:border-brand-200 transition-all text-left group"
                                                >
                                                    <div className="text-[9px] font-black text-slate-400 uppercase mb-0.5">{temp.category}</div>
                                                    <div className="text-[11px] font-bold text-slate-700 group-hover:text-brand-600 truncate">{temp.name}</div>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    <textarea
                                        value={isWhatsAppMode ? whatsAppMessage : emailBody}
                                        onChange={(e) => isWhatsAppMode ? setWhatsAppMessage(e.target.value) : setEmailBody(e.target.value)}
                                        rows={8}
                                        placeholder="Compose your message here..."
                                        className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-brand-500 rounded-2xl outline-none transition-all font-medium text-slate-700 resize-none shadow-inner"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-10 flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={handleSaveTemplate}
                                disabled={isSavingTemplate}
                                className="flex-1 group flex items-center justify-center gap-2 py-4 bg-white border-2 border-slate-100 rounded-2xl font-black text-sm text-slate-600 hover:bg-slate-50 hover:border-slate-200 transition-all disabled:opacity-50"
                            >
                                {isSavingTemplate ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} className="group-hover:scale-110 transition-transform" />}
                                SAVE AS TEMPLATE
                            </button>
                            <button
                                onClick={isWhatsAppMode ? handleSendWhatsApp : handleSendEmail}
                                disabled={isSendingWhatsApp || isSendingEmail}
                                className={`flex-[1.5] flex items-center justify-center gap-3 py-4 ${isWhatsAppMode ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100' : 'bg-brand-600 hover:bg-brand-700 shadow-brand-100'} text-white rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all disabled:opacity-50`}
                            >
                                {(isSendingWhatsApp || isSendingEmail) ? <Loader2 size={24} className="animate-spin" /> : (isWhatsAppMode ? <MessageCircle size={24} /> : <Send size={24} />)}
                                {isWhatsAppMode ? 'SEND WHATSAPP' : 'SEND EMAIL'}
                            </button>
                        </div>
                    </div>

                    {/* Right Panel: Preview */}
                    <div className="w-full md:w-80 lg:w-96 bg-slate-900 p-8 flex flex-col relative">
                        <div className="absolute top-0 right-0 p-8">
                            <button onClick={onClose} className="p-3 bg-white/10 text-white/50 hover:text-white hover:bg-white/20 rounded-2xl backdrop-blur-xl transition-all">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="mb-10">
                            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Terminal size={12} className="text-brand-500" /> LIVE MESSAGE PREVIEW
                            </div>
                            
                            {isWhatsAppMode ? (
                                <div className="space-y-4">
                                    {/* Mock WhatsApp Bubble */}
                                    <div className="bg-[#E7FFDB] text-[#111b21] p-4 rounded-[1.2rem] rounded-tl-none shadow-sm max-w-sm relative self-start border-l-4 border-emerald-500">
                                        <p className="text-sm border-b border-emerald-100/50 pb-2 mb-2 font-black text-emerald-800 flex items-center gap-2">
                                            <MessageCircle size={14} /> IDEA TOUR MAKER
                                        </p>
                                        <p className="text-[13px] whitespace-pre-wrap leading-relaxed font-medium">{whatsAppMessage || 'Awaiting content...'}</p>
                                        <div className="text-[9px] text-gray-400 text-right mt-2 font-black tracking-tighter italic">DELIVERED VIA META CLOUD API · {new Date().getHours()}:{new Date().getMinutes().toString().padStart(2, '0')}</div>
                                    </div>
                                    <div className="text-center text-white/20 flex flex-col items-center gap-2 mt-20">
                                        <User size={32} />
                                        <p className="text-[10px] font-bold">RECIPIENT: {whatsAppRecipient || 'NOT SET'}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col h-full min-h-[400px]">
                                    <div className="bg-slate-100 px-4 py-3 border-b flex items-center gap-2">
                                        <div className="w-2.5 h-2.5 rounded-full bg-rose-400"></div>
                                        <div className="w-2.5 h-2.5 rounded-full bg-amber-400"></div>
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
                                        <div className="flex-1 text-[10px] text-slate-400 font-bold ml-2 truncate">NEW MESSAGE</div>
                                    </div>
                                    <div className="p-4 border-b border-slate-50 space-y-1">
                                        <div className="text-xs text-slate-400"><span className="font-bold">TO:</span> {emailRecipient}</div>
                                        <div className="text-sm font-black text-slate-800 truncate">{emailSubject || '(No Subject)'}</div>
                                    </div>
                                    <div className="p-5 flex-1 overflow-y-auto">
                                        <p className="text-[13px] text-slate-600 whitespace-pre-wrap leading-relaxed font-medium">
                                            {emailBody || 'Message body is empty...'}
                                        </p>
                                    </div>
                                    <div className="p-4 bg-slate-50 border-t flex justify-between items-center mt-auto">
                                        <div className="w-8 h-8 rounded-full bg-brand-600"></div>
                                        <div className="bg-brand-500 px-3 py-1.5 rounded-lg text-white font-bold text-[10px] shadow-sm">SEND</div>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <div className="mt-auto pt-8 border-t border-white/5 space-y-4">
                            <div className="flex items-center gap-3 text-white/30 text-xs font-bold">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                READY FOR TRANSMISSION
                            </div>
                            <p className="text-[10px] text-white/20 font-medium leading-relaxed uppercase tracking-tighter">
                                ALL MESSAGES ARE PROCESSED VIA IDEA TOUR MAKER CLOUD INFRASTRUCTURE. DATA IS PROTECTED AND LOGGED FOR COMPLIANCE.
                            </p>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
