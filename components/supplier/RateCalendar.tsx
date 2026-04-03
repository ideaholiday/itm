
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Ban, DollarSign, BedDouble, Save, Loader2, Calendar, Filter } from 'lucide-react';
import { adminService } from '../../services/adminService'; // Assume this proxies to our new endpoint

interface DailyRate {
  date: string;
  price: number;
  allotment: number;
  booked: number;
  available: number;
  isStopSell: boolean;
}

interface Props {
  hotelId: string;
  roomTypeId: string;
  roomName: string;
  currency: string;
  onSave?: () => void;
}

export const RateCalendar: React.FC<Props> = ({ hotelId, roomTypeId, roomName, currency, onSave }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [gridData, setGridData] = useState<Record<string, DailyRate>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Helper to get days in month
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const fetchGrid = async () => {
      setIsLoading(true);
      const start = new Date(year, month, 1).toISOString().split('T')[0];
      const end = new Date(year, month, daysInMonth).toISOString().split('T')[0];
      
      try {
          // In real app: const response = await api.get(`/supplier/hotels/${hotelId}/grid?start=${start}&end=${end}`);
          // Mocking response structure based on the PHP controller above
          const mockData: Record<string, DailyRate> = {};
          for (let i = 1; i <= daysInMonth; i++) {
            const d = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            // Simulate random data
            mockData[d] = {
                date: d,
                price: 5000 + (Math.random() > 0.5 ? 500 : 0),
                allotment: 10,
                booked: Math.floor(Math.random() * 5),
                available: 10 - Math.floor(Math.random() * 5),
                isStopSell: Math.random() > 0.9 // 10% chance closed
            };
          }
          setGridData(mockData);
      } catch (e) {
          console.error("Failed to fetch grid", e);
      } finally {
          setIsLoading(false);
      }
  };

  useEffect(() => {
    fetchGrid();
  }, [currentDate, roomTypeId]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // --- BULK UPDATE LOGIC ---
  const [bulkForm, setBulkForm] = useState({
      price: '',
      allotment: '',
      stopSell: 'NO_CHANGE'
  });

  const handleBulkSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      // Call Laravel Bulk Endpoint
      // await api.post(`/supplier/hotels/${hotelId}/bulk-update`, { ... });
      
      alert("Bulk update applied! (Simulated)");
      setShowBulkModal(false);
      fetchGrid(); // Refresh
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-lg p-1">
                <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded"><ChevronLeft size={18}/></button>
                <span className="w-32 text-center font-bold text-sm text-slate-700">{monthName}</span>
                <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded"><ChevronRight size={18}/></button>
            </div>
            <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Room Type</p>
                <p className="font-bold text-slate-900 text-sm">{roomName}</p>
            </div>
        </div>
        
        <div className="flex items-center gap-3">
             <div className="flex items-center gap-2 text-xs text-slate-500 mr-2">
                 <span className="flex items-center gap-1"><div className="w-2 h-2 bg-red-500 rounded-full"></div> Sold Out / Closed</span>
                 <span className="flex items-center gap-1"><div className="w-2 h-2 bg-green-500 rounded-full"></div> Available</span>
             </div>
             <button 
                onClick={() => setShowBulkModal(true)}
                className="flex items-center gap-2 bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-slate-700 transition"
            >
                <Filter size={14}/> Bulk Update
            </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 overflow-auto bg-slate-50">
          <div className="min-w-[800px] grid grid-cols-7 gap-px border border-slate-200 bg-slate-200">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                  <div key={d} className="p-2 text-center text-xs font-bold text-slate-500 uppercase bg-slate-100">
                      {d}
                  </div>
              ))}
              
              {/* Padding for start of month */}
              {Array.from({ length: new Date(year, month, 1).getDay() }).map((_, i) => (
                  <div key={`pad-${i}`} className="bg-white h-32 opacity-50"></div>
              ))}

              {/* Days */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const data = gridData[dateStr] || { price: 0, allotment: 0, booked: 0, available: 0, isStopSell: false };
                  
                  const isSoldOut = data.available <= 0 && !data.isStopSell;
                  const isClosed = data.isStopSell;

                  return (
                      <div 
                        key={dateStr} 
                        className={`bg-white p-2 h-36 flex flex-col relative group transition-colors hover:bg-blue-50 ${isClosed ? 'bg-red-50/50' : ''}`}
                      >
                          <div className="flex justify-between items-start mb-2">
                              <span className={`text-sm font-bold ${isClosed ? 'text-red-500' : 'text-slate-700'}`}>{dayNum}</span>
                              <div className="flex gap-1">
                                  {isClosed && <span className="text-[9px] bg-red-100 text-red-700 px-1 rounded font-bold">STOP</span>}
                                  {isSoldOut && <span className="text-[9px] bg-orange-100 text-orange-700 px-1 rounded font-bold">FULL</span>}
                              </div>
                          </div>

                          <div className="space-y-1.5 mt-auto">
                              {/* Price Input */}
                              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded px-1.5 py-1 focus-within:ring-1 ring-brand-500">
                                  <DollarSign size={10} className="text-slate-400"/>
                                  <input 
                                    type="number" 
                                    className="w-full text-xs font-bold text-slate-800 outline-none bg-transparent"
                                    defaultValue={data.price}
                                  />
                              </div>

                              {/* Inventory Status */}
                              <div className="flex justify-between items-center text-[10px] text-slate-500 bg-slate-50 px-1.5 py-1 rounded">
                                  <div className="flex items-center gap-1" title="Allotment">
                                      <BedDouble size={10} /> {data.allotment}
                                  </div>
                                  <span className="text-slate-300">|</span>
                                  <div className={`font-bold ${data.available > 0 ? 'text-green-600' : 'text-red-500'}`} title="Available to Sell">
                                      {data.available} Left
                                  </div>
                              </div>
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>

      {/* Bulk Update Modal */}
      {showBulkModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Bulk Update Inventory</h3>
                  <form onSubmit={handleBulkSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">From Date</label>
                              <input type="date" required className="w-full border p-2 rounded text-sm" />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">To Date</label>
                              <input type="date" required className="w-full border p-2 rounded text-sm" />
                          </div>
                      </div>
                      
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                          <p className="text-xs text-slate-400 mb-2">Apply to days:</p>
                          <div className="flex gap-2 justify-between">
                              {['M','T','W','T','F','S','S'].map((d,i) => (
                                  <label key={i} className="flex flex-col items-center gap-1 cursor-pointer">
                                      <input type="checkbox" defaultChecked className="w-3 h-3" />
                                      <span className="text-[10px] font-bold text-slate-600">{d}</span>
                                  </label>
                              ))}
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">New Price</label>
                              <input type="number" placeholder="No Change" className="w-full border p-2 rounded text-sm" />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Inventory</label>
                              <input type="number" placeholder="No Change" className="w-full border p-2 rounded text-sm" />
                          </div>
                      </div>

                      <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Status</label>
                           <select className="w-full border p-2 rounded text-sm bg-white">
                               <option value="NO_CHANGE">No Change</option>
                               <option value="OPEN">Open for Sale</option>
                               <option value="STOP">Stop Sell (Close)</option>
                           </select>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                          <button type="button" onClick={() => setShowBulkModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded">Cancel</button>
                          <button type="submit" className="px-4 py-2 text-sm bg-brand-600 text-white font-bold rounded hover:bg-brand-700">Apply Update</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
