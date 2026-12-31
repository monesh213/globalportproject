import { useEffect, useRef, useState } from 'react';
import { AnimatedCard, Badge } from './shared.jsx';
import { api } from '../lib/api.js';
import { CANDIDATE_PLANS, RECRUITER_PLANS, activePlan, rupees } from '../lib/plans.js';

const METHODS = [['app', '📱 UPI apps'], ['upi', '🆔 UPI ID'], ['bank', '🏦 Net banking'], ['credit', '💳 Credit card'], ['debit', '💳 Debit card']];
const APPS = ['Google Pay', 'PhonePe', 'Navi Pay', 'BHIM'];
const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Indian Bank', 'Canara Bank', 'Kotak Mahindra Bank', 'Punjab National Bank', 'Bank of Baroda', 'Union Bank of India'];

const luhn = n => { let s = 0; [...n].reverse().forEach((c, i) => { let d = Number(c); if (i % 2) { d *= 2; if (d > 9) d -= 9; } s += d; }); return n.length >= 13 && s % 10 === 0; };
const expiryOk = v => { const m = v.match(/^(\d{2})\/(\d{2})$/); return m && +m[1] >= 1 && +m[1] <= 12 && new Date(2000 + +m[2], +m[1], 1) > new Date(); };

function Checkout({ plan, onPaid, onCancel }) {
  const [method, setMethod] = useState('app');
  const [app, setApp] = useState('');
  const [upi, setUpi] = useState('');
  const [bank, setBank] = useState('');
  const [cardNo, setCardNo] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [step, setStep] = useState('form');
  const [error, setError] = useState('');
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [plan.id]);

  const isCard = method === 'credit' || method === 'debit';
  const valid = {
    app: () => app || 'Choose a UPI app.',
    upi: () => /^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upi) || 'Enter a UPI ID like name@okaxis.',
    bank: () => bank || 'Choose your bank.',
    card: () => (!luhn(cardNo.number.replace(/\s/g, '')) ? 'Check the card number.' : !cardNo.name.trim() ? 'Enter the name on the card.' : !expiryOk(cardNo.expiry) ? 'Check the expiry date (MM/YY).' : /^\d{3,4}$/.test(cardNo.cvv) || 'Check the CVV.'),
  }[isCard ? 'card' : method];

  const review = e => {
    e.preventDefault();
    const ok = valid();
    if (typeof ok === 'string' && ok !== app && ok !== bank) return setError(ok);
    setError(''); setStep('confirm');
  };
  const pay = async () => {
    setStep('working');
    try {
      await new Promise(r => setTimeout(r, 900));
      const user = await api.checkout(plan.id, method);
      setCardNo({ number: '', name: '', expiry: '', cvv: '' });
      onPaid(user, plan);
    } catch (e) { setError(e.message); setStep('form'); }
  };
  const field = (k, clean) => e => { setCardNo({ ...cardNo, [k]: clean(e.target.value) }); setError(''); };
  const via = { app, upi, bank, credit: 'Credit card', debit: 'Debit card' }[method];
  const until = new Date(); until.setMonth(until.getMonth() + plan.months);

  return (
    <div ref={ref} className="gp-split" style={{ marginTop: 28, scrollMarginTop: 76 }}>
      <AnimatedCard>
        <div className="gp-head"><h3>🔐 Payment</h3><Badge color="amber">Test mode: no money is taken</Badge></div>
        {step === 'form' && (
          <form onSubmit={review} noValidate>
            <div className="gp-pills" role="group" aria-label="Payment method">
              {METHODS.map(([id, label]) => <button type="button" key={id} className="gp-pill" aria-pressed={method === id} onClick={() => { setMethod(id); setError(''); }}>{label}</button>)}
            </div>
            {method === 'app' && <div className="gp-pills">{APPS.map(a => <button type="button" key={a} className="gp-pill big" aria-pressed={app === a} onClick={() => { setApp(a); setError(''); }}>{a}</button>)}</div>}
            {method === 'upi' && <label className="gp-label">UPI ID<input className="input-field" value={upi} placeholder="name@okaxis" onChange={e => { setUpi(e.target.value.trim()); setError(''); }} /></label>}
            {method === 'bank' && <label className="gp-label">Bank<select className="input-field" value={bank} onChange={e => { setBank(e.target.value); setError(''); }}><option value="">Choose your bank</option>{BANKS.map(b => <option key={b}>{b}</option>)}</select></label>}
            {isCard && (
              <div style={{ display: 'grid', gap: 12 }}>
                <p className="gp-muted">Do not type a real card. Test card: 4111 1111 1111 1111, any future date, any CVV.</p>
                <label className="gp-label">Card number<input className="input-field" inputMode="numeric" value={cardNo.number} placeholder="4111 1111 1111 1111" onChange={field('number', v => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})(?=.)/g, '$1 '))} /></label>
                <label className="gp-label">Name on card<input className="input-field" value={cardNo.name} onChange={field('name', v => v)} /></label>
                <div className="gp-grid">
                  <label className="gp-label">Expiry<input className="input-field" inputMode="numeric" value={cardNo.expiry} placeholder="MM/YY" onChange={field('expiry', v => v.replace(/\D/g, '').slice(0, 4).replace(/(\d{2})(?=\d)/, '$1/'))} /></label>
                  <label className="gp-label">CVV<input className="input-field" type="password" inputMode="numeric" value={cardNo.cvv} onChange={field('cvv', v => v.replace(/\D/g, '').slice(0, 4))} /></label>
                </div>
              </div>
            )}
            {error && <p className="gp-error" role="alert">{error}</p>}
            <button type="submit" className="btn-primary gp-btn" style={{ width: '100%', padding: '14px 0', marginTop: 18 }}>Pay {rupees(plan.price)}</button>
            <button type="button" className="btn-ghost gp-btn" style={{ width: '100%', marginTop: 8 }} onClick={onCancel}>Cancel</button>
          </form>
        )}
        {step === 'confirm' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <p style={{ fontSize: 16, marginBottom: 6 }}>Paying <strong>{rupees(plan.price)}</strong> with <strong>{via}</strong></p>
            <p className="gp-muted" style={{ marginBottom: 18 }}>A real gateway would now open your app or bank to approve it.</p>
            <button type="button" className="btn-primary gp-btn" onClick={pay}>Approve test payment</button>{' '}
            <button type="button" className="btn-ghost gp-btn" onClick={() => setStep('form')}>Back</button>
          </div>
        )}
        {step === 'working' && <p className="gp-muted" role="status" style={{ textAlign: 'center', padding: 40 }}>⏳ Processing…</p>}
      </AnimatedCard>
      <AnimatedCard delay={100}>
        <div className="gp-head"><h3>🧾 Your subscription</h3></div>
        {[['Plan', plan.label], ['Billed', plan.period === 'year' ? 'Yearly' : 'Monthly'], ['Valid until', until.toLocaleDateString('en-IN')], ['Total today', rupees(plan.price)]].map(([k, v]) => (
          <div key={k} className="gp-row"><span className="gp-muted">{k}</span><strong>{v}</strong></div>
        ))}
        <p className="gp-muted" style={{ marginTop: 12 }}>No automatic renewal in test mode.</p>
      </AnimatedCard>
    </div>
  );
}

export function PricingPage({ user, onLogin, onPaid }) {
  const [chosen, setChosen] = useState(null);
  const [history, setHistory] = useState([]);
  const plans = user?.role === 'recruiter' ? RECRUITER_PLANS : CANDIDATE_PLANS;
  const active = activePlan(user?.sub);
  useEffect(() => {
    let live = true;
    if (user && user.role !== 'admin') api.myPayments().then(p => live && setHistory(p)).catch(() => {});
    return () => { live = false; };
  }, [user]);

  return (
    <section style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px' }}>
      <h2 className="fade-up" style={{ fontSize: 32, fontWeight: 800, marginBottom: 8, textAlign: 'center' }}>Choose Your Plan</h2>
      <p className="fade-up" style={{ color: '#64748b', textAlign: 'center', marginBottom: 32 }}>{user?.role === 'recruiter' ? 'Plans for recruiters' : 'Start free. Pay monthly or yearly when you want more.'}</p>
      <div className="gp-grid" style={{ gap: 20 }}>
        {plans.map((p, i) => {
          const on = user ? active.id === p.id : false;
          return (
            <AnimatedCard key={p.id} delay={i * 80} className="gp-tilt" style={on ? { border: `2px solid ${p.color}` } : undefined}>
              <div className="gp-head" style={{ marginBottom: 8 }}><span style={{ fontSize: 28 }}>{p.emoji}</span>{p.featured && <Badge color="purple">BEST VALUE</Badge>}</div>
              <h3 style={{ fontWeight: 800, fontSize: 22 }}>{p.label}</h3>
              <div style={{ fontSize: 28, fontWeight: 800, color: p.color, margin: '10px 0 18px' }}>{rupees(p.price)}<span style={{ fontSize: 13, color: '#64748b' }}> / {p.period}</span></div>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: 20 }}>
                {p.features.map(f => <li key={f} style={{ marginBottom: 9, fontSize: 13, color: '#94a3b8' }}><span style={{ color: p.color }}>✓</span> {f}</li>)}
              </ul>
              <button type="button" className={`gp-btn ${p.price ? 'btn-primary' : 'btn-ghost'}`} style={{ width: '100%' }} disabled={on || !p.price || user?.role === 'admin'}
                onClick={() => (user ? setChosen(p) : onLogin())}>
                {on ? '✓ Active plan' : !p.price ? 'Included' : user ? 'Subscribe' : 'Sign in to subscribe'}
              </button>
            </AnimatedCard>
          );
        })}
      </div>
      {chosen && <Checkout key={chosen.id} plan={chosen} onCancel={() => setChosen(null)} onPaid={(u, p) => { setChosen(null); onPaid(u, p); }} />}
      {history.length > 0 && (
        <AnimatedCard style={{ marginTop: 28 }}>
          <div className="gp-head"><h3>Payment history</h3></div>
          {history.map(h => <div key={h.id} className="gp-row"><span className="gp-muted">{h.plan} • {new Date(h.at).toLocaleDateString('en-IN')} • {h.id}</span><strong style={{ color: '#4ade80' }}>{rupees(h.amount)}</strong></div>)}
        </AnimatedCard>
      )}
    </section>
  );
}
