import './build-static.mjs';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
const target = new URL('../artifacts/static-site/', import.meta.url);
await rm(new URL('staticwebapp.config.json', target));
const actual = createHash('sha256').update(await readFile(new URL('index.html', target))).digest('hex');
if (actual !== '00cb446e579483d9e9893c19d4f0ebb5b72bad0195610af04c72a03d09aea4f5') throw new Error('Unexpected portfolio release digest');
console.log('Verified portfolio homepage digest: ' + actual);
