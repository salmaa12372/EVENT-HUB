import { useEffect, useMemo, useState } from 'react';

/* ---------- API helper ---------- */
async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('eh-expired')); // expired / invalid JWT
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

/* ---------- Visual helpers ---------- */
const CATS = {
  Music:  { ico: '🎵', a: '#a855f7', b: '#ec4899', bg: '#3b1a5a' },
  Tech:   { ico: '💻', a: '#6366f1', b: '#22d3ee', bg: '#1e2a5a' },
  Sports: { ico: '⚽', a: '#10b981', b: '#84cc16', bg: '#143d33' },
  Art:    { ico: '🎨', a: '#f97316', b: '#e879f9', bg: '#4a2a1a' },
  Cinema: { ico: '🎬', a: '#8b5cf6', b: '#3b82f6', bg: '#2a1a5a' },
  Food:   { ico: '🍽️', a: '#f59e0b', b: '#ef4444', bg: '#4a2a14' },
};
const catOf = (c = '') => {
  const k = c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
  return CATS[k] || { ico: '✨', a: '#7c3aed', b: '#c026d3', bg: '#2a1a5a' };
};
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const fmt = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const compact = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n));

function Cover({ ev }) {
  const c = catOf(ev.category);
  const d = new Date(ev.date);
  return (
    <div className="cover" style={{ background: `linear-gradient(135deg, ${c.a}, ${c.b})` }}>
      <div className="datebadge"><b>{d.getDate()}</b><small>{MONTHS[d.getMonth()]}</small></div>
      <div className="free">FREE</div>
      <div className="big">{c.ico}</div>
    </div>
  );
}

function EventCard({ ev, onOpen }) {
  const left = ev.capacity - ev.reservedCount;
  const pct = Math.min(100, Math.round((ev.reservedCount / ev.capacity) * 100));
  return (
    <div className="ev" onClick={() => onOpen(ev)}>
      <Cover ev={ev} />
      <div className="body">
        <h3>{ev.title}</h3>
        <div className="meta">📍 {ev.city || ev.location}</div>
        <div className="meta">🕘 {fmt(ev.date)}</div>
        <div className="bar"><i style={{ width: pct + '%' }} /></div>
        <div className="row meta">
          <span>{left > 0 ? `${left} seats left` : 'Sold out'}</span>
          <span>🔥 {compact(ev.interested || 0)} interested</span>
        </div>
      </div>
    </div>
  );
}

function EventModal({ ev, onClose, onReserve, canReserve }) {
  const left = ev.capacity - ev.reservedCount;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ position: 'relative' }}>
        <button className="close ghost" onClick={onClose}>✕</button>
        <Cover ev={ev} />
        <div className="body">
          <span className="badge">{ev.category}</span>
          <h2 style={{ margin: '10px 0 6px' }}>{ev.title}</h2>
          <div className="meta">📍 {ev.location}{ev.city && `, ${ev.city}`}</div>
          <div className="meta">🕘 {fmt(ev.date)} · 🎟️ Free entry</div>
          <p>{ev.description || 'No description yet.'}</p>
          <div className="row">
            <span className="meta">🔥 {compact(ev.interested || 0)} interested · {left} seats left</span>
            <button disabled={left <= 0} onClick={() => onReserve(ev)}>
              {left <= 0 ? 'Sold out' : canReserve ? 'Reserve my free ticket' : 'Sign in to reserve'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Pages ---------- */
function Countdown({ events }) {
  const next = useMemo(() => events.filter((e) => new Date(e.date) > new Date()).sort((a, b) => new Date(a.date) - new Date(b.date))[0], [events]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!next) return null;
  const s = Math.max(0, Math.floor((new Date(next.date) - now) / 1000));
  const parts = [['Days', Math.floor(s / 86400)], ['Hours', Math.floor(s / 3600) % 24], ['Minutes', Math.floor(s / 60) % 60], ['Seconds', s % 60]];
  return (
    <>
      <div className="countdown">
        {parts.map(([l, v]) => <div className="cd" key={l}><b>{String(v).padStart(2, '0')}</b><small>{l}</small></div>)}
      </div>
      <div className="cd-label">until <b>{next.title}</b> · {next.city}</div>
    </>
  );
}

function Home({ events, go, openEvent, setFilters }) {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const cities = [...new Set(events.map((e) => e.city).filter(Boolean))].sort();
  const trending = [...events].sort((a, b) => (b.interested || 0) - (a.interested || 0)).slice(0, 8);
  const soon = [...events].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 8);
  const search = () => { setFilters({ q, city, category: '' }); go('events'); };
  const pickCat = (c) => { setFilters({ q: '', city: '', category: c }); go('events'); };
  const count = (c) => events.filter((e) => e.category === c).length;
  return (
    <>
      <section className="hero">
        <h1>Don’t miss <span className="grad">out!</span></h1>
        <p>Discover the best concerts, festivals, tech days and cultural nights across Tunisia 🇹🇳</p>
        <Countdown events={events} />
        <div className="searchbar">
          <input placeholder="🔍  Search an event…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">All cities</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button onClick={search}>Find Events</button>
        </div>
      </section>

      <div className="marquee"><div>{Array(8).fill('✦ TRENDING   ✦ 100% FREE TICKETS   ✦ LIVE EVENTS   ✦ QR ENTRY   ✦ TUNISIA   ').join('')}</div></div>

      <h2 className="section">Explore by category</h2>
      <div className="cats">
        {Object.entries(CATS).map(([name, c]) => (
          <div key={name} className="cat" style={{ background: `linear-gradient(160deg, ${c.bg}, var(--panel))` }} onClick={() => pickCat(name)}>
            <span className="ico">{c.ico}</span>{name}<br /><small>{count(name)} events</small>
          </div>
        ))}
      </div>

      <h2 className="section">🔥 Trending events</h2>
      <div className="carousel">{trending.map((e) => <EventCard key={e._id} ev={e} onOpen={openEvent} />)}</div>

      <h2 className="section">Coming up soon <button className="ghost sm" onClick={() => { setFilters({ q: '', city: '', category: '' }); go('events'); }}>All events →</button></h2>
      <div className="grid">{soon.map((e) => <EventCard key={e._id} ev={e} onOpen={openEvent} />)}</div>
    </>
  );
}

function Events({ events, filters, setFilters, openEvent }) {
  const cities = [...new Set(events.map((e) => e.city).filter(Boolean))].sort();
  const list = events.filter((e) =>
    (!filters.category || e.category === filters.category) &&
    (!filters.city || e.city === filters.city) &&
    (!filters.q || (e.title + e.description + e.location).toLowerCase().includes(filters.q.toLowerCase())));
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  return (
    <>
      <h2 className="section">All events <span className="meta">{list.length} found</span></h2>
      <div className="searchbar" style={{ maxWidth: '100%', marginBottom: 18 }}>
        <input placeholder="🔍 Search…" value={filters.q} onChange={set('q')} />
        <select value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {Object.keys(CATS).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filters.city} onChange={set('city')}>
          <option value="">All cities</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="ghost" onClick={() => setFilters({ q: '', city: '', category: '' })}>Reset</button>
      </div>
      <div className="grid">{list.map((e) => <EventCard key={e._id} ev={e} onOpen={openEvent} />)}</div>
      {list.length === 0 && <p className="meta">No event matches your search.</p>}
    </>
  );
}

function Tickets({ token, notify }) {
  const [list, setList] = useState([]);
  const load = () => api('/reservations/mine', { token }).then(setList).catch((e) => notify(e.message, true));
  useEffect(() => { load(); }, []);
  const cancel = async (id) => {
    try { await api('/reservations/' + id, { method: 'DELETE', token }); notify('Reservation cancelled'); load(); }
    catch (e) { notify(e.message, true); }
  };
  return (
    <>
      <h2 className="section">🎟️ My tickets</h2>
      {list.length === 0 && <p className="meta">No tickets yet. Browse events and reserve your first free ticket!</p>}
      {list.map((r) => (
        <div className="ticket" key={r.id}>
          <div className="info">
            <span className={'badge ' + r.status}>{r.status}</span>
            <h3 style={{ margin: '10px 0 4px' }}>{r.event?.title}</h3>
            <div className="meta">📍 {r.event?.location}</div>
            <div className="meta">🕘 {r.event && fmt(r.event.date)}</div>
            <p><code>{r.ticketCode}</code></p>
            {r.status === 'active' && <button className="danger sm" onClick={() => cancel(r.id)}>Cancel</button>}
          </div>
          {r.qr && <div className="qr"><img src={r.qr} alt="QR ticket" width="150" /></div>}
        </div>
      ))}
    </>
  );
}

function Organizer({ token, notify, refresh, user }) {
  const empty = { title: '', description: '', category: 'Music', location: '', city: '', date: '', capacity: 100 };
  const pending = user.role === 'organizer' && !user.approved;
  const [f, setF] = useState(empty);
  const [mine, setMine] = useState([]);
  const [stats, setStats] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const load = () => api('/events/organizer/mine', { token }).then(setMine).catch((e) => notify(e.message, true));
  useEffect(() => { if (!pending) load(); }, []);
  if (pending) return (
    <div className="panel" style={{ marginTop: 40 }}>
      <h2 style={{ marginTop: 0 }}>⏳ Awaiting approval</h2>
      <p className="meta">Your organizer account must be approved by an administrator before you can publish events. Please check back later.</p>
    </div>
  );
  const create = async () => {
    if (!f.title.trim() || !f.location.trim() || !f.date) return notify('Title, venue and date are required', true);
    if (new Date(f.date) <= new Date()) return notify('The event date must be in the future', true);
    if (!(Number(f.capacity) >= 1)) return notify('Capacity must be at least 1', true);
    try { await api('/events', { method: 'POST', body: f, token }); setF(empty); notify('Event created 🎉'); load(); refresh(); }
    catch (e) { notify(e.message, true); }
  };
  const remove = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}" and all its reservations?`)) return;
    try { await api('/events/' + ev._id, { method: 'DELETE', token }); notify('Event deleted'); load(); refresh(); }
    catch (e) { notify(e.message, true); }
  };
  const showStats = async (id) => {
    try { setStats({ ...stats, [id]: await api(`/events/${id}/stats`, { token }) }); }
    catch (e) { notify(e.message, true); }
  };
  return (
    <>
      <h2 className="section">Organizer dashboard</h2>
      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Create an event</h3>
        <input placeholder="Title" value={f.title} onChange={set('title')} />
        <select value={f.category} onChange={set('category')}>{Object.keys(CATS).map((c) => <option key={c}>{c}</option>)}</select>
        <input placeholder="Venue" value={f.location} onChange={set('location')} />
        <input placeholder="City (e.g. Sfax)" value={f.city} onChange={set('city')} />
        <input type="datetime-local" value={f.date} onChange={set('date')} />
        <input type="number" min="1" value={f.capacity} onChange={set('capacity')} />
        <textarea style={{ width: '100%' }} rows="2" placeholder="Description" value={f.description} onChange={set('description')} />
        <button onClick={create}>Publish event</button>
      </div>
      {mine.map((ev) => (
        <div className="panel row" key={ev._id}>
          <div>
            <b>{ev.title}</b> <span className="badge">{ev.category}</span>
            <div className="meta">{ev.reservedCount}/{ev.capacity} reserved · {fmt(ev.date)}</div>
            {stats[ev._id] && <div className="meta">📊 active {stats[ev._id].active} · used {stats[ev._id].used} · cancelled {stats[ev._id].cancelled} · available {stats[ev._id].available}</div>}
          </div>
          <div>
            <button className="ghost sm" onClick={() => showStats(ev._id)}>Stats</button>{' '}
            <button className="danger sm" onClick={() => remove(ev)}>Delete</button>
          </div>
        </div>
      ))}
    </>
  );
}

function Admin({ token, notify, events, refresh, me }) {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const load = async () => {
    try {
      const [u, st] = await Promise.all([api('/users', { token }), api('/users/stats', { token })]);
      setUsers(u); setStats(st);
    } catch (e) { notify(e.message, true); }
  };
  useEffect(() => { load(); }, []);
  const act = async (fn, okMsg) => {
    try { await fn(); notify(okMsg); await load(); refresh(); } catch (e) { notify(e.message, true); }
  };
  const approve = (u) => act(() => api(`/users/${u._id}/approve`, { method: 'PATCH', token }), `${u.name} approved ✅`);
  const setRole = (u, role) => act(() => api(`/users/${u._id}/role`, { method: 'PATCH', body: { role }, token }), `${u.name} is now ${role}`);
  const delUser = (u) => window.confirm(`Delete ${u.name} and their reservations${u.role === 'organizer' ? ' and events' : ''}?`) &&
    act(() => api('/users/' + u._id, { method: 'DELETE', token }), 'User deleted');
  const delEvent = (ev) => window.confirm(`Delete event "${ev.title}"?`) &&
    act(() => api('/events/' + ev._id, { method: 'DELETE', token }), 'Event deleted');
  const pending = users.filter((u) => u.role === 'organizer' && !u.approved);
  const cards = stats ? [['Users', stats.users], ['Organizers', stats.organizers], ['Pending', stats.pendingOrganizers],
    ['Events', stats.events], ['Active tickets', stats.activeTickets], ['Tickets used', stats.usedTickets]] : [];
  return (
    <>
      <h2 className="section">🛡️ Admin dashboard</h2>
      <div className="cats">
        {cards.map(([l, v]) => <div key={l} className="cat"><span className="ico" style={{ fontSize: '1.8rem' }}>{v}</span><small>{l}</small></div>)}
      </div>

      {pending.length > 0 && <>
        <h2 className="section">⏳ Organizers awaiting approval</h2>
        {pending.map((u) => (
          <div className="panel row" key={u._id}>
            <div><b>{u.name}</b> <span className="meta">{u.email}</span></div>
            <div><button className="sm" onClick={() => approve(u)}>Approve</button>{' '}<button className="danger sm" onClick={() => delUser(u)}>Reject</button></div>
          </div>
        ))}
      </>}

      <h2 className="section">Users</h2>
      {users.map((u) => (
        <div className="panel row" key={u._id} style={{ margin: '8px 0', padding: 14 }}>
          <div><b>{u.name}</b> <span className="meta">{u.email}</span> {u.role === 'organizer' && !u.approved && <span className="badge">pending</span>}</div>
          <div>
            <select value={u.role} disabled={u._id === me.id} onChange={(e) => setRole(u, e.target.value)}>
              {['customer', 'organizer', 'staff', 'admin'].map((r) => <option key={r}>{r}</option>)}
            </select>
            <button className="danger sm" disabled={u._id === me.id || u.role === 'admin'} onClick={() => delUser(u)}>Delete</button>
          </div>
        </div>
      ))}

      <h2 className="section">Events moderation</h2>
      {events.map((ev) => (
        <div className="panel row" key={ev._id} style={{ margin: '8px 0', padding: 14 }}>
          <div><b>{ev.title}</b> <span className="meta">{ev.city} · {ev.reservedCount}/{ev.capacity} reserved</span></div>
          <button className="danger sm" onClick={() => delEvent(ev)}>Delete</button>
        </div>
      ))}
    </>
  );
}

function Staff({ token }) {
  const [code, setCode] = useState('');
  const [res, setRes] = useState(null);
  const validate = async () => {
    try { setRes({ ok: true, ...(await api('/tickets/validate', { method: 'POST', body: { ticketCode: code.trim() }, token })) }); }
    catch (e) { setRes({ ok: false, message: e.message }); }
  };
  return (
    <>
      <h2 className="section">📷 Ticket scanner</h2>
      <div className="panel">
        <input style={{ width: '70%' }} placeholder="Paste the ticket code from the QR" value={code} onChange={(e) => setCode(e.target.value)} />
        <button onClick={validate}>Validate</button>
        {res && <div className={'msg' + (res.ok ? '' : ' error')} style={{ position: 'static', transform: 'none', marginTop: 14, borderRadius: 14 }}>
          {res.ok ? '✅' : '❌'} {res.message}{res.holder && ` — ${res.holder} · ${res.event}`}
        </div>}
      </div>
    </>
  );
}

function Auth({ onAuth, notify }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return notify('Please enter a valid email', true);
    if (mode === 'register') {
      if (!f.name.trim()) return notify('Please enter your name', true);
      if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.password)) return notify('Password: 8+ characters with a letter and a digit', true);
    }
    setBusy(true);
    try { onAuth(await api(`/auth/${mode}`, { method: 'POST', body: f })); }
    catch (e) { notify(e.message, true); }
    setBusy(false);
  };
  return (
    <div className="panel" style={{ maxWidth: 440, margin: '50px auto' }}>
      <h2 style={{ marginTop: 0 }}>{mode === 'login' ? 'Welcome back 👋' : 'Join EventHub ✨'}</h2>
      {mode === 'register' && <input style={{ width: '100%' }} placeholder="Full name" value={f.name} onChange={set('name')} />}
      <input style={{ width: '100%' }} placeholder="Email" value={f.email} onChange={set('email')} />
      <input style={{ width: '100%' }} placeholder="Password" type="password" value={f.password} onChange={set('password')}
        onKeyDown={(e) => e.key === 'Enter' && submit()} />
      {mode === 'register' && (
        <>
          <select style={{ width: '100%' }} value={f.role} onChange={set('role')}>
            <option value="customer">I want to attend events</option>
            <option value="organizer">I organize events (needs admin approval)</option>
          </select>
          <small className="meta">Password: at least 8 characters, with a letter and a digit.</small>
        </>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        <button disabled={busy} onClick={submit}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button className="ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Create an account' : 'I already have one'}
        </button>
      </div>
    </div>
  );
}

/* ---------- App ---------- */
export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('eh') || 'null'));
  const [page, setPage] = useState('home');
  const [events, setEvents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filters, setFilters] = useState({ q: '', city: '', category: '' });
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState(null);

  const notify = (text, error = false) => { setMsg({ text, error }); setTimeout(() => setMsg(null), 3500); };
  const refresh = () => api('/events').then((e) => { setEvents(e); setLoaded(true); }).catch((e) => { notify(e.message, true); setLoaded(true); });
  useEffect(() => { refresh(); }, []);

  const token = session?.token;
  const role = session?.user.role;
  const go = (p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const save = (s) => { localStorage.setItem('eh', JSON.stringify(s)); setSession(s); };
  const onAuth = (s) => {
    save(s); go('home');
    notify(s.user.role === 'organizer' && !s.user.approved ? 'Account created. An admin must approve your organizer account.' : `Welcome ${s.user.name}!`);
  };
  const logout = () => { localStorage.removeItem('eh'); setSession(null); go('home'); };

  // Expired / invalid JWT -> sign out cleanly
  useEffect(() => {
    const h = () => { localStorage.removeItem('eh'); setSession(null); setPage('auth'); notify('Session expired, please sign in again', true); };
    window.addEventListener('eh-expired', h);
    return () => window.removeEventListener('eh-expired', h);
  }, []);
  // Refresh the cached user (role / approval may have changed)
  useEffect(() => {
    if (!token) return;
    api('/auth/me', { token }).then((r) => save({ token, user: r.user })).catch(() => {});
  }, [token]);

  const reserve = async (ev) => {
    if (!token) { setSelected(null); go('auth'); return; }
    try {
      await api('/reservations', { method: 'POST', body: { eventId: ev._id }, token });
      notify('Ticket reserved! 🎉 Find your QR in My Tickets');
      setSelected(null); refresh();
    } catch (e) { notify(e.message, true); }
  };

  const links = [['home', 'Home'], ['events', 'Events'],
    ...(session ? [['tickets', 'My Tickets']] : []),
    ...(['organizer', 'admin'].includes(role) ? [['organizer', 'Create Event']] : []),
    ...(['staff', 'admin'].includes(role) ? [['staff', 'Scan']] : []),
    ...(role === 'admin' ? [['admin', 'Admin']] : [])];

  return (
    <>
      <div className="topbar">
        <div className="logo" onClick={() => go('home')}><span>🎟️</span>EventHub</div>
        <div className="nav">{links.map(([k, l]) => <a key={k} className={page === k ? 'active' : ''} onClick={() => go(k)}>{l}</a>)}</div>
        <div className="userbox">
          {session ? <>👤 {session.user.name} <span className="badge">{role}</span><button className="ghost sm" onClick={logout}>Logout</button></>
                   : <button className="sm" onClick={() => go('auth')}>Sign in</button>}
        </div>
      </div>

      <div className="wrap">
        {!loaded && ['home', 'events'].includes(page) && <p className="meta" style={{ padding: 40, textAlign: 'center' }}>Loading events…</p>}
        {loaded && page === 'home' && <Home events={events} go={go} openEvent={setSelected} setFilters={setFilters} />}
        {loaded && page === 'events' && <Events events={events} filters={filters} setFilters={setFilters} openEvent={setSelected} />}
        {page === 'tickets' && session && <Tickets token={token} notify={notify} />}
        {page === 'organizer' && session && <Organizer token={token} notify={notify} refresh={refresh} user={session.user} />}
        {page === 'staff' && session && <Staff token={token} />}
        {page === 'admin' && role === 'admin' && <Admin token={token} notify={notify} events={events} refresh={refresh} me={session.user} />}
        {page === 'auth' && <Auth onAuth={onAuth} notify={notify} />}
      </div>

      <footer>© 2026 EventHub · Discover. Book. Experience. · Made in Tunisia 🇹🇳</footer>
      {selected && <EventModal ev={selected} onClose={() => setSelected(null)} onReserve={reserve} canReserve={!!session} />}
      {msg && <div className={'msg' + (msg.error ? ' error' : '')}>{msg.text}</div>}
    </>
  );
}
