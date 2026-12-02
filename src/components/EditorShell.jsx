import { useEffect, useMemo, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { ConfirmDialog, ErrorBanner, Icon, Modal, PageHeader, Spinner, StatusBadge } from './ui.jsx';
import { useToast } from './Toast.jsx';
import { fmtDateTime, fmtRelative } from '../lib/format.js';

// The common frame around every editor: status, last-published date, private-draft
// state, field-error summary, publication checks, publish/archive confirmations,
// revision-conflict handling, history and the "open public record" link.
export default function EditorShell({
  editor, title, crumbs, tabs, activeTab, onTab, children, errorTabs = {}, fields,
  history = [], onRestore, archive, publishNote, usedIn = [], extraActions, sidebar,
}) {
  const toast = useToast();
  const { entity, dirty, busy, message, conflict, errors } = editor;
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [ack, setAck] = useState(false);
  const [archiving, setArchiving] = useState(false);

  // Warn before leaving with unsaved changes (route changes and tab close).
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const checks = entity?.checks || [];
  const failedBlocking = checks.filter((c) => c.blocking && !c.ok);
  const rankingIssues = checks.filter((c) => c.scope === 'ranking' && !c.ok);
  const errorEntries = Object.entries(errors || {});

  const jump = (path) => {
    const tab = errorTabs.byPath?.(path);
    if (tab && tab !== activeTab) onTab(tab);
    setTimeout(() => {
      const el = document.querySelector(`[data-field-path="${CSS.escape(path)}"]`);
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el?.querySelector('input,textarea,select,button')?.focus({ preventScroll: true });
    }, 60);
  };

  const doPublish = async () => {
    const errs = editor.validateAll();
    if (Object.keys(errs).length) {
      setConfirmPublish(false);
      editor.setMessage({ tone: 'error', text: 'Fix the highlighted fields before publishing.' });
      return;
    }
    const e = await editor.publishNow();
    setConfirmPublish(false);
    if (e) toast('Published. Your changes are now live.', { action: e.publicUrl ? { href: e.publicUrl, label: 'Open public page' } : undefined });
  };

  const doArchive = async () => {
    setArchiving(true);
    try {
      const e = await archive.run(entity, archive.impact ? archive.impact.ineligibleListings : undefined);
      setConfirmArchive(false); setAck(false);
      if (e) { editor.setEntity(e); toast('Archived. It is now hidden from public pages.'); }
    } catch (err) { setConfirmArchive(false); editor.setMessage({ tone: 'error', text: err.message }); } finally { setArchiving(false); }
  };

  const tabErrorCount = useMemo(() => {
    const out = {};
    errorEntries.forEach(([p]) => { const t = errorTabs.byPath?.(p); if (t) out[t] = (out[t] || 0) + 1; });
    return out;
  }, [errorEntries, errorTabs]);

  if (editor.loadError) return <><PageHeader title={title || 'Editor'} /><ErrorBanner error={editor.loadError} onRetry={editor.reload} /></>;
  if (!entity || !editor.values) return <Spinner />;

  const archived = entity.status === 'archived';
  const live = !!entity.publishedAt;
  const impact = archive?.impact;

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={<>{title} <StatusBadge status={entity.status} /></>}
        subtitle={
          <span className="meta-line">
            <span><Icon name="clock" size={14} /> Last published: {live ? <strong>{fmtDateTime(entity.publishedAt)}</strong> : <em>never</em>}</span>
            <span>
              {entity.hasDraft || dirty
                ? <>Private draft{dirty ? ' · unsaved changes' : ' saved'}{entity.updatedAt && !dirty ? ` ${fmtRelative(entity.updatedAt)}` : ''}</>
                : 'No private draft'}
            </span>
            {usedIn.length > 0 && <span>Used on: {usedIn.map((u) => u.label).join(', ')}</span>}
          </span>
        }
        actions={
          <>
            {extraActions}
            {entity.publicUrl && !archived && (
              <a className="btn" href={entity.publicUrl} target="_blank" rel="noreferrer"><Icon name="external" size={15} /> Open public page</a>
            )}
            {archive && live && !archived && <button type="button" className="btn" onClick={() => setConfirmArchive(true)} disabled={!!busy}><Icon name="archive" size={15} /> Archive</button>}
            <button type="button" className="btn" onClick={editor.saveDraft} disabled={!dirty || !!busy}>{busy === 'saving' ? 'Saving…' : 'Save draft'}</button>
            <button type="button" className="btn btn-primary" onClick={() => setConfirmPublish(true)} disabled={!!busy || (!dirty && !entity.hasDraft && live && !archived)}>
              {archived ? 'Publish again' : 'Publish…'}
            </button>
          </>
        }
      />

      {conflict && (
        <div className="banner banner-warn" role="alert">
          <Icon name="warn" />
          <div>
            <strong>This item was changed by someone else.</strong> Your unsaved edits are still here.
            <div className="row gap mt">
              <button type="button" className="btn btn-sm btn-primary" onClick={editor.keepMine}>Keep my edits on the latest revision</button>
              <button type="button" className="btn btn-sm" onClick={editor.reloadServer}>Discard mine and reload server revision</button>
            </div>
          </div>
        </div>
      )}
      {message && !conflict && (
        <div className={`banner banner-${message.tone === 'error' ? 'error' : 'info'}`} role={message.tone === 'error' ? 'alert' : 'status'}>
          <Icon name={message.tone === 'error' ? 'warn' : 'check'} /><span>{message.text}</span>
        </div>
      )}
      {errorEntries.length > 0 && (
        <div className="banner banner-error" role="alert">
          <Icon name="warn" />
          <div>
            <strong>{errorEntries.length} field{errorEntries.length > 1 ? 's need' : ' needs'} attention</strong>
            <ul className="error-list">
              {errorEntries.slice(0, 8).map(([p, m]) => <li key={p}><button type="button" className="link-btn" onClick={() => jump(p)}>{m}</button></li>)}
              {errorEntries.length > 8 && <li className="muted">…and {errorEntries.length - 8} more</li>}
            </ul>
          </div>
        </div>
      )}

      <div className="editor-grid">
        <div className="editor-main">
          <div className="tabs" role="tablist">
            {tabs.map((t) => (
              <button type="button" key={t.id} role="tab" aria-selected={activeTab === t.id} className={activeTab === t.id ? 'on' : ''} onClick={() => onTab(t.id)}>
                {t.label}{tabErrorCount[t.id] ? <span className="tab-err" title="Fields need attention">{tabErrorCount[t.id]}</span> : null}
              </button>
            ))}
          </div>
          <div className="panel">{children}</div>
        </div>

        <aside className="editor-side" aria-label="Publication details">
          <section className="card">
            <h3>Publication checks</h3>
            {checks.length === 0 ? <p className="muted">No checks for this item.</p> : (
              <ul className="checks">
                {checks.map((c) => (
                  <li key={c.id} className={c.ok ? 'ok' : c.blocking ? 'bad' : 'warn'}>
                    <Icon name={c.ok ? 'check' : 'warn'} size={16} />
                    <span>{c.label}{!c.ok && c.detail ? <small>{c.detail}</small> : null}</span>
                  </li>
                ))}
              </ul>
            )}
            {dirty && <p className="help">Checks reflect the last saved draft. Save to refresh them.</p>}
          </section>
          {rankingIssues.length > 0 && (
            <section className="card card-warn">
              <h3>Not yet eligible for ranked listings</h3>
              <p className="help">This does not stop publishing, but the listing will not appear in ranked results until these are resolved.</p>
            </section>
          )}
          {sidebar}
          <section className="card">
            <h3>Publication history</h3>
            {history.length === 0 ? <p className="muted">Nothing published yet.</p> : (
              <ul className="history">
                {history.slice(0, 6).map((h) => (
                  <li key={h.revision}>
                    <div><strong>{fmtDateTime(h.publishedAt)}</strong><small>by {h.author || 'staff'}</small></div>
                    <button type="button" className="btn btn-sm" onClick={() => onRestore?.(h)}>Restore</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="help">Restoring loads that revision into your draft. You then save and publish it through the normal checks.</p>
          </section>
        </aside>
      </div>

      {confirmPublish && (
        <ConfirmDialog
          title={`Publish “${title}”?`}
          confirmLabel={dirty ? 'Save and publish' : 'Publish'}
          busy={busy === 'publishing' || busy === 'saving'}
          disabled={failedBlocking.length > 0 && !dirty}
          onConfirm={doPublish}
          onCancel={() => setConfirmPublish(false)}
        >
          <p>This replaces the live version with your draft{usedIn.length ? ` everywhere it appears (${usedIn.map((u) => u.label).join(', ')})` : ''}. The previous version stays in history.</p>
          {publishNote}
          <ul className="checks">
            {checks.filter((c) => c.blocking || !c.ok).map((c) => (
              <li key={c.id} className={c.ok ? 'ok' : c.blocking ? 'bad' : 'warn'}>
                <Icon name={c.ok ? 'check' : 'warn'} size={16} /><span>{c.label}{!c.ok && c.detail ? <small>{c.detail}</small> : null}</span>
              </li>
            ))}
          </ul>
          {failedBlocking.length > 0 && !dirty && <p className="field-error">Resolve the failing checks above before publishing.</p>}
          {dirty && <p className="help">Your unsaved edits will be saved first, then checked again.</p>}
        </ConfirmDialog>
      )}

      {confirmArchive && (
        <ConfirmDialog
          title={`Archive “${title}”?`}
          confirmLabel="Archive"
          danger
          busy={archiving}
          disabled={impact?.ineligibleListings > 0 && !ack}
          onConfirm={doArchive}
          onCancel={() => { setConfirmArchive(false); setAck(false); }}
        >
          <p>Archiving hides this from public pages, the directory, sitemap and related-record output. IDs, relationships and audit history are kept, and you can publish it again later.</p>
          {impact?.ineligibleListings > 0 && (
            <label className="confirm-check">
              <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              <span><strong>{impact.ineligibleListings} listing{impact.ineligibleListings > 1 ? 's' : ''}</strong> linked to this builder will become ineligible for ranked listings. I understand.</span>
            </label>
          )}
        </ConfirmDialog>
      )}

      {blocker.state === 'blocked' && (
        <Modal title="Leave without saving?" onClose={() => blocker.reset()} footer={<><button type="button" className="btn" onClick={() => blocker.reset()}>Stay</button><button type="button" className="btn btn-danger" onClick={() => blocker.proceed()}>Leave and discard</button></>}>
          <p>You have unsaved changes. Save your draft first to keep them.</p>
        </Modal>
      )}
    </>
  );
}
