import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Search, Filter, MapPin, Camera, Star, MessageSquare, ShieldCheck, Plus, Home, Car, Armchair, Briefcase, ArrowLeft, X, Send, Mic, Image as ImageIcon, Video, Square } from 'lucide-react';
import { api } from '../../../services/api';
import { useGlobalState } from '../../context/GlobalStateContext';
import { DelalaListing } from '../../../types';

const DelalaHub: React.FC = () => {
  const { setView, profile, selectedMerchant, setSelectedMerchant } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'browse' | 'merchants' | 'request' | 'activity'>('browse');
  const [listings, setListings] = useState<DelalaListing[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState<DelalaListing | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (activeTab === 'browse') {
      fetchListings();
    } else if (activeTab === 'merchants') {
      fetchMerchants();
    }
    fetchUnreadCount();
    
    // Poll for new messages every 10 seconds
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, [activeTab, filterCategory, searchQuery, profile, selectedMerchant]);

  const fetchMerchants = async () => {
    setLoading(true);
    try {
      const data = await api.getMerchants('delala');
      setMerchants(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch merchants", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    if (!profile) return;
    try {
      const data = await api.getDelalaMessages(profile.id);
      if (Array.isArray(data)) {
        const unread = data.filter((msg: any) => msg.receiver_id === profile.id && !msg.is_read);
        setUnreadCount(unread.length);
      }
    } catch (error) {
      console.error("Failed to fetch unread count", error);
    }
  };

  const fetchListings = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (filterCategory) filters.category = filterCategory;
      if (searchQuery) filters.query = searchQuery;
      if (selectedMerchant) filters.delalaId = selectedMerchant.id;
      
      const data = await api.getDelalaListings(filters);
      setListings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch listings", error);
    } finally {
      setLoading(false);
    }
  };

  const handleContact = (listing: DelalaListing) => {
    setSelectedListing(listing);
    setChatOpen(true);
  };

  const categories = [
    { id: 'HOUSE_RENT', label: 'Rent House', icon: Home },
    { id: 'HOUSE_SALE', label: 'Buy House', icon: Home },
    { id: 'CAR_RENT', label: 'Rent Car', icon: Car },
    { id: 'CAR_SALE', label: 'Buy Car', icon: Car },
    { id: 'FURNITURE', label: 'Furniture', icon: Armchair },
    { id: 'OTHER', label: 'Other', icon: Briefcase },
  ];

  return (
    <div className="pb-24 pt-4 px-4 space-y-6 bg-slate-950 min-h-screen text-white">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => {
          if (selectedMerchant) {
            setSelectedMerchant(null);
            setActiveTab('merchants');
          } else {
            setView('home');
          }
        }} className="p-2 bg-slate-800 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">Delala Hub</h1>
          <p className="text-slate-400 text-xs">Premium Brokerage Network</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-slate-900 rounded-xl">
        <button 
          onClick={() => setActiveTab('browse')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'browse' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500'}`}
        >
          Listings
        </button>
        <button 
          onClick={() => setActiveTab('merchants')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'merchants' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500'}`}
        >
          Brokers
        </button>
        <button 
          onClick={() => setActiveTab('request')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'request' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500'}`}
        >
          Request
        </button>
        <button 
          onClick={() => setActiveTab('activity')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all relative ${activeTab === 'activity' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500'}`}
        >
          Activity
          {unreadCount > 0 && (
            <span className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
          )}
        </button>
      </div>

      {activeTab === 'browse' && (
        <div className="space-y-6">
          {selectedMerchant && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center text-amber-500">
                  🏢
                </div>
                <div>
                  <p className="text-xs text-amber-500/80">Showing listings for</p>
                  <p className="text-sm font-bold text-amber-500">{selectedMerchant.merchant_name || selectedMerchant.name}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedMerchant(null)}
                className="p-2 hover:bg-amber-500/20 rounded-lg text-amber-500 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {/* Search & Filter */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="Search listings..." 
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
              <Filter size={20} />
            </button>
          </div>

          {/* Categories */}
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            <button 
              onClick={() => setFilterCategory('')}
              className={`flex flex-col items-center gap-2 min-w-[70px] p-3 rounded-xl border ${!filterCategory ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-current/10">
                <Filter size={16} />
              </div>
              <span className="text-[10px] font-medium">All</span>
            </button>
            {categories.map(cat => (
              <button 
                key={cat.id}
                onClick={() => setFilterCategory(cat.id)}
                className={`flex flex-col items-center gap-2 min-w-[70px] p-3 rounded-xl border ${filterCategory === cat.id ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-current/10">
                  <cat.icon size={16} />
                </div>
                <span className="text-[10px] font-medium whitespace-nowrap">{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Listings Grid */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p>No listings found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {listings.map(listing => (
                <motion.div 
                  key={listing.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-lg"
                >
                  <div className="relative h-48 bg-slate-800">
                    {listing.images && listing.images.length > 0 ? (
                      <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600">
                        <Camera size={32} />
                      </div>
                    )}
                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-xs font-bold text-white">
                      ETB {listing.price.toLocaleString()}
                    </div>
                    {listing.delala?.isVerified && (
                      <div className="absolute top-3 left-3 bg-emerald-500/90 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1">
                        <ShieldCheck size={12} /> Verified Delala
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-white line-clamp-1">{listing.title}</h3>
                        <p className="text-slate-400 text-xs flex items-center gap-1 mt-1">
                          <MapPin size={12} /> {listing.location || 'Addis Ababa'}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                          <Star size={12} fill="currentColor" /> {listing.delala?.rating || 'New'}
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-500 text-sm line-clamp-2 mb-4">{listing.description}</p>
                    <button 
                      onClick={() => handleContact(listing)}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                    >
                      <MessageSquare size={16} /> Contact Delala
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'merchants' && (
        <div className="space-y-6">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="Search brokers..." 
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : merchants.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p>No brokers found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {merchants.filter(m => (m.merchant_name || m.name || '').toLowerCase().includes(searchQuery.toLowerCase())).map(merchant => (
                <motion.div 
                  key={merchant.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => {
                    setSelectedMerchant(merchant);
                    setActiveTab('browse');
                  }}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-4 cursor-pointer hover:border-amber-500/50 transition-colors"
                >
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 bg-amber-500/10 border border-amber-500/30 text-amber-500">
                    🏢
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-lg text-white truncate pr-2">{merchant.merchant_name || merchant.name}</h3>
                      <div className="flex items-center gap-1 text-amber-400 text-sm flex-shrink-0">
                        <Star size={14} className="fill-current" />
                        <span>4.8</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-slate-400 text-sm mt-1">
                      <MapPin size={14} />
                      <span className="truncate">{merchant.kyb_data?.address || merchant.kyb_data?.office_location || 'Addis Ababa'}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-3">
                      <span className="px-2 py-1 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-wider rounded-lg flex items-center gap-1">
                        <ShieldCheck size={12} /> Verified
                      </span>
                      <button className="ml-auto flex items-center gap-2 text-sm text-amber-400 font-medium hover:text-amber-300">
                        View Listings <ArrowLeft size={14} className="rotate-180" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'request' && (
        <RequestForm />
      )}

      {activeTab === 'activity' && (
        <CitizenMessages />
      )}

      {chatOpen && selectedListing && (
        <ChatModal 
          listing={selectedListing} 
          onClose={() => {
            setChatOpen(false);
            setSelectedListing(null);
          }} 
        />
      )}
    </div>
  );
};

const RequestForm: React.FC = () => {
  const { profile } = useGlobalState();
  const [formData, setFormData] = useState({
    category: 'HOUSE_RENT',
    description: '',
    budgetMin: '',
    budgetMax: '',
    location: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    
    setSubmitting(true);
    try {
      await api.createSourcingRequest({
        citizenId: profile.id,
        ...formData,
        budgetMin: Number(formData.budgetMin),
        budgetMax: Number(formData.budgetMax)
      });
      setSuccess(true);
    } catch (error) {
      console.error("Failed to create request", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500">
          <ShieldCheck size={32} />
        </div>
        <h3 className="text-xl font-bold text-white">Request Broadcasted!</h3>
        <p className="text-slate-400 text-center max-w-xs">
          Verified Delalas in your area have been notified. You will receive offers shortly.
        </p>
        <button 
          onClick={() => setSuccess(false)}
          className="mt-4 px-6 py-2 bg-slate-800 rounded-xl text-white text-sm"
        >
          Post Another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <Plus size={18} className="text-amber-500" />
          I Need a Delala
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Category</label>
            <select 
              className="w-full bg-slate-800 border-none rounded-xl text-white text-sm p-3 focus:ring-1 focus:ring-amber-500"
              value={formData.category}
              onChange={e => setFormData({...formData, category: e.target.value})}
            >
              <option value="HOUSE_RENT">Rent a House</option>
              <option value="HOUSE_SALE">Buy a House</option>
              <option value="CAR_RENT">Rent a Car</option>
              <option value="CAR_SALE">Buy a Car</option>
              <option value="FURNITURE">Furniture</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">What are you looking for?</label>
            <textarea 
              className="w-full bg-slate-800 border-none rounded-xl text-white text-sm p-3 focus:ring-1 focus:ring-amber-500 min-h-[100px]"
              placeholder="e.g., 2 Bedroom condo in Bole, around 30k ETB..."
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Min Budget</label>
              <input 
                type="number" 
                className="w-full bg-slate-800 border-none rounded-xl text-white text-sm p-3 focus:ring-1 focus:ring-amber-500"
                placeholder="0"
                value={formData.budgetMin}
                onChange={e => setFormData({...formData, budgetMin: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Budget</label>
              <input 
                type="number" 
                className="w-full bg-slate-800 border-none rounded-xl text-white text-sm p-3 focus:ring-1 focus:ring-amber-500"
                placeholder="Any"
                value={formData.budgetMax}
                onChange={e => setFormData({...formData, budgetMax: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Preferred Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 text-slate-500" size={16} />
              <input 
                type="text" 
                className="w-full bg-slate-800 border-none rounded-xl text-white text-sm py-3 pl-10 focus:ring-1 focus:ring-amber-500"
                placeholder="e.g., Bole, CMC, Sarbet"
                value={formData.location}
                onChange={e => setFormData({...formData, location: e.target.value})}
              />
            </div>
          </div>
        </div>
      </div>

      <button 
        type="submit"
        disabled={submitting}
        className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50"
      >
        {submitting ? 'Broadcasting...' : 'Broadcast Request'}
      </button>
      
      <p className="text-[10px] text-slate-500 text-center px-4">
        Your phone number will be masked until you accept a Delala's offer.
      </p>
    </form>
  );
};

export default DelalaHub;

const ChatModal: React.FC<{ listing: DelalaListing, onClose: () => void }> = ({ listing, onClose }) => {
  const { profile } = useGlobalState();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile && (listing.delalaId || (listing as any).delala_id)) {
      fetchMessages();
    }
  }, [profile, listing]);

  const fetchMessages = async () => {
    if (!profile) return;
    try {
      const targetId = listing.delalaId || (listing as any).delala_id;
      const data = await api.getDelalaMessages(profile.id, targetId);
      setMessages(data || []);
      
      // Mark as read
      if (targetId) {
        await api.markDelalaMessagesAsRead(profile.id, targetId);
      }
    } catch (error) {
      console.error("Failed to fetch messages", error);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile || !newMessage.trim()) return;

    setLoading(true);
    try {
      const targetId = listing.delalaId || (listing as any).delala_id;
      await api.sendDelalaMessage({
        senderId: profile.id,
        receiverId: targetId,
        listingId: listing.id,
        content: newMessage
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
      const targetId = listing.delalaId || (listing as any).delala_id;
      const res = await api.uploadFile(file);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const content = JSON.stringify({ type, url: res.url });
      
      await api.sendDelalaMessage({
        senderId: profile.id,
        receiverId: targetId,
        listingId: listing.id,
        content
      });
      fetchMessages();
    } catch (error) {
      console.error("Failed to upload file", error);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([audioBlob], 'audio.webm', { type: 'audio/webm' });
        
        setLoading(true);
        try {
          const targetId = listing.delalaId || (listing as any).delala_id;
          const res = await api.uploadFile(file);
          const content = JSON.stringify({ type: 'audio', url: res.url });
          
          await api.sendDelalaMessage({
            senderId: profile?.id,
            receiverId: targetId,
            listingId: listing.id,
            content
          });
          fetchMessages();
        } catch (error) {
          console.error("Failed to upload audio", error);
        } finally {
          setLoading(false);
        }
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      setRecording(false);
    }
  };

  const renderMessageContent = (content: string) => {
    try {
      const parsed = JSON.parse(content);
      if (parsed.type === 'image') {
        return <img src={parsed.url} alt="Shared image" className="max-w-full rounded-lg" />;
      } else if (parsed.type === 'video') {
        return <video src={parsed.url} controls className="max-w-full rounded-lg" />;
      } else if (parsed.type === 'audio') {
        return <audio src={parsed.url} controls className="max-w-full" />;
      }
    } catch (e) {
      // Not JSON, render as text
    }
    return <span>{content}</span>;
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col sm:items-center sm:justify-center bg-slate-900 sm:bg-black/60 sm:backdrop-blur-sm sm:p-4">
      <motion.div 
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full h-[100dvh] sm:max-w-md bg-slate-900 sm:rounded-2xl overflow-hidden flex flex-col sm:h-[600px] sm:border border-slate-800"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <div>
            <h3 className="font-bold text-white">{listing.delala?.user?.name || 'Delala'}</h3>
            <p className="text-xs text-slate-400">Regarding: {listing.title}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm">
              <MessageSquare size={32} className="mb-2 opacity-50" />
              <p>Start a conversation with {listing.delala?.user?.name || 'this Delala'}</p>
            </div>
          ) : (
            messages.map(msg => {
              const isMe = msg.sender_id === profile?.id;
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${isMe ? 'bg-amber-500 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none'}`}>
                    {renderMessageContent(msg.content)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-slate-800 bg-slate-900">
          <form onSubmit={handleSend} className="flex gap-2 items-center">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*,video/*" 
              onChange={handleFileUpload} 
            />
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-slate-400 hover:text-amber-500 transition-colors"
            >
              <ImageIcon size={20} />
            </button>
            
            <input 
              type="text" 
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder="Type a message..." 
              className="flex-1 bg-slate-800 border-none rounded-xl text-white text-sm px-4 py-3 focus:ring-1 focus:ring-amber-500"
            />
            
            {newMessage.trim() ? (
              <button 
                type="submit"
                disabled={loading}
                className="p-3 bg-amber-500 text-white rounded-xl disabled:opacity-50 flex items-center justify-center"
              >
                <Send size={18} />
              </button>
            ) : (
              <button 
                type="button"
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onMouseLeave={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={`p-3 rounded-xl flex items-center justify-center transition-colors ${recording ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-slate-400 hover:text-amber-500'}`}
              >
                {recording ? <Square size={18} /> : <Mic size={18} />}
              </button>
            )}
          </form>
        </div>
      </motion.div>
    </div>
  );
};

const CitizenMessages: React.FC = () => {
  const { profile } = useGlobalState();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      fetchMessages();
    }
  }, [profile]);

  const fetchMessages = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const data = await api.getDelalaMessages(profile.id);
      setMessages(data || []);
    } catch (error) {
      console.error("Failed to fetch messages", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChatMessages = async (otherUserId: string) => {
    if (!profile) return;
    try {
      const data = await api.getDelalaMessages(profile.id, otherUserId);
      setChatMessages(data || []);
    } catch (error) {
      console.error("Failed to fetch chat messages", error);
    }
  };

  const handleSelectChat = async (otherUserId: string) => {
    setSelectedChat(otherUserId);
    await fetchChatMessages(otherUserId);
    if (profile) {
      await api.markDelalaMessagesAsRead(profile.id, otherUserId);
      fetchMessages(); // Refresh to clear unread status in list
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile || !selectedChat || !newMessage.trim()) return;

    setSending(true);
    try {
      await api.sendDelalaMessage({
        senderId: profile.id,
        receiverId: selectedChat,
        content: newMessage
      });
      setNewMessage('');
      fetchChatMessages(selectedChat);
      fetchMessages(); // Refresh the main list too
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile || !selectedChat) return;

    setSending(true);
    try {
      const res = await api.uploadFile(file);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const content = JSON.stringify({ type, url: res.url });
      
      await api.sendDelalaMessage({
        senderId: profile.id,
        receiverId: selectedChat,
        content
      });
      fetchChatMessages(selectedChat);
      fetchMessages();
    } catch (error) {
      console.error("Failed to upload file", error);
    } finally {
      setSending(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([audioBlob], 'audio.webm', { type: 'audio/webm' });
        
        setSending(true);
        try {
          const res = await api.uploadFile(file);
          const content = JSON.stringify({ type: 'audio', url: res.url });
          
          await api.sendDelalaMessage({
            senderId: profile?.id,
            receiverId: selectedChat,
            content
          });
          fetchChatMessages(selectedChat!);
          fetchMessages();
        } catch (error) {
          console.error("Failed to upload audio", error);
        } finally {
          setSending(false);
        }
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      setRecording(false);
    }
  };

  const renderMessageContent = (content: string) => {
    try {
      const parsed = JSON.parse(content);
      if (parsed.type === 'image') {
        return <img src={parsed.url} alt="Shared image" className="max-w-full rounded-lg" />;
      } else if (parsed.type === 'video') {
        return <video src={parsed.url} controls className="max-w-full rounded-lg" />;
      } else if (parsed.type === 'audio') {
        return <audio src={parsed.url} controls className="max-w-full" />;
      }
    } catch (e) {
      // Not JSON, render as text
    }
    return <span>{content}</span>;
  };

  // Group messages by conversation partner
  const conversations = React.useMemo(() => {
    if (!profile) return [];
    const map = new Map<string, any>();
    
    messages.forEach(msg => {
      const otherId = msg.sender_id === profile.id ? msg.receiver_id : msg.sender_id;
      if (!map.has(otherId) || new Date(msg.created_at) > new Date(map.get(otherId).created_at)) {
        map.set(otherId, msg);
      }
    });
    
    return Array.from(map.values()).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [messages, profile]);

  if (loading && messages.length === 0) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (selectedChat) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 flex flex-col h-[600px] max-h-[70vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <button 
            onClick={() => setSelectedChat(null)}
            className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h3 className="font-bold text-white">Delala</h3>
            <p className="text-xs text-slate-400">ID: {selectedChat.substring(0, 8)}...</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatMessages.map(msg => {
            const isMe = msg.sender_id === profile?.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${isMe ? 'bg-amber-500 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none'}`}>
                  {renderMessageContent(msg.content)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 rounded-b-2xl">
          <form onSubmit={handleSend} className="flex gap-2 items-center">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*,video/*" 
              onChange={handleFileUpload} 
            />
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-slate-400 hover:text-amber-500 transition-colors"
            >
              <ImageIcon size={20} />
            </button>
            
            <input 
              type="text" 
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder="Type a message..." 
              className="flex-1 bg-slate-800 border-none rounded-xl text-white text-sm px-4 py-3 focus:ring-1 focus:ring-amber-500"
            />
            
            {newMessage.trim() ? (
              <button 
                type="submit"
                disabled={sending}
                className="p-3 bg-amber-500 text-white rounded-xl disabled:opacity-50 flex items-center justify-center"
              >
                <Send size={18} />
              </button>
            ) : (
              <button 
                type="button"
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onMouseLeave={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={`p-3 rounded-xl flex items-center justify-center transition-colors ${recording ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-slate-400 hover:text-amber-500'}`}
              >
                {recording ? <Square size={18} /> : <Mic size={18} />}
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {conversations.length === 0 ? (
        <div className="text-center py-12 text-slate-500 bg-slate-900 rounded-2xl border border-slate-800">
          <MessageSquare size={32} className="mx-auto mb-3 opacity-50" />
          <p>No messages yet.</p>
          <p className="text-xs mt-1">When you contact a Delala, messages will appear here.</p>
        </div>
      ) : (
        conversations.map(msg => {
          const otherId = msg.sender_id === profile?.id ? msg.receiver_id : msg.sender_id;
          const isUnread = msg.receiver_id === profile?.id && !msg.is_read;
          
          return (
            <button 
              key={msg.id}
              onClick={() => handleSelectChat(otherId)}
              className="w-full bg-slate-900 rounded-2xl p-4 border border-slate-800 flex items-center gap-4 hover:bg-slate-800/50 transition-colors text-left"
            >
              <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 flex-shrink-0">
                <MessageSquare size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-white truncate">Delala ({otherId.substring(0, 4)})</h3>
                  <span className="text-xs text-slate-500 whitespace-nowrap ml-2">
                    {new Date(msg.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className={`text-sm truncate ${isUnread ? 'text-white font-medium' : 'text-slate-400'}`}>
                  {msg.sender_id === profile?.id ? 'You: ' : ''}
                  {(() => {
                    try {
                      const p = JSON.parse(msg.content);
                      return p.type === 'image' ? '📷 Image' : p.type === 'video' ? '🎥 Video' : p.type === 'audio' ? '🎤 Voice message' : msg.content;
                    } catch {
                      return msg.content;
                    }
                  })()}
                </p>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};
