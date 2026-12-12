import { Link } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { ErrorBanner, Icon, PageHeader, Spinner, StatusBadge, EmptyState } from '../components/ui.jsx';
import { fmtRelative } from '../lib/format.js';
import { SECTIONS } from '../schema/sections.js';
import { COLLECTIONS } from '../schema/collections.js';

const linkFor = (x) => {
  if (x.collection) return `/collections/${x.collection}/${x.id}`;
  const sec = SECTIONS[x.key];
  if (!sec) return '/';
  return sec.component ? `/components/${x.key}` : `/pages/${sec.page}/${x.key}`;
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => { setError(null); api.dashboard().then(setData).catch(setError); }, []);
  useEffect(load, [load]);

  if (error) return <><PageHeader title="Dashboard" /><ErrorBanner error={error} onRetry={load} /></>;
  if (!data) return <Spinner />;

  const blockers = (data.blockers || []).filter((b) => b.blocking);
  const ranking = (data.blockers || []).filter((b) => !b.blocking);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="What needs your attention, and what changed recently." />
      <div className="dash-grid">
        <section className="card">
          <h2>Unpublished edits <span className="count-pill">{(data.unpublished || []).length}</span></h2>
          {(data.unpublished || []).length === 0 ? <EmptyState title="Everything is published">No drafts are waiting.</EmptyState> : (
            <ul className="rows">
              {(data.unpublished || []).map((u) => (
                <li key={`${u.type}-${u.key || u.id}-${u.collection || ''}`}>
                  <Link to={linkFor(u)}>
                    <span className="row-main"><strong>{u.title}</strong><small>{u.collection ? COLLECTIONS[u.collection].label : u.component ? 'Shared component' : 'Page section'}</small></span>
                    <StatusBadge status={u.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Blocking validation <span className="count-pill">{blockers.length}</span></h2>
          {blockers.length === 0 ? <EmptyState title="No blockers">All records pass their publication checks.</EmptyState> : (
            <ul className="rows">
              {blockers.map((b, i) => (
                <li key={i}><Link to={linkFor(b)}><Icon name="warn" /><span className="row-main"><strong>{b.title}</strong><small>{b.message}</small></span><Icon name="chevron" /></Link></li>
              ))}
            </ul>
          )}
          {ranking.length > 0 && (
            <>
              <h3>Not eligible for ranked listings</h3>
              <ul className="rows">
                {ranking.map((b, i) => (
                  <li key={i}><Link to={linkFor(b)}><span className="row-main"><strong>{b.title}</strong><small>{b.message}</small></span><Icon name="chevron" /></Link></li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card card-wide">
          <h2>Recent publications</h2>
          <ul className="rows">
            {(data.recent || []).map((r, i) => (
              <li key={i}><Link to={linkFor(r)}><span className="row-main"><strong>{r.title}</strong><small>{r.collection ? COLLECTIONS[r.collection].label : 'Page section'} · by {r.author || 'staff'}</small></span><small>{fmtRelative(r.publishedAt)}</small></Link></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
