
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Utensils, Search, MapPin, Star, Clock, Users, ChevronRight, Calendar, Info, ShoppingBag, ArrowLeft } from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { Restaurant, RestaurantTable } from '../../../types';

export const RestaurantCitizenHub: React.FC = () => {
  const { profile, setView } = useGlobalState();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [bookingStep, setBookingStep] = useState<'list' | 'details' | 'table' | 'confirm'>('list');
  const [selectedTable, setSelectedTable] = useState<RestaurantTable | null>(null);
  const [guestCount, setGuestCount] = useState(2);
  const [bookingTime, setBookingTime] = useState('');

  const categories = ['All', 'Traditional', 'Cafe', 'Italian', 'Fast Food', 'Fine Dining'];

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const data = await api.getRestaurants();
      setRestaurants(data);
    } catch (err) {
      console.error("Failed to fetch restaurants:", err);
    } finally {
      setLoading(false);
    }
  };

  const [menuItems, setMenuItems] = useState<any[]>([]);

  const fetchTables = async (restaurantId: string) => {
    try {
      const data = await api.getRestaurantTables(restaurantId);
      setTables(data);
    } catch (err) {
      console.error("Failed to fetch tables:", err);
    }
  };

  const fetchMenu = async (merchantId: string) => {
    try {
      const data = await api.getMerchantProducts(merchantId);
      setMenuItems(data || []);
    } catch (err) {
      console.error("Failed to fetch menu:", err);
    }
  };

  const handleSelectRestaurant = (restaurant: Restaurant) => {
    setSelectedRestaurant(restaurant);
    setBookingStep('details');
    fetchTables(restaurant.id);
    fetchMenu(restaurant.merchantId);
  };

  const handleBooking = async () => {
    if (!profile || !selectedRestaurant || !selectedTable || !bookingTime) return;

    try {
      await api.createRestaurantBooking(selectedRestaurant.id, {
        userId: profile.id,
        tableId: selectedTable.id,
        bookingTime: new Date(bookingTime).toISOString(),
        guestCount
      });
      setView('wallet'); // Or a booking success view
    } catch (err) {
      console.error("Booking failed:", err);
      alert("Booking failed. Please try again.");
    }
  };

  const filteredRestaurants = restaurants.filter(r => 
    (selectedCategory === 'All' || r.category === selectedCategory) &&
    (r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     r.description?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-24">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {bookingStep !== 'list' && (
            <button 
              onClick={() => {
                if (bookingStep === 'details') setBookingStep('list');
                else if (bookingStep === 'table') setBookingStep('details');
                else if (bookingStep === 'confirm') setBookingStep('table');
              }}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-slate-600" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dining & Cafes</h1>
            <p className="text-slate-500">Book a table or order from your favorite spots</p>
          </div>
        </div>
        <div className="bg-emerald-100 p-3 rounded-full">
          <Utensils className="text-emerald-600 w-6 h-6" />
        </div>
      </header>

      {bookingStep === 'list' && (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search restaurants, cafes, or cuisines..."
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                  selectedCategory === cat 
                    ? 'bg-emerald-600 text-white shadow-md' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRestaurants.map(restaurant => (
              <motion.div
                key={restaurant.id}
                layoutId={restaurant.id}
                onClick={() => handleSelectRestaurant(restaurant)}
                className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="h-40 relative overflow-hidden">
                  <img 
                    src={restaurant.imageUrl || `https://picsum.photos/seed/${restaurant.id}/800/400`} 
                    alt={restaurant.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg flex items-center gap-1 text-sm font-bold text-slate-900">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    {restaurant.rating.toFixed(1)}
                  </div>
                  <div className="absolute bottom-3 left-3 bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-medium">
                    {restaurant.category}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-bold text-slate-900 mb-1">{restaurant.name}</h3>
                  <div className="flex items-center gap-1 text-slate-500 text-sm mb-3">
                    <MapPin className="w-4 h-4" />
                    {restaurant.location || 'Addis Ababa'}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> 20-30 min
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> Table for 2-8
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {bookingStep === 'details' && selectedRestaurant && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <button 
            onClick={() => setBookingStep('list')}
            className="text-slate-500 flex items-center gap-2 hover:text-emerald-600 transition-colors"
          >
            ← Back to list
          </button>

          <div className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm">
            <img 
              src={selectedRestaurant.imageUrl || `https://picsum.photos/seed/${selectedRestaurant.id}/800/400`} 
              alt={selectedRestaurant.name}
              className="w-full h-64 object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">{selectedRestaurant.name}</h2>
                  <p className="text-slate-500 mt-1">{selectedRestaurant.description}</p>
                </div>
                <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-2xl font-bold flex items-center gap-2">
                  <Star className="w-5 h-5 fill-emerald-700" />
                  {selectedRestaurant.rating.toFixed(1)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-50">
                <div className="text-center p-3 bg-slate-50 rounded-2xl">
                  <Clock className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
                  <p className="text-xs text-slate-500">Wait Time</p>
                  <p className="font-bold text-slate-900">15 min</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-2xl">
                  <Users className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
                  <p className="text-xs text-slate-500">Capacity</p>
                  <p className="font-bold text-slate-900">45 Seats</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-2xl">
                  <MapPin className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
                  <p className="text-xs text-slate-500">Distance</p>
                  <p className="font-bold text-slate-900">1.2 km</p>
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button 
                  onClick={() => setBookingStep('table')}
                  className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center justify-center gap-2"
                >
                  <Calendar className="w-5 h-5" />
                  Book a Table
                </button>
              </div>

              {menuItems.length > 0 && (
                <div className="pt-8 border-t border-slate-100">
                  <h3 className="text-xl font-bold text-slate-900 mb-4">Menu</h3>
                  <div className="space-y-4">
                    {menuItems.map(item => (
                      <div key={item.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div>
                          <h4 className="font-bold text-slate-900">{item.name}</h4>
                          <p className="text-sm text-slate-500">{item.description}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-600">ETB {item.price}</p>
                          <button 
                            onClick={async () => {
                              if (!profile) return alert("Please log in");
                              try {
                                await api.createRestaurantOrder(selectedRestaurant.id, {
                                  userId: profile.id,
                                  items: [{ id: item.id, name: item.name, price: item.price, quantity: 1 }],
                                  totalPrice: item.price,
                                  tableNumber: 'Takeaway'
                                });
                                alert("Order placed successfully!");
                              } catch (e) {
                                alert("Failed to place order");
                              }
                            }}
                            className="mt-2 text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full hover:bg-emerald-200 transition-colors"
                          >
                            Order Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {bookingStep === 'table' && selectedRestaurant && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setBookingStep('details')}
              className="text-slate-500 flex items-center gap-2 hover:text-emerald-600 transition-colors"
            >
              ← Back to details
            </button>
            <h2 className="text-xl font-bold text-slate-900">Select a Table</h2>
          </div>

          <div className="bg-slate-100 p-8 rounded-3xl border-4 border-white shadow-inner min-h-[400px] relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-slate-200 px-12 py-2 rounded-b-2xl text-xs font-bold text-slate-400 uppercase tracking-widest">
              Entrance / Bar
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8">
              {tables.map(table => (
                <button
                  key={table.id}
                  disabled={table.status !== 'AVAILABLE'}
                  onClick={() => setSelectedTable(table)}
                  className={`p-6 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                    selectedTable?.id === table.id
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg scale-105'
                      : table.status === 'AVAILABLE'
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300'
                        : 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed opacity-50'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-current opacity-10 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <span className="font-bold">{table.tableNumber}</span>
                  <span className="text-xs opacity-70">{table.capacity} Guests</span>
                  {table.status !== 'AVAILABLE' && (
                    <span className="text-[10px] uppercase font-bold mt-1 px-2 py-0.5 bg-slate-300 rounded-full text-slate-600">
                      {table.status}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {selectedTable && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xl space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1">Guests</label>
                  <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl">
                    <button 
                      onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                      className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-600 font-bold"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-bold text-slate-900">{guestCount}</span>
                    <button 
                      onClick={() => setGuestCount(Math.min(selectedTable.capacity, guestCount + 1))}
                      className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-600 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1">Time</label>
                  <input 
                    type="datetime-local" 
                    className="w-full bg-slate-50 p-3 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-900"
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                  />
                </div>
              </div>

              <button 
                onClick={handleBooking}
                disabled={!bookingTime}
                className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:shadow-none"
              >
                Confirm Booking
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
};
