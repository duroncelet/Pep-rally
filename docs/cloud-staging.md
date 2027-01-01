# Cloud-hosted private test deployment

This branch, **cloud-staging**, is a deployment branch only. It starts from the idea-first draft in PR #47, and deliberately replaces the Wrangler configuration and Worker entrypoint for the existing isolated pep-rally-staging Worker. **Never merge this branch into main.**

Cloudflare Workers Builds:
- Git repository: duroncelet/Pep-rally
- Production branch for the *staging Worker only*: cloud-staging
- Other branch/PR preview builds: disabled
- Root directory: repository root
- Build command: pnpm run build:staging
- Deploy command: pnpm run deploy:staging
- Node 24 (Node 22.18+ also meets this project's tests); use pnpm from the lockfile.

The deployment verifies its target before building and again before upload. It only uses the existing staging D1 database, no public routes or preview aliases, no production upload bucket, payments off, and no secret values in source control. The existing Cloudflare staging access key and Clerk development secrets stay in Cloudflare runtime settings, and only HTTPS requests bearing a valid, short-lived HttpOnly session cookie can access the stage, including static assets. If locked, a key is missing, or live Clerk keys appear, staging fails closed. No schema migration is automatically applied during deployment.

To stage future draft changes, merge the latest approved draft commit into cloud-staging, keep the isolated Wrangler/Worker gate changes, run tests, and push the staging branch. Cloudflare builds automatically. A failed build should never touch the public Worker or live routes.

This branch uses the existing private staging deployment only. The public site still deploys separately and requires a separate approval.
