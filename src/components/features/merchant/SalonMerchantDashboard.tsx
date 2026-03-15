import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Scissors, Plus, Calendar, Clock, Users, 
  X, CheckCircle2, LogOut, Sparkles, Star
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';

const SalonMerchantDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'services' | 'bookings' | 'add'>('services');
  const [services, setServices] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Service Form State
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    price: 0,
    duration: 30
  });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
  }, [profile?.id, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'services') {
        const res = await api.getMerchantProducts(profile?.id || '');
        setServices(res || []);
      } else if (activeTab === 'bookings') {
        const res = await api.getMerchantOrders(profile?.id || '');
        setBookings(res || []);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = async () => {
    try {
      await api.createProduct({
        merchantId: profile?.id,
        ...newService
      });
      setActiveTab('services');
      fetchData();
      setNewService({
        name: '',
        description: '',
        price: 0,
        duration: 30
      });
    } catch (e) {
      alert('Failed to add service');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Salon Manager</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Manage services & appointments</p>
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

      {/* Tabs */}
      <div className="max-w-7xl mx-auto p-6 pb-0">
        <div className="flex gap-2 overflow-x-auto no-scrollbar bg-[#0a0a0a] p-2 rounded-3xl border border-white/5">
          {(['services', 'bookings', 'add'] as const).map((tab) => (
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
          {activeTab === 'services' && (
            <motion.div 
              key="services"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {services.map((service) => (
                <motion.div 
                  key={service.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex justify-between items-start mb-10">
                    <div>
                      <h3 className="text-3xl font-black italic tracking-tighter">{service.name}</h3>
                      <p className="text-xs text-emerald-500 uppercase tracking-widest mt-2 font-black">{service.duration} mins</p>
                    </div>
                    <div className="w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center text-slate-400 border border-white/5">
                      <Sparkles size={32} />
                    </div>
                  </div>
                  
                  <p className="text-slate-400 mb-8">{service.description}</p>
                  
                  <div className="bg-slate-900 p-8 rounded-3xl">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Price</p>
                    <p className="font-mono text-2xl font-bold mt-2">ETB {service.price.toLocaleString()}</p>
                  </div>
                </motion.div>
              ))}
              {services.length === 0 && !loading && (
                <div className="col-span-full text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Scissors size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No services added.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'bookings' && (
            <motion.div 
              key="bookings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {bookings.map((booking) => (
                <motion.div 
                  key={booking.id} 
                  whileHover={{ scale: 1.005 }}
                  className="p-8 bg-[#0a0a0a] rounded-3xl flex items-center justify-between border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center font-black text-2xl text-slate-500 border border-white/5">
                      <Calendar size={24} />
                    </div>
                    <div>
                      <p className="font-black text-2xl tracking-tight">Booking #{booking.id.slice(0, 8)}</p>
                      <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mt-1">Total: <span className="text-white">ETB {booking.total}</span></p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-500">
                      {booking.status}
                    </span>
                    <p className="text-sm text-slate-500 mt-2 font-mono">{new Date(booking.createdAt).toLocaleDateString()}</p>
                  </div>
                </motion.div>
              ))}
              {bookings.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Calendar size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No bookings yet.</p>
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
                <h2 className="text-4xl font-black uppercase italic tracking-tighter">Add Service</h2>
                <p className="text-slate-500 mt-3 uppercase tracking-widest font-bold text-sm">Add a service to your salon</p>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Service Name</label>
                  <input 
                    className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                    placeholder="e.g. Haircut & Style"
                    value={newService.name}
                    onChange={(e) => setNewService({...newService, name: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Description</label>
                  <textarea 
                    className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-lg font-bold h-32"
                    placeholder="Describe the service..."
                    value={newService.description}
                    onChange={(e) => setNewService({...newService, description: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Price (ETB)</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newService.price}
                      onChange={(e) => setNewService({...newService, price: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Duration (mins)</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newService.duration}
                      onChange={(e) => setNewService({...newService, duration: parseInt(e.target.value)})}
                    />
                  </div>
                </div>

                <button 
                  onClick={handleAddService}
                  className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
                >
                  Add Service
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default SalonMerchantDashboard;
