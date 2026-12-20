export default function SlotGrid({ slots, selected, onSelect }) {
  if (!slots.length) return <p className="muted">No slots for this day.</p>;
  return (
    <div className="slot-grid" role="listbox" aria-label="Available time slots">
      {slots.map(s => (
        <button key={s.time} type="button" role="option" aria-selected={selected === s.time}
          disabled={!s.available}
          className={selected === s.time ? "slot selected" : "slot"}
          onClick={() => onSelect(s.time)}>
          {s.time}{!s.available && <span className="taken"> · booked</span>}
        </button>
      ))}
    </div>
  );
}
