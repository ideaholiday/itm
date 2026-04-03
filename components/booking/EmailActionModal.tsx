
import React, { useState } from 'react';
import { X, Mail, CheckCircle, FileText, AlertTriangle, Send, Loader2 } from 'lucide-react';
import { BookingStatus } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSend: (type: string) => void;
  isSending: boolean;
  bookingStatus: BookingStatus;
}

export const EmailActionModal: React.FC<Props> = ({ isOpen, onClose, onSend, isSending, bookingStatus }) => {
  const [selectedType, setSelectedType] = useState('BOOKING_CONFIRMATION');

  if (!isOpen) return null;

  const options = [
    {
      id: 'BOOKING_CONFIRMATION',
      label: 'Booking Confirmation',
      icon: <CheckCircle size={24} className="text-emerald-500" />,
      desc: 'Official confirmation with itinerary link.'
    },
    {
      id: 'PAYMENT_RECEIPT',
      label: 'Payment Receipt',
      icon: <FileText size={24} className="text-blue-500" />,
      desc: 'Acknowledgment of received funds.'
    },
    {
      id: 'QUOTE',
      label: 'Quote Proposal',
      icon: <Mail size={24} className="text-orange-500" />,
      desc: 'Detailed itinerary proposal.'
    },
    {
      id: 'CANCELLATION',
      label: 'Cancellation Notice',
      icon: <AlertTriangle size={24} className="text-red-500" />,
      desc: 'Formal cancellation update.'
    }
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/20">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
             <div className="bg-brand-50 p-2 rounded-xl">
                <Mail size={24} className="text-brand-600" />
             </div>
             Send Email Notification
          </h3>
          <button onClick={onClose} disabled={isSending} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-4">
            <p className="text-base text-slate-500 mb-4">Select the type of email to generate and send to the agent:</p>
            
            <div className="space-y-3">
                {options.map((opt) => (
                    <div 
                        key={opt.id}
                        onClick={() => setSelectedType(opt.id)}
                        className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                            selectedType === opt.id 
                            ? 'bg-brand-50/50 border-brand-500 shadow-md shadow-brand-500/10' 
                            : 'bg-white border-slate-100 hover:border-brand-200'
                        }`}
                    >
                        <div className={`p-3 rounded-2xl bg-white border border-slate-100 shadow-sm`}>
                            {opt.icon}
                        </div>
                        <div className="flex-1">
                            <p className={`text-lg font-bold ${selectedType === opt.id ? 'text-brand-900' : 'text-slate-800'}`}>
                                {opt.label}
                            </p>
                            <p className="text-sm text-slate-500">{opt.desc}</p>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                            selectedType === opt.id ? 'border-brand-600 bg-brand-600' : 'border-slate-200'
                        }`}>
                            {selectedType === opt.id && <div className="w-2 h-2 bg-white rounded-full"></div>}
                        </div>
                    </div>
                ))}
            </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end items-center gap-6">
             <button 
                onClick={onClose}
                disabled={isSending}
                className="text-lg font-bold text-slate-500 hover:text-slate-800 transition-colors"
             >
                 Cancel
             </button>
             <button 
                onClick={() => onSend(selectedType)}
                disabled={isSending}
                className="px-10 py-4 bg-slate-900 text-white rounded-2xl text-lg font-bold hover:bg-slate-800 transition flex items-center gap-3 shadow-xl shadow-slate-900/20 disabled:opacity-70"
             >
                 {isSending ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                 {isSending ? 'Sending...' : 'Send Now'}
             </button>
        </div>
      </div>
    </div>
  );
};
