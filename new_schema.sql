-- Unified Booking & Experience Engine Schema

-- 1. Merchants (Archetypes)
CREATE TYPE merchant_archetype AS ENUM ('SERVICE', 'VIP_EVENT');
CREATE TABLE merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    name TEXT NOT NULL,
    archetype merchant_archetype NOT NULL,
    location GEOGRAPHY(POINT), -- For Geofencing
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Resources (For Service Providers)
CREATE TABLE resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    name TEXT NOT NULL,
    type TEXT -- e.g., 'Chair', 'Room'
);

-- 3. Time Slots (Linear Time-Block Engine)
CREATE TABLE time_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES resources(id),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_booked BOOLEAN DEFAULT FALSE
);

-- 4. Bookings (The "Double-Lock" Escrow)
CREATE TYPE booking_status AS ENUM ('PENDING', 'PAID', 'CHECKED_IN', 'COOLING_OFF', 'COMPLETED', 'DISPUTED', 'CANCELLED');
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_id UUID NOT NULL REFERENCES auth.users(id),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    resource_id UUID REFERENCES resources(id), -- Null for VIP events
    booking_type TEXT NOT NULL, -- 'SERVICE' or 'VIP_TICKET'
    status booking_status DEFAULT 'PENDING',
    total_amount NUMERIC(12, 2) NOT NULL,
    escrow_vault_id TEXT, -- Reference to payment provider vault
    qr_code_secret TEXT, -- For Dynamic QR
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Disputes
CREATE TABLE disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'OPEN',
    evidence_urls TEXT[]
);
