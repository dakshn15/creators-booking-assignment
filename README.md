# Creators.app — Login and Bookings Assignment

A responsive implementation of the login, onboarding, availability, pricing, and booking request flows in the supplied [Figma assignment](https://www.figma.com/design/TTsLKB9EDhOg9op3PF0T6v/Assignment--Copy-?node-id=0-1). Built with Next.js, React, TypeScript, and CSS.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. For production verification, run `npm run lint` and `npm run build`.

## Try the flows

- Existing account: `aanya@example.com` / `Demo@1234`. This opens the booking dashboard.
- New account: enter any unused valid email and a password with at least eight characters, a letter, number, and symbol. Complete the profile and website preview to reach the booking setup.
- Mobile sign-in: enter a phone number and use the demo verification code `123456`.
- Google and Apple buttons open the existing demo account.
- In Bookings, set weekly hours, copy hours, add unavailable days, adjust booking rules, set the two call prices, and save. Request cards support details, accept, and decline. Sidebar pages outside the assignment contain simple placeholder content.

## Demo scope

This is a frontend assignment with local browser storage. Sign-in, verification, social buttons, bookings, payments, and video-call states are simulations. There is no backend, real identity verification, payment processing, or call service. Use only test credentials and data. The sample booking prices are ₹1,500 for a 30-minute video call and ₹800 for a 15-minute voice call, as shown in Figma. The Pricing tab is a simple demo form because the supplied design shows its navigation but no detailed pricing screen.

Registration and booking changes are saved in local storage on the device. Clearing browser data resets the demo. A fresh browser can always use the seeded existing account above.

## Design and responsive work

Desktop layouts use the supplied Figma screens and PDF exports. The mobile layout is an adaptation because no mobile frames were supplied. Source PDFs, inspection crops, and browser screenshots are local review material and are excluded from the repository.
