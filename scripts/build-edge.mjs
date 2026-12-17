import './build-static.mjs';
import { createHash } from 'node:crypto';
import { readFile, rm, stat } from 'node:fs/promises';
const target = new URL('../artifacts/static-site/', import.meta.url);
await rm(new URL('staticwebapp.config.json', target));
const home = await readFile(new URL('index.html', target));
const source = await readFile(new URL('../site/portfolio/index.html', import.meta.url));
if (!home.equals(source)) throw new Error('The generated homepage does not match this commit');
const files = ['resume.html','contact.html','privacy.html','platform.html','answer-audit.html','signal-study.html','portfolio/portfolio-assistant.js','portfolio/portfolio-knowledge.js'];
for (const file of files) {
  if (!(await stat(new URL(file, target))).size) throw new Error('Empty release asset: ' + file);
}
console.log('Verified portfolio homepage digest: ' + createHash('sha256').update(home).digest('hex'));
