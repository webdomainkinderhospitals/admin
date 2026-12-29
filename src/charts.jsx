import React, { useState } from 'react';

// Small SVG charts for Booking Analytics — no chart library, so the admin
// stays light. Every chart also says its numbers in text (legend, labels,
// an accessible description), so nothing depends on colour alone.

const nf = new Intl.NumberFormat('en-IN');
export const num = (n) => nf.format(n);
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// A donut ("pie") with the total in the middle and a legend of counts and
// shares. Hovering a slice or a legend row lights it up.
export function Donut({ data = [], label = 'Total', size = 188, thickness = 30 }) {
  const [active, setActive] = useState(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const shownItem = active != null ? data[active] : null;
  const description = data.map((d) => `${d.label}: ${d.value} (${pct(d.value, total)}%)`).join(', ');

  if (!total) return <EmptyChart />;
  return (
    <div className="an-donut">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`${label} ${total}. ${description}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f0ebf8" strokeWidth={thickness} />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            // a hair of space between slices, unless there is only one
            const gap = data.length > 1 && len > 4 ? 2 : 0;
            const el = (
              <circle key={d.key} cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={d.color} strokeWidth={active === i ? thickness + 6 : thickness}
                strokeDasharray={`${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}`} strokeDashoffset={-offset}
                className="an-slice" opacity={active == null || active === i ? 1 : 0.35}
                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
                <title>{`${d.label}: ${num(d.value)} (${pct(d.value, total)}%)`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </g>
        <text x="50%" y="47%" textAnchor="middle" className="an-donut-num">
          {num(shownItem ? shownItem.value : total)}
        </text>
        <text x="50%" y="60%" textAnchor="middle" className="an-donut-label">
          {shownItem ? `${pct(shownItem.value, total)}%` : label}
        </text>
      </svg>
      <ul className="an-legend">
        {data.map((d, i) => (
          <li key={d.key} className={active === i ? 'is-on' : ''} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
            <span className="an-swatch" style={{ background: d.color }} />
            <span className="an-legend-label">{d.label}</span>
            <strong>{num(d.value)}</strong>
            <small>{pct(d.value, total)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Requests over time as stacked columns, one colour per kind of request.
export function StackedBars({ buckets = [], series = [], height = 240 }) {
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const W = 760, H = height, padL = 36, padR = 8, padT = 12, padB = 30;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const step = innerW / Math.max(1, buckets.length);
  const barW = Math.max(3, Math.min(42, step * 0.66));
  // keep the axis readable: label at most ~12 columns
  const every = Math.max(1, Math.ceil(buckets.length / 12));
  const y = (v) => padT + innerH - (v / top) * innerH;
  const hover = active != null ? buckets[active] : null;

  if (!buckets.some((b) => b.total)) return <EmptyChart />;
  return (
    <div className="an-bars-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="an-bars" role="img"
        aria-label={`Requests over time: ${buckets.map((b) => `${b.long} ${b.total}`).join(', ')}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className={t === 0 ? 'an-axis' : 'an-gridline'} />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="an-tick">{num(t)}</text>
          </g>
        ))}
        {buckets.map((b, i) => {
          const x = padL + i * step + (step - barW) / 2;
          let acc = 0;
          return (
            <g key={b.at} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className="an-col">
              <rect x={padL + i * step} y={padT} width={step} height={innerH} fill="transparent" />
              {series.map((s) => {
                const v = b.byType[s.key] || 0;
                if (!v) return null;
                const y0 = y(acc), y1 = y(acc + v);
                acc += v;
                return <rect key={s.key} x={x} y={y1} width={barW} height={Math.max(0, y0 - y1)} fill={s.color}
                  opacity={active == null || active === i ? 1 : 0.45} rx={acc === b.total ? Math.min(4, barW / 3) : 0} />;
              })}
              {i % every === 0 && (
                <text x={x + barW / 2} y={H - 10} textAnchor="middle" className="an-tick">{b.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="an-bars-foot">
        <ul className="an-legend an-legend-row">
          {series.map((s) => (
            <li key={s.key}><span className="an-swatch" style={{ background: s.color }} /><span className="an-legend-label">{s.label}</span></li>
          ))}
        </ul>
        <div className="an-hover" aria-live="polite">
          {hover ? (
            <>
              <strong>{hover.long}</strong>
              <span>{num(hover.total)} request{hover.total === 1 ? '' : 's'}</span>
              {series.filter((s) => hover.byType[s.key]).map((s) => (
                <span key={s.key}><i className="an-swatch" style={{ background: s.color }} />{num(hover.byType[s.key])}</span>
              ))}
            </>
          ) : <span className="muted">Point at a column for its figures</span>}
        </div>
      </div>
    </div>
  );
}

// Upright columns with their value on top (days of the week, times of day).
export function Columns({ data = [], height = 200, color = '#6d49c9', highlightMax = true }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 420, H = height, padT = 22, padB = 28, padX = 6;
  const innerH = H - padT - padB;
  const step = (W - padX * 2) / Math.max(1, data.length);
  const barW = Math.min(44, step * 0.62);
  if (!data.some((d) => d.value)) return <EmptyChart />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="an-columns" role="img"
      aria-label={data.map((d) => `${d.label} ${d.value}`).join(', ')}>
      <line x1={padX} x2={W - padX} y1={padT + innerH} y2={padT + innerH} className="an-axis" />
      {data.map((d, i) => {
        const h = (d.value / max) * innerH;
        const x = padX + i * step + (step - barW) / 2;
        const isMax = highlightMax && d.value === max;
        return (
          <g key={d.key}>
            <rect x={x} y={padT + innerH - h} width={barW} height={h} rx="5"
              fill={highlightMax ? color : (d.color || color)} opacity={highlightMax && !isMax ? 0.42 : 1}>
              <title>{`${d.label}: ${num(d.value)}`}</title>
            </rect>
            <text x={x + barW / 2} y={padT + innerH - h - 6} textAnchor="middle" className="an-col-value">{d.value ? num(d.value) : ''}</text>
            <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="an-tick">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

// A ranking as horizontal bars: label, bar, count and share.
export function HBars({ data = [], total, empty = 'No requests in this period' }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const whole = total ?? data.reduce((n, d) => n + d.value, 0);
  if (!data.some((d) => d.value)) return <EmptyChart text={empty} />;
  return (
    <ol className="an-hbars">
      {data.map((d, i) => (
        <li key={d.key}>
          <span className="an-rank">{d.key === '__others' ? '' : i + 1}</span>
          <span className="an-hbar-label" title={d.label}>{d.label}</span>
          <span className="an-hbar-track">
            <span className="an-hbar-fill" style={{ width: `${(d.value / max) * 100}%`, background: d.color }} />
          </span>
          <strong>{num(d.value)}</strong>
          <small>{pct(d.value, whole)}%</small>
        </li>
      ))}
    </ol>
  );
}

export function EmptyChart({ text = 'No requests in this period' }) {
  return <div className="an-empty">{text}</div>;
}

// 0, a round step, …, at or above max.
function niceTicks(max) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || pow * 10;
  const s = Math.max(1, Math.ceil(step));
  const out = [];
  for (let v = 0; v < max + s; v += s) { out.push(v); if (v >= max) break; }
  return out;
}
