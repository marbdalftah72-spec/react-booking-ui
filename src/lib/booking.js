/**
 * Pure booking logic — no React, no DOM — so it can be unit-tested with
 * Node's built-in test runner (npm test) without any extra dependency.
 * All functions are original code by Ammar.
 */

/** Minutes since midnight for an "HH:MM" string, or NaN if malformed. */
export function toMinutes(time) {
  const m = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  if (!m) return NaN;
  const [h, min] = [Number(m[1]), Number(m[2])];
  return h <= 23 && min <= 59 ? h * 60 + min : NaN;
}

export function toHHMM(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Generate bookable start times between open and close (exclusive of a
 * start that would overrun closing), stepping by slotMinutes, skipping
 * an optional break window and any already-booked start times.
 */
export function generateSlots({ open = "09:00", close = "17:00", slotMinutes = 30,
                                breakStart = null, breakEnd = null, booked = [] } = {}) {
  const start = toMinutes(open), end = toMinutes(close);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start || slotMinutes <= 0) return [];
  const bS = breakStart ? toMinutes(breakStart) : null;
  const bE = breakEnd ? toMinutes(breakEnd) : null;
  const taken = new Set(booked);
  const slots = [];
  for (let t = start; t + slotMinutes <= end; t += slotMinutes) {
    if (bS !== null && bE !== null && t < bE && t + slotMinutes > bS) continue; // overlaps break
    const label = toHHMM(t);
    slots.push({ time: label, endTime: toHHMM(t + slotMinutes), available: !taken.has(label) });
  }
  return slots;
}

/** True when [aStart,aEnd) overlaps [bStart,bEnd). Touching edges do not overlap. */
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

/** Does a candidate booking clash with any existing booking for the same provider+date? */
export function hasConflict(candidate, existing) {
  return existing.some(b =>
    b.providerId === candidate.providerId && b.date === candidate.date &&
    b.status !== "cancelled" &&
    overlaps(candidate.time, candidate.endTime, b.time, b.endTime));
}

/** Validate the booking form. Returns { valid, errors: {field: message} }. */
export function validateBooking({ name, phone, date, time, providerId } = {}, today = new Date()) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = "Please enter your full name.";
  const digits = (phone ?? "").replace(/[^\d+]/g, "");
  if (!/^\+?\d{10,15}$/.test(digits)) errors.phone = "Enter a valid phone number (10-15 digits).";
  if (!providerId) errors.providerId = "Choose a provider.";
  if (!time || Number.isNaN(toMinutes(time))) errors.time = "Choose a time slot.";
  if (!date || Number.isNaN(Date.parse(date))) {
    errors.date = "Choose a date.";
  } else {
    const chosen = new Date(`${date}T00:00:00`);
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (chosen < startOfToday) errors.date = "Date cannot be in the past.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Create a booking record, or throw with a readable reason. */
export function createBooking(input, existing, id = `BK-${Date.now().toString(36).toUpperCase()}`) {
  const { valid, errors } = validateBooking(input);
  if (!valid) throw new Error(Object.values(errors).join(" "));
  const endTime = toHHMM(toMinutes(input.time) + (input.durationMinutes ?? 30));
  const booking = { id, ...input, name: input.name.trim(), endTime, status: "confirmed" };
  if (hasConflict(booking, existing)) throw new Error("That slot was just taken. Please pick another time.");
  return booking;
}

export function cancelBooking(bookings, id) {
  return bookings.map(b => (b.id === id ? { ...b, status: "cancelled" } : b));
}

/** Case-insensitive search over provider name / specialty / service. */
export function filterProviders(providers, query = "", specialty = "All") {
  const q = query.trim().toLowerCase();
  return providers.filter(p =>
    (specialty === "All" || p.specialty === specialty) &&
    (!q || [p.name, p.specialty, ...(p.services ?? [])].join(" ").toLowerCase().includes(q)));
}

/** Next `count` days as {iso, label, weekday}, starting today. */
export function nextDays(count = 7, from = new Date()) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { iso, weekday: d.toLocaleDateString("en-GB", { weekday: "short" }),
             label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) };
  });
}
