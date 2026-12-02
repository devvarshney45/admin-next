import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import EditorShell from '../components/EditorShell.jsx';
import { FieldRenderer } from '../components/fields/controls.jsx';
import Preview from '../components/Preview.jsx';
import { PageHeader } from '../components/ui.jsx';
import useEditor from '../hooks/useEditor.js';
import { SECTIONS, pageById } from '../schema/sections.js';

// Page-section and shared-component editor. Same screen for both: the schema for
// the key decides which typed controls appear.
export default function SectionEditor() {
  const { key } = useParams();
  const def = SECTIONS[key];
  const [tab, setTab] = useState('edit');

  useEffect(() => { setTab('edit'); }, [key]);

  const load = useCallback(() => (def ? api.getSection(key) : Promise.resolve(null)), [key, def]);
  const save = useCallback((rev, content) => api.saveSectionDraft(key, rev, content), [key]);
  const publish = useCallback((rev) => api.publishSection(key, rev), [key]);
  const editor = useEditor({ load, save, publish, fields: def?.fields || [], deps: [key] });

  if (!def) return <PageHeader title="Section not found" subtitle={<Link to="/pages">Back to pages</Link>} />;

  const page = def.page ? pageById(def.page) : null;
  const crumbs = def.component
    ? <Link to="/components">Shared components</Link>
    : <><Link to="/pages">Pages</Link> / <Link to={`/pages/${page?.id}`}>{page?.title}</Link></>;

  const restore = async () => {
    const { history } = await api.sectionHistory(key);
    return history;
  };

  return (
    <EditorShell
      editor={editor}
      title={def.title}
      crumbs={crumbs}
      tabs={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]}
      activeTab={tab}
      onTab={setTab}
      errorTabs={{ byPath: () => 'edit' }}
      history={editor.entity?.history || []}
      usedIn={editor.entity?.usedIn || []}
      onRestore={async (h) => {
        try {
          const all = await restore();
          const hit = all.find((x) => x.revision === h.revision);
          if (hit) { editor.loadIntoDraft(hit.content); setTab('edit'); }
        } catch (e) { editor.setMessage({ tone: 'error', text: e.message }); }
      }}
      publishNote={def.component && <p className="banner banner-info">Shared component: this change goes live on every page that uses it.</p>}
    >
      {tab === 'edit' && editor.values && (
        <FieldRenderer fields={def.fields} value={editor.values} onChange={editor.change} ctx={{ errors: editor.errors }} />
      )}
      {tab === 'preview' && editor.values && <Preview fields={def.fields} values={editor.values} label={`${def.title} — draft preview`} />}
    </EditorShell>
  );
}
