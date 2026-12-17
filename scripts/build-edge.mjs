import './build-static.mjs';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
const target = new URL('../artifacts/static-site/', import.meta.url);
await rm(new URL('staticwebapp.config.json', target));
const actual = createHash('sha256').update(await readFile(new URL('index.html', target))).digest('hex');
if (actual !== '56559e37d42835fd5ec0316b158d829480e8c164d63979d5bb669114540c77dc') throw new Error('Unexpected portfolio release digest');
console.log('Verified portfolio homepage digest: ' + actual);
