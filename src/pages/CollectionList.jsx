import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { COLLECTIONS } from '../schema/collections.js';
import { EmptyState, ErrorBanner, Icon, PageHeader, Spinner, StatusBadge } from '../components/ui.jsx';
import { FieldRenderer } from '../components/fields/controls.jsx';
import { blankFor, validateFields } from '../schema/validate.js';
import { flatFields } from '../schema/collections.js';
import { useToast } from '../components/Toast.jsx';

function LookupFilter({ filter, value, onChange }) {
  const [opts, setOpts] = useState([]);
  useEffect(() => {
    let live = true;
    api.lookup(filter.lookup, { q: '' }).then((r) => live && setOpts(r.items)).catch(() => {});
    return () => { live = false; };
  }, [filter.lookup]);
  return (
    <label className="filter">
      <span>{filter.label}</span>
      <select value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {opts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function CollectionList() {
  const { collection } = useParams();
  const def = COLLECTIONS[collection];
  const [sp, setSp] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qInput, setQInput] = useState(sp.get('q') || '');

  const params = Object.fromEntries(sp.entries());
  const key = JSON.stringify(params);
  const load = useCallback(() => {
    setError(null);
    api.listCollection(collection, JSON.parse(key)).then(setData).catch(setError);
  }, [collection, key]);
  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => { setQInput(sp.get('q') || ''); }, [collection, sp]);

  if (!def) return <PageHeader title="Collection not found" />;

  const setParam = (k, v) => {
    const next = new URLSearchParams(sp);
    if (v) next.set(k, v); else next.delete(k);
    if (k !== 'page') next.delete('page');
    setSp(next, { replace: true });
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const page = Number(sp.get('page')) || 1;

  return (
    <>
      <PageHeader
        title={def.label}
        subtitle="Search, filter and open a record. Each record is saved, previewed and published on its own."
        actions={<Link className="btn btn-primary" to={`/collections/${collection}/new`}><Icon name="plus" size={15} /> New {def.singular}</Link>}
      />
      <form className="filters" onSubmit={(e) => { e.preventDefault(); setParam('q', qInput.trim()); }} role="search">
        <label className="filter grow"><span>Search</span><input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder={`Search ${def.label.toLowerCase()}`} /></label>
        {def.filters.map((f) => f.lookup
          ? <LookupFilter key={f.key} filter={f} value={sp.get(f.key)} onChange={(v) => setParam(f.key, v)} />
          : (
            <label className="filter" key={f.key}>
              <span>{f.label}</span>
              <select value={sp.get(f.key) || ''} onChange={(e) => setParam(f.key, e.target.value)}>
                <option value="">All</option>
                {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
        <button className="btn">Search</button>
      </form>

      {error && <ErrorBanner error={error} onRetry={load} />}
      {!data && !error && <Spinner />}
      {data && (data.items.length === 0 ? <EmptyState title="No records match">Try clearing a filter, or create a new {def.singular}.</EmptyState> : (
        <section className="card">
          <table className="table">
            <thead><tr>{def.columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Status</th><th /></tr></thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id}>
                  {def.columns.map((c) => (
                    <td key={c.key}>
                      {c.key === 'title' ? <Link to={`/collections/${collection}/${r.id}`}><strong>{r.title}</strong></Link>
                        : c.key === 'ranked' ? (r.ranked ? <span className="badge badge-live">Ranked</span> : <span className="badge badge-archived">Not ranked</span>)
                        : c.key === 'freshness' ? (r.freshness == null ? <span className="muted">No data</span> : <span className={r.freshness > 90 ? 'warn-text' : ''}>{r.freshness} days old</span>)
                        : (r[c.key] ?? <span className="muted">—</span>)}
                    </td>
                  ))}
                  <td><StatusBadge status={r.status} /></td>
                  <td className="right"><Link className="btn btn-sm" to={`/collections/${collection}/${r.id}`}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pager">
            <span className="muted">{data.total} record{data.total === 1 ? '' : 's'} · page {page} of {pages}</span>
            <span className="row gap">
              <button className="btn btn-sm" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>Previous</button>
              <button className="btn btn-sm" disabled={page >= pages} onClick={() => setParam('page', String(page + 1))}>Next</button>
            </span>
          </div>
        </section>
      ))}
    </>
  );
}

// Creating a record only creates a private draft; nothing public changes.
export function CollectionNew() {
  const { collection } = useParams();
  const def = COLLECTIONS[collection];
  if (!def) return <PageHeader title="Collection not found" />;
  return <CollectionNewForm key={collection} collection={collection} def={def} />;
}

function CollectionNewForm({ collection, def }) {
  const nav = useNavigate();
  const toast = useToast();
  const fields = def.tabs[0].fields.filter((f) => f.required || f.type === 'slug');
  const [values, setValues] = useState(() => blankFor(fields));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const onChange = (next) => {
    const titleKey = def.titleField;
    if (!slugTouched && next[titleKey] !== values[titleKey]) {
      next = { ...next, slug: String(next[titleKey] || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') };
    } else if (next.slug !== values.slug) setSlugTouched(true);
    setValues(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateFields(flatFields({ tabs: [{ fields }] }), values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setError('');
    try {
      const rec = await api.createRecord(collection, values);
      toast(`Private draft created. Nothing is public until you publish.`);
      nav(`/collections/${collection}/${rec.id}`, { replace: true });
    } catch (err) {
      setErrors(err.fields || {}); setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader crumbs={<Link to={`/collections/${collection}`}>{def.label}</Link>} title={`New ${def.singular}`} subtitle="Start with the basics. You can complete the rest in the editor — it stays a private draft until you publish." />
      <form className="card" onSubmit={submit} noValidate>
        {error && <div className="banner banner-error" role="alert">{error}</div>}
        <FieldRenderer fields={fields} value={values} onChange={onChange} ctx={{ errors }} />
        <div className="row gap mt">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create draft'}</button>
          <Link className="btn" to={`/collections/${collection}`}>Cancel</Link>
        </div>
      </form>
    </>
  );
}
