# Cloudflare portfolio deployment

Cloudflare Workers Builds deploys the `main` branch to the existing `justin-portfolio-edge` production Worker. Use a branch and pull request for changes, and merge only when ready to publish. No separate GitHub Actions workflow or repository API token is required.

Build command (Node 24): `npm ci --no-audit --no-fund && node --test --test-force-exit --test-isolation=none tests/worker/*.mjs && node scripts/build-edge.mjs`. Wrangler deploys the verified assets and Worker together. The homepage digest is recorded in the build log and calculated from the commit being deployed.

Use Cloudflare's dashboard for encrypted runtime secrets. The main-domain routes, private dashboard exceptions, and unrelated DNS are managed separately. After deploying, check the root and www domains, Ask, Contact, and the private dashboard sign-in gate. Roll back to the previous deployment in Cloudflare if necessary, then revert the bad change on main so the next build does not reintroduce it. Keep the Cloudflare account on the free plan.
