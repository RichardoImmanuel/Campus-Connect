/** options: [{ value, label }], counts (opsional): { [value]: jumlah } */
export default function FilterChips({ options, value, onChange, counts, label }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          <span>{o.label}</span>
          {counts?.[o.value] !== undefined && <span className="chip-count">({counts[o.value]})</span>}
        </button>
      ))}
    </div>
  );
}
