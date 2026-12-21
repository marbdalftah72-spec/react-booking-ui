# React Booking UI

![React](https://img.shields.io/badge/React-19-61dafb) ![Vite](https://img.shields.io/badge/Vite-6-646cff) ![Node](https://img.shields.io/badge/Node-%E2%89%A518-339933) ![Tests](https://img.shields.io/badge/tests-9%20passing-brightgreen) ![License: MIT](https://img.shields.io/badge/License-MIT-green)

A complete, runnable **appointment-booking interface** built with React:
provider search and filtering, a 7-day date picker, a time-slot grid with
lunch-break and already-booked handling, a validated booking form, booking
confirmation with a reference code, and cancellation that frees the slot
again.

The interesting part is the split: **all booking logic lives in pure
functions** (`src/lib/booking.js`) with no React and no DOM, so the rules
that actually matter — slot generation, overlap/conflict detection, form
validation — are unit-tested with Node's built-in test runner, no extra
dependencies. React only renders state and forwards clicks.

Built by **Ammar Studio** — AI engineering student, Egypt.
[LinkedIn](https://www.linkedin.com/in/ammar-abdelfttah-4279b0325/) ·
[GitHub](https://github.com/marbdalftah72-spec)

Original application code by Ammar. No upstream code was copied; React is
used as a library. Demo data only — nothing is sent to a server.

## Features

- **Provider search & filter** — free-text search over name, specialty, and
  services, plus a specialty dropdown; provider cards show rating, services,
  and fee.
- **7-day date strip** — generated from today, ISO dates under the hood.
- **Time-slot grid** — 09:00–17:00 in 30-minute slots, lunch break
  13:00–14:00 removed, already-booked slots disabled and labelled.
- **Validated form** — per-field inline errors for name, phone
  (10–15 digits, optional `+`), date (not in the past), provider, and slot.
- **Double-booking protection** — `createBooking` re-checks overlap against
  existing bookings itself, so a stale UI can never double-book even if a
  button was wrongly enabled.
- **Cancellation frees the slot** — cancelled bookings are excluded from the
  conflict rule, and a test proves re-booking after cancellation works.
- **Accessible by default** — `listbox`/`option` roles on the slot grid,
  `aria-pressed` on provider/day pickers, labelled inputs, visible focus
  outlines, `role="status"` confirmation notice.

## Quick start

Requires Node ≥ 18 (for the built-in test runner and Vite 6).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # outputs dist/
npm run preview    # serve the production build locally
```

## Try the logic without a browser

The booking engine runs in plain Node — no install needed:

```bash
node examples/logic-demo.mjs
# or: npm run example
```

It searches providers, generates a day's slots (break + booked slot
included), shows validation errors, confirms a booking, proves the same
slot is rejected twice, then cancels and re-books it. Sample output:

```text
Providers offering cleaning: Dr. Sara Nabil

Dr. Sara Nabil — Mon 21 Dec (2026-12-21)
Slots: 09:00 09:30 10:00(booked) 10:30 11:00 11:30 12:00 12:30 14:00 14:30 15:00 15:30 16:00 16:30

Invalid form errors: {
  name: 'Please enter your full name.',
  phone: 'Enter a valid phone number (10-15 digits).',
  time: 'Choose a time slot.'
}

Confirmed: { id: 'BK-DEMO1', name: 'Example Patient', ..., time: '09:00', endTime: '09:30', status: 'confirmed' }
Double-booking rejected: That slot was just taken. Please pick another time.
After cancellation, re-booked: BK-DEMO3 confirmed 09:00–09:30
```

(Dates move with "tomorrow", so your run will show the next day.)

## Using the booking logic in your own code

```js
import { generateSlots, createBooking, cancelBooking } from "./src/lib/booking.js";

// Slots for a clinic open 09:00–17:00, 30-min appointments, lunch 13:00–14:00
const slots = generateSlots({
  open: "09:00", close: "17:00", slotMinutes: 30,
  breakStart: "13:00", breakEnd: "14:00",
  booked: ["10:00"],            // start times already taken
});
// → [{ time: "09:00", endTime: "09:30", available: true }, …,
//    { time: "10:00", endTime: "10:30", available: false }, …]

// Create a booking (throws with a readable message if invalid or taken)
let bookings = [];
const booking = createBooking(
  { name: "Example Patient", phone: "+201000000000",
    date: "2026-12-21", time: "09:00", providerId: "p1" },
  bookings,
);
bookings = [booking, ...bookings];

// Cancel — returns a new array, the slot becomes bookable again
bookings = cancelBooking(bookings, booking.id);
```

## Using the SlotGrid component

```jsx
import SlotGrid from "./src/components/SlotGrid.jsx";

<SlotGrid
  slots={slots}            // from generateSlots()
  selected={time}          // currently chosen "HH:MM" or ""
  onSelect={setTime}       // called with the chosen "HH:MM"
/>
```

Booked slots render disabled with a "· booked" label; the selected slot is
highlighted and exposed via `aria-selected`.

## API reference — `src/lib/booking.js`

| Function | What it does |
| --- | --- |
| `toMinutes("09:30")` | Minutes since midnight; `NaN` for malformed input |
| `toHHMM(570)` | Inverse of `toMinutes` → `"09:30"` |
| `generateSlots({open, close, slotMinutes, breakStart, breakEnd, booked})` | Bookable start times; skips slots overlapping the break, marks booked ones unavailable, never offers a start that would overrun closing |
| `overlaps(aStart, aEnd, bStart, bEnd)` | Half-open interval overlap — touching edges (09:00–09:30 vs 09:30–10:00) do **not** clash |
| `hasConflict(candidate, existing)` | True if the candidate clashes with a non-cancelled booking for the same provider and date |
| `validateBooking(input, today?)` | `{ valid, errors }` with per-field messages; `today` is injectable for tests |
| `createBooking(input, existing, id?)` | Validates, computes `endTime`, re-checks conflict, returns a `confirmed` booking or throws |
| `cancelBooking(bookings, id)` | New array with that booking marked `cancelled` (immutable update) |
| `filterProviders(providers, query, specialty)` | Case-insensitive search over name/specialty/services + specialty filter |
| `nextDays(count, from?)` | Next `count` days as `{ iso, weekday, label }`, starting today |

## Project structure

```text
react-booking-ui/
├── index.html                  # Vite entry page
├── vite.config.js              # React plugin only
├── package.json                # dev / build / preview / test / example
├── examples/
│   └── logic-demo.mjs          # runnable Node example (no install needed)
├── src/
│   ├── main.jsx                # React root
│   ├── App.jsx                 # page composition + state
│   ├── data.js                 # demo providers + specialties
│   ├── styles.css              # plain CSS, responsive, focus-visible
│   ├── lib/
│   │   └── booking.js          # ALL booking logic — pure, tested
│   └── components/
│       └── SlotGrid.jsx        # reusable accessible slot picker
└── tests/
    └── booking.test.js         # 9 tests, Node built-in runner
```

## Tests

```bash
npm test           # node --test — no extra dependencies
```

9 tests cover: time-helper round-trip and garbage rejection, slot
generation (hours, break, booked times, invalid config), overlap edge
cases, conflict scoping (same provider/date, cancelled excluded), form
validation (bad name/phone, past date, missing slot), booking
creation + double-booking rejection + cancel-frees-slot, provider search,
and the date strip across a month boundary.

## Design decisions

- **Logic first, UI second.** Every rule lives in pure functions, which is
  exactly why the whole engine is testable in Node without a browser,
  jsdom, or a mocking library.
- **Conflict check, not just disabled buttons.** The grid disables booked
  slots for UX, but `createBooking` independently re-checks overlap — the
  guard that matters is in the logic, not the rendering.
- **Validation lives with the logic.** `validateBooking` returns per-field
  errors the form renders inline; the same function guards `createBooking`,
  so the two can never drift apart.
- **Immutable updates.** `cancelBooking` returns a new array, matching
  React state conventions and making the "cancel frees the slot" rule easy
  to test.
- **Half-open intervals.** A 09:00–09:30 appointment and a 09:30–10:00 one
  coexist; back-to-back bookings are normal in clinics.

## Customising

- **Providers / fees / services:** edit `src/data.js` — specialties are
  derived automatically.
- **Hours, slot length, break:** change the `generateSlots(...)` call in
  `src/App.jsx` (e.g. `slotMinutes: 45`, different `open`/`close`).
- **Booking window:** `nextDays(7)` in `src/App.jsx` — pass any count.
- **Styling:** everything is in `src/styles.css`, plain CSS with a mobile
  breakpoint at 560px.

## Limitations (honest scope)

- **Demo only:** bookings live in React state for the session — no backend,
  no persistence, no real appointments are sent anywhere.
- **One schedule for all providers:** every provider shares the same hours
  and break; per-provider calendars would be the next step.
- **No time-zone handling:** times are local wall-clock `"HH:MM"` strings,
  which is right for a single-location clinic demo and wrong for
  multi-region booking.

## Attribution & license

Built using React, licensed under MIT.
React: https://github.com/react/react — see `NOTICE.txt`.
Vite and @vitejs/plugin-react (build tooling only) are also MIT-licensed.

This project's own code is released under the MIT License — see `LICENSE`.


---

## 🖼️ Project Snapshot

![React Booking UI cover](https://capsule-render.vercel.app/api?type=waving&color=0:0f2027,50:203a43,100:2c5364&height=160&section=header&text=React%20Booking%20UI&fontSize=38&fontColor=ffffff&animation=fadeIn)

![React Booking UI repository card](https://github-readme-stats.vercel.app/api/pin/?username=marbdalftah72-spec&repo=react-booking-ui&theme=tokyonight&hide_border=true)

[🌐 Portfolio](https://marbdalftah72-spec.github.io/portfolio/) · [💼 LinkedIn](https://www.linkedin.com/in/ammar-abdelfttah-4279b0325/) · [🐙 GitHub Profile](https://github.com/marbdalftah72-spec)
