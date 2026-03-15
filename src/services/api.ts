import { UserProfile, Transaction, CityService, Journey, EkubMember, EkubRound, Ekub, Product, Order, ParkingSession, TrafficFine, Student, SchoolFee, Restaurant, RestaurantTable, RestaurantBooking, RestaurantOrder } from '../types';

const API_BASE = window.location.origin + '/api';

export const api = {
  async login(phone: string): Promise<UserProfile> {
    return this.post('/login', { phone });
  },

  async register(data: any): Promise<UserProfile> {
    return this.post('/register', data);
  },

  async getProfile(userId: string): Promise<UserProfile | null> {
    try {
      return await this.get(`/user/${userId}?t=${Date.now()}`);
    } catch (e) {
      return null;
    }
  },

  async getTransactions(userId: string): Promise<Transaction[]> {
    try {
      return await this.get(`/transactions/${userId}`);
    } catch (e) {
      console.error("Failed to fetch transactions:", e);
      return [];
    }
  },

  async createCheckoutSession(data: { 
    amount: number; 
    currency: string; 
    productName: string; 
    successUrl: string; 
    cancelUrl: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    txRef?: string;
  }): Promise<{ url: string }> {
    return this.post('/create-checkout-session', data);
  },

  async pay(userId: string, merchantId: string, amount: number, description: string) {
    return this.post('/pay', { userId, merchantId, amount, description });
  },

  async getServices(): Promise<CityService[]> {
    try {
      return await this.get('/services');
    } catch (e) {
      console.error("Failed to fetch services:", e);
      return [];
    }
  },

  async getMerchants(type?: string): Promise<UserProfile[]> {
    try {
      const url = type ? `/merchants?type=${type}` : '/merchants';
      return await this.get(url);
    } catch (e) {
      console.error("Failed to fetch merchants:", e);
      return [];
    }
  },

  async getAdminStats() {
    return this.get('/admin/stats');
  },

  async verifyMerchant(userId: string, status: string) {
    return this.post('/admin/verify-merchant', { userId, status });
  },

  async getHealth() {
    return this.get('/health');
  },

  async fetchUtilityBill(type: string, customerId: string) {
    return this.get(`/utility/bill/${type}/${customerId}`);
  },

  async startJourney(userId: string, type: 'LRT' | 'BUS' | 'FLEET', startStation: string) {
    return this.post('/transport/journey/start', { userId, type, startStation });
  },

  async endJourney(journeyId: string, endStation: string) {
    return this.post('/transport/journey/end', { journeyId, endStation });
  },

  async submitReport(reportData: any) {
    return this.post('/reports', reportData);
  },

  async getDiscoverEkubs(): Promise<Ekub[]> {
    try {
      return await this.get('/ekub/discover');
    } catch (e) {
      console.error("Failed to fetch discoverable ekubs:", e);
      return [];
    }
  },

  async getEkubDetails(id: string): Promise<Ekub> {
    return this.get(`/ekub/${id}`);
  },

  async createEkub(data: any): Promise<Ekub> {
    return this.post('/ekub/create', data);
  },

  async getMerchantEkubs(merchantId: string): Promise<Ekub[]> {
    try {
      return await this.get(`/ekub/merchant/${merchantId}`);
    } catch (e) {
      console.error("Failed to fetch merchant ekubs:", e);
      return [];
    }
  },

  async joinEkub(ekubId: string, userId: string) {
    return this.post(`/ekub/${ekubId}/join`, { userId });
  },

  async getEkubVettingQueue(ekubId: string) {
    return this.get(`/ekub/${ekubId}/vetting-queue`);
  },

  async vetEkubMember(ekubId: string, transactionId: string, status: 'APPROVED' | 'REJECTED') {
    return this.post(`/ekub/${ekubId}/vet/${transactionId}`, { status });
  },

  async contributeToEkub(ekubId: string, userId: string, amount: number) {
    return this.post(`/ekub/${ekubId}/contribute`, { userId, amount });
  },

  async triggerEkubDraw(ekubId: string, roundNumber: number) {
    return this.post(`/ekub/${ekubId}/draw`, { roundNumber });
  },

  async vouchForWinner(ekubId: string, roundNumber: number, userId: string) {
    return this.post(`/ekub/${ekubId}/sign`, { roundNumber, userId });
  },

  async signEkubWinner(ekubId: string, roundNumber: number, userId: string) {
    return this.vouchForWinner(ekubId, roundNumber, userId);
  },

  async releaseEkubPayout(ekubId: string, roundNumber: number) {
    return this.post(`/ekub/${ekubId}/payout`, { roundNumber });
  },

  async disburseEkub(ekubId: string, roundNumber: number) {
    return this.releaseEkubPayout(ekubId, roundNumber);
  },

  async startNextEkubRound(ekubId: string) {
    return this.post(`/ekub/${ekubId}/next-round`, {});
  },

  async getEkubLiveStatus(ekubId: string) {
    return this.get(`/ekub/${ekubId}/live-status`);
  },

  async getMarketplaceProducts() {
    return this.get('/marketplace/products');
  },

  async getMerchantProducts(merchantId: string) {
    return this.get(`/marketplace/merchant/${merchantId}/products`);
  },

  async createProduct(productData: any) {
    return this.post('/marketplace/products', productData);
  },

  async createOrder(buyerId: string, productId: string, quantity: number, shippingAddress?: string) {
    return this.post('/marketplace/orders', { buyerId, productId, quantity, shippingAddress });
  },

  async getUserOrders(userId: string) {
    return this.get(`/marketplace/orders/${userId}`);
  },

  async confirmDelivery(orderId: string, code: string) {
    return this.post(`/marketplace/orders/${orderId}/confirm`, { code });
  },

  async raiseDispute(orderId: string, reason: string) {
    return this.post(`/marketplace/orders/${orderId}/dispute`, { reason });
  },

  async shipOrder(orderId: string, trackingNumber?: string) {
    return this.post(`/marketplace/orders/${orderId}/ship`, { trackingNumber });
  },

  async getMerchantOrders(merchantId: string) {
    return this.get(`/marketplace/merchant/${merchantId}/orders`);
  },

  async getMerchantStats(merchantId: string) {
    return this.get(`/merchant/${merchantId}/stats`);
  },

  async updateOrderStatus(orderId: string, status: string) {
    return this.post(`/marketplace/orders/${orderId}/status`, { status });
  },

  async applyToBeMerchant(applicationData: any) {
    return this.post('/merchant/apply', applicationData);
  },

  async startParkingSession(userId: string, spotId: string, pricePerHour: number): Promise<ParkingSession> {
    const res = await this.post('/parking/session/start', { userId, spotId, pricePerHour });
    return res.session;
  },

  async endParkingSession(sessionId: string): Promise<ParkingSession> {
    return this.post('/parking/session/end', { sessionId });
  },

  async getUserParkingSessions(userId: string): Promise<ParkingSession[]> {
    return this.get(`/parking/session/user/${userId}`);
  },

  async createParkingLot(lotData: any): Promise<any> {
    return this.post('/parking/lots', lotData);
  },

  async getMerchantParkingLots(merchantId: string): Promise<any[]> {
    return this.get(`/parking/lots/${merchantId}`);
  },

  async getMerchantParkingSessions(merchantId: string): Promise<ParkingSession[]> {
    return this.get(`/parking/session/merchant/${merchantId}`);
  },

  async getParkingLotDetails(lotId: string): Promise<any> {
    return this.get(`/parking/lots/single/${lotId}`);
  },

  async updateParkingLot(lotId: string, lotData: any): Promise<any> {
    return this.put(`/parking/lots/${lotId}`, lotData);
  },

  async getParkingLotSpots(lotId: string): Promise<any[]> {
    return this.get(`/parking/lots/${lotId}/spots`);
  },

  async updateParkingSpot(lotId: string, spotId: string, spotData: any): Promise<any> {
    return this.put(`/parking/lots/${lotId}/spots/${spotId}`, spotData);
  },

  async getAvailableParkingSpots(query?: string): Promise<any[]> {
    const url = query ? `/parking/spots/available?q=${encodeURIComponent(query)}` : '/parking/spots/available';
    return this.get(url);
  },

  async getTrafficFines(identifier: string): Promise<TrafficFine[]> {
    return this.get(`/traffic/fines/${identifier}`);
  },

  async payTrafficFine(fineId: string, userId: string, provider: 'citylink' | 'telebirr' | 'cbe' = 'citylink'): Promise<any> {
    return this.post(`/traffic/fines/${fineId}/pay`, { userId, provider });
  },

  async getStudentFees(identifier: string): Promise<{ student: Student; fees: SchoolFee[] }> {
    return this.get(`/education/student/${identifier}`);
  },

  async paySchoolFee(feeId: string, userId: string, provider: 'citylink' | 'telebirr' | 'cbe' = 'citylink'): Promise<any> {
    return this.post(`/education/fees/${feeId}/pay`, { userId, provider });
  },

  async fundWallet(userId: string, amount: number, bankId: string, bankAccount: string): Promise<any> {
    return this.post('/wallet/fund', { userId, amount, bankId, bankAccount });
  },

  async logout() {
    return this.post('/logout', {});
  },

  async getPendingMerchants() {
    return this.get('/admin/pending-merchants');
  },

  async withdrawFunds(merchantId: string, amount: number, method: string, accountDetails: any) {
    return this.post('/merchant/withdraw', { merchantId, amount, method, accountDetails });
  },

  // --- DELUKA SYSTEM API ---

  async getDelalaListings(filters: any = {}) {
    let url = '/delala/listings';
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) params.append(key, filters[key]);
    });
    if (params.toString()) url += `?${params.toString()}`;
    return this.get(url);
  },

  async createDelalaListing(data: any) {
    return this.post('/delala/listings', data);
  },

  async createSourcingRequest(data: any) {
    return this.post('/delala/requests', data);
  },

  async getSourcingRequests(filters: any = {}) {
    let url = '/delala/requests';
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) params.append(key, filters[key]);
    });
    if (params.toString()) url += `?${params.toString()}`;
    return this.get(url);
  },

  async getDelalaProfile(userId: string) {
    return this.get(`/delala/profile/${userId}`);
  },

  async updateDelalaProfile(data: any) {
    return this.post('/delala/profile', data);
  },

  async sendDelalaMessage(data: any) {
    return this.post('/delala/messages', data);
  },

  async getDelalaMessages(userId: string, otherUserId?: string) {
    let url = `/delala/messages/${userId}`;
    if (otherUserId) url += `?otherUserId=${otherUserId}`;
    return this.get(url);
  },

  async markDelalaMessagesAsRead(userId: string, otherUserId: string) {
    return this.post('/delala/messages/read', { userId, otherUserId });
  },

  async uploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });
    
    if (!res.ok) {
      throw new Error('Failed to upload file');
    }
    
    return res.json();
  },

  async getMerchantBusRoutes(merchantId: string) {
    return this.get(`/transport/bus/merchant/${merchantId}/routes`);
  },

  async createBusRoute(data: any) {
    return this.post('/transport/bus/routes', data);
  },

  async getBusBookings(merchantId: string) {
    return this.get(`/transport/bus/merchant/${merchantId}/bookings`);
  },

  async verifyBusTicket(ticketId: string) {
    return this.post(`/transport/bus/tickets/${ticketId}/verify`, {});
  },

  async getMerchantVehicles(merchantId: string) {
    return this.get(`/vehicle/merchant/${merchantId}/vehicles`);
  },

  async getVehicleLeads(merchantId: string) {
    return this.get(`/vehicle/merchant/${merchantId}/leads`);
  },

  async addVehicle(data: any) {
    return this.post('/vehicle/vehicles', data);
  },

  // --- RESTAURANT API ---
  async getRestaurants(): Promise<Restaurant[]> {
    return this.get('/restaurants');
  },

  async getRestaurantDetails(id: string): Promise<Restaurant> {
    return this.get(`/restaurants/${id}`);
  },

  async getRestaurantTables(id: string): Promise<RestaurantTable[]> {
    return this.get(`/restaurants/${id}/tables`);
  },

  async createRestaurantBooking(restaurantId: string, data: any): Promise<RestaurantBooking> {
    return this.post(`/restaurants/${restaurantId}/bookings`, data);
  },

  async getRestaurantBookings(restaurantId: string): Promise<RestaurantBooking[]> {
    return this.get(`/restaurants/${restaurantId}/bookings`);
  },

  async getUserRestaurantBookings(userId: string): Promise<RestaurantBooking[]> {
    return this.get(`/bookings/user/${userId}`);
  },

  async createRestaurantOrder(restaurantId: string, data: any): Promise<RestaurantOrder> {
    return this.post(`/restaurants/${restaurantId}/orders`, data);
  },

  async getRestaurantOrders(restaurantId: string): Promise<RestaurantOrder[]> {
    return this.get(`/restaurants/${restaurantId}/orders`);
  },

  async updateRestaurantOrderStatus(orderId: string, status: string) {
    return this.patch(`/orders/${orderId}/status`, { status });
  },

  async updateRestaurantBookingStatus(bookingId: string, status: string) {
    return this.patch(`/bookings/${bookingId}/status`, { status });
  },

  async updateRestaurantTableStatus(tableId: string, status: string) {
    return this.patch(`/tables/${tableId}/status`, { status });
  },

  async createRestaurantTable(data: any): Promise<RestaurantTable> {
    return this.post(`/restaurants/${data.restaurantId}/tables`, data);
  },

  async getMerchantRestaurant(merchantId: string): Promise<Restaurant | null> {
    return this.get(`/merchant/restaurants/${merchantId}`);
  },

  async createRestaurant(data: any): Promise<Restaurant> {
    return this.post('/restaurants', data);
  },

  async get(url: string) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000); // 45s timeout
    
    try {
      const res = await fetch(`${API_BASE}${url}`, { signal: controller.signal });
      if (!res.ok) {
        const text = await res.text();
        let errorMsg = 'API request failed';
        try {
          const errorData = JSON.parse(text);
          if (typeof errorData.error === 'string') {
            errorMsg = errorData.error;
          } else if (typeof errorData.message === 'string') {
            errorMsg = errorData.message;
          } else if (errorData.error && typeof errorData.error === 'object') {
            errorMsg = errorData.error.message || errorData.error.details || errorData.error.hint || JSON.stringify(errorData.error);
            if (errorMsg === '{}') errorMsg = 'Unknown error object';
          } else {
            errorMsg = JSON.stringify(errorData);
            if (errorMsg === '{}') errorMsg = 'Unknown error response';
          }
        } catch (e) {
          errorMsg = text || errorMsg;
        }
        
        if (res.status === 401 || res.status === 403) {
          throw new Error('Failed to perform authorization check. Please try again later.');
        }
        
        if (errorMsg.includes('log out')) {
          localStorage.removeItem('userProfile');
          window.location.reload();
        }
        
        throw new Error(errorMsg);
      }
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  async post(url: string, data: any) {
    console.log(`[API POST] ${url}`, data);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for POST
    
    try {
      const res = await fetch(`${API_BASE}${url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      if (!res.ok) {
        const text = await res.text();
        console.error(`[API POST ERROR] ${url}:`, text);
        let errorMsg = 'API POST request failed';
        try {
          const errorData = JSON.parse(text);
          if (typeof errorData.error === 'string') {
            errorMsg = errorData.error;
          } else if (typeof errorData.message === 'string') {
            errorMsg = errorData.message;
          } else if (errorData.error && typeof errorData.error === 'object') {
            errorMsg = errorData.error.message || errorData.error.details || errorData.error.hint || JSON.stringify(errorData.error);
            if (errorMsg === '{}') errorMsg = 'Unknown error object';
          } else {
            errorMsg = JSON.stringify(errorData);
            if (errorMsg === '{}') errorMsg = 'Unknown error response';
          }
        } catch (e) {
          errorMsg = text || errorMsg;
        }
        
        if (errorMsg.includes('log out')) {
          localStorage.removeItem('userProfile');
          window.location.reload();
        }
        
        throw new Error(errorMsg);
      }
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  async put(url: string, data: any) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for PUT
    
    try {
      const res = await fetch(`${API_BASE}${url}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      if (!res.ok) {
        const text = await res.text();
        let errorMsg = 'API PUT request failed';
        try {
          const errorData = JSON.parse(text);
          if (typeof errorData.error === 'string') {
            errorMsg = errorData.error;
          } else if (typeof errorData.message === 'string') {
            errorMsg = errorData.message;
          } else if (errorData.error && typeof errorData.error === 'object') {
            errorMsg = errorData.error.message || errorData.error.details || errorData.error.hint || JSON.stringify(errorData.error);
            if (errorMsg === '{}') errorMsg = 'Unknown error object';
          } else {
            errorMsg = JSON.stringify(errorData);
            if (errorMsg === '{}') errorMsg = 'Unknown error response';
          }
        } catch (e) {
          errorMsg = text || errorMsg;
        }
        
        if (errorMsg.includes('log out')) {
          localStorage.removeItem('userProfile');
          window.location.reload();
        }
        
        throw new Error(errorMsg);
      }
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  async patch(url: string, data: any) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for PATCH
    
    try {
      const res = await fetch(`${API_BASE}${url}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      if (!res.ok) {
        const text = await res.text();
        let errorMsg = 'API PATCH request failed';
        try {
          const errorData = JSON.parse(text);
          if (typeof errorData.error === 'string') {
            errorMsg = errorData.error;
          } else if (typeof errorData.message === 'string') {
            errorMsg = errorData.message;
          } else if (errorData.error && typeof errorData.error === 'object') {
            errorMsg = errorData.error.message || errorData.error.details || errorData.error.hint || JSON.stringify(errorData.error);
            if (errorMsg === '{}') errorMsg = 'Unknown error object';
          } else {
            errorMsg = JSON.stringify(errorData);
            if (errorMsg === '{}') errorMsg = 'Unknown error response';
          }
        } catch (e) {
          errorMsg = text || errorMsg;
        }
        
        if (errorMsg.includes('log out')) {
          localStorage.removeItem('userProfile');
          window.location.reload();
        }
        
        throw new Error(errorMsg);
      }
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
};
