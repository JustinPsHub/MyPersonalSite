---
name: deploy-portfolio
description: Release Justin Palmer's personal portfolio to Azure when he asks to deploy it or says to invoke the deployment skill. Run local gates before pushing to GitHub or touching production.
---

# Deploy the personal portfolio

Target: `JustinPsHub/MyPersonalSite`, release branch `main`, Azure Static Web App `justin-palmer-portfolio`, public URL `https://www.justinraypalmer.com/`. Verify those targets against the repo and Azure before mutation. This does not cover Highland, the contractor demo or private family plans.

1. **Scope and test locally.** Fetch main and inspect the exact candidate diff; preserve unrelated work. Use Node 22, run `npm --prefix tests ci --ignore-scripts`, `npm --prefix api ci --ignore-scripts`, `npm --prefix tests test`, then `node scripts/build-static.mjs`. Test the built site from its real entry point. For frontend changes exercise the reported flow in a browser, including affected phone portrait/landscape and desktop layouts, resizing/rotation, keyboard or touch interactions and reduced motion when relevant. If a gate fails, fix and repeat; never push a known failing release.
2. **Push the tested change.** Use the approved GitHub account and repository workflow. Push only scoped source and tests, open or update the PR, and merge when the user's deployment request authorizes it and checks permit. Never force-push, ship credentials, or bypass required checks. Fetch main and verify its contents match the tested candidate. If the merge changed the release tree, rerun local gates and rebuild from the exact merged SHA.
3. **Stage on Azure.** Follow the repository's `docs/contact-security.md#deploy-and-verify`. Use the existing authenticated Azure Static Web Apps workflow; if access is missing, use supported secure sign-in and stop rather than ask for a secret in chat or exposing it in logs. Verify the app and custom domain. Deploy the built site and Node 22 API together, first to an approved preview/staging environment. Check exact artifact versions on staging, the change itself, navigation, résumé, and safe API/security-header behavior. Do not send test messages to the live contact form. Do not alter DNS, app settings, credentials, or billing as part of this release.
4. **Publish and verify.** Only after staging passes, deploy the same built artifact and matching API to production with the approved workflow. Read back the public homepage and relevant versioned assets and verify core routes, response headers and the changed flow. Record the commit, environments, check results, any device coverage limits and live URL. If production verification fails, stop, notify Justin, and use the approved rollback workflow only when authorized and the previous known-good release is identified. Never claim a release is live without verification.

With Azure credentials already supplied securely, the repo's production pattern is:
```sh
swa deploy artifacts/static-site --api-location api --api-language node --api-version 22 --env production --no-use-keychain
```
Use the configured staging environment first. Don't add a new CI workflow, store a deployment token, or create a new Azure resource just to work around unavailable access.
