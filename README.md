# Creators.app - Full-Stack Developer Assignment

A responsive creator onboarding and 1:1 booking management application, implemented from the supplied Figma Registration & Login and Bookings designs. The project includes a persistent backend, creator account sessions, a scheduling dashboard, and a public booking page.

## Live demo

| Resource | Link |
| --- | --- |
| Application | [Open live application](https://dakshn15-creators-booking-assignmen.vercel.app/) |
| Public booking page | [Book a call with Aanya](https://dakshn15-creators-booking-assignmen.vercel.app/book/aanya) |
| Design reference | [Assignment Figma](https://www.figma.com/design/YdyFaMZAga19l4V4gWkBpF/Assignment?node-id=0-1) |

**Evaluator demo account**

- Email: `aanya@example.com`
- Password: `Demo@1234`
- Mobile demo: `+91 98765 43210`
- Verification code: `123456` (simulated)

Sign in with the demo account to explore the populated booking dashboard. Alternatively, register with a new test email and complete onboarding to see the first-time setup flow. Use fictional details only; the evaluator account is shared.

## Features

- **Registration and login:** email lookup, password creation, server-validated login, password visibility, profile completion, image validation/cropping, username availability and suggestions, and website color/font customization.
- **Availability and pricing:** weekly time ranges, copy hours, unavailable date ranges, booking notice, breaks, advance window, unsaved-change confirmation and persistent video/voice prices.
- **Creator dashboard:** pending requests, request details, accept/decline with reason and optional note, undo, upcoming calls, cancellation, request history, and reminder/live-call preview states.
- **Public booking:** shareable `/book/[username]` page with available IST slots, creator-specific pricing, request submission and confirmation. The creator dashboard refreshes to receive new requests.
- **Backend:** accounts with scrypt password hashes and HTTP-only sessions; persistent libSQL/Turso booking state. Server-side validation rejects invalid dates, overlapping hours and conflicting accepts. Pending requests expire after 48 hours or two hours before the call, whichever comes first, when booking state is read or updated.
- **Responsive UI:** desktop layouts follow the supplied Figma frames, with responsive adaptations for smaller screens.

## Technology stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS and custom CSS, libSQL (local SQLite / hosted Turso), and Vercel. Fonts and the referenced Figma icons are served with the application.

## Run locally

**Requirements:** Node.js 22.18+ (Node.js 24 recommended) and npm.

```bash
git clone https://github.com/dakshn15/creators-booking-assignment.git
cd creators-booking-assignment
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local SQLite database is initialized automatically in `assignment.sqlite`, including the evaluator account. No external credentials are required for local development.

### Environment variables

Copy `.env.example` to `.env.local` only if you need a hosted database.

| Variable | Purpose |
| --- | --- |
| `TURSO_DATABASE_URL` | Hosted libSQL database URL; required on Vercel. Defaults to local SQLite during development. |
| `TURSO_AUTH_TOKEN` | Authentication token for the hosted Turso database. |

Keep actual environment files and credentials out of version control.

### Production build and tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:integration
npm start
```

The integration test starts the built application with a disposable local database, tests authentication, schedule/pricing persistence, concurrent booking submissions and conflicting decisions, then removes the test database. It never sends requests to the live deployment.

See [Testing guide](docs/TESTING.md) for manual evaluator scenarios.

## Project structure

```text
src/
  app/
    api/
      auth/route.ts                 # Registration, authentication, sessions
      bookings/route.ts             # Creator settings and request decisions
      bookings/public/route.ts      # Public availability and request submission
    book/[username]/                # Dynamic public booking page
    globals.css                    # Responsive design and component styles
    layout.tsx
    page.tsx                       # Landing page and authenticated app entry
  components/
    AuthFlow.tsx
    BookingsApp.tsx
    BookingPreview.tsx
    FigmaIcon.tsx
  lib/
    bookingRules.ts                # Shared scheduling types, rules and decisions
    bookingSeed.ts                 # Figma evaluator fixtures
    server/
      bookingStore.ts              # Booking persistence and concurrent update handling
      store.ts                     # Database initialization, accounts and sessions
public/figma/                      # Referenced Figma icons and image assets
tests/                             # Scheduling and local integration tests
docs/TESTING.md                    # Manual review scenarios
```

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET / POST | `/api/auth` | Current session, account lookup, registration, login and logout |
| GET / PUT | `/api/bookings` | Authenticated creator schedule, pricing and booking decisions |
| GET / POST | `/api/bookings/public` | Read public availability or submit a visitor booking request |

The database contains three tables: `accounts`, `sessions` and `booking_state`. Booking state is scoped to the authenticated account. Mutations use optimistic compare-and-swap updates to avoid losing concurrent requests or accepting overlapping calls.

## Deployment

The application is deployed on Vercel with a persistent Turso database. To deploy another instance, import this repository as a Next.js project and configure both Turso environment variables before building. Keep the production branch connected to Vercel for automatic redeployment.

## Assignment scope and demo limitations

- Real Google/Apple OAuth, SMS/email delivery, password reset delivery, payment processing/refunds, video conferencing and AI integrations are simulated or not connected. No payment is collected, and the UI identifies these demo states.
- The shared demo account contains example Figma requests and upcoming calls. New accounts start with their own empty booking history.
- The lo-fi landing page and creator-site preview intentionally retain the design's placeholder content. Pricing and mobile screens are responsive implementations where the Figma did not specify detailed frames.
- Dashboard sections outside registration and bookings are navigable previews. Real third-party integrations and commercial-grade authentication hardening are outside this assignment's scope.

## Developer

Daksh Nimavat - Full-Stack Developer

[GitHub](https://github.com/dakshn15)
