-- Comprehensive Marketplace Schema Fix for Supabase

-- Drop dependent tables first to avoid foreign key conflicts
DROP TABLE IF EXISTS marketplace_orders;
DROP TABLE IF EXISTS marketplace_products;

-- 1. Recreate marketplace_products with TEXT merchant_id to match users.id
CREATE TABLE marketplace_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL,
    image_url TEXT,
    category TEXT,
    stock INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Recreate marketplace_orders with correct columns and TEXT IDs
CREATE TABLE marketplace_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES marketplace_products(id) ON DELETE CASCADE,
    quantity INT NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL,
    shipping_address TEXT,
    status TEXT DEFAULT 'PENDING',
    confirmation_code TEXT,
    tracking_number TEXT,
    dispute_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security
ALTER TABLE marketplace_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_orders ENABLE ROW LEVEL SECURITY;

-- 4. Create Security Policies
-- Products: Publicly viewable, Merchants manage their own
CREATE POLICY "Public view products" ON marketplace_products FOR SELECT USING (true);
CREATE POLICY "Merchants manage products" ON marketplace_products FOR ALL USING (auth.uid()::text = merchant_id);

-- Orders: Users view their own (as buyer or merchant), Buyers create
CREATE POLICY "Users view own orders" ON marketplace_orders FOR SELECT USING (auth.uid()::text = buyer_id OR auth.uid()::text = merchant_id);
CREATE POLICY "Users create orders" ON marketplace_orders FOR INSERT WITH CHECK (auth.uid()::text = buyer_id);
CREATE POLICY "Users update own orders" ON marketplace_orders FOR UPDATE USING (auth.uid()::text = buyer_id OR auth.uid()::text = merchant_id);

-- 5. Insert Sample Data (Optional, only if a merchant exists)
DO $$
DECLARE
    v_merchant_id TEXT;
BEGIN
    SELECT id INTO v_merchant_id FROM users WHERE role = 'merchant' LIMIT 1;
    IF v_merchant_id IS NOT NULL THEN
        INSERT INTO marketplace_products (name, description, price, category, stock, merchant_id, image_url)
        VALUES 
        ('Traditional Coffee Set', 'Complete ceremonial coffee set from Addis Ababa', 1200, 'Home', 10, v_merchant_id, 'https://images.unsplash.com/photo-1544787210-2827443cb69b?auto=format&fit=crop&q=80&w=800'),
        ('Handwoven Gabi', 'High-quality traditional Ethiopian cotton blanket', 2500, 'Clothing', 5, v_merchant_id, 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=800');
    END IF;
END $$;
