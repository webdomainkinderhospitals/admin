import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../icons.jsx';
import { Donut, StackedBars, Columns, HBars, num } from '../charts.jsx';
import { PERIODS, TYPES, HOSPITALS, summarise, splitPeriods, hospitalOf } from '../analytics.mjs';

// Booking Analytics: how many requests the website brings in, of which
// kind, for which hospital, speciality and doctor, and how quickly the team
// works through them. A hospital login sees only its own hospital.

function Trend({ value }) {
  if (value == null) return null;
  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  return (
    <span className={`an-trend an-trend-${dir}`} title="Against the period before">
      {dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•'} {Math.abs(value)}%
    </span>
  );
}

function Kpi({ label, value, sub, trend, tone = '' }) {
  return (
    <div className={`an-kpi ${tone}`}>
      <span className="an-kpi-label">{label}</span>
      <div className="an-kpi-row">
        <strong className="an-kpi-value">{value}</strong>
        <Trend value={trend} />
      </div>
      {sub && <small className="an-kpi-sub">{sub}</small>}
    </div>
  );
}

function Panel({ title, hint, children, wide = false, className = '' }) {
  return (
    <section className={`card an-panel${wide ? ' an-wide' : ''} ${className}`}>
      <header className="an-panel-head">
        <h2>{title}</h2>
        {hint && <p className="muted">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

export function BookingAnalytics({ hospitalLogin = '', goTo }) {
  const [period, setPeriod] = useState('30');
  const [hospital, setHospital] = useState('');
  const [items, setItems] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loadedAt, setLoadedAt] = useState(null);

  const days = PERIODS.find((p) => p.key === period)?.days ?? 30;

  const load = useCallback(async () => {
    setError('');
    try {
      // twice the period, so each figure can be set against the period before
      const data = await api(`/api/enquiries/analytics?days=${days ? days * 2 : 0}`);
      setItems(data.items || []);
      setNote(data.limited ? 'Showing the most recent 20,000 requests.' : '');
    } catch (e) {
      // A backend from before Booking Analytics: count the inbox list instead.
      if (/\(404\)|not found/i.test(e.message)) {
        try {
          const data = await api('/api/enquiries');
          setItems(data.items || []);
          setNote('Counting the latest 500 requests. Deploy the latest backend for complete figures.');
          return;
        } catch (e2) { setError(e2.message); }
      } else setError(e.message);
      setItems([]);
    } finally {
      setLoadedAt(new Date());
    }
  }, [days]);

  useEffect(() => { setItems(null); load(); }, [load]);

  const view = useMemo(() => {
    if (!items) return null;
    const now = new Date();
    const mine = hospital ? items.filter((i) => hospitalOf(i.hospital) === hospital) : items;
    const { current, previous } = splitPeriods(mine, { days, now });
    return summarise(current, { days, now, previous });
  }, [items, hospital, days]);

  const periodLabel = days ? `the last ${PERIODS.find((p) => p.key === period).label}` : 'all time';
  const scopeLabel = hospitalLogin ? `Kinder ${hospitalLogin}` : hospital ? `Kinder ${hospital}` : 'All hospitals';

  return (
    <div className="page an-page">
      <div className="an-toolbar">
        <div className="an-periods" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.key} role="tab" aria-selected={period === p.key}
              className={`an-period${period === p.key ? ' is-on' : ''}`} onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="an-tools">
          {!hospitalLogin && (
            <select value={hospital} onChange={(e) => setHospital(e.target.value)} aria-label="Hospital">
              <option value="">All hospitals</option>
              {HOSPITALS.map((h) => <option key={h.key} value={h.key}>Kinder {h.key}</option>)}
            </select>
          )}
          <button type="button" className="btn btn-ghost" onClick={load}><Icon name="refresh" size={15} /> Refresh</button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print / PDF</button>
        </div>
      </div>

      <p className="an-scope">
        <strong>{scopeLabel}</strong> · {periodLabel}
        {loadedAt && <span className="muted"> · updated {loadedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>}
      </p>
      {note && <div className="an-note"><Icon name="alert" size={15} /> {note}</div>}
      {error && <div className="error-banner">{error}</div>}

      {!view ? (
        <div className="an-grid">
          {[0, 1, 2, 3].map((i) => <div key={i} className="card skeleton an-skeleton" />)}
        </div>
      ) : (
        <>
          <div className="an-kpis">
            <Kpi label="Total requests" value={num(view.kpis.total.value)} trend={view.kpis.total.change}
              sub={`${num(view.kpis.perDay.value)} a day on average`} tone="an-kpi-main" />
            <Kpi label="Doctor appointments" value={num(view.kpis.appointments.value)} trend={view.kpis.appointments.change}
              sub={`${view.kpis.appointments.share}% of all requests`} />
            <Kpi label="Awaiting a call" value={num(view.kpis.awaiting.value)}
              sub={view.kpis.awaiting.value ? (
                <button type="button" className="an-link" onClick={() => goTo?.('bookings')}>Open the inbox →</button>
              ) : 'All caught up'} tone={view.kpis.awaiting.value ? 'an-kpi-alert' : 'an-kpi-good'} />
            <Kpi label="Handled" value={`${view.kpis.handled.value}%`}
              sub={`${num(view.kpis.handled.count)} contacted, confirmed or closed`} />
            <Kpi label="Appointments confirmed" value={num(view.kpis.confirmed.value)}
              sub={`${view.kpis.confirmed.share}% of appointment requests`} />
            <Kpi label="Busiest day" value={view.kpis.busiest} sub="Day of the week with most requests" />
          </div>

          {view.total === 0 ? (
            <div className="card empty-state">
              <Icon name="inbox" size={28} />
              <strong>No requests in {periodLabel}.</strong>
              <span>Choose a longer period to see the figures.</span>
            </div>
          ) : (
            <div className="an-grid">
              <Panel title="Requests over time" wide
                hint={`By ${view.timeline.unit}, by kind of request`}>
                <StackedBars buckets={view.timeline.buckets} series={TYPES} />
              </Panel>

              <Panel title="Kind of request" hint="Share of all requests">
                <Donut data={view.byType} label="requests" />
              </Panel>

              <Panel title="Where each request stands" hint="Status the team has set">
                <Donut data={view.byStatus} label="requests" />
              </Panel>

              {!hospitalLogin && !hospital && (
                <Panel title="Requests by hospital" hint="Share of all requests">
                  <Donut data={view.byHospital} label="requests" />
                </Panel>
              )}

              <Panel title="Day of the week" hint="When requests come in — the busiest day is highlighted">
                <Columns data={view.byWeekday} />
              </Panel>

              <Panel title="Top specialities" hint="Doctor appointment requests">
                <HBars data={view.bySpeciality} empty="No appointment requests in this period" />
              </Panel>

              <Panel title="Most requested doctors" hint="Doctor appointment requests">
                <HBars data={view.byDoctor} empty="No appointment requests in this period" />
              </Panel>

              {view.byTimeSlot.length > 0 && (
                <Panel title="Preferred time of day" hint="As chosen on the booking page">
                  <Columns data={view.byTimeSlot} highlightMax={false} />
                </Panel>
              )}

              {view.byPatientType.length > 0 && (
                <Panel title="New and returning patients" hint="Doctor appointment requests">
                  <Donut data={view.byPatientType} label="appointments" size={168} thickness={26} />
                </Panel>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
