-- Create a custom type for user roles
CREATE TYPE user_role AS ENUM ('citizen', 'merchant', 'minister');

-- Create a custom type for KYC and merchant statuses
CREATE TYPE verification_status AS ENUM ('NONE', 'PENDING', 'VERIFIED', 'REJECTED');
CREATE TYPE merchant_approval_status AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');

-- Users Table: Stores core user information
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'citizen',
    name TEXT,
    balance NUMERIC(12, 2) DEFAULT 1000.00, -- Welcome bonus
    registration_complete BOOLEAN DEFAULT FALSE,
    kyc_status verification_status DEFAULT 'NONE',
    id_number TEXT, -- National ID or TIN for merchants
    merchant_status merchant_approval_status DEFAULT 'NONE',
    merchant_name TEXT,
    merchant_type TEXT, -- e.g., 'Retail', 'Food Service'
    business_license TEXT,
    tin_number TEXT, -- Taxpayer Identification Number
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products Table: For the marketplace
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

-- Create custom types for Order and Escrow statuses
CREATE TYPE order_status AS ENUM ('PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'DISPUTED', 'CANCELLED');
CREATE TYPE escrow_status AS ENUM ('FUNDED', 'RELEASED', 'REFUNDED', 'DISPUTED');

-- Orders Table: Manages marketplace transactions with escrow
CREATE TABLE marketplace_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES marketplace_products(id) ON DELETE CASCADE,
    quantity INT NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL,
    shipping_address TEXT,
    status TEXT DEFAULT 'PENDING',
    escrow_status TEXT,
    tracking_number TEXT,
    confirmation_code TEXT,
    dispute_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ekubs Table: Community savings groups
CREATE TABLE ekubs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    creator_id UUID NOT NULL REFERENCES users(id),
    contribution_amount NUMERIC(10, 2) NOT NULL,
    frequency TEXT NOT NULL, -- e.g., 'WEEKLY', 'MONTHLY'
    max_members INT NOT NULL,
    member_count INT DEFAULT 1,
    current_round_number INT DEFAULT 1,
    escrow_balance NUMERIC(12, 2) DEFAULT 0,
    next_payout_date TIMESTAMPTZ,
    rules JSONB DEFAULT '{"guarantorsRequired": 2, "autoDraw": false}',
    status TEXT DEFAULT 'FORMING', -- 'FORMING', 'ACTIVE', 'COMPLETED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ekub Members Table: Tracks participants in each Ekub
CREATE TABLE ekub_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ekub_id UUID NOT NULL REFERENCES ekubs(id),
    user_id UUID NOT NULL REFERENCES users(id),
    status TEXT DEFAULT 'APPROVED', -- 'PENDING', 'APPROVED', 'REJECTED'
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    kyc_score INT DEFAULT 85,
    total_contributed NUMERIC(12, 2) DEFAULT 0,
    contribution_status TEXT DEFAULT 'PENDING', -- 'PENDING', 'PAID'
    UNIQUE (ekub_id, user_id)
);

-- Dagna Profiles
CREATE TABLE dagna_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    verification_status verification_status DEFAULT 'PENDING',
    ekub_history_json JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Escrow Vault
CREATE TABLE escrow_vault (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ekub_id UUID NOT NULL REFERENCES ekubs(id),
    round_id UUID NOT NULL REFERENCES ekub_rounds(id),
    amount NUMERIC(12, 2) NOT NULL,
    status TEXT DEFAULT 'LOCKED', -- 'LOCKED', 'RELEASED', 'DISPUTED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Guarantor Vouches
CREATE TABLE guarantor_vouches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    round_id UUID NOT NULL REFERENCES ekub_rounds(id),
    guarantor_id UUID NOT NULL REFERENCES users(id),
    winner_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(round_id, guarantor_id)
);

-- City Reports Table: For civic issue tracking
CREATE TABLE city_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES users(id),
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT,
    image_url TEXT,
    status TEXT DEFAULT 'SUBMITTED', -- 'SUBMITTED', 'IN_REVIEW', 'RESOLVED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions Table: For tracking payments and transfers
CREATE TABLE transactions (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    merchant_id UUID NOT NULL REFERENCES users(id),
    amount NUMERIC(12, 2) NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    description TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Services Table: For city services
CREATE TABLE services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    price NUMERIC(10, 2) DEFAULT 0
);

-- Logs Table: For system logging
CREATE TABLE logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Deluka System Tables

-- Delala Profiles
CREATE TABLE delala_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    tier TEXT DEFAULT 'NEIGHBORHOOD', -- 'NEIGHBORHOOD', 'CORPORATE'
    rating NUMERIC(3, 2) DEFAULT 0.00,
    review_count INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    office_location TEXT,
    deposit_amount NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Delala Listings
CREATE TABLE delala_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delala_id UUID NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL, -- 'HOUSE_RENT', 'HOUSE_SALE', 'CAR_RENT', 'CAR_SALE', 'FURNITURE', 'OTHER'
    price NUMERIC(12, 2) NOT NULL,
    is_negotiable BOOLEAN DEFAULT TRUE,
    images JSONB DEFAULT '[]', -- Array of image URLs
    location TEXT,
    status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'SOLD', 'RENTED', 'INACTIVE'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sourcing Requests (Citizen "I Need a Delala")
CREATE TABLE sourcing_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_id UUID NOT NULL REFERENCES users(id),
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    budget_min NUMERIC(12, 2),
    budget_max NUMERIC(12, 2),
    location TEXT,
    status TEXT DEFAULT 'OPEN', -- 'OPEN', 'FULFILLED', 'CANCELLED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Delala Commissions (Escrow)
CREATE TABLE delala_commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID REFERENCES delala_listings(id),
    request_id UUID REFERENCES sourcing_requests(id),
    citizen_id UUID NOT NULL REFERENCES users(id),
    delala_id UUID NOT NULL REFERENCES users(id),
    amount NUMERIC(12, 2) NOT NULL,
    status TEXT DEFAULT 'HELD_IN_ESCROW', -- 'HELD_IN_ESCROW', 'RELEASED', 'REFUNDED', 'DISPUTED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Delala Messages (Chat)
CREATE TABLE delala_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES users(id),
    receiver_id UUID NOT NULL REFERENCES users(id),
    listing_id UUID REFERENCES delala_listings(id),
    request_id UUID REFERENCES sourcing_requests(id),
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for Deluka tables
ALTER TABLE delala_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE delala_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sourcing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE delala_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE delala_messages ENABLE ROW LEVEL SECURITY;

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ekubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ekub_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ekub_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE city_reports ENABLE ROW LEVEL SECURITY;

-- Add policies for data access (examples)
-- Users can see their own profile
CREATE POLICY "Users can view their own data." ON users
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update their own data." ON users
    FOR UPDATE USING (auth.uid() = id);

-- Authenticated users can see all active products
CREATE POLICY "Authenticated users can view products." ON marketplace_products
    FOR SELECT TO authenticated
    USING (is_active = TRUE);

-- Merchants can manage their own products
CREATE POLICY "Merchants can manage their own products." ON marketplace_products
    FOR ALL USING (auth.uid() = merchant_id);

-- Users can view their own transactions
CREATE POLICY "Users can view their own transactions." ON transactions
    FOR SELECT USING (auth.uid() = user_id OR auth.uid() = merchant_id);

-- Users can insert their own transactions (e.g., for self-initiated payments)
CREATE POLICY "Users can insert their own transactions." ON transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- NOTE: More specific policies for orders, ekubs, etc., would be needed for a full production app.

-- RPC Functions for Atomic Operations

-- Drop ALL versions to resolve ambiguity
DROP FUNCTION IF EXISTS handle_payment(UUID, UUID, REAL, TEXT, TEXT);
DROP FUNCTION IF EXISTS handle_payment(UUID, UUID, NUMERIC, TEXT, TEXT);
DROP FUNCTION IF EXISTS handle_payment(TEXT, TEXT, REAL, TEXT, TEXT);
DROP FUNCTION IF EXISTS handle_payment(TEXT, TEXT, NUMERIC, TEXT, TEXT);

-- Define the single authoritative version (using UUID and REAL)
CREATE OR REPLACE FUNCTION handle_payment(
    p_user_id UUID,
    p_merchant_id UUID,
    p_amount REAL,
    p_tx_id TEXT,
    p_description TEXT
) RETURNS void AS $$
BEGIN
    -- Deduct from user
    UPDATE users SET balance = balance - p_amount WHERE id = p_user_id;
    
    -- Add to merchant
    UPDATE users SET balance = balance + p_amount WHERE id = p_merchant_id;
    
    -- Insert transaction record
    INSERT INTO transactions (id, user_id, merchant_id, amount, type, status, description)
    VALUES (p_tx_id, p_user_id, p_merchant_id, p_amount, 'PAYMENT', 'COMPLETED', p_description);
END;
$$ LANGUAGE plpgsql;

-- Function to increment a user's balance
CREATE OR REPLACE FUNCTION increment_balance(
    p_user_id UUID,
    p_amount NUMERIC
) RETURNS void AS $$
BEGIN
    UPDATE users SET balance = balance + p_amount WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Job System Tables
CREATE TABLE job_postings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_name TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT[] DEFAULT '{}',
    location TEXT NOT NULL,
    salary_range TEXT,
    type TEXT NOT NULL, -- 'FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'
    status TEXT DEFAULT 'OPEN', -- 'OPEN', 'CLOSED'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE job_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    education TEXT,
    experience INT DEFAULT 0,
    skills TEXT[] DEFAULT '{}',
    work_history JSONB DEFAULT '[]',
    education_details JSONB DEFAULT '[]',
    certifications JSONB DEFAULT '[]',
    resume_url TEXT,
    verified BOOLEAN DEFAULT FALSE,
    trust_score INT DEFAULT 50,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    status TEXT DEFAULT 'APPLIED', -- 'APPLIED', 'REVIEWING', 'INTERVIEW', 'OFFERED', 'REJECTED'
    cover_letter TEXT,
    resume_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE job_interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_name TEXT NOT NULL,
    candidate_name TEXT NOT NULL,
    role TEXT NOT NULL,
    interview_date DATE NOT NULL,
    interview_time TIME NOT NULL,
    location TEXT NOT NULL,
    status TEXT DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'COMPLETED', 'CANCELLED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE job_access_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_name TEXT NOT NULL,
    citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_docs TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'GRANTED', 'DENIED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for Job tables
ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_access_requests ENABLE ROW LEVEL SECURITY;

-- Job Policies
CREATE POLICY "Anyone can view open job postings." ON job_postings
    FOR SELECT USING (status = 'OPEN');

CREATE POLICY "Merchants can manage their own job postings." ON job_postings
    FOR ALL USING (auth.uid() = merchant_id);

CREATE POLICY "Users can manage their own job profile." ON job_profiles
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Merchants can view profiles of applicants." ON job_profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM job_applications 
            WHERE job_applications.citizen_id = job_profiles.user_id 
            AND job_applications.merchant_id = auth.uid()
        ) OR EXISTS (
            SELECT 1 FROM job_access_requests
            WHERE job_access_requests.citizen_id = job_profiles.user_id
            AND job_access_requests.merchant_id = auth.uid()
            AND job_access_requests.status = 'GRANTED'
        )
    );

CREATE POLICY "Users can view their own applications." ON job_applications
    FOR SELECT USING (auth.uid() = citizen_id);

CREATE POLICY "Merchants can view applications for their jobs." ON job_applications
    FOR SELECT USING (auth.uid() = merchant_id);

CREATE POLICY "Users can apply for jobs." ON job_applications
    FOR INSERT WITH CHECK (auth.uid() = citizen_id);

CREATE POLICY "Merchants can update application status." ON job_applications
    FOR UPDATE USING (auth.uid() = merchant_id);

CREATE POLICY "Users can view their own interviews." ON job_interviews
    FOR SELECT USING (auth.uid() = citizen_id OR auth.uid() = merchant_id);

CREATE POLICY "Merchants can schedule interviews." ON job_interviews
    FOR INSERT WITH CHECK (auth.uid() = merchant_id);

CREATE POLICY "Users can view access requests." ON job_access_requests
    FOR SELECT USING (auth.uid() = citizen_id OR auth.uid() = merchant_id);

CREATE POLICY "Merchants can create access requests." ON job_access_requests
    FOR INSERT WITH CHECK (auth.uid() = merchant_id);

CREATE POLICY "Citizens can update access request status." ON job_access_requests
    FOR UPDATE USING (auth.uid() = citizen_id);

-- Ekub Rounds Table: Tracks the progress of each Ekub
CREATE TABLE ekub_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ekub_id UUID NOT NULL REFERENCES ekubs(id),
    round_number INT NOT NULL,
    winner_id UUID REFERENCES users(id), -- Null until selected
    payout_date TIMESTAMPTZ,
    status TEXT DEFAULT 'PENDING_CONTRIBUTIONS', -- 'PENDING_CONTRIBUTIONS', 'READY_FOR_PAYOUT', 'COMPLETED'
    total_collected NUMERIC(12, 2) DEFAULT 0,
    target_amount NUMERIC(12, 2) DEFAULT 0,
    escrow_released BOOLEAN DEFAULT FALSE,
    guarantors JSONB DEFAULT '[]',
    draw_timestamp TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (ekub_id, round_number)
);

-- Ekub Contribution Function
CREATE OR REPLACE FUNCTION handle_ekub_contribution(
    p_user_id UUID,
    p_ekub_id UUID,
    p_amount NUMERIC
) RETURNS void AS $$
DECLARE
    v_ekub_member_exists BOOLEAN;
BEGIN
    -- Check if the user is a member of the ekub
    SELECT EXISTS (SELECT 1 FROM ekub_members WHERE ekub_id = p_ekub_id AND user_id = p_user_id) INTO v_ekub_member_exists;

    IF NOT v_ekub_member_exists THEN
        RAISE EXCEPTION 'User is not a member of this Ekub.';
    END IF;

    -- Deduct contribution from user's balance
    UPDATE users SET balance = balance - p_amount WHERE id = p_user_id;

    -- Add contribution to ekub's escrow balance
    UPDATE ekubs SET escrow_balance = escrow_balance + p_amount WHERE id = p_ekub_id;

    -- Update total collected for the current round
    UPDATE ekub_rounds
    SET total_collected = total_collected + p_amount
    WHERE ekub_id = p_ekub_id AND status = 'PENDING_CONTRIBUTIONS';
END;
$$ LANGUAGE plpgsql;

-- Ekub Payout Function
CREATE OR REPLACE FUNCTION handle_ekub_payout(
    p_ekub_id UUID,
    p_winner_id UUID,
    p_amount NUMERIC
) RETURNS void AS $$
BEGIN
    -- Deduct from ekub's escrow balance
    UPDATE ekubs SET escrow_balance = escrow_balance - p_amount WHERE id = p_ekub_id;

    -- Add to winner's balance
    UPDATE users SET balance = balance + p_amount WHERE id = p_winner_id;
END;
$$ LANGUAGE plpgsql;
