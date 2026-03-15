# Ekub System Redesign

## 1. Database Schema

### DagnaProfiles
- `id` (UUID, PK)
- `user_id` (UUID, FK to Users)
- `verification_status` (Enum: PENDING, VERIFIED, REJECTED)
- `kyc_score` (Integer)
- `created_at` (Timestamp)

### EkubGroups
- `id` (UUID, PK)
- `dagna_id` (UUID, FK to DagnaProfiles)
- `name` (String)
- `contribution_amount` (Decimal)
- `max_members` (Integer)
- `status` (Enum: FORMING, ACTIVE, COMPLETED)
- `rules` (JSONB)
- `created_at` (Timestamp)

### EkubMembers
- `id` (UUID, PK)
- `ekub_id` (UUID, FK to EkubGroups)
- `user_id` (UUID, FK to Users)
- `status` (Enum: PENDING, APPROVED, REJECTED)
- `kyc_score` (Integer)
- `joined_at` (Timestamp)

### EkubRounds
- `id` (UUID, PK)
- `ekub_id` (UUID, FK to EkubGroups)
- `round_number` (Integer)
- `winner_id` (UUID, FK to Users, Nullable)
- `status` (Enum: PENDING_CONTRIBUTIONS, DRAW_INITIATED, ESCROW_LOCKED, WAITING_FOR_GUARANTORS, READY_FOR_RELEASE, COMPLETED)
- `total_collected` (Decimal)
- `shortfall_amount` (Decimal)
- `draw_timestamp` (Timestamp)
- `escrow_released` (Boolean)

### EscrowVault
- `id` (UUID, PK)
- `round_id` (UUID, FK to EkubRounds)
- `amount` (Decimal)
- `status` (Enum: LOCKED, RELEASED)
- `winner_id` (UUID, FK to Users)
- `dagna_signed` (Boolean)

### GuarantorVouches
- `id` (UUID, PK)
- `round_id` (UUID, FK to EkubRounds)
- `guarantor_id` (UUID, FK to Users)
- `winner_id` (UUID, FK to Users)
- `timestamp` (Timestamp)
- `status` (Enum: SIGNED)

### Transactions (Debt Ledger)
- `id` (UUID, PK)
- `user_id` (UUID, FK to Users)
- `ekub_id` (UUID, FK to EkubGroups)
- `round_id` (UUID, FK to EkubRounds)
- `amount` (Decimal)
- `type` (Enum: CONTRIBUTION, SHORTFALL_DEBT, PAYOUT)

---

## 2. State Machine: Round Lifecycle

1. **PENDING_CONTRIBUTIONS**: Members contribute.
2. **DRAW_INITIATED**: Dagna triggers draw (shortfall allowed).
3. **ESCROW_LOCKED**: Pot moved to vault. Winner selected.
4. **WAITING_FOR_GUARANTORS**: Winner needs 2 guarantors.
5. **READY_FOR_RELEASE**: 2 guarantors signed + pot 100% collected.
6. **COMPLETED**: Dagna signs, funds disbursed.

---

## 3. API Endpoints

- `POST /api/ekub/create`
- `POST /api/ekub/:ekubId/vet/:memberId` (Approve/Reject)
- `POST /api/ekub/:ekubId/draw` (Trigger draw)
- `POST /api/ekub/:ekubId/round/:roundNumber/vouch` (Vouch for winner)
- `POST /api/ekub/:ekubId/round/:roundNumber/release` (Dagna release)

---

## 4. Edge Case: 48-hour Guarantor Timeout

If 48 hours pass and no 2 guarantors:
- Winner is disqualified (or round re-drawn).
- Funds held in escrow.
- Dagna notified for manual intervention.
