import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import EditorShell from '../components/EditorShell.jsx';
import { FieldRenderer } from '../components/fields/controls.jsx';
import Preview from '../components/Preview.jsx';
import { PageHeader } from '../components/ui.jsx';
import useEditor from '../hooks/useEditor.js';
import { COLLECTIONS, flatFields, tabForPath } from '../schema/collections.js';
import { PricingPanel, RelatedPanel, ResearchPanel } from './CollectionPanels.jsx';

export default function CollectionEditor() {
  const { collection, id } = useParams();
  const def = COLLECTIONS[collection];
  const fields = useMemo(() => (def ? flatFields(def) : []), [def]);
  const [tab, setTab] = useState(def?.tabs[0].id);

  useEffect(() => { setTab(def?.tabs[0].id); }, [collection, id, def]);

  const load = useCallback(() => (def ? api.getRecord(collection, id) : Promise.resolve(null)), [collection, id, def]);
  const save = useCallback((rev, content) => api.saveRecordDraft(collection, id, rev, content), [collection, id]);
  const publish = useCallback((rev) => api.publishRecord(collection, id, rev), [collection, id]);
  const editor = useEditor({ load, save, publish, fields, rules: def?.rules, deps: [collection, id] });

  if (!def) return <PageHeader title="Collection not found" subtitle={<Link to="/">Back to dashboard</Link>} />;

  const entity = editor.entity;
  const title = editor.values?.[def.titleField] || entity?.title || `New ${def.singular}`;
  const tabs = [...def.tabs.map((t) => ({ id: t.id, label: t.label })), { id: 'preview', label: 'Preview' }];
  const active = tabs.some((t) => t.id === tab) ? tab : tabs[0].id;
  const current = def.tabs.find((t) => t.id === active);

  const archive = def && entity ? {
    impact: entity.impact,
    run: (e, ack) => api.archiveRecord(collection, id, e.revision, ack),
  } : null;

  const restore = async (h) => {
    try {
      const { history } = await api.recordHistory(collection, id);
      const hit = history.find((x) => x.revision === h.revision);
      if (hit) { editor.loadIntoDraft(hit.content); setTab(def.tabs[0].id); }
    } catch (e) { editor.setMessage({ tone: 'error', text: e.message }); }
  };

  const published = !!entity?.publishedAt;

  return (
    <EditorShell
      editor={editor}
      title={title}
      crumbs={<><Link to="/collections/projects">Collections</Link> / <Link to={`/collections/${collection}`}>{def.label}</Link></>}
      tabs={tabs}
      activeTab={active}
      onTab={setTab}
      errorTabs={{ byPath: (p) => tabForPath(def, p) }}
      history={entity?.history || []}
      onRestore={restore}
      archive={archive}
      publishNote={collection === 'builders' && entity?.impact?.ineligibleListings > 0 ? (
        <p className="banner banner-warn">{entity.impact.ineligibleListings} linked listing(s) depend on this builder being live.</p>
      ) : null}
    >
      {editor.values && current?.fields && (
        <FieldRenderer fields={current.fields} value={editor.values} onChange={editor.change} ctx={{ errors: editor.errors, published }} />
      )}
      {current?.kind === 'research' && entity && <ResearchPanel entity={entity} />}
      {current?.kind === 'related' && entity && <RelatedPanel entity={entity} kind={current.related} />}
      {current?.kind === 'pricing' && entity && <PricingPanel key={entity.revision} entity={entity} onSaved={editor.setEntity} />}
      {active === 'preview' && editor.values && (
        <Preview
          fields={fields.filter((f) => f.type !== 'relationship')}
          values={editor.values}
          label={`${title} — draft preview`}
          extra={collection === 'projects' ? (
            <p className="pv-meta">
              Builder: {entity.builder || '—'} · Market: {entity.market || '—'}
              {editor.values.priceSource && <> · Price source: {editor.values.priceSource}{editor.values.priceAsOf ? ` (${editor.values.priceAsOf})` : ''}</>}
            </p>
          ) : null}
        />
      )}
    </EditorShell>
  );
}
