import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api/client.js';
import { COLLECTIONS, COLLECTION_KEYS } from '../schema/collections.js';
import { Icon, Spinner } from './ui.jsx';
import { MediaProvider } from './MediaContext.jsx';
import { SECTIONS } from '../schema/sections.js';

function GlobalSearch() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return undefined; }
    let live = true;
    const t = setTimeout(() => api.search(q.trim()).then((r) => live && setResults(r.results)).catch(() => live && setResults([])), 200);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (r) => {
    setOpen(false); setQ('');
    if (r.collection) nav(`/collections/${r.collection}/${r.id}`);
    else nav(SECTIONS[r.key]?.component ? `/components/${r.key}` : `/pages/${SECTIONS[r.key]?.page}/${r.key}`);
  };

  return (
    <div className="gsearch" ref={ref} role="search">
      <Icon name="search" size={16} />
      <input aria-label="Search pages, sections and records" placeholder="Search pages, sections, records…" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
      {open && results && (
        <ul className="gsearch-list">
          {results.length === 0 && <li className="rel-empty">No results for “{q}”</li>}
          {results.map((r, i) => (
            <li key={i}><button type="button" onClick={() => go(r)}><span>{r.label}</span><small>{r.type}{r.sub ? ` · ${r.sub}` : ''}</small></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Layout() {
  const { status, user, logout } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <Spinner label="Checking your session…" />;
  if (status === 'out') return <Navigate to="/login" replace state={{ from: loc.pathname }} />;

  const navItem = (to, icon, label, end) => (
    <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Icon name={icon} /> {label}</NavLink>
  );

  return (
    <MediaProvider>
      <a className="skip" href="#main">Skip to content</a>
      <div className="shell">
        <aside className="sidebar">
          <Link to="/" className="brand"><span className="brand-mark">N</span> NextMillion CMS</Link>
          <nav aria-label="Main">
            {navItem('/', 'dashboard', 'Dashboard', true)}
            <p className="nav-group">Content</p>
            {navItem('/pages', 'pages', 'Pages')}
            {navItem('/components', 'components', 'Shared components')}
            <p className="nav-group">Collections</p>
            {COLLECTION_KEYS.map((k) => navItem(`/collections/${k}`, COLLECTIONS[k].icon, COLLECTIONS[k].label))}
            <p className="nav-group">Library</p>
            {navItem('/media', 'media', 'Media')}
          </div>
          <div className="nav-group">
            <div className="nav-label">Operations</div>
            {navItem('/ops/overview', 'dashboard', 'Ops Overview')}
            {navItem('/ops/requests', 'pages', 'Report Requests')}
            {navItem('/ops/reports', 'pages', 'Reports & Delivery')}
            {navItem('/ops/enquiries', 'pages', 'Enquiries')}
            {navItem('/ops/payments', 'pages', 'Payments')}
            {navItem('/ops/audit-logs', 'pages', 'Audit Logs')}
          </nav>
          <div className="sidebar-foot">
            <span className="muted">{user?.name}<br /><small>{user?.email}</small></span>
            <button type="button" className="btn btn-sm" onClick={logout}><Icon name="logout" size={14} /> Sign out</button>
          </div>
        </aside>
        <div className="content">
          <div className="topbar"><GlobalSearch />{api.isMock && <span className="chip chip-warn">Demo data</span>}</div>
          <main id="main" tabIndex={-1}><Outlet /></main>
        </div>
      </div>
    </MediaProvider>
  );
}
