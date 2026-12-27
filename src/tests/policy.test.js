import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('../../config/default.json', import.meta.url), 'utf8'));
const whitelist = JSON.parse(await readFile(new URL('../../config/registry/whitelist.json', import.meta.url), 'utf8'));
const blacklist = JSON.parse(await readFile(new URL('../../config/registry/blacklist.json', import.meta.url), 'utf8'));
assert.equal(whitelist.addresses.length, 1);
assert.equal(whitelist.addresses[0].name, 'SeaDrop');
assert.equal(whitelist.addresses[0].label, 'SeaDrop');
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(whitelist.addresses[0].address));
assert.equal(config.safety.onlyFree, true);
assert.equal(config.safety.dryRunDefault, true);
assert.ok(blacklist.addresses.includes('0x0000000000000000000000000000000000000000'));
assert.ok(blacklist.addresses.includes('0x000000000000000000000000000000000000dEaD'));
process.stdout.write('policy checks passed\n');
