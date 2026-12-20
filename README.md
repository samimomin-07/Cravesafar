# CraveSafar ☕🗺️

**Explore. Stamp. Get rewarded.**

CraveSafar puts Kurnool's cafes and popular restaurants on one fun, animated
retro pixel-tracker map. Every customer gets a digital stamp card in their
phone for each place. The owner stamps each visit at billing using the
customer's mobile number — **only when the bill is above the venue's minimum
(default ₹500)**. The 5th and 10th visits unlock rewards that the owner
chooses (10% off, free ice cream, free zafrani chai…). If a customer doesn't
visit for about a month, they get one gentle *"We are waiting for you"*
notification — maximum twice a month, no spam.

Launch city: **Kurnool**, with 13 launch-target venues including the
**NH-44 Food Trail** (Idee Fixe Kaffee Haus, OTG, Pista House). Venues are
labelled *launch target / onboarding in progress* until each owner gives
permission — we never claim a partnership that doesn't exist yet.

This is an installable **PWA** (website that behaves like an app): customers
and owners just open a link or scan a QR at the billing counter. No Play
Store needed for the pilot.

---

## Run it locally (demo mode — no account needed)

You need [Node.js](https://nodejs.org) 18+.

```bash
npm install
npm run dev
```

Open the printed URL (usually http://localhost:5173). With no `.env` file the
app runs in **DEMO MODE**: the 13 Kurnool venues are seeded, stamps save in
your browser (localStorage), and reward OTPs are shown on screen clearly
labelled as demo codes. Demo tip: mobile `9999999999` already has 4 stamps
at Foresta — add one stamp with a bill above ₹500 to unlock the 5th-visit
reward, then redeem it in the REWARDS tab.

Production build:

```bash
npm run build     # type-checks + builds into dist/
npm run preview   # preview the production build locally
```

## Connect the real backend (Supabase, free tier)

1. Create a free account at [supabase.com](https://supabase.com) and click
   **New project** (name it `cravesafar`, pick a strong database password,
   region: Mumbai / ap-south-1 is closest to Kurnool).
2. In your project, open **SQL Editor → New query**, paste the whole of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This
   creates all tables, security policies, anti-fraud functions, and seeds
   the 13 Kurnool venues with suggested rewards.
3. Enable phone login: **Authentication → Providers → Phone** → enable, and
   connect an SMS provider (MSG91 or Twilio). SMS OTPs are the one real
   running cost, so CraveSafar uses OTP only for login and reward redemption.
4. Copy your keys: **Settings → API** → copy the **Project URL** and the
   **anon public** key.
5. In this folder, copy `.env.example` to `.env` and fill in:

   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

6. Restart `npm run dev`. The badge now says **LIVE** instead of DEMO MODE.
   The anon key is safe in a web app — row-level security in the database
   decides what each signed-in user may actually do. Never put the
   `service_role` key in this app or in Git.

### Onboarding a cafe owner

1. The owner opens CraveSafar and signs in once with mobile OTP
   (this creates their profile row automatically).
2. In Supabase SQL Editor, find their profile id:
   `select id, mobile from public.profiles;`
3. Make them the venue owner and flip the venue to partner
   (exact SQL is at the bottom of `supabase/schema.sql`).
4. The owner sets their minimum bill and 5th/10th rewards in the
   PROFILE → Owner Settings screen. Staff accounts can be added with
   role `staff` (stamp-only).

## Deploy (Vercel)

1. Push this folder to GitHub.
2. On [vercel.com](https://vercel.com): **Add New → Project**, import the
   repo. Framework preset: **Vite**. Build command `npm run build`,
   output directory `dist`.
3. Add the two environment variables (`VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY`) in Vercel → Settings → Environment Variables.
4. Deploy. Share the link / print a QR code for billing counters. On a
   phone, "Add to Home Screen" installs CraveSafar like an app.

## Anti-fraud rules (enforced in the database, not just the screen)

- Only a venue's signed-in owner/staff can create stamps (`give_stamp` RPC).
- A stamp is given **only when the bill is above the venue's minimum**
  (default ₹500, owner-customisable — a small chai adda may choose ₹200).
- **One stamp per customer per venue per day** (unique database constraint).
- Reward redemption requires mobile **OTP verification**, and the database
  re-checks the stamp count before recording a redemption.
- Row-level security: customers see only their own stamps; owners see only
  their own venue's data. Every stamp/redemption is written to an audit log.
- Stamping is disabled until a venue's status is `partner` (owner agreed).

## Project structure

```
src/
  components/   MapScreen, StampsScreen, RewardsScreen, ProfileScreen,
                StampCard, Mascot (original pixel artwork)
  data/         venues.ts — the 13 Kurnool launch targets (demo seed)
  lib/          supabase.ts (client + mode detection)
                store.ts    (data layer: demo localStorage OR Supabase,
                             same UI either way)
  App.tsx       chunky tracker-device frame + bottom navigation
  styles.css    retro pixel/HUD interface
public/         PWA manifest, service worker, icons
supabase/       schema.sql — tables, RLS policies, RPCs, seed data
```

## Roadmap

- **Phase 1 (this code):** map, stamp cards, owner stamping with ₹500 rule,
  OTP rewards, owner settings, demo + live modes.
- **Phase 2:** push notifications (Firebase Cloud Messaging), the 30-day
  "we are waiting" job with a hard cap of 2/month, owner analytics.
- **Phase 3:** pass-by geofence alerts (opt-in, capped), offers, reviews,
  more cities. AI/ML layer: cafe recommendations from stamp history and
  churn prediction for regulars who are about to stop coming.

## Notes

- Ratings are shown only where verified (Foresta 4.9, Idee Fixe 4.8,
  OTG 4.6). Timings marked "to confirm with owner" are confirmed during
  onboarding — we don't invent facts about real businesses.
- The interface is inspired by retro tracker/HUD devices. The mascot and
  artwork are original; no licensed characters are used.
