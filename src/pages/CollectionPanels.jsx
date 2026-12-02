import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { Icon, StatusBadge } from '../components/ui.jsx';
import { useToast } from '../components/Toast.jsx';
import { fmtDate } from '../lib/format.js';

// ---- Research (read-only; calculations stay in the existing services) -----------------
export function ResearchPanel({ entity }) {
  const r = entity.research || {};
  const hasScore = r.score != null;
  const hasProj = !!r.projection;
  return (
    <div className="stack">
      <div className="banner banner-info"><Icon name="warn" /><span>Read-only. Grades, scores, evidence and projections come from the existing research models. Changes need the separately authorized research workflow, and ranking is derived from the model.</span></div>
      <div className="stat-row">
        <div className="stat"><small>Grade</small><strong>{r.grade || '—'}</strong></div>
        <div className="stat"><small>Score</small><strong>{hasScore ? r.score : '—'}</strong></div>
        <div className="stat"><small>Projection range (annual)</small><strong>{hasProj ? `${r.projection.low}% – ${r.projection.high}%` : '—'}</strong>{hasProj && <small>as of {fmtDate(r.projection.asOf)}</small>}</div>
      </div>
      <h3>Readiness for ranked listings</h3>
      <ul className="checks">
        <li className={hasScore ? 'ok' : 'warn'}><Icon name={hasScore ? 'check' : 'warn'} size={16} /><span>Current score{!hasScore && <small>Missing — research has not produced a current score.</small>}</span></li>
        <li className={hasProj ? 'ok' : 'warn'}><Icon name={hasProj ? 'check' : 'warn'} size={16} /><span>Current projection{!hasProj && <small>Missing — no current projection range.</small>}</span></li>
        {(entity.checks || []).filter((c) => c.id === 'rank-builder').map((c) => (
          <li key={c.id} className={c.ok ? 'ok' : 'warn'}><Icon name={c.ok ? 'check' : 'warn'} size={16} /><span>Active builder{!c.ok && <small>{c.detail}</small>}</span></li>
        ))}
      </ul>
      <h3>Evidence</h3>
      {r.evidence?.length ? <ul className="plain">{r.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul> : <p className="muted">No evidence recorded yet.</p>}
    </div>
  );
}

// ---- Related records --------------------------------------------------------------------
export function RelatedPanel({ entity, kind }) {
  const rows = entity.related?.[kind] || [];
  const target = { listings: 'projects', projects: 'projects', articles: 'articles' }[kind];
  return (
    <div className="stack">
      <p className="help">
        {kind === 'listings' && 'Listings are linked to this market by its ID. Edit them in Listing projects.'}
        {kind === 'projects' && 'Linked listings and delivery records come from the domain tables and are read-only here.'}
        {kind === 'articles' && 'Articles belong to this issue. An article is only public when its issue is live.'}
      </p>
      {rows.length === 0 ? <p className="muted">Nothing linked yet.</p> : (
        <table className="table">
          <thead><tr><th>Record</th><th>Status</th>{kind === 'projects' && <th>Delivery</th>}<th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.label}</strong></td>
                <td><StatusBadge status={r.status} /></td>
                {kind === 'projects' && <td>{r.delivery}</td>}
                <td className="right"><Link className="btn btn-sm" to={`/collections/${r.collection || target}/${r.id}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ---- Sourced price history (dedicated pricing data action) ---------------------------------
const UNITS = ['₹/sq ft', '₹/sq m'];

export function PricingPanel({ entity, onSaved }) {
  const toast = useToast();
  const [rows, setRows] = useState(() => (entity.pricing || []).map((p) => ({ ...p })));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const initial = JSON.stringify(entity.pricing || []);
  const dirty = JSON.stringify(rows) !== initial;

  const sorted = [...rows].map((r) => r.date).filter(Boolean).sort();
  const latest = sorted.at(-1);
  const age = latest ? Math.round((Date.now() - Date.parse(latest)) / 864e5) : null;

  const set = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  const save = async () => {
    setBusy(true); setError(''); setErrors({});
    try {
      const updated = await api.savePricing(entity.id, entity.revision, rows);
      onSaved(updated);
      setRows(updated.pricing.map((p) => ({ ...p })));
      toast('Price history saved.');
    } catch (e) {
      setErrors(e.fields || {}); setError(e.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <div className={`banner ${age != null && age > 90 ? 'banner-warn' : 'banner-info'}`}>
        <Icon name={age != null && age > 90 ? 'warn' : 'clock'} />
        <span>{age == null ? 'No price data yet.' : <>Latest data point: <strong>{fmtDate(latest)}</strong> ({age} days ago). {age > 90 ? 'This data is getting stale.' : 'Fresh.'}</>}</span>
      </div>
      <p className="help">Price history uses its own action and is recorded in the audit log. Every point needs a unit, a date and a source; the pricing ticker on the public site reads from this data.</p>
      {error && <div className="banner banner-error" role="alert">{error}</div>}
      <table className="table table-edit">
        <thead><tr><th>Date</th><th>Value</th><th>Unit</th><th>Source (provenance)</th><th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i}>
              <td><input type="date" aria-label={`Date, row ${i + 1}`} value={r.date || ''} onChange={(e) => set(i, 'date', e.target.value)} aria-invalid={!!errors[`points.${i}.date`]} />{errors[`points.${i}.date`] && <p className="field-error">{errors[`points.${i}.date`]}</p>}</td>
              <td><input type="number" aria-label={`Value, row ${i + 1}`} value={r.value ?? ''} onChange={(e) => set(i, 'value', e.target.value)} aria-invalid={!!errors[`points.${i}.value`]} />{errors[`points.${i}.value`] && <p className="field-error">{errors[`points.${i}.value`]}</p>}</td>
              <td><select aria-label={`Unit, row ${i + 1}`} value={r.unit || ''} onChange={(e) => set(i, 'unit', e.target.value)}><option value="">Select…</option>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>{errors[`points.${i}.unit`] && <p className="field-error">{errors[`points.${i}.unit`]}</p>}</td>
              <td><input aria-label={`Source, row ${i + 1}`} value={r.source || ''} onChange={(e) => set(i, 'source', e.target.value)} aria-invalid={!!errors[`points.${i}.source`]} />{errors[`points.${i}.source`] && <p className="field-error">{errors[`points.${i}.source`]}</p>}</td>
              <td><button type="button" className="icon-btn danger" aria-label={`Remove row ${i + 1}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}><Icon name="trash" /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row gap">
        <button type="button" className="btn btn-sm" onClick={() => setRows([...rows, { date: '', value: '', unit: '₹/sq ft', source: '' }])}><Icon name="plus" size={14} /> Add price point</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save price history'}</button>
      </div>
    </div>
  );
}
