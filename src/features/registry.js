import { address } from '../core/chain.js';
import { has, option, positionals, print } from '../core/cli.js';
import { appendLog, labels, whitelistRecord, writeLabels } from '../core/storage.js';
export async function run(args) {
  const action = positionals(args)[0]; const target = positionals(args)[1]; if (!['set', 'show'].includes(action) || !target) throw new Error('Use label set|show ADDRESS.');
  const contract = address(target); const key = contract.toLowerCase(); const registry = await labels(); const trusted = await whitelistRecord(contract);
  if (action === 'show') { const result = { address: contract, name: trusted?.name || null, labels: registry[key] || (trusted ? [trusted.label || 'whitelist'] : ['unknown']) }; if (has(args, '--json')) print(result, args); else process.stdout.write(result.address + ': ' + result.labels.join(', ') + '\n'); return; }
  const current = new Set(registry[key] || []); String(option(args, '--add', '')).split(',').filter(Boolean).forEach((item) => current.add(item.trim())); String(option(args, '--remove', '')).split(',').filter(Boolean).forEach((item) => current.delete(item.trim()));
  registry[key] = [...current]; await writeLabels(registry); await appendLog('label.change', { address: contract, labels: registry[key], reason: option(args, '--reason', 'manual') }); process.stdout.write(contract + ': ' + registry[key].join(', ') + '\n');
}
