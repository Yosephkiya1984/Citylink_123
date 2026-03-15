import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bus, MapPin, Plus, Calendar, Clock, 
  Users, DollarSign, Search, QrCode, 
  CheckCircle2, X, LogOut, Navigation, 
  ArrowRight, MoreVertical, Trash2
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';

const BusMerchantDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'routes' | 'bookings' | 'scan'>('routes');
  const [routes, setRoutes] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState('');
  const [scanStatus, setScanStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // New Route Form State
  const [newRoute, setNewRoute] = useState({
    from: '',
    to: '',
    departureTime: '',
    price: 0,
    capacity: 45,
    busNumber: ''
  });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
  }, [profile?.id, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'routes') {
        const res = await api.getMerchantBusRoutes(profile?.id || '');
        setRoutes(res || []);
      } else if (activeTab === 'bookings') {
        const res = await api.getBusBookings(profile?.id || '');
        setBookings(res || []);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoute = async () => {
    try {
      await api.createBusRoute({
        merchantId: profile?.id,
        ...newRoute
      });
      setShowAddRoute(false);
      fetchData();
      setNewRoute({
        from: '',
        to: '',
        departureTime: '',
        price: 0,
        capacity: 45,
        busNumber: ''
      });
    } catch (e) {
      alert('Failed to create route');
    }
  };

  const handleVerifyTicket = async () => {
    try {
      await api.verifyBusTicket(scanResult);
      setScanStatus('success');
      setScanResult('');
    } catch (e) {
      setScanStatus('error');
      alert('Ticket verification failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Bus Fleet Manager</h1>
            <p className="text-slate-500 text-sm mt-1">Manage routes & ticket verification</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-500/20">
              <Bus size={24} />
            </div>
            <button 
              onClick={async () => {
                await api.logout();
                setProfile(null);
                setView('onboarding');
              }}
              className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-500/20 transition-colors border border-red-500/20"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto p-6 pb-0">
        <div className="flex gap-2 overflow-x-auto no-scrollbar bg-[#0a0a0a] p-2 rounded-2xl border border-white/5">
          {(['routes', 'bookings', 'scan'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-3 rounded-xl font-bold whitespace-nowrap transition-all capitalize relative ${
                activeTab === tab ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-white/5 rounded-xl border border-white/10"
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
          {activeTab === 'routes' && (
            <motion.div 
              key="routes"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <button 
                onClick={() => setShowAddRoute(true)}
                className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
              >
                <Plus size={20} /> Add New Route
              </button>

              <div className="space-y-4">
                {routes.map((route) => (
                  <motion.div 
                    key={route.id} 
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-emerald-500 border border-white/5">
                          <Navigation size={32} />
                        </div>
                        <div>
                          <div className="flex items-center gap-3 font-bold text-2xl">
                            <span>{route.from}</span>
                            <ArrowRight size={20} className="text-slate-500" />
                            <span>{route.to}</span>
                          </div>
                          <p className="text-slate-500 text-sm mt-1">Bus: {route.busNumber}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-emerald-500">ETB {route.price}</p>
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Per Seat</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6 pt-6 border-t border-white/5">
                      <div className="flex items-center gap-3 text-slate-300 text-sm font-mono">
                        <Clock size={18} className="text-emerald-500" /> {route.departureTime}
                      </div>
                      <div className="flex items-center gap-3 text-slate-300 text-sm justify-end font-mono">
                        <Users size={18} className="text-emerald-500" /> {route.capacity} Seats
                      </div>
                    </div>
                  </motion.div>
                ))}
                {routes.length === 0 && !loading && (
                  <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <Bus size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-lg font-medium">No active routes. Create one to start selling tickets.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'bookings' && (
            <motion.div 
              key="bookings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              {bookings.map((booking) => (
                <motion.div 
                  key={booking.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 flex justify-between items-center"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center font-bold text-2xl text-slate-500 border border-white/5">
                      {booking.userName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-bold text-xl">{booking.userName || 'Passenger'}</p>
                      <p className="text-sm text-slate-500 mt-1">{booking.routeFrom} → {booking.routeTo}</p>
                      <p className="text-[10px] text-slate-600 mt-1 font-mono">Ticket: {booking.id.slice(0, 8)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                      booking.status === 'CONFIRMED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-slate-800 text-slate-500 border-white/5'
                    }`}>
                      {booking.status}
                    </span>
                    <p className="text-lg font-bold mt-3">ETB {booking.amount}</p>
                  </div>
                </motion.div>
              ))}
              {bookings.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Calendar size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-lg font-medium">No bookings yet.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'scan' && (
            <motion.div 
              key="scan"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center space-y-8 py-20 bg-[#0a0a0a] rounded-3xl border border-white/5"
            >
              <div className="w-72 h-72 bg-slate-900 rounded-3xl border-2 border-dashed border-emerald-500/30 flex items-center justify-center relative overflow-hidden">
                <QrCode size={96} className="text-emerald-500/30" />
                <div className="absolute inset-0 bg-emerald-500/5 animate-pulse" />
              </div>
              
              <div className="w-full max-w-xs space-y-4">
                <p className="text-center text-sm text-slate-400">
                  Scan passenger's ticket QR code to verify and mark as boarded.
                </p>
                <input 
                  type="text" 
                  placeholder="Ticket ID or QR Data"
                  value={scanResult}
                  onChange={(e) => setScanResult(e.target.value.trim())}
                  className="w-full bg-white/5 border border-white/5 rounded-xl p-4 text-center outline-none focus:border-emerald-500/50 transition-colors text-sm font-mono"
                />
                <button 
                  onClick={handleVerifyTicket}
                  disabled={!scanResult}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold disabled:opacity-50 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
                >
                  Verify Ticket
                </button>
              </div>

              {scanStatus === 'success' && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-500/10 text-emerald-500 p-6 rounded-2xl flex items-center gap-4 border border-emerald-500/20"
                >
                  <CheckCircle2 size={32} />
                  <div>
                    <p className="font-bold text-lg">Ticket Verified</p>
                    <p className="text-sm opacity-80">Passenger marked as boarded.</p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Route Modal */}
      {showAddRoute && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0a0a0a] w-full max-w-lg rounded-3xl p-8 space-y-6 border border-white/10"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-2xl">Add New Route</h3>
              <button onClick={() => setShowAddRoute(false)} className="text-slate-500 hover:text-white transition-colors"><X size={28} /></button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input 
                  placeholder="From (e.g. Addis)"
                  className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors"
                  value={newRoute.from}
                  onChange={(e) => setNewRoute({...newRoute, from: e.target.value})}
                />
                <input 
                  placeholder="To (e.g. Hawassa)"
                  className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors"
                  value={newRoute.to}
                  onChange={(e) => setNewRoute({...newRoute, to: e.target.value})}
                />
              </div>
              
              <input 
                placeholder="Bus Number / Plate"
                className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors"
                value={newRoute.busNumber}
                onChange={(e) => setNewRoute({...newRoute, busNumber: e.target.value})}
              />

              <div className="grid grid-cols-2 gap-4">
                <input 
                  type="time"
                  className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors text-white"
                  value={newRoute.departureTime}
                  onChange={(e) => setNewRoute({...newRoute, departureTime: e.target.value})}
                />
                <input 
                  type="number"
                  placeholder="Price (ETB)"
                  className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors"
                  value={newRoute.price || ''}
                  onChange={(e) => setNewRoute({...newRoute, price: parseFloat(e.target.value)})}
                />
              </div>

              <input 
                type="number"
                placeholder="Capacity (Seats)"
                className="w-full bg-white/5 p-4 rounded-xl border border-white/5 outline-none focus:border-emerald-500/50 transition-colors"
                value={newRoute.capacity || ''}
                onChange={(e) => setNewRoute({...newRoute, capacity: parseInt(e.target.value)})}
              />
            </div>

            <button 
              onClick={handleCreateRoute}
              className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
            >
              Create Route
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default BusMerchantDashboard;
