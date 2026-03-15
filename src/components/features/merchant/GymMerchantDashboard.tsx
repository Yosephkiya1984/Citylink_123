import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Dumbbell, Plus, Calendar, Clock, Users, 
  X, CheckCircle2, LogOut, Activity, Target
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';

const GymMerchantDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'classes' | 'memberships' | 'add'>('classes');
  const [classes, setClasses] = useState<any[]>([]);
  const [memberships, setMemberships] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Class Form State
  const [newClass, setNewClass] = useState({
    name: '',
    description: '',
    price: 0,
    duration: '60 mins'
  });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
  }, [profile?.id, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'classes') {
        const res = await api.getMerchantProducts(profile?.id || '');
        setClasses(res || []);
      } else if (activeTab === 'memberships') {
        const res = await api.getMerchantOrders(profile?.id || '');
        setMemberships(res || []);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async () => {
    try {
      await api.createProduct({
        merchantId: profile?.id,
        ...newClass
      });
      setActiveTab('classes');
      fetchData();
      setNewClass({
        name: '',
        description: '',
        price: 0,
        duration: '60 mins'
      });
    } catch (e) {
      alert('Failed to add class');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Gym Manager</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Manage classes & memberships</p>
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
          {(['classes', 'memberships', 'add'] as const).map((tab) => (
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
          {activeTab === 'classes' && (
            <motion.div 
              key="classes"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {classes.map((cls) => (
                <motion.div 
                  key={cls.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex justify-between items-start mb-10">
                    <div>
                      <h3 className="text-3xl font-black italic tracking-tighter">{cls.name}</h3>
                      <p className="text-xs text-emerald-500 uppercase tracking-widest mt-2 font-black">{cls.duration}</p>
                    </div>
                    <div className="w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center text-slate-400 border border-white/5">
                      <Target size={32} />
                    </div>
                  </div>
                  
                  <p className="text-slate-400 mb-8">{cls.description}</p>
                  
                  <div className="bg-slate-900 p-8 rounded-3xl">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Price</p>
                    <p className="font-mono text-2xl font-bold mt-2">ETB {cls.price.toLocaleString()}</p>
                  </div>
                </motion.div>
              ))}
              {classes.length === 0 && !loading && (
                <div className="col-span-full text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Dumbbell size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No classes added.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'memberships' && (
            <motion.div 
              key="memberships"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {memberships.map((membership) => (
                <motion.div 
                  key={membership.id} 
                  whileHover={{ scale: 1.005 }}
                  className="p-8 bg-[#0a0a0a] rounded-3xl flex items-center justify-between border border-white/5 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center font-black text-2xl text-slate-500 border border-white/5">
                      <Users size={24} />
                    </div>
                    <div>
                      <p className="font-black text-2xl tracking-tight">Membership #{membership.id.slice(0, 8)}</p>
                      <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mt-1">Total: <span className="text-white">ETB {membership.total}</span></p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-500">
                      {membership.status}
                    </span>
                    <p className="text-sm text-slate-500 mt-2 font-mono">{new Date(membership.createdAt).toLocaleDateString()}</p>
                  </div>
                </motion.div>
              ))}
              {memberships.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Users size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No memberships yet.</p>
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
                <h2 className="text-4xl font-black uppercase italic tracking-tighter">Add Class</h2>
                <p className="text-slate-500 mt-3 uppercase tracking-widest font-bold text-sm">Add a class to your gym</p>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Class Name</label>
                  <input 
                    className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                    placeholder="e.g. Yoga"
                    value={newClass.name}
                    onChange={(e) => setNewClass({...newClass, name: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Description</label>
                  <textarea 
                    className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-lg font-bold h-32"
                    placeholder="Describe the class..."
                    value={newClass.description}
                    onChange={(e) => setNewClass({...newClass, description: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Price (ETB)</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                      value={newClass.price}
                      onChange={(e) => setNewClass({...newClass, price: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Duration</label>
                    <input 
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                      placeholder="e.g. 60 mins"
                      value={newClass.duration}
                      onChange={(e) => setNewClass({...newClass, duration: e.target.value})}
                    />
                  </div>
                </div>

                <button 
                  onClick={handleAddClass}
                  className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
                >
                  Add Class
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default GymMerchantDashboard;
