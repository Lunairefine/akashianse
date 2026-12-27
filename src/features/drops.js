import { appendLog } from '../core/storage.js';
import { has, limit, option, print } from '../core/cli.js';
export async function list(args, kind) {
  const key = option(args, '--api-key', process.env.OPENSEA_API_KEY); if (!key) throw new Error('Provide --api-key or OPENSEA_API_KEY.');
  const amount = limit(option(args, '--limit'), '--limit', 20, 50); const type = kind === 'upcoming' ? 'upcoming' : 'recently_minted';
  const response = await fetch('https://api.opensea.io/api/v2/drops?type=' + type + '&limit=' + amount, { headers: { 'x-api-key': key, accept: 'application/json' } });
  if (!response.ok) throw new Error('OpenSea API failed: HTTP ' + response.status);
  const payload = await response.json(); const drops = (payload.drops || []).map((item) => { const price = item.active_stage?.price ?? '0'; return { name: item.collection_name, contract: item.contract_address, chain: item.chain, live: Boolean(item.is_minting), publicMintStart: item.active_stage?.start_time ?? item.next_stage?.start_time ?? null, priceWei: String(price), free: BigInt(price || '0') === 0n, maxPerWallet: item.active_stage?.max_per_wallet ?? null, url: item.opensea_url ?? null }; }).filter((item) => !has(args, '--free-only') || item.free);
  const result = { kind, fetchedAt: new Date().toISOString(), drops }; await appendLog('drops.list', { kind, count: drops.length });
  if (has(args, '--json')) print(result, args); else drops.forEach((item) => process.stdout.write((item.live ? 'LIVE ' : 'UPCOMING ') + (item.free ? 'FREE ' : item.priceWei + ' ') + (item.name || 'Unknown') + '\n'));
  return result;
}
