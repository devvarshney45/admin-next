// Page + shared-component inventory (PRD §4). Each section is an independently
// editable, independently published unit keyed like `home.hero`.
// Field types: text textarea richtext url number date select slug image file
//              relationship group list

const t = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });
const ta = (name, label, extra = {}) => ({ name, label, type: 'textarea', ...extra });
const rt = (name, label, extra = {}) => ({ name, label, type: 'richtext', ...extra });
const url = (name, label, extra = {}) => ({ name, label, type: 'url', ...extra });
const img = (name, label, extra = {}) => ({ name, label, type: 'image', ...extra });

const cta = (name = 'cta', label = 'Button', extra = {}) => ({
  name,
  label,
  type: 'group',
  fields: [t('label', 'Button label', { required: true, max: 40 }), url('href', 'Button destination', { required: true })],
  ...extra,
});

const intro = (extra = []) => [t('heading', 'Heading', { required: true, max: 90 }), ta('intro', 'Introduction', { max: 400 }), ...extra];

const seoFields = [
  t('title', 'SEO title', { max: 60, help: 'Shown in search results. Aim for under 60 characters.' }),
  ta('description', 'Meta description', { max: 160, rows: 3 }),
  img('socialImage', 'Social share image'),
];

const policyFields = [
  t('title', 'Document title', { required: true, max: 120 }),
  { name: 'effectiveDate', label: 'Effective date', type: 'date', required: true },
  {
    name: 'blocks',
    label: 'Headings and content',
    type: 'list',
    itemLabel: 'section',
    required: true,
    fields: [t('heading', 'Heading', { required: true, max: 120 }), rt('body', 'Content', { required: true })],
  },
];

// ---- Sections ---------------------------------------------------------------
export const SECTIONS = {
  // Home
  'home.hero': {
    title: 'Hero',
    page: 'home',
    fields: [
      t('headline', 'Headline', { required: true, max: 90 }),
      ta('description', 'Description', { required: true, max: 300 }),
      img('image', 'Background image'),
      cta('primaryCta', 'Primary button'),
      cta('secondaryCta', 'Secondary button'),
    ],
  },
  'home.intelligence': {
    title: 'Intelligence and scoring explainer',
    page: 'home',
    fields: [
      ...intro(),
      { name: 'steps', label: 'Explainer points', type: 'list', itemLabel: 'point', max: 6, fields: [t('title', 'Title', { required: true }), ta('text', 'Text', { required: true })] },
    ],
  },
  'home.markets': { title: 'Markets section intro', page: 'home', fields: intro([t('linkLabel', 'Link label')]) },
  'home.listings': { title: 'Listings section intro', page: 'home', fields: intro([t('linkLabel', 'Link label')]) },
  'home.tools': {
    title: 'Tools section',
    page: 'home',
    fields: [
      ...intro(),
      { name: 'items', label: 'Tool cards', type: 'list', itemLabel: 'tool', max: 6, fields: [t('title', 'Title', { required: true }), ta('text', 'Description'), url('href', 'Link', { required: true })] },
    ],
  },
  'home.why-us': {
    title: 'Why Us',
    page: 'home',
    fields: [
      ...intro(),
      { name: 'points', label: 'Reasons', type: 'list', itemLabel: 'reason', max: 8, fields: [t('title', 'Title', { required: true }), ta('text', 'Text', { required: true })] },
    ],
  },
  'home.reports': {
    title: 'Report cards',
    page: 'home',
    fields: [
      ...intro(),
      { name: 'cards', label: 'Report cards', type: 'list', itemLabel: 'card', max: 6, fields: [t('title', 'Title', { required: true }), ta('text', 'Description'), cta('cta', 'Card button')] },
    ],
  },
  'home.independence': { title: 'Independence section', page: 'home', fields: [...intro(), rt('body', 'Body copy'), cta('cta', 'Policy link')] },
  'home.magazine': { title: 'Magazine promotion', page: 'home', fields: [...intro(), cta('cta', 'Button')] },
  'home.report-request': {
    title: 'Report request section',
    page: 'home',
    fields: [...intro(), cta('cta', 'Request button', { help: 'Points to the existing request destination unless an approved link target is entered.' })],
  },
  'home.seo': { title: 'SEO', page: 'home', fields: seoFields },

  // Directory pages (their intro + SEO live in Pages, not collections)
  'listings.page': { title: 'Directory heading and copy', page: 'listings', fields: intro([ta('filterHelp', 'Filter help text'), t('emptyHeading', 'Empty state heading'), ta('emptyText', 'Empty state copy')]) },
  'listings.seo': { title: 'SEO', page: 'listings', fields: seoFields },
  'markets.page': { title: 'Directory headline and copy', page: 'markets', fields: intro([rt('body', 'Explanatory copy')]) },
  'markets.seo': { title: 'SEO', page: 'markets', fields: seoFields },
  'builders.page': { title: 'Directory copy', page: 'builders', fields: intro([ta('filterHelp', 'Filter help text')]) },
  'builders.seo': { title: 'SEO', page: 'builders', fields: seoFields },
  'magazine.page': { title: 'Directory text', page: 'magazine', fields: intro() },
  'magazine.seo': { title: 'SEO', page: 'magazine', fields: seoFields },

  // Policies — independent editors, stable URLs
  'policies.privacy': { title: 'Privacy Policy', page: 'privacy', fields: policyFields },
  'policies.terms': { title: 'Terms', page: 'terms', fields: policyFields },
  'policies.disclaimer': { title: 'Disclaimer', page: 'disclaimer', fields: policyFields },
  'policies.independence': {
    title: 'Independence Policy',
    page: 'independence',
    fields: [...policyFields, cta('cta', 'Explanatory CTA')],
  },
  'privacy.seo': { title: 'SEO', page: 'privacy', fields: seoFields },
  'terms.seo': { title: 'SEO', page: 'terms', fields: seoFields },
  'disclaimer.seo': { title: 'SEO', page: 'disclaimer', fields: seoFields },
  'independence.seo': { title: 'SEO', page: 'independence', fields: seoFields },

  // Developers + Sample Report
  'developers.intro': {
    title: 'Intro and headings',
    page: 'developers',
    fields: [
      ...intro(),
      { name: 'sections', label: 'Section headings', type: 'list', itemLabel: 'section', fields: [t('heading', 'Heading', { required: true }), ta('description', 'Description')] },
      cta('cta', 'Enquiry button', { help: 'Label only. Enquiry submission stays an operational API.' }),
    ],
  },
  'developers.seo': { title: 'SEO', page: 'developers', fields: seoFields },
  'sample-report.intro': {
    title: 'Headings and sample PDF',
    page: 'sample-report',
    fields: [
      ...intro(),
      { name: 'sections', label: 'Section headings', type: 'list', itemLabel: 'section', fields: [t('heading', 'Heading', { required: true }), ta('description', 'Description')] },
      { name: 'pdf', label: 'Approved sample PDF', type: 'file' },
      t('pdfTitle', 'PDF display title'),
      t('pdfMeta', 'PDF details', { help: 'e.g. “42 pages · Updated Nov 2026”' }),
      cta('cta', 'Download button'),
    ],
  },
  'sample-report.seo': { title: 'SEO', page: 'sample-report', fields: seoFields },

  // Tools
  'tools.index': { title: 'Tools overview', page: 'tools', fields: [...intro(), ta('disclaimer', 'Disclaimer')] },
  'tools.seo': { title: 'SEO', page: 'tools', fields: seoFields },
  'tools.compare': {
    title: 'Compare tool copy',
    page: 'tools-compare',
    fields: [...intro(), t('selectLabel', 'Selector label'), ta('helpCopy', 'Help copy'), ta('disclaimer', 'Disclaimer')],
  },
  'tools-compare.seo': { title: 'SEO', page: 'tools-compare', fields: seoFields },
  'tools.appreciation-calculator': {
    title: 'Appreciation calculator copy',
    page: 'tools-appreciation',
    fields: [...intro(), { name: 'labels', label: 'Input and result labels', type: 'list', itemLabel: 'label', fields: [t('key', 'Field', { required: true }), t('label', 'Display label', { required: true })] }, ta('helpCopy', 'Help copy'), ta('disclaimer', 'Disclaimer')],
  },
  'tools-appreciation.seo': { title: 'SEO', page: 'tools-appreciation', fields: seoFields },

  // Customer screens (copy only — identity, OTP, payment stay in application logic)
  'customer.login': { title: 'Login copy', page: 'login', fields: [t('heading', 'Heading', { required: true }), ta('helper', 'Helper copy'), t('submitLabel', 'Submit button label')] },
  'login.seo': { title: 'SEO', page: 'login', fields: seoFields },
  'customer.signup': { title: 'Sign-up copy', page: 'signup', fields: [t('heading', 'Heading', { required: true }), ta('helper', 'Helper copy'), t('submitLabel', 'Submit button label')] },
  'signup.seo': { title: 'SEO', page: 'signup', fields: seoFields },
  'customer.account': {
    title: 'Account copy and empty states',
    page: 'account',
    fields: [t('heading', 'Heading', { required: true }), ta('helper', 'Helper copy'), t('emptyReportsHeading', 'No reports heading'), ta('emptyReportsText', 'No reports copy')],
  },
  'account.seo': { title: 'SEO', page: 'account', fields: seoFields },

  // Shared components — one published revision applies everywhere it is used
  'component.header': {
    title: 'Header',
    component: true,
    fields: [
      t('brandName', 'Brand name', { required: true }),
      img('logo', 'Logo'),
      { name: 'desktopMenu', label: 'Desktop menu', type: 'list', itemLabel: 'menu item', max: 8, fields: [t('label', 'Label', { required: true }), url('href', 'Link', { required: true })] },
      { name: 'mobileMenu', label: 'Mobile menu', type: 'list', itemLabel: 'menu item', max: 10, fields: [t('label', 'Label', { required: true }), url('href', 'Link', { required: true })] },
      t('signInLabel', 'Sign-in label'),
      cta('reportCta', 'Report button', { help: 'Keep pointing to the existing request destination unless an approved target is entered.' }),
    ],
  },
  'component.footer': {
    title: 'Footer',
    component: true,
    fields: [
      ta('tagline', 'Tagline', { max: 200 }),
      { name: 'linkGroups', label: 'Link groups', type: 'list', itemLabel: 'group', max: 5, fields: [t('title', 'Group title', { required: true }), { name: 'links', label: 'Links', type: 'list', itemLabel: 'link', fields: [t('label', 'Label', { required: true }), url('href', 'Link', { required: true })] }] },
      ta('notice', 'Notice / disclaimer'),
      t('copyright', 'Copyright line'),
    ],
  },
  'component.buttons': {
    title: 'Site-wide button text',
    component: true,
    fields: [t('requestReport', 'Request a report'), t('viewDetails', 'View details'), t('readMore', 'Read more'), t('download', 'Download'), t('submit', 'Submit'), t('viewAll', 'View all')],
  },
  'component.notices': {
    title: 'Site notices',
    component: true,
    fields: [
      { name: 'banner', label: 'Announcement banner', type: 'group', fields: [{ name: 'enabled', label: 'Show banner', type: 'select', options: [{ value: 'no', label: 'Hidden' }, { value: 'yes', label: 'Visible' }] }, ta('text', 'Text'), url('href', 'Link')] },
      ta('cookieNotice', 'Cookie notice'),
    ],
  },
  'component.pricing-ticker': {
    title: 'Pricing ticker labels',
    component: true,
    fields: [t('title', 'Ticker title'), t('perSqftLabel', 'Per sq ft label'), t('sourceLabel', 'Source label'), t('updatedLabel', 'Updated label'), { name: 'note', label: 'Note', type: 'text', help: 'Numbers come from sourced pricing data and are not editable here.' }],
  },
};

// ---- Page inventory (every route has an editor) -------------------------------
export const PAGES = [
  { id: 'home', title: 'Home', path: '/', group: 'Main' },
  { id: 'listings', title: 'Listings directory', path: '/listings', group: 'Main' },
  { id: 'markets', title: 'Markets directory', path: '/markets', group: 'Main' },
  { id: 'builders', title: 'Builders directory', path: '/builders', group: 'Main' },
  { id: 'magazine', title: 'Magazine directory', path: '/magazine', group: 'Main' },
  { id: 'developers', title: 'Developers', path: '/developers', group: 'Main' },
  { id: 'sample-report', title: 'Sample Report', path: '/sample-report', group: 'Main' },
  { id: 'tools', title: 'Tools', path: '/tools', group: 'Tools' },
  { id: 'tools-compare', title: 'Compare', path: '/tools/compare', group: 'Tools' },
  { id: 'tools-appreciation', title: 'Appreciation calculator', path: '/tools/appreciation-calculator', group: 'Tools' },
  { id: 'privacy', title: 'Privacy Policy', path: '/privacy', group: 'Policies' },
  { id: 'terms', title: 'Terms', path: '/terms', group: 'Policies' },
  { id: 'disclaimer', title: 'Disclaimer', path: '/disclaimer', group: 'Policies' },
  { id: 'independence', title: 'Independence Policy', path: '/independence-policy', group: 'Policies' },
  { id: 'login', title: 'Login', path: '/login', group: 'Customer screens' },
  { id: 'signup', title: 'Sign up', path: '/signup', group: 'Customer screens' },
  { id: 'account', title: 'Account', path: '/account', group: 'Customer screens' },
];

export const sectionKeysForPage = (pageId) =>
  Object.entries(SECTIONS)
    .filter(([, s]) => s.page === pageId)
    .map(([key]) => key);

export const componentKeys = () =>
  Object.entries(SECTIONS)
    .filter(([, s]) => s.component)
    .map(([key]) => key);

export const pageById = (id) => PAGES.find((p) => p.id === id);
export const seoSchema = seoFields;
