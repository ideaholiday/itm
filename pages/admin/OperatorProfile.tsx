
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileService } from '../../services/profileService';
import { agentService } from '../../services/agentService';
import { bookingService } from '../../services/bookingService';
import { auditLogService } from '../../services/auditLogService';
import { User, Quote, Booking, AuditLog } from '../../types';
import { ProfileCard } from '../../components/profile/ProfileCard';
import { 
    ArrowLeft, Wallet, CreditCard, History, PlusCircle, 
    MinusCircle, Eye, ArrowUpRight, ArrowDownLeft, Search, FileText, CheckCircle
} from 'lucide-react';

export const OperatorProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  
  // Data State
  const [operator, setOperator] = useState<User | undefined>();
  const [stats, setStats] = useState<any>({});
  const [assignments, setAssignments] = useState<Quote[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [walletLogs, setWalletLogs] = useState<AuditLog[]>([]);
  
  // UI State
  const [activeTab, setActiveTab] = useState<'ASSIGNMENTS' | 'BOOKINGS' | 'WALLET'>('ASSIGNMENTS');
  const [isLoading, setIsLoading] = useState(true);
  const [isAdjustingWallet, setIsAdjustingWallet] = useState(false);
  const [adjustmentAmount, setAdjustmentAmount] = useState('');
  const [adjustmentType, setAdjustmentType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustmentNote, setAdjustmentNote] = useState('');

  useEffect(() => {
    if (id) {
      loadFullProfile();
    }
  }, [id]);

  const loadFullProfile = async () => {
      if (!id) return;
      setIsLoading(true);
      try {
          const userProfile = profileService.getUser(id);
          setOperator(userProfile);

          if (userProfile) {
              const [statsData, quotesData, bookingData, allLogs] = await Promise.all([
                  profileService.getOperatorStats(id),
                  agentService.getOperatorAssignments(id),
                  bookingService.getAllOperatorBookings(id),
                  auditLogService.getLogs({ entityType: 'PAYMENT' })
              ]);

              setStats(statsData);
              setAssignments(quotesData);
              setBookings(bookingData);

              const myWalletLogs = allLogs.filter(l => {
                   if (l.entityId === `wallet_${id}`) return true;
                   if (l.description.includes(userProfile.name)) return true;
                   return false;
              });
              setWalletLogs(myWalletLogs);
          }
      } catch (error) {
          console.error("Error loading operator profile", error);
      } finally {
          setIsLoading(false);
      }
  };

  const handleStatusToggle = () => {
    if (!operator) return;
    const newStatus = operator.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED';
    profileService.updateUserStatus(operator.id, newStatus);
    setOperator({ ...operator, status: newStatus });
  };

  const handleWalletAdjustment = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!operator || !adjustmentAmount || !currentUser) return;
      const amount = Number(adjustmentAmount);
      if (isNaN(amount) || amount <= 0) return alert("Invalid amount");

      const finalAmount = adjustmentType === 'CREDIT' ? amount : -amount;
      try {
          await agentService.addWalletFunds(operator.id, finalAmount);
          auditLogService.logAction({
              entityType: 'PAYMENT',
              entityId: `wallet_${operator.id}`,
              action: adjustmentType === 'CREDIT' ? 'WALLET_TOPUP' : 'WALLET_PAYMENT',
              description: `Admin Manual Adjustment: ${adjustmentType} ${amount} for DMC ${operator.name}. Note: ${adjustmentNote || 'N/A'}`,
              user: currentUser,
              newValue: { amount: finalAmount, type: 'MANUAL_ADJUSTMENT', note: adjustmentNote }
          });
          setAdjustmentAmount('');
          setAdjustmentNote('');
          setIsAdjustingWallet(false);
          loadFullProfile();
          alert("Wallet updated successfully.");
      } catch (error: any) {
          alert("Failed to update wallet: " + error.message);
      }
  };

  if (!operator) return <div className="p-8 text-center text-slate-500">Loading DMC Profile...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/admin/users')} className="flex items-center text-slate-500 hover:text-slate-800">
            <ArrowLeft size={18} className="mr-1" /> Back to Users
          </button>
          
          <button 
            onClick={() => setIsAdjustingWallet(!isAdjustingWallet)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition shadow-sm"
          >
            <Wallet size={16} /> Adjust DMC Wallet
          </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
              <ProfileCard 
                user={operator} 
                actions={
                  <button 
                    onClick={handleStatusToggle}
                    className={`px-4 py-2 rounded-lg text-sm font-bold border ${operator.status === 'BLOCKED' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}
                  >
                    {operator.status === 'BLOCKED' ? 'Unblock DMC' : 'Block DMC'}
                  </button>
                }
              />
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-5"><CreditCard size={120} /></div>
               <div>
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">DMC Financial Status</h3>
                  <div className="mb-4">
                      <p className="text-xs text-slate-400">Current Wallet Balance</p>
                      <p className="text-3xl font-bold text-slate-900">₹ {(operator.walletBalance || 0).toLocaleString()}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                      <div>
                          <p className="text-xs text-slate-400">Total Assigned</p>
                          <p className="text-lg font-bold text-slate-700">{stats.totalAssigned || 0}</p>
                      </div>
                      <div className="text-right">
                          <p className="text-xs text-slate-400">Completed Jobs</p>
                          <p className="text-lg font-bold text-green-600">{stats.completedJobs || 0}</p>
                      </div>
                  </div>
               </div>

               {isAdjustingWallet && (
                  <form onSubmit={handleWalletAdjustment} className="mt-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex gap-2 mb-2">
                          <button type="button" onClick={() => setAdjustmentType('CREDIT')} className={`flex-1 text-[10px] font-bold py-1.5 rounded ${adjustmentType === 'CREDIT' ? 'bg-green-600 text-white' : 'bg-white text-slate-600 border'}`}>Credit (+)</button>
                          <button type="button" onClick={() => setAdjustmentType('DEBIT')} className={`flex-1 text-[10px] font-bold py-1.5 rounded ${adjustmentType === 'DEBIT' ? 'bg-red-600 text-white' : 'bg-white text-slate-600 border'}`}>Debit (-)</button>
                      </div>
                       <input type="number" placeholder="Amount" value={adjustmentAmount} onChange={e => setAdjustmentAmount(e.target.value)} className="w-full border rounded p-1.5 text-sm mb-2" autoFocus />
                       <textarea 
                         placeholder="Add a comment/note..." 
                         value={adjustmentNote} 
                         onChange={e => setAdjustmentNote(e.target.value)} 
                         className="w-full border rounded p-1.5 text-xs mb-2 min-h-[60px]"
                       />
                       <button type="submit" className="w-full bg-slate-900 text-white text-xs font-bold py-2 rounded hover:bg-slate-800">Confirm Adjustment</button>
                  </form>
               )}
          </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[400px]">
          <div className="flex border-b border-slate-200 bg-slate-50">
              <button onClick={() => setActiveTab('ASSIGNMENTS')} className={`px-6 py-4 text-sm font-bold border-b-2 transition ${activeTab === 'ASSIGNMENTS' ? 'border-brand-600 text-brand-600 bg-white' : 'border-transparent text-slate-500'}`}>Assignments</button>
              <button onClick={() => setActiveTab('BOOKINGS')} className={`px-6 py-4 text-sm font-bold border-b-2 transition ${activeTab === 'BOOKINGS' ? 'border-brand-600 text-brand-600 bg-white' : 'border-transparent text-slate-500'}`}>Direct Bookings</button>
              <button onClick={() => setActiveTab('WALLET')} className={`px-6 py-4 text-sm font-bold border-b-2 transition ${activeTab === 'WALLET' ? 'border-brand-600 text-brand-600 bg-white' : 'border-transparent text-slate-500'}`}>Wallet Ledger</button>
          </div>

          <div className="p-0">
              {activeTab === 'ASSIGNMENTS' && (
                  <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold">
                          <tr><th className="px-6 py-3">Ref No</th><th className="px-6 py-3">Destination</th><th className="px-6 py-3">Travel Date</th><th className="px-6 py-3">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {assignments.map(q => (
                              <tr key={q.id} className="hover:bg-slate-50 transition">
                                  <td className="px-6 py-3 font-mono text-brand-600">{q.uniqueRefNo}</td>
                                  <td className="px-6 py-3 text-slate-800">{q.destination}</td>
                                  <td className="px-6 py-3 text-slate-500">{q.travelDate}</td>
                                  <td className="px-6 py-3">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${q.operatorStatus === 'ACCEPTED' ? 'bg-green-100 text-green-700' : q.operatorStatus === 'DECLINED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                          {q.operatorStatus || 'ASSIGNED'}
                                      </span>
                                  </td>
                              </tr>
                          ))}
                          {assignments.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">No assignments found.</td></tr>}
                      </tbody>
                  </table>
              )}

              {activeTab === 'BOOKINGS' && (
                  <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold">
                          <tr><th className="px-6 py-3">Ref No</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Travel Date</th><th className="px-6 py-3 text-right">Net Cost</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Action</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {bookings.map(b => (
                              <tr key={b.id} className="hover:bg-slate-50 transition">
                                  <td className="px-6 py-3 font-mono text-brand-600">{b.uniqueRefNo}</td>
                                  <td className="px-6 py-3"><span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-600">{b.type}</span></td>
                                  <td className="px-6 py-3 text-slate-500">{new Date(b.travelDate).toLocaleDateString()}</td>
                                  <td className="px-6 py-3 text-right font-mono font-bold text-slate-900">{b.currency} {(b.netCost || 0).toLocaleString()}</td>
                                  <td className="px-6 py-3">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${b.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                          {b.status.replace('_', ' ')}
                                      </span>
                                  </td>
                                  <td className="px-6 py-3 text-right"><button onClick={() => navigate(`/booking/${b.id}`)} className="p-1.5 text-slate-400 hover:text-brand-600"><Eye size={16} /></button></td>
                              </tr>
                          ))}
                          {bookings.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-400">No direct bookings found.</td></tr>}
                      </tbody>
                  </table>
              )}

              {activeTab === 'WALLET' && (
                  <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold">
                          <tr><th className="px-6 py-3">Date</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Description</th><th className="px-6 py-3 text-right">Amount</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {walletLogs.map(log => (
                              <tr key={log.id} className="hover:bg-slate-50 transition">
                                  <td className="px-6 py-3 text-slate-500 text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                                  <td className="px-6 py-3">
                                      <span className={`flex items-center gap-1 text-[10px] font-black ${log.action === 'WALLET_TOPUP' ? 'text-green-600' : 'text-red-600'}`}>
                                          {log.action === 'WALLET_TOPUP' ? 'CREDIT' : 'DEBIT'}
                                      </span>
                                  </td>
                                   <td className="px-6 py-3 text-slate-600 text-xs max-w-xs">
                                       <div className="font-semibold truncate" title={log.description}>{log.description}</div>
                                       {log.newValue?.note && <div className="text-[10px] text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded-sm mt-1 inline-block border border-brand-100">Note: {log.newValue.note}</div>}
                                       <div className="text-[9px] text-slate-400 mt-0.5">By: {log.performedByName}</div>
                                   </td>
                                  <td className={`px-6 py-3 text-right font-mono font-bold ${log.action === 'WALLET_TOPUP' ? 'text-green-600' : 'text-slate-900'}`}>
                                      {log.action === 'WALLET_TOPUP' ? '+' : '-'} {Math.abs(log.newValue?.amount || 0).toLocaleString()}
                                  </td>
                              </tr>
                          ))}
                          {walletLogs.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">No wallet interactions found.</td></tr>}
                      </tbody>
                  </table>
              )}
          </div>
      </div>
    </div>
  );
};
