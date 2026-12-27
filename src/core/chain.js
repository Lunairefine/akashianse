import { ethers } from 'ethers';
import { CHAINS } from './constants.js';
import { option } from './cli.js';
export function chainFrom(args) {
  const key = option(args, '--chain', 'eth').toLowerCase();
  if (!CHAINS[key]) throw new Error('Unknown chain: ' + key);
  const rpc = option(args, '--rpc', CHAINS[key].rpc);
  if (!rpc) throw new Error('RPC belum dikonfigurasi. Isi AKASHIANSE_RPC_' + key.toUpperCase() + ' di .env atau gunakan --rpc.');
  return { key, ...CHAINS[key], rpc };
}
export function provider(chain) { return new ethers.JsonRpcProvider(chain.rpc, undefined, { staticNetwork: true }); }
export function address(value, label) {
  if (typeof value !== 'string' || !ethers.isAddress(value)) throw new Error((label || 'Address') + ' is invalid.');
  return ethers.getAddress(value);
}
