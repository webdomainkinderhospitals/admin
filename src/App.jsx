import React, { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import { COLLECTIONS } from './collections.js';
import { CollectionManager } from './pages/CollectionManager.jsx';
import { MediaLibrary } from './pages/MediaLibrary.jsx';
import { SettingsPage, ChangePasswordCard } from './pages/SettingsPage.jsx';
import { HospitalLogins } from './pages/HospitalLogins.jsx';
import { WebsiteContent } from './pages/WebsiteContent.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { ServicesDoctors } from './pages/ServicesDoctors.jsx';
import { HospitalsManager } from './pages/HospitalsManager.jsx';
import { Bookings } from './pages/Bookings.jsx';
import { BookingAnalytics } from './pages/BookingAnalytics.jsx';
import { GalleryManager } from './pages/GalleryManager.jsx';
import { Icon } from './icons.jsx';
import { ToastHost } from './toast.jsx';

const SITE_URL = import.meta.env.VITE_SITE_URL || '';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token, user } = await api('/api/auth/login', { method: 'POST', body: { email, password } });
      setToken(token);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-shell">
        <div className="login-brand-panel">
          <div className="login-brand-mark"><Icon name="heart" size={26} /></div>
          <h2>Kinder Hospitals</h2>
          <p className="login-brand-tag">Kindles life</p>
          <p className="login-brand-text">
            One control panel for the entire Kinder Medical Group website — doctors,
            hospitals, packages, news and photos. Every change goes live within a minute.
          </p>
          <ul className="login-points">
            <li><Icon name="check" size={14} /> Edit every section of the website</li>
            <li><Icon name="check" size={14} /> Upload photos to the Media Library</li>
            <li><Icon name="check" size={14} /> Publish or hold content as drafts</li>
          </ul>
        </div>
        <form className="login-card" onSubmit={submit}>
          <h1>Welcome back</h1>
          <p className="login-sub">Sign in to the admin portal</p>
          <div className="form-row">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email" type="email" value={email} autoComplete="username"
              onChange={(e) => setEmail(e.target.value)} required autoFocus
            />
          </div>
          <div className="form-row">
            <label htmlFor="login-pw">Password</label>
            <div className="pw-wrap">
              <input
                id="login-pw" type={showPw ? 'text' : 'password'} value={password}
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)} required
              />
              <button
                type="button" className="pw-toggle"
                aria-label={showPw ? 'Hide password' : 'Show password'}
                onClick={() => setShowPw((v) => !v)}
              >
                <Icon name={showPw ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
          </div>
          {error && <div className="error-text" role="alert"><Icon name="alert" size={14} /> {error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true"></span> : null}
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="login-foot">Protected area · Authorised staff only</p>
        </form>
      </div>
    </div>
  );
}

function initials(user) {
  const src = user.name || user.email || '?';
  const parts = src.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
}

const byKey = Object.fromEntries(COLLECTIONS.map((c) => [c.key, c]));
const navItem = (key, desc) => ({ key, label: byKey[key].label, icon: byKey[key].icon, desc });

// One entry point per kind of content — nothing is editable in two places.
//   Doctors and specialities → Services & Doctors (corporate groups + per hospital)
//   Hospitals (their page, photos, contact) → Hospitals
//   Images for everything, with a done/pending checklist → Media Library
const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', desc: 'Live vs pending' },
      { key: 'media', label: 'Media Library', icon: 'image', desc: 'Photos & checklist' },
    ],
  },
  {
    title: 'Patient requests',
    items: [
      { key: 'bookings', label: 'Bookings & Enquiries', icon: 'inbox', desc: 'Appointments & call-backs' },
      { key: 'analytics', label: 'Booking Analytics', icon: 'activity', desc: 'Charts & trends' },
    ],
  },
  {
    title: 'Website content',
    items: [
      { key: 'settings', label: 'Site Settings', icon: 'settings', desc: 'Hero, logo, contact' },
      { key: 'services-doctors', label: 'Services & Doctors', icon: 'stethoscope', desc: 'Specialities & doctors' },
      { key: 'website-content', label: 'Content Library', icon: 'news', desc: 'Pages & supplied content' },
      { key: 'pregnancy-content', label: 'Celebrate Pregnancy', icon: 'heart', desc: 'Kochi events & pregnancy club' },
      { key: 'birthing-content', label: 'Premium Birthing Centre', icon: 'building', desc: 'Kochi birthing & water birth' },
      { key: 'gallery', label: 'Gallery', icon: 'image', desc: 'Photos & videos' },
      navItem('procedures', 'Treatments'),
      navItem('news', 'Posts & camps'),
      navItem('testimonials', 'Patient stories'),
    ],
  },
  {
    title: 'Hospitals',
    items: [
      { key: 'hospitals', label: 'Hospitals', icon: 'building', desc: 'Pages & details' },
      { key: 'hospital-logins', label: 'Hospital logins', icon: 'inbox', desc: 'Each hospital’s own enquiries' },
    ],
  },
];

// A hospital login sees only its own hospital's requests, and its password.
const HOSPITAL_NAV = [
  {
    title: 'Patient requests',
    items: [
      { key: 'bookings', label: 'Bookings & Enquiries', icon: 'inbox', desc: 'Your hospital’s requests' },
      { key: 'analytics', label: 'Booking Analytics', icon: 'activity', desc: 'Charts & trends' },
    ],
  },
  {
    title: 'Account',
    items: [{ key: 'password', label: 'Change password', icon: 'settings', desc: 'Your login' }],
  },
];
const HOSPITAL_PAGES = ['bookings', 'analytics', 'password'];

// Old page keys that now live inside another screen.
const ALIASES = { doctors: 'services-doctors', specialities: 'services-doctors', locations: 'hospitals' };

// Collections that still have their own generic list screen.
const LIST_PAGES = ['procedures', 'news', 'testimonials'];

const QUICK_ADDS = [
  { key: 'services-doctors', label: 'Add doctor', icon: 'doctor', openForm: true },
  { key: 'news', label: 'Post news / event', icon: 'news', openForm: true },
  { key: 'testimonials', label: 'Add patient story', icon: 'chat', openForm: true },
  { key: 'procedures', label: 'Add procedure', icon: 'activity', openForm: true },
  { key: 'hospitals', label: 'Add hospital', icon: 'building' },
  { key: 'media', label: 'Upload photos', icon: 'upload' },
  { key: 'gallery', label: 'Add to Gallery', icon: 'image' },
];

const TITLES = Object.fromEntries(
  [...NAV_GROUPS, ...HOSPITAL_NAV].flatMap((g) => g.items.map((i) => [i.key, i.label]))
);

export default function App() {
  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [page, setRawPage] = useState('dashboard');
  const [quickOpen, setQuickOpen] = useState(false);
  // New, unhandled requests — shown as a badge on Bookings & Enquiries.
  const [newRequests, setNewRequests] = useState(0);
  const setPage = (key) => setRawPage(ALIASES[key] || key);

  function quickAdd(item) {
    setQuickOpen(false);
    if (item.openForm) window.__kinderQuickAdd = true;
    setPage(item.key);
  }

  useEffect(() => {
    const logout = () => setUser(null);
    window.addEventListener('kinder-logout', logout);
    if (getToken()) {
      api('/api/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => {})
        .finally(() => setChecked(true));
    } else {
      setChecked(true);
    }
    return () => window.removeEventListener('kinder-logout', logout);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const check = () => api('/api/enquiries?status=new')
      .then((d) => setNewRequests(d.counts?.new || 0))
      .catch(() => {});
    check();
    const t = setInterval(check, 60000);
    return () => clearInterval(t);
  }, [user]);

  if (!checked) {
    return (
      <div className="loading">
        <span className="spinner spinner-lg" aria-hidden="true"></span>
      </div>
    );
  }
  if (!user) return <Login onLogin={setUser} />;

  // A hospital login: its hospital's requests and its password, nothing else.
  const hospital = user.hospital || '';
  const navGroups = hospital ? HOSPITAL_NAV : NAV_GROUPS;
  const shown = hospital && !HOSPITAL_PAGES.includes(page) ? 'bookings' : page;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark"><Icon name="heart" size={18} /></span>
          <div>
            <strong>{hospital ? `Kinder ${hospital}` : 'Kinder Hospitals'}</strong>
            <small>{hospital ? 'Hospital login' : 'Admin Portal'}</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <span className="nav-group-title">{group.title}</span>
              {group.items.map((n) => (
                <button
                  key={n.key}
                  className={`nav-item${shown === n.key ? ' active' : ''}`}
                  aria-current={shown === n.key ? 'page' : undefined}
                  onClick={() => setPage(n.key)}
                >
                  <Icon name={n.icon} size={18} />
                  <span className="nav-text">
                    <span>{n.label}</span>
                    {n.desc && <small>{n.desc}</small>}
                  </span>
                  {n.key === 'bookings' && newRequests > 0 && (
                    <span className="nav-badge" aria-label={`${newRequests} new`}>{newRequests}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button
            className="nav-item"
            onClick={() => { setToken(''); setUser(null); setRawPage('dashboard'); }}
          >
            <Icon name="logout" size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <h1 className="topbar-title">{TITLES[shown] || 'Dashboard'}</h1>
          <div className="topbar-actions">
            {!hospital && <div className="quick-add-wrap">
              <button className="btn btn-primary" onClick={() => setQuickOpen((v) => !v)} aria-expanded={quickOpen}>
                <Icon name="plus" size={16} /> Quick add
              </button>
              {quickOpen && (
                <>
                  <div className="quick-add-backdrop" onClick={() => setQuickOpen(false)}></div>
                  <div className="quick-add-menu" role="menu">
                    {QUICK_ADDS.map((item) => (
                      <button key={item.key + item.label} role="menuitem" onClick={() => quickAdd(item)}>
                        <Icon name={item.icon} size={16} /> {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>}
            {SITE_URL && (
              <a className="btn btn-ghost" href={SITE_URL} target="_blank" rel="noopener">
                <Icon name="external" size={16} /> View website
              </a>
            )}
            <div className="user-pill" title={user.email}>
              <span className="avatar">{initials(user)}</span>
              <span className="user-name">{user.name || user.email}</span>
            </div>
          </div>
        </header>
        <main className="content">
          {hospital ? (
            <>
              {shown === 'bookings' && <Bookings onCount={setNewRequests} canDelete={false} />}
              {shown === 'analytics' && <BookingAnalytics hospitalLogin={hospital} goTo={setPage} />}
              {shown === 'password' && <ChangePasswordCard title="Change your password" />}
            </>
          ) : <>
          {page === 'dashboard' && <Dashboard goTo={setPage} />}
          {page === 'bookings' && <Bookings onCount={setNewRequests} />}
          {page === 'analytics' && <BookingAnalytics goTo={setPage} />}
          {page === 'hospital-logins' && <HospitalLogins />}
          {page === 'website-content' && <WebsiteContent goTo={setPage} />}
          {page === 'pregnancy-content' && <WebsiteContent key="pregnancy" homepageSection="pregnancy" goTo={setPage} initialCategory="" focusSlugs={['kochi-tharattazhaku', 'kochi-wow-mom', 'kochi-water-birthing-suite']} />}
          {page === 'birthing-content' && <WebsiteContent key="birthing" homepageSection="birthing" goTo={setPage} initialCategory="" focusSlugs={['kochi-premium-birthing-centre', 'kochi-water-birthing-suite']} />}
          {page === 'settings' && <SettingsPage />}
          {page === 'media' && <MediaLibrary goTo={setPage} />}
          {page === 'gallery' && <GalleryManager />}
          {page === 'services-doctors' && <ServicesDoctors />}
          {page === 'hospitals' && <HospitalsManager goTo={setPage} />}
          {COLLECTIONS.filter((c) => LIST_PAGES.includes(c.key)).map((c) => page === c.key && <CollectionManager key={c.key} config={c} />)}
          </>}
        </main>
      </div>
      <ToastHost />
    </div>
  );
}
