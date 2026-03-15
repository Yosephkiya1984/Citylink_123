
-- Restaurant & Cafe Management System

-- Restaurants Table
CREATE TABLE IF NOT EXISTS restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    category TEXT NOT NULL,
    location TEXT,
    rating NUMERIC(3, 2) DEFAULT 0.00,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Restaurant Tables
CREATE TABLE IF NOT EXISTS restaurant_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_number TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    status TEXT DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'BOOKED', 'OCCUPIED'
    position_x INTEGER DEFAULT 0,
    position_y INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Restaurant Bookings
CREATE TABLE IF NOT EXISTS restaurant_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_id UUID REFERENCES restaurant_tables(id) ON DELETE SET NULL,
    booking_time TIMESTAMPTZ NOT NULL,
    guest_count INTEGER NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Restaurant Orders
CREATE TABLE IF NOT EXISTS restaurant_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES restaurant_bookings(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    items JSONB NOT NULL DEFAULT '[]',
    total_price NUMERIC(12, 2) NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'PREPARING', 'READY', 'DELIVERED', 'PAID'
    table_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_orders ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view restaurants" ON restaurants FOR SELECT USING (true);
CREATE POLICY "Merchants can manage their own restaurants" ON restaurants FOR ALL USING (auth.uid()::text = merchant_id);

CREATE POLICY "Anyone can view tables" ON restaurant_tables FOR SELECT USING (true);
CREATE POLICY "Merchants can manage their own tables" ON restaurant_tables FOR ALL USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = restaurant_tables.restaurant_id AND restaurants.merchant_id = auth.uid()::text)
);

CREATE POLICY "Users can view their own bookings" ON restaurant_bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Merchants can view bookings for their restaurants" ON restaurant_bookings FOR SELECT USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = restaurant_bookings.restaurant_id AND restaurants.merchant_id = auth.uid()::text)
);
CREATE POLICY "Users can create bookings" ON restaurant_bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Merchants can update bookings" ON restaurant_bookings FOR UPDATE USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = restaurant_bookings.restaurant_id AND restaurants.merchant_id = auth.uid()::text)
);

CREATE POLICY "Users can view their own orders" ON restaurant_orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Merchants can view orders for their restaurants" ON restaurant_orders FOR SELECT USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = restaurant_orders.restaurant_id AND restaurants.merchant_id = auth.uid()::text)
);
CREATE POLICY "Users can create orders" ON restaurant_orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Merchants can update orders" ON restaurant_orders FOR UPDATE USING (
    EXISTS (SELECT 1 FROM restaurants WHERE restaurants.id = restaurant_orders.restaurant_id AND restaurants.merchant_id = auth.uid()::text)
);
