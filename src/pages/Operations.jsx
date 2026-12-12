import { useCallback, useEffect, useState } from 'react';
import { PageHeader, ErrorBanner, Spinner, EmptyState } from '../components/ui.jsx';

async function fetchAdmin(path, options) {
  const res = await fetch(path, { credentials: 'include', ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Request failed (${res.status})`);
  }
  return res.json();
}

export function OpsOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    fetchAdmin('/api/admin/analytics/dashboard').then(setData).catch(setError);
  }, []);
  useEffect(load, [load]);

  if (error) return <><PageHeader title="Operations Overview" /><ErrorBanner error={error} onRetry={load} /></>;
  if (!data) return <Spinner />;

  return (
    <>
      <PageHeader title="Operations Overview" subtitle="Live operational metrics from the backend." />
      <div className="dash-grid">
        <section className="card"><h2>Total requests</h2><p style={{ fontSize: '2rem', margin: 0 }}>{data.totalRequests}</p></section>
        <section className="card"><h2>Delivered reports</h2><p style={{ fontSize: '2rem', margin: 0 }}>{data.deliveredReports}</p></section>
        <section className="card"><h2>Revenue (INR)</h2><p style={{ fontSize: '2rem', margin: 0 }}>₹{((data.revenuePaise || 0) / 100).toLocaleString('en-IN')}</p></section>
        <section className="card"><h2>Market coverage</h2><p style={{ fontSize: '2rem', margin: 0 }}>{data.marketCoverage}</p></section>
        <section className="card"><h2>Open enquiries</h2><p style={{ fontSize: '2rem', margin: 0 }}>{data.openEnquiries}</p></section>
      </div>
    </>
  );
}

export function OpsTable({ title, subtitle, endpoint }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    fetchAdmin(endpoint).then((d) => setItems(d.items || [])).catch(setError);
  }, [endpoint]);
  useEffect(load, [load]);

  if (error) return <><PageHeader title={title} /><ErrorBanner error={error} onRetry={load} /></>;
  if (!items) return <Spinner />;

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <section className="card">
        {items.length === 0 ? (
          <EmptyState title={`No ${title.toLowerCase()} yet`}>Records will appear here as they arrive.</EmptyState>
        ) : (
          <ul className="rows">
            {items.map((item, idx) => (
              <li key={item.id || idx} style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--border, #2a2a2a)' }}>
                <div className="row-main">
                  <strong>{item.title || item.name || item.email || item.status || `Record #${item.id || idx + 1}`}</strong>
                  <small>{item.status ? `Status: ${item.status} · ` : ''}{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
