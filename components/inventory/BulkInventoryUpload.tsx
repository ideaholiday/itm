
import React, { useState, useRef } from 'react';
import { Upload, X, FileSpreadsheet, AlertTriangle, CheckCircle, Loader2, Download } from 'lucide-react';
import { Destination } from '../../types';
import { inventoryService } from '../../services/inventoryService';
import { useAuth } from '../../context/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  destinations: Destination[];
  onSuccess: () => void;
  defaultType?: 'HOTEL' | 'ACTIVITY' | 'TRANSFER' | 'PACKAGE';
}

export const BulkInventoryUpload: React.FC<Props> = ({ isOpen, onClose, destinations, onSuccess, defaultType = 'HOTEL' }) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'UPLOAD' | 'REVIEW'>('UPLOAD');

  if (!isOpen || !user) return null;

  const downloadTemplate = () => {
      const headers = ['Type', 'Name', 'City', 'Net_Cost', 'Category_or_Vehicle', 'Description'];
      const sample = [
          `HOTEL,Grand Hotel,Dubai,5000,4 Star,Near Downtown`,
          `ACTIVITY,Desert Safari,Dubai,2500,Adventure,Evening BBQ included`,
          `TRANSFER,Airport Transfer,Dubai,1500,Sedan,Max 3 Pax`
      ];
      
      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...sample].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "inventory_template.csv");
      document.body.appendChild(link);
      link.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
          const text = evt.target?.result as string;
          if (!text) return;
          processCSV(text);
      };
      reader.readAsText(file);
  };

  const processCSV = (csvText: string) => {
      const lines = csvText.split('\n').map(l => l.trim()).filter(l => l);
      if (lines.length < 2) {
          setErrors(["CSV file is empty or missing headers."]);
          return;
      }

      // Headers assumed: Type, Name, City, Cost, Category, Description
      // We index by position to be forgiving of header names
      const data: any[] = [];
      const errs: string[] = [];

      // Valid types
      const validTypes = ['HOTEL', 'ACTIVITY', 'TRANSFER', 'PACKAGE'];

      for (let i = 1; i < lines.length; i++) {
          // Simple split by comma, ignoring commas inside quotes would require a library
          // For simple bulk upload, standard CSV rules apply
          const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
          
          if (cols.length < 4) continue; // Skip malformed lines

          const type = cols[0].toUpperCase();
          const name = cols[1];
          const cityName = cols[2];
          const cost = Number(cols[3]);
          const meta = cols[4] || ''; // Category or Vehicle
          const desc = cols[5] || '';

          // Validation
          if (!validTypes.includes(type)) {
              errs.push(`Row ${i + 1}: Invalid Type '${type}'. Use HOTEL, ACTIVITY, TRANSFER.`);
              continue;
          }
          if (isNaN(cost) || cost < 0) {
              errs.push(`Row ${i + 1}: Invalid Cost '${cols[3]}'.`);
              continue;
          }

          // Map City Name to ID
          const dest = destinations.find(d => 
              d.city.toLowerCase() === cityName.toLowerCase() || 
              d.country.toLowerCase() === cityName.toLowerCase()
          );

          if (!dest) {
              errs.push(`Row ${i + 1}: Unknown City '${cityName}'. Check spelling.`);
              continue;
          }

          // Construct Object
          const item: any = {
              type: type as any,
              name,
              destinationId: dest.id,
              costPrice: cost,
              currency: 'INR', // Forced to INR
              description: desc,
              // Map meta based on type
              category: type === 'HOTEL' ? meta : undefined,
              vehicleType: type === 'TRANSFER' ? meta : undefined,
              activityType: type === 'ACTIVITY' ? meta : undefined,
              status: 'PENDING_APPROVAL'
          };
          
          data.push(item);
      }

      setParsedData(data);
      setErrors(errs);
      setStep('REVIEW');
  };

  const handleConfirmUpload = async () => {
      if (parsedData.length === 0) return;
      setIsProcessing(true);
      try {
          const count = await inventoryService.batchCreateItems(parsedData, user);
          alert(`Successfully uploaded ${count} items. They are now pending approval.`);
          onSuccess();
          onClose();
      } catch (e) {
          console.error(e);
          alert("Upload failed.");
      } finally {
          setIsProcessing(false);
      }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[85vh]">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
                <div>
                    <h3 className="font-bold text-xl text-slate-900 flex items-center gap-2">
                        <FileSpreadsheet className="text-green-600" /> Bulk Inventory Upload
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Upload multiple items via CSV/Excel.</p>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-8">
                
                {step === 'UPLOAD' && (
                    <div className="flex flex-col items-center justify-center h-full space-y-6">
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full max-w-lg border-2 border-dashed border-slate-300 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-brand-500 hover:bg-brand-50 transition group"
                        >
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-white group-hover:shadow-md transition">
                                <Upload size={32} className="text-slate-400 group-hover:text-brand-600" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-700 group-hover:text-brand-700">Click to Upload CSV</h4>
                            <p className="text-sm text-slate-500 mt-2">or drag and drop file here</p>
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                accept=".csv" 
                                className="hidden" 
                                onChange={handleFileUpload}
                            />
                        </div>

                        <button 
                            onClick={downloadTemplate}
                            className="flex items-center gap-2 text-sm font-bold text-brand-600 hover:underline"
                        >
                            <Download size={16} /> Download Sample Template
                        </button>
                    </div>
                )}

                {step === 'REVIEW' && (
                    <div className="space-y-6">
                        {/* Summary */}
                        <div className="flex gap-4">
                            <div className="flex-1 bg-green-50 border border-green-100 p-4 rounded-xl">
                                <p className="text-xs font-bold text-green-700 uppercase">Valid Items</p>
                                <p className="text-2xl font-bold text-green-800">{parsedData.length}</p>
                            </div>
                            <div className="flex-1 bg-red-50 border border-red-100 p-4 rounded-xl">
                                <p className="text-xs font-bold text-red-700 uppercase">Errors</p>
                                <p className="text-2xl font-bold text-red-800">{errors.length}</p>
                            </div>
                        </div>

                        {/* Error Log */}
                        {errors.length > 0 && (
                            <div className="bg-red-50 border border-red-100 rounded-xl p-4 max-h-32 overflow-y-auto">
                                <h4 className="text-sm font-bold text-red-800 mb-2 flex items-center gap-2">
                                    <AlertTriangle size={14} /> Issues Found
                                </h4>
                                <ul className="list-disc pl-5 text-xs text-red-700 space-y-1">
                                    {errors.map((e, i) => <li key={i}>{e}</li>)}
                                </ul>
                            </div>
                        )}

                        {/* Preview Table */}
                        {parsedData.length > 0 && (
                            <div className="border border-slate-200 rounded-xl overflow-hidden">
                                <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                                    Preview (First 5 Items)
                                </div>
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-white text-slate-500 border-b border-slate-100 text-xs">
                                        <tr>
                                            <th className="px-4 py-2">Type</th>
                                            <th className="px-4 py-2">Name</th>
                                            <th className="px-4 py-2">City</th>
                                            <th className="px-4 py-2">Cost</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {parsedData.slice(0, 5).map((row, i) => {
                                            const city = destinations.find(d => d.id === row.destinationId)?.city;
                                            return (
                                                <tr key={i}>
                                                    <td className="px-4 py-2 text-xs font-bold">{row.type}</td>
                                                    <td className="px-4 py-2">{row.name}</td>
                                                    <td className="px-4 py-2 text-slate-500">{city}</td>
                                                    <td className="px-4 py-2 font-mono">{row.costPrice}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                {parsedData.length > 5 && (
                                    <div className="p-2 text-center text-xs text-slate-400 bg-slate-50">
                                        + {parsedData.length - 5} more items...
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-4">
                            <button 
                                onClick={() => { setParsedData([]); setErrors([]); setStep('UPLOAD'); }}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium border border-slate-200"
                            >
                                Cancel & Re-upload
                            </button>
                            <button 
                                onClick={handleConfirmUpload}
                                disabled={parsedData.length === 0 || isProcessing}
                                className="px-6 py-2 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 shadow-lg disabled:opacity-50 flex items-center gap-2"
                            >
                                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                Confirm Upload
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};
