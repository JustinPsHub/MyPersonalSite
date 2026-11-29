<div align="center">

# Justin Palmer

Software engineer & data architect

**[Website](https://www.justinraypalmer.com/)** · [Resume](https://www.justinraypalmer.com/resume) · [Contact](https://www.justinraypalmer.com/contact)

</div>

The public site introduces Justin’s engineering and architecture practice, with career context, downloadable resumes and a protected contact route. The two browser-based engineering examples remain accessible from the technical expertise section and through their original URLs.

The editorial pages use static HTML, self-hosted DM Sans and Instrument Serif, and responsive WebP artwork. The analytic and event-processing engines load only on their respective pages. The protected owner dashboard and opt-in telemetry retain their existing endpoints.

## Implementation

| Layer | Source |
| --- | --- |
| Public pages, CSS, JavaScript, SVG charts | [`MyPersonalSite/wwwroot/portfolio`](MyPersonalSite/wwwroot/portfolio) |
| Pure event validation and dashboard URL parsing | [`engine.js`](MyPersonalSite/wwwroot/portfolio/engine.js) |
| Shared theme and print behavior | [`app.js`](MyPersonalSite/wwwroot/portfolio/app.js) |
| Atlas analytics engine and workspace | [`atlas-engine.js`](MyPersonalSite/wwwroot/portfolio/atlas-engine.js), [`atlas.js`](MyPersonalSite/wwwroot/portfolio/atlas.js), [`atlas.css`](MyPersonalSite/wwwroot/portfolio/atlas.css) |
| Navigation disclosure and event example | [`modern.js`](MyPersonalSite/wwwroot/portfolio/modern.js) |
| Static packaging and routes | [`scripts/build-static.mjs`](scripts/build-static.mjs), [`staticwebapp.config.json`](staticwebapp.config.json) |
| Contract, interaction, and packaging checks | [`tests`](tests) |
| Retained .NET application | `MyPersonalSite`, `MyPersonalSite.Client`, `MyPersonalSite.Shared` |

The static frontend uses a small managed contact API on the existing Azure Free site. The recipient address and session signing secret stay in Azure application settings; no message relay or contact database is used. See [contact privacy](docs/contact-security.md). The retained .NET 9 application uses ASP.NET Core, Blazor, EF Core, and SQLite and can be run independently.

## Run and verify

Use Node.js 20 or newer:

```sh
npm --prefix tests ci --ignore-scripts
npm --prefix tests test
node scripts/build-static.mjs
npx --yes @azure/static-web-apps-cli start artifacts/static-site
```

Open **http://localhost:4280**. The emulator applies the same static routes as hosting.

To run the retained .NET host with the .NET 9 SDK:

```sh
dotnet restore
dotnet run --project MyPersonalSite --launch-profile http
```

The host applies migrations and seeds a local SQLite database on startup. Its data and server features are not part of the public static release.

## Publish

Deploy `artifacts/static-site`, including `staticwebapp.config.json`, and `api/` together through the authenticated Azure Static Web Apps deployment workflow. Keep credentials in hosting or CI secret storage. The site uses the **Free** plan; domain registration and unrelated resources have separate costs.

Verify the six public routes, navigation, theme switching, dashboard, event example, and résumé download after publication. Automated JSDOM tests verify behavior without a browser layout engine; separate browser review is needed for responsive rendering, native focus, and printing. The tests do not establish Core Web Vitals or a Lighthouse score.

## Data and attribution

Professional copy generalizes experience without publishing employer project details; employer names and dates are confined to career context. The dashboard and event example use deterministic synthetic data and run locally in the browser. Self-hosted font licenses are included beside the font files.

[Atlas design, data, and verification](docs/atlas-dashboard.md) · [Frontend notes](docs/portfolio-modernization.md) · [Test details](tests/README.md)

[Systems Studio release and verification](docs/systems-studio.md)

[Coordinated order intelligence filters](docs/order-intelligence-filters.md)

Architecture and interaction contracts: [Architecture labs](docs/architecture-labs.md).
