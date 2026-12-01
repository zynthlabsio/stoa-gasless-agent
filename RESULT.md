# Live run result — Stoa × Nomad bounty entry

**Run date:** 2026-12-01 · **Service:** Stoa trade brief (example) — `ed1bd215` · **Price:** 0.01 USDG
**Payer (agent wallet):** `0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B` · **Seller:** `0x198c5C93259BEacd55862B8bEA0474a78441f995`
**Chain:** Robinhood Chain (4663) · **Token:** USDG `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`

## What happened

1. Fetched a fresh payment request from `GET /api/v1/services/ed1bd215/call`
   (payment id `e829a43650e33af2`, issued at block 127123442, Stoa-issued EIP-3009 nonce).
2. The payer signed the EIP-712 `TransferWithAuthorization` for exactly **10000 base units
   (0.01 USDG)** — signature only, the payer spent no ETH.
3. A runner submitted `USDG.transferWithAuthorization(...)` on Robinhood Chain:
   - **Payment tx: `0xbd323ae1c0265c2663d54ac35e88c16d009bc9d522c079e7470d89b1f00a593c`**
   - Confirmed in block 127124842 — `Transfer` of 10000 USDG to the seller +
     `AuthorizationUsed` event, 85,395 gas.
4. Called the service with the proof header
   `X-Stoa-Pay: stoa3009:ed1bd215:e829a43650e33af2:127123442:0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B`
   → **HTTP 200**, the trade brief JSON (see `evidence/service-result.json`).
5. Stoa's own verify endpoint confirms the payment:
   `{"paid": true, "method": "eip3009", "amount": "0.01", "tx": "0xbd323a…"}` —
   full body in `evidence/verify-state.json`.

## The brief (excerpt)

For token USDG on Robinhood Chain the service returned a safety verdict of **"ok"**
(simulated buy and sell both pass, 0% buy/sell tax, round-trip −0.06%) plus CoinMarketCap
market context (USDG price ≈ $0.9997, market cap ≈ $648.8M, 24h volume ≈ $233.8M;
overall market fear & greed 11 — "Extreme fear"). Full JSON in `evidence/service-result.json`.

## Evidence in this repo

- `evidence/payment-request.json` — the fresh `/call` answer the signature was built from.
- `evidence/service-result.json` — the paid service result (HTTP 200 body).
- `evidence/verify-state.json` — Stoa's verify answer confirming the payment.

No keys, seeds or signature files are in this repo — signing was done by the operator's
wallet tooling at run time; the spent authorization itself is public in the payment tx.
