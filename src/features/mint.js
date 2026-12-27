import { ethers } from 'ethers';
import { MAX_MINT_PER_CONTRACT } from '../core/constants.js';
import { address, chainFrom, provider } from '../core/chain.js';
import { has, limit, option, print } from '../core/cli.js';
import { appendLog, state } from '../core/storage.js';
import { inspectContract } from './scanner.js';

function encode(report, requested, wallet, quantity) {
  const method = report.freeMintFunctions.find((item) => item.name.toLowerCase() === String(requested || '').toLowerCase()) || report.freeMintFunctions[0];
  if (!method) throw new Error('No recognised free mint function in ABI.');
  const values = method.inputs.map((input) => /^u?int\d*$/.test(input.type) ? BigInt(quantity) : input.type === 'address' ? wallet : null);
  if (values.some((value) => value === null)) throw new Error('Unsupported mint argument; calldata was not guessed.');
  const iface = new ethers.Interface([{ type: 'function', name: method.name, inputs: method.inputs, outputs: [], stateMutability: method.stateMutability }]);
  return { method, data: iface.encodeFunctionData(method.name, values) };
}
export async function simulate(args) {
  const contract = option(args, '--contract'); const wallet = address(option(args, '--wallet'), 'Wallet'); const quantity = limit(option(args, '--quantity'), '--quantity', 1, MAX_MINT_PER_CONTRACT);
  if (!contract) throw new Error('--contract is required.');
  const report = await inspectContract(contract, args);
  if (report.status !== 'candidate') throw new Error('Contract is ineligible: ' + report.status);
  const built = encode(report, option(args, '--function'), wallet, quantity); let result;
  try { const gas = await provider(chainFrom(args)).estimateGas({ from: wallet, to: report.contract, data: built.data, value: 0n }); result = { ok: true, gasEstimate: gas.toString(), ethValue: '0', function: built.method.signature }; }
  catch (error) { result = { ok: false, ethValue: '0', function: built.method.signature, reason: error.shortMessage || error.message }; }
  const payload = { action: 'mint.simulate', contract: report.contract, wallet, quantity, simulation: result };
  await appendLog('mint.simulate', { contract: report.contract, wallet, ...result }); if (has(args, '--json')) print(payload, args); else process.stdout.write(result.ok ? 'Simulation passed; gas ' + result.gasEstimate + '.\n' : 'Simulation reverted: ' + result.reason + '\n');
  return { report, ...payload };
}
export async function execute(args) {
  if (!has(args, '--execute')) return simulate(args);
  if ((await state()).killSwitch) throw new Error('Kill switch is ON.');
  const key = option(args, '--private-key', process.env.AKASHIANSE_PRIVATE_KEY); if (!key || !ethers.isHexString(key, 32)) throw new Error('Provide --private-key or AKASHIANSE_PRIVATE_KEY.');
  const network = chainFrom(args); const wallet = new ethers.Wallet(key, provider(network)); const preflight = await simulate([...args, '--wallet', wallet.address]);
  if (!preflight.simulation.ok) throw new Error('Broadcast cancelled: simulation reverted.');
  const gasLimit = limit(option(args, '--gas-limit'), '--gas-limit', 350000, 1500000); if (BigInt(preflight.simulation.gasEstimate) > BigInt(gasLimit)) throw new Error('Gas estimate exceeds limit.');
  const built = encode(preflight.report, option(args, '--function'), wallet.address, limit(option(args, '--quantity'), '--quantity', 1, MAX_MINT_PER_CONTRACT));
  const tx = await wallet.sendTransaction({ to: preflight.report.contract, data: built.data, value: 0n, gasLimit });
  const result = { action: 'mint.execute', chain: network.key, contract: preflight.report.contract, wallet: wallet.address, hash: tx.hash, status: 'submitted' };
  await appendLog('mint.execute', result); if (has(args, '--json')) print(result, args); else process.stdout.write('Submitted ' + tx.hash + '\n');
}
