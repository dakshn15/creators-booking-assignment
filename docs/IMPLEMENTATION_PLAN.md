# Assignment implementation plan

Source: https://www.figma.com/design/TTsLKB9EDhOg9op3PF0T6v/Assignment--Copy-?node-id=0-1

## Scope agreed with owner
- Implement the login/registration and booking flows shown in Figma.
- Make the desktop design visually faithful and adapt every screen for mobile, which has no Figma reference.
- Use functional local demo data for external-service features. Do not imply real Google/Apple OAuth, OTP delivery, payments, or video calling.
- Render unrelated sidebar navigation for design fidelity with simple placeholder text pages, as later requested by the owner.
- GitHub and Vercel deployment follow local completion and review; publishing needs connected accounts.

## Figma inventory
### Login / onboarding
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

## Build phases
1. Extract target screenshots, design context, exact assets, and in-canvas instructions for each route/state.
2. Implement the login and onboarding flow with local demo persistence and validation.
3. Implement booking setup, availability, request decisions, and call states.
4. Compare desktop screenshots against Figma and refine layout, type, spacing, colors, assets, and states.
5. Adapt to phone/tablet sizes, verify keyboard and touch interactions, run lint/typecheck/build, and play through flows.
6. Publish source and deploy after local review.

## Verification gates
- Every visible action in the scoped flows has a meaningful result, including back/cancel, disabled, error, saving, and success states.
- Existing and new account paths follow the Figma annotation.
- Desktop screenshots are compared at 1440px width; mobile screens are visually reviewed at a narrow viewport.
- No static screenshot is used as a substitute for UI implementation.


