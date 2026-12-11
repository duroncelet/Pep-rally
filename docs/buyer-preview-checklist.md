# Pep Rally buyer preview

## Run without touching production

1. Use a local preview with a fresh D1 state directory, and apply all migrations with `wrangler d1 migrations apply pep-rally --local`. Keep live payment, inference, and outgoing integrations off.
2. Run `pnpm test` to build the Worker and exercise the request handlers.
3. As a guest on a phone-sized viewport: discover Bachelorette Blueprint from the homepage, open a finished sample, return to the listing, answer the six planning questions, and check the personalized itinerary. Download both the direct PDF and the share-panel PDF. The email button downloads the file and opens a draft; it does not send the email. Reload to confirm the browser draft returns.
4. As a guest, select **Create shareable link**. Confirm the sign-in link returns to the same workspace and the trip draft is preserved. Repeat for Little Garden Planner.
5. In a separate staging instance with Clerk test accounts and an isolated D1 database: sign in as the owner, save and reload the plan, and create a share link. Open it in a separate signed-out browser, update it from the owner account, and revoke it. Confirm private notes and guest contacts stay out, the other account cannot change it, and the old link no longer renders.
6. For commerce, use the separate [commerce release checklist](commerce-release-checklist.md). A passing guest walkthrough is not a live-payment or account-integrations sign-off.

## What a guest-only environment proves

No Clerk credentials are required to browse, build a free plan or export it. Account reads and writes must remain closed without auth configuration. Local D1 can verify rendering and removal of public fixtures; that does not replace a real signed-in owner create/update/revoke walkthrough. Do not use production credentials or files for the preview.
