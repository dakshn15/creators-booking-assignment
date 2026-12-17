# Figma and functional QA - 17 December 2026

## References

The owner supplied full-canvas Registration/Login and Bookings SVG exports, plus the earlier PDF exports. The SVGs were inspected for screen labels, vector icons, and flow notes. Browser screenshots and source crops are under the ignored reference directory. Figma MCP still returns a Starter-plan call limit, so exact Figma inspect properties and numerical pixel-diff are unavailable. A pixel-perfect claim would be unsupported.

## Implemented

| Area | Evidence and status |
| --- | --- |
| Entry and onboarding | Landing, email/password routes, phone OTP demo, reset demo, photo crop, profile and website preview. A new account was created in Chromium, with photo upload/crop and website setup, and survived reload. Existing seeded account login was exercised. |
| Server accounts | libSQL accounts and HTTP-only sessions. Passwords are scrypt hashed. Registration, login, logout, session reload and account lookup use server routes. |
| Booking setup | Weekly hours, slot edits/copy, time off, rules, unsaved-changes confirmation, pricing and server save. Invalid/overlapping hours are rejected in the UI. Availability and pricing persistence were exercised in Chromium. |
| Public booking | /book/USERNAME reads creator settings, shows available IST slots and writes a request to server storage. A visitor request was submitted in Chromium and appeared in the creator dashboard. |
| Requests and calls | Figma sample requests, details, decline/undo, accept, upcoming rows, cancel all, 10-minute and live notice states. Reminder preview and cancel persistence were exercised; sample state was restored afterward. External calling and payment are demo-only. |
| Icons and visual | Sidebar and main booking icons were extracted from the owner-supplied SVG canvases. Desktop 1440px and mobile 390px booking screenshots were inspected; no horizontal overflow or page exceptions were observed in those checks. |
| Other sidebar pages | Brief text previews respond to navigation. No additional flow was supplied in Figma. |

## Remaining limits

- The supplied desktop designs have no mobile frames; mobile is an adaptation.
- OAuth, SMS/email delivery, real payments, video rooms and AI summaries require external providers and are demo-only by owner choice.
- Figma's Pricing tab has no detailed design; the implemented form is a simple owner-approved demo.
- The sample upcoming calls and metric cards are fixed design data. New visitor requests and their decisions are persisted. The time-zone label is fixed to IST to match the booking rules and server.
- Browser visual review is qualitative; exact inspect tokens and automated pixel-diff were unavailable under the Figma MCP limit.
- A Turso database and deployment environment variables are required for a persistent Vercel deployment. No production deployment has been completed.

## Checks

- Fresh npm run build: passed, including TypeScript and dynamic API routes.
- npm run lint: passed, zero errors and 14 next/no-img-element warnings for Figma images/icons and user avatars.
- Chromium playthroughs previously passed for new registration, photo crop, existing login, availability save/reload, visitor request, creator receipt, reminder preview, and cancel persistence. No page errors were seen. The final Chromium browser pass after icon and IST corrections passed: seeded login, sidebar navigation, availability, public booking page, no page exceptions, and no horizontal overflow at 1440px and 390px. An unauthenticated booking-state request returned HTTP 401.
- Final focused save-dialog test: changed Monday hours, chose Pricing, saved through the warning, confirmed the stored value changed, then restored the original settings. Passed with no page errors.
- Public booking API rejected an impossible calendar date and a 10:15 off-grid start with HTTP 400. Remote GitHub HEAD verified at commit 19ed69a before this documentation update.

