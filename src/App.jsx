import { useMemo, useState } from "react";
import { PROVIDERS, SPECIALTIES } from "./data.js";
import SlotGrid from "./components/SlotGrid.jsx";
import { generateSlots, validateBooking, createBooking, cancelBooking, filterProviders, nextDays } from "./lib/booking.js";

export default function App() {
  const days = useMemo(() => nextDays(7), []);
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All");
  const [providerId, setProviderId] = useState(PROVIDERS[0].id);
  const [date, setDate] = useState(days[0].iso);
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState([]);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

  const providers = filterProviders(PROVIDERS, query, specialty);
  const provider = PROVIDERS.find(p => p.id === providerId);
  const bookedTimes = bookings
    .filter(b => b.providerId === providerId && b.date === date && b.status !== "cancelled")
    .map(b => b.time);
  const slots = generateSlots({ open: "09:00", close: "17:00", slotMinutes: 30,
                                breakStart: "13:00", breakEnd: "14:00", booked: bookedTimes });

  function submit(e) {
    e.preventDefault();
    const input = { name, phone, date, time, providerId, durationMinutes: 30 };
    const check = validateBooking(input);
    setErrors(check.errors);
    if (!check.valid) { setNotice(""); return; }
    try {
      const booking = createBooking(input, bookings);
      setBookings(prev => [booking, ...prev]);
      setNotice(`Booked: ${provider.name} on ${date} at ${time}. Reference ${booking.id}.`);
      setTime("");
    } catch (err) { setNotice(err.message); }
  }

  return (
    <main className="page">
      <header>
        <h1>Book an appointment</h1>
        <p className="muted">Reusable booking UI components — original project by Ammar, built with React.</p>
      </header>

      <section aria-label="Find a provider">
        <div className="row">
          <input aria-label="Search providers" placeholder="Search name, specialty, or service…"
                 value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Specialty" value={specialty} onChange={e => setSpecialty(e.target.value)}>
            {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="cards">
          {providers.map(p => (
            <button key={p.id} type="button" onClick={() => { setProviderId(p.id); setTime(""); }}
              className={p.id === providerId ? "card selected" : "card"} aria-pressed={p.id === providerId}>
              <strong>{p.name}</strong>
              <span>{p.specialty} · ★ {p.rating.toFixed(1)}</span>
              <span>{p.services.join(" · ")}</span>
              <span>{p.fee} EGP / visit</span>
            </button>
          ))}
          {!providers.length && <p className="muted">No provider matches that search.</p>}
        </div>
      </section>

      <section aria-label="Pick a day and time">
        <h2>{provider?.name} — pick a day</h2>
        <div className="row wrap">
          {days.map(d => (
            <button key={d.iso} type="button" onClick={() => { setDate(d.iso); setTime(""); }}
              className={d.iso === date ? "chip selected" : "chip"} aria-pressed={d.iso === date}>
              {d.weekday}<br />{d.label}
            </button>
          ))}
        </div>
        <h3>Available times <span className="muted">(lunch break 13:00–14:00)</span></h3>
        <SlotGrid slots={slots} selected={time} onSelect={setTime} />
        {errors.time && <p className="error">{errors.time}</p>}
      </section>

      <form onSubmit={submit} noValidate aria-label="Your details">
        <h2>Your details</h2>
        <label>Full name
          <input value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
          {errors.name && <span className="error">{errors.name}</span>}
        </label>
        <label>Phone
          <input value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" />
          {errors.phone && <span className="error">{errors.phone}</span>}
        </label>
        <p className="summary">
          {provider?.name} · {date} · {time || "no time selected"} · {provider?.fee} EGP
        </p>
        <button className="primary" type="submit">Confirm booking</button>
        {notice && <p role="status" className="notice">{notice}</p>}
      </form>

      <section aria-label="My bookings">
        <h2>My bookings</h2>
        {!bookings.length && <p className="muted">Nothing booked yet in this demo session.</p>}
        <ul className="bookings">
          {bookings.map(b => (
            <li key={b.id}>
              <span>{b.id} — {PROVIDERS.find(p => p.id === b.providerId)?.name}, {b.date} {b.time}–{b.endTime} ({b.status})</span>
              {b.status === "confirmed" &&
                <button type="button" onClick={() => setBookings(prev => cancelBooking(prev, b.id))}>Cancel</button>}
            </li>
          ))}
        </ul>
      </section>
      <footer className="muted">Demo data only — no real appointments are sent anywhere. React is MIT-licensed; see NOTICE.txt.</footer>
    </main>
  );
}
