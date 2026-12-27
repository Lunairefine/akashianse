#!/usr/bin/env node
import { main } from '../src/main.js';
main().catch((error) => { process.stderr.write('Error: ' + error.message + '\n'); process.exitCode = 1; });
