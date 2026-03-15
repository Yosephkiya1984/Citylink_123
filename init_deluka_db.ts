import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error("DATABASE_URL or SUPABASE_DB_URL is not set.");
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

const sql = `
-- Create Delala Profiles Table
CREATE TABLE IF NOT EXISTS delala_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- Assuming auth.users or public.users
  tier TEXT DEFAULT 'NEIGHBORHOOD',
  rating NUMERIC DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  office_location TEXT,
  deposit_amount NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Delala Listings Table
CREATE TABLE IF NOT EXISTS delala_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delala_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  price NUMERIC NOT NULL,
  is_negotiable BOOLEAN DEFAULT FALSE,
  images TEXT[],
  location TEXT,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Sourcing Requests Table
CREATE TABLE IF NOT EXISTS sourcing_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_min NUMERIC,
  budget_max NUMERIC,
  location TEXT,
  status TEXT DEFAULT 'OPEN',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Delala Messages Table
CREATE TABLE IF NOT EXISTS delala_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES delala_listings(id) ON DELETE SET NULL,
  request_id UUID REFERENCES sourcing_requests(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (Row Level Security) - Optional but good practice
ALTER TABLE delala_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE delala_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sourcing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE delala_messages ENABLE ROW LEVEL SECURITY;

-- Create Policies (Simplified for now: public access for demo)
CREATE POLICY "Public profiles are viewable by everyone." ON delala_profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON delala_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile." ON delala_profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Listings are viewable by everyone." ON delala_listings FOR SELECT USING (true);
CREATE POLICY "Delalas can insert listings." ON delala_listings FOR INSERT WITH CHECK (auth.uid() = delala_id);
CREATE POLICY "Delalas can update own listings." ON delala_listings FOR UPDATE USING (auth.uid() = delala_id);

CREATE POLICY "Requests are viewable by everyone." ON sourcing_requests FOR SELECT USING (true);
CREATE POLICY "Citizens can insert requests." ON sourcing_requests FOR INSERT WITH CHECK (auth.uid() = citizen_id);

CREATE POLICY "Messages are viewable by sender or receiver." ON delala_messages FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send messages." ON delala_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
`;

async function run() {
  const client = await pool.connect();
  try {
    console.log("Connected to database. Running SQL...");
    // We need to check if 'users' table is in 'public' or 'auth'.
    // In Supabase, 'auth.users' is the default user table, but often apps create a 'public.users' table that references it or mirrors it.
    // Let's check if 'public.users' exists.
    const res = await client.query("SELECT to_regclass('public.users');");
    const publicUsersExists = res.rows[0].to_regclass;
    
    let adjustedSql = sql;
    if (publicUsersExists) {
      console.log("Found public.users table. Adjusting foreign keys...");
      adjustedSql = adjustedSql.replace(/REFERENCES auth\.users\(id\)/g, "REFERENCES public.users(id)");
    } else {
      console.log("No public.users table found. Using auth.users (this might fail if RLS prevents access or if using service role key without proper setup).");
    }

    // Also replace gen_random_uuid() with uuid_generate_v4() if pgcrypto is enabled, or vice versa.
    // Let's try uuid_generate_v4() as it is more common in older setups, but gen_random_uuid() is standard in newer PG.
    // The previous error logs didn't show UUID errors, but let's be safe.
    // Actually, `server.ts` uses `uuidv4()` from `uuid` package for IDs in INSERT statements, so the DB default might not matter if we always provide ID.
    // But for the table definition, we need a default.
    // Let's stick to `gen_random_uuid()` as it is built-in in PG 13+.

    await client.query(adjustedSql);
    console.log("SQL executed successfully.");
  } catch (err) {
    console.error("Error executing SQL:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
