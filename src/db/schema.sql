-- Database Schema for World-Class Ekub System

-- 1. Dagna Profiles (Merchant/Manager)
CREATE TABLE dagna_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) NOT NULL UNIQUE,
    is_verified BOOLEAN DEFAULT FALSE,
    verification_date TIMESTAMP WITH TIME ZONE,
    reputation_score INTEGER DEFAULT 0 CHECK (reputation_score BETWEEN 0 AND 100),
    total_ekubs_managed INTEGER DEFAULT 0,
    total_payouts_facilitated INTEGER DEFAULT 0,
    kyc_level VARCHAR(50) DEFAULT 'BASIC', -- BASIC, INTERMEDIATE, ADVANCED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Ekub Groups (Enhanced)
CREATE TABLE ekubs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID REFERENCES auth.users(id) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    contribution_amount DECIMAL(12, 2) NOT NULL,
    frequency VARCHAR(50) NOT NULL CHECK (frequency IN ('WEEKLY', 'MONTHLY')),
    max_members INTEGER NOT NULL,
    member_count INTEGER DEFAULT 1,
    current_round_number INTEGER DEFAULT 1,
    status VARCHAR(50) DEFAULT 'FORMING' CHECK (status IN ('FORMING', 'ACTIVE', 'COMPLETED', 'PAUSED')),
    rules JSONB DEFAULT '{"guarantorsRequired": 2, "autoDraw": false}',
    escrow_balance DECIMAL(12, 2) DEFAULT 0,
    next_payout_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Ekub Members (with Vetting & Credit Score)
CREATE TABLE ekub_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ekub_id UUID REFERENCES ekubs(id) NOT NULL,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'DEFAULTED')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    kyc_score INTEGER DEFAULT 0, -- Internal credit score for vetting
    has_won BOOLEAN DEFAULT FALSE, -- Track if they have won in the current cycle
    contribution_status VARCHAR(50) DEFAULT 'PENDING' CHECK (contribution_status IN ('PAID', 'PENDING', 'DEFAULTED')),
    UNIQUE(ekub_id, user_id)
);

-- 4. Ekub Rounds (Lifecycle Management)
CREATE TABLE ekub_rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ekub_id UUID REFERENCES ekubs(id) NOT NULL,
    round_number INTEGER NOT NULL,
    winner_id UUID REFERENCES auth.users(id),
    payout_date TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'PENDING_CONTRIBUTIONS' 
        CHECK (status IN ('PENDING_CONTRIBUTIONS', 'READY_FOR_DRAW', 'DRAW_COMPLETED', 'ESCROW_LOCKED', 'COMPLETED')),
    total_collected DECIMAL(12, 2) DEFAULT 0,
    shortfall_amount DECIMAL(12, 2) DEFAULT 0, -- Amount covered by credit if pot wasn't full
    escrow_released BOOLEAN DEFAULT FALSE,
    draw_timestamp TIMESTAMP WITH TIME ZONE, -- For live draw replay
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(ekub_id, round_number)
);

-- 5. Guarantor Vouches (Multi-Sig Logic)
CREATE TABLE guarantor_vouches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID REFERENCES ekub_rounds(id) NOT NULL,
    guarantor_id UUID REFERENCES auth.users(id) NOT NULL,
    winner_id UUID REFERENCES auth.users(id) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SIGNED', 'REJECTED')),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(round_id, guarantor_id)
);

-- 6. Escrow Vault (Secure Holding)
CREATE TABLE escrow_vaults (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ekub_id UUID REFERENCES ekubs(id) NOT NULL,
    round_id UUID REFERENCES ekub_rounds(id) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'LOCKED' CHECK (status IN ('LOCKED', 'RELEASED', 'DISPUTED')),
    winner_id UUID REFERENCES auth.users(id) NOT NULL,
    release_date TIMESTAMP WITH TIME ZONE,
    signatures JSONB DEFAULT '[]', -- Array of user IDs who signed (Guarantors + Dagna)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Transactions (Audit Trail)
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    ekub_id UUID REFERENCES ekubs(id),
    amount DECIMAL(12, 2) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('CONTRIBUTION', 'PAYOUT', 'FEE', 'PENALTY')),
    status VARCHAR(50) DEFAULT 'COMPLETED',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
