import test from 'node:test';
import assert from 'node:assert/strict';
import { summarise, splitPeriods, hospitalOf, timeSlotOf, timeline, change, rows } from '../src/analytics.mjs';

const NOW = new Date('2026-12-29T12:00:00+05:30');
const ago = (days, hour = 10) => { const d = new Date(NOW); d.setDate(d.getDate() - days); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

const items = [
  { type: 'appointment', status: 'new', hospital: 'Kinder Hospitals Kochi', doctor: 'Dr. Manoj M', speciality: 'Orthopaedics', preferredTime: 'Morning', patientType: 'New patient', createdAt: ago(0) },
  { type: 'appointment', status: 'confirmed', hospital: 'Kochi', doctor: 'Dr Manoj M', speciality: 'Orthopaedics', preferredTime: '4:30 PM', patientType: 'Existing patient', createdAt: ago(1) },
  { type: 'appointment', status: 'contacted', hospital: 'Kinder Alappuzha', doctor: 'Dr Remya', speciality: 'Paediatrics', preferredTime: 'Evening', patientType: 'New patient', createdAt: ago(2) },
  { type: 'callback', status: 'closed', hospital: 'Kinder Kollam', createdAt: ago(3) },
  { type: 'enquiry', status: 'new', hospital: '', createdAt: ago(5) },
];

test('hospitals are counted as the four Kinder hospitals', () => {
  assert.equal(hospitalOf('Kinder Hospitals Kochi'), 'Kochi');
  assert.equal(hospitalOf('Cochin'), 'Kochi');
  assert.equal(hospitalOf('Kinder Alappuzha'), 'Cherthala');
  assert.equal(hospitalOf('Kinder Aranmula'), 'Aranmula');
  assert.equal(hospitalOf(''), 'Not specified');
  assert.equal(hospitalOf('Bengaluru'), 'Other');
});

test('the preferred time is read as morning, afternoon or evening', () => {
  assert.equal(timeSlotOf('Morning (9–12)'), 'Morning');
  assert.equal(timeSlotOf('10:30 AM'), 'Morning');
  assert.equal(timeSlotOf('2:00 PM'), 'Afternoon');
  assert.equal(timeSlotOf('6 pm'), 'Evening');
  assert.equal(timeSlotOf(''), '');
});

test('the dashboard figures for a period', () => {
  const s = summarise(items, { days: 7, now: NOW, previous: items.slice(0, 2) });
  assert.equal(s.total, 5);
  assert.equal(s.kpis.total.value, 5);
  assert.equal(s.kpis.total.change, 150);
  assert.equal(s.kpis.appointments.value, 3);
  assert.equal(s.kpis.appointments.share, 60);
  assert.equal(s.kpis.awaiting.value, 2);
  assert.equal(s.kpis.handled.value, 60);
  assert.equal(s.kpis.confirmed.value, 1);
  assert.equal(s.kpis.confirmed.share, 33);
  assert.deepEqual(s.byType.map((r) => [r.key, r.value]), [['appointment', 3], ['callback', 1], ['enquiry', 1]]);
  assert.deepEqual(s.byStatus.map((r) => r.key), ['new', 'contacted', 'confirmed', 'closed']);
  assert.deepEqual(Object.fromEntries(s.byHospital.map((r) => [r.key, r.value])), { Kochi: 2, Cherthala: 1, Kollam: 1, 'Not specified': 1 });
  // "Dr. Manoj M" and "Dr Manoj M" are one doctor
  assert.deepEqual(s.byDoctor.map((r) => [r.label, r.value]), [['Dr. Manoj M', 2], ['Dr Remya', 1]]);
  assert.deepEqual(s.bySpeciality.map((r) => [r.key, r.value]), [['Orthopaedics', 2], ['Paediatrics', 1]]);
  assert.deepEqual(s.byTimeSlot.map((r) => [r.key, r.value]), [['Morning', 1], ['Evening', 2]]);
  assert.equal(s.byWeekday.length, 7);
  assert.equal(s.byWeekday.reduce((n, r) => n + r.value, 0), 5);
});

test('requests over time: every day in the period, then weeks, then months', () => {
  const week = timeline(items, { days: 7, now: NOW });
  assert.equal(week.unit, 'day');
  assert.equal(week.buckets.length, 7);
  assert.equal(week.buckets.reduce((n, b) => n + b.total, 0), 5);
  assert.equal(week.buckets.at(-1).byType.appointment, 1);
  assert.equal(timeline(items, { days: 90, now: NOW }).unit, 'week');
  assert.equal(timeline(items, { days: 365, now: NOW }).unit, 'month');
});

test('the period and the one before it', () => {
  const list = [{ createdAt: ago(1) }, { createdAt: ago(8) }, { createdAt: ago(20) }];
  const { current, previous } = splitPeriods(list, { days: 7, now: NOW });
  assert.equal(current.length, 1);
  assert.equal(previous.length, 1);
  assert.equal(splitPeriods(list, { days: 0, now: NOW }).previous, null);
  assert.equal(change(10, 5), 100);
  assert.equal(change(5, 0), null);
  assert.equal(change(0, 0), 0);
});

test('a long ranking ends with the rest added up', () => {
  const m = new Map(Array.from({ length: 11 }, (_, i) => [`S${i}`, 11 - i]));
  const r = rows(m, { top: 8 });
  assert.equal(r.length, 9);
  assert.equal(r.at(-1).label, '3 others');
  assert.equal(r.at(-1).value, 3 + 2 + 1);
});
