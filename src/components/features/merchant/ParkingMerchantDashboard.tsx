import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, Plus, Car, DollarSign, BarChart3, Settings, LogOut, 
  Trash2, Edit2, X, CheckCircle2, Clock, Users
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';

const ParkingMerchantDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'overview' | 'lots' | 'sessions'>('overview');
  const [lots, setLots] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [showAddLot, setShowAddLot] = useState(false);
  const [newLot, setNewLot] = useState({
    name: '',
    location_lat: 9.0,
    location_lng: 38.7,
    total_spots: 10,
    base_rate: 20
  });

  useEffect(() => {
    if (profile?.id) {
      fetchLots();
      fetchSessions();
    }
  }, [profile?.id]);

  const fetchLots = async () => {
    try {
      const res = await api.getMerchantParkingLots(profile?.id || '');
      setLots(res || []);
    } catch (e) { console.error(e); }
  };

  const fetchSessions = async () => {
    try {
      const res = await api.getMerchantParkingSessions(profile?.id || '');
      setSessions(res || []);
    } catch (e) { console.error(e); }
  };

  const handleCreateLot = async () => {
    try {
      await api.createParkingLot({
        merchant_id: profile?.id,
        ...newLot
      });
      setShowAddLot(false);
      fetchLots();
    } catch (e) {
      alert('Failed to create parking lot');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Parking Manager</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Manage your lots & sessions</p>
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
          {(['overview', 'lots', 'sessions'] as const).map(tab => (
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
          {activeTab === 'overview' && (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <motion.div 
                  whileHover={{ y: -5 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5"
                >
                  <p className="text-slate-500 text-xs uppercase font-black tracking-widest">Total Lots</p>
                  <p className="text-6xl font-black mt-3 italic tracking-tighter">{lots.length}</p>
                </motion.div>
                <motion.div 
                  whileHover={{ y: -5 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5"
                >
                  <p className="text-slate-500 text-xs uppercase font-black tracking-widest">Active Sessions</p>
                  <p className="text-6xl font-black mt-3 italic tracking-tighter">{sessions.filter(s => s.status === 'ACTIVE').length}</p>
                </motion.div>
              </div>

              <h3 className="font-black text-3xl uppercase italic tracking-tighter">Recent Activity</h3>
              <div className="space-y-4">
                {sessions.slice(0, 5).map(session => (
                  <motion.div 
                    key={session.id} 
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-black text-xl tracking-tight">{session.spotName || 'Parking Spot'}</p>
                      <p className="text-xs text-slate-500 mt-2 font-mono">{new Date(session.startTime).toLocaleString()}</p>
                    </div>
                    <div className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                      session.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                    }`}>
                      {session.status}
                    </div>
                  </motion.div>
                ))}
                {sessions.length === 0 && (
                  <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <Car size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-xl font-black uppercase italic tracking-tighter">No recent activity.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'lots' && (
            <motion.div 
              key="lots"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <button 
                onClick={() => setShowAddLot(true)}
                className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
              >
                Add Parking Lot
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {lots.map(lot => (
                  <motion.div 
                    key={lot.id} 
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 space-y-8"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-black text-3xl tracking-tight">{lot.name}</h3>
                        <p className="text-slate-500 text-sm flex items-center gap-2 mt-3 font-mono">
                          <MapPin size={16} /> {(lot.location_lat || 0).toFixed(4)}, {(lot.location_lng || 0).toFixed(4)}
                        </p>
                      </div>
                      <div className="bg-white/5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest border border-white/5">
                        {lot.total_spots} Spots
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-emerald-500 font-black text-2xl pt-6 border-t border-white/5">
                      <DollarSign size={24} /> {lot.base_rate} ETB / hr
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'sessions' && (
            <motion.div 
              key="sessions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <h3 className="font-black text-3xl uppercase italic tracking-tighter mb-8">All Parking Sessions</h3>
              <div className="space-y-6">
                {sessions.map(session => (
                  <motion.div 
                    key={session.id} 
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 space-y-8"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-black text-3xl tracking-tight">{session.spotName || 'Parking Spot'}</p>
                        <p className="text-sm text-slate-500 flex items-center gap-3 mt-3 font-mono">
                          <Car size={20} /> User ID: {session.userId.substring(0, 8)}...
                        </p>
                      </div>
                      <div className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        session.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                      }`}>
                        {session.status}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/5">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Start Time</p>
                        <p className="text-sm mt-2 font-mono">{new Date(session.startTime).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">End Time</p>
                        <p className="text-sm mt-2 font-mono">{session.endTime ? new Date(session.endTime).toLocaleString() : 'Ongoing'}</p>
                      </div>
                    </div>
                    
                    {session.totalCost && (
                      <div className="flex items-center gap-3 text-emerald-500 font-black text-2xl pt-8 border-t border-white/5">
                        <DollarSign size={24} /> Total: {session.totalCost} ETB
                      </div>
                    )}
                  </motion.div>
                ))}
                {sessions.length === 0 && (
                  <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <Car size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-xl font-black uppercase italic tracking-tighter">No parking sessions found.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Lot Modal */}
      {showAddLot && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl flex items-center justify-center z-50 p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0a0a0a] w-full max-w-lg rounded-3xl p-10 space-y-8 border border-white/10"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-3xl uppercase italic tracking-tighter">Add Parking Lot</h3>
              <button onClick={() => setShowAddLot(false)} className="text-slate-500 hover:text-white transition-colors"><X size={32} /></button>
            </div>
            
            <div className="space-y-6">
              <input 
                placeholder="Lot Name (e.g. Bole Plaza Parking)"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors text-lg font-bold"
                value={newLot.name}
                onChange={(e) => setNewLot({...newLot, name: e.target.value})}
              />
              <div className="grid grid-cols-2 gap-6">
                <input 
                  type="number"
                  placeholder="Lat"
                  className="bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors text-lg font-mono font-bold"
                  value={newLot.location_lat}
                  onChange={(e) => setNewLot({...newLot, location_lat: parseFloat(e.target.value)})}
                />
                <input 
                  type="number"
                  placeholder="Lng"
                  className="bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors text-lg font-mono font-bold"
                  value={newLot.location_lng}
                  onChange={(e) => setNewLot({...newLot, location_lng: parseFloat(e.target.value)})}
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <input 
                  type="number"
                  placeholder="Total Spots"
                  className="bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors text-lg font-mono font-bold"
                  value={newLot.total_spots}
                  onChange={(e) => setNewLot({...newLot, total_spots: parseInt(e.target.value)})}
                />
                <input 
                  type="number"
                  placeholder="Price/Hr (ETB)"
                  className="bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors text-lg font-mono font-bold"
                  value={newLot.base_rate}
                  onChange={(e) => setNewLot({...newLot, base_rate: parseFloat(e.target.value)})}
                />
              </div>
            </div>

            <button 
              onClick={handleCreateLot}
              className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
            >
              Create Lot
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ParkingMerchantDashboard;
