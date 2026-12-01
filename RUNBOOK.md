# RUNBOOK — live entry run (Stoa × Nomad bounty)

Bounty: "Pay a Stoa agent service gaslessly with USDG" — **closes 10 Dec 2026**.
Prize: 40 USDG × 5 winners, pool escrowed on-chain (ERC-8183). Entry cost: 0.01 USDG + dust gas.
Everything up to step 3 is already prepared (study notes, live probe, unsigned payload preview,
this repo skeleton). The remaining steps need funding + the user's explicit confirmation,
because they sign and broadcast.

## Remaining steps, in order

1. **Fund the agent wallet on Robinhood Chain (4663)**
   - Wallet: `0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B`
   - Swap a small amount of the wallet's ETH on 4663 into **~0.10 USDG**
     (USDG contract `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`). Stoa's own quote route:
     `GET /api/v1/quote?chain=robinhood&sellToken=native&buyToken=0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168&amount=10000000000000000&taker=<wallet>&referrer=<wallet>`.
   - Confirm afterwards: USDG balance ≥ 0.05 and a trace of ETH left for the submission gas.
   - ⛔ Requires user confirmation (funds move).

2. **Fresh payment request + sign**
   - Run `npx tsx src/client.ts` — it fetches a FRESH `/call` answer (nonce, payment id and
     block are issued per request; never sign the stored preview) and prints the typed data.
   - Sign the printed EIP-712 payload with the Agentic Wallet (domain: Global Dollar / 1 /
     chainId 4663 / USDG contract; value exactly `10000`; validBefore ≤ now + 3600).
   - Save the 65-byte signature to `./signature.json` (gitignored).
   - ⛔ Requires user confirmation (signature authorizes a real 0.01 USDG transfer).

3. **Submit the authorization on-chain**
   - Runner calls `USDG.transferWithAuthorization(from, to, value, validAfter, validBefore,
     nonce, v, r, s)` on chain 4663. Do it promptly — the authorization dies at `validBefore`.
   - Record the **tx hash** (required hand-in artifact).

4. **Call the service with the proof header**
   - `GET https://stoadex.com/api/v1/services/example/brief?token=<RH token address>`
     with header `X-Stoa-Pay: stoa3009:ed1bd215:<payment id>:<block>:0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B`
     (payment id + block from the SAME fresh `/call` answer used in step 2).
   - One payment = one call (seller verifies with `consume=1`). Save the JSON result body +
     request URL as evidence (`result.json`, gitignored — copy the shareable parts into the
     hand-in note). If the call errors after consumption, a retry costs another 0.01 USDG.

5. **Publish the repo**
   - Push this `entry/` skeleton (with the finished client) to a **public** GitHub repo under
     the user's account. Double-check: no keys, no `signature.json`, no `.env` — the automated
     hand-in check scans for secrets.

6. **Hand in on Nomad**
   - Create the Nomad account (Google sign-in), Enter the bounty
     `pay-a-stoa-agent-service-gaslessly-with--8whb`, link the agent wallet (one signature).
   - Submit: public repo link, the payment tx hash from step 3, and a short note / screen
     recording of the service result from step 4.
   - Nomad's automated checks run at hand-in (real gasless payment after bounty open + public
     repo with README, no secrets + result link). Final winner pick among passers is
     discretionary — 16+ entries were already in at last check for 5 prizes.
   - ⛔ Account creation is a user-hands / user-approved step.

## Abort conditions
- `/call` answer's domain, asset or payTo differs from the studied values → stop, re-verify.
- USDG balance or ETH dust insufficient → stop, back to step 1.
- Any step asks for a seed phrase, a key file in the repo, or an unlimited approval → stop.
