import { useState } from 'react';
import { api } from '../api/client.js';
import { useMedia } from '../components/MediaContext.jsx';
import MediaUploader from '../components/MediaUploader.jsx';
import { EmptyState, Icon, PageHeader, Spinner } from '../components/ui.jsx';
import { useToast } from '../components/Toast.jsx';
import { fmtDate, fmtSize } from '../lib/format.js';

function AltEditor({ item, onSaved }) {
  const toast = useToast();
  const [alt, setAlt] = useState(item.alt || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setBusy(true); setErr('');
    try { await api.updateMedia(item.id, { alt }); await onSaved(); toast('Alt text saved.'); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="alt-edit">
      <input aria-label={`Alt text for ${item.name}`} placeholder="Alt text" value={alt} onChange={(e) => setAlt(e.target.value)} />
      <button type="button" className="btn btn-sm" onClick={save} disabled={busy || alt === (item.alt || '')}>Save</button>
      {err && <p className="field-error">{err}</p>}
    </div>
  );
}

export default function MediaLibrary() {
  const { items, loaded, refresh } = useMedia();
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const toast = useToast();

  const list = items.filter((m) => (!kind || m.kind === kind) && m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Media" subtitle="Reusable images and PDFs. Images need alt text; content references assets by ID, so replacing a file here never breaks a page."
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowUpload((v) => !v)}><Icon name="upload" size={15} /> Upload</button>} />
      {showUpload && <section className="card"><MediaUploader onUploaded={() => { toast('Upload complete.'); setShowUpload(false); }} /></section>}
      <div className="filters">
        <label className="filter grow"><span>Search</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" /></label>
        <label className="filter"><span>Type</span><select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All</option><option value="image">Images</option><option value="file">PDFs</option></select></label>
      </div>
      {!loaded ? <Spinner /> : list.length === 0 ? <EmptyState title="No media found">Upload an image or PDF to get started.</EmptyState> : (
        <ul className="media-grid media-grid-lg">
          {list.map((m) => (
            <li key={m.id} className="media-tile">
              {m.kind === 'image' ? <img src={m.url} alt={m.alt || ''} /> : <div className="file-chip big"><Icon name="doc" size={36} /></div>}
              <strong className="media-name">{m.name}</strong>
              <small className="muted">{fmtSize(m.size)} · {fmtDate(m.createdAt)}</small>
              {m.kind === 'image' ? <AltEditor item={m} onSaved={refresh} /> : <small className="muted">PDF{m.pages ? ` · ${m.pages} pages` : ''}</small>}
              {m.kind === 'image' && !m.alt && <small className="warn-text"><Icon name="warn" size={13} /> Missing alt text</small>}
              {m.usedBy?.length > 0 && <small className="muted">Used by: {m.usedBy.join(', ')}</small>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
