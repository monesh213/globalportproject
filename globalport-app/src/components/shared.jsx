import { card } from '../lib/cardStyle.js';

export function AnimatedCard({ children, style = {}, delay = 0, className = '', ...rest }) {
  return (
    <div
      {...rest}
      className={`fade-up card-hover ${className}`}
      style={{ ...card, ...style, animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function Badge({ children, color = 'blue' }) {
  const colors = {
    blue:   { bg: '#1e3a5f', text: '#60a5fa' },
    green:  { bg: '#14532d', text: '#4ade80' },
    purple: { bg: '#2e1065', text: '#a78bfa' },
    amber:  { bg: '#451a03', text: '#fbbf24' },
    red:    { bg: '#450a0a', text: '#f87171' },
    slate:  { bg: '#1e293b', text: '#94a3b8' },
  };
  const c = colors[color] || colors.blue;
  return (
    <span className="tag" style={{ background: c.bg, color: c.text }}>
      {children}
    </span>
  );
}



/* ─── Circular Score Ring ─── */
export function ScoreRing({ score, size = 100, color = '#6366f1' }) {
  const r = 42, circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
      <circle
        cx="50" cy="50" r={r} fill="none"
        stroke={color} strokeWidth="8"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 50 50)"
        className="score-ring"
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)' }}
      />
      <text x="50" y="54" textAnchor="middle" fill="#e2e8f0" fontSize="18" fontWeight="700">{score}</text>
    </svg>
  );
}

/* ─── Progress Bar ─── */
export function ProgressBar({ label, value, color = '#6366f1', delay = 0 }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ color: '#94a3b8', fontSize: 13 }}>{label}</span>
        <span style={{ color: '#e2e8f0', fontSize: 13, fontWeight: 600 }}>{value}%</span>
      </div>
      <div style={{ background: '#1e293b', borderRadius: 100, height: 6, overflow: 'hidden' }}>
        <div
          className="bar-grow"
          style={{
            height: '100%', borderRadius: 100,
            background: `linear-gradient(90deg, ${color}, ${color}cc)`,
            width: `${value}%`,
            animationDelay: `${delay}ms`,
          }}
        />
      </div>
    </div>
  );
}
