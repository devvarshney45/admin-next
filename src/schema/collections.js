// Registered collections (PRD §2–3, §6). Only these are routable; each carries its
// own field schema. Domain facts live in existing tables, CMS-owned fields are the
// editorial ones — the portal edits one merged `content` object per record.

const t = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });
const ta = (name, label, extra = {}) => ({ name, label, type: 'textarea', ...extra });
const rt = (name, label, extra = {}) => ({ name, label, type: 'richtext', ...extra });
const url = (name, label, extra = {}) => ({ name, label, type: 'url', ...extra });
const img = (name, label, extra = {}) => ({ name, label, type: 'image', ...extra });
const num = (name, label, extra = {}) => ({ name, label, type: 'number', ...extra });
const sel = (name, label, options, extra = {}) => ({ name, label, type: 'select', options: options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)), ...extra });
const slug = (name = 'slug', extra = {}) => ({
  name,
  label: 'URL slug',
  type: 'slug',
  required: true,
  lockAfterPublish: true,
  help: 'Becomes part of the public URL. It is locked after the first publication.',
  ...extra,
});

const seo = {
  name: 'seo',
  label: 'SEO',
  type: 'group',
  fields: [
    t('title', 'SEO title', { max: 60 }),
    ta('description', 'Meta description', { max: 160, rows: 3 }),
    img('socialImage', 'Social share image'),
  ],
};

const access = sel('accessLevel', 'Access level', [
  { value: 'free', label: 'Free' },
  { value: 'premium', label: 'Premium (existing access rules apply)' },
], { required: true, defaultValue: 'free' });

export const COLLECTIONS = {
  projects: {
    label: 'Listing projects',
    singular: 'project',
    icon: 'building',
    publicPath: (r) => `/listings/${r.slug}`,
    titleField: 'name',
    filters: [
      { key: 'status', label: 'Status', options: [['draft', 'Draft'], ['live', 'Live'], ['live_edits', 'Live with unpublished edits'], ['archived', 'Archived']] },
      { key: 'market', label: 'Market', lookup: 'markets' },
    ],
    columns: [
      { key: 'title', label: 'Project' },
      { key: 'builder', label: 'Builder' },
      { key: 'market', label: 'Market' },
      { key: 'ranked', label: 'Ranked listing' },
    ],
    rules: [
      {
        path: 'priceMax',
        check: (v) => (v.priceMin !== '' && v.priceMax !== '' && v.priceMin != null && v.priceMax != null && Number(v.priceMin) > Number(v.priceMax) ? 'Maximum budget must be at least the minimum budget.' : null),
      },
    ],
    tabs: [
      {
        id: 'details',
        label: 'Project details',
        fields: [
          t('name', 'Project name', { required: true, max: 120 }),
          slug(),
          { name: 'builder', label: 'Builder', type: 'relationship', target: 'developers', required: true },
          { name: 'market', label: 'Market', type: 'relationship', target: 'micro_markets', required: true },
          sel('constructionStatus', 'Construction status', ['Pre-launch', 'Under construction', 'Ready to move'], { required: true }),
          { name: 'possessionDate', label: 'Possession date', type: 'date' },
          { name: 'unitTypes', label: 'Unit types', type: 'list', itemLabel: 'unit type', required: true, fields: [t('type', 'Type', { required: true, placeholder: '2 BHK' }), num('areaSqft', 'Area (sq ft)', { min: 1 }), num('price', 'Price (₹)', { min: 0 })] },
          num('priceMin', 'Budget — minimum (₹)', { min: 0 }),
          num('priceMax', 'Budget — maximum (₹)', { min: 0 }),
          { name: 'priceSource', label: 'Price source', type: 'text', help: 'Where the price metric comes from. Shown next to the figure.' },
          { name: 'priceAsOf', label: 'Price as of', type: 'date' },
          { name: 'rera', label: 'RERA details', type: 'group', fields: [t('number', 'RERA registration number'), { name: 'validUntil', label: 'Valid until', type: 'date' }, url('link', 'RERA portal link')] },
        ],
      },
      {
        id: 'media',
        label: 'Media and description',
        fields: [
          rt('description', 'Editorial description', { required: true }),
          img('heroImage', 'Hero image'),
          { name: 'gallery', label: 'Gallery', type: 'list', itemLabel: 'image', max: 20, fields: [img('image', 'Image', { required: true }), t('caption', 'Caption', { max: 140 })] },
          seo,
        ],
      },
      { id: 'research', label: 'Research status', kind: 'research' },
    ],
  },

  markets: {
    label: 'Markets',
    singular: 'market',
    icon: 'map',
    publicPath: (r) => `/markets/${r.slug}`,
    titleField: 'name',
    filters: [{ key: 'status', label: 'Status', options: [['draft', 'Draft'], ['live', 'Live'], ['live_edits', 'Live with unpublished edits'], ['archived', 'Archived']] }],
    columns: [{ key: 'title', label: 'Market' }, { key: 'listings', label: 'Listings' }, { key: 'freshness', label: 'Price data' }],
    tabs: [
      {
        id: 'details',
        label: 'Market details',
        fields: [
          t('name', 'Market name', { required: true, max: 100 }),
          slug(),
          rt('overview', 'Overview', { required: true }),
          { name: 'sectors', label: 'Coverage / sectors', type: 'list', itemLabel: 'sector', fields: [t('name', 'Sector or area', { required: true })] },
          { name: 'infrastructure', label: 'Infrastructure notes', type: 'list', itemLabel: 'note', fields: [t('title', 'Title', { required: true }), ta('text', 'Description (descriptive only)')] },
          { name: 'map', label: 'Map presentation', type: 'group', fields: [num('lat', 'Latitude', { min: -90, maxValue: 90 }), num('lng', 'Longitude', { min: -180, maxValue: 180 }), num('zoom', 'Zoom', { min: 1, maxValue: 20 })] },
          img('heroImage', 'Hero image'),
          seo,
        ],
      },
      { id: 'pricing', label: 'Price history', kind: 'pricing' },
      { id: 'related', label: 'Related listings', kind: 'related', related: 'listings' },
    ],
  },

  builders: {
    label: 'Builders',
    singular: 'builder',
    icon: 'hardhat',
    publicPath: (r) => `/builders/${r.slug}`,
    titleField: 'name',
    filters: [{ key: 'status', label: 'Status', options: [['draft', 'Draft'], ['live', 'Live'], ['live_edits', 'Live with unpublished edits'], ['archived', 'Archived']] }],
    columns: [{ key: 'title', label: 'Builder' }, { key: 'listings', label: 'Linked listings' }],
    tabs: [
      {
        id: 'profile',
        label: 'Profile',
        fields: [
          t('name', 'Builder name', { required: true, max: 100 }),
          slug(),
          rt('overview', 'Overview', { required: true }),
          img('logo', 'Approved logo', { required: true }),
          { name: 'profile', label: 'Profile details', type: 'group', fields: [num('founded', 'Founded (year)', { min: 1800, maxValue: 2100 }), t('headquarters', 'Headquarters'), url('website', 'Website')] },
          seo,
        ],
      },
      { id: 'related', label: 'Projects and delivery', kind: 'related', related: 'projects' },
    ],
  },

  'magazine-issues': {
    label: 'Magazine issues',
    singular: 'issue',
    icon: 'book',
    publicPath: (r) => `/magazine/${r.slug}`,
    titleField: 'title',
    filters: [{ key: 'status', label: 'Status', options: [['draft', 'Draft'], ['live', 'Live'], ['live_edits', 'Live with unpublished edits'], ['archived', 'Archived']] }],
    columns: [{ key: 'title', label: 'Issue' }, { key: 'articles', label: 'Articles' }],
    tabs: [
      {
        id: 'issue',
        label: 'Issue',
        fields: [
          t('title', 'Issue title', { required: true, max: 120 }),
          slug(),
          ta('summary', 'Summary', { required: true, max: 400 }),
          img('cover', 'Cover'),
          { name: 'toc', label: 'Table of contents', type: 'list', itemLabel: 'entry', fields: [t('title', 'Entry title', { required: true }), { name: 'article', label: 'Article', type: 'relationship', target: 'articles' }] },
          access,
        ],
      },
      { id: 'related', label: 'Articles', kind: 'related', related: 'articles' },
    ],
  },

  articles: {
    label: 'Articles',
    singular: 'article',
    icon: 'doc',
    publicPath: (r) => `/magazine/articles/${r.slug}`,
    titleField: 'title',
    filters: [
      { key: 'status', label: 'Status', options: [['draft', 'Draft'], ['live', 'Live'], ['live_edits', 'Live with unpublished edits'], ['archived', 'Archived']] },
      { key: 'issue', label: 'Issue', lookup: 'magazine-issues' },
    ],
    columns: [{ key: 'title', label: 'Article' }, { key: 'issue', label: 'Issue' }, { key: 'access', label: 'Access' }],
    tabs: [
      {
        id: 'article',
        label: 'Article',
        fields: [
          t('title', 'Title', { required: true, max: 140 }),
          slug(),
          { name: 'issue', label: 'Issue', type: 'relationship', target: 'magazine-issues', required: true, help: 'An article is only exposed when its issue is live.' },
          ta('excerpt', 'Excerpt', { required: true, max: 300 }),
          rt('body', 'Body', { required: true, help: 'Premium body content stays behind its existing access rules.' }),
          access,
        ],
      },
    ],
  },
};

export const COLLECTION_KEYS = Object.keys(COLLECTIONS);

export const flatFields = (def) =>
  def.tabs.flatMap((tab) => tab.fields || []);

// Map a validation error path to the tab that contains it (to flag tabs with errors).
export function tabForPath(def, path) {
  const root = path.split('.')[0];
  return def.tabs.find((tab) => (tab.fields || []).some((f) => f.name === root))?.id;
}
