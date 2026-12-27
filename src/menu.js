import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { run as scan, stream } from './features/scanner.js';
import { list as drops } from './features/drops.js';
import { simulate } from './features/mint.js';
import { check as policy } from './features/policy.js';
import { kill, showLogs, status } from './features/system.js';

function showMenu() {
  output.write('\n=== AKASHIANSE ===\n');
  output.write('1. Scan ERC721 baru\n');
  output.write('2. Analisis kontrak\n');
  output.write('3. Scan OpenSea drops\n');
  output.write('4. Simulasi free mint\n');
  output.write('5. Policy address\n');
  output.write('6. Status\n');
  output.write('7. Logs\n');
  output.write('8. Kill switch\n');
  output.write('0. Keluar\n');
}
async function askChain(rl) { return (await rl.question('Chain [eth/bsc/base/robinhood]: ')).trim() || 'eth'; }
export async function runMenu() {
  const rl = createInterface({ input, output });
  try {
    while (true) {
      showMenu();
      const choice = (await rl.question('Pilih menu: ')).trim();
      try {
        if (choice === '0' || choice.toLowerCase() === 'q') break;
        if (choice === '1') {
          const chain = await askChain(rl); const blocks = (await rl.question('Jumlah block [3]: ')).trim() || '3';
          await stream(['--chain', chain, '--blocks', blocks]);
        } else if (choice === '2') {
          const contract = (await rl.question('Contract address: ')).trim(); const chain = await askChain(rl);
          await scan([contract, '--chain', chain]);
        } else if (choice === '3') {
          const kind = ((await rl.question('Drops live/upcoming [live]: ')).trim() || 'live');
          const free = (await rl.question('Free only? [Y/n]: ')).trim().toLowerCase() !== 'n';
          await drops(free ? ['--free-only'] : [], kind);
        } else if (choice === '4') {
          const contract = (await rl.question('Contract address: ')).trim(); const wallet = (await rl.question('Wallet penerima: ')).trim();
          const chain = await askChain(rl); const quantity = (await rl.question('Quantity [1]: ')).trim() || '1';
          await simulate(['--contract', contract, '--wallet', wallet, '--chain', chain, '--quantity', quantity]);
        } else if (choice === '5') {
          await policy([(await rl.question('Address: ')).trim()]);
        } else if (choice === '6') await status([]);
        else if (choice === '7') await showLogs([]);
        else if (choice === '8') await kill([(await rl.question('Ketik on atau off: ')).trim()]);
        else output.write('Pilihan tidak dikenal.\n');
      } catch (error) { output.write('Error: ' + error.message + '\n'); }
    }
  } finally { rl.close(); }
}
