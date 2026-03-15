import express from "express";
import 'dotenv/config';
import cors from "cors";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from 'uuid';
import Stripe from 'stripe';
import multer from 'multer';
import Database from 'better-sqlite3';

// Simple TOTP implementation (Matching Frontend)
const generateTOTP = (secret: string) => {
  const now = Math.floor(Date.now() / 30000);
  const hash = secret + now;
  let h = 0;
  for (let i = 0; i < hash.length; i++) {
    h = Math.imul(31, h) + hash.charCodeAt(i) | 0;
  }
  return Math.abs(h).toString().slice(0, 6).padStart(6, '0');
};

// Initialize SQLite DB
let db: any;
try {
  db = new Database('citylink.db');
  console.log("SQLite Database initialized.");

  // Initialize Tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS parking_lots (
      id TEXT PRIMARY KEY,
      merchant_id TEXT,
      name TEXT,
      address TEXT,
      total_spots INTEGER,
      base_rate REAL,
      location_lat REAL,
      location_lng REAL
    );

    CREATE TABLE IF NOT EXISTS parking_spots (
      id TEXT PRIMARY KEY,
      lot_id TEXT,
      spot_number TEXT,
      is_occupied INTEGER DEFAULT 0,
      status TEXT DEFAULT 'AVAILABLE',
      FOREIGN KEY(lot_id) REFERENCES parking_lots(id)
    );

    CREATE TABLE IF NOT EXISTS parking_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      spot_id TEXT,
      start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      end_time DATETIME,
      total_cost REAL,
      status TEXT DEFAULT 'ACTIVE',
      FOREIGN KEY(spot_id) REFERENCES parking_spots(id)
    );

    CREATE TABLE IF NOT EXISTS bus_routes (
      id TEXT PRIMARY KEY,
      merchant_id TEXT,
      from_location TEXT,
      to_location TEXT,
      departure_time TEXT,
      price REAL,
      capacity INTEGER,
      available_seats INTEGER
    );

    CREATE TABLE IF NOT EXISTS bus_tickets (
      id TEXT PRIMARY KEY,
      route_id TEXT,
      user_id TEXT,
      seat_number INTEGER,
      status TEXT DEFAULT 'PENDING',
      qr_code TEXT,
      FOREIGN KEY(route_id) REFERENCES bus_routes(id)
    );

    CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      name TEXT,
      phone TEXT,
      type TEXT
    );

    CREATE TABLE IF NOT EXISTS merchant_kyb_data (
      user_id TEXT PRIMARY KEY,
      kyb_data TEXT
    );

    CREATE TABLE IF NOT EXISTS marketplace_products (
      id TEXT PRIMARY KEY,
      merchant_id TEXT,
      name TEXT,
      description TEXT,
      price REAL,
      image_url TEXT,
      category TEXT,
      stock INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS marketplace_orders (
      id TEXT PRIMARY KEY,
      buyer_id TEXT,
      merchant_id TEXT,
      product_id TEXT,
      quantity INTEGER,
      total_price REAL,
      shipping_address TEXT,
      status TEXT DEFAULT 'PENDING',
      confirmation_code TEXT,
      tracking_number TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(product_id) REFERENCES marketplace_products(id)
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      merchant_id TEXT,
      name TEXT,
      description TEXT,
      image_url TEXT,
      category TEXT,
      location TEXT,
      rating REAL DEFAULT 0,
      is_verified INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS restaurant_tables (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT,
      table_number TEXT,
      capacity INTEGER,
      status TEXT DEFAULT 'AVAILABLE',
      position_x INTEGER DEFAULT 0,
      position_y INTEGER DEFAULT 0,
      FOREIGN KEY(restaurant_id) REFERENCES restaurants(id)
    );

    CREATE TABLE IF NOT EXISTS restaurant_bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      restaurant_id TEXT,
      table_id TEXT,
      booking_time TEXT,
      guest_count INTEGER,
      status TEXT DEFAULT 'PENDING',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(restaurant_id) REFERENCES restaurants(id),
      FOREIGN KEY(table_id) REFERENCES restaurant_tables(id)
    );

    CREATE TABLE IF NOT EXISTS restaurant_orders (
      id TEXT PRIMARY KEY,
      booking_id TEXT,
      user_id TEXT,
      restaurant_id TEXT,
      items TEXT, -- JSON string
      total_price REAL,
      status TEXT DEFAULT 'PENDING',
      table_number TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(restaurant_id) REFERENCES restaurants(id),
      FOREIGN KEY(booking_id) REFERENCES restaurant_bookings(id)
    );
    
    -- Add columns if they don't exist, ignore errors if they already exist
    BEGIN;
    PRAGMA table_info(marketplace_orders);
    COMMIT;
  `);
  
  // Manually check if columns exist and add them if not
  const columns = db.prepare("PRAGMA table_info(marketplace_orders)").all();
  if (!columns.find((c: any) => c.name === 'confirmation_code')) {
    db.prepare("ALTER TABLE marketplace_orders ADD COLUMN confirmation_code TEXT").run();
  }
  if (!columns.find((c: any) => c.name === 'tracking_number')) {
    db.prepare("ALTER TABLE marketplace_orders ADD COLUMN tracking_number TEXT").run();
  }
  
  console.log("SQLite Tables verified/created.");
} catch (e) {
  console.error("Failed to initialize SQLite DB:", e);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
});
const upload = multer({ storage: storage });

// Supabase Client Lazy Initialization
let supabaseInstance: any = null;

// Helper to wrap Supabase calls with a timeout
const withTimeout = async (promise: Promise<any>, timeoutMs: number = 30000): Promise<any> => {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Database request timed out')), timeoutMs);
  });
  
  try {
    const result = await Promise.race([promise, timeoutPromise]);
    clearTimeout(timeoutId!);
    return result;
  } catch (error) {
    clearTimeout(timeoutId!);
    throw error;
  }
};

const getSupabase = () => {
  if (supabaseInstance) return supabaseInstance;

  const supabaseUrl = process.env.SUPABASE_URL;
  // Prefer Service Role Key for backend operations to bypass RLS, otherwise use Anon Key
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    const errorMsg = `Supabase configuration missing: URL=${!!supabaseUrl}, KEY=${!!supabaseKey}`;
    console.error(errorMsg);
    throw new Error(errorMsg + ". Database connection is required.");
  }

  try {
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false
      }
    });
    console.log("Supabase client initialized successfully.");
    return supabaseInstance;
  } catch (e) {
    console.error("Failed to initialize Supabase client:", e);
    throw e;
  }
};

// Chapa Client Helper
const getChapaConfig = () => {
  const secretKey = process.env.CHAPA_SECRET_KEY;
  if (!secretKey) {
    console.warn("CHAPA_SECRET_KEY is missing. Payment features will be disabled.");
    return null;
  }
  return {
    secretKey,
    baseUrl: 'https://api.chapa.co/v1'
  };
};

async function startServer() {
  console.log("Starting server...");
  console.log("SUPABASE_URL set:", !!process.env.SUPABASE_URL);
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  console.log("Middleware configured.");

  // Logging helper
  const log = async (message: string, type: string = 'INFO', metadata: any = {}) => {
    try {
      // const supabase = getSupabase();
      // Only include message and type as per schema.sql
      // metadata is ignored as the column doesn't exist in the schema
      // await supabase.from('logs').insert([{ message, type }]);
      console.log(`[LOG ${type}] ${message}`, Object.keys(metadata).length > 0 ? metadata : '');
    } catch (e) {
      console.error("Logging failed:", e);
    }
  };

  // 1. Mocked Fayda e-KYC (Proclamation 1284/2023)
  class FaydaMockService {
    static verifyUser(fin_number: string) {
      if (fin_number && fin_number.length === 12 && fin_number.startsWith('123')) {
        return {
          success: true,
          token: `fayda_tok_${Math.random().toString(36).substring(2, 15)}`,
          profile: {
            name: 'Verified Citizen',
            photoUrl: 'https://picsum.photos/seed/fayda/200/200'
          }
        };
      }
      return { success: false, error: 'KYC_Failed: Invalid FIN number' };
    }
  }

  // API Routes
  const apiRouter = express.Router();
  app.use('/api', apiRouter);

  // Admin Routes
  apiRouter.get('/admin/stats', async (req, res) => {
    try {
      const supabase = getSupabase();
      
      const { count: totalUsers } = await supabase.from('users').select('*', { count: 'exact', head: true });
      const { count: pendingMerchants } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('merchant_status', 'PENDING');
      
      const { data: txs } = await supabase.from('transactions').select('amount');
      const totalVolume = txs ? txs.reduce((sum, tx) => sum + Number(tx.amount), 0) : 0;
      
      const logs = [
        { id: 1, message: 'System started', type: 'info', timestamp: new Date().toISOString() },
        { id: 2, message: 'New merchant registered', type: 'success', timestamp: new Date().toISOString() }
      ];
      
      res.json({
        totalUsers: totalUsers || 0,
        totalVolume,
        pendingMerchants: pendingMerchants || 0,
        logs
      });
    } catch (err: any) {
      console.error("Error fetching admin stats:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/admin/pending-merchants', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'merchant')
        .eq('merchant_status', 'PENDING');
        
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching pending merchants:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/admin/verify-merchant', async (req, res) => {
    try {
      const { userId, status } = req.body;
      const supabase = getSupabase();
      
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }

      const { data, error } = await supabase
        .from('users')
        .update({ merchant_status: status })
        .eq('id', userId)
        .select()
        .maybeSingle();
        
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error verifying merchant:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Services
  apiRouter.get('/services', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('services').select('*');
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching services:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/services/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('merchant_services')
        .select('*')
        .eq('merchant_id', merchantId);
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching merchant services:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/services', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { merchant_id, name, duration_minutes, price, is_vip_available } = req.body;

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(merchant_id)) {
        return res.status(400).json({ error: 'Invalid merchant ID.' });
      }

      // Verify merchant exists
      let { data: merchant, error: merchantError } = await supabase
        .from('merchants')
        .select('id')
        .eq('id', merchant_id)
        .single();
      
      if (merchantError || !merchant) {
        // Try looking up by phone
        const { data: user } = await supabase
          .from('users')
          .select('phone')
          .eq('id', merchant_id)
          .single();
        
        if (user && user.phone) {
          const { data: merchantByPhone, error: merchantByPhoneError } = await supabase
            .from('merchants')
            .select('id')
            .eq('phone', user.phone)
            .single();
          
          if (!merchantByPhoneError && merchantByPhone) {
            merchant = merchantByPhone;
            merchantError = null;
          }
        }
      }

      if (merchantError || !merchant) {
        return res.status(400).json({ error: 'Invalid merchant_id: Merchant not found' });
      }

      const { data, error } = await supabase
        .from('merchant_services')
        .insert([{ id: uuidv4(), merchant_id: merchant.id, name, duration_minutes, price, is_vip_available }])
        .select()
        .single();
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating service:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Slots
  apiRouter.get('/slots/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('booking_slots')
        .select('*, merchant_services(*)')
        .eq('merchant_id', merchantId);
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching merchant slots:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Unified Booking Engine API
  apiRouter.post('/slots', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { resource_id, start_time, end_time } = req.body;
      const { data, error } = await supabase
        .from('time_slots')
        .insert([{ id: uuidv4(), resource_id, start_time, end_time }])
        .select()
        .single();
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating slot:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/requestVIPAccess', async (req, res) => {
    // Logic for VIP access request
    res.json({ success: true, message: "VIP access requested" });
  });

  apiRouter.post('/verifyPhysicalMeeting', async (req, res) => {
    // Logic for verifying physical meeting via QR scan and geofencing
    res.json({ success: true, message: "Physical meeting verified" });
  });

  apiRouter.post('/initiateDispute', async (req, res) => {
    // Logic for initiating a dispute
    res.json({ success: true, message: "Dispute initiated" });
  });

  // Bookings
  // Booking routes removed

  // User Profile
  apiRouter.get('/user/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
        
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'User not found' });
      
      // Fetch KYB data separately to avoid join issues if relationship is not defined
      try {
        const { data: kybData, error: kybError } = await supabase
          .from('merchant_kyb_data')
          .select('kyb_data')
          .eq('user_id', userId)
          .maybeSingle();
        
        if (kybError) {
          console.error("Error fetching KYB data:", kybError.message || kybError);
          if (kybError.details) console.error("KYB Error Details:", kybError.details);
          data.kyb_data = null;
        } else {
          let kyb = kybData ? kybData.kyb_data : null;
          if (typeof kyb === 'string') {
            try {
              kyb = JSON.parse(kyb);
            } catch (e) {
              console.error("Failed to parse KYB data:", e);
            }
          }
          data.kyb_data = kyb;
        }
      } catch (kybErr) {
        console.error("Failed to access merchant_kyb_data table:", kybErr);
        data.kyb_data = null;
      }
      
      res.json(data);
    } catch (err: any) {
      console.error("Error fetching user profile:", err.message || err);
      if (err.details) console.error("Profile Error Details:", err.details);
      res.status(500).json({ 
        error: err.message || 'Internal server error',
        details: err.details || err.hint || null
      });
    }
  });

  // Transactions
  apiRouter.get('/transactions/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching transactions:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Merchants
  apiRouter.get('/merchants', async (req, res) => {
    try {
      const { type } = req.query;
      const supabase = getSupabase();
      
      let query = supabase
        .from('users')
        .select(`
          id, 
          name, 
          merchant_name, 
          merchant_type, 
          phone, 
          merchant_status
        `)
        .eq('role', 'merchant')
        .eq('merchant_status', 'APPROVED');
        
      if (type) {
        query = query.eq('merchant_type', type);
      }
      
      const { data: merchantsData, error } = await query;
      if (error) throw error;
      
      const merchantIds = (merchantsData || []).map(m => m.id);
      let kybMap: any = {};
      
      if (merchantIds.length > 0) {
        try {
          const { data: kybData, error: kybError } = await supabase
            .from('merchant_kyb_data')
            .select('user_id, kyb_data')
            .in('user_id', merchantIds);
            
          if (!kybError && kybData) {
            kybMap = kybData.reduce((acc: any, curr: any) => {
              let kyb = curr.kyb_data;
              if (typeof kyb === 'string') {
                try { kyb = JSON.parse(kyb); } catch (e) {}
              }
              acc[curr.user_id] = kyb;
              return acc;
            }, {});
          }
        } catch (err: any) {
          console.error("Error fetching KYB data for merchants:", err.message || err);
        }
      }
      
      const merchants = (merchantsData || []).map((m: any) => ({
        ...m,
        kyb_data: kybMap[m.id] || null
      }));
      
      res.json(merchants);
    } catch (err: any) {
      console.error("Error fetching merchants:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/merchants/nearby', async (req, res) => {
    try {
      const { lat, lng, radius } = req.query;
      if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
      }
      
      const supabase = getSupabase();
      // Assuming a simple select for now, as complex geospatial queries might require PostGIS
      const { data, error } = await supabase.from('users').select('*').eq('role', 'merchant');
      if (error) throw error;
      
      // Simple client-side filtering if PostGIS is not available
      const filtered = (data || []).filter(m => {
        // This is a placeholder for actual distance calculation
        return true; 
      });
      
      res.json(filtered);
    } catch (err: any) {
      console.error("Error fetching nearby merchants:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Logout
  apiRouter.post('/logout', async (req, res) => {
    try {
      // Clear session or perform logout logic here
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error during logout:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Login
  apiRouter.post('/login', async (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone) {
        return res.status(400).json({ error: 'Phone number is required' });
      }
      
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();
        
      if (error) {
        throw error;
      }
      
      if (!data) {
        return res.status(200).json({ error: 'User not found' });
      }

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(data.id)) {
        console.log(`Deleting legacy user with ID: ${data.id}`);
        const { error: deleteError } = await supabase.from('users').delete().eq('id', data.id);
        if (deleteError) {
          console.error('Failed to delete legacy user during login:', deleteError);
          // Try to rename the phone number so they can re-register
          await supabase.from('users').update({ phone: `${data.phone}_legacy_${Date.now()}` }).eq('id', data.id);
        }
        return res.status(200).json({ error: 'User not found' });
      }
      
      res.json(data);
    } catch (err: any) {
      console.error("Error during login:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/register', async (req, res) => {
    try {
      const { phone, role, name, id_number, merchant_name, merchant_type, business_license, tin_number, kyb_data } = req.body;
      if (!phone || !role) {
        return res.status(400).json({ error: 'Phone number and role are required' });
      }
      
      const supabase = getSupabase();
      
      // Check if user already exists
      const { data: existingUser, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('phone', phone)
        .maybeSingle();
        
      if (checkError) {
        throw checkError;
      }
        
      if (existingUser) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(existingUser.id)) {
          console.log(`Deleting legacy user with ID: ${existingUser.id} during registration`);
          const { error: deleteError } = await supabase.from('users').delete().eq('id', existingUser.id);
          if (deleteError) {
            console.error('Failed to delete legacy user:', deleteError);
            // Try to rename the phone number so they can re-register
            const { error: updateError } = await supabase.from('users').update({ phone: `${phone}_legacy_${Date.now()}` }).eq('id', existingUser.id);
            if (updateError) {
              console.error('Failed to update legacy user phone:', updateError);
              return res.status(400).json({ error: 'User already exists with this phone number' });
            }
          }
          // Continue with registration
        } else {
          return res.status(400).json({ error: 'User already exists with this phone number' });
        }
      }
      
      const newUserId = uuidv4();
      
      const { data, error } = await supabase
        .from('users')
        .insert([{
          id: newUserId,
          phone,
          role,
          name: name || null,
          id_number: id_number || null,
          merchant_name: merchant_name || null,
          merchant_type: merchant_type || null,
          business_license: business_license || null,
          tin_number: tin_number || null,
          registration_complete: true,
          kyc_status: id_number ? 'VERIFIED' : 'NONE',
          merchant_status: role === 'merchant' ? 'PENDING' : 'NONE'
        }])
        .select()
        .single();
        
      if (error) {
        if (error.code === '23505' || error.message.includes('users_phone_key')) {
          return res.status(400).json({ error: 'User already exists with this phone number' });
        }
        throw error;
      }
      
      if (kyb_data) {
        try {
          const { error: kybError } = await supabase
            .from('merchant_kyb_data')
            .insert({
              user_id: newUserId,
              kyb_data: kyb_data
            });
            
          if (kybError) throw kybError;
        } catch (kybErr) {
          console.error("Failed to save KYB data:", kybErr);
          throw kybErr;
        }
      }
      
      res.json(data);
    } catch (err: any) {
      console.error("Error during registration:", err);
      res.status(500).json({ error: err.message || err });
    }
  });

  // --- EKUB SYSTEM API ---
  apiRouter.get('/ekub/discover', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('ekubs')
        .select('*, creator:users!creator_id(name)')
        .eq('status', 'FORMING');
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching discoverable ekubs:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/ekub/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }
      
      // Get Ekub details
      const { data: ekub, error: ekubError } = await supabase
        .from('ekubs')
        .select('*, creator:users!creator_id(name)')
        .eq('id', id)
        .single();
      
      if (ekubError) throw ekubError;

      // Get members
      const { data: members, error: membersError } = await supabase
        .from('ekub_members')
        .select('*, user:users!user_id(name, phone)')
        .eq('ekub_id', id);
      
      if (membersError) throw membersError;

      // Get rounds
      const { data: rounds, error: roundsError } = await supabase
        .from('ekub_rounds')
        .select('*, winner:users!winner_id(name)')
        .eq('ekub_id', id)
        .order('round_number', { ascending: true });
      
      if (roundsError) throw roundsError;

      res.json({ ...ekub, members, rounds });
    } catch (err: any) {
      console.error("Error fetching ekub details:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/create', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { name, description, creator_id, contribution_amount, frequency, max_members, rules } = req.body;

      const { data, error } = await supabase
        .from('ekubs')
        .insert([{
          id: uuidv4(),
          name,
          description,
          creator_id,
          contribution_amount,
          frequency,
          max_members,
          rules: rules || { guarantorsRequired: 2, autoDraw: false },
          status: 'FORMING'
        }])
        .select()
        .single();

      if (error) throw error;

      // Add creator as the first member
      await supabase.from('ekub_members').insert([{
        id: uuidv4(),
        ekub_id: data.id,
        user_id: creator_id,
        status: 'APPROVED'
      }]);

      res.json(data);
    } catch (err: any) {
      console.error("Error creating ekub:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/ekub/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('ekubs')
        .select('*')
        .eq('creator_id', merchantId);
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching merchant ekubs:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/join', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const { userId } = req.body;
      const supabase = getSupabase();

      // Check if already a member
      const { data: existing } = await supabase
        .from('ekub_members')
        .select('id')
        .eq('ekub_id', ekubId)
        .eq('user_id', userId)
        .single();
      
      if (existing) {
        return res.status(400).json({ error: 'Already a member or request pending' });
      }

      const { data, error } = await supabase
        .from('ekub_members')
        .insert([{
          id: uuidv4(),
          ekub_id: ekubId,
          user_id: userId,
          status: 'PENDING'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error joining ekub:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/ekub/:ekubId/vetting-queue', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }

      const { data, error } = await supabase
        .from('ekub_members')
        .select('*, user:users!user_id(name, phone, kyc_status)')
        .eq('ekub_id', ekubId)
        .eq('status', 'PENDING');
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching vetting queue:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/vet/:memberId', async (req, res) => {
    try {
      const { ekubId, memberId } = req.params;
      const { status } = req.body; // 'APPROVED' | 'REJECTED'
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }
      if (!uuidRegex.test(memberId)) {
        return res.status(400).json({ error: 'Invalid member ID.' });
      }

      const { data, error } = await supabase
        .from('ekub_members')
        .update({ status })
        .eq('id', memberId)
        .eq('ekub_id', ekubId)
        .select()
        .single();

      if (error) throw error;

      // If approved, increment member count
      if (status === 'APPROVED') {
        const { data: ekub } = await supabase.from('ekubs').select('member_count').eq('id', ekubId).single();
        await supabase.from('ekubs').update({ member_count: (ekub?.member_count || 0) + 1 }).eq('id', ekubId);
      }

      res.json(data);
    } catch (err: any) {
      console.error("Error vetting member:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/contribute', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const { userId, amount } = req.body;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID. Please log out and log in again.' });
      }
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }

      const { error } = await supabase.rpc('handle_ekub_contribution', {
        p_user_id: userId,
        p_ekub_id: ekubId,
        p_amount: amount
      });

      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error contributing to ekub:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/ekub/:id/live-status', async (req, res) => {
    try {
      const { id } = req.params;
      const supabase = getSupabase();
      
      const { data: ekub, error: ekubError } = await supabase
        .from('ekubs')
        .select('*')
        .eq('id', id)
        .single();
      
      if (ekubError) throw ekubError;

      const { data: rounds, error: roundsError } = await supabase
        .from('ekub_rounds')
        .select('*')
        .eq('ekub_id', id)
        .order('round_number', { ascending: false });
      
      if (roundsError) throw roundsError;

      res.json({
        ekub,
        currentRound: rounds?.[0] || null,
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      console.error("Error fetching live status:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/draw', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const { roundNumber } = req.body;
      const supabase = getSupabase();

      // Get eligible members (those who haven't won yet)
      const { data: winners } = await supabase
        .from('ekub_rounds')
        .select('winner_id')
        .eq('ekub_id', ekubId)
        .not('winner_id', 'is', null);
      
      const winnerIds = winners?.map(w => w.winner_id) || [];

      const { data: members, error: membersError } = await supabase
        .from('ekub_members')
        .select('user_id')
        .eq('ekub_id', ekubId)
        .eq('status', 'APPROVED')
        .not('user_id', 'in', `(${winnerIds.join(',')})`);
      
      if (membersError) throw membersError;
      if (!members || members.length === 0) throw new Error('No eligible members for draw');

      // Randomly select a winner
      const winner = members[Math.floor(Math.random() * members.length)];

      const { data, error } = await supabase
        .from('ekub_rounds')
        .update({ 
          winner_id: winner.user_id,
          status: 'READY_FOR_PAYOUT',
          draw_timestamp: new Date().toISOString()
        })
        .eq('ekub_id', ekubId)
        .eq('round_number', roundNumber)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error performing ekub draw:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/sign', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const { roundNumber, userId } = req.body;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }

      // Get current guarantors
      const { data: round } = await supabase
        .from('ekub_rounds')
        .select('guarantors')
        .eq('ekub_id', ekubId)
        .eq('round_number', roundNumber)
        .single();
      
      const guarantors = round?.guarantors || [];
      if (!guarantors.includes(userId)) {
        guarantors.push(userId);
      }

      const { data, error } = await supabase
        .from('ekub_rounds')
        .update({ guarantors })
        .eq('ekub_id', ekubId)
        .eq('round_number', roundNumber)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error signing for winner:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/payout', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const { roundNumber } = req.body;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }

      // Get round details
      const { data: round, error: roundError } = await supabase
        .from('ekub_rounds')
        .select('*')
        .eq('ekub_id', ekubId)
        .eq('round_number', roundNumber)
        .single();
      
      if (roundError) throw roundError;
      if (!round.winner_id) throw new Error('No winner selected for this round');

      // Process payout
      const { error: payoutError } = await supabase.rpc('handle_ekub_payout', {
        p_ekub_id: ekubId,
        p_winner_id: round.winner_id,
        p_amount: round.target_amount
      });

      if (payoutError) throw payoutError;

      // Update round status
      const { data, error } = await supabase
        .from('ekub_rounds')
        .update({ status: 'COMPLETED', escrow_released: true })
        .eq('id', round.id)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error processing ekub payout:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/ekub/:ekubId/next-round', async (req, res) => {
    try {
      const { ekubId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(ekubId)) {
        return res.status(400).json({ error: 'Invalid ekub ID.' });
      }

      // Get current ekub details
      const { data: ekub } = await supabase
        .from('ekubs')
        .select('*')
        .eq('id', ekubId)
        .single();
      
      const nextRoundNumber = (ekub?.current_round_number || 0) + 1;

      // Update Ekub current round
      await supabase
        .from('ekubs')
        .update({ 
          current_round_number: nextRoundNumber,
          status: 'ACTIVE'
        })
        .eq('id', ekubId);

      // Create next round
      const { data, error } = await supabase
        .from('ekub_rounds')
        .insert([{
          id: uuidv4(),
          ekub_id: ekubId,
          round_number: nextRoundNumber,
          target_amount: ekub.contribution_amount * ekub.member_count,
          status: 'PENDING_CONTRIBUTIONS'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error starting next ekub round:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Delala System
  apiRouter.get('/delala/profile/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('delala_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      res.json(data || null);
    } catch (err: any) {
      console.error("Error fetching delala profile:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/profile', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { user_id, ...profileData } = req.body;

      const { data, error } = await supabase
        .from('delala_profiles')
        .upsert([{ user_id, ...profileData }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error updating delala profile:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/listings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { delala_id, title, description, category, price, is_negotiable, images, location } = req.body;

      const { data, error } = await supabase
        .from('delala_listings')
        .insert([{
          id: uuidv4(),
          delala_id,
          title,
          description,
          category,
          price,
          is_negotiable,
          images: images || [],
          location,
          status: 'ACTIVE'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating delala listing:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { citizen_id, category, description, budget_min, budget_max, location } = req.body;

      const { data, error } = await supabase
        .from('sourcing_requests')
        .insert([{
          id: uuidv4(),
          citizen_id,
          category,
          description,
          budget_min,
          budget_max,
          location,
          status: 'OPEN'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating sourcing request:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/messages', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { sender_id, receiver_id, listing_id, request_id, content } = req.body;

      const { data, error } = await supabase
        .from('delala_messages')
        .insert([{
          id: uuidv4(),
          sender_id,
          receiver_id,
          listing_id,
          request_id,
          content,
          is_read: false
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error sending delala message:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/listings', async (req, res) => {
    try {
      const supabase = getSupabase();
      let query = supabase.from('delala_listings').select('*');
      if (req.query.delalaId) {
        query = query.eq('delala_id', req.query.delalaId);
      }
      const { data, error } = await query;
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching delala listings:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('sourcing_requests').select('*, citizen:users!citizen_id(*)');
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching delala requests:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/messages/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('delala_messages')
        .select('*')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching delala messages:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/messages/read', async (req, res) => {
    try {
      const { userId, otherUserId } = req.body;
      const supabase = getSupabase();
      const { error } = await supabase
        .from('delala_messages')
        .update({ is_read: true })
        .eq('sender_id', otherUserId)
        .eq('receiver_id', userId);
      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error marking messages as read:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- JOB HUB API ---
  apiRouter.get('/jobs/profile/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      res.json(data || null);
    } catch (err: any) {
      console.error("Error fetching job profile:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/profile', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { user_id, ...profileData } = req.body;

      const { data, error } = await supabase
        .from('job_profiles')
        .upsert([{ user_id, ...profileData }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error updating job profile:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/postings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('status', 'OPEN')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching job postings:", err);
      res.status(500).json({ error: err.message || 'Unknown error' });
    }
  });

  apiRouter.post('/jobs/postings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const jobData = req.body;

      const { data, error } = await supabase
        .from('job_postings')
        .insert([{ id: uuidv4(), ...jobData }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating job posting:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/apply', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { citizenId, jobId, merchantId, merchantName, role } = req.body;

      const { data, error } = await supabase
        .from('job_applications')
        .insert([{
          id: uuidv4(),
          job_id: jobId,
          citizen_id: citizenId,
          merchant_id: merchantId,
          merchant_name: merchantName,
          role: role,
          status: 'APPLIED'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error applying for job:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/applications/:citizenId', async (req, res) => {
    try {
      const { citizenId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_applications')
        .select('*')
        .eq('citizen_id', citizenId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching citizen applications:", err);
      res.status(500).json({ error: err.message || 'Unknown error' });
    }
  });

  apiRouter.get('/jobs/applications/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_applications')
        .select('*, users!citizen_id(name)')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const formattedData = data?.map(app => ({
        ...app,
        citizen_name: app.users?.name || 'Citizen'
      }));

      res.json(formattedData || []);
    } catch (err: any) {
      console.error("Error fetching merchant applications:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/requests/citizen/:citizenId', async (req, res) => {
    try {
      const { citizenId } = req.params;
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_consent_requests')
        .select('*')
        .eq('citizen_id', citizenId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching citizen consent requests:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/requests/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(merchantId)) {
        return res.status(400).json({ error: 'Invalid merchant ID.' });
      }

      const { data, error } = await supabase
        .from('job_consent_requests')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching merchant consent requests:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { merchant_id, citizen_id, merchant_name, requested_docs } = req.body;

      const { data, error } = await supabase
        .from('job_consent_requests')
        .insert([{
          id: uuidv4(),
          merchant_id,
          citizen_id,
          merchant_name,
          requested_docs: Array.isArray(requested_docs) ? requested_docs : [requested_docs],
          status: 'PENDING'
        }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error creating consent request:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.put('/jobs/requests/:requestId', async (req, res) => {
    try {
      const { requestId } = req.params;
      const { status } = req.body;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(requestId)) {
        return res.status(400).json({ error: 'Invalid request ID.' });
      }

      const { data, error } = await supabase
        .from('job_consent_requests')
        .update({ status })
        .eq('id', requestId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error updating consent request:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/interviews/citizen/:citizenId', async (req, res) => {
    try {
      const { citizenId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(citizenId)) {
        return res.status(400).json({ error: 'Invalid citizen ID.' });
      }

      const { data, error } = await supabase
        .from('interviews')
        .select('*')
        .eq('citizen_id', citizenId)
        .order('interview_date', { ascending: true });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching citizen interviews:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/interviews/merchant/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(merchantId)) {
        return res.status(400).json({ error: 'Invalid merchant ID.' });
      }

      const { data, error } = await supabase
        .from('interviews')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('interview_date', { ascending: true });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching merchant interviews:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/interviews', async (req, res) => {
    try {
      const supabase = getSupabase();
      const interviewData = req.body;

      const { data, error } = await supabase
        .from('interviews')
        .insert([{ id: uuidv4(), ...interviewData }])
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error scheduling interview:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/reports', async (req, res) => {
    try {
      const { merchant_id, citizen_id, field_flagged } = req.body;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('job_reports')
        .insert([{ merchant_id, citizen_id, field_flagged }])
        .select()
        .single();
        
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error reporting discrepancy:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/talent', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('job_profiles')
        .select('*, users!user_id(name)')
        .order('trust_score', { ascending: false });
      
      if (error) throw error;
      res.json(data || []);
    } catch (err: any) {
      console.error("Error fetching talent pool:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- MARKETPLACE API ---
  apiRouter.get('/marketplace/products', async (req, res) => {
    try {
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('marketplace_products')
        .select('id, merchant_id, name, description, price, image_url, category, stock, created_at')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      
      const products = data.map((p: any) => ({
        ...p,
        merchantId: p.merchant_id,
        imageUrl: p.image_url,
        sellerName: 'Verified Merchant',
        sellerLocation: 'Addis Ababa'
      }));
      
      res.json(products);
    } catch (err: any) {
      console.error("Error fetching products:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/marketplace/merchant/:merchantId/products', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('marketplace_products')
        .select('id, merchant_id, name, description, price, image_url, category, stock, created_at')
        .eq('merchant_id', merchantId);
        
      if (error) throw error;
      
      const products = data.map((p: any) => ({
        ...p,
        merchantId: p.merchant_id,
        imageUrl: p.image_url,
        sellerName: 'Verified Merchant',
        sellerLocation: 'Addis Ababa'
      }));
      
      res.json(products);
    } catch (err: any) {
      console.error("Error fetching merchant products:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/marketplace/products', async (req, res) => {
    try {
      const { merchant_id, name, description, price, image_url, category, stock } = req.body;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('marketplace_products')
        .insert({
          merchant_id,
          name,
          description,
          price,
          image_url,
          category,
          stock: stock || 0
        })
        .select('id')
        .single();
        
      if (error) throw error;
      res.json({ success: true, id: data.id });
    } catch (err: any) {
      console.error("Error creating product:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/marketplace/orders', async (req, res) => {
    try {
      const { buyerId, productId, quantity, shippingAddress } = req.body;
      const supabase = getSupabase();
      
      console.log('--- /marketplace/orders ---');
      console.log('buyerId:', buyerId);
      console.log('productId:', productId);
      
      const { data: product, error: productError } = await supabase
        .from('marketplace_products')
        .select('id, merchant_id, name, price, stock')
        .eq('id', productId)
        .single();
        
      if (productError) throw productError;
      if (!product) return res.status(404).json({ error: 'Product not found' });
      if (product.stock < quantity) return res.status(400).json({ error: 'Insufficient stock' });
      
      const totalPrice = product.price * quantity;

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!buyerId || !uuidRegex.test(buyerId)) {
        console.log('Invalid buyerId detected:', buyerId);
        return res.status(400).json({ error: 'Invalid buyer ID. Please log out and log in again.' });
      }
      if (!product.merchant_id || !uuidRegex.test(product.merchant_id)) {
        console.log('Invalid merchant_id detected:', product.merchant_id);
        return res.status(400).json({ error: 'This product belongs to a legacy merchant account and cannot be purchased.' });
      }

      // Deduct balance via Supabase
      
      const { data: buyer, error: buyerError } = await supabase.from('users').select('balance').eq('id', buyerId).single();
      if (buyerError) throw buyerError;
      
      const { data: merchant, error: merchantError } = await supabase.from('users').select('balance').eq('id', product.merchant_id).single();
      if (merchantError) throw merchantError;
      
      if (buyer.balance < totalPrice) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }
      
      const { error: updateBuyerError } = await supabase.from('users').update({ balance: buyer.balance - totalPrice }).eq('id', buyerId);
      if (updateBuyerError) throw updateBuyerError;
      
      const { error: updateMerchantError } = await supabase.from('users').update({ balance: merchant.balance + totalPrice }).eq('id', product.merchant_id);
      if (updateMerchantError) {
        await supabase.from('users').update({ balance: buyer.balance }).eq('id', buyerId);
        throw updateMerchantError;
      }
      
      const txId = `mkt-${uuidv4()}`;
      const { error: txError } = await supabase.from('transactions').insert({
        id: txId,
        user_id: buyerId,
        merchant_id: product.merchant_id,
        amount: totalPrice,
        type: 'PAYMENT',
        status: 'COMPLETED',
        description: `Marketplace: ${product.name}`
      });
      if (txError) console.error("Failed to insert transaction:", txError);

      // Create Order and Update Stock via Supabase
      const orderId = uuidv4();
      const confirmationCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      const { error: orderError } = await supabase.from('marketplace_orders').insert({
        id: orderId,
        buyer_id: buyerId,
        product_id: productId,
        quantity,
        total_amount: totalPrice,
        dispute_reason: shippingAddress,
        confirmation_code: confirmationCode,
        status: 'PAID',
        escrow_status: 'FUNDED'
      });
      
      if (orderError) throw orderError;
      
      const { error: stockError } = await supabase
        .from('marketplace_products')
        .update({ stock: product.stock - quantity })
        .eq('id', productId);
        
      if (stockError) throw stockError;
      
      res.json({ success: true, orderId, totalPrice, confirmationCode });
    } catch (err: any) {
      console.error("Order creation error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/marketplace/merchant/:merchantId/orders', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      
      const { data: orders, error: ordersError } = await supabase
        .from('marketplace_orders')
        .select(`
          id,
          buyer_id,
          product_id,
          quantity,
          total_amount,
          status,
          escrow_status,
          confirmation_code,
          tracking_number,
          dispute_reason,
          created_at,
          marketplace_products!inner (
            id,
            name,
            image_url,
            price,
            merchant_id
          )
        `)
        .eq('marketplace_products.merchant_id', merchantId)
        .order('created_at', { ascending: false });
        
      if (ordersError) throw ordersError;
      
      const formattedOrders = (orders || []).map((o: any) => ({
        id: o.id,
        status: o.status,
        totalAmount: o.total_amount,
        quantity: o.quantity,
        confirmationCode: o.confirmation_code,
        trackingNumber: o.tracking_number,
        product: {
          id: o.marketplace_products?.id,
          name: o.marketplace_products?.name,
          imageUrl: o.marketplace_products?.image_url,
          price: o.marketplace_products?.price
        },
        shippingAddress: o.shipping_address || o.dispute_reason,
        createdAt: o.created_at
      }));
      
      res.json(formattedOrders);
    } catch (err: any) {
      console.error("Error fetching merchant orders:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/marketplace/orders/:orderId/ship', async (req, res) => {
    try {
      const { orderId } = req.params;
      const { trackingNumber } = req.body;
      const supabase = getSupabase();
      
      const { error } = await supabase
        .from('marketplace_orders')
        .update({
          status: 'SHIPPED',
          tracking_number: trackingNumber || null
        })
        .eq('id', orderId);
      
      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error shipping order:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/marketplace/orders/:orderId/confirm', async (req, res) => {
    try {
      const { orderId } = req.params;
      const { code } = req.body;
      const supabase = getSupabase();
      
      const { data: order, error: orderError } = await supabase
        .from('marketplace_orders')
        .select('id, total_amount, confirmation_code, marketplace_products(merchant_id)')
        .eq('id', orderId)
        .single();
      
      if (orderError) throw orderError;
      if (!order) return res.status(404).json({ error: 'Order not found' });
      
      if (order.confirmation_code !== code) {
        return res.status(400).json({ error: 'Invalid confirmation code' });
      }
      
      const { error: updateError } = await supabase
        .from('marketplace_orders')
        .update({ 
          status: 'COMPLETED',
          escrow_status: 'RELEASED'
        })
        .eq('id', orderId);
        
      if (updateError) throw updateError;

      // Increment merchant balance
      const merchantId = order.marketplace_products?.merchant_id;
      if (merchantId) {
        const { error: balanceError } = await supabase.rpc('increment_balance', {
          p_user_id: merchantId,
          p_amount: order.total_amount
        });

        if (balanceError) {
          console.error("Error incrementing merchant balance:", balanceError);
        }
      }
      
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error confirming order:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/marketplace/orders/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const supabase = getSupabase();
      
      const { data: orders, error: ordersError } = await supabase
        .from('marketplace_orders')
        .select(`
          id,
          buyer_id,
          product_id,
          quantity,
          total_amount,
          status,
          escrow_status,
          confirmation_code,
          tracking_number,
          dispute_reason,
          created_at,
          marketplace_products (
            id,
            name,
            image_url,
            price
          )
        `)
        .eq('buyer_id', userId)
        .order('created_at', { ascending: false });
      
      if (ordersError) throw ordersError;
      
      const formattedOrders = orders.map((o: any) => ({
        id: o.id,
        status: o.status,
        totalAmount: o.total_amount,
        quantity: o.quantity,
        confirmationCode: o.confirmation_code,
        trackingNumber: o.tracking_number,
        product: {
          id: o.marketplace_products?.id,
          name: o.marketplace_products?.name,
          imageUrl: o.marketplace_products?.image_url,
          price: o.marketplace_products?.price
        },
        shippingAddress: o.shipping_address || o.dispute_reason,
        createdAt: o.created_at
      }));
      
      res.json(formattedOrders);
    } catch (err: any) {
      console.error("Error fetching orders:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- PARKING API ---
  apiRouter.post('/parking/lots', async (req, res) => {
    try {
      const { merchant_id, name, location_lat, location_lng, total_spots, price_per_hour, base_rate } = req.body;
      const supabase = getSupabase();
      
      const { data: lot, error: lotError } = await supabase
        .from('parking_lots')
        .insert({
          merchant_id,
          name,
          address: `Lat: ${location_lat}, Lng: ${location_lng}`,
          total_spots,
          base_rate: base_rate || price_per_hour,
        })
        .select('id')
        .single();

      if (lotError) throw lotError;

      const spots = [];
      for (let i = 1; i <= total_spots; i++) {
        spots.push({
          lot_id: lot.id,
          spot_number: i,
          status: 'AVAILABLE'
        });
      }

      const { error: spotsError } = await supabase
        .from('parking_spots')
        .insert(spots);

      if (spotsError) throw spotsError;

      res.json({ success: true, lotId: lot.id });
    } catch (err: any) {
      console.error('Error creating parking lot:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/lots/:merchantId', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      const { data: lots, error: lotsError } = await supabase
        .from('parking_lots')
        .select('id, merchant_id, name, address, total_spots, base_rate')
        .eq('merchant_id', merchantId);
      
      if (lotsError) throw lotsError;
      res.json(lots);
    } catch (err: any) {
      console.error('Error fetching merchant parking lots:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/lots/single/:lotId', async (req, res) => {
    try {
      const { lotId } = req.params;
      const supabase = getSupabase();
      const { data: lot, error: lotError } = await supabase
        .from('parking_lots')
        .select('id, merchant_id, name, address, total_spots, base_rate')
        .eq('id', lotId)
        .single();
      
      if (lotError) throw lotError;
      if (!lot) return res.status(404).json({ error: 'Lot not found' });
      res.json(lot);
    } catch (err: any) {
      console.error('Error fetching parking lot details:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.put('/parking/lots/:lotId', async (req, res) => {
    try {
      const { lotId } = req.params;
      const { name, total_spots, price_per_hour, base_rate } = req.body;
      const supabase = getSupabase();
      
      const { error } = await supabase
        .from('parking_lots')
        .update({
          name,
          total_spots,
          base_rate: base_rate || price_per_hour,
        })
        .eq('id', lotId);
      
      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error updating parking lot:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/lots/:lotId/spots', async (req, res) => {
    try {
      const { lotId } = req.params;
      const supabase = getSupabase();
      const { data: spots, error: spotsError } = await supabase
        .from('parking_spots')
        .select('id, lot_id, spot_number, status')
        .eq('lot_id', lotId);
      
      if (spotsError) throw spotsError;
      res.json(spots);
    } catch (err: any) {
      console.error('Error fetching parking lot spots:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.put('/parking/lots/:lotId/spots/:spotId', async (req, res) => {
    try {
      const { spotId } = req.params;
      const { status } = req.body;
      const supabase = getSupabase();
      
      const { error } = await supabase
        .from('parking_spots')
        .update({ status })
        .eq('id', spotId);
      
      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error updating parking spot:', err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/debug/merchants', async (req, res) => {
    try {
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('merchants')
        .select('id, name, email');
        
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error fetching merchants:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/debug/populate-spots', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data: lots, error: lotsError } = await supabase.from('parking_lots').select('id, total_spots');
      if (lotsError) throw lotsError;

      for (const lot of lots) {
        const { data: existingSpots, error: spotsError } = await supabase
          .from('parking_spots')
          .select('id', { count: 'exact', head: true })
          .eq('lot_id', lot.id);
        
        if (spotsError) throw spotsError;

        if (existingSpots === null || (existingSpots as any).count === 0) {
          const spots = [];
          for (let i = 1; i <= (lot.total_spots || 5); i++) {
            spots.push({
              lot_id: lot.id,
              spot_number: i,
              status: 'AVAILABLE'
            });
          }
          const { error: insertError } = await supabase.from('parking_spots').insert(spots);
          if (insertError) throw insertError;
        }
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error populating spots:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/debug/data', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data: lots, error: lotsError } = await supabase.from('parking_lots').select('id, merchant_id, name, address, total_spots, base_rate');
      if (lotsError) throw lotsError;
      const { data: spots, error: spotsError } = await supabase.from('parking_spots').select('id, lot_id, spot_number, status');
      if (spotsError) throw spotsError;
      res.json({ lots, spots });
    } catch (err: any) {
      console.error("Error fetching debug data:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/spots/available', async (req, res) => {
    try {
      // Ensure all lots have spots (simplified logic for Supabase)
      const supabase = getSupabase();
      const { data: lots, error: lotsError } = await supabase.from('parking_lots').select('id, total_spots');
      if (lotsError) throw lotsError;
      
      for (const lot of lots) {
        const { count, error: countError } = await supabase
          .from('parking_spots')
          .select('id', { count: 'exact', head: true })
          .eq('lot_id', lot.id);
        
        if (countError) throw countError;
        
        if (count === 0) {
          const spots = [];
          for (let i = 1; i <= (lot.total_spots || 5); i++) {
            spots.push({
              lot_id: lot.id,
              spot_number: `Spot ${i}`,
              status: 'AVAILABLE'
            });
          }
          const { error: insertError } = await supabase.from('parking_spots').insert(spots);
          if (insertError) throw insertError;
        }
      }

      const { q } = req.query;
      
      let query = supabase
        .from('parking_spots')
        .select(`
          id,
          spot_number,
          lot_id,
          status,
          parking_lots (
            id,
            name,
            base_rate,
            merchant_id,
            address
          )
        `)
        .eq('status', 'AVAILABLE');
        
      if (q) {
        query = query.ilike('parking_lots.name', `%${q}%`);
      }
      
      const { data: availableSpots, error: spotsError } = await query;
      if (spotsError) throw spotsError;
      
      const spots = availableSpots.map((s: any) => ({
        id: s.id,
        name: s.spot_number,
        status: 'AVAILABLE',
        lotId: s.lot_id,
        lotName: s.parking_lots.name,
        merchantId: s.parking_lots.merchant_id,
        location: s.parking_lots.address,
        distance: '0.5 km', // Mock distance
        pricePerHour: s.parking_lots.base_rate
      }));
      
      console.log(`[DEBUG] Available spots returned: ${spots.length}`);
      res.json(spots);
    } catch (err: any) {
      console.error("Error fetching available spots:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/parking/session/start', async (req, res) => {
    try {
      const { userId, spotId } = req.body;
      const supabase = getSupabase();
      
      // Check if spot exists and is available
      const { data: spot, error: spotError } = await supabase
        .from('parking_spots')
        .select('id, status')
        .eq('id', spotId)
        .single();
        
      if (spotError) throw spotError;
      if (!spot || spot.status !== 'AVAILABLE') throw new Error('Spot not found or already occupied');
      
      const sessionId = uuidv4();
      
      // Create Session
      const { error: sessionError } = await supabase
        .from('parking_sessions')
        .insert({
          id: sessionId,
          user_id: userId,
          spot_id: spotId,
          start_time: new Date().toISOString(),
          status: 'ACTIVE'
        });
        
      if (sessionError) throw sessionError;
      
      // Mark Spot Occupied
      const { error: updateError } = await supabase
        .from('parking_spots')
        .update({ status: 'OCCUPIED' })
        .eq('id', spotId);
        
      if (updateError) throw updateError;
      
      res.json({ 
        success: true, 
        session: { 
          id: sessionId, 
          user_id: userId, 
          spot_id: spotId, 
          start_time: new Date().toISOString(), 
          status: 'ACTIVE' 
        } 
      });
    } catch (err: any) {
      console.error("Error starting parking session:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/parking/session/end', async (req, res) => {
    try {
      const { sessionId } = req.body;
      const supabase = getSupabase();
      
      // Get Session
      const { data: session, error: sessionError } = await supabase
        .from('parking_sessions')
        .select(`
          id,
          user_id,
          spot_id,
          start_time,
          status,
          total_cost,
          parking_spots (
            id,
            parking_lots (
              id,
              base_rate
            )
          )
        `)
        .eq('id', sessionId)
        .single();
        
      if (sessionError) throw sessionError;
      if (!session) throw new Error('Session not found');
      if (session.status === 'COMPLETED') throw new Error('Session already ended');
      
      const endTime = new Date();
      const startTime = new Date(session.start_time);
      const durationHours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
      
      const price = session.parking_spots?.parking_lots?.base_rate || 10;
      const totalCost = Math.max(price * durationHours, price);
      
      // Update Session
      const { error: updateSessionError } = await supabase
        .from('parking_sessions')
        .update({ 
          end_time: endTime.toISOString(), 
          status: 'COMPLETED', 
          total_cost: totalCost 
        })
        .eq('id', sessionId);
        
      if (updateSessionError) throw updateSessionError;
      
      // Free Spot
      const { error: updateSpotError } = await supabase
        .from('parking_spots')
        .update({ status: 'AVAILABLE' })
        .eq('id', session.spot_id);
        
      if (updateSpotError) throw updateSpotError;
      
      res.json({ success: true, totalCost, durationHours });
    } catch (err: any) {
      console.error("Error ending parking session:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/session/user/:userId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('parking_sessions')
        .select(`
          id,
          user_id,
          spot_id,
          start_time,
          end_time,
          status,
          total_cost,
          parking_spots (
            id,
            spot_number,
            parking_lots (
              id,
              name
            )
          )
        `)
        .eq('user_id', req.params.userId)
        .order('start_time', { ascending: false });
        
      if (error) throw error;
      
      const sessions = (data || []).map((s: any) => ({
        ...s,
        lot_name: s.parking_spots?.parking_lots?.name,
        spot_number: s.parking_spots?.spot_number
      }));
      
      res.json(sessions);
    } catch (err: any) {
      console.error("Error fetching user parking sessions:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/parking/session/merchant/:merchantId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('parking_sessions')
        .select(`
          id,
          user_id,
          spot_id,
          start_time,
          end_time,
          status,
          total_cost,
          parking_spots (
            id,
            spot_number,
            parking_lots (
              id,
              name
            )
          )
        `)
        .eq('parking_spots.parking_lots.merchant_id', req.params.merchantId)
        .order('start_time', { ascending: false });
        
      if (error) throw error;
      
      const sessions = (data || []).map((s: any) => ({
        ...s,
        lot_name: s.parking_spots?.parking_lots?.name,
        spotName: s.parking_spots?.spot_number
      }));
      
      res.json(sessions);
    } catch (err: any) {
      console.error("Error fetching merchant parking sessions:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- RESTAURANT API ---
  apiRouter.get('/restaurants', (req, res) => {
    try {
      const restaurants = db.prepare("SELECT * FROM restaurants ORDER BY rating DESC").all();
      res.json(restaurants);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/restaurants/:id', (req, res) => {
    try {
      const restaurant = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(req.params.id);
      if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
      res.json(restaurant);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/restaurants/:id/tables', (req, res) => {
    try {
      const tables = db.prepare("SELECT * FROM restaurant_tables WHERE restaurant_id = ?").all(req.params.id);
      res.json(tables);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/restaurants/:id/bookings', (req, res) => {
    try {
      const { userId, tableId, bookingTime, guestCount } = req.body;
      const id = uuidv4();
      db.prepare(`
        INSERT INTO restaurant_bookings (id, user_id, restaurant_id, table_id, booking_time, guest_count, status)
        VALUES (?, ?, ?, ?, ?, ?, 'PENDING')
      `).run(id, userId, req.params.id, tableId, bookingTime, guestCount);
      
      // Update table status if tableId is provided
      if (tableId) {
        db.prepare("UPDATE restaurant_tables SET status = 'BOOKED' WHERE id = ?").run(tableId);
      }
      
      res.json({ id, status: 'PENDING' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/restaurants/:id/bookings', async (req, res) => {
    try {
      const bookings = db.prepare(`
        SELECT b.*, t.table_number
        FROM restaurant_bookings b
        LEFT JOIN restaurant_tables t ON b.table_id = t.id
        WHERE b.restaurant_id = ?
        ORDER BY b.booking_time ASC
      `).all(req.params.id);
      
      // Fetch user info from Supabase for these bookings
      const userIds = [...new Set(bookings.map((b: any) => b.user_id))].filter(Boolean);
      if (userIds.length > 0) {
        try {
          const supabase = getSupabase();
          const { data: users, error } = await supabase.from('users').select('id, name, phone').in('id', userIds);
          if (!error && users) {
            const userMap = Object.fromEntries(users.map((u: any) => [u.id, u]));
            bookings.forEach((b: any) => {
              if (userMap[b.user_id]) {
                b.user_name = userMap[b.user_id].name;
                b.user_phone = userMap[b.user_id].phone;
              }
            });
          }
        } catch (supaErr) {
          console.error("Failed to fetch user info from Supabase:", supaErr);
        }
      }
      
      res.json(bookings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/bookings/user/:userId', (req, res) => {
    try {
      const bookings = db.prepare(`
        SELECT b.*, r.name as restaurant_name, t.table_number
        FROM restaurant_bookings b
        JOIN restaurants r ON b.restaurant_id = r.id
        LEFT JOIN restaurant_tables t ON b.table_id = t.id
        WHERE b.user_id = ?
        ORDER BY b.booking_time DESC
      `).all(req.params.userId);
      res.json(bookings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/restaurants/:id/orders', (req, res) => {
    try {
      const { userId, bookingId, items, totalPrice, tableNumber } = req.body;
      const id = uuidv4();
      db.prepare(`
        INSERT INTO restaurant_orders (id, booking_id, user_id, restaurant_id, items, total_price, status, table_number)
        VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)
      `).run(id, bookingId, userId, req.params.id, JSON.stringify(items), totalPrice, tableNumber);
      res.json({ id, status: 'PENDING' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/restaurants/:id/orders', (req, res) => {
    try {
      const orders = db.prepare("SELECT * FROM restaurant_orders WHERE restaurant_id = ? ORDER BY created_at DESC").all(req.params.id);
      // Parse items JSON
      const parsedOrders = orders.map((o: any) => ({
        ...o,
        items: JSON.parse(o.items)
      }));
      res.json(parsedOrders);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.patch('/orders/:id/status', (req, res) => {
    try {
      const { status } = req.body;
      db.prepare("UPDATE restaurant_orders SET status = ? WHERE id = ?").run(status, req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.patch('/bookings/:id/status', (req, res) => {
    try {
      const { status } = req.body;
      db.prepare("UPDATE restaurant_bookings SET status = ? WHERE id = ?").run(status, req.params.id);
      
      // If completed or cancelled, free up the table
      if (status === 'COMPLETED' || status === 'CANCELLED') {
        const booking = db.prepare("SELECT table_id FROM restaurant_bookings WHERE id = ?").get(req.params.id);
        if (booking && booking.table_id) {
          db.prepare("UPDATE restaurant_tables SET status = 'AVAILABLE' WHERE id = ?").run(booking.table_id);
        }
      }
      
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.patch('/tables/:id/status', (req, res) => {
    try {
      const { status } = req.body;
      db.prepare("UPDATE restaurant_tables SET status = ? WHERE id = ?").run(status, req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/restaurants/:id/tables', (req, res) => {
    try {
      const { tableNumber, capacity, status } = req.body;
      const tableId = uuidv4();
      db.prepare(`
        INSERT INTO restaurant_tables (id, restaurant_id, table_number, capacity, status, position_x, position_y)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(tableId, req.params.id, tableNumber, capacity || 4, status || 'AVAILABLE', 0, 0);
      
      const table = db.prepare("SELECT * FROM restaurant_tables WHERE id = ?").get(tableId);
      res.json(table);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/merchant/restaurants/:merchantId', (req, res) => {
    try {
      const restaurant = db.prepare("SELECT * FROM restaurants WHERE merchant_id = ?").get(req.params.merchantId);
      res.json(restaurant || null);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/restaurants', (req, res) => {
    try {
      const { merchantId, name, description, category, location, imageUrl, tableCount } = req.body;
      const id = uuidv4();
      db.prepare(`
        INSERT INTO restaurants (id, merchant_id, name, description, category, location, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, merchantId, name, description, category, location, imageUrl);
      
      // Create tables based on tableCount (default to 10 if not provided)
      const count = tableCount || 10;
      for (let i = 1; i <= count; i++) {
        db.prepare(`
          INSERT INTO restaurant_tables (id, restaurant_id, table_number, capacity, status, position_x, position_y)
          VALUES (?, ?, ?, ?, 'AVAILABLE', ?, ?)
        `).run(uuidv4(), id, `Table ${i}`, i <= 4 ? 2 : 4, (i-1) % 5 * 150, Math.floor((i-1) / 5) * 150);
      }
      
      res.json({ id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });
  apiRouter.get('/transport/bus/merchant/:merchantId/routes', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('bus_routes')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('departure_time', { ascending: true });
        
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error fetching bus routes:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/transport/bus/routes', async (req, res) => {
    try {
      const { merchant_id, from_location, to_location, departure_time, price, capacity } = req.body;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('bus_routes')
        .insert({
          merchant_id,
          origin: from_location,
          destination: to_location,
          departure_time,
          price,
          available_seats: capacity
        })
        .select()
        .single();
        
      if (error) throw error;
      res.json({ success: true, id: data.id });
    } catch (err: any) {
      console.error("Error creating bus route:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/transport/bus/merchant/:merchantId/bookings', async (req, res) => {
    try {
      const { merchantId } = req.params;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('bus_tickets')
        .select(`
          *,
          bus_routes!inner (
            origin,
            destination,
            departure_time,
            merchant_id
          )
        `)
        .eq('bus_routes.merchant_id', merchantId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      console.error("Error fetching bus bookings:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/transport/bus/tickets/:ticketId/verify', async (req, res) => {
    try {
      const { ticketId } = req.params;
      const supabase = getSupabase();
      
      const { data, error } = await supabase
        .from('bus_tickets')
        .update({ status: 'VERIFIED' })
        .eq('id', ticketId)
        .select();
        
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('Ticket not found');
      
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error verifying ticket:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Serve uploads directory statically
  app.use('/uploads', express.static(uploadsDir));

  // --- DELALA (BROKER) ROUTES ---
  apiRouter.get('/delala/listings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { delalaId, category } = req.query;
      let query = supabase.from('delala_listings').select('*');
      if (delalaId) query = query.eq('delala_id', delalaId);
      if (category) query = query.eq('category', category);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/listings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('delala_listings').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('sourcing_requests').select('*').order('created_at', { ascending: false });
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('sourcing_requests').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/profile/:userId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('delala_profiles').select('*').eq('user_id', req.params.userId).single();
      if (error && error.code !== 'PGRST116') return res.status(500).json({ error: error.message });
      res.json(data || null);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/profile', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { user_id, ...profileData } = req.body;
      const { data, error } = await supabase.from('delala_profiles').upsert({ user_id, ...profileData }).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/messages', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('delala_messages').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/delala/messages/:userId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { otherUserId } = req.query;
      let query = supabase.from('delala_messages').select('*');
      
      if (otherUserId) {
        query = query.or(`and(sender_id.eq.${req.params.userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${req.params.userId})`);
      } else {
        query = query.or(`sender_id.eq.${req.params.userId},receiver_id.eq.${req.params.userId}`);
      }
      
      const { data, error } = await query.order('created_at', { ascending: true });
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/delala/messages/read', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { userId, otherUserId } = req.body;
      const { data, error } = await supabase
        .from('delala_messages')
        .update({ is_read: true })
        .eq('receiver_id', userId)
        .eq('sender_id', otherUserId);
      
      if (error) return res.status(500).json({ error: error.message });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- JOB (CAREER HUB) ROUTES ---
  apiRouter.get('/jobs/postings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_postings').select('*').eq('status', 'OPEN').order('created_at', { ascending: false });
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/postings', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_postings').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/apply', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { citizenId, jobId, merchantId, merchantName, role } = req.body;
      const { data, error } = await supabase.from('job_applications').insert([{
        citizen_id: citizenId,
        job_id: jobId,
        merchant_id: merchantId,
        role: role,
        status: 'APPLIED'
      }]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/profile/:userId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_profiles').select('*').eq('user_id', req.params.userId).single();
      if (error && error.code !== 'PGRST116') return res.status(500).json({ error: error.message });
      res.json(data || null);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/profile', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { user_id, ...profileData } = req.body;
      const { data, error } = await supabase.from('job_profiles').upsert({ user_id, ...profileData }).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/applications/:citizenId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_applications').select('*').eq('citizen_id', req.params.citizenId);
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/applications/merchant/:merchantId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_applications')
        .select('*, users!job_applications_citizen_id_fkey(name)')
        .eq('merchant_id', req.params.merchantId);
      
      if (error) return res.status(500).json({ error: error.message });
      
      // Map to include citizen name
      const mapped = data.map(d => ({
        ...d,
        citizen_name: d.users?.name || 'Citizen'
      }));
      res.json(mapped);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/interviews/citizen/:citizenId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_interviews').select('*').eq('citizen_id', req.params.citizenId);
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/interviews/merchant/:merchantId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_interviews').select('*').eq('merchant_id', req.params.merchantId);
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/interviews', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_interviews').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/requests/citizen/:citizenId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_access_requests').select('*').eq('citizen_id', req.params.citizenId);
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/requests/merchant/:merchantId', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_access_requests').select('*').eq('merchant_id', req.params.merchantId);
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/jobs/requests', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_access_requests').insert([req.body]).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.put('/jobs/requests/:id', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_access_requests').update(req.body).eq('id', req.params.id).select();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/jobs/talent', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('job_profiles').select('*, users(name)');
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Upload endpoint
  apiRouter.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, type: req.file.mimetype });
  });

  // Request logging middleware
  apiRouter.use((req, res, next) => {
    console.log(`[API REQUEST] ${req.method} ${req.url}`);
    next();
  });

  // Chapa Endpoints
  apiRouter.post("/create-checkout-session", async (req, res) => {
    const { amount, currency, productName, email, firstName, lastName, txRef, successUrl, cancelUrl } = req.body;
    const chapa = getChapaConfig();

    if (!chapa) {
      return res.status(503).json({ error: "Chapa not configured." });
    }

    try {
      let finalAmount = parseFloat(amount);
      if (isNaN(finalAmount)) {
        return res.status(400).json({ error: "Invalid amount" });
      }
      
      const finalCurrency = currency || 'ETB';
      const transactionRef = txRef || `tx-${uuidv4()}`;
      
      // Strict email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      // Use the user's provided email as the robust fallback
      let userEmail = 'joe.joeeee.joe@gmail.com';
      
      if (email && typeof email === 'string' && emailRegex.test(email.trim())) {
        userEmail = email.trim();
      }
      
      console.log(`[Chapa Init] Amount: ${finalAmount}, Email: ${userEmail} (Original: ${email}), TxRef: ${transactionRef}`);

      // Determine Base URL (use Env Var, or fallback to Request Headers)
      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const host = req.headers['x-forwarded-host'] || req.get('host');
      const baseUrl = process.env.VITE_APP_URL || `${protocol}://${host}`;

      // Chapa Initialize API
      const response = await fetch(`${chapa.baseUrl}/transaction/initialize`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${chapa.secretKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: finalAmount.toString(),
          currency: finalCurrency,
          email: userEmail,
          first_name: firstName || 'Customer',
          last_name: lastName || 'User',
          tx_ref: transactionRef,
          callback_url: `${baseUrl}/api/chapa/webhook`,
          return_url: successUrl, // Chapa redirects here on success
          "customization[title]": productName || 'Service Payment',
          "customization[description]": "Payment for services"
        })
      });
      
      const data = await response.json();
      console.log('Chapa response:', data);
      
      if (data.status === 'success' && data.data && data.data.checkout_url) {
        res.json({ url: data.data.checkout_url });
      } else {
        res.status(500).json({ error: "Payment initialization failed" });
      }
    } catch (err) {
      console.error("Chapa error:", err);
      res.status(500).json({ error: "Payment initialization failed" });
    }
  });

  // --- ADDITIONAL SYSTEM ROUTES ---

  apiRouter.get('/health', async (req, res) => {
    const health: any = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: 'unknown'
    };

    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('users').select('id').limit(1);
      if (error) {
        health.supabase = 'error';
        health.supabaseError = error.message;
        health.status = 'degraded';
      } else {
        health.supabase = 'connected';
        
        // Check KYB table
        const { error: kybError } = await supabase.from('merchant_kyb_data').select('user_id').limit(1);
        if (kybError) {
          health.kybTable = 'missing_or_error';
          health.kybError = kybError.message;
          // Don't mark as degraded if only KYB is missing, but report it
        } else {
          health.kybTable = 'ok';
        }
      }
    } catch (e: any) {
      health.supabase = 'failed_to_initialize';
      health.supabaseError = e.message;
      health.status = 'error';
    }

    res.status(health.status === 'error' ? 500 : 200).json(health);
  });

  apiRouter.post('/pay', async (req, res) => {
    try {
      const { userId, merchantId, amount, description } = req.body;
      const supabase = getSupabase();
      const txId = `tx-${uuidv4()}`;

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID. Please log out and log in again.' });
      }

      let targetMerchantId = merchantId;
      if (!uuidRegex.test(merchantId)) {
        // Handle system merchant IDs like 'm_transport' or 'm_anbessa_bus'
        const searchName = merchantId.startsWith('m_') 
          ? merchantId.substring(2).replace(/_/g, ' ') 
          : merchantId;
          
        const { data: merchants } = await supabase
          .from('users')
          .select('id')
          .eq('role', 'merchant')
          .or(`merchant_name.ilike.%${searchName}%,name.ilike.%${searchName}%`)
          .limit(1);
          
        if (merchants && merchants.length > 0) {
          targetMerchantId = merchants[0].id;
          console.log(`Mapped system merchant ${merchantId} to real merchant ${targetMerchantId}`);
        } else {
          // Fallback to any merchant if no specific one found
          const { data: anyMerchant } = await supabase
            .from('users')
            .select('id')
            .eq('role', 'merchant')
            .limit(1);
            
          if (anyMerchant && anyMerchant.length > 0) {
            targetMerchantId = anyMerchant[0].id;
            console.log(`Mapped system merchant ${merchantId} to fallback merchant ${targetMerchantId}`);
          } else {
            return res.status(400).json({ error: `Invalid merchant ID: ${merchantId}. No merchants found in system to process this payment.` });
          }
        }
      }

      const { data: buyer, error: buyerError } = await supabase.from('users').select('balance').eq('id', userId).single();
      if (buyerError) throw buyerError;
      
      const { data: merchant, error: merchantError } = await supabase.from('users').select('balance').eq('id', targetMerchantId).single();
      if (merchantError) throw merchantError;
      
      if (buyer.balance < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }
      
      const { error: updateBuyerError } = await supabase.from('users').update({ balance: buyer.balance - amount }).eq('id', userId);
      if (updateBuyerError) throw updateBuyerError;
      
      const { error: updateMerchantError } = await supabase.from('users').update({ balance: merchant.balance + amount }).eq('id', targetMerchantId);
      if (updateMerchantError) {
        await supabase.from('users').update({ balance: buyer.balance }).eq('id', userId);
        throw updateMerchantError;
      }
      
      const { error: txError } = await supabase.from('transactions').insert({
        id: txId,
        user_id: userId,
        merchant_id: targetMerchantId,
        amount: amount,
        type: 'PAYMENT',
        status: 'COMPLETED',
        description: description
      });
      if (txError) console.error("Failed to insert transaction:", txError);

      res.json({ success: true, transactionId: txId });
    } catch (err: any) {
      console.error("Payment error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/utility/bill/:type/:customerId', async (req, res) => {
    try {
      const { type, customerId } = req.params;
      // Mock utility bill data
      const bill = {
        id: uuidv4(),
        type,
        customerId,
        amount: Math.floor(Math.random() * 500) + 100,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'UNPAID'
      };
      res.json(bill);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/transport/journey/start', async (req, res) => {
    try {
      const { userId, type, startStation } = req.body;
      const journeyId = uuidv4();
      // Mock journey start
      res.json({ success: true, journeyId, startTime: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/transport/journey/end', async (req, res) => {
    try {
      const { journeyId, endStation } = req.body;
      // Mock journey end
      res.json({ success: true, endTime: new Date().toISOString(), fare: 15.00 });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/reports', async (req, res) => {
    try {
      const supabase = getSupabase();
      const reportData = req.body;
      const { data, error } = await supabase
        .from('city_reports')
        .insert([{ id: uuidv4(), ...reportData }])
        .select()
        .single();
      
      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/verify-payment/:txRef', async (req, res) => {
    try {
      const { txRef } = req.params;
      // Mock verification logic
      res.json({ status: 'success', txRef });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/wallet/fund', async (req, res) => {
    try {
      const { userId, amount } = req.body;
      const supabase = getSupabase();
      
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        return res.status(400).json({ error: 'Invalid user ID. Please log out and log in again.' });
      }

      const { data: user, error: fetchError } = await supabase
        .from('users')
        .select('balance')
        .eq('id', userId)
        .single();
      if (fetchError) throw fetchError;

      const newBalance = (user.balance || 0) + Number(amount);

      const { error: updateError } = await supabase
        .from('users')
        .update({ balance: newBalance })
        .eq('id', userId);
      if (updateError) throw updateError;
      
      res.json({ success: true, balance: newBalance });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/traffic/fines/:identifier', async (req, res) => {
    try {
      const { identifier } = req.params;
      // Mock traffic fines
      const fines = [
        { id: uuidv4(), plateNumber: identifier, violation: 'Speeding', amount: 500, status: 'UNPAID', date: new Date().toISOString() }
      ];
      res.json(fines);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/traffic/fines/:fineId/pay', async (req, res) => {
    try {
      const { fineId } = req.params;
      const { userId } = req.body;
      // Mock payment
      res.json({ success: true, transactionId: uuidv4() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.get('/education/student/:identifier', async (req, res) => {
    try {
      const { identifier } = req.params;
      // Mock student and fees
      const student = { id: identifier, name: 'Abebe Bikila', school: 'Addis Ababa High School' };
      const fees = [
        { id: uuidv4(), type: 'Tuition', amount: 1200, status: 'UNPAID', dueDate: new Date().toISOString() }
      ];
      res.json({ student, fees });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/education/fees/:feeId/pay', async (req, res) => {
    try {
      const { feeId } = req.params;
      const { userId } = req.body;
      // Mock payment
      res.json({ success: true, transactionId: uuidv4() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  apiRouter.post('/chapa/webhook', async (req, res) => {
    console.log('[Chapa Webhook]', req.body);
    res.json({ status: 'received' });
  });

  // Vite / Static
  if (process.env.NODE_ENV !== "production") {
    console.log("Initializing Vite middleware...");
    let vite: any;
    try {
      vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("Vite middleware initialized.");
    } catch (e) {
      console.error("Vite middleware failed:", e);
    }

    // SPA fallback for dev mode
    app.use('*', async (req, res, next) => {
      if (!vite) return next();
      const url = req.originalUrl;
      
      // Skip API and files with extensions (Vite should handle these or they should 404)
      if (url.startsWith('/api') || url.includes('.')) {
        return next();
      }
      
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        if (!fs.existsSync(templatePath)) {
          return next();
        }
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Server failed to start:", err);
});
