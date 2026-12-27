import { LOG_FILE } from '../core/constants.js';
import { has, limit, option, positionals, print } from '../core/cli.js';
import { appendLog, logs, state, updateState } from '../core/storage.js';
export async function status(args) { const result = { ...(await state()), logFile: LOG_FILE }; if (has(args, '--json')) print(result, args); else process.stdout.write('Kill switch: ' + (result.killSwitch ? 'ON' : 'OFF') + '\nLogs: ' + LOG_FILE + '\n'); }
export async function showLogs(args) { const result = (await logs()).slice(-limit(option(args, '--tail'), '--tail', 50, 1000)); if (has(args, '--json')) print(result, args); else result.forEach((item) => process.stdout.write(item.at + ' ' + item.action + '\n')); }
export async function kill(args) { const target = positionals(args)[0]; if (!['on', 'off'].includes(target)) throw new Error('Use kill on or kill off.'); await updateState({ killSwitch: target === 'on' }); await appendLog('kill', { killSwitch: target === 'on' }); process.stdout.write('Kill switch: ' + target.toUpperCase() + '\n'); }
