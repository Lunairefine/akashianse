import { option, limit } from '../core/cli.js';
import { stream } from './scanner.js';
import { list as drops } from './drops.js';
export async function run(kind, args) {
  const interval = limit(option(args, '--interval'), '--interval', 5000, 60000);
  if (kind === 'scan') return stream(args);
  const tick = () => drops(args, 'upcoming');
  await tick();
  setInterval(() => tick().catch((error) => process.stderr.write('Watch error: ' + error.message + '\n')), interval);
}
