# Assignment implementation plan

Source: https://www.figma.com/design/TTsLKB9EDhOg9op3PF0T6v/Assignment--Copy-?node-id=0-1

## Scope agreed with owner
- Implement the login/registration and booking flows shown in Figma with server-side accounts and booking storage.
- Make the desktop design visually faithful and adapt every screen for mobile, which has no Figma reference.
- Use a libSQL database for accounts and bookings; use functional demo states for external-service features. Do not imply real Google/Apple OAuth, OTP delivery, payments, or video calling.
- Render unrelated sidebar navigation for design fidelity with simple placeholder text pages, as later requested by the owner.
- GitHub and Vercel deployment follow local completion and review; publishing needs connected accounts.

## Figma inventory
### Login / onboarding
- PDF first frame: dummy product landing page, with Sign In and Join as a Creator in the header and Get Started in the hero. The account card overlays this landing page after a user action; it is not the initial screen.
- 1:1527: email sign-in or sign-up modal; mobile toggle and social buttons.
- 1:1550: existing email account password.
- 1:1567: new email account password creation.
- 1:1647 and 1:1628: phone input and six-digit OTP.
- 1:2561 and 1:2573: password reset request and inbox confirmation.
- 1:1583: profile completion; first name, last name, username, photo.
- 1:1909: website preview/customization; color and font choices, completion or skip.
- Error and active states: invalid email, incorrect password, weak password, wrong OTP, taken username, invalid photo, failed upload.
- Figma annotation on 1:1527: existing accounts skip profile completion and website builder and go to dashboard; new accounts follow all onboarding screens.

### Booking
- 3:6382: first-time booking intro and setup CTA.
- 3:6514: weekly availability, time zone, hours, unavailable days, booking rules, barter collaboration block, save action.
- 3:5893, 3:6140, 3:6744, 3:7970: copy/add hours and time-off states.
- 3:7002, 3:7215, 3:7424, 3:7660: saving, saved, unsaved changes states.
- 3:3860: booking requests and upcoming calls dashboard.
- 3:4092, 3:4641, 3:4414, 3:4941: details side panel, decline confirmation, declined result, more menu.
- 3:5189, 3:5424, 3:5659, 3:5774: upcoming call join-window and notification states.
- The prototype includes interactions for details, decline, more menu, close/cancel, and reminder transitions. Other transitions are described by in-canvas notes and screen labels.

## Flow correction verified
- Initial load with no session renders the PDF landing frame. Sign In, Join as a Creator and Get Started open the shared entry dialog; close and Escape return to the landing page with focus restored to the opener.
- Existing seeded email takes the password route directly to Bookings. A new email takes create-password → profile → website preview → booking setup. Phone OTP and reset-password branches were also exercised in Chromium.
- Desktop and mobile screenshots were inspected at 1440px and 390px widths. Both paths had no page errors or horizontal overflow.
- The current Figma MCP account returned a Starter-plan tool-call-limit response during live canvas inspection. The supplied PDF exports and existing frame crops were used for this correction; no live Figma inspection is claimed.

## Build phases
1. Extract target screenshots, design context, exact assets, and in-canvas instructions for each route/state.
2. Implement login and onboarding with server-side persistence and validation.
3. Implement booking setup, availability, request decisions, and call states.
4. Compare desktop screenshots against Figma and refine layout, type, spacing, colors, assets, and states.
5. Adapt to phone/tablet sizes, verify keyboard and touch interactions, run lint/typecheck/build, and play through flows.
6. Publish source and deploy after local review.

## Verification gates
- Every visible action in the scoped flows has a meaningful result, including back/cancel, disabled, error, saving, and success states.
- Existing and new account paths follow the Figma annotation.
- Desktop screenshots are compared at 1440px width; mobile screens are visually reviewed at a narrow viewport.
- No static screenshot is used as a substitute for UI implementation.

## Latest comparison checkpoint — 17 December 2026

The PDF-to-browser comparison, fixes, and actual test results are recorded in [FIGMA_QA_REPORT.md](./FIGMA_QA_REPORT.md). The owner-facing step-by-step cases are in [MANUAL_TEST_CASES.md](./MANUAL_TEST_CASES.md). Live Figma property extraction remains unavailable due to the Starter-plan MCP limit, so the reference PDF exports are the comparison baseline.



## Full-stack correction - 17 December 2026

Owner clarified that accounts and bookings must be server-side, while external services stay demo. libSQL accounts, sessions and booking state are implemented. A public creator booking page and request API are implemented. Deployment requires a persistent Turso database. The owner-supplied SVG canvases supplied the exact icons used in the booking interface. See FIGMA_QA_REPORT.md for tested behavior and open limits.
