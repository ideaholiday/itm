
import React, { useState, useEffect, useMemo } from 'react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { UserRole, Vehicle } from '../../types';
import { Edit2, Trash2, Plus, X, Car, Search, DollarSign, Check, Loader2, Users, Briefcase, Ruler } from 'lucide-react';

export const Vehicles: React.FC = () => {
  const { user } = useAuth();
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState<Partial<Vehicle>>({});

  const canEdit = user?.role === UserRole.ADMIN || user?.role === UserRole.STAFF;

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    setIsLoading(true);
    try {
      const data = await adminService.getVehicles();
      setAllVehicles(data || []);
    } catch (error) {
      console.error("Failed to load vehicles", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (vehicle?: Vehicle) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setFormData({ ...vehicle });
    } else {
      setEditingVehicle(null);
      setFormData({
        name: '',
        paxCapacity: 4,
        luggageCapacity: 2,
        chargePerKm: 12,
        minKmPerDay: 250,
        driverAllowance: 300,
        nightCharges: 200,
        extraKmCharge: 12,
        isActive: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      alert("Vehicle Name is required");
      return;
    }

    setIsSaving(true);
    try {
      await adminService.saveVehicle({
        id: editingVehicle?.id || '',
        name: formData.name,
        paxCapacity: Number(formData.paxCapacity) || 0,
        luggageCapacity: Number(formData.luggageCapacity) || 0,
        chargePerKm: Number(formData.chargePerKm) || 0,
        minKmPerDay: Number(formData.minKmPerDay) || 250,
        driverAllowance: Number(formData.driverAllowance) || 0,
        nightCharges: Number(formData.nightCharges) || 0,
        extraKmCharge: Number(formData.extraKmCharge) || 0,
        isActive: formData.isActive !== false
      } as Vehicle);

      await refreshData();
      setIsModalOpen(false);
    } catch (error: any) {
      console.error("Failed to save vehicle", error);
      alert(`Error saving vehicle: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this vehicle?')) {
      try {
        await adminService.deleteVehicle(id);
        await refreshData();
      } catch (error) {
        alert("Failed to delete vehicle");
      }
    }
  };

  const filteredVehicles = useMemo(() => {
    return allVehicles.filter(v => 
      (v.name || '').toLowerCase().includes(search.toLowerCase())
    );
  }, [allVehicles, search]);

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Vehicle Management</h1>
          <p className="text-slate-500 mt-1">Manage fleet options, capacities, and pricing for domestic tours.</p>
        </div>
        {canEdit && (
          <button onClick={() => handleOpenModal()} className="bg-brand-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-brand-700 transition shadow-lg shadow-brand-200 font-medium">
            <Plus size={20} /> Add Vehicle
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search vehicles..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Loader2 size={32} className="animate-spin mb-2 text-brand-600" />
            <p>Loading vehicles...</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Vehicle Name</th>
                <th className="px-6 py-4">Capacity</th>
                <th className="px-6 py-4">Charges (per KM)</th>
                <th className="px-6 py-4">Allowances</th>
                <th className="px-6 py-4">Status</th>
                {canEdit && <th className="px-6 py-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                        <Car size={20} />
                      </div>
                      <span className="font-bold text-slate-900">{vehicle.name || 'Unnamed Vehicle'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Users size={14} /> {vehicle.paxCapacity} Pax
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Briefcase size={14} /> {vehicle.luggageCapacity} Bags
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-mono font-medium text-slate-900">
                      ₹{vehicle.chargePerKm}/km
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold mt-1">
                      Min {vehicle.minKmPerDay}km/day
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs space-y-1">
                      <p className="text-slate-600">Driver: ₹{vehicle.driverAllowance}/day</p>
                      <p className="text-slate-600">Night: ₹{vehicle.nightCharges}/night</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${vehicle.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {vehicle.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleOpenModal(vehicle)} className="p-2 text-slate-400 hover:text-brand-600 transition">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(vehicle.id)} className="p-2 text-slate-400 hover:text-red-600 transition">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-xl font-bold text-slate-900">{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition"><X size={24}/></button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-slate-700 mb-1">Vehicle Name *</label>
                  <input required type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" placeholder="e.g. Toyota Innova Crysta" />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Pax Capacity</label>
                  <input type="number" value={formData.paxCapacity || ''} onChange={e => setFormData({...formData, paxCapacity: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Luggage Capacity</label>
                  <input type="number" value={formData.luggageCapacity || ''} onChange={e => setFormData({...formData, luggageCapacity: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Charge per KM (₹)</label>
                  <input type="number" value={formData.chargePerKm || ''} onChange={e => setFormData({...formData, chargePerKm: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Min KM per Day</label>
                  <input type="number" value={formData.minKmPerDay || ''} onChange={e => setFormData({...formData, minKmPerDay: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Driver Allowance (₹/day)</label>
                  <input type="number" value={formData.driverAllowance || ''} onChange={e => setFormData({...formData, driverAllowance: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Night Charges (₹/night)</label>
                  <input type="number" value={formData.nightCharges || ''} onChange={e => setFormData({...formData, nightCharges: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Extra KM Charge (₹)</label>
                  <input type="number" value={formData.extraKmCharge || ''} onChange={e => setFormData({...formData, extraKmCharge: Number(e.target.value)})} className="w-full border border-slate-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.isActive !== false} onChange={e => setFormData({...formData, isActive: e.target.checked})} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                    <span className="text-sm font-medium text-slate-700">Active</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition">Cancel</button>
                <button type="submit" disabled={isSaving} className="px-6 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 font-bold shadow-lg disabled:opacity-50 flex items-center gap-2">
                  {isSaving && <Loader2 size={18} className="animate-spin" />}
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
