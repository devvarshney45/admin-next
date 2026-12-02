export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';

export const fmtRelative = (iso) => {
  if (!iso) return '—';
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  return days < 30 ? `${days} day${days > 1 ? 's' : ''} ago` : fmtDate(iso);
};

export const fmtSize = (bytes = 0) =>
  bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const fmtINR = (n) => (n === '' || n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);

export const STATUS = {
  draft: { label: 'Draft', tone: 'draft', hint: 'Private — not live.' },
  live: { label: 'Live', tone: 'live', hint: 'Published and public.' },
  live_edits: { label: 'Live with unpublished edits', tone: 'edits', hint: 'The live version is unchanged until you publish.' },
  archived: { label: 'Archived', tone: 'archived', hint: 'Hidden from public queries; IDs and history retained.' },
};
