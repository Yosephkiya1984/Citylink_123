import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Car, Plus, Search, LogOut, ChevronRight, 
  DollarSign, Clock, Users, X, CheckCircle2
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';

const VehicleDealerDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'inventory' | 'leads' | 'add'>('inventory');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Vehicle Form State
  const [newVehicle, setNewVehicle] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    price: 0,
    mileage: 0,
    condition: 'Used'
  });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
  }, [profile?.id, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'inventory') {
        const res = await api.getMerchantVehicles(profile?.id || '');
        setVehicles(res || []);
      } else if (activeTab === 'leads') {
        const res = await api.getVehicleLeads(profile?.id || '');
        setLeads(res || []);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVehicle = async () => {
    try {
      await api.addVehicle({
        merchantId: profile?.id,
        ...newVehicle
      });
      setActiveTab('inventory');
      fetchData();
      setNewVehicle({
        make: '',
        model: '',
        year: new Date().getFullYear(),
        price: 0,
        mileage: 0,
        condition: 'Used'
      });
    } catch (e) {
      alert('Failed to add vehicle');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Vehicle Dealer Manager</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Manage your inventory & leads</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-500/20">
              <Car size={28} />
            </div>
            <button 
              onClick={async () => {
                await api.logout();
                setProfile(null);
                setView('onboarding');
              }}
              className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-500/20 transition-colors border border-red-500/20"
              title="Logout"
            >
              <LogOut size={24} />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto p-6 pb-0">
        <div className="flex gap-2 overflow-x-auto no-scrollbar bg-[#0a0a0a] p-2 rounded-3xl border border-white/5">
          {(['inventory', 'leads', 'add'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-10 py-4 rounded-2xl font-black uppercase italic tracking-tighter whitespace-nowrap transition-all relative ${
                activeTab === tab ? 'text-white' : 'text-slate-500 hover:text-white'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-emerald-500/10 rounded-2xl border border-emerald-500/20"
                />
              )}
              <span className="relative z-10">{tab}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'inventory' && (
            <motion.div 
              key="inventory"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {vehicles.map((vehicle) => (
                <motion.div 
                  key={vehicle.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex justify-between items-start mb-10">
                    <div>
                      <h3 className="text-3xl font-black italic tracking-tighter">{vehicle.year} {vehicle.make} {vehicle.model}</h3>
                      <p className="text-xs text-emerald-500 uppercase tracking-widest mt-2 font-black">{vehicle.condition}</p>
                    </div>
                    <div className="w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center text-slate-400 border border-white/5">
                      <Car size={32} />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6 bg-slate-900 p-8 rounded-3xl">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Price</p>
                      <p className="font-mono text-2xl font-bold mt-2">ETB {vehicle.price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Mileage</p>
                      <p className="font-mono text-2xl font-bold mt-2">{vehicle.mileage.toLocaleString()} km</p>
                    </div>
                  </div>
                </motion.div>
              ))}
              {vehicles.length === 0 && !loading && (
                <div className="col-span-full text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Car size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No vehicles in inventory.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'leads' && (
            <motion.div 
              key="leads"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {leads.map((lead) => (
                <motion.div 
                  key={lead.id} 
                  whileHover={{ scale: 1.005 }}
                  className="p-8 bg-[#0a0a0a] rounded-3xl flex items-center justify-between border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center font-black text-2xl text-slate-500 border border-white/5">
                      {lead.userName?.charAt(0) || 'L'}
                    </div>
                    <div>
                      <p className="font-black text-2xl tracking-tight">{lead.userName || 'Lead'}</p>
                      <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mt-1">Vehicle: <span className="text-white">{lead.vehicleName}</span></p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-500">
                      {lead.status}
                    </span>
                    <p className="text-sm text-slate-500 mt-2 font-mono">{new Date(lead.createdAt).toLocaleDateString()}</p>
                  </div>
                </motion.div>
              ))}
              {leads.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Users size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No leads yet.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'add' && (
            <motion.div 
              key="add"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto bg-[#0a0a0a] p-12 rounded-3xl border border-white/5 space-y-10"
            >
              <div className="text-center">
                <h2 className="text-4xl font-black uppercase italic tracking-tighter">Add New Vehicle</h2>
                <p className="text-slate-500 mt-3 uppercase tracking-widest font-bold text-sm">Add a vehicle to your inventory</p>
              </div>

              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Make</label>
                    <input 
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                      placeholder="e.g. Toyota"
                      value={newVehicle.make}
                      onChange={(e) => setNewVehicle({...newVehicle, make: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Model</label>
                    <input 
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                      placeholder="e.g. Corolla"
                      value={newVehicle.model}
                      onChange={(e) => setNewVehicle({...newVehicle, model: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-8">
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Year</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newVehicle.year}
                      onChange={(e) => setNewVehicle({...newVehicle, year: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Price (ETB)</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newVehicle.price}
                      onChange={(e) => setNewVehicle({...newVehicle, price: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Mileage</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newVehicle.mileage}
                      onChange={(e) => setNewVehicle({...newVehicle, mileage: parseInt(e.target.value)})}
                    />
                  </div>
                </div>

                <button 
                  onClick={handleAddVehicle}
                  className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
                >
                  Add Vehicle to Inventory
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default VehicleDealerDashboard;
