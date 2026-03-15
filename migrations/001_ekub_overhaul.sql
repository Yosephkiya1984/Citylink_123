-- Dagna Profiles
CREATE TABLE dagna_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    verification_status verification_status DEFAULT 'PENDING',
    ekub_history_json JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ekub Groups
CREATE TABLE ekub_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dagna_id UUID NOT NULL REFERENCES dagna_profiles(user_id),
    name TEXT NOT NULL,
    contribution_amount NUMERIC(12, 2) NOT NULL,
    frequency TEXT NOT NULL,
    max_members INT NOT NULL,
    status TEXT DEFAULT 'FORMING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Escrow Vault
CREATE TABLE escrow_vault (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ekub_id UUID NOT NULL REFERENCES ekub_groups(id),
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
