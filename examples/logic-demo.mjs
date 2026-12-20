/**
 * Runnable example for the booking logic — no React, no install needed:
 *
 *   node examples/logic-demo.mjs
 *
 * It exercises the same pure functions the UI uses: slot generation with a
 * lunch break, provider search, validation, booking, double-booking
 * rejection, and cancellation freeing the slot again.
 */
import {
  generateSlots, filterProviders, validateBooking,
  createBooking, cancelBooking, nextDays,
} from "../src/lib/booking.js";
import { PROVIDERS } from "../src/data.js";

// 1) Find a provider by free-text search (name / specialty / service).
const dentists = filterProviders(PROVIDERS, "cleaning");
console.log("Providers offering cleaning:", dentists.map(p => p.name).join(", "));
const provider = dentists[0];

// 2) Pick a day from the 7-day strip and list its slots (09:00–17:00,
//    30-minute slots, lunch break 13:00–14:00, 10:00 already booked).
const day = nextDays(7)[1]; // tomorrow
const slots = generateSlots({
  open: "09:00", close: "17:00", slotMinutes: 30,
  breakStart: "13:00", breakEnd: "14:00", booked: ["10:00"],
});
console.log(`\n${provider.name} — ${day.weekday} ${day.label} (${day.iso})`);
console.log("Slots:", slots.map(s => s.available ? s.time : `${s.time}(booked)`).join(" "));

// 3) Validate a form submission before booking (per-field errors).
const bad = validateBooking({ name: "A", phone: "123", date: day.iso, time: "", providerId: provider.id });
console.log("\nInvalid form errors:", bad.errors);

// 4) Create a real booking at the first available slot.
const time = slots.find(s => s.available).time;
const input = { name: "Example Patient", phone: "+201000000000", date: day.iso, time, providerId: provider.id };
const booking = createBooking(input, [], "BK-DEMO1");
console.log("\nConfirmed:", booking);

// 5) The same slot cannot be booked twice — createBooking re-checks
//    overlap itself, so a stale UI can never double-book.
try {
  createBooking(input, [booking], "BK-DEMO2");
  console.log("ERROR: double-booking was not rejected");
} catch (err) {
  console.log("Double-booking rejected:", err.message);
}

// 6) Cancelling frees the slot, and it can be booked again.
const afterCancel = cancelBooking([booking], "BK-DEMO1");
const rebooked = createBooking(input, afterCancel, "BK-DEMO3");
console.log("After cancellation, re-booked:", rebooked.id, rebooked.status, `${rebooked.time}–${rebooked.endTime}`);
