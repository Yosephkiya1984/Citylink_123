import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, Package, Plus, Search, 
  DollarSign, Filter, CheckCircle2, MapPin,
  XCircle, Clock, LogOut, Truck, Box,
  TrendingUp, AlertCircle, BarChart3, CreditCard,
  Edit2, Trash2, ChevronRight, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { useGlobalState } from '../../context/GlobalStateContext';
import { api } from '../../../services/api';
import { Product, Order } from '../../../types';

const SellerDashboard: React.FC = () => {
  const { profile, setProfile, setView } = useGlobalState();
  const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'orders' | 'finance'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [uploading, setUploading] = useState(false);

  // New Product Form State
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: 0,
    category: 'Electronics',
    stock: 1,
    imageUrl: ''
  });

  useEffect(() => {
    if (profile?.id) {
      fetchData();
    }
  }, [profile?.id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [productsRes, ordersRes] = await Promise.all([
        api.getMerchantProducts(profile?.id || ''),
        api.getMerchantOrders(profile?.id || '')
      ]);
      setProducts(productsRes || []);
      setOrders(ordersRes || []);
    } catch (e) {
      console.error("Failed to fetch data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async () => {
    try {
      await api.createProduct({
        merchant_id: profile?.id,
        name: newProduct.name,
        description: newProduct.description,
        price: newProduct.price,
        category: newProduct.category,
        stock: newProduct.stock,
        image_url: newProduct.imageUrl || 'https://picsum.photos/seed/product/400/400'
      });
      setShowAddProduct(false);
      fetchData();
      setNewProduct({
        name: '',
        description: '',
        price: 0,
        category: 'Electronics',
        stock: 1,
        imageUrl: ''
      });
    } catch (e) {
      alert('Failed to create product');
    }
  };

  const [showShipModal, setShowShipModal] = useState(false);
  const [selectedOrderToShip, setSelectedOrderToShip] = useState<string | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await api.uploadFile(file);
      setNewProduct(prev => ({ ...prev, imageUrl: res.url }));
    } catch (err) {
      alert('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleShipOrder = async () => {
    if (!selectedOrderToShip) return;
    try {
      await api.shipOrder(selectedOrderToShip, trackingNumber || undefined);
      setShowShipModal(false);
      setSelectedOrderToShip(null);
      setTrackingNumber('');
      fetchData();
    } catch (e) {
      alert('Failed to ship order');
    }
  };

  const totalRevenue = orders.filter(o => o.status === 'DELIVERED' || o.status === 'SHIPPED' || o.status === 'PAID').reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter(o => o.status === 'PAID').length;
  const lowStockProducts = products.filter(p => p.stock < 5).length;

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.category.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredOrders = orders.filter(o => o.id.toLowerCase().includes(searchQuery.toLowerCase()) || o.product?.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans">
      {/* Header */}
      <div className="bg-[#0a0a0a] border-b border-white/5 sticky top-0 z-20 px-6 py-4">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 border border-emerald-500/20">
              <ShoppingBag size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">{profile?.merchant_name || 'Seller Dashboard'}</h1>
              <p className="text-slate-400 text-xs uppercase tracking-widest font-semibold mt-1">Merchant Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={async () => {
                await api.logout();
                setProfile(null);
                setView('onboarding');
              }}
              className="w-10 h-10 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-500/20 transition-colors border border-red-500/20"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:w-64 flex-shrink-0 space-y-2">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'inventory', label: 'Inventory', icon: Box },
            { id: 'orders', label: 'Orders & Dispatch', icon: Truck },
            { id: 'finance', label: 'Finance', icon: DollarSign },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                activeTab === tab.id 
                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                  : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      { label: 'Total Revenue', value: `ETB ${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'emerald', trend: '+12.5%' },
                      { label: 'Pending Orders', value: pendingOrders.toString(), icon: Package, color: 'blue', trend: 'Requires dispatch' },
                      { label: 'Low Stock Items', value: lowStockProducts.toString(), icon: AlertCircle, color: 'amber', trend: 'Needs restock' },
                    ].map((stat, i) => (
                      <motion.div 
                        key={i}
                        whileHover={{ y: -5 }}
                        className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 relative overflow-hidden group"
                      >
                        <div className={`absolute top-0 right-0 p-8 opacity-5 text-${stat.color}-500 group-hover:opacity-10 transition-opacity`}>
                          <stat.icon size={64} />
                        </div>
                        <p className="text-slate-400 text-sm font-medium mb-2 uppercase tracking-wider">{stat.label}</p>
                        <h3 className="text-4xl font-bold font-mono">{stat.value}</h3>
                        <div className={`mt-4 flex items-center gap-2 text-${stat.color}-500 text-sm font-medium`}>
                          {stat.color === 'emerald' ? <TrendingUp size={16} /> : <Clock size={16} />} 
                          {stat.trend}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 p-8">
                      <div className="flex justify-between items-center mb-8">
                        <h3 className="font-bold text-xl">Recent Orders</h3>
                        <button onClick={() => setActiveTab('orders')} className="text-emerald-500 text-sm font-bold hover:underline">View All</button>
                      </div>
                      <div className="space-y-4">
                        {orders.slice(0, 5).map(order => (
                          <motion.div 
                            key={order.id} 
                            whileHover={{ x: 5 }}
                            className="flex items-center justify-between p-4 bg-black/40 hover:bg-white/5 rounded-2xl transition-colors border border-white/5"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center border border-white/5">
                                <Package size={20} className="text-slate-400" />
                              </div>
                              <div>
                                <p className="font-bold">{order.product?.name}</p>
                                <p className="text-xs text-slate-500 font-mono">#{order.id.slice(0, 8)}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-mono text-sm font-bold">ETB {order.totalAmount.toLocaleString()}</p>
                              <p className={`text-[10px] font-bold uppercase tracking-wider ${
                                order.status === 'PAID' ? 'text-blue-500' : 
                                order.status === 'SHIPPED' ? 'text-purple-500' :
                                order.status === 'DELIVERED' ? 'text-emerald-500' : 'text-slate-500'
                              }`}>{order.status}</p>
                            </div>
                          </motion.div>
                        ))}
                        {orders.length === 0 && <p className="text-slate-500 text-sm text-center py-8">No recent orders</p>}
                      </div>
                    </div>

                    <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 p-8">
                      <div className="flex justify-between items-center mb-8">
                        <h3 className="font-bold text-xl">Low Stock Alerts</h3>
                        <button onClick={() => setActiveTab('inventory')} className="text-emerald-500 text-sm font-bold hover:underline">Manage</button>
                      </div>
                      <div className="space-y-4">
                        {products.filter(p => p.stock < 5).slice(0, 5).map(product => (
                          <motion.div 
                            key={product.id} 
                            whileHover={{ x: 5 }}
                            className="flex items-center justify-between p-4 bg-black/40 hover:bg-white/5 rounded-2xl transition-colors border border-white/5"
                          >
                            <div className="flex items-center gap-4">
                              {product.imageUrl?.match(/\.(mp4|webm|ogg)$/i) ? (
                                <video src={product.imageUrl} className="w-12 h-12 rounded-xl object-cover border border-white/5" autoPlay muted loop />
                              ) : (
                                <img src={product.imageUrl} alt={product.name} className="w-12 h-12 rounded-xl object-cover border border-white/5" />
                              )}
                              <div>
                                <p className="font-bold">{product.name}</p>
                                <p className="text-xs text-slate-500">{product.category}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-mono text-sm font-bold text-amber-500">{product.stock} left</p>
                            </div>
                          </motion.div>
                        ))}
                        {products.filter(p => p.stock < 5).length === 0 && <p className="text-slate-500 text-sm text-center py-8">Inventory levels are healthy</p>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* INVENTORY TAB */}
              {activeTab === 'inventory' && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search products..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-2xl py-3 pl-10 pr-4 text-sm focus:border-emerald-500 outline-none transition-colors"
                      />
                    </div>
                    <button 
                      onClick={() => setShowAddProduct(true)}
                      className="bg-emerald-500 text-slate-950 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-emerald-400 transition-colors whitespace-nowrap shadow-lg shadow-emerald-500/20"
                    >
                      <Plus size={18} /> Add Product
                    </button>
                  </div>

                  <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-white/5 text-slate-400">
                          <tr>
                            <th className="px-8 py-5 font-bold uppercase tracking-wider text-xs">Product</th>
                            <th className="px-8 py-5 font-bold uppercase tracking-wider text-xs">Category</th>
                            <th className="px-8 py-5 font-bold uppercase tracking-wider text-xs">Price</th>
                            <th className="px-8 py-5 font-bold uppercase tracking-wider text-xs">Stock</th>
                            <th className="px-8 py-5 font-bold uppercase tracking-wider text-xs text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredProducts.map(product => (
                            <tr key={product.id} className="hover:bg-white/[0.02] transition-colors group">
                              <td className="px-8 py-5">
                                <div className="flex items-center gap-4">
                                  {product.imageUrl?.match(/\.(mp4|webm|ogg)$/i) ? (
                                    <video src={product.imageUrl} className="w-12 h-12 rounded-xl object-cover border border-white/5" autoPlay muted loop />
                                  ) : (
                                    <img src={product.imageUrl} alt={product.name} className="w-12 h-12 rounded-xl object-cover border border-white/5" />
                                  )}
                                  <span className="font-bold text-base">{product.name}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5 text-slate-400">{product.category}</td>
                              <td className="px-8 py-5 font-mono font-bold">ETB {product.price.toLocaleString()}</td>
                              <td className="px-8 py-5">
                                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                                  product.stock > 10 ? 'bg-emerald-500/10 text-emerald-500' :
                                  product.stock > 0 ? 'bg-amber-500/10 text-amber-500' :
                                  'bg-red-500/10 text-red-500'
                                }`}>
                                  {product.stock} in stock
                                </span>
                              </td>
                              <td className="px-8 py-5 text-right">
                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button className="p-2.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"><Edit2 size={16} /></button>
                                  <button className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"><Trash2 size={16} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {filteredProducts.length === 0 && (
                        <div className="text-center py-20 text-slate-500">
                          <Box size={64} className="mx-auto mb-6 opacity-20" />
                          <p className="text-lg font-medium">No products found.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search orders..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-2xl py-3 pl-10 pr-4 text-sm focus:border-emerald-500 outline-none transition-colors"
                      />
                    </div>
                    <button className="bg-[#0a0a0a] border border-white/10 text-slate-300 px-6 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-white/5 transition-colors">
                      <Filter size={16} /> Filter
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {filteredOrders.map(order => (
                      <motion.div 
                        key={order.id} 
                        whileHover={{ x: 5 }}
                        className="bg-[#0a0a0a] border border-white/5 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-white/10 transition-colors"
                      >
                        <div className="flex items-start gap-5">
                          <div className="w-16 h-16 bg-slate-900 rounded-2xl border border-white/5 flex items-center justify-center flex-shrink-0">
                            <Package className="text-slate-400" size={24} />
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-bold text-lg">Order #{order.id.slice(0, 8)}</h3>
                              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                order.status === 'PAID' ? 'bg-blue-500/10 text-blue-500' : 
                                order.status === 'SHIPPED' ? 'bg-purple-500/10 text-purple-500' :
                                order.status === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-500' :
                                'bg-slate-800 text-slate-500'
                              }`}>
                                {order.status}
                              </span>
                            </div>
                            <p className="text-sm text-slate-400 mb-3">{order.product?.name} <span className="text-slate-600 mx-2">•</span> Qty: {order.quantity}</p>
                            <div className="flex items-center gap-6 text-xs text-slate-500 font-mono">
                              <span className="flex items-center gap-2"><Clock size={14} /> {new Date(order.createdAt).toLocaleDateString()}</span>
                              {order.shippingAddress && <span className="flex items-center gap-2"><MapPin size={14} /> {order.shippingAddress}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end justify-between gap-4 md:h-full">
                          <p className="font-mono font-bold text-2xl">ETB {order.totalAmount.toLocaleString()}</p>
                          {order.status === 'PAID' && (
                            <button 
                              onClick={() => {
                                setSelectedOrderToShip(order.id);
                                setShowShipModal(true);
                              }}
                              className="bg-blue-500 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-blue-600 transition-colors shadow-lg shadow-blue-500/20"
                            >
                              <Truck size={16} /> Dispatch Order
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                    {filteredOrders.length === 0 && (
                      <div className="text-center py-20 text-slate-500 bg-[#0a0a0a] rounded-3xl border border-white/5">
                        <Package size={64} className="mx-auto mb-6 opacity-20" />
                        <p className="text-lg font-medium">No orders found.</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* FINANCE TAB */}
              {activeTab === 'finance' && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-emerald-900/40 to-[#0a0a0a] p-8 rounded-3xl border border-emerald-500/20 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-8 opacity-10 text-emerald-500"><CreditCard size={80} /></div>
                      <p className="text-emerald-500/80 text-sm font-bold tracking-widest uppercase mb-2">Available Balance</p>
                      <h3 className="text-4xl font-bold font-mono text-white mb-6">ETB {(totalRevenue * 0.9).toLocaleString()}</h3>
                      <button className="bg-emerald-500 text-slate-950 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-400 transition-colors">
                        Withdraw Funds <ArrowUpRight size={18} />
                      </button>
                    </div>
                    
                    <div className="bg-[#0a0a0a] p-8 rounded-3xl border border-white/5 flex flex-col justify-center">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center pb-4 border-b border-white/5">
                          <span className="text-slate-400">Total Sales</span>
                          <span className="font-mono font-bold">ETB {totalRevenue.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-white/5">
                          <span className="text-slate-400">Platform Fees (10%)</span>
                          <span className="font-mono font-bold text-red-400">- ETB {(totalRevenue * 0.1).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center pt-2">
                          <span className="font-bold">Net Earnings</span>
                          <span className="font-mono font-bold text-emerald-500 text-lg">ETB {(totalRevenue * 0.9).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#0a0a0a] rounded-3xl border border-white/5 p-8">
                    <h3 className="font-bold text-lg mb-6">Recent Transactions</h3>
                    <div className="space-y-4">
                      {orders.filter(o => o.status === 'DELIVERED' || o.status === 'SHIPPED' || o.status === 'PAID').map(order => (
                        <motion.div 
                          key={order.id} 
                          whileHover={{ x: 5 }}
                          className="flex items-center justify-between p-4 hover:bg-white/5 rounded-2xl transition-colors border border-white/5"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500">
                              <ArrowDownRight size={18} />
                            </div>
                            <div>
                              <p className="font-medium">Payment for Order #{order.id.slice(0, 8)}</p>
                              <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-emerald-500">+ ETB {order.totalAmount.toLocaleString()}</p>
                            <p className="text-xs text-slate-500">Completed</p>
                          </div>
                        </motion.div>
                      ))}
                      {orders.length === 0 && <p className="text-slate-500 text-sm text-center py-4">No transactions yet</p>}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
            </AnimatePresence>
          </div>
        </div>

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#0a0a0a] w-full max-w-lg rounded-3xl p-8 space-y-6 border border-white/10 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-xl">Add New Product</h3>
              <button onClick={() => setShowAddProduct(false)} className="text-slate-400 hover:text-white transition-colors"><XCircle size={24} /></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Product Name</label>
                <input 
                  placeholder="e.g. Wireless Headphones"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 outline-none transition-colors"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Category</label>
                  <select 
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 outline-none transition-colors appearance-none"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Home">Home</option>
                    <option value="Beauty">Beauty</option>
                    <option value="Sports">Sports</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Stock Qty</label>
                  <input 
                    type="number"
                    placeholder="0"
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 outline-none transition-colors"
                    value={newProduct.stock || ''}
                    onChange={(e) => setNewProduct({...newProduct, stock: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Price (ETB)</label>
                <input 
                  type="number"
                  placeholder="0.00"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 outline-none transition-colors"
                  value={newProduct.price || ''}
                  onChange={(e) => setNewProduct({...newProduct, price: parseFloat(e.target.value)})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Product Image/Video</label>
                <div className="flex items-center gap-4">
                  {newProduct.imageUrl && (
                    newProduct.imageUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                      <video src={newProduct.imageUrl} className="w-16 h-16 rounded-xl object-cover border border-white/10" autoPlay muted loop />
                    ) : (
                      <img src={newProduct.imageUrl} alt="Preview" className="w-16 h-16 rounded-xl object-cover border border-white/10" />
                    )
                  )}
                  <label className="flex-1 cursor-pointer bg-black border border-white/10 border-dashed rounded-xl px-4 py-4 text-sm text-center hover:border-emerald-500 transition-colors">
                    <span className="text-slate-400">{uploading ? 'Uploading...' : 'Click to upload media'}</span>
                    <input 
                      type="file" 
                      accept="image/*,video/*"
                      className="hidden" 
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description</label>
                <textarea 
                  placeholder="Describe your product..."
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 outline-none transition-colors h-24 resize-none"
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => setShowAddProduct(false)}
                className="flex-1 py-3 bg-white/5 text-white rounded-xl font-bold hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateProduct}
                className="flex-1 py-3 bg-emerald-500 text-slate-950 rounded-xl font-bold hover:bg-emerald-400 transition-colors"
              >
                Save Product
              </button>
            </div>
          </motion.div>
        </div>
      )}
      {/* Ship Order Modal */}
      {showShipModal && selectedOrderToShip && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0a0a0a] w-full max-w-md rounded-3xl p-6 space-y-4 border border-white/10"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-xl">Dispatch Order</h3>
              <button onClick={() => setShowShipModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <XCircle size={24} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tracking Number (Optional)</label>
                <input 
                  type="text"
                  placeholder="e.g. TRK-123456789"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-colors"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button 
                onClick={() => setShowShipModal(false)}
                className="flex-1 py-3 bg-white/5 text-white rounded-xl font-bold hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleShipOrder}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-colors"
              >
                Confirm Dispatch
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default SellerDashboard;

