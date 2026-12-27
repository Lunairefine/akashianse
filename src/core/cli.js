export function has(args, flag) { return args.includes(flag); }
export function option(args, flag, fallback) {
  const index = args.indexOf(flag);
  if (index < 0) return fallback;
  if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(flag + ' requires a value.');
  return args[index + 1];
}
export function positionals(args) {
  const valueFlags = new Set(['--chain', '--rpc', '--blocks', '--interval', '--api-key', '--limit', '--contract', '--wallet', '--private-key', '--function', '--quantity', '--gas-limit', '--max-fee-gwei', '--allowlist', '--denylist', '--tail', '--max-contracts', '--add', '--remove', '--reason']);
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (valueFlags.has(args[index])) index += 1;
    else if (!args[index].startsWith('--')) values.push(args[index]);
  }
  return values;
}
export function limit(input, name, fallback, max) {
  const value = input === undefined ? fallback : Number(input);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new Error(name + ' must be between 1 and ' + max + '.');
  return value;
}
export function print(value, args) { if (has(args, '--json')) process.stdout.write(JSON.stringify(value, null, 2) + '\n'); }
