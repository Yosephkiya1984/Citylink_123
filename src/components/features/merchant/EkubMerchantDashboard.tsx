import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { 
  Users, Calendar, Plus, ShieldCheck, CheckCircle2, 
  AlertCircle, ChevronRight, X, Coins, Award, Play,
  LogOut, Wallet, ArrowLeft, Clock, Sparkles, Trophy
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { Ekub, EkubMember, EkubRound } from '../../../types';

const EkubMerchantDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'overview' | 'my-ekubs' | 'create'>('overview');
  const [ekubs, setEkubs] = useState<Ekub[]>([]);
  const [pendingVetting, setPendingVetting] = useState<any[]>([]);
  const [selectedEkub, setSelectedEkub] = useState<Ekub | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawWinner, setDrawWinner] = useState<any>(null);
  const [eligibleMembers, setEligibleMembers] = useState<any[]>([]);
  const [currentDrawIndex, setCurrentDrawIndex] = useState(0);
  const [stats, setStats] = useState({
    totalEkubs: 0,
    totalMembers: 0,
    totalVolume: 0
  });

  // Create Ekub Form State
  const [newEkub, setNewEkub] = useState({
    name: '',
    contributionAmount: 1000,
    frequency: 'WEEKLY',
    maxMembers: 12,
    description: ''
  });

  useEffect(() => {
    if (profile?.id) {
      fetchMyEkubs();
    }
  }, [profile?.id]);

  const fetchMyEkubs = async () => {
    setLoading(true);
    try {
      const data = await api.getMerchantEkubs(profile?.id || '');
      setEkubs(data);
      
      // Calculate stats
      const totalMembers = data.reduce((acc, curr: any) => acc + (curr.memberCount || curr.member_count || 0), 0);
      const totalVolume = data.reduce((acc, curr: any) => acc + (curr.escrowBalance || curr.escrow_balance || 0), 0);
      
      setStats({
        totalEkubs: data.length,
        totalMembers,
        totalVolume
      });

      // Fetch pending vetting for all ekubs
      const vettingPromises = data.map(ekub => api.getEkubVettingQueue(ekub.id));
      const vettingResults = await Promise.all(vettingPromises);
      const allPending = vettingResults.flat().map((req: any, idx) => ({
        ...req,
        id: req.id || `pending-${idx}`,
        ekubName: data.find(e => e.id === req.ekub_id)?.name || 'Unknown Ekub'
      }));
      setPendingVetting(allPending);
    } catch (e) {
      console.error("Failed to fetch ekubs", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEkub = async () => {
    try {
      await api.createEkub({
        creator_id: profile?.id,
        name: newEkub.name,
        description: newEkub.description,
        contribution_amount: newEkub.contributionAmount,
        frequency: newEkub.frequency,
        max_members: newEkub.maxMembers
      });
      setActiveTab('my-ekubs');
      fetchMyEkubs();
      setNewEkub({
        name: '',
        contributionAmount: 1000,
        frequency: 'WEEKLY',
        maxMembers: 12,
        description: ''
      });
    } catch (e) {
      alert('Failed to create Ekub');
    }
  };

  const handleVetMember = async (ekubId: string, userId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      // In a real app, we'd use the transaction/request ID. For now, using userId as proxy if API allows, 
      // or we need to fetch the queue to get the transaction ID.
      // Assuming the API might need a specific ID, but let's try to fetch queue first to find the request.
      const queue = await api.getEkubVettingQueue(ekubId);
      const request = queue.find((r: any) => r.user_id === userId); // Adjust based on actual API response structure
      
      if (request) {
        await api.vetEkubMember(ekubId, request.id, status);
        // Refresh details
        const updated = await api.getEkubDetails(ekubId);
        setSelectedEkub(updated);
      } else {
        // Fallback if queue logic differs, might need direct endpoint
        alert("Could not find vetting request ID");
      }
    } catch (e) {
      console.error("Vetting failed", e);
      alert('Failed to update member status');
    }
  };

  const handleStartRound = async (ekubId: string) => {
    try {
      await api.startNextEkubRound(ekubId);
      const updated = await api.getEkubDetails(ekubId);
      setSelectedEkub(updated);
    } catch (e) {
      alert('Failed to start round');
    }
  };

  const handleTriggerDraw = async (ekubId: string, roundNumber: number) => {
    if (!selectedEkub) return;
    
    // Get eligible members first for the animation
    const winners = selectedEkub.rounds?.map(r => r.winnerId).filter(Boolean) || [];
    const eligible = selectedEkub.members?.filter(m => m.status === 'APPROVED' && !winners.includes(m.userId)) || [];
    
    if (eligible.length === 0) {
      alert("No eligible members for draw");
      return;
    }

    setEligibleMembers(eligible);
    setIsDrawing(true);
    setDrawWinner(null);
    setCurrentDrawIndex(0);

    try {
      // Start the backend draw
      const result = await api.triggerEkubDraw(ekubId, roundNumber);
      const winner = eligible.find(m => m.userId === result.winner_id);
      
      // Animation logic
      let speed = 50;
      let count = 0;
      const maxCount = 40 + Math.floor(Math.random() * 20);
      
      const animate = () => {
        setCurrentDrawIndex(prev => (prev + 1) % eligible.length);
        count++;
        
        if (count < maxCount) {
          if (count > maxCount - 10) speed += 50;
          setTimeout(animate, speed);
        } else {
          // Land on the actual winner
          const winnerIndex = eligible.findIndex(m => m.userId === result.winner_id);
          setCurrentDrawIndex(winnerIndex);
          setDrawWinner(winner || { name: result.winner_id, userId: result.winner_id });
          
          // Celebration!
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10b981', '#3b82f6', '#f59e0b']
          });

          // Refresh details after a delay
          setTimeout(async () => {
            const updated = await api.getEkubDetails(ekubId);
            setSelectedEkub(updated);
          }, 3000);
        }
      };
      
      setTimeout(animate, speed);
    } catch (e) {
      console.error("Draw failed", e);
      alert('Failed to trigger draw');
      setIsDrawing(false);
    }
  };

  const renderLiveDraw = () => {
    if (!isDrawing) return null;

    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-2xl p-6"
      >
        <div className="max-w-3xl w-full text-center space-y-16">
          <motion.div
            animate={{ 
              scale: [1, 1.02, 1],
            }}
            transition={{ repeat: Infinity, duration: 3 }}
          >
            <h2 className="text-7xl font-black tracking-tighter uppercase italic text-white">
              {drawWinner ? t('ekubHub.winnerSelected') : t('ekubHub.liveDrawInProgress')}
            </h2>
            <p className="text-emerald-500 font-black text-sm tracking-[0.2em] uppercase mt-4">
              {selectedEkub?.name} • {t('ekubHub.round')} {selectedEkub?.currentRoundNumber}
            </p>
          </motion.div>

          <div className="relative h-80 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentDrawIndex}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <div className={`w-56 h-56 rounded-full flex items-center justify-center text-8xl font-black border-8 transition-colors ${
                  drawWinner ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'bg-slate-900 border-white/5 text-white'
                }`}>
                  {eligibleMembers[currentDrawIndex]?.name?.charAt(0) || "?"}
                </div>
                <h3 className={`text-5xl font-black italic tracking-tighter mt-10 transition-colors ${
                  drawWinner ? 'text-emerald-400' : 'text-white'
                }`}>
                  {eligibleMembers[currentDrawIndex]?.name || "???"}
                </h3>
              </motion.div>
            </AnimatePresence>
          </div>

          {drawWinner && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-3xl inline-block">
                <p className="text-emerald-500 font-black uppercase italic tracking-tighter text-xl flex items-center gap-3 justify-center">
                  <Trophy size={28} /> {t('ekubHub.congratulationsWinner')}
                </p>
              </div>
              <div>
                <button 
                  onClick={() => setIsDrawing(false)}
                  className="px-12 py-6 bg-white text-slate-950 font-black uppercase italic tracking-tighter text-xl rounded-3xl hover:bg-emerald-400 transition-all"
                >
                  {t('ekubHub.acknowledgeResult')}
                </button>
              </div>
            </motion.div>
          )}

          {!drawWinner && (
            <div className="flex justify-center gap-3">
              {eligibleMembers.map((_, i) => (
                <div 
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    i === currentDrawIndex ? 'bg-emerald-500 w-12' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  const handlePayout = async (ekubId: string, roundNumber: number) => {
    try {
      await api.releaseEkubPayout(ekubId, roundNumber);
      const updated = await api.getEkubDetails(ekubId);
      setSelectedEkub(updated);
    } catch (e) {
      alert('Failed to release payout');
    }
  };

  const handleSelectEkub = async (ekub: Ekub) => {
    setLoading(true);
    try {
      const fullDetails = await api.getEkubDetails(ekub.id);
      setSelectedEkub(fullDetails);
    } catch (e) {
      console.error("Failed to fetch ekub details", e);
      setSelectedEkub(ekub); // Fallback to basic info
    } finally {
      setLoading(false);
    }
  };

  const renderEkubDetail = () => {
    if (!selectedEkub) return null;

    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <button 
          onClick={() => setSelectedEkub(null)}
          className="flex items-center gap-3 text-slate-500 hover:text-white transition-colors uppercase tracking-widest font-black text-sm"
        >
          <ArrowLeft size={20} /> Back to Dashboard
        </button>

        <div className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-5xl font-black italic tracking-tighter">{selectedEkub.name}</h2>
              <p className="text-slate-500 font-mono text-sm mt-3 uppercase tracking-widest font-bold">ID: {selectedEkub.id}</p>
            </div>
            <div className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest ${
              selectedEkub.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-800 text-slate-500'
            }`}>
              {selectedEkub.status}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-6 mt-10">
            <div className="bg-slate-900 p-6 rounded-3xl border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Balance</p>
              <p className="text-3xl font-mono font-bold text-emerald-500 mt-2">ETB {(selectedEkub.escrowBalance ?? (selectedEkub as any).escrow_balance ?? 0).toLocaleString()}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-3xl border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Round</p>
              <p className="text-3xl font-mono font-bold text-white mt-2">{selectedEkub.currentRoundNumber ?? (selectedEkub as any).current_round_number ?? 1}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-3xl border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Members</p>
              <p className="text-3xl font-mono font-bold text-white mt-2">{selectedEkub.memberCount ?? (selectedEkub as any).member_count ?? 0}/{selectedEkub.maxMembers ?? (selectedEkub as any).max_members ?? 0}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-3xl border border-emerald-500/20">
              <p className="text-[10px] text-emerald-500 uppercase font-black tracking-widest">Draw Pot</p>
              <p className="text-3xl font-mono font-bold text-emerald-400 mt-2">
                ETB {((selectedEkub.contributionAmount ?? (selectedEkub as any).contribution_amount ?? 0) * (selectedEkub.memberCount ?? (selectedEkub as any).member_count ?? 0)).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Members Management */}
          <div className="space-y-6">
            <h3 className="text-2xl font-black uppercase italic tracking-tighter flex items-center gap-3">
              <Users size={24} className="text-emerald-500" /> Members
            </h3>
            <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 overflow-hidden">
              {selectedEkub.members?.map((member, idx) => (
                <div key={member.id || member.userId || `member-${idx}`} className="p-6 border-b border-white/5 last:border-0 flex items-center justify-between hover:bg-slate-900 transition-colors">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-slate-800 rounded-full flex items-center justify-center font-black text-xl text-slate-500 border border-white/5">
                      {member.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="font-black text-lg">{member.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-500 uppercase tracking-widest font-bold mt-1">{member.status}</p>
                    </div>
                  </div>
                  {member.status === 'PENDING' && (
                    <div className="flex gap-3">
                      <button 
                        onClick={() => handleVetMember(selectedEkub.id, member.userId, 'REJECTED')}
                        className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20"
                      >
                        <X size={20} />
                      </button>
                      <button 
                        onClick={() => handleVetMember(selectedEkub.id, member.userId, 'APPROVED')}
                        className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 size={20} />
                      </button>
                    </div>
                  )}
                  {member.status === 'APPROVED' && (
                    <div className={`text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl ${
                      member.contributionStatus === 'PAID' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {member.contributionStatus}
                    </div>
                  )}
                </div>
              ))}
              {(!selectedEkub.members || selectedEkub.members.length === 0) && (
                <div className="p-12 text-center text-slate-500">No members yet</div>
              )}
            </div>
          </div>

          {/* Rounds Management */}
          <div className="space-y-6">
            <h3 className="text-2xl font-black uppercase italic tracking-tighter flex items-center gap-3">
              <Clock size={24} className="text-blue-500" /> Rounds
            </h3>
            <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 overflow-hidden">
              {[...(selectedEkub.rounds || [])].sort((a, b) => b.roundNumber - a.roundNumber).map((round, idx) => (
                <div key={round.id || round.roundNumber || `round-${idx}`} className="p-6 border-b border-white/5 last:border-0 hover:bg-slate-900 transition-colors">
                  <div className="flex justify-between items-center mb-4">
                    <p className="font-black text-lg italic uppercase tracking-tighter">Round {round.roundNumber}</p>
                    <span className="text-xs font-black uppercase tracking-widest bg-slate-800 px-4 py-2 rounded-xl text-slate-400">{round.status}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">
                      Winner: {round.winnerId ? (
                        <span className="text-emerald-500 font-black">{selectedEkub.members?.find(m => m.userId === round.winnerId)?.name || round.winnerId.substring(0, 8)}</span>
                      ) : 'Pending'}
                    </p>
                    
                    <div className="flex gap-3">
                      {round.status === 'OPEN' && (
                        <button 
                          onClick={() => handleTriggerDraw(selectedEkub.id, round.roundNumber)}
                          className="px-6 py-3 bg-indigo-500 text-white text-xs font-black uppercase italic rounded-xl hover:bg-indigo-600"
                        >
                          Start Draw
                        </button>
                      )}
                      {round.status === 'PAYING' && (
                        <button 
                          onClick={() => handlePayout(selectedEkub.id, round.roundNumber)}
                          className="px-6 py-3 bg-emerald-500 text-slate-950 text-xs font-black uppercase italic rounded-xl hover:bg-emerald-400"
                        >
                          Release Funds
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              <div className="p-6 bg-slate-900">
                <button 
                  onClick={() => handleStartRound(selectedEkub.id)}
                  className="w-full py-4 bg-slate-800 border border-white/10 rounded-2xl text-sm font-black uppercase italic tracking-tighter hover:bg-slate-700 transition-colors"
                >
                  Initialize Next Round
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      <AnimatePresence>
        {renderLiveDraw()}
      </AnimatePresence>
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Ekub Manager</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Manage your digital rotating savings</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-500/20">
              <ShieldCheck size={28} />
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

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-6">
        {selectedEkub ? (
          renderEkubDetail()
        ) : (
          <>
            {/* Tabs */}
            <div className="flex gap-2 mb-8 overflow-x-auto no-scrollbar bg-[#0a0a0a] p-2 rounded-3xl border border-white/5">
              {(['overview', 'my-ekubs', 'create'] as const).map((tab) => (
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
                  <span className="relative z-10">{tab.replace('-', ' ')}</span>
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <motion.div whileHover={{ y: -5 }} className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors">
                    <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500 mb-6 border border-blue-500/20">
                      <ShieldCheck size={32} />
                    </div>
                    <p className="text-slate-500 text-xs uppercase font-black tracking-widest">Total Ekubs</p>
                    <p className="text-5xl font-black italic tracking-tighter mt-2">{stats.totalEkubs}</p>
                  </motion.div>
                  <motion.div whileHover={{ y: -5 }} className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors">
                    <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 mb-6 border border-emerald-500/20">
                      <Users size={32} />
                    </div>
                    <p className="text-slate-500 text-xs uppercase font-black tracking-widest">Total Members</p>
                    <p className="text-5xl font-black italic tracking-tighter mt-2">{stats.totalMembers}</p>
                  </motion.div>
                  <motion.div whileHover={{ y: -5 }} className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors">
                    <div className="w-16 h-16 bg-purple-500/10 rounded-2xl flex items-center justify-center text-purple-500 mb-6 border border-purple-500/20">
                      <Wallet size={32} />
                    </div>
                    <p className="text-slate-500 text-xs uppercase font-black tracking-widest">Total Volume</p>
                    <p className="text-5xl font-black italic tracking-tighter mt-2 font-mono">ETB {stats.totalVolume?.toLocaleString() || '0'}</p>
                  </motion.div>
                </div>

                {/* Vetting Queue Summary */}
                <div className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5">
                  <h3 className="text-3xl font-black uppercase italic tracking-tighter mb-10 flex items-center gap-3">
                    <ShieldCheck size={32} className="text-amber-500" /> Pending Vetting <span className="bg-amber-500/10 text-amber-500 px-4 py-1 rounded-full text-sm font-black">{pendingVetting.length}</span>
                  </h3>
                  <div className="space-y-6">
                    {pendingVetting.map((req, idx) => (
                      <motion.div 
                        key={req.id ? `${req.ekub_id}-${req.id}` : `pending-${idx}`}
                        whileHover={{ scale: 1.005 }}
                        className="p-8 bg-slate-900 rounded-3xl flex items-center justify-between border border-white/5 hover:border-emerald-500/30 transition-colors"
                      >
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center font-black text-2xl text-slate-500 border border-white/5">
                            {req.user?.name?.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="font-black text-2xl tracking-tight">{req.user?.name || 'Unknown User'}</p>
                            <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mt-1">Ekub: <span className="text-white">{req.ekubName}</span></p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setSelectedEkub(ekubs.find(e => e.id === req.ekub_id) || null)}
                          className="px-8 py-4 bg-emerald-500 text-slate-950 text-sm font-black uppercase italic rounded-2xl hover:bg-emerald-400 transition-colors"
                        >
                          Review Request
                        </button>
                      </motion.div>
                    ))}
                    {pendingVetting.length === 0 && (
                      <div className="text-center py-20 text-slate-500 bg-slate-900 rounded-3xl border border-dashed border-white/10">
                        <ShieldCheck size={64} className="mx-auto mb-6 opacity-20" />
                        <p className="text-xl font-black uppercase italic tracking-tighter">No pending vetting requests</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'my-ekubs' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {ekubs.map((ekub, idx) => (
                  <motion.div 
                    key={ekub.id || `ekub-${idx}`}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => handleSelectEkub(ekub)}
                    className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-colors cursor-pointer group"
                  >
                    <div className="flex justify-between items-start mb-10">
                      <div>
                        <h3 className="text-3xl font-black italic tracking-tighter group-hover:text-emerald-500 transition-colors">{ekub.name}</h3>
                        <p className="text-xs text-emerald-500 uppercase tracking-widest mt-2 font-black">{ekub.status}</p>
                      </div>
                      <div className="w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-500/10 group-hover:text-emerald-500 transition-all border border-white/5">
                        <ChevronRight size={32} />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-6 bg-slate-900 p-8 rounded-3xl">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Contribution</p>
                        <p className="font-mono text-2xl font-bold mt-2">ETB {(ekub.contributionAmount || (ekub as any).contribution_amount)?.toLocaleString() || '0'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Members</p>
                        <p className="font-mono text-2xl font-bold mt-2">{ekub.memberCount ?? (ekub as any).member_count ?? 0}/{ekub.maxMembers ?? (ekub as any).max_members ?? 0}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {ekubs.length === 0 && (
                  <div className="col-span-full text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <ShieldCheck size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-xl font-black uppercase italic tracking-tighter">No Ekubs found. Create one to get started.</p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'create' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl mx-auto bg-[#0a0a0a] p-12 rounded-3xl border border-white/5 space-y-10"
              >
                <div className="text-center">
                  <h2 className="text-4xl font-black uppercase italic tracking-tighter">Create New Ekub</h2>
                  <p className="text-slate-500 mt-3 uppercase tracking-widest font-bold text-sm">Set up a new rotating savings group</p>
                </div>

                <div className="space-y-8">
                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Ekub Name</label>
                    <input 
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-bold"
                      placeholder="e.g. Addis Traders Circle"
                      value={newEkub.name}
                      onChange={(e) => setNewEkub({...newEkub, name: e.target.value})}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Amount (ETB)</label>
                      <input 
                        type="number"
                        className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                        value={newEkub.contributionAmount}
                        onChange={(e) => setNewEkub({...newEkub, contributionAmount: parseInt(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Max Members</label>
                      <input 
                        type="number"
                        className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 text-xl font-mono font-bold"
                        value={newEkub.maxMembers}
                        onChange={(e) => setNewEkub({...newEkub, maxMembers: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Frequency</label>
                    <div className="grid grid-cols-3 gap-4 mt-4">
                      {['WEEKLY', 'BIWEEKLY', 'MONTHLY'].map((freq) => (
                        <button
                          key={freq}
                          onClick={() => setNewEkub({...newEkub, frequency: freq})}
                          className={`p-6 rounded-2xl text-sm font-black uppercase italic tracking-tighter border transition-all ${
                            newEkub.frequency === freq 
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                              : 'bg-slate-900 border-white/5 text-slate-400 hover:border-white/10'
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-black text-slate-500 uppercase ml-1 tracking-widest">Description</label>
                    <textarea 
                      className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-emerald-500 transition-colors mt-3 h-40 text-lg font-bold"
                      placeholder="Describe the purpose and rules of this Ekub..."
                      value={newEkub.description}
                      onChange={(e) => setNewEkub({...newEkub, description: e.target.value})}
                    />
                  </div>

                  <button 
                    onClick={handleCreateEkub}
                    className="w-full py-6 bg-emerald-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
                  >
                    Launch Ekub Protocol
                  </button>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EkubMerchantDashboard;
