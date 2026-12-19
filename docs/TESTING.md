# Evaluator testing guide

Use a fictional email and photo when creating a new account. The public demo is shared; run destructive tests with a new account or locally. The booking timezone is Asia/Kolkata (IST).

## Automated verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:integration
```

The unit suite tests date/time validation, non-overlapping weekly hours, notice and advance limits, unavailable dates, call durations, breaks, request expiration, accept/decline/undo and cancellation. The integration suite covers account isolation, login, setup and pricing persistence, public request creation, concurrent booking updates, reserved slots, cancellation and reload/session persistence. It uses a temporary SQLite file.

## Manual scenarios

| Flow | Steps and expected result |
| --- | --- |
| Email login | Select Sign In, enter the evaluator email, try a wrong password (error), then enter the demo password (dashboard). |
| New registration | Enter a new test email, test a weak password, then use a strong password. Complete name, username and profile photo. |
| Photo validation | Submit without a photo, try an image larger than 5 MB, or an invalid image file. Check the error/fallback and crop a valid photo. |
| Username | Enter `aanya` with a completed profile, check the duplicate username warning and suggestions, then choose a unique username. |
| Website preview | Switch colors and fonts; complete or skip to the dashboard. |
| Phone/reset/social | Exercise wrong and correct demo OTP, password reset preview and resend, and Google/Apple demo buttons. No external services are called. |
| Booking setup | Open Set up bookings; edit or copy weekly hours, add unavailable dates, adjust booking rules, save and reload. |
| Unsaved changes | Edit availability and leave or switch to Pricing. Verify Discard, Save and Stay options. |
| Public booking | Save availability and pricing first, open the creator booking link in a separate browser session, select an available slot and submit. Verify receipt in the creator dashboard. |
| Decisions | View a request, decline with a message, undo, or accept. Accepted calls appear under Upcoming. Conflicting calls cannot both be accepted. |
| Cancellation | Cancel a real upcoming request; verify that its slot is available again and the next-call panel updates. |
| Reminders | Use the demo upcoming-call menu to preview the 10-minute and live reminders; an actual accepted request triggers these states while the app is open. |
| Responsive | Review login, dashboard, availability and public booking at desktop and narrow mobile widths. Verify that no horizontal page overflow occurs. |
| Persistence | Reload, log out and sign in again. Saved settings and decisions are retained. |
