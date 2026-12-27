import { join } from 'node:path';
import './env.js';

export const CHAINS = {
  eth: { name: 'Ethereum', rpc: process.env.AKASHIANSE_RPC_ETH || '', explorer: process.env.AKASHIANSE_EXPLORER_ETH || 'https://eth.blockscout.com' },
  bsc: { name: 'BNB Smart Chain', rpc: process.env.AKASHIANSE_RPC_BSC || '', explorer: process.env.AKASHIANSE_EXPLORER_BSC || 'https://bsc.blockscout.com' },
  base: { name: 'Base', rpc: process.env.AKASHIANSE_RPC_BASE || '', explorer: process.env.AKASHIANSE_EXPLORER_BASE || 'https://base.blockscout.com' },
  robinhood: { name: 'Robinhood Chain', rpc: process.env.AKASHIANSE_RPC_ROBINHOOD || '', explorer: process.env.AKASHIANSE_EXPLORER_ROBINHOOD || 'https://robinhoodchain.blockscout.com' }
};
export const DATA_DIR = process.env.AKASHIANSE_DATA_DIR || join(process.cwd(), '.akashianse');
export const STATE_FILE = join(DATA_DIR, 'state.json');
export const LOG_FILE = join(DATA_DIR, 'actions.jsonl');
export const LABEL_FILE = join(DATA_DIR, 'labels.json');
export const REGISTRY_DIR = process.env.AKASHIANSE_REGISTRY_DIR || join(process.cwd(), 'config', 'registry');
export const WHITELIST_FILE = join(REGISTRY_DIR, 'whitelist.json');
export const BLACKLIST_FILE = join(REGISTRY_DIR, 'blacklist.json');
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export const ZERO_TOPIC = '0x' + '0'.repeat(64);
export const MINT_NAMES = /^(mint|publicMint|freeMint|claim|claimNFT|mintNFT|safeMint)$/i;
export const RISK_NAMES = /(upgrade|implementation|delegatecall|setTransfer|toggleTransfer|blacklist|whitelist|pause|unpause|withdraw|rescue|sweep)/i;
export const MAX_MINT_PER_CONTRACT = 2;
