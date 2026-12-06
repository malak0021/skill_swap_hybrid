# Skill Swap Hybrid Business Model

## Modes
- **Skill Exchange:** requester reserves 10 Credits; the skill provider receives 10 Credits after both participants confirm completion. Rejected/cancelled requests refund reserved Credits.
- **Paid Sessions:** requester pays the listed EGP session price from the in-app wallet when requesting the session. Funds are held in the platform demo escrow until both users confirm completion. On completion, 90% is credited to the provider wallet and 10% is recorded as platform revenue. Rejected/cancelled sessions refund the requester.

## Other revenue
- Credits bundles: 50 Credits / 50 EGP, 120 / 100 EGP, 300 / 200 EGP.
- Premium: 99 EGP for 30 days.

## Important payment limitation
Wallet top-ups are **DEMO ONLY** and do not charge a real Visa/Mastercard. Before production, replace `/api/wallet/demo-fund` with a payment gateway checkout and verified server-side webhook. Do not trust client-side payment success.
