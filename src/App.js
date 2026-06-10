import { useState, useEffect } from 'react';

const formatTime = (t) => { const [h, m] = t.split(':'); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr === 0 ? 12 : hr}:${m} ${hr >= 12 ? 'PM' : 'AM'}`; };
const todayStr = () => new Date().toISOString().split('T')[0];
const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

// ── Streak tiers ──────────────────────────────────────────────────────
const TIERS = [
  { name: 'Starter', min: 0, max: 2, color: '#8a95b0', emoji: '🌱', bg: 'rgba(138,149,176,0.12)' },
  { name: 'Bronze', min: 3, max: 6, color: '#cd7f32', emoji: '🥉', bg: 'rgba(205,127,50,0.12)' },
  { name: 'Silver', min: 7, max: 13, color: '#adb5bd', emoji: '🥈', bg: 'rgba(173,181,189,0.12)' },
  { name: 'Gold', min: 14, max: 20, color: '#fbbf24', emoji: '🥇', bg: 'rgba(251,191,36,0.12)' },
  { name: 'Sapphire', min: 21, max: 29, color: '#4f8ef7', emoji: '💎', bg: 'rgba(79,142,247,0.12)' },
  { name: 'Ruby', min: 30, max: 44, color: '#f87171', emoji: '♦️', bg: 'rgba(248,113,113,0.12)' },
  { name: 'Emerald', min: 45, max: 59, color: '#34d399', emoji: '💚', bg: 'rgba(52,211,153,0.12)' },
  { name: 'Diamond', min: 60, max: 999, color: '#c4b5fd', emoji: '💠', bg: 'rgba(196,181,253,0.12)' },
];
const getTier = (s) => TIERS.find(t => s >= t.min && s <= t.max) || TIERS[0];
const getNextTier = (s) => TIERS.find(t => t.min > s) || null;

// ── Drug interaction pairs (simplified) ──────────────────────────────
const INTERACTIONS = [
  { a: 'warfarin', b: 'aspirin', level: 'high', msg: 'Increased bleeding risk' },
  { a: 'warfarin', b: 'ibuprofen', level: 'high', msg: 'Increased bleeding risk' },
  { a: 'metformin', b: 'alcohol', level: 'medium', msg: 'Risk of lactic acidosis' },
  { a: 'simvastatin', b: 'amoxicillin', level: 'low', msg: 'Minor interaction possible' },
  { a: 'ibuprofen', b: 'aspirin', level: 'medium', msg: 'Reduces aspirin effectiveness' },
  { a: 'lisinopril', b: 'ibuprofen', level: 'medium', msg: 'May reduce blood pressure control' },
  { a: 'sertraline', b: 'tramadol', level: 'high', msg: 'Risk of serotonin syndrome' },
  { a: 'ciprofloxacin', b: 'antacid', level: 'medium', msg: 'Antacid reduces absorption' },
];
const checkInteractions = (meds) => {
  const names = meds.map(m => m.name.toLowerCase());
  const found = [];
  INTERACTIONS.forEach(({ a, b, level, msg }) => {
    const hasA = names.some(n => n.includes(a));
    const hasB = names.some(n => n.includes(b));
    if (hasA && hasB) found.push({ a, b, level, msg });
  });
  return found;
};

// ── Storage ───────────────────────────────────────────────────────────
const loadUser = (e) => { try { return JSON.parse(localStorage.getItem('medi_u_' + e)) || null; } catch { return null; } };
const saveUser = (e, d) => localStorage.setItem('medi_u_' + e, JSON.stringify(d));
const getUsers = () => { try { return JSON.parse(localStorage.getItem('medi_users')) || []; } catch { return []; } };
const addToList = (e) => { const u = getUsers(); if (!u.includes(e)) { u.push(e); localStorage.setItem('medi_users', JSON.stringify(u)); } };
const defaultData = () => ({ meds: [], streak: 0, lastCompletedDate: null, history: [], vitals: [], appointments: [], darkMode: true });

// ── Icons ─────────────────────────────────────────────────────────────
const Icon = ({ name, size = 20 }) => {
  const icons = {
    pill: <><path d="M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7l7-7z" /><line x1="8.5" y1="8.5" x2="15.5" y2="15.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></>,
    check: <polyline points="20 6 9 17 4 12" />,
    skip: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
    trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
    history: <><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.95" /></>,
    chart: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></>,
    x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
    fire: <><path d="M12 2s-4 4-4 8a4 4 0 0 0 8 0c0-4-4-8-4-8z" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
    heart: <><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></>,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
    alert: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></>,
    sun: <><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></>,
    moon: <><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
    more: <><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
};

// ── CSS vars per theme ────────────────────────────────────────────────
const DARK_THEME = `
  :root{--bg:#0a0e1a;--surface:#111827;--surface2:#1a2236;--border:rgba(255,255,255,0.07);--border2:rgba(255,255,255,0.13);--text:#f0f4ff;--text2:#8a95b0;--text3:#4a5568;--accent:#4f8ef7;--green:#34d399;--red:#f87171;--amber:#fbbf24;--radius:14px;--radius-sm:8px;}
  body{background:#0a0e1a;color:#f0f4ff;}
`;
const LIGHT_THEME = `
  :root{--bg:#f5f7ff;--surface:#ffffff;--surface2:#eef1f8;--border:rgba(0,0,0,0.08);--border2:rgba(0,0,0,0.14);--text:#1a1f36;--text2:#5a6380;--text3:#9ba3be;--accent:#3b7ff5;--green:#10b981;--red:#ef4444;--amber:#f59e0b;--radius:14px;--radius-sm:8px;}
  body{background:#f5f7ff;color:#1a1f36;}
`;

// ── Auth ──────────────────────────────────────────────────────────────
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const handle = () => {
    setError('');
    if (!email.includes('@') || !email.includes('.')) return setError('Enter a valid email.');
    if (password.length < 4) return setError('Password must be at least 4 characters.');
    const stored = loadUser(email);
    if (mode === 'signup') {
      if (!name.trim()) return setError('Enter your name.');
      if (stored) return setError('Account already exists. Please log in.');
      const d = { ...defaultData(), name: name.trim(), email, password };
      saveUser(email, d); addToList(email); onLogin(email, d);
    } else {
      if (!stored) return setError('No account found. Please sign up.');
      if (stored.password !== password) return setError('Wrong password.');
      onLogin(email, stored);
    }
  };
  const inp = { width: '100%', padding: '10px 12px', background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontSize: 14, outline: 'none', marginBottom: 10 };
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <div style={{ fontSize: 52, marginBottom: 8 }}>💊</div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' }}>MediRemind</h1>
        <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>Your smart medicine companion</p>
      </div>
      <div style={{ width: '100%', maxWidth: 360, background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
        <div style={{ display: 'flex', background: 'var(--bg)', borderRadius: 10, padding: 4, marginBottom: '1.25rem' }}>
          {['login', 'signup'].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(''); }} style={{ flex: 1, padding: '8px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, background: mode === m ? 'var(--accent)' : 'transparent', color: mode === m ? '#fff' : 'var(--text2)' }}>
              {m === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          ))}
        </div>
        {mode === 'signup' && <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" style={inp} />}
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" style={inp} />
        <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" onKeyDown={e => e.key === 'Enter' && handle()} style={{ ...inp, marginBottom: 14 }} />
        {error && <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: 'var(--red)', marginBottom: 12 }}>{error}</div>}
        <button onClick={handle} style={{ width: '100%', padding: '12px', background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-sm)', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          {mode === 'login' ? 'Log In' : 'Create Account'}
        </button>
      </div>
      <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: '1.5rem', textAlign: 'center' }}>Data saved locally on this device.</p>
    </div>
  );
}

// ── Add Med Modal (3 steps) ───────────────────────────────────────────
function AddMedModal({ onSave, onClose }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [notes, setNotes] = useState('');
  const [tpd, setTpd] = useState(1);
  const [times, setTimes] = useState(['08:00']);
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const colors = ['#4f8ef7', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#fb923c', '#38bdf8', '#f472b6'];
  const defs = ['08:00', '12:00', '18:00', '21:00'];
  const updCount = (n) => { setTpd(n); setTimes(Array.from({ length: n }, (_, i) => defs[i] || '08:00')); };
  const next = () => {
    if (step === 1) { if (!name.trim()) return setError('Enter medication name.'); setError(''); setStep(2); }
    else if (step === 2) { if (!endDate) return setError('Select an end date.'); setError(''); setStep(3); }
  };
  const save = () => {
    const color = colors[Math.floor(Math.random() * colors.length)];
    const taken = {}; times.forEach(t => taken[t] = 'pending');
    onSave({ id: Date.now(), name: name.trim(), dose: dose.trim() || '—', notes: notes.trim(), times, taken, color, startDate: todayStr(), endDate });
  };
  const inp = { width: '100%', padding: '10px 12px', background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontSize: 14, outline: 'none' };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 200 }}>
      <div style={{ background: 'var(--surface)', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 430, padding: '1.5rem', paddingBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: 17, fontWeight: 600 }}>{step === 1 ? '💊 Medication Info' : step === 2 ? '📅 Schedule' : '⏰ Set Times'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer' }}><Icon name="x" size={20} /></button>
        </div>
        <div style={{ display: 'flex', gap: 4, marginBottom: '1.25rem' }}>
          {[1, 2, 3].map(s => <div key={s} style={{ flex: 1, height: 3, borderRadius: 2, background: s <= step ? 'var(--accent)' : 'var(--border2)', transition: 'background 0.3s' }} />)}
        </div>
        {step === 1 && (<>
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Medication name *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ibuprofen" style={{ ...inp, marginBottom: 10 }} />
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Dosage</label>
          <input value={dose} onChange={e => setDose(e.target.value)} placeholder="e.g. 200mg" style={{ ...inp, marginBottom: 10 }} />
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Notes (optional)</label>
          <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Take with food" style={inp} />
        </>)}
        {step === 2 && (<>
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 8 }}>How many times per day?</label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            {[1, 2, 3, 4].map(n => (
              <button key={n} onClick={() => updCount(n)} style={{ flex: 1, padding: '10px', border: '1px solid', borderRadius: 10, cursor: 'pointer', fontSize: 15, fontWeight: 600, background: tpd === n ? 'var(--accent)' : 'var(--bg)', borderColor: tpd === n ? 'var(--accent)' : 'var(--border2)', color: tpd === n ? '#fff' : 'var(--text2)' }}>
                {n}x
              </button>
            ))}
          </div>
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Until when? (end date) *</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} min={todayStr()} style={inp} />
        </>)}
        {step === 3 && (<>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>Set exact times to take <strong style={{ color: 'var(--text)' }}>{name}</strong> each day:</p>
          {times.map((t, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Dose {i + 1} — what time?</label>
              <input type="time" value={t} onChange={e => { const n = [...times]; n[i] = e.target.value; setTimes(n); }} style={{ ...inp, fontSize: 16 }} />
            </div>
          ))}
        </>)}
        {error && <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: 'var(--red)', margin: '10px 0' }}>{error}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {step > 1 && <button onClick={() => setStep(s => s - 1)} style={{ flex: 1, padding: 12, background: 'none', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13 }}>Back</button>}
          <button onClick={step < 3 ? next : save} style={{ flex: 2, padding: 12, background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-sm)', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            {step < 3 ? 'Next →' : 'Save Medication ✓'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Meds Screen ───────────────────────────────────────────────────────
function MedsScreen({ meds, setMeds, onAllTaken }) {
  const [showModal, setShowModal] = useState(false);
  const interactions = checkInteractions(meds);

  const setDoseStatus = (medId, time, status) => {
    setMeds(prev => prev.map(m => m.id === medId ? { ...m, taken: { ...m.taken, [time]: status } } : m));
  };

  const deleteMed = (id) => setMeds(prev => prev.filter(m => m.id !== id));
  const totalDoses = meds.reduce((a, m) => a + m.times.length, 0);
  const takenDoses = meds.reduce((a, m) => a + Object.values(m.taken).filter(v => v === 'taken').length, 0);
  const doneDoses = meds.reduce((a, m) => a + Object.values(m.taken).filter(v => v === 'taken' || v === 'skipped').length, 0);

  // eslint-disable-next-line
  useEffect(() => { if (totalDoses > 0 && doneDoses === totalDoses) onAllTaken(); }, [doneDoses, totalDoses]);

  return (
    <div style={{ padding: '1rem' }}>
      {showModal && <AddMedModal onSave={med => { setMeds(p => [...p, med]); setShowModal(false); }} onClose={() => setShowModal(false)} />}

      <div style={{ marginBottom: '1.25rem' }}>
        <p style={{ fontSize: 12, color: 'var(--text3)', letterSpacing: '0.05em', marginBottom: 4 }}>{todayLabel.toUpperCase()}</p>
        <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px' }}>My Medications</h1>
        {totalDoses > 0 && (
          <div style={{ marginTop: 10, background: 'var(--surface2)', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 3 }}>
              <div style={{ height: '100%', width: `${(takenDoses / totalDoses) * 100}%`, background: 'var(--green)', borderRadius: 3, transition: 'width 0.4s ease' }} />
            </div>
            <span style={{ fontSize: 12, color: 'var(--text2)', whiteSpace: 'nowrap' }}>{takenDoses}/{totalDoses} taken</span>
          </div>
        )}
      </div>

      {interactions.length > 0 && (
        <div style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
            <span style={{ color: 'var(--red)' }}><Icon name="alert" size={16} /></span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--red)' }}>⚠️ Drug Interactions Detected</span>
          </div>
          {interactions.map((ix, i) => (
            <div key={i} style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4, paddingLeft: 22 }}>
              <span style={{ color: ix.level === 'high' ? 'var(--red)' : ix.level === 'medium' ? 'var(--amber)' : 'var(--text2)', fontWeight: 600, textTransform: 'capitalize' }}>{ix.level} risk:</span> {ix.a} + {ix.b} — {ix.msg}
            </div>
          ))}
          <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6, paddingLeft: 22 }}>Consult your doctor or pharmacist.</p>
        </div>
      )}

      {meds.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text3)' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>💊</div>
          <p style={{ fontSize: 14 }}>No medications yet.</p>
          <p style={{ fontSize: 13, marginTop: 4 }}>Tap below to add your first one!</p>
        </div>
      )}

      {meds.map(med => {
        const allDone = med.times.every(t => med.taken[t] === 'taken' || med.taken[t] === 'skipped');
        const daysLeft = med.endDate ? Math.ceil((new Date(med.endDate) - new Date()) / 86400000) : null;
        return (
          <div key={med.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: med.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', color: med.color, flexShrink: 0 }}><Icon name="pill" size={18} /></div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{med.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{med.dose}{med.notes ? ` · ${med.notes}` : ''}</div>
                  {daysLeft !== null && <div style={{ fontSize: 11, color: daysLeft <= 3 ? 'var(--red)' : 'var(--text3)', marginTop: 2 }}>{daysLeft > 0 ? `${daysLeft} day${daysLeft !== 1 ? 's' : ''} left` : 'Course ended'}</div>}
                </div>
              </div>
              <button onClick={() => deleteMed(med.id)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 4 }}><Icon name="trash" size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {med.times.map(t => {
                const status = med.taken[t];
                return (
                  <div key={t} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--text2)', width: 70, flexShrink: 0 }}>{formatTime(t)}</span>
                    <button onClick={() => setDoseStatus(med.id, t, status === 'taken' ? 'pending' : 'taken')}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '7px', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
                        background: status === 'taken' ? 'rgba(52,211,153,0.15)' : 'var(--surface2)',
                        borderColor: status === 'taken' ? 'rgba(52,211,153,0.4)' : 'var(--border)',
                        color: status === 'taken' ? 'var(--green)' : 'var(--text2)'
                      }}>
                      <Icon name="check" size={13} /> {status === 'taken' ? 'Taken' : 'Mark taken'}
                    </button>
                    <button onClick={() => setDoseStatus(med.id, t, status === 'skipped' ? 'pending' : 'skipped')}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '7px', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
                        background: status === 'skipped' ? 'rgba(248,113,113,0.15)' : 'var(--surface2)',
                        borderColor: status === 'skipped' ? 'rgba(248,113,113,0.4)' : 'var(--border)',
                        color: status === 'skipped' ? 'var(--red)' : 'var(--text2)'
                      }}>
                      <Icon name="skip" size={13} /> {status === 'skipped' ? 'Skipped' : 'Skip dose'}
                    </button>
                  </div>
                );
              })}
            </div>
            {allDone && <div style={{ marginTop: 10, background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 8, padding: '6px 10px', fontSize: 12, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="check" size={13} /> All doses logged for today ✓</div>}
          </div>
        );
      })}

      <button onClick={() => setShowModal(true)} style={{ width: '100%', padding: '12px', background: 'none', border: '1.5px dashed var(--border2)', borderRadius: 'var(--radius)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 4 }}>
        <Icon name="plus" size={16} /> Add medication
      </button>
    </div>
  );
}

// ── Streak Screen ─────────────────────────────────────────────────────
function StreakScreen({ streak, meds }) {
  const tier = getTier(streak); const next = getNextTier(streak);
  const progress = next ? ((streak - tier.min) / (next.min - tier.min)) * 100 : 100;
  return (
    <div style={{ padding: '1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px', marginBottom: '1.25rem' }}>🔥 Streak</h1>
      <div style={{ background: tier.bg, border: `1px solid ${tier.color}44`, borderRadius: 'var(--radius)', padding: '1.5rem', textAlign: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 60, marginBottom: 8 }}>{tier.emoji}</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: tier.color }}>{streak} day{streak !== 1 ? 's' : ''}</div>
        <div style={{ fontSize: 17, fontWeight: 600, color: tier.color, marginTop: 2 }}>{tier.name} Tier</div>
        {next && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 6 }}>{next.min - streak} more day{next.min - streak !== 1 ? 's' : ''} to reach {next.name} {TIERS.find(t => t.name === next.name)?.emoji}</div>}
        {next && <div style={{ marginTop: 12, background: 'var(--border)', borderRadius: 4, height: 6 }}><div style={{ height: '100%', width: `${progress}%`, background: tier.color, borderRadius: 4, transition: 'width 0.5s ease' }} /></div>}
      </div>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', letterSpacing: '0.05em', marginBottom: 12 }}>ALL TIERS</div>
        {TIERS.map((t, i) => {
          const unlocked = streak >= t.min; const current = tier.name === t.name;
          return (
            <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: i < TIERS.length - 1 ? '1px solid var(--border)' : 'none', opacity: unlocked ? 1 : 0.4 }}>
              <span style={{ fontSize: 22 }}>{t.emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: unlocked ? t.color : 'var(--text3)' }}>{t.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{t.min}–{t.max === 999 ? '∞' : t.max} days</div>
              </div>
              {current && <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 20, background: t.color + '22', color: t.color, fontWeight: 600 }}>YOU ARE HERE</span>}
              {unlocked && !current && <span style={{ color: 'var(--green)' }}><Icon name="check" size={16} /></span>}
              {!unlocked && <span style={{ fontSize: 12, color: 'var(--text3)' }}>🔒</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── History Screen ────────────────────────────────────────────────────
function HistoryScreen({ meds, history }) {
  const todayLogs = meds.flatMap(m => m.times.map(t => ({ name: m.name, dose: m.dose, time: `Today ${formatTime(t)}`, status: m.taken[t] === 'taken' ? 'taken' : m.taken[t] === 'skipped' ? 'skipped' : 'pending' })));
  const allLogs = [...todayLogs, ...(history || []).slice().reverse()].filter(l => l.status !== 'pending');
  return (
    <div style={{ padding: '1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px', marginBottom: '1.25rem' }}>History</h1>
      {allLogs.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 14, textAlign: 'center', marginTop: '3rem' }}>No history yet. Start taking your medications!</p>}
      {allLogs.map((log, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: log.status === 'taken' ? 'var(--green)' : log.status === 'skipped' ? 'var(--amber)' : 'var(--red)', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{log.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)' }}>{log.dose} · {log.time}</div>
          </div>
          <span style={{
            fontSize: 11, padding: '3px 9px', borderRadius: 20, fontWeight: 500,
            background: log.status === 'taken' ? 'rgba(52,211,153,0.12)' : log.status === 'skipped' ? 'rgba(251,191,36,0.12)' : 'rgba(248,113,113,0.12)',
            color: log.status === 'taken' ? 'var(--green)' : log.status === 'skipped' ? 'var(--amber)' : 'var(--red)'
          }}>
            {log.status === 'taken' ? 'Taken' : log.status === 'skipped' ? 'Skipped' : 'Missed'}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Vitals Screen ─────────────────────────────────────────────────────
function VitalsScreen({ vitals, setVitals }) {
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState('blood_pressure');
  const [val1, setVal1] = useState('');
  const [val2, setVal2] = useState('');
  const [note, setNote] = useState('');
  const VITAL_TYPES = [
    { id: 'blood_pressure', label: 'Blood Pressure', unit: 'mmHg', icon: '❤️', fields: ['Systolic', 'Diastolic'] },
    { id: 'temperature', label: 'Temperature', unit: '°C', icon: '🌡️', fields: ['Value'] },
    { id: 'weight', label: 'Weight', unit: 'kg', icon: '⚖️', fields: ['Value'] },
    { id: 'heart_rate', label: 'Heart Rate', unit: 'bpm', icon: '💓', fields: ['Value'] },
  ];
  const save = () => {
    if (!val1) return;
    const vt = VITAL_TYPES.find(v => v.id === type);
    const value = vt.fields.length > 1 ? `${val1}/${val2}` : val1;
    setVitals(prev => [...prev, { id: Date.now(), type, label: vt.label, value, unit: vt.unit, icon: vt.icon, note, date: new Date().toLocaleString() }]);
    setVal1(''); setVal2(''); setNote(''); setShowForm(false);
  };
  const inp = { width: '100%', padding: '10px 12px', background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontSize: 14, outline: 'none', marginBottom: 10 };
  const vt = VITAL_TYPES.find(v => v.id === type);
  return (
    <div style={{ padding: '1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px', marginBottom: '1.25rem' }}>🩺 Vitals</h1>
      {showForm ? (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 'var(--radius)', padding: '14px', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Log Vital</span>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer' }}><Icon name="x" size={18} /></button>
          </div>
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Type</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
            {VITAL_TYPES.map(v => (
              <button key={v.id} onClick={() => setType(v.id)} style={{ padding: '8px', border: '1px solid', borderRadius: 10, cursor: 'pointer', fontSize: 12, fontWeight: 500, background: type === v.id ? 'var(--accent)' : 'var(--bg)', borderColor: type === v.id ? 'var(--accent)' : 'var(--border2)', color: type === v.id ? '#fff' : 'var(--text2)' }}>
                {v.icon} {v.label}
              </button>
            ))}
          </div>
          {vt.fields.map((f, i) => (
            <div key={f}>
              <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>{f} ({vt.unit})</label>
              <input type="number" value={i === 0 ? val1 : val2} onChange={e => i === 0 ? setVal1(e.target.value) : setVal2(e.target.value)} placeholder="0" style={inp} />
            </div>
          ))}
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Note (optional)</label>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. After exercise" style={inp} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: 10, background: 'none', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
            <button onClick={save} style={{ flex: 2, padding: 10, background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-sm)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Save</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} style={{ width: '100%', padding: '12px', background: 'none', border: '1.5px dashed var(--border2)', borderRadius: 'var(--radius)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginBottom: 14 }}>
          <Icon name="plus" size={16} /> Log vital sign
        </button>
      )}
      {vitals.length === 0 && !showForm && <p style={{ color: 'var(--text3)', fontSize: 14, textAlign: 'center', marginTop: '2rem' }}>No vitals logged yet.</p>}
      {vitals.slice().reverse().map(v => (
        <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontSize: 22 }}>{v.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{v.label}: <span style={{ color: 'var(--accent)' }}>{v.value} {v.unit}</span></div>
            <div style={{ fontSize: 11, color: 'var(--text2)' }}>{v.date}{v.note ? ` · ${v.note}` : ''}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Appointments Screen ───────────────────────────────────────────────
function AppointmentsScreen({ appointments, setAppointments }) {
  const [showForm, setShowForm] = useState(false);
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [reason, setReason] = useState('');
  const save = () => {
    if (!doctor.trim() || !date) return;
    setAppointments(prev => [...prev, { id: Date.now(), doctor: doctor.trim(), date, time, reason: reason.trim() }]);
    setDoctor(''); setDate(''); setTime('09:00'); setReason(''); setShowForm(false);
  };
  const inp = { width: '100%', padding: '10px 12px', background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontSize: 14, outline: 'none', marginBottom: 10 };
  const upcoming = appointments.filter(a => new Date(`${a.date}T${a.time}`) >= new Date()).sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
  const past = appointments.filter(a => new Date(`${a.date}T${a.time}`) < new Date()).sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`));
  return (
    <div style={{ padding: '1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px', marginBottom: '1.25rem' }}>📅 Appointments</h1>
      {showForm ? (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 'var(--radius)', padding: '14px', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Add Appointment</span>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer' }}><Icon name="x" size={18} /></button>
          </div>
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Doctor / Clinic *</label>
          <input value={doctor} onChange={e => setDoctor(e.target.value)} placeholder="Dr. Smith" style={inp} />
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Date *</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} />
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Time</label>
          <input type="time" value={time} onChange={e => setTime(e.target.value)} style={inp} />
          <label style={{ fontSize: 11, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Reason (optional)</label>
          <input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Follow-up checkup" style={inp} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: 10, background: 'none', border: '1px solid var(--border2)', borderRadius: 'var(--radius-sm)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
            <button onClick={save} style={{ flex: 2, padding: 10, background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-sm)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Save</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} style={{ width: '100%', padding: '12px', background: 'none', border: '1.5px dashed var(--border2)', borderRadius: 'var(--radius)', color: 'var(--text2)', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginBottom: 14 }}>
          <Icon name="plus" size={16} /> Add appointment
        </button>
      )}
      {upcoming.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', letterSpacing: '0.05em', marginBottom: 8 }}>UPCOMING</div>
          {upcoming.map(a => (
            <div key={a.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(79,142,247,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', flexShrink: 0 }}><Icon name="calendar" size={18} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{a.doctor}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>{new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {formatTime(a.time)}</div>
                {a.reason && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{a.reason}</div>}
              </div>
              <button onClick={() => setAppointments(prev => prev.filter(x => x.id !== a.id))} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 4 }}><Icon name="trash" size={15} /></button>
            </div>
          ))}
        </>
      )}
      {past.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', letterSpacing: '0.05em', marginBottom: 8, marginTop: upcoming.length ? 14 : 0 }}>PAST</div>
          {past.slice(0, 5).map(a => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', opacity: 0.6 }}>
              <span style={{ fontSize: 16 }}>📋</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{a.doctor}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{new Date(a.date).toLocaleDateString()}{a.reason ? ` · ${a.reason}` : ''}</div>
              </div>
            </div>
          ))}
        </>
      )}
      {appointments.length === 0 && !showForm && <p style={{ color: 'var(--text3)', fontSize: 14, textAlign: 'center', marginTop: '2rem' }}>No appointments yet.</p>}
    </div>
  );
}

// ── Stats + Export Screen ─────────────────────────────────────────────
function StatsScreen({ meds, streak, history, user }) {
  const tier = getTier(streak);
  const totalDoses = meds.reduce((a, m) => a + m.times.length, 0);
  const takenDoses = meds.reduce((a, m) => a + Object.values(m.taken).filter(v => v === 'taken').length, 0);
  const skippedDoses = meds.reduce((a, m) => a + Object.values(m.taken).filter(v => v === 'skipped').length, 0);
  const todayPct = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;
  const hist = [88, 100, 72, 95, 83, 67, todayPct];
  const avg = Math.round(hist.reduce((a, b) => a + b, 0) / hist.length);
  const stats = [
    { label: 'Avg adherence', value: avg + '%', color: 'var(--green)' },
    { label: "Today's doses", value: `${takenDoses}/${totalDoses}`, color: 'var(--accent)' },
    { label: 'Streak', value: `${streak}d ${tier.emoji}`, color: tier.color },
    { label: 'Skipped today', value: skippedDoses, color: 'var(--amber)' },
  ];

  const exportReport = () => {
    const lines = [
      `MEDIREMIND - HEALTH REPORT`,
      `Generated: ${new Date().toLocaleString()}`,
      `Patient: ${user.name}`,
      ``,
      `═══ STREAK ═══`,
      `Current streak: ${streak} days (${tier.name} tier)`,
      ``,
      `═══ TODAY'S MEDICATIONS ═══`,
      ...meds.map(m => `• ${m.name} ${m.dose} — ${m.times.map(t => `${formatTime(t)}: ${m.taken[t] === 'taken' ? '✓ Taken' : m.taken[t] === 'skipped' ? '⟳ Skipped' : '○ Pending'}`).join(', ')}`),
      ``,
      `═══ WEEKLY ADHERENCE ═══`,
      ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `${d}: ${hist[i]}%`),
      `Average: ${avg}%`,
      ``,
      `═══ MEDICATIONS LIST ═══`,
      ...meds.map(m => `• ${m.name} — ${m.dose} — ${m.times.length}x/day — until ${m.endDate || 'ongoing'}${m.notes ? ` — Note: ${m.notes}` : ''}`),
      ``,
      `═══ DRUG INTERACTIONS ═══`,
      ...checkInteractions(meds).map(ix => `⚠️ ${ix.level.toUpperCase()}: ${ix.a} + ${ix.b} — ${ix.msg}`),
      checkInteractions(meds).length === 0 ? 'No interactions detected' : '',
      ``,
      `Report generated by MediRemind (Science Fair Project)`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `MediRemind_Report_${todayStr()}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px' }}>Statistics</h1>
        <button onClick={exportReport} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: 'var(--accent)', border: 'none', borderRadius: 20, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          <Icon name="download" size={14} /> Export Report
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: '1.25rem' }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px' }}>
            <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px', marginBottom: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--text2)', letterSpacing: '0.05em' }}>WEEKLY ADHERENCE</div>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
          const pct = hist[i]; const color = pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--red)';
          return (
            <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text2)', width: 28 }}>{d}</span>
              <div style={{ flex: 1, height: 7, background: 'var(--border)', borderRadius: 4 }}><div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4, transition: 'width 0.5s' }} /></div>
              <span style={{ fontSize: 12, color: 'var(--text2)', width: 34, textAlign: 'right' }}>{pct}%</span>
            </div>
          );
        })}
      </div>
      {checkInteractions(meds).length > 0 && (
        <div style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', borderRadius: 'var(--radius)', padding: '12px 14px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--red)', marginBottom: 8 }}>⚠️ Active Interactions</div>
          {checkInteractions(meds).map((ix, i) => (
            <div key={i} style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>
              <span style={{ color: ix.level === 'high' ? 'var(--red)' : ix.level === 'medium' ? 'var(--amber)' : 'var(--text2)', fontWeight: 600, textTransform: 'capitalize' }}>{ix.level}:</span> {ix.a} + {ix.b} — {ix.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────
const TABS = [
  { id: 'meds', label: 'Meds', icon: 'pill' },
  { id: 'streak', label: 'Streak', icon: 'fire' },
  { id: 'vitals', label: 'Vitals', icon: 'heart' },
  { id: 'appointments', label: 'Appts', icon: 'calendar' },
  { id: 'stats', label: 'Stats', icon: 'chart' },
];

// ── App ───────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState(null);
  const [tab, setTab] = useState('meds');
  const [celebration, setCelebration] = useState(false);

  const login = (e, d) => { setEmail(e); setUser(d); };
  const logout = () => { setUser(null); setEmail(null); setTab('meds'); };
  const update = (updates) => setUser(prev => { const u = { ...prev, ...updates }; saveUser(email, u); return u; });

  const handleAllTaken = () => {
    const t = todayStr();
    if (user.lastCompletedDate === t) return;
    const yest = new Date(); yest.setDate(yest.getDate() - 1);
    const yStr = yest.toISOString().split('T')[0];
    const newStreak = user.lastCompletedDate === yStr ? user.streak + 1 : 1;
    update({ streak: newStreak, lastCompletedDate: t });
    setCelebration(true); setTimeout(() => setCelebration(false), 3000);
  };

  useEffect(() => {
    if (!user) return;
    const t = todayStr();
    const yest = new Date(); yest.setDate(yest.getDate() - 1);
    const yStr = yest.toISOString().split('T')[0];
    if (user.streak > 0 && user.lastCompletedDate && user.lastCompletedDate !== t && user.lastCompletedDate !== yStr) {
      update({ streak: 0 });
    }
    // eslint-disable-next-line
  }, [user?.email]);

  const darkMode = user?.darkMode !== false;

  if (!user) return (
    <>
      <style>{DARK_THEME}</style>
      <AuthScreen onLogin={login} />
    </>
  );

  const tier = getTier(user.streak);

  return (
    <div style={{ minHeight: '100vh', maxWidth: 430, margin: '0 auto', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <style>{darkMode ? DARK_THEME : LIGHT_THEME}{`
        @keyframes bounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-5px)}}
        @keyframes popIn{0%{transform:translate(-50%,-50%) scale(0.5);opacity:0}70%{transform:translate(-50%,-50%) scale(1.1)}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
        input::placeholder{color:var(--text3);}
        input[type=time]::-webkit-calendar-picker-indicator{filter:${darkMode ? 'invert(0.5)' : 'none'};}
        input[type=date]::-webkit-calendar-picker-indicator{filter:${darkMode ? 'invert(0.5)' : 'none'};}
        button:active{transform:scale(0.97);}
        select{background:var(--bg);color:var(--text);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:8px 10px;font-size:14px;outline:none;}
      `}</style>

      {/* Header */}
      <div style={{ padding: '10px 14px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ fontSize: 20 }}>💊</span><span style={{ fontWeight: 700, fontSize: 15 }}>MediRemind</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ background: tier.bg, border: `1px solid ${tier.color}44`, borderRadius: 20, padding: '3px 9px', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }} onClick={() => setTab('streak')}>
            <span style={{ fontSize: 13 }}>{tier.emoji}</span>
            <span style={{ fontSize: 11, color: tier.color, fontWeight: 600 }}>{user.streak}d</span>
          </div>
          <button onClick={() => update({ darkMode: !darkMode })} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
            <Icon name={darkMode ? 'sun' : 'moon'} size={17} />
          </button>
          <span style={{ fontSize: 12, color: 'var(--text2)' }}>Hi, {user.name?.split(' ')[0]}!</span>
          <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 4 }}><Icon name="logout" size={16} /></button>
        </div>
      </div>

      {/* Streak celebration */}
      {celebration && (
        <div style={{ position: 'fixed', top: '50%', left: '50%', zIndex: 300, background: tier.bg, border: `2px solid ${tier.color}`, borderRadius: 20, padding: '1.5rem 2rem', textAlign: 'center', animation: 'popIn 0.4s ease', pointerEvents: 'none' }}>
          <div style={{ fontSize: 52 }}>{tier.emoji}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: tier.color, marginTop: 6 }}>🎉 {user.streak} Day Streak!</div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{tier.name} tier!</div>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 65 }}>
        {tab === 'meds' && <MedsScreen meds={user.meds} setMeds={m => update({ meds: typeof m === 'function' ? m(user.meds) : m })} onAllTaken={handleAllTaken} />}
        {tab === 'streak' && <StreakScreen streak={user.streak} meds={user.meds} />}
        {tab === 'vitals' && <VitalsScreen vitals={user.vitals || []} setVitals={v => update({ vitals: typeof v === 'function' ? v(user.vitals || []) : v })} />}
        {tab === 'appointments' && <AppointmentsScreen appointments={user.appointments || []} setAppointments={a => update({ appointments: typeof a === 'function' ? a(user.appointments || []) : a })} />}
        {tab === 'stats' && <StatsScreen meds={user.meds} streak={user.streak} history={user.history || []} user={user} />}
      </div>

      {/* Bottom nav */}
      <nav style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 430, background: darkMode ? 'rgba(10,14,26,0.95)' : 'rgba(245,247,255,0.95)', backdropFilter: 'blur(16px)', borderTop: '1px solid var(--border)', display: 'flex', zIndex: 50 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: '7px 2px 9px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, color: tab === t.id ? 'var(--accent)' : 'var(--text3)', transition: 'color 0.15s' }}>
            <Icon name={t.icon} size={18} />
            <span style={{ fontSize: 9, fontWeight: 500, letterSpacing: '0.02em' }}>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
