import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, Car, Sofa, Plus, Search, MapPin, 
  DollarSign, Filter, Star, MessageSquare, 
  LogOut, Briefcase, UserCheck, CheckCircle2, X, Send, Paperclip, Mic, Image as ImageIcon, Video, List, User
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { DelalaListing, SourcingRequest, DelalaProfile } from '../../../types';

const DelalaDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'listings' | 'requests' | 'profile' | 'messages'>('listings');
  const [listings, setListings] = useState<DelalaListing[]>([]);
  const [requests, setRequests] = useState<SourcingRequest[]>([]);
  const [delalaProfile, setDelalaProfile] = useState<DelalaProfile | null>(null);
  const [showAddListing, setShowAddListing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [chatOpen, setChatOpen] = useState(false);

  // New Listing Form State
  const [newListing, setNewListing] = useState({
    title: '',
    category: 'HOUSE_RENT',
    price: 0,
    location: '',
    description: '',
    isNegotiable: true,
    images: [] as string[]
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (profile?.id) {
      fetchData();
      if (activeTab === 'messages') {
        fetchConversations();
      }
    }
  }, [profile?.id, activeTab]);

  const fetchConversations = async () => {
    if (!profile) return;
    try {
      const messages = await api.getDelalaMessages(profile.id);
      if (Array.isArray(messages)) {
        const convMap = new Map();
        messages.forEach((msg: any) => {
          const partnerId = msg.sender_id === profile.id ? msg.receiver_id : msg.sender_id;
          if (!convMap.has(partnerId)) {
            convMap.set(partnerId, {
              partnerId,
              lastMessage: msg,
              unreadCount: (msg.receiver_id === profile.id && !msg.is_read) ? 1 : 0
            });
          } else {
            const conv = convMap.get(partnerId);
            if (new Date(msg.created_at) > new Date(conv.lastMessage.created_at)) {
              conv.lastMessage = msg;
            }
            if (msg.receiver_id === profile.id && !msg.is_read) {
              conv.unreadCount++;
            }
          }
        });
        setConversations(Array.from(convMap.values()).sort((a, b) => 
          new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
        ));
      }
    } catch (error) {
      console.error("Failed to fetch conversations", error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'listings') {
        // In a real app, we'd filter by merchant ID. Assuming API returns all for now or we filter client side
        const res = await api.getDelalaListings({ delalaId: profile?.id });
        setListings(res || []);
      } else if (activeTab === 'requests') {
        const res = await api.getSourcingRequests();
        setRequests(res || []);
      } else if (activeTab === 'profile') {
        const res = await api.getDelalaProfile(profile?.id || '');
        setDelalaProfile(res);
      }
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await api.uploadFile(file);
      if (res && res.url) {
        setNewListing(prev => ({
          ...prev,
          images: [...prev.images, res.url]
        }));
      }
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateListing = async () => {
    try {
      await api.createDelalaListing({
        delalaId: profile?.id,
        ...newListing,
        images: newListing.images
      });
      setShowAddListing(false);
      fetchData();
      setNewListing({
        title: '',
        category: 'HOUSE_RENT',
        price: 0,
        location: '',
        description: '',
        isNegotiable: true,
        images: []
      });
    } catch (e) {
      alert('Failed to create listing');
    }
  };

  const getCategoryIcon = (cat: string) => {
    if (cat.includes('HOUSE')) return <Home size={16} />;
    if (cat.includes('CAR')) return <Car size={16} />;
    return <Sofa size={16} />;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-24">
      {/* Header */}
      <div className="bg-[#0a0a0a] border-b border-white/5 sticky top-0 z-20 px-8 py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Delala Hub</h1>
            <p className="text-slate-500 text-sm mt-1">Manage your property listings & client requests</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 border border-blue-500/20">
              <Briefcase size={24} />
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
          {(['listings', 'messages', 'requests', 'profile'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-4 rounded-xl font-bold whitespace-nowrap transition-all capitalize flex items-center gap-3 relative ${
                activeTab === tab ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-white/5 rounded-xl border border-white/10"
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                {tab === 'messages' && <MessageSquare size={18} />}
                {tab === 'listings' && <List size={18} />}
                {tab === 'requests' && <Search size={18} />}
                {tab === 'profile' && <User size={18} />}
                {tab}
                {tab === 'messages' && conversations.some(c => c.unreadCount > 0) && (
                  <span className="w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'messages' && (
              <div className="space-y-4">
                {conversations.length > 0 ? (
                  conversations.map((conv) => (
                    <motion.div 
                      key={conv.partnerId}
                      whileHover={{ scale: 1.01 }}
                      onClick={() => {
                        setSelectedConversation(conv);
                        setChatOpen(true);
                      }}
                      className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 flex items-center gap-6 cursor-pointer hover:border-white/10 transition-colors"
                    >
                      <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-2xl font-bold text-slate-500 border border-white/5">
                        {conv.partnerId.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-2">
                          <p className="font-bold text-lg truncate">User {conv.partnerId.substring(0, 8)}</p>
                          <p className="text-xs text-slate-500 font-mono">{new Date(conv.lastMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                        <p className="text-sm text-slate-400 truncate">{conv.lastMessage.content}</p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-xs font-bold shadow-lg shadow-blue-600/20">
                          {conv.unreadCount}
                        </div>
                      )}
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                    <MessageSquare size={64} className="mx-auto mb-6 opacity-20" />
                    <p className="text-lg font-medium">No messages yet.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'listings' && (
              <div className="space-y-8">
                <button 
                  onClick={() => setShowAddListing(true)}
                  className="w-full py-5 bg-blue-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all"
                >
                  <Plus size={22} /> Post New Property Listing
                </button>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {listings.map((listing) => (
                    <motion.div 
                      key={listing.id} 
                      whileHover={{ y: -5 }}
                      className="bg-[#0a0a0a] rounded-3xl border border-white/5 overflow-hidden group"
                    >
                      <div className="h-64 bg-slate-900 relative">
                        <img src={listing.images[0]} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" referrerPolicy="no-referrer" />
                        <div className="absolute top-4 right-4 bg-black/60 backdrop-blur px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">
                          {listing.status}
                        </div>
                      </div>
                      <div className="p-8 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 text-blue-400 text-[10px] font-bold uppercase tracking-widest mb-2">
                              {getCategoryIcon(listing.category)} {listing.category.replace('_', ' ')}
                            </div>
                            <h3 className="text-xl font-bold truncate">{listing.title}</h3>
                          </div>
                        </div>
                        <p className="text-emerald-500 font-mono font-bold text-2xl">ETB {listing.price.toLocaleString()}</p>
                        <div className="flex items-center gap-3 text-slate-400 text-sm">
                          <MapPin size={16} /> {listing.location || 'Addis Ababa'}
                        </div>
                        <div className="pt-6 flex gap-4">
                          <button className="flex-1 py-4 bg-white/5 rounded-2xl text-sm font-bold hover:bg-white/10 transition-colors">Edit</button>
                          <button className="flex-1 py-4 bg-white/5 rounded-2xl text-sm font-bold hover:bg-white/10 transition-colors">Mark Sold</button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {listings.length === 0 && !loading && (
                    <div className="col-span-full text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                      <Home size={64} className="mx-auto mb-6 opacity-20" />
                      <p className="text-lg font-medium">No listings active. Post one to get started.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-8">
                <div className="bg-blue-600/10 border border-blue-500/20 p-8 rounded-3xl flex items-center gap-6">
                  <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500">
                    <Search size={32} />
                  </div>
                  <div>
                    <p className="font-bold text-xl text-blue-400">Market Demand</p>
                    <p className="text-sm text-slate-400 mt-1">Live requests from citizens looking for properties.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {requests.map((req) => (
                    <motion.div 
                      key={req.id} 
                      whileHover={{ scale: 1.01 }}
                      className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 space-y-6 hover:border-white/10 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-5">
                          <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center font-bold text-2xl text-slate-500 border border-white/5">
                            {req.citizen?.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <p className="font-bold text-lg">{req.citizen?.name || 'Anonymous'}</p>
                            <p className="text-sm text-slate-500 mt-1">Looking for: <span className="text-white font-bold">{req.category}</span></p>
                          </div>
                        </div>
                        <span className="text-sm text-slate-500 font-mono">{new Date(req.createdAt).toLocaleDateString()}</span>
                      </div>
                      
                      <p className="text-slate-300 text-sm leading-relaxed bg-white/5 p-6 rounded-2xl">
                        "{req.description}"
                      </p>

                      <div className="flex justify-between items-center pt-2">
                        <div className="text-lg font-mono text-emerald-500 font-bold">
                          Budget: ETB {req.budgetMin?.toLocaleString()} - {req.budgetMax?.toLocaleString()}
                        </div>
                        <button className="px-8 py-4 bg-blue-600 text-white rounded-2xl text-sm font-bold uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
                          Contact
                        </button>
                      </div>
                    </motion.div>
                  ))}
                  {requests.length === 0 && !loading && (
                    <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                      <Search size={64} className="mx-auto mb-6 opacity-20" />
                      <p className="text-lg font-medium">No active sourcing requests.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="space-y-10">
                <div className="bg-[#0a0a0a] p-12 rounded-[3rem] border border-white/5 text-center space-y-8">
                  <div className="w-32 h-32 bg-slate-900 rounded-full mx-auto flex items-center justify-center text-5xl font-bold text-slate-500 border-4 border-[#050505] shadow-2xl">
                    {profile?.name?.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold">{profile?.merchant_name || profile?.name}</h2>
                    <div className="flex items-center justify-center gap-4 mt-4">
                      <span className="px-6 py-2 bg-blue-600/10 text-blue-500 rounded-full text-xs font-bold uppercase tracking-widest border border-blue-600/20">
                        {delalaProfile?.tier || 'NEIGHBORHOOD'} AGENT
                      </span>
                      {delalaProfile?.isVerified && (
                        <span className="px-6 py-2 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 border border-emerald-500/20">
                          <CheckCircle2 size={16} /> Verified
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-8 pt-10 border-t border-white/5">
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Rating</p>
                      <div className="flex items-center justify-center gap-2 text-amber-500 font-bold text-3xl mt-3">
                        <Star size={24} fill="currentColor" /> {delalaProfile?.rating || 'N/A'}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Reviews</p>
                      <p className="font-bold text-3xl mt-3">{delalaProfile?.reviewCount || 0}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Deposit</p>
                      <p className="font-bold text-3xl mt-3 text-emerald-500 font-mono">ETB {delalaProfile?.depositAmount?.toLocaleString() || 0}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0a0a0a] p-10 rounded-3xl border border-white/5">
                  <h3 className="font-bold text-xl mb-8">Verification Status</h3>
                  <div className="flex items-center gap-8">
                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center ${delalaProfile?.isVerified ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-900 text-slate-500'}`}>
                      <UserCheck size={40} />
                    </div>
                    <div>
                      <p className="font-bold text-xl">{delalaProfile?.isVerified ? 'Verified Agent' : 'Verification Pending'}</p>
                      <p className="text-sm text-slate-400 mt-2 max-w-md">
                        {delalaProfile?.isVerified 
                          ? 'You are a trusted agent on the platform.' 
                          : 'Complete your profile and deposit to get verified.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Add Listing Modal */}
      {showAddListing && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0a0a0a] w-full max-w-2xl rounded-3xl p-10 space-y-8 border border-white/10 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-3xl">New Listing</h3>
              <button onClick={() => setShowAddListing(false)} className="text-slate-400 hover:text-white transition-colors"><X size={32} /></button>
            </div>
            
            <div className="space-y-6">
              <input 
                placeholder="Title (e.g. 2 Bedroom Condo)"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:border-blue-500/50 outline-none transition-colors"
                value={newListing.title}
                onChange={(e) => setNewListing({...newListing, title: e.target.value})}
              />
              
              <select 
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:border-blue-500/50 outline-none transition-colors appearance-none"
                value={newListing.category}
                onChange={(e) => setNewListing({...newListing, category: e.target.value})}
              >
                <option value="HOUSE_RENT">House for Rent</option>
                <option value="HOUSE_SALE">House for Sale</option>
                <option value="CAR_RENT">Car Rental</option>
                <option value="CAR_SALE">Car Sale</option>
                <option value="FURNITURE">Furniture</option>
                <option value="OTHER">Other</option>
              </select>

              <input 
                type="number"
                placeholder="Price (ETB)"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:border-blue-500/50 outline-none transition-colors"
                value={newListing.price || ''}
                onChange={(e) => setNewListing({...newListing, price: parseFloat(e.target.value)})}
              />

              <input 
                placeholder="Location (e.g. Bole, Addis Ababa)"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:border-blue-500/50 outline-none transition-colors"
                value={newListing.location}
                onChange={(e) => setNewListing({...newListing, location: e.target.value})}
              />

              <textarea 
                placeholder="Description"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:border-blue-500/50 outline-none transition-colors h-32 resize-none"
                value={newListing.description}
                onChange={(e) => setNewListing({...newListing, description: e.target.value})}
              />

              <div className="space-y-4">
                <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Images</label>
                <div className="flex flex-wrap gap-4 mb-4">
                  {newListing.images.map((img, idx) => (
                    <div key={idx} className="relative w-24 h-24 rounded-2xl overflow-hidden border border-white/10">
                      <img src={img} alt={`Upload ${idx}`} className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setNewListing(prev => ({...prev, images: prev.images.filter((_, i) => i !== idx)}))}
                        className="absolute top-2 right-2 bg-black/50 rounded-full p-1 hover:bg-red-500/80"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  {uploadingImage && (
                    <div className="w-24 h-24 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800/50">
                      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                <label className="flex items-center justify-center w-full p-6 border-2 border-dashed border-white/10 rounded-2xl cursor-pointer hover:border-blue-500/50 transition-colors bg-white/5">
                  <div className="flex items-center gap-3 text-slate-400">
                    <ImageIcon size={24} />
                    <span>Upload Image</span>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
              </div>

              <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl">
                <input 
                  type="checkbox"
                  checked={newListing.isNegotiable}
                  onChange={(e) => setNewListing({...newListing, isNegotiable: e.target.checked})}
                  className="w-6 h-6 accent-blue-500"
                />
                <span className="text-sm font-bold">Price is Negotiable</span>
              </div>
            </div>

            <button 
              onClick={handleCreateListing}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
            >
              Post Listing
            </button>
          </motion.div>
        </div>
      )}

      {/* Chat Modal */}
      {chatOpen && selectedConversation && (
        <ChatModal 
          conversation={selectedConversation} 
          onClose={() => {
            setChatOpen(false);
            setSelectedConversation(null);
            fetchConversations();
          }} 
        />
      )}
    </div>
  );
};

const ChatModal: React.FC<{ conversation: any, onClose: () => void }> = ({ conversation, onClose }) => {
  const { profile } = useGlobalState();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [conversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    if (!profile) return;
    try {
      const data = await api.getDelalaMessages(profile.id, conversation.partnerId);
      if (Array.isArray(data)) {
        setMessages(data);
        // Mark as read
        const unread = data.some(m => m.receiver_id === profile.id && !m.is_read);
        if (unread) {
          await api.markDelalaMessagesAsRead(profile.id, conversation.partnerId);
        }
      }
    } catch (error) {
      console.error("Failed to fetch messages", error);
    }
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !profile) return;
    setLoading(true);
    try {
      await api.sendDelalaMessage({
        sender_id: profile.id,
        receiver_id: conversation.partnerId,
        content: newMessage,
      });
      setNewMessage('');
      fetchMessages();
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    
    setLoading(true);
    try {
      const { url } = await api.uploadFile(file);
      await api.sendDelalaMessage({
        sender_id: profile.id,
        receiver_id: conversation.partnerId,
        content: `[FILE:${file.type.split('/')[0]}] ${url}`,
      });
      fetchMessages();
    } catch (error) {
      console.error("Failed to upload file", error);
      alert("Failed to upload file");
    } finally {
      setLoading(false);
    }
  };

  const renderMessageContent = (content: string) => {
    if (content.startsWith('[FILE:image]')) {
      const url = content.replace('[FILE:image]', '').trim();
      return <img src={url} alt="Shared image" className="max-w-[200px] rounded-lg" />;
    }
    if (content.startsWith('[FILE:video]')) {
      const url = content.replace('[FILE:video]', '').trim();
      return <video src={url} controls className="max-w-[200px] rounded-lg" />;
    }
    if (content.startsWith('[FILE:audio]')) {
      const url = content.replace('[FILE:audio]', '').trim();
      return <audio src={url} controls className="max-w-[200px]" />;
    }
    return <p>{content}</p>;
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-slate-900 w-full max-w-lg rounded-3xl border border-white/10 flex flex-col h-[80vh]"
      >
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-800 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center font-bold">
              {conversation.partnerId.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold">User {conversation.partnerId.substring(0, 8)}</h3>
              <p className="text-xs text-emerald-500">Online</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-700 rounded-full hover:bg-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.sender_id === profile?.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-2xl ${
                  isMe ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-slate-800 text-slate-200 rounded-tl-sm'
                }`}>
                  {renderMessageContent(msg.content)}
                  <div className={`text-[10px] mt-1 ${isMe ? 'text-blue-200 text-right' : 'text-slate-500'}`}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {isMe && (
                      <span className="ml-1">
                        {msg.is_read ? '✓✓' : '✓'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-white/10 bg-slate-800 rounded-b-3xl">
          <div className="flex items-center gap-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileUpload}
              accept="image/*,video/*,audio/*"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 bg-slate-700 rounded-full text-slate-400 hover:text-white transition-colors"
              disabled={loading}
            >
              <Paperclip size={20} />
            </button>
            <input 
              type="text"
              placeholder="Type a message..."
              className="flex-1 bg-slate-900 p-3 rounded-full border border-white/10 outline-none"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              disabled={loading}
            />
            <button 
              onClick={handleSend}
              disabled={!newMessage.trim() || loading}
              className="p-3 bg-blue-600 rounded-full text-white disabled:opacity-50 hover:bg-blue-700 transition-colors"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default DelalaDashboard;
