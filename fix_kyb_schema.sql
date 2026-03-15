-- SQL to fix missing tables in Supabase (Updated for TEXT IDs)

-- 1. Merchant KYB Data Table
CREATE TABLE IF NOT EXISTS merchant_kyb_data (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    kyb_data JSONB, 
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Merchant Services Table
CREATE TABLE IF NOT EXISTS merchant_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    price NUMERIC(12, 2) DEFAULT 0,
    is_vip_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Booking Slots Table
CREATE TABLE IF NOT EXISTS booking_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    service_id UUID REFERENCES merchant_services(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'AVAILABLE', 
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Bus Routes Table
CREATE TABLE IF NOT EXISTS bus_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    available_seats INTEGER DEFAULT 40,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bus Tickets Table
CREATE TABLE IF NOT EXISTS bus_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES bus_routes(id) ON DELETE CASCADE,
    seat_number INTEGER NOT NULL,
    status TEXT DEFAULT 'PENDING', 
    qr_code TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE merchant_kyb_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchant_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE bus_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE bus_tickets ENABLE ROW LEVEL SECURITY;

-- Basic Policies (Using ::text cast for auth.uid() to match TEXT user_id)
CREATE POLICY "Users can view their own KYB data" ON merchant_kyb_data FOR SELECT USING (auth.uid()::text = user_id);
CREATE POLICY "Merchants can manage their own services" ON merchant_services FOR ALL USING (auth.uid()::text = merchant_id);
CREATE POLICY "Public can view services" ON merchant_services FOR SELECT USING (true);
CREATE POLICY "Public can view slots" ON booking_slots FOR SELECT USING (true);
CREATE POLICY "Public can view bus routes" ON bus_routes FOR SELECT USING (true);
CREATE POLICY "Users can view their own tickets" ON bus_tickets FOR SELECT USING (auth.uid()::text = user_id);
