// In-browser stand-in for the Express CMS API so the portal can be developed and
// demoed before the backend exists. Enabled with `npm run dev:mock`
// (VITE_CMS_MOCK=true). It mimics the contract in PRD §6: 401 / 403 / 404 / 409 /
// 422 responses, expectedRevision checks, drafts vs published, history.
import { SECTIONS } from '../schema/sections.js';
import { COLLECTIONS, flatFields } from '../schema/collections.js';
import { validateFields, validateRules, deepEqual, isEmpty } from '../schema/validate.js';
import { ApiError } from './errors.js';

const KEY = 'nm-cms-mock-v1';
const SESSION = 'nm-cms-mock-session';
const STAFF = { id: 1, name: 'Asha Rao', email: 'staff@nextmillion.test', role: 'editor' };
const now = () => new Date().toISOString();
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- seed ---------------------------------------------------------------------
function svg(label, hue) {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="hsl(${hue},38%,82%)"/><text x="50%" y="52%" font-family="sans-serif" font-size="30" fill="hsl(${hue},40%,28%)" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
}

function sample(fields, label = '') {
  const out = {};
  for (const f of fields) {
    switch (f.type) {
      case 'group': out[f.name] = sample(f.fields, label); break;
      case 'list': out[f.name] = f.required || f.max ? [sample(f.fields, label), sample(f.fields, label)] : []; break;
      case 'url': out[f.name] = '/'; break;
      case 'date': out[f.name] = '2026-01-01'; break;
      case 'number': out[f.name] = 1; break;
      case 'select': out[f.name] = f.options?.[0]?.value ?? ''; break;
      case 'image': case 'file': out[f.name] = ''; break;
      case 'richtext': out[f.name] = `Current ${label || f.label.toLowerCase()} copy.\n\nSecond paragraph with a [link](/).`; break;
      default: out[f.name] = f.required || f.name === 'heading' || f.name === 'headline' ? `${label || f.label}` : '';
    }
  }
  return out;
}

function seed() {
  const media = [
    { id: 'm1', kind: 'image', name: 'hero-skyline.svg', url: svg('Skyline', 210), alt: 'City skyline at dusk', size: 4200, type: 'image/svg+xml', createdAt: daysAgo(40), status: 'complete' },
    { id: 'm2', kind: 'image', name: 'logo-prestige.svg', url: svg('Prestige', 30), alt: 'Prestige Group logo', size: 2100, type: 'image/svg+xml', createdAt: daysAgo(35), status: 'complete' },
    { id: 'm3', kind: 'image', name: 'logo-sobha.svg', url: svg('Sobha', 150), alt: 'Sobha logo', size: 2100, type: 'image/svg+xml', createdAt: daysAgo(35), status: 'complete' },
    { id: 'm4', kind: 'image', name: 'tower-render.svg', url: svg('Tower render', 260), alt: '', size: 5100, type: 'image/svg+xml', createdAt: daysAgo(12), status: 'complete' },
    { id: 'm5', kind: 'file', name: 'sample-report-2026.pdf', url: '#', alt: '', size: 1843200, type: 'application/pdf', createdAt: daysAgo(20), status: 'complete', pages: 42 },
  ];

  const sections = {};
  Object.entries(SECTIONS).forEach(([key, def], i) => {
    const published = sample(def.fields, def.title);
    sections[key] = { key, revision: 1, status: 'live', publishedRevision: 1, publishedAt: daysAgo(10 + (i % 25)), published, draft: null, history: [{ revision: 1, publishedAt: daysAgo(10 + (i % 25)), author: 'Seed import', content: clone(published) }] };
  });
  // hand-written copy
  Object.assign(sections['home.hero'].published, {
    headline: 'Real estate intelligence you can trust',
    description: 'Independent scores, sourced pricing and projections for India’s micro-markets.',
    primaryCta: { label: 'Request a report', href: '/request-report' },
    secondaryCta: { label: 'Browse listings', href: '/listings' },
    image: 'm1',
  });
  Object.assign(sections['component.footer'].published, {
    tagline: 'Independent real estate research.',
    linkGroups: [
      { title: 'Explore', links: [{ label: 'Listings', href: '/listings' }, { label: 'Markets', href: '/markets' }, { label: 'Builders', href: '/builders' }] },
      { title: 'Company', links: [{ label: 'Independence Policy', href: '/independence-policy' }, { label: 'Privacy', href: '/privacy' }] },
    ],
    notice: 'Information is for guidance only and is not investment advice.',
    copyright: '© 2026 NextMillion',
  });
  Object.assign(sections['developers.intro'].published, { heading: 'For developers', intro: 'Get your projects independently assessed.' });
  sections['home.hero'].draft = { ...clone(sections['home.hero'].published), headline: 'Real estate intelligence, independently scored' };
  sections['home.hero'].revision = 2;
  sections['home.hero'].status = 'live_edits';
  sections['policies.terms'].published.effectiveDate = '2026-03-01';
  // Not yet published
  ['home.magazine', 'sample-report.intro'].forEach((k) => {
    const s = sections[k];
    s.draft = clone(s.published); s.published = null; s.publishedAt = null; s.publishedRevision = 0; s.status = 'draft'; s.history = []; s.revision = 1;
  });

  const builders = [
    ['b1', 'Prestige Group', 'prestige-group', 'm2', 'live'],
    ['b2', 'Sobha Limited', 'sobha-limited', 'm3', 'live'],
    ['b3', 'Brigade Enterprises', 'brigade-enterprises', '', 'draft'],
  ];
  const markets = [
    ['mk1', 'Whitefield', 'whitefield', 'live'],
    ['mk2', 'Sarjapur Road', 'sarjapur-road', 'live'],
    ['mk3', 'Hebbal', 'hebbal', 'draft'],
  ];
  const col = { projects: {}, markets: {}, builders: {}, 'magazine-issues': {}, articles: {} };
  const mk = (collection, id, content, status, extra = {}) => {
    const published = status === 'draft' ? null : content;
    col[collection][id] = { id, revision: status === 'live_edits' ? 2 : 1, status, published, draft: status === 'draft' ? content : status === 'live_edits' ? content : null, publishedAt: published ? daysAgo(8) : null, publishedRevision: published ? 1 : 0, history: published ? [{ revision: 1, publishedAt: daysAgo(8), author: 'Seed import', content: clone(published) }] : [], updatedAt: daysAgo(2), ...extra };
  };
  builders.forEach(([id, name, slug, logo, status]) => mk('builders', id, { name, slug, overview: `${name} is a developer with a track record of delivered projects.`, logo, profile: { founded: 1986, headquarters: 'Bengaluru', website: 'https://example.com' }, seo: { title: name, description: '', socialImage: '' } }, status));
  markets.forEach(([id, name, slug, status], i) => mk('markets', id, { name, slug, overview: `${name} is one of Bengaluru’s fastest-moving micro-markets.`, sectors: [{ name: 'Core' }, { name: 'Periphery' }], infrastructure: [{ title: 'Metro extension', text: 'Purple line extension (descriptive note).' }], map: { lat: 12.97 + i * 0.03, lng: 77.75, zoom: 12 }, heroImage: 'm1', seo: { title: name, description: '', socialImage: '' } }, status, {
    pricing: [
      { id: `p${i}a`, date: '2025-12-01', value: 8200 + i * 900, unit: '₹/sq ft', source: 'Registrar data' },
      { id: `p${i}b`, date: '2026-06-01', value: 8900 + i * 900, unit: '₹/sq ft', source: 'Registrar data' },
      { id: `p${i}c`, date: i === 1 ? '2025-09-01' : '2026-10-15', value: 9300 + i * 900, unit: '₹/sq ft', source: 'Broker survey' },
    ],
  }));
  const projects = [
    ['p1', 'Prestige Lakeside Habitat', 'prestige-lakeside-habitat', 'b1', 'mk1', 'live', 'Under construction', true],
    ['p2', 'Sobha Neopolis', 'sobha-neopolis', 'b2', 'mk1', 'live_edits', 'Ready to move', true],
    ['p3', 'Sobha Dream Acres', 'sobha-dream-acres', 'b2', 'mk2', 'live', 'Ready to move', false],
    ['p4', 'Brigade Citadel', 'brigade-citadel', 'b3', 'mk2', 'draft', 'Pre-launch', false],
    ['p5', 'Prestige Falcon City', 'prestige-falcon-city', 'b1', 'mk3', 'draft', 'Under construction', false],
  ];
  projects.forEach(([id, name, slug, builder, market, status, cs, scored], i) => mk('projects', id, {
    name, slug, builder, market, constructionStatus: cs, possessionDate: '2028-03-31',
    unitTypes: [{ type: '2 BHK', areaSqft: 1150, price: 12500000 }, { type: '3 BHK', areaSqft: 1650, price: 18200000 }],
    priceMin: 11000000 + i * 500000, priceMax: 21000000, priceSource: 'Developer price sheet', priceAsOf: '2026-09-15',
    rera: { number: `PRM/KA/RERA/1251/${300 + i}`, validUntil: '2029-12-31', link: 'https://rera.karnataka.gov.in' },
    description: `${name} is a ${cs.toLowerCase()} community.\n\nSecond paragraph with **bold** copy.`,
    heroImage: 'm4', gallery: [{ image: 'm4', caption: 'Tower render' }], seo: { title: name, description: '', socialImage: '' },
  }, status, { research: scored ? { grade: 'A−', score: 82, projection: { low: 6.5, high: 9.1, asOf: '2026-10-01' }, evidence: ['Delivery track record: 9 of 10 on time', 'Price benchmarked against 14 comps', 'RERA verified'] } : { grade: null, score: null, projection: null, evidence: [] } }));

  [['i1', 'October 2026 Issue', 'october-2026', 'live'], ['i2', 'November 2026 Issue', 'november-2026', 'draft']].forEach(([id, title, slug, status]) => mk('magazine-issues', id, { title, slug, summary: 'Market moves, builder profiles and the data behind them.', cover: 'm1', toc: [], accessLevel: 'free' }, status));
  [['a1', 'Why Whitefield keeps outperforming', 'why-whitefield', 'i1', 'live', 'free'], ['a2', 'Reading a RERA filing', 'reading-a-rera-filing', 'i1', 'live', 'premium'], ['a3', 'The next ring road', 'next-ring-road', 'i2', 'draft', 'premium']].forEach(([id, title, slug, issue, status, accessLevel]) => mk('articles', id, { title, slug, issue, excerpt: 'A short excerpt for the article.', body: 'Article body.\n\n- point one\n- point two', accessLevel }, status));

  return { sections, collections: col, media, audit: [], seq: 100 };
}

let db = null;
function load() {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { db = JSON.parse(raw); return db; }
  } catch { /* ignore */ }
  db = seed();
  return db;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota: keep in memory */ }
}

// Dev helper used by tests/demos: simulate someone else saving the same item.
if (typeof window !== 'undefined' && import.meta.env.VITE_CMS_MOCK === 'true') {
  window.__cmsMock = {
    bump(kind, a, b) {
      const d = load();
      const e = kind === 'section' ? d.sections[a] : d.collections[a][b];
      e.revision += 1;
      const c = clone(e.draft || e.published);
      const f = Object.keys(c).find((k) => typeof c[k] === 'string');
      if (f) c[f] = `${c[f]} (edited elsewhere)`;
      e.draft = c;
      persist();
    },
    expireSession() { localStorage.removeItem(SESSION); },
    reset() { localStorage.removeItem(KEY); db = null; },
    failNextPublish() { load().__failPublish = true; },
  };
}

// ---- helpers -------------------------------------------------------------------
const statusOf = (e) => {
  if (e.status === 'archived') return 'archived';
  if (!e.published) return 'draft';
  return e.draft && !deepEqual(e.draft, e.published) ? 'live_edits' : 'live';
};
const requireSession = () => {
  if (!localStorage.getItem(SESSION)) throw new ApiError(401, 'Your session has expired. Please sign in again.');
};
const notFound = () => new ApiError(404, 'That record could not be found.');
const stale = (e) => new ApiError(409, 'Someone else changed this item. Reload to see the latest revision.', { details: { currentRevision: e.revision } });
const invalid = (fields, message = 'Some fields need attention.') => new ApiError(422, message, { fields });
const labelOf = (collection, e) => { const c = (e.draft || e.published) || {}; return c[COLLECTIONS[collection].titleField] || '(untitled)'; };
const audit = (action, target) => { load().audit.push({ at: now(), by: STAFF.email, action, target }); };

function sectionOut(s, full = true) {
  const def = SECTIONS[s.key];
  const out = {
    key: s.key, title: def.title, page: def.page || null, component: !!def.component,
    status: statusOf(s), revision: s.revision, publishedRevision: s.publishedRevision, publishedAt: s.publishedAt, updatedAt: s.updatedAt || s.publishedAt,
    hasDraft: !!s.draft && !deepEqual(s.draft, s.published),
  };
  if (!full) return out;
  const content = s.draft || s.published || {};
  return { ...out, draft: s.draft, published: s.published, checks: sectionChecks(s, content), usedIn: def.component ? [{ label: 'Every public page', path: '/' }] : [], publicUrl: null, history: s.history.map(({ content: _c, ...h }) => h).reverse() };
}

function sectionChecks(s, content) {
  const def = SECTIONS[s.key];
  const errs = validateFields(def.fields, content);
  const n = Object.keys(errs).length;
  return [
    { id: 'fields', label: 'All required fields are complete and valid', ok: n === 0, blocking: true, detail: n ? `${n} field${n > 1 ? 's' : ''} need attention` : '' },
    { id: 'links', label: 'Links use approved formats', ok: true, blocking: true },
  ];
}

function recordChecks(collection, e, content) {
  const d = load();
  const def = COLLECTIONS[collection];
  const errs = { ...validateFields(flatFields(def), content), ...validateRules(def.rules, content) };
  const checks = [{ id: 'fields', label: 'Required fields are complete and valid', ok: !Object.keys(errs).length, blocking: true, detail: Object.keys(errs).length ? `${Object.keys(errs).length} issue(s)` : '' }];
  const slugTaken = Object.values(d.collections[collection]).some((o) => o.id !== e.id && (o.draft || o.published)?.slug === content.slug && content.slug);
  checks.push({ id: 'slug', label: 'URL slug is unique', ok: !slugTaken, blocking: true, detail: slugTaken ? 'Another record already uses this slug' : '' });
  if (collection === 'projects') {
    const b = d.collections.builders[content.builder];
    const m = d.collections.markets[content.market];
    checks.push({ id: 'builder', label: 'Linked builder exists and is live', ok: !!b && b.status !== 'archived' && !!b.published, blocking: true, detail: !b ? 'Choose a builder' : !b.published ? 'Builder is not published yet' : '' });
    checks.push({ id: 'market', label: 'Linked market exists and is live', ok: !!m && m.status !== 'archived' && !!m.published, blocking: true, detail: !m ? 'Choose a market' : !m.published ? 'Market is not published yet' : '' });
    const mediaIds = [content.heroImage, ...(content.gallery || []).map((g) => g.image)].filter(Boolean);
    const missing = mediaIds.filter((id) => !d.media.find((x) => x.id === id && x.status === 'complete'));
    checks.push({ id: 'media', label: 'Media references are complete', ok: !missing.length, blocking: true, detail: missing.length ? `${missing.length} missing upload(s)` : '' });
    const r = e.research || {};
    checks.push({ id: 'rank-builder', label: 'Active builder (ranked listings)', ok: !!b && b.status !== 'archived' && !!b.published, blocking: false, scope: 'ranking', detail: 'Not shown in ranked listings until a live builder is linked.' });
    checks.push({ id: 'rank-score', label: 'Current research score (ranked listings)', ok: r.score != null, blocking: false, scope: 'ranking', detail: 'Research runs through the existing calculation workflow.' });
    checks.push({ id: 'rank-projection', label: 'Current projection (ranked listings)', ok: !!r.projection, blocking: false, scope: 'ranking', detail: '' });
  }
  if (collection === 'articles') {
    const issue = d.collections['magazine-issues'][content.issue];
    checks.push({ id: 'issue', label: 'Linked issue exists', ok: !!issue, blocking: true, detail: !issue ? 'Choose an issue' : '' });
    checks.push({ id: 'issue-live', label: 'Linked issue is live (article stays hidden otherwise)', ok: !!issue?.published && issue.status !== 'archived', blocking: false, detail: 'The article will not be public until its issue is published.' });
  }
  return { checks, errs };
}

function impactOf(collection, e) {
  if (collection !== 'builders') return null;
  const d = load();
  const n = Object.values(d.collections.projects).filter((p) => (p.draft || p.published)?.builder === e.id && p.status !== 'archived' && p.published).length;
  return { ineligibleListings: n };
}

function recordOut(collection, e, full = true) {
  const def = COLLECTIONS[collection];
  const content = e.draft || e.published || {};
  const d = load();
  const base = {
    id: e.id, collection, title: labelOf(collection, e), slug: content.slug, status: statusOf(e), revision: e.revision, publishedAt: e.publishedAt, updatedAt: e.updatedAt, hasDraft: !!e.draft && !deepEqual(e.draft, e.published),
  };
  if (collection === 'projects') {
    base.builder = d.collections.builders[content.builder] && labelOf('builders', d.collections.builders[content.builder]);
    base.market = d.collections.markets[content.market] && labelOf('markets', d.collections.markets[content.market]);
    base.ranked = e.research?.score != null && !!e.research?.projection && !!d.collections.builders[content.builder]?.published && e.status !== 'archived' && !!e.published;
  }
  if (collection === 'markets') {
    const latest = (e.pricing || []).map((p) => p.date).sort().pop();
    base.freshness = latest ? Math.round((Date.now() - Date.parse(latest)) / 864e5) : null;
    base.listings = Object.values(d.collections.projects).filter((p) => (p.draft || p.published)?.market === e.id).length;
  }
  if (collection === 'builders') base.listings = Object.values(d.collections.projects).filter((p) => (p.draft || p.published)?.builder === e.id).length;
  if (collection === 'magazine-issues') base.articles = Object.values(d.collections.articles).filter((a) => (a.draft || a.published)?.issue === e.id).length;
  if (collection === 'articles') { base.issue = d.collections['magazine-issues'][content.issue] && labelOf('magazine-issues', d.collections['magazine-issues'][content.issue]); base.access = content.accessLevel; }
  if (!full) return base;
  const { checks } = recordChecks(collection, e, content);
  const related = {};
  if (collection === 'markets') related.listings = Object.values(d.collections.projects).filter((p) => (p.draft || p.published)?.market === e.id).map((p) => ({ id: p.id, label: labelOf('projects', p), status: statusOf(p), collection: 'projects' }));
  if (collection === 'builders') related.projects = Object.values(d.collections.projects).filter((p) => (p.draft || p.published)?.builder === e.id).map((p) => ({ id: p.id, label: labelOf('projects', p), status: statusOf(p), collection: 'projects', delivery: p.published ? 'On track' : 'Not yet live' }));
  if (collection === 'magazine-issues') related.articles = Object.values(d.collections.articles).filter((a) => (a.draft || a.published)?.issue === e.id).map((a) => ({ id: a.id, label: labelOf('articles', a), status: statusOf(a), collection: 'articles' }));
  return {
    ...base, draft: e.draft, published: e.published, checks, research: e.research || null, pricing: e.pricing || null, related, impact: impactOf(collection, e),
    publicUrl: e.published && e.status !== 'archived' ? def.publicPath(e.published) : null,
    history: e.history.map(({ content: _c, ...h }) => h).reverse(),
  };
}

// ---- router --------------------------------------------------------------------
export async function mockRequest(method, fullPath, body) {
  await sleep(120);
  const d = load();
  const [path, query = ''] = fullPath.split('?');
  const params = new URLSearchParams(query);
  const seg = path.replace(/^\/api\/cms\//, '').split('/').map(decodeURIComponent);

  // auth
  if (seg[0] === 'auth') {
    if (seg[1] === 'login' && method === 'POST') {
      if (body.password !== 'admin123' || !body.email) throw new ApiError(401, 'Incorrect email or password.');
      const user = { ...STAFF, email: body.email };
      localStorage.setItem(SESSION, JSON.stringify(user));
      return { user };
    }
    if (seg[1] === 'session' && method === 'GET') {
      requireSession();
      try {
        const saved = JSON.parse(localStorage.getItem(SESSION));
        return { user: saved && saved.email ? saved : STAFF };
      } catch {
        return { user: STAFF };
      }
    }
    if (seg[1] === 'logout' && method === 'POST') { localStorage.removeItem(SESSION); return { ok: true }; }
  }
  requireSession();

  if (seg[0] === 'dashboard') {
    const unpublished = [
      ...Object.values(d.sections).filter((s) => statusOf(s) !== 'live').map((s) => ({ type: 'section', ...sectionOut(s, false) })),
      ...Object.entries(d.collections).flatMap(([c, items]) => Object.values(items).filter((e) => ['live_edits', 'draft'].includes(statusOf(e))).map((e) => ({ type: 'record', ...recordOut(c, e, false) }))),
    ];
    const recent = [
      ...Object.values(d.sections).filter((s) => s.publishedAt).map((s) => ({ type: 'section', key: s.key, title: SECTIONS[s.key].title, publishedAt: s.publishedAt, author: s.history.at(-1)?.author })),
      ...Object.entries(d.collections).flatMap(([c, items]) => Object.values(items).filter((e) => e.publishedAt).map((e) => ({ type: 'record', collection: c, id: e.id, title: labelOf(c, e), publishedAt: e.publishedAt, author: e.history.at(-1)?.author }))),
    ].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 8);
    const blockers = [];
    Object.entries(d.collections).forEach(([c, items]) => Object.values(items).forEach((e) => {
      if (statusOf(e) === 'archived') return;
      const { checks } = recordChecks(c, e, e.draft || e.published || {});
      checks.filter((x) => !x.ok).forEach((x) => blockers.push({ collection: c, id: e.id, title: labelOf(c, e), message: x.label + (x.detail ? ` — ${x.detail}` : ''), blocking: x.blocking, scope: x.scope }));
    }));
    return { unpublished, recent, blockers: blockers.filter((b) => b.blocking || b.scope === 'ranking').slice(0, 20) };
  }

  if (seg[0] === 'search') {
    const q = (params.get('q') || '').toLowerCase();
    if (q.length < 2) return { results: [] };
    const results = [
      ...Object.values(d.sections).filter((s) => `${SECTIONS[s.key].title} ${s.key}`.toLowerCase().includes(q)).slice(0, 8).map((s) => ({ type: SECTIONS[s.key].component ? 'Shared component' : 'Page section', label: SECTIONS[s.key].title, sub: s.key, key: s.key })),
      ...Object.entries(d.collections).flatMap(([c, items]) => Object.values(items).filter((e) => labelOf(c, e).toLowerCase().includes(q)).map((e) => ({ type: COLLECTIONS[c].label, label: labelOf(c, e), sub: statusOf(e), collection: c, id: e.id }))),
    ];
    return { results: results.slice(0, 12) };
  }

  if (seg[0] === 'sections') {
    if (!seg[1]) return { sections: Object.values(d.sections).map((s) => sectionOut(s, false)) };
    const s = d.sections[seg[1]];
    if (!s) throw notFound();
    if (!seg[2]) return sectionOut(s);
    if (seg[2] === 'history') return { history: s.history.map((h) => ({ ...h })).reverse() };
    if (seg[2] === 'draft' && method === 'PUT') {
      if (body.expectedRevision !== s.revision) throw stale(s);
      const errs = validateFields(SECTIONS[s.key].fields, body.content, '', { partial: true });
      if (Object.keys(errs).length) throw invalid(errs);
      s.draft = clone(body.content); s.revision += 1; s.updatedAt = now(); audit('section.save', s.key); persist();
      return sectionOut(s);
    }
    if (seg[2] === 'publish' && method === 'POST') {
      if (body.expectedRevision !== s.revision) throw stale(s);
      const content = s.draft || s.published;
      const errs = validateFields(SECTIONS[s.key].fields, content);
      if (Object.keys(errs).length) throw invalid(errs, 'Fix the highlighted fields before publishing.');
      if (d.__failPublish) { d.__failPublish = false; throw new ApiError(500, 'Publishing failed on the server. Your draft is safe — try again.'); }
      s.revision += 1; s.published = clone(content); s.draft = null; s.publishedRevision = s.revision; s.publishedAt = now(); s.updatedAt = now();
      s.history.push({ revision: s.revision, publishedAt: s.publishedAt, author: STAFF.name, content: clone(content) });
      audit('section.publish', s.key); persist();
      return sectionOut(s);
    }
  }

  if (seg[0] === 'collections') {
    const c = seg[1];
    if (!COLLECTIONS[c]) throw notFound();
    const items = d.collections[c];
    if (!seg[2]) {
      if (method === 'POST') {
        const content = body.content || {};
        const errs = validateFields(flatFields(COLLECTIONS[c]), content, '', { partial: true });
        if (content.slug && Object.values(items).some((o) => (o.draft || o.published)?.slug === content.slug)) errs.slug = 'That slug is already in use.';
        if (Object.keys(errs).length) throw invalid(errs);
        const id = `${c[0]}${++d.seq}`;
        items[id] = { id, revision: 1, status: 'draft', published: null, draft: clone(content), publishedAt: null, publishedRevision: 0, history: [], updatedAt: now(), research: c === 'projects' ? { grade: null, score: null, projection: null, evidence: [] } : undefined, pricing: c === 'markets' ? [] : undefined };
        audit('record.create', `${c}/${id}`); persist();
        return recordOut(c, items[id]);
      }
      const q = (params.get('q') || '').toLowerCase();
      const status = params.get('status'); const market = params.get('market'); const issue = params.get('issue');
      let rows = Object.values(items).map((e) => recordOut(c, e, false));
      if (q) rows = rows.filter((r) => `${r.title} ${r.slug}`.toLowerCase().includes(q));
      if (status) rows = rows.filter((r) => r.status === status);
      if (market) rows = rows.filter((r) => (items[r.id].draft || items[r.id].published)?.market === market);
      if (issue) rows = rows.filter((r) => (items[r.id].draft || items[r.id].published)?.issue === issue);
      const page = Math.max(1, Number(params.get('page')) || 1); const size = 8;
      return { items: rows.slice((page - 1) * size, page * size), total: rows.length, page, pageSize: size };
    }
    const e = items[seg[2]];
    if (!e) throw notFound();
    if (!seg[3]) return recordOut(c, e);
    if (seg[3] === 'history') return { history: e.history.map((h) => ({ ...h })).reverse() };
    if (seg[3] === 'draft' && method === 'PUT') {
      if (body.expectedRevision !== e.revision) throw stale(e);
      const errs = validateFields(flatFields(COLLECTIONS[c]), body.content, '', { partial: true });
      if (e.published && body.content.slug !== e.published.slug) errs.slug = 'The slug is locked after first publication.';
      if (body.content.slug && Object.values(items).some((o) => o.id !== e.id && (o.draft || o.published)?.slug === body.content.slug)) errs.slug = 'That slug is already in use.';
      if (Object.keys(errs).length) throw invalid(errs);
      e.draft = clone(body.content); e.revision += 1; e.updatedAt = now(); audit('record.save', `${c}/${e.id}`); persist();
      return recordOut(c, e);
    }
    if (seg[3] === 'publish' && method === 'POST') {
      if (body.expectedRevision !== e.revision) throw stale(e);
      const content = e.draft || e.published;
      const { checks, errs } = recordChecks(c, e, content);
      const failed = checks.filter((x) => x.blocking && !x.ok);
      if (failed.length) throw invalid(errs, `Cannot publish: ${failed.map((f) => f.label.toLowerCase()).join('; ')}.`);
      if (d.__failPublish) { d.__failPublish = false; throw new ApiError(500, 'Publishing failed on the server. Your draft is safe — try again.'); }
      e.revision += 1; e.published = clone(content); e.draft = null; e.status = 'live'; e.publishedAt = now(); e.publishedRevision = e.revision; e.updatedAt = now();
      e.history.push({ revision: e.revision, publishedAt: e.publishedAt, author: STAFF.name, content: clone(content) });
      audit('record.publish', `${c}/${e.id}`); persist();
      return recordOut(c, e);
    }
    if (seg[3] === 'archive' && method === 'POST') {
      if (body.expectedRevision !== e.revision) throw stale(e);
      const impact = impactOf(c, e);
      if (impact?.ineligibleListings && body.acknowledgedImpact !== impact.ineligibleListings) throw new ApiError(409, 'Confirm the number of listings that will become ineligible.', { details: { impact } });
      e.status = 'archived'; e.revision += 1; e.updatedAt = now(); audit('record.archive', `${c}/${e.id}`); persist();
      return recordOut(c, e);
    }
    if (seg[3] === 'pricing' && method === 'PUT') {
      if (body.expectedRevision !== e.revision) throw stale(e);
      const errs = {};
      (body.points || []).forEach((p, i) => {
        if (!p.date || Number.isNaN(Date.parse(p.date))) errs[`points.${i}.date`] = 'Enter a valid date.';
        else if (Date.parse(p.date) > Date.now()) errs[`points.${i}.date`] = 'Date cannot be in the future.';
        if (!(Number(p.value) > 0)) errs[`points.${i}.value`] = 'Enter a value above zero.';
        if (!p.unit) errs[`points.${i}.unit`] = 'Unit is required.';
        if (isEmpty(p.source)) errs[`points.${i}.source`] = 'A source is required for every price point.';
      });
      if (Object.keys(errs).length) throw invalid(errs);
      e.pricing = clone(body.points).map((p, i) => ({ ...p, id: p.id || `pp${Date.now()}${i}`, value: Number(p.value) })); e.revision += 1; e.updatedAt = now(); audit('market.pricing', e.id); persist();
      return recordOut(c, e);
    }
  }

  if (seg[0] === 'lookup') {
    const map = { developers: 'builders', micro_markets: 'markets', 'magazine-issues': 'magazine-issues', articles: 'articles', markets: 'markets' };
    const c = map[seg[1]];
    if (!c) throw notFound();
    const q = (params.get('q') || '').toLowerCase();
    const byId = params.get('id');
    const items = Object.values(d.collections[c]).filter((e) => (byId ? e.id === byId : labelOf(c, e).toLowerCase().includes(q))).map((e) => ({ id: e.id, label: labelOf(c, e), status: statusOf(e), hint: statusOf(e) === 'draft' ? 'Not published' : statusOf(e) === 'archived' ? 'Archived' : '' }));
    return { items: items.slice(0, 10) };
  }

  if (seg[0] === 'media') {
    if (method === 'POST') {
      const f = body.get('file');
      if (!f) throw invalid({ file: 'Choose a file.' });
      const kind = f.type === 'application/pdf' ? 'file' : 'image';
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf'].includes(f.type)) throw invalid({ file: 'Only JPG, PNG, WebP, SVG and PDF files are allowed.' });
      if (f.size > (kind === 'file' ? 20 : 8) * 1048576) throw invalid({ file: `File is too large (max ${kind === 'file' ? 20 : 8} MB).` });
      const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
      const m = { id: `m${++d.seq}`, kind, name: f.name, url, alt: body.get('alt') || '', size: f.size, type: f.type, createdAt: now(), status: 'complete' };
      d.media.unshift(m); persist();
      return m;
    }
    if (method === 'PUT') {
      const m = d.media.find((x) => x.id === seg[1]);
      if (!m) throw notFound();
      if (m.kind === 'image' && 'alt' in body) m.alt = body.alt;
      persist(); return m;
    }
    const kind = params.get('kind'); const q = (params.get('q') || '').toLowerCase();
    return { items: d.media.filter((m) => (!kind || m.kind === kind) && m.name.toLowerCase().includes(q)).map((m) => ({ ...m, usedBy: usageOf(d, m.id) })) };
  }
  throw notFound();
}

function usageOf(d, id) {
  const hits = [];
  const scan = (v) => JSON.stringify(v || {}).includes(`"${id}"`);
  Object.values(d.sections).forEach((s) => { if (scan(s.published) || scan(s.draft)) hits.push(SECTIONS[s.key].title); });
  Object.entries(d.collections).forEach(([c, items]) => Object.values(items).forEach((e) => { if (scan(e.published) || scan(e.draft)) hits.push(labelOf(c, e)); }));
  return hits.slice(0, 5);
}
