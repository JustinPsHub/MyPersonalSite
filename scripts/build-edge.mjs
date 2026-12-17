import './build-static.mjs';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
const target = new URL('../artifacts/static-site/', import.meta.url);
await rm(new URL('staticwebapp.config.json', target));
const actual = createHash('sha256').update(await readFile(new URL('index.html', target))).digest('hex');
if (actual !== '5e240cf652cde9b7a4008bdbe92d9379143a5c67eabb61d880aaee3966d7e9f1') throw new Error('Unexpected portfolio release digest');
console.log('Verified portfolio homepage digest: ' + actual);
