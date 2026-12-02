import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client.js';
import { useMedia } from '../MediaContext.jsx';
import MediaUploader from '../MediaUploader.jsx';
import { Icon, Modal, Spinner } from '../ui.jsx';
import { RichText } from '../../lib/richtext.jsx';
import { blankFor } from '../../schema/validate.js';
import { fmtSize } from '../../lib/format.js';

const idFor = (path) => `f-${path.replace(/\./g, '-')}`;

// Wrapper: label, help, error. Every control reports its error under the label.
export function Control({ field, path, error, children, inline }) {
  const id = idFor(path);
  return (
    <div className={`field ${error ? 'has-error' : ''} ${inline ? 'field-inline' : ''}`} data-field-path={path}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="req" title="Required to publish">required</span>}
      </label>
      {children}
      {field.help && !error && <p className="help">{field.help}</p>}
      {error && <p className="field-error" role="alert" id={`${id}-err`}>{error}</p>}
    </div>
  );
}

function inputProps(field, path, error, extra = {}) {
  return { id: idFor(path), 'aria-invalid': !!error, 'aria-describedby': error ? `${idFor(path)}-err` : undefined, ...extra };
}

// ---- Rich text (Markdown subset) with live preview --------------------------------
export function RichTextControl({ field, path, value = '', onChange, error }) {
  const ref = useRef(null);
  const [showPreview, setShowPreview] = useState(false);

  const wrap = (before, after = before, placeholder = 'text') => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart; const e = el.selectionEnd;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  };
  const linePrefix = (prefix) => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart;
    const start = value.lastIndexOf('\n', s - 1) + 1;
    onChange(value.slice(0, start) + prefix + value.slice(start));
    requestAnimationFrame(() => el.focus());
  };
  const link = () => {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart; const e = el.selectionEnd;
    const label = value.slice(s, e) || 'link text';
    const next = `${value.slice(0, s)}[${label}](https://)${value.slice(e)}`;
    onChange(next);
    const urlStart = s + label.length + 3;
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(urlStart, urlStart + 8); });
  };

  return (
    <Control field={field} path={path} error={error}>
      <div className={`richtext ${error ? 'is-invalid' : ''}`}>
        <div className="rt-toolbar" role="toolbar" aria-label="Formatting">
          <button type="button" className="icon-btn" onClick={() => linePrefix('## ')} title="Heading" aria-label="Heading"><Icon name="heading" /></button>
          <button type="button" className="icon-btn" onClick={() => wrap('**')} title="Bold" aria-label="Bold"><Icon name="bold" /></button>
          <button type="button" className="icon-btn" onClick={() => wrap('*')} title="Italic" aria-label="Italic"><Icon name="italic" /></button>
          <button type="button" className="icon-btn" onClick={link} title="Link" aria-label="Link"><Icon name="link" /></button>
          <button type="button" className="icon-btn" onClick={() => linePrefix('- ')} title="Bulleted list" aria-label="Bulleted list"><Icon name="list" /></button>
          <span className="spacer" />
          <button type="button" className={`btn btn-sm ${showPreview ? 'btn-primary' : ''}`} onClick={() => setShowPreview((v) => !v)} aria-pressed={showPreview}>
            <Icon name="eye" size={14} /> {showPreview ? 'Edit' : 'Preview'}
          </button>
        </div>
        {showPreview ? (
          <div className="rt-preview"><RichText value={value} /></div>
        ) : (
          <textarea ref={ref} rows={field.rows || 8} value={value} onChange={(e) => onChange(e.target.value)} {...inputProps(field, path, error)} />
        )}
      </div>
    </Control>
  );
}

// ---- Image / file picker ----------------------------------------------------------
export function MediaControl({ field, path, value, onChange, error }) {
  const { byId } = useMedia();
  const [open, setOpen] = useState(false);
  const item = value ? byId(value) : null;
  const kind = field.type === 'file' ? 'file' : 'image';

  return (
    <Control field={field} path={path} error={error}>
      <div className="media-field" id={idFor(path)} tabIndex={-1}>
        {value && !item && <p className="field-error">This {kind} is not available (missing or not fully uploaded). Choose another.</p>}
        {item ? (
          <div className="media-current">
            {kind === 'image' ? <img src={item.url} alt={item.alt || ''} /> : <div className="file-chip"><Icon name="doc" size={26} /></div>}
            <div className="media-meta">
              <strong>{item.name}</strong>
              <span className="muted">{fmtSize(item.size)}</span>
              {kind === 'image' && (item.alt ? <span className="muted">Alt: {item.alt}</span> : <span className="warn-text"><Icon name="warn" size={14} /> No alt text — add it in Media</span>)}
            </div>
          </div>
        ) : !value && <p className="muted">No {kind} selected.</p>}
        <div className="row gap">
          <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>{value ? 'Replace' : `Choose ${kind}`}</button>
          {value && <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
      {open && <MediaPicker kind={kind} onClose={() => setOpen(false)} onPick={(m) => { onChange(m.id); setOpen(false); }} />}
    </Control>
  );
}

export function MediaPicker({ kind, onPick, onClose }) {
  const { items, loaded } = useMedia();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('library');
  const list = items.filter((m) => m.status === 'complete' && m.kind === kind && m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal title={kind === 'file' ? 'Choose a PDF' : 'Choose an image'} onClose={onClose} wide>
      <div className="tabs-mini" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>Library</button>
        <button type="button" role="tab" aria-selected={tab === 'upload'} className={tab === 'upload' ? 'on' : ''} onClick={() => setTab('upload')}>Upload new</button>
      </div>
      {tab === 'upload' ? (
        <MediaUploader kind={kind} onUploaded={(m) => onPick(m)} />
      ) : !loaded ? <Spinner /> : (
        <>
          <input className="search-input" placeholder="Search by file name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" />
          {list.length === 0 ? <p className="muted">Nothing matches. Upload a new one.</p> : (
            <ul className="media-grid">
              {list.map((m) => (
                <li key={m.id}>
                  <button type="button" className="media-card" onClick={() => onPick(m)}>
                    {m.kind === 'image' ? <img src={m.url} alt="" /> : <div className="file-chip"><Icon name="doc" size={30} /></div>}
                    <span className="media-name">{m.name}</span>
                    {m.kind === 'image' && !m.alt && <span className="warn-text">No alt text</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Modal>
  );
}

// ---- Relationship picker (authorised lookup, human-readable labels) -----------------
const labelCache = new Map();

export function RelationshipControl({ field, path, value, onChange, error }) {
  const [label, setLabel] = useState(labelCache.get(`${field.target}:${value}`) || null);
  const [hint, setHint] = useState('');
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [fail, setFail] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    let live = true;
    if (!value) { setLabel(null); setHint(''); return undefined; }
    const key = `${field.target}:${value}`;
    if (labelCache.has(key)) { setLabel(labelCache.get(key)); }
    api.lookup(field.target, { id: value }).then((r) => {
      const hit = r.items[0];
      if (!live) return;
      if (hit) { labelCache.set(key, hit.label); setLabel(hit.label); setHint(hit.hint || ''); } else { setLabel(null); setHint(''); }
    }).catch(() => {});
    return () => { live = false; };
  }, [value, field.target]);

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    setFail('');
    const t = setTimeout(() => {
      api.lookup(field.target, { q }).then((r) => live && setResults(r.items)).catch((e) => live && setFail(e.message));
    }, 150);
    return () => { live = false; clearTimeout(t); };
  }, [q, open, field.target]);

  useEffect(() => {
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <Control field={field} path={path} error={error}>
      <div className="rel" ref={wrapRef}>
        {value && !open ? (
          <div className="rel-selected">
            <span className="chip">{label || 'Unavailable record'}</span>
            {hint && <span className="warn-text"><Icon name="warn" size={14} /> {hint}</span>}
            <button type="button" className="btn btn-sm" onClick={() => { setOpen(true); setQ(''); }}>Change</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange('')}>Clear</button>
          </div>
        ) : (
          <>
            <input
              {...inputProps(field, path, error)}
              role="combobox"
              aria-expanded={open}
              aria-controls={`${idFor(path)}-list`}
              placeholder="Search by name…"
              value={q}
              onFocus={() => setOpen(true)}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              autoComplete="off"
            />
            {open && (
              <ul className="rel-list" id={`${idFor(path)}-list`} role="listbox">
                {fail && <li className="rel-empty field-error">{fail}</li>}
                {!fail && !results && <li className="rel-empty">Searching…</li>}
                {!fail && results?.length === 0 && <li className="rel-empty">No matches</li>}
                {results?.map((r) => (
                  <li key={r.id} role="option" aria-selected={r.id === value}>
                    <button type="button" onClick={() => { labelCache.set(`${field.target}:${r.id}`, r.label); setLabel(r.label); setHint(r.hint || ''); onChange(r.id); setOpen(false); }}>
                      {r.label} {r.hint && <span className="muted"> · {r.hint}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Control>
  );
}

// ---- Repeatable rows -----------------------------------------------------------------
export function ListControl({ field, path, value, onChange, error, ctx }) {
  const rows = Array.isArray(value) ? value : [];
  const move = (i, d) => {
    const next = [...rows];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const atMax = field.max && rows.length >= field.max;
  return (
    <fieldset className={`list ${error ? 'has-error' : ''}`} data-field-path={path}>
      <legend>
        {field.label}
        {field.required && <span className="req">required</span>}
        <span className="muted"> · {rows.length}{field.max ? ` / ${field.max}` : ''}</span>
      </legend>
      {field.help && <p className="help">{field.help}</p>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {rows.length === 0 && <p className="muted">No {field.itemLabel || 'item'}s yet.</p>}
      <ol className="list-rows">
        {rows.map((row, i) => (
          <li key={i} className="list-row">
            <div className="list-row-head">
              <span className="row-title">{field.itemLabel || 'Item'} {i + 1}</span>
              <span className="row-tools">
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${field.itemLabel || 'item'} ${i + 1} up`}><Icon name="up" /></button>
                <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${field.itemLabel || 'item'} ${i + 1} down`}><Icon name="down" /></button>
                <button type="button" className="icon-btn danger" onClick={() => onChange(rows.filter((_, k) => k !== i))} aria-label={`Remove ${field.itemLabel || 'item'} ${i + 1}`}><Icon name="trash" /></button>
              </span>
            </div>
            <FieldRenderer fields={field.fields} value={row} onChange={(r) => onChange(rows.map((x, k) => (k === i ? r : x)))} base={`${path}.${i}`} ctx={ctx} />
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-sm" disabled={atMax} onClick={() => onChange([...rows, blankFor(field.fields)])}>
        <Icon name="plus" size={14} /> Add {field.itemLabel || 'item'}
      </button>
    </fieldset>
  );
}

// ---- Dispatcher ------------------------------------------------------------------------
export function FieldRenderer({ fields, value, onChange, base = '', ctx = {} }) {
  const data = value || {};
  const set = (name, v) => onChange({ ...data, [name]: v });
  return (
    <div className="fields">
      {fields.map((f) => {
        const path = base ? `${base}.${f.name}` : f.name;
        const v = data[f.name];
        const error = ctx.errors?.[path];
        const locked = f.lockAfterPublish && ctx.published;
        const common = { field: f, path, error };

        switch (f.type) {
          case 'group':
            return (
              <fieldset className="group" key={f.name} data-field-path={path}>
                <legend>{f.label}</legend>
                {f.help && <p className="help">{f.help}</p>}
                <FieldRenderer fields={f.fields} value={v} onChange={(nv) => set(f.name, nv)} base={path} ctx={ctx} />
              </fieldset>
            );
          case 'list':
            return <ListControl key={f.name} {...common} value={v} onChange={(nv) => set(f.name, nv)} ctx={ctx} />;
          case 'richtext':
            return <RichTextControl key={f.name} {...common} value={v ?? ''} onChange={(nv) => set(f.name, nv)} />;
          case 'image':
          case 'file':
            return <MediaControl key={f.name} {...common} value={v} onChange={(nv) => set(f.name, nv)} />;
          case 'relationship':
            return <RelationshipControl key={f.name} {...common} value={v} onChange={(nv) => set(f.name, nv)} />;
          case 'textarea':
            return (
              <Control key={f.name} {...common}>
                <textarea rows={f.rows || 4} value={v ?? ''} onChange={(e) => set(f.name, e.target.value)} {...inputProps(f, path, error)} />
                {f.max && <p className={`count-line ${(v || '').length > f.max ? 'over' : ''}`}>{(v || '').length} / {f.max}</p>}
              </Control>
            );
          case 'select':
            return (
              <Control key={f.name} {...common}>
                <select value={v ?? ''} onChange={(e) => set(f.name, e.target.value)} {...inputProps(f, path, error)}>
                  <option value="">Select…</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Control>
            );
          case 'number':
            return (
              <Control key={f.name} {...common}>
                <input type="number" inputMode="decimal" value={v ?? ''} min={f.min} max={f.maxValue} onChange={(e) => set(f.name, e.target.value === '' ? '' : e.target.value)} {...inputProps(f, path, error)} />
              </Control>
            );
          case 'date':
            return (
              <Control key={f.name} {...common}>
                <input type="date" value={v ?? ''} onChange={(e) => set(f.name, e.target.value)} {...inputProps(f, path, error)} />
              </Control>
            );
          case 'url':
            return (
              <Control key={f.name} {...common}>
                <input type="text" inputMode="url" placeholder="https://… or /path" value={v ?? ''} onChange={(e) => set(f.name, e.target.value)} {...inputProps(f, path, error)} />
              </Control>
            );
          case 'slug':
            return (
              <Control key={f.name} {...common}>
                <input type="text" value={v ?? ''} readOnly={locked} onChange={(e) => set(f.name, e.target.value.toLowerCase().replace(/\s+/g, '-'))} {...inputProps(f, path, error)} />
                {locked && <p className="help">Locked — this record has been published.</p>}
              </Control>
            );
          default:
            return (
              <Control key={f.name} {...common}>
                <input type="text" value={v ?? ''} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} {...inputProps(f, path, error)} />
                {f.max && <p className={`count-line ${(v || '').length > f.max ? 'over' : ''}`}>{(v || '').length} / {f.max}</p>}
              </Control>
            );
        }
      })}
    </div>
  );
}
