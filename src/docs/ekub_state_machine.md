# Ekub Round State Machine

This document outlines the lifecycle of an Ekub Round, including states, transitions, and edge cases.

## States

1.  **PENDING_CONTRIBUTIONS**
    *   **Description**: The round is open for contributions. Members are paying their dues.
    *   **Entry**: Round created.
    *   **Exit**: All members have paid OR Dagna manually triggers draw (with shortfall).

2.  **READY_FOR_DRAW**
    *   **Description**: Pot is full (or shortfall authorized). Ready to select a winner.
    *   **Entry**: Total collected >= Expected amount OR Manual Draw triggered.
    *   **Exit**: Winner selected.

3.  **DRAW_COMPLETED**
    *   **Description**: Winner has been selected by the RNG engine.
    *   **Entry**: Draw execution successful.
    *   **Exit**: Immediate transition to ESCROW_LOCKED.

4.  **ESCROW_LOCKED**
    *   **Description**: Funds are held in the Escrow Vault. Winner must provide 2 guarantors.
    *   **Entry**: Winner selected.
    *   **Exit**: 2 Guarantors signed AND Dagna approves release.
    *   **Timeout**: If not unlocked within 48 hours, Dagna can intervene (e.g., re-draw or manual override).

5.  **COMPLETED**
    *   **Description**: Funds disbursed to winner. Round closed.
    *   **Entry**: Escrow released.
    *   **Exit**: None (Final State).

6.  **DEFAULTED (Edge Case)**
    *   **Description**: Winner failed to provide guarantors or fraud detected.
    *   **Entry**: Dagna rejects release or timeout.
    *   **Exit**: Re-draw triggered (back to READY_FOR_DRAW with new winner).

## Transitions

```mermaid
stateDiagram-v2
    [*] --> PENDING_CONTRIBUTIONS
    PENDING_CONTRIBUTIONS --> READY_FOR_DRAW: All Paid
    PENDING_CONTRIBUTIONS --> READY_FOR_DRAW: Manual Trigger (Shortfall)
    READY_FOR_DRAW --> DRAW_COMPLETED: Execute RNG
    DRAW_COMPLETED --> ESCROW_LOCKED: Lock Funds
    ESCROW_LOCKED --> COMPLETED: 2 Guarantors + Dagna Release
    ESCROW_LOCKED --> DEFAULTED: Fraud / Timeout
    DEFAULTED --> READY_FOR_DRAW: Re-Draw
    COMPLETED --> [*]
```

## Edge Case Handling

### 1. Shortfall (Pot not full)
*   **Trigger**: Dagna initiates "Manual Draw" with `allowShortfall = true`.
*   **Action**: The missing amount is recorded as `shortfallAmount`.
*   **Resolution**: The group's internal credit facility or reserve covers the difference, or the winner receives a partial payout (configurable).

### 2. Guarantor Timeout (48 Hours)
*   **Trigger**: Winner fails to get 2 signatures within 48 hours.
*   **Action**: System alerts Dagna.
*   **Resolution**: Dagna can:
    *   Extend the deadline.
    *   Manually vouch (if rules allow).
    *   Void the win and trigger a re-draw (moving state back to `READY_FOR_DRAW`).

### 3. Fraud Detection
*   **Trigger**: Dagna flags suspicious activity during Escrow.
*   **Action**: Dagna clicks "Reject Release".
*   **Resolution**: Funds remain locked. Investigation opened. Round moves to `DISPUTED` (not shown in main flow for simplicity).
