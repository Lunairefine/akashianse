import { address } from '../core/chain.js';
import { has, positionals, print } from '../core/cli.js';
import { appendLog, blacklist, state, whitelist } from '../core/storage.js';
export async function check(args) {
  const input = positionals(args)[0]; if (!input) throw new Error('policy check requires ADDRESS.');
  const contract = address(input); const key = contract.toLowerCase(); const blocked = (await blacklist()).has(key); const trusted = (await whitelist()).has(key);
  const result = { address: contract, decision: blocked ? 'blacklist' : trusted ? 'whitelist' : 'unknown', killSwitch: (await state()).killSwitch };
  await appendLog('policy.check', result); if (has(args, '--json')) print(result, args); else process.stdout.write(result.address + ': ' + result.decision + '\n');
}
