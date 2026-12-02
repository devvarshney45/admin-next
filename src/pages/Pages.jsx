import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorBanner, PageHeader, Spinner, StatusBadge } from '../components/ui.jsx';
import { PAGES, SECTIONS, componentKeys, pageById, sectionKeysForPage } from '../schema/sections.js';
import { fmtDate } from '../lib/format.js';

function useSections() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => { setError(null); api.listSections().then((r) => setData(r.sections)).catch(setError); }, []);
  useEffect(load, [load]);
  return { sections: data, error, reload: load };
}

// Pages list: every route in the inventory, grouped, with a roll-up status.
export function PagesList() {
  const { sections, error, reload } = useSections();
  const byKey = useMemo(() => Object.fromEntries((sections || []).map((s) => [s.key, s])), [sections]);
  if (error) return <><PageHeader title="Pages" /><ErrorBanner error={error} onRetry={reload} /></>;
  if (!sections) return <Spinner />;

  const groups = [...new Set(PAGES.map((p) => p.group))];
  return (
    <>
      <PageHeader title="Pages" subtitle="Every public page and its editable sections. Choose a page to edit it." />
      {groups.map((g) => (
        <section key={g} className="card">
          <h2>{g}</h2>
          <table className="table">
            <thead><tr><th>Page</th><th>Address</th><th>Sections</th><th>Needs attention</th></tr></thead>
            <tbody>
              {PAGES.filter((p) => p.group === g).map((p) => {
                const keys = sectionKeysForPage(p.id);
                const pending = keys.filter((k) => byKey[k] && byKey[k].status !== 'live').length;
                return (
                  <tr key={p.id}>
                    <td><Link to={`/pages/${p.id}`}><strong>{p.title}</strong></Link></td>
                    <td><code>{p.path}</code></td>
                    <td>{keys.length}</td>
                    <td>{pending ? <span className="badge badge-edits">{pending} unpublished</span> : <span className="muted">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}

function SectionTable({ keys, byKey, base }) {
  return (
    <table className="table">
      <thead><tr><th>Section</th><th>Status</th><th>Published revision</th><th>Draft</th><th /></tr></thead>
      <tbody>
        {keys.map((k) => {
          const s = byKey[k];
          return (
            <tr key={k}>
              <td><Link to={`${base}/${k}`}><strong>{SECTIONS[k].title}</strong></Link><small className="block muted">{k}</small></td>
              <td>{s ? <StatusBadge status={s.status} /> : '—'}</td>
              <td>{s?.publishedAt ? <>Rev {s.publishedRevision} · {fmtDate(s.publishedAt)}</> : <span className="muted">Never published</span>}</td>
              <td>{s?.hasDraft ? <>Rev {s.revision} (private)</> : <span className="muted">None</span>}</td>
              <td className="right"><Link className="btn btn-sm" to={`${base}/${k}`}>Edit</Link></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// One page: its sections with published and draft revisions.
export function PageDetail() {
  const { pageId } = useParams();
  const page = pageById(pageId);
  const { sections, error, reload } = useSections();
  const byKey = useMemo(() => Object.fromEntries((sections || []).map((s) => [s.key, s])), [sections]);
  if (!page) return <PageHeader title="Page not found" />;
  if (error) return <><PageHeader title={page.title} /><ErrorBanner error={error} onRetry={reload} /></>;
  if (!sections) return <Spinner />;
  const keys = sectionKeysForPage(page.id);
  return (
    <>
      <PageHeader crumbs={<Link to="/pages">Pages</Link>} title={page.title} subtitle={<>Public address <code>{page.path}</code>. Each section is saved and published on its own.</>} />
      <section className="card"><SectionTable keys={keys} byKey={byKey} base={`/pages/${page.id}`} /></section>
      {page.id === 'home' && <p className="help">Records shown in data-driven widgets (listings, markets, builders) are edited in their own collections.</p>}
      {['login', 'signup', 'account'].includes(page.id) && <p className="help">Only copy is editable here. Sign-in, sessions, OTP, payments and reports are handled by the application.</p>}
    </>
  );
}

export function ComponentsList() {
  const { sections, error, reload } = useSections();
  const byKey = useMemo(() => Object.fromEntries((sections || []).map((s) => [s.key, s])), [sections]);
  if (error) return <><PageHeader title="Shared components" /><ErrorBanner error={error} onRetry={reload} /></>;
  if (!sections) return <Spinner />;
  return (
    <>
      <PageHeader title="Shared components" subtitle="One published revision of a header, footer or notice applies everywhere it is used." />
      <section className="card"><SectionTable keys={componentKeys()} byKey={byKey} base="/components" /></section>
    </>
  );
}
