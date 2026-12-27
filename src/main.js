import { has, option, positionals } from './core/cli.js';
import { run as scan, stream } from './features/scanner.js';
import { list as drops } from './features/drops.js';
import { execute, simulate } from './features/mint.js';
import { run as label } from './features/registry.js';
import { check as policy } from './features/policy.js';
import { kill, showLogs, status } from './features/system.js';
import { run as watch } from './features/watch.js';
import { runMenu } from './menu.js';

export const HELP = 'Akashianse\n\n' +
  'scan [--chain eth] [--blocks 1] [--interval 5000] [--free-only] [--json]\n' +
  'scan --once [ADDRESS]   (snapshot/manual analysis)\n' +
  'drops live|upcoming [--api-key KEY] [--free-only] [--json]\n' +
  'mint test|run --contract ADDRESS --wallet ADDRESS [--quantity 1]\n' +
  'label set|show ADDRESS [--add LABEL] [--remove LABEL]\n' +
  'policy check ADDRESS | status | logs | kill on|off';
export async function main(argv = process.argv.slice(2)) {
  const [command, subcommand, ...args] = argv;
  if (!command) return runMenu();
  if (command === 'help' || command === '--help') return process.stdout.write(HELP + '\n');
  if (command === 'scan') { const scanArgs = [subcommand, ...args].filter((item) => item !== undefined); return has(scanArgs, '--once') || positionals(scanArgs).length ? scan(scanArgs) : stream(scanArgs); }
  if (command === 'watch' && subcommand === 'scan') return watch('scan', args);
  if (command === 'watch' && subcommand === 'drops') return watch('drops', args);
  if (command === 'drops' && ['live', 'upcoming'].includes(subcommand)) return drops(args, subcommand);
  if (command === 'mint' && subcommand === 'test') return simulate(args);
  if (command === 'mint' && subcommand === 'run') return execute(args);
  if (command === 'label') return label([subcommand, ...args]);
  if (command === 'policy' && subcommand === 'check') return policy(args);
  if (command === 'status') return status([subcommand, ...args]);
  if (command === 'logs') return showLogs([subcommand, ...args]);
  if (command === 'kill') return kill([subcommand, ...args]);
  throw new Error('Unknown command. Run akashianse help.');
}
if (import.meta.url === 'file://' + process.argv[1].replaceAll('\\', '/')) main().catch((error) => process.stderr.write('Error: ' + error.message + '\n'));
