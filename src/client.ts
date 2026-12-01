/**
 * stoa-gasless-agent — pay a Stoa agent service gaslessly (x402 / EIP-3009).
 *
 * Default mode is READ-ONLY: fetch a fresh payment request from Stoa, build the
 * exact EIP-712 typed data, print it, stop. Nothing is signed, nothing is sent.
 *
 * The signing + submission path sits behind `--sign` and additionally requires
 * a signature produced by the operator's own wallet tooling (see RUNBOOK.md).
 * This file never reads a private key, seed phrase or keystore.
 *
 * Stack mirrors the x402 TypeScript reference implementations (viem for
 * EIP-712 typed data and contract writes).
 */
import { createPublicClient, http, type Hex } from "viem";

const STOA_API = "https://stoadex.com/api/v1";
const SERVICE_ID = process.env.STOA_SERVICE_ID ?? "ed1bd215"; // Stoa trade brief (example)
const PAYER = (process.env.PAYER_ADDRESS ?? "0xAB5671a808b9eefbb2e5c24865AacF191BD06b2B") as Hex;
const CHAIN_ID = 4663; // Robinhood Chain
const RPC = process.env.RH_RPC ?? "https://rpc.robinhoodchain.example"; // set a real RPC at run time

interface StoaCallAnswer {
  pay: { id: string; block: number; to: string; amount: string };
  x402: {
    payTo: string;
    asset: string;
    maxAmountRequired: string;
    header: { "X-Stoa-Pay": string };
    sign: {
      domain: { name: string; version: string; chainId: number; verifyingContract: string };
      primaryType: string;
      message: Record<string, string>;
    };
  };
}

const TRANSFER_WITH_AUTHORIZATION_TYPES = {
  TransferWithAuthorization: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "validAfter", type: "uint256" },
    { name: "validBefore", type: "uint256" },
    { name: "nonce", type: "bytes32" },
  ],
} as const;

/** Step 1+2: fetch a FRESH payment request. Nonce, payment id and block are
 *  issued per request by Stoa — never reuse a probed/stored answer. */
async function fetchPaymentRequest(): Promise<StoaCallAnswer> {
  const res = await fetch(`${STOA_API}/services/${SERVICE_ID}/call`);
  if (!res.ok) throw new Error(`/call answered HTTP ${res.status}`);
  return (await res.json()) as StoaCallAnswer;
}

/** Step 3 (prepare): fill the server-issued message with our payer and a
 *  validBefore at most 1 hour ahead (Stoa's maxTimeoutSeconds is 3600). */
function buildTypedData(call: StoaCallAnswer) {
  const validBefore = BigInt(Math.floor(Date.now() / 1000) + 3600);
  return {
    domain: call.x402.sign.domain,
    types: TRANSFER_WITH_AUTHORIZATION_TYPES,
    primaryType: "TransferWithAuthorization" as const,
    message: {
      from: PAYER,
      to: call.x402.payTo as Hex,
      value: BigInt(call.x402.maxAmountRequired), // 10000 = 0.01 USDG (6 decimals)
      validAfter: 0n,
      validBefore,
      nonce: call.x402.sign.message.nonce as Hex,
    },
  };
}

async function main() {
  const signMode = process.argv.includes("--sign");
  const call = await fetchPaymentRequest();
  const typedData = buildTypedData(call);

  console.log("Payment request:", {
    service: SERVICE_ID,
    payTo: call.x402.payTo,
    amountBaseUnits: call.x402.maxAmountRequired,
    paymentId: call.pay.id,
    block: call.pay.block,
    nonce: typedData.message.nonce,
  });
  console.log("Unsigned EIP-712 payload:\n", JSON.stringify(typedData, (_, v) =>
    typeof v === "bigint" ? v.toString() : v, 2));

  if (!signMode) {
    console.log("\nDry run only — nothing signed, nothing submitted. See RUNBOOK.md.");
    return;
  }

  // ---- SIGNING PATH (never exercised in preparation) -----------------------
  // The operator signs `typedData` with their own wallet tooling and provides
  // the 65-byte signature via ./signature.json ({ "signature": "0x…" }).
  // This client deliberately has no key access.
  throw new Error(
    "Signing path is gated: complete the wallet signing step in RUNBOOK.md first. " +
    "This build stops here by design."
  );

  // After a signature exists, the live run continues (kept as reference flow):
  //  1. Split signature into v/r/s.
  //  2. Runner submits USDG.transferWithAuthorization(from, to, value,
  //     validAfter, validBefore, nonce, v, r, s) on chain 4663 via viem
  //     writeContract (runner pays dust ETH gas). Record the tx hash.
  //  3. GET the service endpoint with header
  //     `X-Stoa-Pay: stoa3009:${SERVICE_ID}:${call.pay.id}:${call.pay.block}:${PAYER}`
  //     and save the JSON result as the hand-in evidence.
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
