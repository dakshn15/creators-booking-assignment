# Creators.app - Full Stack Assignment

Responsive login, onboarding, availability, pricing, and booking flows based on the supplied Figma file and exported Registration/Login and Bookings SVGs. Built with Next.js 16, React, TypeScript, CSS, and libSQL.

## Run locally

Requires Node.js 20.9+.

    npm install
    npm run dev

Open http://localhost:3000. The local database is created automatically at assignment.sqlite. It is ignored by Git. Use a fresh email to create an account, or sign in as aanya@example.com with Demo@1234.

## Working flows

- Email registration and sign-in use server-side accounts, scrypt password hashes, and HTTP-only sessions. New accounts complete a photo, profile, and website setup. Existing accounts go directly to Bookings.
- Availability, booking rules, time off, pricing, requests, decisions, and upcoming cancellations persist in libSQL.
- A creator's public booking page is /book/USERNAME. Visitors can select an available IST time, submit a request, and the creator can accept or decline it. The public API checks hours, notice, advance window, time off, and already accepted slots.
- Phone OTP, Google/Apple entry, password-reset email, payment, video calls, and AI summaries are clearly labeled demo flows because no provider credentials were supplied. Never use real credentials or payment details.
- Sidebar destinations beyond Bookings contain brief preview content because the supplied design only defines login and booking flows.
- The Pricing tab uses the Figma call prices as the starting values. The design shows a tab switch but contains no detailed Pricing frame; this form follows the owner's instruction.

## Deployment

The server needs a persistent libSQL database in hosting. Create a Turso database and set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel. Local development uses file:assignment.sqlite when those variables are absent. A Vercel build fails intentionally if TURSO_DATABASE_URL is missing, to prevent shipping a nonpersistent database. No credentials belong in Git.

    npm run lint
    npm run build

The supplied Figma SVGs were used to extract the sidebar and booking icons under public/figma/icons. The full exported canvases, PDFs, frame crops, and review screenshots are kept locally under reference and excluded from the repository.

See docs/FIGMA_QA_REPORT.md for evidence and limits, and docs/MANUAL_TEST_CASES.md for playtesting steps.
