import { useId, useState } from 'react';

/* Text input that recommends matching words while you type. */
export function Suggest({ value, onChange, options, onPick, className = '', wrapStyle, ...rest }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const q = (value || '').trim().toLowerCase();
  const found = open && q
    ? [...options.filter(o => o.toLowerCase().startsWith(q)), ...options.filter(o => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q))].filter(o => o.toLowerCase() !== q).slice(0, 7)
    : [];
  const pick = o => { (onPick || onChange)(o); setOpen(false); setActive(-1); };
  const key = e => {
    if (e.key === 'ArrowDown' && found.length) { e.preventDefault(); setActive((active + 1) % found.length); }
    else if (e.key === 'ArrowUp' && found.length) { e.preventDefault(); setActive(active <= 0 ? found.length - 1 : active - 1); }
    else if (e.key === 'Enter' && found[active]) { e.preventDefault(); pick(found[active]); }
    else if (e.key === 'Escape') setOpen(false);
  };
  return (
    <span className="gp-suggest" style={wrapStyle}>
      <input {...rest} className={`input-field ${className}`} value={value || ''} autoComplete="off" role="combobox" aria-expanded={found.length > 0} aria-controls={id}
        onChange={e => { onChange(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={key} />
      {found.length > 0 && (
        <ul id={id} role="listbox">
          {found.map((o, i) => <li key={o} role="option" aria-selected={i === active} onMouseDown={e => { e.preventDefault(); pick(o); }}>🔍 {o}</li>)}
        </ul>
      )}
    </span>
  );
}

export function ChipInput({ items, onChange, options, placeholder, label }) {
  const [text, setText] = useState('');
  const add = value => {
    const v = value.trim();
    if (v && !items.some(s => s.toLowerCase() === v.toLowerCase())) onChange([...items, v]);
    setText('');
  };
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: items.length ? 12 : 0 }}>
        <Suggest value={text} onChange={setText} onPick={add} options={options} placeholder={placeholder} aria-label={label}
          onKeyUp={e => e.key === 'Enter' && text && add(text)} />
        <button type="button" className="btn-primary gp-btn" onClick={() => add(text)}>Add</button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {items.map(s => <button type="button" className="gp-chip" key={s} aria-label={`Remove ${s}`} onClick={() => onChange(items.filter(x => x !== s))}>{s} ✕</button>)}
      </div>
    </div>
  );
}
