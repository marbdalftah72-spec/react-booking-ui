import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSlots, overlaps, hasConflict, validateBooking, createBooking,
         cancelBooking, filterProviders, nextDays, toMinutes, toHHMM } from "../src/lib/booking.js";

test("time helpers round-trip and reject garbage", () => {
  assert.equal(toMinutes("09:30"), 570);
  assert.equal(toHHMM(570), "09:30");
  assert.ok(Number.isNaN(toMinutes("25:00")));
  assert.ok(Number.isNaN(toMinutes("noon")));
});

test("slots respect opening hours, break, and booked times", () => {
  const slots = generateSlots({ open: "09:00", close: "12:00", slotMinutes: 30,
                                breakStart: "10:00", breakEnd: "10:30", booked: ["09:30"] });
  assert.deepEqual(slots.map(s => s.time), ["09:00", "09:30", "10:30", "11:00", "11:30"]);
  assert.equal(slots.find(s => s.time === "09:30").available, false);
  assert.equal(slots.find(s => s.time === "09:00").endTime, "09:30");
});

test("invalid slot configuration yields no slots", () => {
  assert.deepEqual(generateSlots({ open: "17:00", close: "09:00" }), []);
  assert.deepEqual(generateSlots({ slotMinutes: 0 }), []);
});

test("overlap: touching edges do not clash, real overlaps do", () => {
  assert.equal(overlaps("09:00", "09:30", "09:30", "10:00"), false);
  assert.equal(overlaps("09:00", "09:30", "09:15", "09:45"), true);
});

test("conflict only for same provider, same date, not cancelled", () => {
  const existing = [{ providerId: "p1", date: "2030-01-01", time: "09:00", endTime: "09:30", status: "confirmed" }];
  const cand = { providerId: "p1", date: "2030-01-01", time: "09:15", endTime: "09:45" };
  assert.equal(hasConflict(cand, existing), true);
  assert.equal(hasConflict({ ...cand, providerId: "p2" }, existing), false);
  assert.equal(hasConflict(cand, [{ ...existing[0], status: "cancelled" }]), false);
});

test("validation catches bad name, phone, past date, missing slot", () => {
  const r = validateBooking({ name: "A", phone: "123", date: "2000-01-01", time: "", providerId: "" },
                            new Date("2030-01-01T00:00:00"));
  assert.equal(r.valid, false);
  assert.deepEqual(Object.keys(r.errors).sort(), ["date", "name", "phone", "providerId", "time"]);
  const ok = validateBooking({ name: "Example Patient", phone: "+201000000000", date: "2030-01-02",
                               time: "09:00", providerId: "p1" }, new Date("2030-01-01T00:00:00"));
  assert.equal(ok.valid, true);
});

test("createBooking confirms, then rejects a double-booking; cancel frees the slot", () => {
  const input = { name: "  Example Patient ", phone: "01000000000", date: "2999-01-01", time: "09:00", providerId: "p1" };
  const b = createBooking(input, [], "BK-TEST1");
  assert.equal(b.status, "confirmed");
  assert.equal(b.endTime, "09:30");
  assert.equal(b.name, "Example Patient");
  assert.throws(() => createBooking(input, [b]), /just taken/);
  const after = cancelBooking([b], "BK-TEST1");
  assert.equal(after[0].status, "cancelled");
  assert.equal(createBooking(input, after, "BK-TEST2").status, "confirmed");
});

test("provider search filters by text and specialty", () => {
  const providers = [
    { name: "Dr. Sara", specialty: "Dentistry", services: ["Cleaning"] },
    { name: "Dr. Omar", specialty: "Dermatology", services: ["Laser"] },
  ];
  assert.equal(filterProviders(providers, "cleaning").length, 1);
  assert.equal(filterProviders(providers, "", "Dermatology")[0].name, "Dr. Omar");
  assert.equal(filterProviders(providers, "zzz").length, 0);
});

test("nextDays returns consecutive ISO dates starting today", () => {
  const days = nextDays(3, new Date(2030, 0, 30));
  assert.deepEqual(days.map(d => d.iso), ["2030-01-30", "2030-01-31", "2030-02-01"]);
});
