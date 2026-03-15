import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Star, MapPin, Phone, ShieldCheck, ShoppingBag, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { MERCHANT_TYPES } from '../../../constants/merchantTypes';

const MerchantStorefront: React.FC = () => {
  const { setView, selectedMerchant, profile } = useGlobalState();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingState, setBookingState] = useState<{
    itemId: string | null;
    quantity: number;
    status: 'idle' | 'loading' | 'success';
  }>({ itemId: null, quantity: 1, status: 'idle' });

  const categoryConfig = MERCHANT_TYPES.find(m => m.id === selectedMerchant?.merchant_type);

  useEffect(() => {
    if (selectedMerchant?.id) {
      fetchItems();
    }
  }, [selectedMerchant?.id]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      // We reuse the marketplace products endpoint since all merchants store their offerings there
      const data = await api.getMerchantProducts(selectedMerchant!.id);
      setItems(data || []);
    } catch (err) {
      console.error("Failed to fetch merchant items", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (item: any) => {
    if (!profile) {
      alert("Please log in to continue.");
      return;
    }

    setBookingState({ itemId: item.id, quantity: 1, status: 'loading' });
    try {
      // We reuse the marketplace orders endpoint for all bookings/orders
      await api.createOrder(
        profile.id,
        item.id,
        1,
        'In-person / Digital'
      );
      setBookingState({ itemId: item.id, quantity: 1, status: 'success' });
      
      setTimeout(() => {
        setBookingState({ itemId: null, quantity: 1, status: 'idle' });
      }, 3000);
    } catch (err) {
      console.error("Failed to process request", err);
      alert("Failed to process your request. Please try again.");
      setBookingState({ itemId: null, quantity: 1, status: 'idle' });
    }
  };

  if (!selectedMerchant) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <button onClick={() => setView('city_directory')} className="text-emerald-500 flex items-center gap-2">
          <ArrowLeft /> Back to Directory
        </button>
      </div>
    );
  }

  // Determine terminology based on merchant type
  const isBooking = ['salon', 'clinic', 'garage', 'hotel', 'event_venue', 'gym_fitness', 'education'].includes(selectedMerchant.merchant_type || '');
  const actionText = isBooking ? 'Book Now' : 'Order Now';
  const actionIcon = isBooking ? <Calendar size={18} /> : <ShoppingBag size={18} />;
  const itemLabel = isBooking ? 'Services' : 'Menu / Items';

  return (
    <div className="min-h-screen bg-[#020617] text-white pb-24">
      {/* Header & Cover */}
      <div className="relative h-64 bg-slate-900">
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] to-transparent z-10" />
        <div 
          className="absolute inset-0 opacity-30"
          style={{ backgroundColor: categoryConfig?.color || '#10b981' }}
        />
        
        <div className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-center">
          <button 
            onClick={() => setView('city_directory')}
            className="w-10 h-10 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 p-6 translate-y-1/2 flex items-end gap-6">
          <div 
            className="w-24 h-24 rounded-3xl flex items-center justify-center text-4xl shadow-2xl border-4 border-[#020617] flex-shrink-0"
            style={{ backgroundColor: `${categoryConfig?.color}22`, color: categoryConfig?.color }}
          >
            {categoryConfig?.icon}
          </div>
          <div className="pb-2">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-500 text-[10px] font-bold uppercase tracking-wider rounded flex items-center gap-1">
                <ShieldCheck size={10} /> Verified
              </span>
              <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                <Star size={12} className="fill-current" /> 4.8
              </div>
            </div>
            <h1 className="text-3xl font-black tracking-tight">{selectedMerchant.merchant_name || selectedMerchant.name}</h1>
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="pt-16 px-6 max-w-3xl mx-auto">
        <div className="flex flex-wrap gap-4 text-sm text-slate-400 mb-8">
          <div className="flex items-center gap-2 bg-slate-900/50 px-4 py-2 rounded-xl border border-white/5">
            <MapPin size={16} className="text-slate-500" />
            {selectedMerchant.kyb_data?.address || selectedMerchant.kyb_data?.office_location || 'Addis Ababa'}
          </div>
          <div className="flex items-center gap-2 bg-slate-900/50 px-4 py-2 rounded-xl border border-white/5">
            <Phone size={16} className="text-slate-500" />
            {selectedMerchant.phone}
          </div>
          <div className="flex items-center gap-2 bg-slate-900/50 px-4 py-2 rounded-xl border border-white/5">
            <Clock size={16} className="text-slate-500" />
            Open Now (8:00 AM - 8:00 PM)
          </div>
        </div>

        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          {itemLabel}
        </h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/30 rounded-3xl border border-white/5">
            <div className="text-4xl mb-4 opacity-20 flex justify-center">{categoryConfig?.icon}</div>
            <p className="text-slate-400">This merchant hasn't added any {itemLabel.toLowerCase()} yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <div key={item.id} className="bg-slate-900 p-5 rounded-2xl border border-white/5 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg">{item.name}</h3>
                  <span className="font-mono font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-lg text-sm">
                    ETB {item.price.toLocaleString()}
                  </span>
                </div>
                
                <p className="text-slate-400 text-sm mb-4 flex-1">{item.description}</p>
                
                {/* Show specific attributes based on what the merchant added */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {item.duration && (
                    <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300">{item.duration}</span>
                  )}
                  {item.capacity && (
                    <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300">Capacity: {item.capacity}</span>
                  )}
                  {item.type && (
                    <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300">{item.type}</span>
                  )}
                </div>

                <button
                  onClick={() => handleAction(item)}
                  disabled={bookingState.status !== 'idle' && bookingState.itemId === item.id}
                  className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                    bookingState.itemId === item.id && bookingState.status === 'success'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}
                >
                  {bookingState.itemId === item.id ? (
                    bookingState.status === 'loading' ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : bookingState.status === 'success' ? (
                      <>
                        <CheckCircle2 size={18} /> Confirmed!
                      </>
                    ) : (
                      <>
                        {actionIcon} {actionText}
                      </>
                    )
                  ) : (
                    <>
                      {actionIcon} {actionText}
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MerchantStorefront;
