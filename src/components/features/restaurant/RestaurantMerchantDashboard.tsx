import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Utensils, Users, Clock, CheckCircle, XCircle, 
  ChefHat, LayoutGrid, ListOrdered, Settings, 
  TrendingUp, Calendar, Bell, Plus, LogOut, Coffee, ShoppingBag
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { Restaurant, RestaurantTable, RestaurantBooking, RestaurantOrder } from '../../../types';

export const RestaurantMerchantDashboard: React.FC = () => {
  const { profile, setView, setProfile } = useGlobalState();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tables' | 'orders' | 'bookings' | 'menu'>('overview');
  const [loading, setLoading] = useState(true);
  
  // Data state
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [bookings, setBookings] = useState<RestaurantBooking[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState({ name: '', description: '', price: 0, category: 'Main', stock: 10 });

  useEffect(() => {
    if (profile?.id) {
      fetchMerchantData();
    }
  }, [profile?.id]);

  useEffect(() => {
    if (restaurant?.id) {
      fetchTabData();
    }
  }, [activeTab, restaurant?.id]);

  const fetchMerchantData = async () => {
    setLoading(true);
    try {
      const res = await api.getMerchantRestaurant(profile!.id);
      setRestaurant(res);
    } catch (err) {
      console.error("Failed to fetch merchant data:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async () => {
    if (!restaurant) return;
    try {
      switch (activeTab) {
        case 'tables':
          const tablesData = await api.getRestaurantTables(restaurant.id);
          setTables(tablesData);
          break;
        case 'orders':
          const ordersData = await api.getRestaurantOrders(restaurant.id);
          setOrders(ordersData);
          break;
        case 'bookings':
          const bookingsData = await api.getRestaurantBookings(restaurant.id);
          setBookings(bookingsData);
          break;
        case 'menu':
          const menuData = await api.getMerchantProducts(profile!.id);
          setMenuItems(menuData || []);
          break;
      }
    } catch (err) {
      console.error(`Failed to fetch ${activeTab} data:`, err);
    }
  };

  const handleAddItem = async () => {
    console.log("Adding item. Profile:", profile, "Restaurant:", restaurant);
    try {
      if (!profile?.id) throw new Error("No profile ID");
      await api.createProduct({ merchantId: profile.id, merchant_id: profile.id, ...newItem });
      setNewItem({ name: '', description: '', price: 0, category: 'Main', stock: 10 });
      fetchTabData();
    } catch (e) {
      console.error("Error adding product:", e);
      alert('Failed to add menu item: ' + (e instanceof Error ? e.message : 'Unknown error'));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Addis Merchant Hub</h1>
          <p className="text-slate-500">Welcome back, {restaurant?.name || 'Restaurant Owner'}</p>
        </div>
        <button 
          onClick={async () => {
            await api.logout();
            setProfile(null);
            setView('onboarding');
          }}
          className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-xl font-bold hover:bg-red-100 transition-colors"
        >
          <LogOut size={18} />
          Logout
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Sidebar Tabs */}
        <nav className="md:col-span-1 space-y-2">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'tables', label: 'Tables', icon: LayoutGrid },
            { id: 'orders', label: 'Orders', icon: ChefHat },
            { id: 'bookings', label: 'Bookings', icon: Calendar },
            { id: 'menu', label: 'Menu', icon: ListOrdered },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${
                activeTab === tab.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <tab.icon size={20} />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Main Content Area */}
        <main className="md:col-span-4 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 capitalize">{activeTab}</h2>
          
          {activeTab === 'overview' && <p>Dashboard overview for Addis Ababa restaurant operations.</p>}
          
          {activeTab === 'tables' && (
            <div className="space-y-4">
              <button onClick={async () => {
                await api.createRestaurantTable({ restaurantId: restaurant!.id, tableNumber: `T${tables.length + 1}`, capacity: 4, status: 'AVAILABLE' });
                fetchTabData();
              }} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold">Add Table</button>
              <div className="grid grid-cols-3 gap-4">
                {tables.map(t => <div key={t.id} className="p-4 bg-slate-100 rounded-xl">{t.tableNumber} - {t.status}</div>)}
              </div>
            </div>
          )}
          
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.map(o => <div key={o.id} className="p-4 bg-slate-100 rounded-xl">{o.id} - {o.status}</div>)}
            </div>
          )}
          
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              {bookings.map(b => <div key={b.id} className="p-4 bg-slate-100 rounded-xl">{b.bookingTime} - {b.status}</div>)}
            </div>
          )}
          
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl">
                <input placeholder="Name" className="p-2 rounded" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
                <input placeholder="Price" type="number" className="p-2 rounded" value={newItem.price || ''} onChange={e => setNewItem({...newItem, price: parseInt(e.target.value) || 0})} />
                <input placeholder="Stock" type="number" className="p-2 rounded" value={newItem.stock || ''} onChange={e => setNewItem({...newItem, stock: parseInt(e.target.value) || 0})} />
                <input placeholder="Category" className="p-2 rounded" value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})} />
                <input placeholder="Description" className="p-2 rounded col-span-2" value={newItem.description} onChange={e => setNewItem({...newItem, description: e.target.value})} />
                <button onClick={handleAddItem} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold col-span-2">Add Menu Item</button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {menuItems.map(m => <div key={m.id} className="p-4 bg-slate-100 rounded-xl">{m.name} - {m.price} ETB</div>)}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
