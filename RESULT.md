# Live run result — Stoa × Nomad bounty entry

**Service:** Stoa trade brief (example) — `ed1bd215` · **Price:** 0.01 USDG
**Payer / signer (agent wallet):** `0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B`
**Relayer / submitter:** `0xf6065439F8785DbF332D8CFa1A48FBac6E7A6e24`
**Seller:** `0x198c5C93259BEacd55862B8bEA0474a78441f995`
**Chain:** Robinhood Chain (4663) · **Token:** USDG `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`

## Run 2 — 2026-12-01 · the gasless entry (signer ≠ submitter)

This is the entry's payment. It is structured the way the bounty's gasless check requires:
**the payer wallet only signs an EIP-3009 authorization; a different wallet submits it and
pays the gas.** The payer spent 0 ETH.

1. Fetched a fresh payment request from `GET /api/v1/services/ed1bd215/call`
   (payment id `d745531ac5b63d42`, issued at block 127133078, Stoa-issued EIP-3009 nonce).
2. The payer signed the EIP-712 `TransferWithAuthorization` for exactly **10000 base units
   (0.01 USDG)** — signature only, no transaction from the payer.
3. A separate relayer wallet was funded with 0.00004 ETH
   (funding tx `0x54ed0eecec6d9c55f67fcb01e8ab0ed108e73cd67454c4e344050fcb55437c7f`)
   and submitted `USDG.transferWithAuthorization(...)` on Robinhood Chain:
   - **Payment tx: `0xc12ac585935938ba0ec6db55201e674e3b52be3d8f257bd85798e9b284fab83c`**
   - Transaction sender = the relayer `0xf6065439…6e24`; confirmed in block 127134047,
     85,395 gas paid by the relayer.
   - Logs: `AuthorizationUsed` (authorizer = payer) + `Transfer` of 10000 USDG
     **from the payer to the seller** — the payer's wallet never sent a transaction.
4. Called the service with the proof header
   `X-Stoa-Pay: stoa3009:ed1bd215:d745531ac5b63d42:127133078:0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B`
   → **HTTP 200**, the trade brief JSON (see `evidence/service-result-gasless.json`).
5. Stoa's own verify endpoint confirms the payment:
   `{"paid": true, "method": "eip3009", "amount": "0.01", "tx": "0xc12ac5…"}` —
   full body in `evidence/verify-state-gasless.json`.

## Run 1 — 2026-12-01 · earlier attempt (superseded)

The first live run (payment tx `0xbd323ae1c0265c2663d54ac35e88c16d009bc9d522c079e7470d89b1f00a593c`,
payment id `e829a43650e33af2`) proved the end-to-end flow — fresh `/call`, EIP-712 signature,
service result, `paid: true` — but the payer wallet also submitted the transaction itself,
which is not gasless from the payer's perspective. Run 2 above fixes exactly that by moving
submission to the relayer. Run 1 evidence remains in `evidence/` (`payment-request.json`,
`service-result.json`, `verify-state.json`).

## The brief (excerpt, run 2)

For token USDG on Robinhood Chain the service returned a safety verdict of **"ok"**
(simulated buy and sell both pass, 0% buy/sell tax, round-trip −0.05%) plus CoinMarketCap
market context (USDG price ≈ $0.99997, market cap ≈ $648.9M;
overall market fear & greed 11 — "Extreme fear"). Full JSON in
`evidence/service-result-gasless.json`.

## Evidence in this repo

- `evidence/payment-request-gasless.json` — the fresh `/call` answer the run-2 signature was built from.
- `evidence/service-result-gasless.json` — the run-2 paid service result (HTTP 200 body).
- `evidence/verify-state-gasless.json` — Stoa's verify answer confirming the run-2 payment.
- `evidence/payment-request.json`, `evidence/service-result.json`, `evidence/verify-state.json` — run 1.

No keys, seeds or signature files are in this repo — the payer's signature was produced by
the operator's wallet tooling at run time, and the relayer's key never leaves the operator's
machine; the spent authorizations themselves are public in the payment transactions.
