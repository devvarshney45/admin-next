import { useState } from 'react';
import { useMedia } from './MediaContext.jsx';
import { RichText } from '../lib/richtext.jsx';
import { Icon } from './ui.jsx';
import { fmtDate } from '../lib/format.js';

// Authenticated in-portal preview of the *draft* values (never touches the public
// site). It is schema-driven so every editor gets a faithful structural preview:
// headings, copy, buttons, images, repeatable cards and rich text.
const SAFE_HREF = /^(https?:\/\/|\/|mailto:|tel:|#)/i;
const safeHref = (href) => (href && SAFE_HREF.test(String(href).trim()) ? href : '#');
const isButton = (f) => f.type === 'group' && f.fields.some((x) => x.name === 'href') && f.fields.some((x) => x.name === 'label');

function Node({ fields, value, depth = 0, media }) {
  const data = value || {};
  let usedHeading = false;
  return (
    <>
      {fields.map((f) => {
        const v = data[f.name];
        if (f.name === 'href' || f.type === 'slug') return null;
        if (isButton(f)) {
          return v?.label ? <p key={f.name}><a className="pv-btn" href={safeHref(v.href)} onClick={(e) => e.preventDefault()} title={v.href}>{v.label}</a></p> : null;
        }
        if (f.type === 'group') {
          const hasAny = JSON.stringify(v || {}).replace(/[{}[\]",:]/g, '').length > 0;
          return hasAny ? <div key={f.name} className="pv-group"><small className="pv-label">{f.label}</small><Node fields={f.fields} value={v} depth={depth + 1} media={media} /></div> : null;
        }
        if (f.type === 'list') {
          const rows = Array.isArray(v) ? v : [];
          if (!rows.length) return null;
          return (
            <div key={f.name} className="pv-list">
              <small className="pv-label">{f.label}</small>
              <div className="pv-cards">{rows.map((r, i) => <div className="pv-card" key={i}><Node fields={f.fields} value={r} depth={depth + 1} media={media} /></div>)}</div>
            </div>
          );
        }
        if (v === undefined || v === null || v === '') return null;
        if (f.type === 'richtext') return <RichText key={f.name} value={v} />;
        if (f.type === 'image') { const m = media(v); return m ? <img key={f.name} className="pv-img" src={m.url} alt={m.alt} /> : <p key={f.name} className="warn-text">Image unavailable</p>; }
        if (f.type === 'file') { const m = media(v); return <p key={f.name} className="pv-file"><Icon name="doc" size={16} /> {m ? m.name : 'File unavailable'}</p>; }
        if (f.type === 'date') return <p key={f.name} className="pv-meta">{f.label}: {fmtDate(v)}</p>;
        if (f.type === 'number') return <p key={f.name} className="pv-meta">{f.label}: {Number(v).toLocaleString('en-IN')}</p>;
        if (f.type === 'select') return <p key={f.name} className="pv-meta">{f.label}: {f.options.find((o) => o.value === v)?.label || v}</p>;
        if (f.type === 'relationship') return <p key={f.name} className="pv-meta">{f.label}: {v}</p>;
        if (f.type === 'url') return <p key={f.name} className="pv-meta">{f.label}: <a href={safeHref(v)} onClick={(e) => e.preventDefault()}>{v}</a></p>;
        if (!usedHeading && depth === 0 && f.type === 'text') { usedHeading = true; return <h2 key={f.name} className="pv-title">{v}</h2>; }
        if (f.type === 'text' && depth > 0 && f.name === 'title') return <h4 key={f.name}>{v}</h4>;
        return <p key={f.name}>{v}</p>;
      })}
    </>
  );
}

export default function Preview({ fields, values, label = 'Draft preview', note, extra }) {
  const { byId } = useMedia();
  const [mobile, setMobile] = useState(false);
  return (
    <div className="preview">
      <div className="preview-bar">
        <span><Icon name="eye" size={16} /> {label}</span>
        <span className="row gap">
          <button type="button" className={`btn btn-sm ${!mobile ? 'btn-primary' : ''}`} onClick={() => setMobile(false)}>Desktop</button>
          <button type="button" className={`btn btn-sm ${mobile ? 'btn-primary' : ''}`} onClick={() => setMobile(true)}>Mobile</button>
        </span>
      </div>
      <p className="help">Shows your saved and unsaved edits inside the portal. Spacing and styling on the public site may differ slightly. {note}</p>
      <div className={`preview-frame ${mobile ? 'is-mobile' : ''}`}>
        <Node fields={fields} value={values} media={byId} />
        {extra}
      </div>
    </div>
  );
}
