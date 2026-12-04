# Justin Palmer

[justinraypalmer.com](https://www.justinraypalmer.com/) · [Work](https://www.justinraypalmer.com/#capabilities) · [Resume](https://www.justinraypalmer.com/resume) · [Contact](https://www.justinraypalmer.com/contact)

A personal site for software engineering and applied AI. On the homepage, a copper sculpture assembles as you scroll. Follow it into two interactive studies:

- **[Signal Study](https://www.justinraypalmer.com/visuals?service=all&days=30&metric=latency&sort=latency&focus=storage&delta=150#dependencies):** Trace how a simulated storage slowdown reaches the services that depend on it.
- **[Event Lab](https://www.justinraypalmer.com/platform#playground):** Run an order through an event pipeline, change a field, and see why it gets delivered or set aside.

Both studies use synthetic data. The homepage uses native scrolling, and visitors who prefer reduced motion get a complete still view.

## Local development

Use **Node.js 22** to match the deployed API runtime.

```sh
npm --prefix tests ci --ignore-scripts
npm --prefix api ci --ignore-scripts
npm --prefix tests test
node scripts/build-static.mjs
npx --yes @azure/static-web-apps-cli start artifacts/static-site
```

Open **http://localhost:4280** for the frontend and Azure route emulation. The site uses static HTML, CSS, SVG, self-hosted fonts, and plain JavaScript. The demo engines load on their own pages, not on the homepage.

| Where | What |
| --- | --- |
| [`site/portfolio/`](site/portfolio/) | Public pages, artwork, motion, and browser demos |
| [`api/`](api/) | Node.js contact API |
| [`scripts/build-static.mjs`](scripts/build-static.mjs) · [`staticwebapp.config.json`](staticwebapp.config.json) | Build, routes, and headers |
| [`tests/`](tests/) | Behavior, accessibility, API, and packaging checks |

The previous .NET/Blazor application is preserved on the [archive branch](https://github.com/JustinPsHub/MyPersonalSite/tree/archive/legacy-blazor); it is not part of `main` or the Azure release.

## Production

The production site runs on Azure Static Web Apps. Deploy the built static files **and** the contact API together using the [release checklist](docs/contact-security.md#deploy-and-verify). Keep deployment credentials and contact settings out of Git.

[Frontend notes](docs/portfolio-modernization.md) · [Atlas design and data](docs/atlas-dashboard.md) · [Test guide](tests/README.md)
