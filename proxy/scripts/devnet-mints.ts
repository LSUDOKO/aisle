// Creates the devnet stock mints the Worker trades (one per id in DEVNET_STOCKS), paid for by the treasury.
// Safe to run again: mints that already exist are skipped.
//
//   node --experimental-strip-types scripts/devnet-mints.ts ~/.config/solana/aisle-devnet-treasury.json
import { readFileSync } from 'node:fs';
import {
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  getSignatureFromTransaction,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit';
import { getCreateAccountWithSeedInstruction } from '@solana-program/system';
import { getInitializeMint2Instruction, getMintSize, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token';
import { DEVNET_DECIMALS, DEVNET_STOCKS, devnetMint, mintSeed } from '../src/devnet';

const keyPath = process.argv[2];
if (!keyPath) throw new Error('usage: devnet-mints.ts <treasury keypair json>');
const treasury = await createKeyPairSignerFromBytes(Uint8Array.from(JSON.parse(readFileSync(keyPath, 'utf8'))));
const RPC = process.env.DEVNET_RPC ?? 'https://api.devnet.solana.com';
const rpc = createSolanaRpc(RPC);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// The public devnet RPC rate limits hard; wait and try again.
async function retry<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= 6) throw e;
      await sleep(4000 * (i + 1));
    }
  }
}
const send = sendAndConfirmTransactionFactory({
  rpc,
  rpcSubscriptions: createSolanaRpcSubscriptions(RPC.replace('https', 'wss')),
});

const space = BigInt(getMintSize());
const rent = await retry(() => rpc.getMinimumBalanceForRentExemption(space).send());
const mints = await Promise.all(DEVNET_STOCKS.map(async (id) => ({ id, mint: await devnetMint(treasury.address, id) })));
const { value: accounts } = await retry(() => rpc.getMultipleAccounts(mints.map((m) => m.mint), { encoding: 'base64' }).send());
const missing = mints.filter((_, i) => accounts[i] === null);
console.log(`${mints.length} stocks, ${missing.length} mints to create`);

for (let i = 0; i < missing.length; i += 5) {
  const batch = missing.slice(i, i + 5);
  const instructions = batch.flatMap(({ id, mint }) => [
    getCreateAccountWithSeedInstruction({
      amount: rent,
      base: treasury.address,
      baseAccount: treasury,
      newAccount: mint,
      payer: treasury,
      programAddress: TOKEN_PROGRAM_ADDRESS,
      seed: mintSeed(id),
      space,
    }),
    getInitializeMint2Instruction({ decimals: DEVNET_DECIMALS, mint, mintAuthority: treasury.address }),
  ]);
  await sleep(2500);
  const { value: blockhash } = await retry(() => rpc.getLatestBlockhash().send());
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(treasury, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
  );
  const signed = await signTransactionMessageWithSigners(message);
  await retry(() => send(signed as Parameters<typeof send>[0], { commitment: 'confirmed' }));
  console.log(batch.map((b) => b.id).join(', '), getSignatureFromTransaction(signed));
}
