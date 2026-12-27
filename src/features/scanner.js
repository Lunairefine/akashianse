import { ethers } from 'ethers';
import { MINT_NAMES, RISK_NAMES, TRANSFER_TOPIC, ZERO_TOPIC } from '../core/constants.js';
import { address, chainFrom, provider } from '../core/chain.js';
import { has, limit, option, positionals, print } from '../core/cli.js';
import { appendLog } from '../core/storage.js';

async function call(rpc, contract, signature, values = []) {
  try {
    const iface = new ethers.Interface([signature]); const name = signature.match(/function\s+(\w+)/)[1];
    const raw = await rpc.call({ to: contract, data: iface.encodeFunctionData(name, values) });
    return iface.decodeFunctionResult(name, raw)[0];
  } catch { return null; }
}
async function verifiedAbi(chain, contract) {
  try {
    const response = await fetch(chain.explorer + '/api/v2/smart-contracts/' + contract);
    if (!response.ok) return null;
    const data = await response.json(); data.abi = typeof data.abi === 'string' ? JSON.parse(data.abi) : data.abi;
    return data;
  } catch { return null; }
}
export async function inspectContract(input, args) {
  const contract = address(input, 'Contract'); const chain = chainFrom(args); const rpc = provider(chain);
  const [code, source] = await Promise.all([rpc.getCode(contract), verifiedAbi(chain, contract)]);
  const abi = Array.isArray(source?.abi) ? source.abi : [];
  const [erc721, name, symbol, supply, maxA, maxB, paused, saleA, saleB, owner] = await Promise.all([
    call(rpc, contract, 'function supportsInterface(bytes4) view returns (bool)', ['0x80ac58cd']),
    call(rpc, contract, 'function name() view returns (string)'), call(rpc, contract, 'function symbol() view returns (string)'),
    call(rpc, contract, 'function totalSupply() view returns (uint256)'), call(rpc, contract, 'function maxSupply() view returns (uint256)'), call(rpc, contract, 'function MAX_SUPPLY() view returns (uint256)'),
    call(rpc, contract, 'function paused() view returns (bool)'), call(rpc, contract, 'function saleActive() view returns (bool)'), call(rpc, contract, 'function publicSaleActive() view returns (bool)'), call(rpc, contract, 'function owner() view returns (address)')
  ]);
  const max = maxA ?? maxB; const sale = saleB ?? saleA; const functions = abi.filter((entry) => entry?.type === 'function' && MINT_NAMES.test(entry.name || '')).map((entry) => ({ name: entry.name, signature: entry.name + '(' + (entry.inputs || []).map((item) => item.type).join(',') + ')', inputs: entry.inputs || [], stateMutability: entry.stateMutability, payable: entry.stateMutability === 'payable' }));
  const risks = abi.filter((entry) => entry?.type === 'function' && RISK_NAMES.test(entry.name || '')).map((entry) => entry.name);
  const status = code === '0x' ? 'not-contract' : erc721 !== true ? 'not-erc721' : !source || !abi.length ? 'unverified-or-no-abi' : max !== null && supply !== null && supply >= max ? 'supply-exhausted' : paused === true ? 'paused' : sale === false ? 'sale-inactive' : 'candidate';
  return { contract, chain: chain.key, checkedAt: new Date().toISOString(), status, isErc721: erc721 === true, verified: Boolean(source && abi.length), name: name?.toString() || null, symbol: symbol?.toString() || null, totalSupply: supply?.toString() || null, maxSupply: max?.toString() || null, paused, saleActive: sale, owner: owner?.toString() || null, mintFunctions: functions, freeMintFunctions: functions.filter((item) => item.payable || item.stateMutability === 'nonpayable'), suspicious: { ownerCanChangeBehavior: risks.length > 0, functions: risks } };
}
async function scanReceipts(rpc, fromBlock, toBlock) {
  const found = [];
  for (let blockNumber = fromBlock; blockNumber <= toBlock; blockNumber += 1) {
    const block = await rpc.getBlock(blockNumber, true);
    const transactions = block?.prefetchedTransactions || block?.transactions || [];
    for (const transaction of transactions) {
      const hash = typeof transaction === 'string' ? transaction : transaction.hash;
      if (!hash) continue;
      const receipt = await rpc.getTransactionReceipt(hash);
      for (const entry of receipt?.logs || []) {
        if (entry.topics?.[0] === TRANSFER_TOPIC && entry.topics?.[1] === ZERO_TOPIC && entry.topics.length === 4) found.push(entry);
      }
    }
  }
  return found;
}
async function transferLogs(rpc, fromBlock, toBlock) {
  try {
    return await rpc.getLogs({ fromBlock, toBlock, topics: [TRANSFER_TOPIC, ZERO_TOPIC] });
  } catch (error) {
    if (!String(error.message).includes('specify an address')) throw error;
    return scanReceipts(rpc, fromBlock, toBlock);
  }
}
export async function scan(args) {
  const chain = chainFrom(args); const rpc = provider(chain); const blocks = limit(option(args, '--blocks'), '--blocks', 3, 200); const latest = await rpc.getBlockNumber();
  const logs = await transferLogs(rpc, Math.max(0, latest - blocks + 1), latest);
  const seen = new Map(); logs.forEach((entry) => { if (entry.topics.length === 4 && !seen.has(entry.address.toLowerCase())) seen.set(entry.address.toLowerCase(), entry); });
  const reports = await Promise.all([...seen.values()].map(async (entry) => ({ ...await inspectContract(entry.address, args), firstMintObserved: { blockNumber: entry.blockNumber, transactionHash: entry.transactionHash } })));
  const candidates = reports.filter((item) => item.status === 'candidate' && (!has(args, '--free-only') || item.freeMintFunctions.length));
  const result = { chain: chain.key, scannedBlocks: { from: Math.max(0, latest - blocks + 1), to: latest }, contractsObserved: reports.length, candidates };
  await appendLog('scan.erc721', { chain: chain.key, observed: reports.length, candidates: candidates.length });
  if (has(args, '--json')) print(result, args); else process.stdout.write('Observed ' + reports.length + '; candidates ' + candidates.length + '.\n');
}
export async function stream(args) {
  const chain = chainFrom(args); const rpc = provider(chain); const interval = limit(option(args, '--interval'), '--interval', 5000, 60000); const initialBlocks = limit(option(args, '--blocks'), '--blocks', 1, 20);
  let cursor = Math.max(0, await rpc.getBlockNumber() - initialBlocks);
  const cache = new Map(); const seen = new Set();
  process.stdout.write('Realtime ERC721 mint scanner: ' + chain.name + ' (Ctrl+C untuk berhenti)\n');
  const poll = async () => {
    const latest = await rpc.getBlockNumber(); if (latest <= cursor) return;
    const logs = await transferLogs(rpc, cursor + 1, latest); cursor = latest;
    for (const entry of logs) {
      const eventKey = entry.transactionHash + ':' + String(entry.index ?? entry.logIndex ?? ''); if (seen.has(eventKey)) continue; seen.add(eventKey);
      const key = entry.address.toLowerCase(); const report = cache.has(key) ? cache.get(key) : await inspectContract(entry.address, args); cache.set(key, report);
      if (!report.isErc721 || (has(args, '--free-only') && (report.status !== 'candidate' || !report.freeMintFunctions.length))) continue;
      const result = { observedAt: new Date().toISOString(), chain: chain.key, blockNumber: entry.blockNumber, transactionHash: entry.transactionHash, contract: report.contract, name: report.name, symbol: report.symbol, status: report.status };
      await appendLog('scan.erc721.mint', result);
      if (has(args, '--json')) print(result, args); else process.stdout.write('MINT ' + chain.key + ' block=' + entry.blockNumber + ' contract=' + report.contract + ' name=' + (report.name || 'Unknown') + ' tx=' + entry.transactionHash + '\n');
    }
  };
  await poll(); setInterval(() => poll().catch((error) => process.stderr.write('Scan error: ' + error.message + '\n')), interval);
}
export async function run(args) {
  const target = positionals(args)[0];
  if (target) { const result = await inspectContract(target, args); await appendLog('scan.contract', { contract: result.contract, status: result.status }); if (has(args, '--json')) print(result, args); else process.stdout.write(JSON.stringify(result, null, 2) + '\n'); return; }
  return scan(args);
}
