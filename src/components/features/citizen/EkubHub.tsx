import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Users, Calendar, Clock, ShieldCheck, 
  Plus, CheckCircle2, Search, ChevronRight, UserPlus, Coins,
  FileText, Play, Share2, AlertCircle, Award, Trophy, Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { Ekub } from '../../../types';
import { useTranslation } from 'react-i18next';

const EkubHub: React.FC = () => {
  const { setView, profile, selectedMerchant, setSelectedMerchant } = useGlobalState();
  const { t } = useTranslation();
  const [view, setLocalView] = useState<'LIST' | 'DETAIL'>('LIST');
  const [ekubs, setEkubs] = useState<Ekub[]>([]);
  const [selectedEkub, setSelectedEkub] = useState<Ekub | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (view === 'LIST') {
      loadEkubs();
    }
  }, [view, selectedMerchant]);

  const loadEkubs = async () => {
    setLoading(true);
    setError(null);
    try {
      let data = await api.getDiscoverEkubs();
      if (selectedMerchant) {
        data = data.filter(e => e.creatorId === selectedMerchant.id);
      }
      setEkubs(data);
    } catch (e: any) {
      console.error('Failed to load Ekubs', e);
      setError(e.message || t('ekubHub.loadEkubsError'));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEkub = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getEkubDetails(id);
      setSelectedEkub(data);
      setLocalView('DETAIL');
    } catch (e: any) {
      console.error('Failed to load Ekub details', e);
      setError(e.message || t('ekubHub.loadDetailsError'));
    } finally {
      setLoading(false);
    }
  };

  const handleJoinEkub = async () => {
    if (!selectedEkub) {
      setError(t('ekubHub.noEkubSelected'));
      return;
    }
    if (!profile || !profile.id) {
      setError(t('ekubHub.profileNotFoundError'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.joinEkub(selectedEkub.id, profile.id);
      await handleSelectEkub(selectedEkub.id); // Refresh
    } catch (e: any) {
      console.error('Failed to join Ekub', e);
      setError(e.message || t('ekubHub.joinError'));
    } finally {
      setLoading(false);
    }
  };

  const handleContribute = async () => {
    if (!selectedEkub || !profile) return;
    setLoading(true);
    setError(null);
    try {
      await api.contributeToEkub(selectedEkub.id, profile.id, selectedEkub.contributionAmount);
      await handleSelectEkub(selectedEkub.id); // Refresh
    } catch (e: any) {
      console.error('Failed to contribute', e);
      setError(e.message || t('ekubHub.contributeError'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignWinner = async (roundNumber: number) => {
    if (!selectedEkub || !profile) return;
    setLoading(true);
    setError(null);
    try {
      await api.signEkubWinner(selectedEkub.id, roundNumber, profile.id);
      await handleSelectEkub(selectedEkub.id); // Refresh
    } catch (e: any) {
      console.error('Failed to sign', e);
      setError(e.message || t('ekubHub.signWinnerError'));
    } finally {
      setLoading(false);
    }
  };

  const renderList = () => (
    <div className="space-y-12 max-w-5xl mx-auto">
      <div className="space-y-4 pb-12 border-b border-white/10">
        <h1 className="text-7xl font-black tracking-tighter text-white uppercase italic leading-none">
          {t('ekubHub.discover')}
        </h1>
        <p className="text-slate-500 font-mono text-xs tracking-widest uppercase ml-1">
          {t('ekubHub.verifiableProtocols')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/5 border border-white/5 rounded-[3rem] overflow-hidden">
        {ekubs?.map(ekub => (
          <motion.div 
            key={ekub.id}
            whileHover={{ backgroundColor: 'rgba(255,255,255,0.02)' }}
            onClick={() => handleSelectEkub(ekub.id)}
            className="bg-slate-950 p-10 space-y-8 flex flex-col justify-between group cursor-pointer"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div className={`px-3 py-1 text-[8px] font-black rounded uppercase tracking-widest italic ${
                  ekub.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 
                  ekub.status === 'FORMING' ? 'bg-blue-500/10 text-blue-400' : 
                  'bg-slate-800 text-slate-500'
                }`}>
                  {ekub.status === 'ACTIVE' ? t('ekubHub.active') : ekub.status === 'FORMING' ? t('ekubHub.forming') : ekub.status}
                </div>
                <div className="text-slate-800 group-hover:text-slate-600 transition-colors">
                  <ShieldCheck size={24} />
                </div>
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter group-hover:text-emerald-500 transition-colors">
                  {ekub.name}
                </h2>
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-600 uppercase tracking-tight">
                  <Users size={12} />
                  <span>{ekub.memberCount}/{ekub.maxMembers} {t('ekubHub.members')}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4">
                <div className="space-y-1">
                  <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">{t('ekubHub.contribution')}</p>
                  <p className="text-sm font-black text-white italic font-mono">{t('ekubHub.etb')} {ekub.contributionAmount?.toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">{t('ekubHub.frequency')}</p>
                  <p className="text-sm font-black text-white italic uppercase">{ekub.frequency}</p>
                </div>
              </div>
            </div>

            <div className="pt-10 flex justify-end">
              <div className="p-3 bg-slate-900 rounded-xl text-slate-500 group-hover:text-emerald-500 group-hover:bg-emerald-500/10 transition-all">
                <ChevronRight size={20} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'TRANSPARENCY'>('OVERVIEW');
  const [showLiveDraw, setShowLiveDraw] = useState(false);
  const [liveStatus, setLiveStatus] = useState<any>(null);
  const [drawStep, setDrawStep] = useState<'WAITING' | 'SPINNING' | 'WINNER'>('WAITING');
  const [currentWinner, setCurrentWinner] = useState<any>(null);
  const [eligibleMembers, setEligibleMembers] = useState<any[]>([]);
  const [currentDrawIndex, setCurrentDrawIndex] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (view === 'DETAIL' && selectedEkub) {
      const fetchStatus = async () => {
        try {
          const status = await api.get(`/ekub/${selectedEkub.id}/live-status`);
          setLiveStatus(status);
          
          // If a draw just happened (status changed to READY_FOR_PAYOUT or COMPLETED in the last minute)
          if (status.currentRound?.status === 'READY_FOR_PAYOUT' && !showLiveDraw) {
            const drawTime = new Date(status.currentRound.draw_timestamp).getTime();
            const now = new Date().getTime();
            if (now - drawTime < 30000) { // If draw happened in last 30 seconds
              handleStartLiveDraw(status.currentRound.winner_id);
            }
          }
        } catch (e) {
          console.error("Live status fetch failed", e);
        }
      };
      fetchStatus();
      interval = setInterval(fetchStatus, 5000);
    }
    return () => clearInterval(interval);
  }, [view, selectedEkub, showLiveDraw]);

  const handleStartLiveDraw = (winnerId: string) => {
    if (!selectedEkub) return;
    
    const winners = selectedEkub.rounds?.map(r => r.winnerId).filter(Boolean) || [];
    const eligible = selectedEkub.members?.filter(m => m.status === 'APPROVED' && !winners.includes(m.userId)) || [];
    
    setEligibleMembers(eligible);
    setShowLiveDraw(true);
    setDrawStep('SPINNING');
    setCurrentDrawIndex(0);
    setCurrentWinner(null);

    let speed = 50;
    let count = 0;
    const maxCount = 40 + Math.floor(Math.random() * 20);
    
    const animate = () => {
      setCurrentDrawIndex(prev => (prev + 1) % (eligible.length || 1));
      count++;
      
      if (count < maxCount) {
        if (count > maxCount - 10) speed += 50;
        setTimeout(animate, speed);
      } else {
        const winner = eligible.find(m => m.userId === winnerId);
        const winnerIndex = eligible.findIndex(m => m.userId === winnerId);
        if (winnerIndex !== -1) setCurrentDrawIndex(winnerIndex);
        setCurrentWinner(winner || { name: winnerId });
        setDrawStep('WINNER');
        
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#3b82f6', '#f59e0b']
        });
      }
    };
    
    setTimeout(animate, speed);
  };

  const renderDetail = () => (
    <div className="space-y-12 max-w-5xl mx-auto">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-white/10">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setLocalView('LIST')}
              className="p-3 bg-slate-900 border border-white/10 rounded-2xl text-slate-400 hover:text-white transition-all"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-6xl font-black tracking-tighter text-white uppercase italic leading-none">
              {selectedEkub?.name}
            </h1>
          </div>
          <p className="text-slate-500 font-mono text-xs tracking-widest uppercase ml-16">
            {t('ekubHub.protocolId')}: {selectedEkub?.id}
          </p>
        </div>
        <div className="flex gap-4">
          <button className="px-8 py-4 bg-slate-900 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all">
            {t('ekubHub.shareProtocol')}
          </button>
          <button className="px-8 py-4 bg-slate-900 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all">
            {t('ekubHub.reportIssue')}
          </button>
        </div>
      </div>

      {/* Technical Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/10 border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl shadow-emerald-500/5">
        <div className="bg-slate-950 p-10 space-y-4">
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{t('ekubHub.escrowBalance')}</p>
          <p className="text-4xl font-black text-white italic font-mono">{t('ekubHub.etb')} {selectedEkub?.escrowBalance?.toLocaleString()}</p>
          <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 uppercase italic">
            <ShieldCheck size={12} /> {t('ekubHub.vaultSecured')}
          </div>
        </div>
        <div className="bg-slate-950 p-10 space-y-4">
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{t('ekubHub.nextPayout')}</p>
          <p className="text-4xl font-black text-white italic font-mono">
            {selectedEkub?.nextPayoutDate ? new Date(selectedEkub.nextPayoutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD'}
          </p>
          <div className="flex items-center gap-2 text-[10px] font-bold text-blue-500 uppercase italic">
            <Clock size={12} /> {t('ekubHub.round')} {selectedEkub?.currentRoundNumber || 1}
          </div>
        </div>
        <div className="bg-slate-950 p-10 space-y-4">
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{t('ekubHub.contribution')}</p>
          <p className="text-4xl font-black text-emerald-500 italic font-mono">{t('ekubHub.etb')} {selectedEkub?.contributionAmount?.toLocaleString()}</p>
          <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 uppercase italic">
            <Coins size={12} /> {selectedEkub?.frequency}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 border-b border-white/5">
        {['OVERVIEW', 'TRANSPARENCY'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`pb-4 text-xs font-black tracking-[0.2em] transition-all relative ${activeTab === tab ? 'text-white' : 'text-slate-600 hover:text-slate-400'}`}
          >
            {tab === 'OVERVIEW' ? t('ekubHub.overview') : t('ekubHub.transparency')}
            {activeTab === tab && (
              <motion.div 
                layoutId="activeTab"
                className="absolute bottom-0 left-0 w-full h-1 bg-emerald-500"
              />
            )}
          </button>
        ))}
      </div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold italic uppercase tracking-tight"
        >
          <AlertCircle size={20} /> {error}
        </motion.div>
      )}

      {activeTab === 'OVERVIEW' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Main Info */}
          <div className="lg:col-span-8 space-y-12">
            {/* Live Draw Banner */}
            {selectedEkub?.status === 'ACTIVE' && (
              <motion.div 
                whileHover={{ scale: 1.01 }}
                className="bg-indigo-600 p-10 rounded-[3rem] flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden shadow-2xl shadow-indigo-600/20"
              >
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Play size={120} />
                </div>
                <div className="space-y-2 relative z-10">
                  <h3 className="text-3xl font-black text-white italic uppercase tracking-tight">{t('ekubHub.liveSelectionArena')}</h3>
                  <p className="text-indigo-100 text-xs font-bold uppercase tracking-widest opacity-70">{t('ekubHub.verifiableRandom')}</p>
                </div>
                <button 
                  onClick={() => setShowLiveDraw(true)}
                  className="relative z-10 bg-white text-indigo-600 px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-xl active:scale-95"
                >
                  {t('ekubHub.enterArena')}
                </button>
              </motion.div>
            )}

            {/* Rounds Timeline */}
            <div className="space-y-8">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">{t('ekubHub.payoutHistory')}</h3>
              <div className="space-y-4">
                {selectedEkub?.rounds?.sort((a, b) => b.roundNumber - a.roundNumber).map(round => {
                  const isWinner = round.winnerId === profile?.id;
                  const signatureCount = round.guarantors?.length || 0;
                  const isCurrentRound = round.roundNumber === selectedEkub.currentRoundNumber;

                  return (
                    <div key={round.roundNumber} className={`bg-slate-900/40 border p-8 rounded-[2.5rem] flex flex-col gap-8 transition-all ${isCurrentRound ? 'border-emerald-500/30 bg-emerald-500/5 shadow-2xl shadow-emerald-500/5' : 'border-white/5 hover:bg-slate-900/60'}`}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-6">
                          <div className={`w-16 h-16 rounded-3xl flex items-center justify-center font-black italic text-2xl ${round.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-500' : isCurrentRound ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`}>
                            {round.roundNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-3">
                              <p className="text-2xl font-black text-white uppercase italic tracking-tight">{t('ekubHub.round')} {round.roundNumber}</p>
                              {isCurrentRound && (
                                <span className="px-2 py-0.5 bg-emerald-500 text-slate-950 text-[8px] font-black rounded uppercase tracking-widest italic">{t('ekubHub.current')}</span>
                              )}
                            </div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              {new Date(round.payoutDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest italic ${
                            round.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500' :
                            round.status === 'DRAWING' ? 'bg-indigo-500/10 text-indigo-400' :
                            round.status === 'VOUCHING' ? 'bg-amber-500/10 text-amber-500' :
                            round.status === 'PAYING' ? 'bg-blue-500/10 text-blue-400' :
                            'bg-slate-800 text-slate-500'
                          }`}>
                            {round.status}
                          </div>

                          {round.winnerId ? (
                            <div className="flex items-center gap-4 bg-slate-950/50 p-4 rounded-2xl border border-white/5">
                              <div className="text-right">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('ekubHub.winner')}</p>
                                <p className="text-sm font-black text-emerald-500 italic">{isWinner ? t('ekubHub.you') : round.winnerId.substring(0, 12) + '...'}</p>
                              </div>
                              <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                                <Award size={24} />
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-slate-600 italic font-bold text-sm">
                              <Clock size={20} />
                              <span>{t('ekubHub.awaitingDraw')}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {round.winnerId && round.status !== 'COMPLETED' && (
                        <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div className="flex items-center gap-4">
                            <div className="flex -space-x-3">
                              {[1, 2].map(i => (
                                <div key={i} className={`w-10 h-10 rounded-2xl border-4 border-slate-900 flex items-center justify-center text-[10px] font-black ${i <= signatureCount ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-600'}`}>
                                  {i <= signatureCount ? <ShieldCheck size={16} /> : i}
                                </div>
                              ))}
                            </div>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic">{t('ekubHub.multiSigRequired')} ({signatureCount}/2)</span>
                          </div>
                          
                          {isWinner ? (
                            <div className="flex items-center gap-4">
                              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest italic">{t('ekubHub.youAreWinner')}</p>
                              <button className="bg-indigo-600 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20">
                                {t('ekubHub.requestSignatures')}
                              </button>
                            </div>
                          ) : (
                            round.status === 'VOUCHING' && !(round.guarantors?.includes(profile?.id || '')) && (
                              <button 
                                onClick={() => handleSignWinner(round.roundNumber)}
                                className="bg-slate-800 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 transition-all border border-white/5"
                              >
                                {t('ekubHub.vouchForWinner')}
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Sidebar */}
          <div className="lg:col-span-4 space-y-12">
            {/* Action Card */}
            <div className="bg-slate-900/40 border border-white/5 p-10 rounded-[3rem] space-y-8">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">{t('ekubHub.identityStatus')}</h3>
              
              {(() => {
                const myMember = selectedEkub?.members?.find(m => m.userId === profile?.id);
                if (myMember) {
                  if (myMember.status === 'PENDING') {
                    return (
                      <div className="space-y-6">
                        <div className="flex items-center gap-4 p-6 bg-amber-500/5 border border-amber-500/10 rounded-3xl">
                          <div className="w-14 h-14 bg-amber-500/20 rounded-2xl flex items-center justify-center text-amber-500">
                            <Clock size={28} />
                          </div>
                          <div>
                            <p className="text-lg font-black text-amber-500 italic uppercase">{t('ekubHub.pending')}</p>
                            <p className="text-[10px] font-bold text-amber-500/70 uppercase tracking-widest">{t('ekubHub.awaitingVerification')}</p>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 font-medium leading-relaxed italic">
                          {t('ekubHub.pendingDesc')}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl">
                        <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-500">
                          <CheckCircle2 size={28} />
                        </div>
                        <div>
                          <p className="text-lg font-black text-white italic uppercase">{t('ekubHub.verified')}</p>
                          <p className="text-[10px] font-bold text-emerald-500/70 uppercase tracking-widest">{t('ekubHub.trustScore')}: 98/100</p>
                        </div>
                      </div>
                      
                      <button className="w-full bg-slate-800 text-white font-black py-5 rounded-2xl uppercase tracking-[0.2em] text-xs hover:bg-slate-700 transition-all border border-white/5">
                        {t('ekubHub.manageFund')}
                      </button>

                      {myMember.contributionStatus === 'PENDING' && selectedEkub.status === 'ACTIVE' && (
                        <button 
                          onClick={handleContribute}
                          disabled={loading}
                          className="w-full bg-emerald-500 text-slate-950 font-black py-5 rounded-2xl uppercase tracking-[0.2em] text-xs hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50"
                        >
                          {loading ? t('ekubHub.processing') : `${t('ekubHub.contribute')} ${t('ekubHub.etb')} ${selectedEkub.contributionAmount?.toLocaleString() || '0'}`}
                        </button>
                      )}
                    </div>
                  );
                }
                return (
                  <div className="space-y-6">
                    <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                      {t('ekubHub.joinAgreement')}
                    </p>
                    <button 
                      onClick={handleJoinEkub}
                      disabled={loading}
                      className="w-full bg-emerald-500 text-slate-950 font-black py-6 rounded-[2rem] uppercase tracking-[0.3em] text-xs shadow-2xl shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {t('ekubHub.initializeJoin')}
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Members List */}
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">{t('ekubHub.registry')}</h3>
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest italic">{selectedEkub?.memberCount}/{selectedEkub?.maxMembers}</span>
              </div>
              <div className="space-y-4">
                {selectedEkub?.members?.filter(m => m.status === 'APPROVED').map(member => (
                  <div key={member.id} className="flex items-center justify-between p-5 bg-slate-900/20 border border-white/5 rounded-3xl hover:bg-slate-900/40 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img src={member.avatarUrl} className="w-12 h-12 rounded-2xl bg-slate-800 border border-white/10" referrerPolicy="no-referrer" />
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-500 rounded-full border-2 border-slate-950 flex items-center justify-center">
                          <ShieldCheck size={10} className="text-white" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-black text-white italic uppercase">{member.name}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('ekubHub.score')}: {Math.floor(Math.random() * 20) + 80}</p>
                      </div>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${member.contributionStatus === 'PAID' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'TRANSPARENCY' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-slate-900/40 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-2">
              <ShieldCheck className="text-emerald-500" size={16} /> {t('ekubHub.dagnaAuthority')}
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-white/5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('ekubHub.organizer')}</span>
                <span className="text-sm font-black text-white italic uppercase">{selectedEkub?.creatorId.substring(0, 12)}...</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-white/5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('ekubHub.reputation')}</span>
                <span className="text-sm font-black text-emerald-500 italic uppercase">{t('ekubHub.successRate')}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-white/5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('ekubHub.license')}</span>
                <span className="text-sm font-black text-blue-500 italic uppercase">{t('ekubHub.licenseId')}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-2">
              <FileText className="text-blue-500" size={16} /> {t('ekubHub.smartContractRules')}
            </h3>
            <div className="space-y-3">
              {[
                t('ekubHub.rule1'),
                t('ekubHub.rule2'),
                t('ekubHub.rule3'),
                t('ekubHub.rule4'),
                t('ekubHub.rule5')
              ].map((rule, i) => (
                <div key={i} className="flex gap-3">
                  <span className="text-emerald-500 font-black italic">0{i+1}</span>
                  <p className="text-xs text-slate-400 font-medium leading-relaxed">{rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Draw Modal */}
      <AnimatePresence>
        {showLiveDraw && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/98 z-50 flex flex-col items-center justify-center p-4 backdrop-blur-3xl"
          >
            {/* Background Atmosphere */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/5 rounded-full blur-[160px] animate-pulse" />
              <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)]" />
            </div>

            <div className="w-full max-w-3xl text-center space-y-16 relative z-10">
              <div className="space-y-6">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-3 px-6 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[10px] font-black uppercase tracking-[0.4em] italic"
                >
                  <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
                  {t('ekubHub.verifiableRandom')}
                </motion.div>
                
                <motion.h3 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-7xl font-black text-white italic uppercase tracking-tighter leading-none"
                >
                  {drawStep === 'WINNER' ? t('ekubHub.selectionFinalized') : t('ekubHub.computingWinner')}
                </motion.h3>
              </div>
              
              <div className="flex justify-center items-center gap-12">
                {/* Visualizer */}
                <div className="relative group">
                  <div className="absolute -inset-8 bg-indigo-500/20 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                  <div className="w-80 h-80 bg-slate-900 rounded-[4rem] border border-white/10 flex items-center justify-center relative overflow-hidden shadow-[0_0_100px_rgba(79,70,229,0.1)]">
                    {drawStep === 'SPINNING' && (
                      <motion.div
                        key={currentDrawIndex}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="flex flex-col items-center"
                      >
                        <div className="w-32 h-32 rounded-[2.5rem] bg-slate-900 border border-white/10 flex items-center justify-center text-5xl font-black text-white">
                          {eligibleMembers[currentDrawIndex]?.name?.charAt(0) || "?"}
                        </div>
                        <p className="text-slate-500 font-mono text-[10px] uppercase tracking-[0.3em] mt-10">{eligibleMembers[currentDrawIndex]?.name || "???"}</p>
                      </motion.div>
                    )}
                    
                    {drawStep === 'WINNER' && currentWinner && (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0, rotate: -10 }} 
                        animate={{ scale: 1, opacity: 1, rotate: 0 }} 
                        className="flex flex-col items-center p-8"
                      >
                        <div className="relative mb-8">
                          <div className="absolute -inset-4 bg-emerald-500/20 rounded-full blur-2xl animate-pulse" />
                          <div className="w-32 h-32 rounded-[2.5rem] border-4 border-emerald-500 bg-slate-800 flex items-center justify-center text-4xl font-black text-white shadow-2xl relative z-10">
                            {currentWinner.name?.charAt(0)}
                          </div>
                          <motion.div 
                            initial={{ scale: 0, rotate: 90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ delay: 0.4, type: 'spring' }}
                            className="absolute -bottom-4 -right-4 bg-emerald-500 text-slate-950 p-4 rounded-3xl shadow-2xl z-20"
                          >
                            <Award size={28} />
                          </motion.div>
                        </div>
                        <h4 className="text-3xl font-black text-white italic uppercase tracking-tight">{currentWinner.name}</h4>
                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em] mt-2 italic">{t('ekubHub.winner')} • {t('ekubHub.round')} {selectedEkub?.currentRoundNumber}</p>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>

              {drawStep === 'WINNER' && (
                <motion.div 
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="space-y-10"
                >
                  <div className="grid grid-cols-2 gap-px bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden max-w-lg mx-auto">
                    <div className="bg-slate-900/50 p-8 space-y-2">
                      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{t('ekubHub.disbursement')}</p>
                      <p className="text-2xl font-black text-white italic font-mono">{t('ekubHub.etb')} {selectedEkub?.escrowBalance?.toLocaleString()}</p>
                    </div>
                    <div className="bg-slate-900/50 p-8 space-y-2">
                      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Status</p>
                      <p className="text-2xl font-black text-emerald-500 italic uppercase">{t('ekubHub.secured')}</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setShowLiveDraw(false)}
                    className="group relative px-16 py-6 bg-white text-slate-950 rounded-2xl font-black text-xs uppercase tracking-[0.4em] hover:bg-emerald-400 transition-all active:scale-95 overflow-hidden"
                  >
                    <span className="relative z-10">{t('ekubHub.acknowledgeResult')}</span>
                    <div className="absolute inset-0 bg-emerald-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-slate-950 text-white pb-24"
    >
      {/* Global Header */}
      <div className="p-8 flex items-center justify-between border-b border-white/5 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-30">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => {
              if (view === 'DETAIL') {
                setLocalView('LIST');
              } else {
                if (selectedMerchant) {
                  setSelectedMerchant(null);
                  setView('city_directory');
                } else {
                  setView('home');
                }
              }
            }}
            className="p-3 bg-slate-900 border border-white/10 rounded-2xl text-slate-400 hover:text-white transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xs font-black tracking-[0.3em] text-slate-500 uppercase">{t('ekubHub.title')}</h2>
            <p className="text-sm font-black text-white italic uppercase tracking-tight">{t('ekubHub.digitalEkub')}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('ekubHub.activeIdentity')}</p>
            <p className="text-xs font-black text-emerald-500 italic uppercase">{profile?.name}</p>
          </div>
          <img src={profile?.avatarUrl} className="w-10 h-10 rounded-xl border border-white/10" referrerPolicy="no-referrer" />
        </div>
      </div>

      <div className="p-8 md:p-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "circOut" }}
          >
            {view === 'LIST' ? renderList() : renderDetail()}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default EkubHub;
