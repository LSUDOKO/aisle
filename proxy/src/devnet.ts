// Devnet trading: a demo of the full buy and sell flow with real on-chain transactions and no real money.
//
// Each tokenized stock gets a devnet SPL mint whose address is derived from the treasury key and the stock id
// (createAccountWithSeed), so no mint list has to be stored anywhere. The treasury is the mint authority.
//
// Buy:  wallet pays SOL to the treasury, treasury mints the stock token to the wallet. One transaction.
// Sell: wallet burns its stock token, treasury pays SOL back. One transaction.
// The Worker builds the transaction at CoinGecko prices, signs it as the treasury and hands it to the app; the
// wallet adds its own signature (Mobile Wallet Adapter) and sends it. Both legs land together or not at all.
import {
  address,
  appendTransactionMessageInstructions,
  createAddressWithSeed,
  createKeyPairSignerFromBytes,
  createNoopSigner,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  partiallySignTransactionMessageWithSigners,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type Blockhash,
} from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';
import {
  findAssociatedTokenPda,
  getBurnInstruction,
  getCreateAssociatedTokenIdempotentInstruction,
  getMintToInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from '@solana-program/token';
import { BRANDS } from './brands';

export const DEVNET_DECIMALS = 6;
const LAMPORTS = 1_000_000_000;

/** Stocks that have a devnet mint: every brand Aisle can scan, plus a few popular names. */
export const DEVNET_STOCKS = [...new Set([...Object.keys(BRANDS), 'nvidia'])].sort();

/** createAccountWithSeed allows at most 32 bytes of seed. */
export const mintSeed = (stockId: string) => stockId.slice(0, 32);

export function devnetMint(treasury: Address, stockId: string): Promise<Address> {
  return createAddressWithSeed({ baseAddress: treasury, programAddress: TOKEN_PROGRAM_ADDRESS, seed: mintSeed(stockId) });
}

export function parseTreasury(secret: string): Uint8Array {
  const bytes = JSON.parse(secret);
  if (!Array.isArray(bytes) || bytes.length !== 64) throw new Error('DEVNET_TREASURY_KEY must be a 64-byte JSON array');
  return Uint8Array.from(bytes);
}

export interface DevnetQuote {
  side: 'buy' | 'sell';
  /** Stock token in its smallest unit (6 decimals). */
  amountRaw: string;
  /** SOL the wallet pays (buy) or receives (sell), in lamports. */
  lamports: string;
  priceUsd: number;
  solUsd: number;
  usd: number;
}

/** Pure pricing: dollars to shares and lamports for a buy, or a raw share amount to dollars and lamports for a sell. */
export function priceTrade(
  input: { side: 'buy'; usd: number } | { side: 'sell'; amountRaw: bigint },
  priceUsd: number,
  solUsd: number,
): DevnetQuote {
  if (!(priceUsd > 0) || !(solUsd > 0)) throw new Error('prices must be positive');
  const scale = 10 ** DEVNET_DECIMALS;
  if (input.side === 'buy') {
    const amountRaw = BigInt(Math.floor((input.usd / priceUsd) * scale));
    const lamports = BigInt(Math.ceil((input.usd / solUsd) * LAMPORTS));
    return { side: 'buy', amountRaw: amountRaw.toString(), lamports: lamports.toString(), priceUsd, solUsd, usd: input.usd };
  }
  const usd = (Number(input.amountRaw) / scale) * priceUsd;
  // Round the payout down so the treasury never pays a fraction of a lamport more than the shares are worth.
  const lamports = BigInt(Math.floor((usd / solUsd) * LAMPORTS));
  return { side: 'sell', amountRaw: input.amountRaw.toString(), lamports: lamports.toString(), priceUsd, solUsd, usd };
}

export async function buildDevnetTrade(args: {
  treasurySecret: Uint8Array;
  owner: string;
  stockId: string;
  quote: DevnetQuote;
  blockhash: string;
  lastValidBlockHeight: bigint;
}): Promise<{ transaction: string; mint: Address }> {
  const treasury = await createKeyPairSignerFromBytes(args.treasurySecret);
  const owner = createNoopSigner(address(args.owner));
  const mint = await devnetMint(treasury.address, args.stockId);
  const [ata] = await findAssociatedTokenPda({ mint, owner: owner.address, tokenProgram: TOKEN_PROGRAM_ADDRESS });
  const amount = BigInt(args.quote.amountRaw);
  const lamports = BigInt(args.quote.lamports);

  const instructions =
    args.quote.side === 'buy'
      ? [
          getCreateAssociatedTokenIdempotentInstruction({ ata, mint, owner: owner.address, payer: owner }),
          getTransferSolInstruction({ amount: lamports, destination: treasury.address, source: owner }),
          getMintToInstruction({ amount, mint, mintAuthority: treasury, token: ata }),
        ]
      : [
          getBurnInstruction({ account: ata, amount, authority: owner, mint }),
          getTransferSolInstruction({ amount: lamports, destination: owner.address, source: treasury }),
        ];

  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(owner, m),
    (m) =>
      setTransactionMessageLifetimeUsingBlockhash(
        { blockhash: args.blockhash as Blockhash, lastValidBlockHeight: args.lastValidBlockHeight },
        m,
      ),
    (m) => appendTransactionMessageInstructions(instructions, m),
  );
  // The treasury signs now; the owner's slot stays empty for the wallet to fill.
  const signed = await partiallySignTransactionMessageWithSigners(message);
  return { transaction: getBase64EncodedWireTransaction(signed), mint };
}
