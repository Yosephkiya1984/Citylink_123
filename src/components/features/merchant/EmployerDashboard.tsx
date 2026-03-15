import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, Users, Calendar, Plus, Search, 
  MapPin, DollarSign, Filter, CheckCircle2, 
  XCircle, Clock, LogOut, FileText, ChevronRight, X
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { JobEngine, JobPosting, JobApplication, Interview } from '../../../services/JobEngine';

const EmployerDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'jobs' | 'applications' | 'interviews'>('jobs');
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [showPostJob, setShowPostJob] = useState(false);
  const [loading, setLoading] = useState(false);

  // New Job Form State
  const [newJob, setNewJob] = useState({
    title: '',
    description: '',
    requirements: '',
    location: '',
    salaryRange: '',
    type: 'FULL_TIME' as const
  });

  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [interviewDetails, setInterviewDetails] = useState({ date: '', time: '', location: '' });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
    const unsubscribe = JobEngine.subscribe(fetchData);
    return () => { unsubscribe(); };
  }, [profile?.id, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'jobs') {
        const allJobs = await JobEngine.getJobPostings();
        // Filter for this merchant's jobs
        setJobs(allJobs.filter((j: any) => j.merchantId === profile?.id));
      } else if (activeTab === 'applications') {
        const apps = await JobEngine.getMerchantApplications(profile?.id || '');
        setApplications(apps);
      } else if (activeTab === 'interviews') {
        const ints = await JobEngine.getMerchantInterviews(profile?.id || '');
        setInterviews(ints);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handlePostJob = async () => {
    if (!profile?.id) return;
    try {
      await JobEngine.createJobPosting({
        merchantId: profile.id,
        merchantName: profile.merchant_name || profile.name || 'Employer',
        title: newJob.title,
        description: newJob.description,
        requirements: newJob.requirements.split(',').map(r => r.trim()),
        location: newJob.location,
        salaryRange: newJob.salaryRange,
        type: newJob.type
      });
      setShowPostJob(false);
      fetchData();
      setNewJob({
        title: '',
        description: '',
        requirements: '',
        location: '',
        salaryRange: '',
        type: 'FULL_TIME'
      });
    } catch (e) {
      alert('Failed to post job');
    }
  };

  const handleScheduleInterview = async () => {
    if (!selectedApplication || !interviewDetails.date || !interviewDetails.time || !interviewDetails.location) return;
    
    await JobEngine.scheduleInterview({
      merchantId: profile?.id || '',
      citizenId: selectedApplication.citizenId,
      merchantName: profile?.merchant_name || 'Employer',
      candidateName: (selectedApplication as any).citizenName || 'Candidate',
      role: selectedApplication.role,
      date: interviewDetails.date,
      time: interviewDetails.time,
      location: interviewDetails.location
    });
    
    setShowInterviewModal(false);
    setSelectedApplication(null);
    setInterviewDetails({ date: '', time: '', location: '' });
    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] p-8 border-b border-white/5 sticky top-0 z-10 backdrop-blur-xl bg-[#0a0a0a]/80">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">Employer Portal</h1>
            <p className="text-slate-500 text-sm mt-1 uppercase tracking-widest font-bold">Find & hire top talent</p>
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
          {(['jobs', 'applications', 'interviews'] as const).map((tab) => (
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
                  className="absolute inset-0 bg-blue-500/10 rounded-2xl border border-blue-500/20"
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
          {activeTab === 'jobs' && (
            <motion.div 
              key="jobs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <button 
                onClick={() => setShowPostJob(true)}
                className="w-full py-6 bg-blue-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
              >
                Post New Job
              </button>

              <div className="space-y-6">
                {jobs.map((job) => (
                  <motion.div 
                    key={job.id} 
                    whileHover={{ scale: 1.01 }}
                    className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 space-y-8"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-black text-3xl tracking-tight">{job.title}</h3>
                        <div className="flex items-center gap-6 text-slate-500 text-sm mt-3 font-mono">
                          <span className="flex items-center gap-2"><MapPin size={16} /> {job.location}</span>
                          <span className="flex items-center gap-2"><Clock size={16} /> {job.type.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <span className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border ${
                        job.status === 'OPEN' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-slate-800 text-slate-500 border-white/5'
                      }`}>
                        {job.status}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 pt-6 border-t border-white/5">
                      {job.requirements.slice(0, 3).map((req, i) => (
                        <span key={i} className="px-6 py-3 bg-white/5 text-slate-300 rounded-2xl text-xs font-black uppercase tracking-widest border border-white/5">
                          {req}
                        </span>
                      ))}
                    </div>

                    <div className="flex justify-between items-center pt-6 border-t border-white/5">
                      <p className="font-mono text-emerald-500 font-black text-2xl">{job.salaryRange}</p>
                      <button className="text-sm font-black uppercase italic tracking-tighter text-blue-400 hover:text-blue-300 transition-colors">View Details</button>
                    </div>
                  </motion.div>
                ))}
                {jobs.length === 0 && !loading && (
                  <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <Briefcase size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-xl font-black uppercase italic tracking-tighter">No active job postings.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'applications' && (
            <motion.div 
              key="applications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {applications.map((app: any) => (
                <motion.div 
                  key={app.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 space-y-8"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 bg-slate-900 rounded-3xl flex items-center justify-center font-black text-4xl text-slate-500 border border-white/5">
                        {app.citizenName?.charAt(0) || 'C'}
                      </div>
                      <div>
                        <h3 className="font-black text-3xl tracking-tight">{app.citizenName || 'Candidate'}</h3>
                        <p className="text-blue-400 text-sm font-black uppercase tracking-widest mt-2">{app.role}</p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500 font-mono italic">{new Date(app.date).toLocaleDateString()}</span>
                  </div>

                  {app.coverLetter && (
                    <div className="bg-white/5 p-8 rounded-2xl text-sm text-slate-300 italic border border-white/5">
                      "{app.coverLetter}"
                    </div>
                  )}

                  <div className="flex gap-6 pt-6 border-t border-white/5">
                    <button 
                      onClick={() => {
                        setSelectedApplication(app);
                        setShowInterviewModal(true);
                      }}
                      className="flex-1 py-6 bg-blue-500 text-slate-950 rounded-2xl font-black text-lg uppercase italic tracking-tighter hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
                    >
                      Schedule Interview
                    </button>
                    <button className="flex-1 py-6 bg-white/5 text-white rounded-2xl font-black text-lg uppercase italic tracking-tighter hover:bg-white/10 transition-all border border-white/5">
                      View Profile
                    </button>
                  </div>
                </motion.div>
              ))}
              {applications.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Users size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No applications received yet.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'interviews' && (
            <motion.div 
              key="interviews"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {interviews.map((int) => (
                <motion.div 
                  key={int.id} 
                  whileHover={{ scale: 1.01 }}
                  className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5 flex justify-between items-center"
                >
                  <div>
                    <h3 className="font-black text-3xl tracking-tight">{int.candidateName}</h3>
                    <p className="text-blue-400 text-sm font-black uppercase tracking-widest mt-2">{int.role}</p>
                    <div className="flex items-center gap-8 mt-6 text-slate-400 text-sm bg-white/5 p-6 rounded-2xl border border-white/5 font-mono">
                      <span className="flex items-center gap-3"><Calendar size={20} /> {new Date(int.date).toLocaleDateString()}</span>
                      <span className="flex items-center gap-3"><Clock size={20} /> {int.time}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                      int.status === 'SCHEDULED' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-slate-800 text-slate-500 border-white/5'
                    }`}>
                      {int.status}
                    </span>
                  </div>
                </motion.div>
              ))}
              {interviews.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                  <Calendar size={64} className="mx-auto mb-6 opacity-20" />
                  <p className="text-xl font-black uppercase italic tracking-tighter">No interviews scheduled.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Post Job Modal */}
      {showPostJob && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl flex items-center justify-center z-50 p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0a0a0a] w-full max-w-lg rounded-3xl p-10 space-y-8 border border-white/10 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-3xl uppercase italic tracking-tighter">Post New Job</h3>
              <button onClick={() => setShowPostJob(false)} className="text-slate-500 hover:text-white transition-colors"><X size={32} /></button>
            </div>
            
            <div className="space-y-6">
              <input 
                placeholder="Job Title (e.g. Senior Developer)"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-lg font-bold"
                value={newJob.title}
                onChange={(e) => setNewJob({...newJob, title: e.target.value})}
              />
              
              <select 
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-lg font-bold"
                value={newJob.type}
                onChange={(e) => setNewJob({...newJob, type: e.target.value as any})}
              >
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
              </select>

              <input 
                placeholder="Salary Range (e.g. 15k - 25k ETB)"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-lg font-bold"
                value={newJob.salaryRange}
                onChange={(e) => setNewJob({...newJob, salaryRange: e.target.value})}
              />

              <input 
                placeholder="Location (e.g. Addis Ababa / Remote)"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-lg font-bold"
                value={newJob.location}
                onChange={(e) => setNewJob({...newJob, location: e.target.value})}
              />

              <textarea 
                placeholder="Job Description"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors h-32 text-lg font-bold"
                value={newJob.description}
                onChange={(e) => setNewJob({...newJob, description: e.target.value})}
              />

              <textarea 
                placeholder="Requirements (comma separated)"
                className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors h-32 text-lg font-bold"
                value={newJob.requirements}
                onChange={(e) => setNewJob({...newJob, requirements: e.target.value})}
              />
            </div>

            <button 
              onClick={handlePostJob}
              className="w-full py-6 bg-blue-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
            >
              Publish Job
            </button>
          </motion.div>
        </div>
      )}
      {/* Interview Modal */}
      {showInterviewModal && selectedApplication && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl flex items-center justify-center z-50 p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0a0a0a] w-full max-w-md rounded-3xl p-10 space-y-8 border border-white/10"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-3xl uppercase italic tracking-tighter">Schedule Interview</h3>
              <button onClick={() => setShowInterviewModal(false)} className="text-slate-500 hover:text-white transition-colors">
                <X size={32} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Date</label>
                <input 
                  type="date"
                  className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-white text-lg font-bold"
                  value={interviewDetails.date}
                  onChange={(e) => setInterviewDetails({...interviewDetails, date: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Time</label>
                <input 
                  type="time"
                  className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-white text-lg font-bold"
                  value={interviewDetails.time}
                  onChange={(e) => setInterviewDetails({...interviewDetails, time: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Location</label>
                <input 
                  type="text"
                  placeholder="e.g. Office / Remote Link"
                  className="w-full bg-slate-900 p-6 rounded-2xl border border-white/5 outline-none focus:border-blue-500 transition-colors text-white text-lg font-bold"
                  value={interviewDetails.location}
                  onChange={(e) => setInterviewDetails({...interviewDetails, location: e.target.value})}
                />
              </div>
            </div>

            <button 
              onClick={handleScheduleInterview}
              disabled={!interviewDetails.date || !interviewDetails.time || !interviewDetails.location}
              className="w-full py-6 mt-6 bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 rounded-2xl font-black text-xl uppercase italic tracking-tighter transition-all shadow-lg shadow-blue-500/20"
            >
              Confirm Schedule
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default EmployerDashboard;
