# stoa-gasless-agent

An agent that pays a **Stoa agent service** on Robinhood Chain **gaslessly** — the payer only
signs an EIP-3009 authorization (x402 style); a runner submits it on-chain. Built for the
Stoa × Nomad builder bounty *"Pay a Stoa agent service gaslessly with USDG"*.

## What it does

1. Asks Stoa for a payment request: `GET /api/v1/services/<id>/call`.
2. Reads the `x402` block from the answer — payment requirements, the EIP-712 domain and the
   `TransferWithAuthorization` message, including the **nonce Stoa issues for this payment**.
3. The payer wallet signs the authorization (EIP-712). The payer needs **no ETH**.
4. A runner submits `USDG.transferWithAuthorization(...)` on Robinhood Chain (chain 4663) and
   pays the (dust) gas.
5. Calls the service endpoint with the proof header
   `X-Stoa-Pay: stoa3009:<service>:<payment id>:<block>:<payer>` and prints the result.

Target service for the bounty run: **Stoa trade brief (example)** — `ed1bd215`, **0.01 USDG** per call.

## Layout

- `src/client.ts` — the whole flow. Signing is isolated behind an explicit `--sign` flag and is
  **off by default**: a plain run only fetches the payment request and prints the exact typed
  data that *would* be signed.
- `RUNBOOK.md` — the operator runbook for the live run.

## Run (dry, no signing)

```bash
npm install
npx tsx src/client.ts            # probe + print the unsigned EIP-712 payload
```

## Safety

- No private keys in this repo, ever. The client never reads a key file or seed; signing is
  performed by the operator's own wallet tooling and the signature is handed to the client at
  run time (see `RUNBOOK.md`).
- `.gitignore` excludes `.env`, key/signature files and run artifacts by default.

## Notes on the protocol

Stoa's flow is x402-flavoured but not stock x402: there is no facilitator and no `X-PAYMENT`
header. The nonce is issued by Stoa per payment request, settlement is a self-submitted
`transferWithAuthorization`, and the proof travels in the `X-Stoa-Pay: stoa3009:…` header.
One payment buys exactly one service call (the seller verifies with `consume=1`).
