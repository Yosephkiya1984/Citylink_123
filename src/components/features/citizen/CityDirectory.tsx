import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Search, MapPin, Star, ChevronRight, Phone, ShieldCheck } from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { MERCHANT_TYPES, T } from '../../../constants/merchantTypes';
import { UserProfile } from '../../../types';
import { useTranslation } from 'react-i18next';

const CityDirectory: React.FC = () => {
  const { t } = useTranslation();
  const { setView, setSelectedMerchant } = useGlobalState();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [merchants, setMerchants] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (selectedCategory) {
      loadMerchants(selectedCategory);
    }
  }, [selectedCategory]);

  const loadMerchants = async (type: string) => {
    setLoading(true);
    try {
      const data = await api.getMerchants(type);
      setMerchants(data);
    } catch (err) {
      console.error("Failed to load merchants", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredMerchants = merchants.filter(m => {
    const name = m.merchant_name || m.name || '';
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleMerchantClick = (merchant: UserProfile) => {
    setSelectedMerchant(merchant);
    switch (merchant.merchant_type) {
      case 'supermarket':
      case 'seller':
        setView('marketplace');
        break;
      case 'property':
      case 'delala':
        setView('delala');
        break;
      case 'ekub':
        setView('ekub');
        break;
      case 'bus':
        setView('transport_hub');
        break;
      case 'parking':
        setView('parking_citizen_hub');
        break;
      case 'education':
        setView('school_fees');
        break;
      case 'restaurant':
      case 'salon':
      case 'clinic':
      case 'garage':
      case 'hotel':
      case 'event_venue':
      case 'logistics':
      case 'gym_fitness':
        setView('merchant_storefront');
        break;
      default:
        setView('merchant_storefront');
        break;
    }
  };

  if (selectedCategory) {
    const categoryConfig = MERCHANT_TYPES.find(m => m.id === selectedCategory);
    
    return (
      <div className="min-h-screen bg-[#020617] text-white pb-24">
        <div className="sticky top-0 z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/10 p-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedCategory(null)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                style={{ backgroundColor: `${categoryConfig?.color}22`, color: categoryConfig?.color }}
              >
                {categoryConfig?.icon}
              </div>
              <h1 className="text-xl font-bold">{categoryConfig?.label}</h1>
            </div>
          </div>
          
          <div className="mt-4 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text"
              placeholder={`Search ${categoryConfig?.label.toLowerCase()}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded-2xl py-3 pl-12 pr-4 outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

        <div className="p-4 space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredMerchants.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <div className="text-4xl mb-4 opacity-50">{categoryConfig?.icon}</div>
              <p>No verified {categoryConfig?.label.toLowerCase()} found yet.</p>
            </div>
          ) : (
            filteredMerchants.map((merchant) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={merchant.id}
                onClick={() => handleMerchantClick(merchant)}
                className="bg-slate-900 border border-white/10 rounded-2xl p-4 flex gap-4 cursor-pointer hover:border-emerald-500/50 transition-colors"
              >
                <div 
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                  style={{ backgroundColor: `${categoryConfig?.color}11`, border: `1px solid ${categoryConfig?.color}33` }}
                >
                  {categoryConfig?.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg truncate pr-2">{merchant.merchant_name || merchant.name}</h3>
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
                    <button className="ml-auto flex items-center gap-2 text-sm text-blue-400 font-medium hover:text-blue-300">
                      <Phone size={14} /> Contact
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white pb-24">
      <div className="sticky top-0 z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/10 p-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setView('home')}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-xl font-bold">City Directory</h1>
        </div>
      </div>

      <div className="p-4">
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-6 mb-6 border border-indigo-500/20 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-20">
            <Search size={100} />
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold mb-2">Find Local Services</h2>
            <p className="text-indigo-200 text-sm mb-4">Discover verified businesses, clinics, schools, and more in Addis Ababa.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {MERCHANT_TYPES.filter(mt => mt.id !== 'delala').map((mt) => (
            <button
              key={mt.id}
              onClick={() => setSelectedCategory(mt.id)}
              className="bg-slate-900 border border-white/5 rounded-2xl p-4 text-left hover:bg-slate-800 transition-colors group flex flex-col gap-3"
            >
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform"
                style={{ backgroundColor: `${mt.color}22`, color: mt.color }}
              >
                {mt.icon}
              </div>
              <div>
                <h3 className="font-bold text-sm">{mt.label}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">{mt.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CityDirectory;
