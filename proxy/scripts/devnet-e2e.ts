// End-to-end check of the devnet trade transaction: builds a buy then a sell exactly as the Worker does,
// signs the owner's half locally (standing in for the wallet) and sends both to devnet.
//   npx tsx scripts/devnet-e2e.ts <treasury.json> <owner.json>
import { readFileSync } from 'node:fs';
import {
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  getBase64Encoder,
  getTransactionDecoder,
  signTransaction,
  getBase64EncodedWireTransaction,
} from '@solana/kit';
import { buildDevnetTrade, priceTrade } from '../src/devnet';

const load = (p: string) => Uint8Array.from(JSON.parse(readFileSync(p, 'utf8')));
const treasurySecret = load(process.argv[2]!);
const owner = await createKeyPairSignerFromBytes(load(process.argv[3]!));
const rpc = createSolanaRpc(process.env.DEVNET_RPC ?? 'https://api.devnet.solana.com');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function trade(quote: ReturnType<typeof priceTrade>) {
  const { value } = await rpc.getLatestBlockhash().send();
  const { transaction } = await buildDevnetTrade({
    treasurySecret,
    owner: owner.address,
    stockId: 'coca-cola',
    quote,
    blockhash: value.blockhash,
    lastValidBlockHeight: value.lastValidBlockHeight,
  });
  const tx = getTransactionDecoder().decode(getBase64Encoder().encode(transaction));
  const signed = await signTransaction([owner.keyPair], tx as any);
  const sig = await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: 'base64' }).send();
  console.log(quote.side, sig);
  for (let i = 0; i < 30; i++) {
    await sleep(2000);
    const { value: [st] } = await rpc.getSignatureStatuses([sig]).send();
    if (st?.err) throw new Error(`${quote.side} failed: ${JSON.stringify(st.err)}`);
    if (st?.confirmationStatus === 'confirmed' || st?.confirmationStatus === 'finalized') return;
  }
  throw new Error('not confirmed');
}

const buy = priceTrade({ side: 'buy', usd: 5 }, 70, 150);
await trade(buy);
await trade(priceTrade({ side: 'sell', amountRaw: BigInt(buy.amountRaw) / 2n }, 70, 150));
console.log('ok');
