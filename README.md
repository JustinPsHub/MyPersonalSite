# Justin Palmer · Software Engineering & Applied AI

[Live portfolio](https://justinraypalmer.com/) · [Selected work](https://justinraypalmer.com/#capabilities) · [Résumé](https://justinraypalmer.com/resume) · [Contact](https://justinraypalmer.com/contact)

An interactive engineering portfolio. The homepage's copper sculpture assembles as you scroll and reverses as you scroll back. The artwork is decorative; the links and content remain available with reduced motion.

| Try it | What to do |
| --- | --- |
| [Signal Study](https://justinraypalmer.com/signal-study) | Add a storage delay and trace it through dependent services to the API gateway. |
| [Event Lab](https://justinraypalmer.com/platform#playground) | Run an order event and watch validation route it to delivery or rejection. |
| [Answer Audit](https://justinraypalmer.com/answer-audit) | Follow an answer back to its evidence and see where the source doesn't support a conclusion. |
| [Ask this portfolio](https://justinraypalmer.com/#ask) | Ask a free-form question about the site or its author and follow the linked public sources. |

The studies use synthetic data. The assistant is grounded in public portfolio content.

## Run locally

Use Node.js 24, matching the Cloudflare build environment.

```sh
npm ci --no-audit --no-fund
node --test --test-force-exit --test-isolation=none tests/worker/*.mjs
node scripts/build-edge.mjs
npx --yes wrangler@4.175.0 dev --local
```

Open the local URL printed by Wrangler. The core portfolio and interactive studies don't need an AI key. Live model responses require the Cloudflare Workers AI binding; the assistant can fall back to matching public portfolio sources locally.

## Code map

- [Public pages, artwork, and demos](site/portfolio/): HTML, CSS, SVG, self-hosted fonts, and browser JavaScript.
- [Worker entry point](worker.mjs) and [configuration](wrangler.jsonc): public routing, static assets, and API dispatch.
- [Worker tests](tests/worker/) and [build verification](scripts/build-edge.mjs): automated checks before deployment.

## Deployment

The public portfolio is served by Cloudflare Workers. [Cloudflare Workers Builds](CLOUDFLARE-DEPLOY.md) tests, builds, and deploys changes on `main`. The legacy private dashboard routes are separate from the public Worker release.

The previous .NET/Blazor implementation is available on the [archive branch](https://github.com/JustinPsHub/MyPersonalSite/tree/archive/legacy-blazor).
