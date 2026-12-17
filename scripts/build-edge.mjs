import './build-static.mjs';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
const target = new URL('../artifacts/static-site/', import.meta.url);
await rm(new URL('staticwebapp.config.json', target));
const actual = createHash('sha256').update(await readFile(new URL('index.html', target))).digest('hex');
if (actual !== 'b89a136207a8f9d0b54981a42994464cc0486f232258f948ffd2c1e25ad4fcf0') throw new Error('Unexpected portfolio release digest');
console.log('Verified portfolio homepage digest: ' + actual);
