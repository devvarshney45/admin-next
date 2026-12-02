import { useRef, useState } from 'react';
import { api, MEDIA_RULES } from '../api/client.js';
import { useMedia } from './MediaContext.jsx';
import { Icon } from './ui.jsx';
import { fmtSize } from '../lib/format.js';

// Validates type + size up front, collects alt text for images, uploads, then
// reports the new asset. Upload completion is explicit: the asset only becomes
// selectable once the server returns it with status "complete".
export function validateUpload(file, kind) {
  const rule = kind === 'file' ? MEDIA_RULES.file : kind === 'image' ? MEDIA_RULES.image : null;
  const allowed = rule ? rule.types : [...MEDIA_RULES.image.types, ...MEDIA_RULES.file.types];
  if (!allowed.includes(file.type)) {
    return kind === 'file' ? 'Only PDF files are allowed here.' : kind === 'image' ? 'Only JPG, PNG, WebP or SVG images are allowed here.' : 'Only JPG, PNG, WebP, SVG or PDF files are allowed.';
  }
  const isPdf = file.type === 'application/pdf';
  const max = (isPdf ? MEDIA_RULES.file.maxMB : MEDIA_RULES.image.maxMB) * 1048576;
  if (file.size > max) return `That file is ${fmtSize(file.size)}; the limit is ${isPdf ? MEDIA_RULES.file.maxMB : MEDIA_RULES.image.maxMB} MB.`;
  return null;
}

export default function MediaUploader({ kind, onUploaded }) {
  const { refresh } = useMedia();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const choose = (f) => {
    setError('');
    if (!f) return;
    const problem = validateUpload(f, kind);
    if (problem) { setError(problem); setFile(null); return; }
    setFile(f);
  };

  const isImage = file && file.type.startsWith('image/');

  const submit = async () => {
    if (isImage && !alt.trim()) { setError('Add alt text describing the image (use a short phrase, or “decorative” if it carries no meaning).'); return; }
    setBusy(true); setError('');
    try {
      const m = await api.uploadMedia(file, { alt: isImage ? alt.trim() : '' });
      await refresh();
      setFile(null); setAlt('');
      if (input.current) input.current.value = '';
      onUploaded?.(m);
    } catch (e) {
      setError(e.fields?.file || e.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="uploader">
      <label className="dropzone">
        <Icon name="upload" size={22} />
        <span><strong>Choose a file</strong> {kind === 'file' ? '(PDF, up to 20 MB)' : kind === 'image' ? '(JPG, PNG, WebP, SVG, up to 8 MB)' : '(image or PDF)'}</span>
        <input ref={input} type="file" accept={kind === 'file' ? 'application/pdf' : kind === 'image' ? 'image/*' : 'image/*,application/pdf'} onChange={(e) => choose(e.target.files?.[0])} />
      </label>
      {file && (
        <div className="uploader-selected">
          <p><strong>{file.name}</strong> · {fmtSize(file.size)}</p>
          {isImage && (
            <div className="field">
              <label htmlFor="upload-alt">Alt text <span className="req">required</span></label>
              <input id="upload-alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the image for people using screen readers" />
            </div>
          )}
          <button className="btn btn-primary" onClick={submit} disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
