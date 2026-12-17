import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'site');
const output = path.join(root, 'artifacts/static-site');
const pages = ['index', 'signal-study', 'visuals', 'platform', 'answer-audit', 'resume', 'contact', 'privacy'];

await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, 'portfolio'), { recursive: true });
for (const page of pages) {
  await cp(path.join(source, 'portfolio', `${page}.html`), path.join(output, `${page}.html`));
}
// Explicitly include the public frontend assets, never the host, configuration,
// database, or other files outside the explicit manifest.
for (const file of ['portfolio-assistant.css','portfolio-knowledge.js','portfolio-assistant.js','audit-compare.css','audit-compare.js','motion-cues.css','motion-cues.js','studio-motion.css','evidence-passage.css','studio-continuity.css','sculpture-finish.css','studio-arrival.css','studio-finale.css','portfolio-exit.css','event-exhibit.css','study-index.css','exhibit-index.css','folio.css','folio-signal.svg','folio-events.svg','folio-audit.svg','signal-scenario.css','signal-scenario.js','answer-audit.css','answer-audit.js','telemetry.js','telemetry.css','admin-session.js','observatory-admin.css','observatory-admin.js','observatory-passkey.js','preferences.js', 'engine.js', 'app.js', 'modern.js', 'contact.js', 'style.css', 'design.css', 'identity.css', 'copper-signal.css', 'copper-gallery.css', 'studio-journey.css','gallery-world.css', 'home-flow.css','desktop-flow.css','desktop-flow.js','folio-relay.css','folio-crossing.js','kentucky.css','uk-scroll.js', 'copper-signal.js', 'lab-reading.css', 'mark.svg', 'aperture.webp', 'aperture-small.webp', 'profile-share.jpg', 'studio.css', 'studio.js', 'product.css', 'lab-previews.js', 'event-lab.js', 'event-preview.js', 'atlas.css', 'journey.css', 'journey.js', 'journey-engine.js', 'atlas-engine.js', 'atlas.js', 'favicon.svg', 'fonts']) {
  await cp(path.join(source, 'portfolio', file), path.join(output, 'portfolio', file), { recursive: true });
}
await mkdir(path.join(output, 'resume'), { recursive: true });
for (const file of ['jrp_resume_20260128.docx', 'justin-palmer-resume.pdf']) await cp(path.join(source, 'resume', file), path.join(output, 'resume', file));
await cp(path.join(root, 'staticwebapp.config.json'), path.join(output, 'staticwebapp.config.json'));

const site = 'https://www.justinraypalmer.com';
await writeFile(path.join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/resume', '/privacy', '/signal-study', '/visuals', '/platform', '/answer-audit'].map(route => `  <url><loc>${site}${route}</loc></url>`).join('\n')}\n</urlset>\n`);

// Publishing must not silently reintroduce a harvestable recipient address.
for (const file of [...pages.map(page => `${page}.html`), ...['portfolio-knowledge','uk-scroll','folio-crossing','desktop-flow','portfolio-assistant','audit-compare','motion-cues','signal-scenario','answer-audit', 'telemetry', 'admin-session', 'observatory-admin','observatory-passkey', 'preferences', 'engine', 'app', 'modern', 'copper-signal', 'contact', 'atlas-engine', 'journey', 'journey-engine', 'atlas', 'studio', 'lab-previews', 'event-lab', 'event-preview'].map(name => `portfolio/${name}.js`)]) {
  const text = await readFile(path.join(output, file), 'utf8');
  if (/[A-Za-z0-9_.+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text)) throw new Error(`Email address found in public asset: ${file}`);
}

let files = 0, bytes = 0;
async function measure(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await measure(file);
    else { files++; bytes += (await stat(file)).size; }
  }
}
await measure(output);
// Fail early if the release unexpectedly grows beyond the free plan's limit.
if (bytes > 250 * 1024 * 1024 || files > 15000) throw new Error('Static release exceeds the Azure Free plan limits.');
JSON.parse(await readFile(path.join(output, 'staticwebapp.config.json'), 'utf8'));
console.log(`Static release: ${path.relative(root, output)} (${files} files, ${bytes.toLocaleString('en-US')} bytes)`);
