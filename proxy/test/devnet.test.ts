import { describe, expect, it } from 'vitest';
import { buildDevnetTrade, DEVNET_STOCKS, devnetMint, mintSeed, priceTrade } from '../src/devnet';

describe('devnet pricing', () => {
  it('turns dollars into shares and lamports for a buy', () => {
    const q = priceTrade({ side: 'buy', usd: 10 }, 50, 200);
    expect(q.amountRaw).toBe('200000'); // 0.2 shares at 6 decimals
    expect(q.lamports).toBe('50000000'); // 0.05 SOL
  });
  it('pays a sell at the share value, rounded down', () => {
    const q = priceTrade({ side: 'sell', amountRaw: 200000n }, 50, 200);
    expect(q.usd).toBeCloseTo(10);
    expect(q.lamports).toBe('50000000');
    expect(priceTrade({ side: 'sell', amountRaw: 1n }, 50, 3).lamports).toBe('16666');
  });
  it('a buy then a full sell never pays out more than came in', () => {
    const buy = priceTrade({ side: 'buy', usd: 7.31 }, 91.7, 143.2);
    const sell = priceTrade({ side: 'sell', amountRaw: BigInt(buy.amountRaw) }, 91.7, 143.2);
    expect(BigInt(sell.lamports) <= BigInt(buy.lamports)).toBe(true);
  });
  it('refuses missing prices', () => {
    expect(() => priceTrade({ side: 'buy', usd: 5 }, 0, 100)).toThrow();
  });
  it('every devnet stock id fits the 32-byte seed limit uniquely', () => {
    const seeds = DEVNET_STOCKS.map(mintSeed);
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(DEVNET_STOCKS).toContain('coca-cola');
  });
});

describe('devnet trade transaction', () => {
  const blockhash = 'GsfYSRK27cfjg3fnKxbY7xMtMYE1CQM2Gb774Nfy4YaC'
  const owner = '5XPdQGRroRqUycg4rCsLV5ir7owe87jLn7vDGXjkpFqH'

  async function build(side: 'buy' | 'sell') {
    const { getAddressFromPublicKey, getBase64Encoder, getTransactionDecoder, getCompiledTransactionMessageDecoder } = await import('@solana/kit')
    // A throwaway treasury: export the generated key pair as the 64-byte secret the Worker expects.
    const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
    const pkcs8 = new Uint8Array((await crypto.subtle.exportKey('pkcs8', pair.privateKey)) as ArrayBuffer)
    const pub = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)
    const secret = new Uint8Array([...pkcs8.slice(-32), ...pub])
    const quote = side === 'buy' ? priceTrade({ side, usd: 10 }, 50, 200) : priceTrade({ side, amountRaw: 100000n }, 50, 200)
    const { transaction, mint } = await buildDevnetTrade({ treasurySecret: secret, owner, stockId: 'coca-cola', quote, blockhash, lastValidBlockHeight: 100n })
    const tx: any = getTransactionDecoder().decode(getBase64Encoder().encode(transaction))
    const message = getCompiledTransactionMessageDecoder().decode(tx.messageBytes) as any
    const treasury = await getAddressFromPublicKey(pair.publicKey)
    return { tx, message, mint, treasury }
  }

  it('makes the wallet the fee payer, signs as the treasury and leaves the wallet slot empty', async () => {
    const { tx, message, treasury } = await build('buy')
    expect(message.staticAccounts[0]).toBe(owner)
    expect(tx.signatures[owner]).toBeNull()
    expect(tx.signatures[treasury]).toBeInstanceOf(Uint8Array)
    expect(message.lifetimeToken).toBe(blockhash)
  })

  it('buys with create-account, SOL transfer and mint; sells with burn and SOL back', async () => {
    const programs = async (side: 'buy' | 'sell') => {
      const { message } = await build(side)
      return message.instructions.map((ix: any) => message.staticAccounts[ix.programAddressIndex])
    }
    const SYSTEM = '11111111111111111111111111111111'
    const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
    const ATA = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'
    expect(await programs('buy')).toEqual([ATA, SYSTEM, TOKEN])
    expect(await programs('sell')).toEqual([TOKEN, SYSTEM])
  })

  it('derives the same mint the treasury created for the stock', async () => {
    const { mint, treasury } = await build('buy')
    expect(mint).toBe(await devnetMint(treasury, 'coca-cola'))
  })
})
