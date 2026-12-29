// Booking Analytics: the figures behind the dashboard, from the requests the
// website sent (appointments, call-backs, enquiries, feedback). Pure
// functions, so the numbers can be tested without a browser.

export const TYPES = [
  { key: 'appointment', label: 'Doctor appointments', color: '#6d49c9' },
  { key: 'callback', label: 'Call-back requests', color: '#f26d8b' },
  { key: 'enquiry', label: 'Enquiries', color: '#2a9d8f' },
  { key: 'feedback', label: 'Feedback', color: '#e0a526' },
];

export const STATUSES = [
  { key: 'new', label: 'New — awaiting call', color: '#f26d8b' },
  { key: 'contacted', label: 'Contacted', color: '#e0a526' },
  { key: 'confirmed', label: 'Confirmed', color: '#1e8e5a' },
  { key: 'closed', label: 'Closed', color: '#9a92ab' },
];

// The four hospitals, as the website names them in a request ("Kinder
// Kochi", "Kinder Hospitals Kochi", "Kinder Alappuzha" …). The Alappuzha
// clinic is part of Kinder Cherthala — the same rule as the hospital logins.
export const HOSPITALS = [
  { key: 'Kochi', places: ['kochi', 'cochin'], color: '#6d49c9' },
  { key: 'Cherthala', places: ['cherthala', 'alappuzha'], color: '#2a9d8f' },
  { key: 'Aranmula', places: ['aranmula'], color: '#e0a526' },
  { key: 'Kollam', places: ['kollam'], color: '#f26d8b' },
];
export const OTHER_COLOR = '#b7afc8';
export const NO_HOSPITAL = 'Not specified';

export const PERIODS = [
  { key: '7', label: '7 days', days: 7 },
  { key: '30', label: '30 days', days: 30 },
  { key: '90', label: '90 days', days: 90 },
  { key: '365', label: '12 months', days: 365 },
  { key: 'all', label: 'All time', days: 0 },
];

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY = 86400000;

export function hospitalOf(text) {
  const t = String(text || '').toLowerCase();
  if (!t.trim()) return NO_HOSPITAL;
  return HOSPITALS.find((h) => h.places.some((p) => t.includes(p)))?.key || 'Other';
}

// The request's time of day, from the slot the patient chose ("Morning",
// "10:30 AM", "Evening (4–7 pm)" …).
export function timeSlotOf(text) {
  const t = String(text || '').toLowerCase().trim();
  if (!t) return '';
  if (/morning|\bam\b|a\.m/.test(t)) return 'Morning';
  if (/afternoon|noon/.test(t)) return 'Afternoon';
  if (/evening|night|\bpm\b|p\.m/.test(t)) {
    const h = Number((t.match(/\b(\d{1,2})(?::\d{2})?\s*(?:pm|p\.m)/) || [])[1]);
    return h && h < 4 ? 'Afternoon' : 'Evening';
  }
  return 'Other';
}

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
// "Dr Manoj M" and "Dr. Manoj M" are the same doctor.
const doctorKey = (s) => clean(s).toLowerCase().replace(/^dr\.?\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();

function countBy(items, keyOf) {
  const m = new Map();
  for (const it of items) {
    const k = keyOf(it);
    if (!k) continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

// Rows for a chart: [{ key, label, value, color }], biggest first unless an
// order is given; past `top`, the rest are added up as "Others".
export function rows(map, { order, labels = {}, colors = {}, top = 0, fallbackColor = OTHER_COLOR } = {}) {
  let list = order
    ? order.map((k) => ({ key: k, value: map.get(k) || 0 }))
    : [...map.entries()].map(([key, value]) => ({ key, value })).sort((a, b) => b.value - a.value || String(a.key).localeCompare(String(b.key)));
  if (top && list.length > top) {
    const rest = list.slice(top).reduce((n, r) => n + r.value, 0);
    list = [...list.slice(0, top), { key: '__others', value: rest, label: `${list.length - top} others` }];
  }
  return list.map((r) => ({ ...r, label: r.label || labels[r.key] || r.key, color: colors[r.key] || fallbackColor }));
}

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const startOfWeek = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const startOfMonth = (d) => { const x = startOfDay(d); x.setDate(1); return x; };
const fmt = (d, opts) => d.toLocaleDateString('en-IN', opts);

// Requests over time: by day up to a month, by week up to four months, by
// month beyond. Every bucket in the window is present, so quiet days show.
export function timeline(items, { days, now = new Date() }) {
  const end = new Date(now);
  let start;
  if (days) start = new Date(end.getTime() - (days - 1) * DAY);
  else {
    const first = items.reduce((m, it) => Math.min(m, new Date(it.createdAt).getTime()), end.getTime());
    start = new Date(first);
  }
  const span = Math.round((startOfDay(end) - startOfDay(start)) / DAY) + 1;
  const unit = span <= 31 ? 'day' : span <= 120 ? 'week' : 'month';
  const floor = unit === 'day' ? startOfDay : unit === 'week' ? startOfWeek : startOfMonth;
  const next = (d) => {
    const x = new Date(d);
    if (unit === 'day') x.setDate(x.getDate() + 1);
    else if (unit === 'week') x.setDate(x.getDate() + 7);
    else x.setMonth(x.getMonth() + 1);
    return x;
  };
  const buckets = [];
  for (let d = floor(start); d <= end; d = next(d)) {
    const label = unit === 'month' ? fmt(d, { month: 'short', year: '2-digit' })
      : unit === 'week' ? fmt(d, { day: 'numeric', month: 'short' })
      : fmt(d, { day: 'numeric', month: 'short' });
    const long = unit === 'month' ? fmt(d, { month: 'long', year: 'numeric' })
      : unit === 'week' ? `Week of ${fmt(d, { day: 'numeric', month: 'long' })}`
      : fmt(d, { weekday: 'short', day: 'numeric', month: 'long' });
    buckets.push({ at: d.getTime(), label, long, total: 0, byType: Object.fromEntries(TYPES.map((t) => [t.key, 0])) });
  }
  for (const it of items) {
    const at = floor(new Date(it.createdAt)).getTime();
    const b = buckets.find((x) => x.at === at);
    if (!b) continue;
    b.total++;
    const type = TYPES.some((t) => t.key === it.type) ? it.type : 'enquiry';
    b.byType[type]++;
  }
  return { unit, buckets };
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// Change against the period before, as a whole percentage (null when there
// is nothing to compare with).
export function change(now, before) {
  if (before == null) return null;
  if (!before) return now ? null : 0;
  return Math.round(((now - before) / before) * 100);
}

// Everything the dashboard shows, for the requests of one period. `previous`
// is the period just before it, for the up/down figures.
export function summarise(items = [], { days = 30, now = new Date(), previous = null } = {}) {
  const total = items.length;
  const appointments = items.filter((i) => i.type === 'appointment');
  const byStatus = countBy(items, (i) => i.status);
  const awaiting = byStatus.get('new') || 0;
  const handled = total - awaiting;
  const confirmed = byStatus.get('confirmed') || 0;

  const byWeekday = countBy(items, (i) => WEEKDAYS[(new Date(i.createdAt).getDay() + 6) % 7]);
  const busiest = rows(byWeekday, { order: WEEKDAYS }).reduce((best, r) => (r.value > (best?.value || 0) ? r : best), null);

  // A doctor is counted under the name first written for them.
  const doctorNames = new Map();
  for (const a of appointments) { const k = doctorKey(a.doctor); if (k && !doctorNames.has(k)) doctorNames.set(k, clean(a.doctor)); }

  const span = days || Math.max(1, Math.round((new Date(now) - items.reduce((m, it) => Math.min(m, new Date(it.createdAt).getTime()), new Date(now).getTime())) / DAY) + 1);
  const prevTotal = previous ? previous.length : null;
  const prevAppointments = previous ? previous.filter((i) => i.type === 'appointment').length : null;

  return {
    total,
    kpis: {
      total: { value: total, change: change(total, prevTotal) },
      appointments: { value: appointments.length, change: change(appointments.length, prevAppointments), share: pct(appointments.length, total) },
      awaiting: { value: awaiting, share: pct(awaiting, total) },
      handled: { value: pct(handled, total), count: handled },
      confirmed: { value: confirmed, share: pct(confirmed, appointments.length) },
      perDay: { value: total ? Math.round((total / span) * 10) / 10 : 0 },
      busiest: busiest && busiest.value ? busiest.key : '—',
    },
    byType: rows(countBy(items, (i) => i.type), { order: TYPES.map((t) => t.key), labels: Object.fromEntries(TYPES.map((t) => [t.key, t.label])), colors: Object.fromEntries(TYPES.map((t) => [t.key, t.color])) }).filter((r) => r.value),
    byStatus: rows(byStatus, { order: STATUSES.map((s) => s.key), labels: Object.fromEntries(STATUSES.map((s) => [s.key, s.label])), colors: Object.fromEntries(STATUSES.map((s) => [s.key, s.color])) }).filter((r) => r.value),
    byHospital: rows(countBy(items, (i) => hospitalOf(i.hospital)), { colors: Object.fromEntries(HOSPITALS.map((h) => [h.key, h.color])) }),
    bySpeciality: rows(countBy(appointments, (i) => clean(i.speciality)), { top: 8, colors: {}, fallbackColor: '#6d49c9' }),
    byDoctor: rows(countBy(appointments, (i) => doctorNames.get(doctorKey(i.doctor))), { top: 8, fallbackColor: '#6d49c9' }),
    byWeekday: rows(byWeekday, { order: WEEKDAYS, fallbackColor: '#6d49c9' }),
    byTimeSlot: rows(countBy(appointments, (i) => timeSlotOf(i.preferredTime)), { order: ['Morning', 'Afternoon', 'Evening', 'Other'], colors: { Morning: '#e0a526', Afternoon: '#f26d8b', Evening: '#6d49c9', Other: OTHER_COLOR } }).filter((r) => r.value),
    byPatientType: rows(countBy(appointments, (i) => clean(i.patientType)), { colors: {}, fallbackColor: '#6d49c9' }).map((r, i) => ({ ...r, color: ['#6d49c9', '#2a9d8f', '#e0a526', '#f26d8b', OTHER_COLOR][i] || OTHER_COLOR })),
    timeline: timeline(items, { days, now }),
  };
}

// The period's requests and the ones just before it, from one list fetched
// for twice the period.
export function splitPeriods(items = [], { days, now = new Date() }) {
  if (!days) return { current: items, previous: null };
  const cut = new Date(now).getTime() - days * DAY;
  const floor = cut - days * DAY;
  const current = [], previous = [];
  for (const it of items) {
    const t = new Date(it.createdAt).getTime();
    if (t >= cut) current.push(it);
    else if (t >= floor) previous.push(it);
  }
  return { current, previous };
}
