# Manual test cases

Run npm install and npm run dev. Open http://localhost:3000 in a fresh browser. The seed account is aanya@example.com / Demo@1234. Registration should use a unique test email. The local database assignment.sqlite stores accounts and booking state; clearing browser storage does not reset them.

## Login and onboarding

1. Open the landing screen. Sign In, Join as a Creator and Get Started should open the same dialog; close/Escape should return to the opener.
2. Enter an invalid email, then the seeded email. Test wrong and correct passwords, password visibility and Back/Edit.
3. Register a unique email with a strong password. Confirm a profile photo is required. Upload an image, crop it, fill first/last name and unique username, then complete or skip website setup.
4. Refresh. The same account should remain signed in. Log out and sign in again.
5. Try phone OTP 000000 and 123456. Test Google/Apple and reset screens; these are labeled demos without provider delivery.

## Bookings

1. From first-time intro open Availability. Change weekday hours; test slot overlap/invalid order, copy hours, time off and rules. Save and reload.
2. Change an item and leave. Test Stay, Discard and Save. Save must wait for server success before navigating.
3. Switch to Pricing, change both prices, save and reload. Zero, negative and fractional prices should be rejected.
4. Copy/Open the booking page URL. In a separate browser session, use /book/USERNAME to select an IST slot and submit a visitor request. The creator dashboard should receive it.
5. Open request details; decline with a reason, Undo, then accept. Reload to confirm persistence. Accepted time should be blocked from new public booking.
6. Preview the 10-minute and live notices from Kabir's more menu. Confirm Cancel all upcoming and reload.
7. Open other sidebar destinations; each should show brief preview text and a way back to Bookings.

## Responsive and keyboard

Check landing, account dialog, profile, website, availability, booking form, calls, request drawer and notices at 1440px and 390px. Check no horizontal overflow, visible focus, Escape dismissal, Tab/Shift+Tab flow and touch target usability. There is no supplied mobile Figma frame, so compare mobile behavior to the desktop flow and layout hierarchy.
