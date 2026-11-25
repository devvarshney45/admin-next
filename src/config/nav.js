export function isRoleAllowed(roles, role) {
  if (!roles || roles.length === 0) return true
  if (role === 'admin') return true
  return roles.includes(role)
}

export const NAV = [
  {
    id: 'dashboard',
    label: 'Overview',
    group: 'Workspace',
    icon: 'LayoutDashboard',
    path: '/admin/analytics/dashboard',
    roles: ['founder', 'analyst'],
    mode: 'dashboard'
  },
  {
    id: 'requests',
    label: 'Requests',
    group: 'Workspace',
    icon: 'ClipboardList',
    path: '/admin/requests',
    roles: ['founder', 'support', 'analyst'],
    mode: 'requests'
  },
  {
    id: 'research',
    label: 'Research workspace',
    group: 'Intelligence',
    icon: 'FlaskConical',
    path: '/admin/research',
    roles: ['founder', 'analyst'],
    mode: 'research'
  },
  {
    id: 'reports',
    label: 'Reports & delivery',
    group: 'Intelligence',
    icon: 'FileText',
    path: '/admin/reports',
    roles: ['founder', 'analyst'],
    mode: 'list'
  },
  {
    id: 'catalog',
    label: 'Listings & builders',
    group: 'Intelligence',
    icon: 'Building2',
    path: '/admin/catalog/projects',
    roles: ['founder', 'analyst'],
    mode: 'catalog',
    tabs: [
      { id: 'projects', label: 'Projects', path: '/admin/catalog/projects' },
      { id: 'developers', label: 'Developers', path: '/admin/catalog/developers' },
      { id: 'micro-markets', label: 'Micro-Markets', path: '/admin/catalog/micro-markets' },
      { id: 'delivery-records', label: 'Delivery Records', path: '/admin/catalog/delivery-records' }
    ]
  },
  {
    id: 'sources',
    label: 'Data & pricing',
    group: 'Intelligence',
    icon: 'Database',
    path: '/admin/data-sources',
    roles: ['founder', 'analyst'],
    mode: 'sources',
    tabs: [
      { id: 'sources', label: 'Data Feeds', path: '/admin/data-sources' },
      { id: 'price-points', label: 'Price Points', path: '/admin/data-sources/price-points' },
      { id: 'freshness', label: 'Freshness Audit', path: '/admin/data-sources/freshness-report' }
    ]
  },
  {
    id: 'content',
    label: 'Content & moderation',
    group: 'Publishing',
    icon: 'Newspaper',
    path: '/admin/content/articles',
    roles: ['founder', 'editor'],
    mode: 'content',
    tabs: [
      { id: 'articles', label: 'Articles & Notes', path: '/admin/content/articles' },
      { id: 'magazine', label: 'Magazine Editions', path: '/admin/content/magazine/issues' },
      { id: 'founder-questions', label: 'Founder Q&A Queue', path: '/admin/content/founder-questions' }
    ]
  },
  {
    id: 'enquiries',
    label: 'Customer enquiries',
    group: 'Publishing',
    icon: 'Inbox',
    path: '/admin/enquiries',
    roles: ['founder', 'support'],
    mode: 'list'
  },
  {
    id: 'developer-audits',
    label: 'Developer audits',
    group: 'Publishing',
    icon: 'ShieldCheck',
    path: '/admin/developer-audits',
    roles: ['founder'], // Chinese Wall: strictly Founder only!
    mode: 'list'
  },
  {
    id: 'config',
    label: 'Scoring configuration',
    group: 'Administration',
    icon: 'SlidersHorizontal',
    path: '/admin/config/versions',
    roles: ['founder'],
    mode: 'config'
  },
  {
    id: 'payments',
    label: 'Payments & refunds',
    group: 'Administration',
    icon: 'CreditCard',
    path: '/admin/payments',
    roles: ['founder'],
    mode: 'payments'
  },
  {
    id: 'audit',
    label: 'Audit logs',
    group: 'Administration',
    icon: 'ScrollText',
    path: '/admin/audit-logs',
    roles: ['founder'],
    mode: 'audit'
  },
  {
    id: 'system',
    label: 'System operations',
    group: 'Administration',
    icon: 'Settings',
    path: '/admin/system/health',
    roles: ['founder', 'analyst', 'editor', 'support'],
    mode: 'system'
  }
]

export const MODULE_INFO = {
  dashboard: ['Operational overview', 'A concise executive view of report activity, revenue, turnaround times and data freshness.'],
  requests: ['Requests queue', 'Triage incoming report requests, assign research analysts, append internal notes and update status.'],
  research: ['Research workspace', 'Evidence-first research workspace. Capture verified facts, draft 6-layer scores, compute deterministic previews, and publish via Maker-Checker.'],
  reports: ['Reports & delivery', 'Generate report PDFs from vetted data, mark reviewed reports ready and dispatch to customers via WhatsApp and email.'],
  catalog: ['Listings & builders', 'Maintain projects, developers, micro-markets and delivery records. Manual ranking overrides are strictly forbidden.'],
  sources: ['Data sources & pricing', 'Manage reputable data feeds, refresh intervals, freshness windows and dated, sourced price points.'],
  content: ['Content & moderation', 'Manage magazine editions, articles, and moderate public Ask the Founder questions.'],
  enquiries: ['Customer enquiries', 'Review and triage general customer enquiries and physical copy requests.'],
  'developer-audits': ['Developer audit enquiries', 'Founder-only queue. Strictly separated by a Chinese Wall from ratings and analyst workflows.'],
  config: ['Scoring configuration', 'Inspect scoring weight version history, publish approved parameters, and run deterministic recomputations.'],
  payments: ['Payments & refunds', 'Founder-only financial ledger with GST invoice breakdown (CGST/SGST/IGST) and gateway refunds.'],
  audit: ['Audit logs', 'Searchable, immutable ledger of sensitive administrative actions and configuration changes.'],
  system: ['System operations', 'Check backend health diagnostics and run automated data retention cleanup when authorized.']
}

export const ACTIONS = {
  requests: [
    {
      label: 'Assign request',
      method: 'POST',
      path: '/admin/requests/{id}/assign',
      roles: ['founder', 'support', 'analyst'],
      body: { assigned_to: '', note: '' },
      hint: 'Replace {id} with the request ID. Specify the staff identifier.'
    },
    {
      label: 'Change status',
      method: 'POST',
      path: '/admin/requests/{id}/status',
      roles: ['founder', 'support', 'analyst'],
      body: { status: 'in_research', note: '' },
      hint: 'Allowed statuses: in_research, in_review, ready, delivered, closed.'
    },
    {
      label: 'Add internal note',
      method: 'POST',
      path: '/admin/requests/{id}/notes',
      roles: ['founder', 'support', 'analyst'],
      body: { note: '' },
      hint: 'Append an internal research or triage note to the request dossier.'
    },
    {
      label: 'Grant free exception',
      method: 'POST',
      path: '/admin/requests/{id}/free-exception',
      roles: ['founder', 'support'], // Strictly gated from Analyst per API.md 3.3
      body: { reason: '' },
      hint: 'Founder or Support only. Administrative waiver requires an explicit reason (audited in audit_log).'
    }
  ],
  reports: [
    {
      label: 'Generate report',
      method: 'POST',
      path: '/admin/reports/generate',
      roles: ['founder', 'analyst'],
      body: { request_id: '', report_type: 'lite' },
      hint: 'Report type: lite or full. Compiles PDF from vetted data.'
    },
    {
      label: 'Mark report ready',
      method: 'POST',
      path: '/admin/reports/{id}/ready',
      roles: ['founder', 'analyst'],
      body: {},
      hint: 'Replace {id} with report ID. Flags report as reviewed and approved.'
    },
    {
      label: 'Deliver report',
      method: 'POST',
      path: '/admin/reports/{id}/deliver',
      roles: ['founder', 'analyst'],
      requiresConfirmation: true,
      confirmMessage: 'This will dispatch the approved report PDF to the customer via WhatsApp and authenticated email.',
      body: {},
      hint: 'Replace {id} with report ID. Dispatches secure link to customer and marks request delivered.'
    }
  ],
  catalog: [
    {
      label: 'Create project',
      method: 'POST',
      path: '/admin/catalog/projects',
      roles: ['founder', 'analyst'],
      body: {
        name: '',
        slug: '',
        developer_id: '',
        micro_market_id: '',
        rera_number: '',
        launch_date: '',
        promised_possession_date: '',
        price_per_sqft: 0
      },
      hint: 'Note: Manual rank overrides (rank, boost, priority, weight) are strictly forbidden and rejected with 400.'
    },
    {
      label: 'Update project',
      method: 'PUT',
      path: '/admin/catalog/projects/{id}',
      roles: ['founder', 'analyst'],
      body: { name: '', slug: '', developer_id: '', micro_market_id: '' },
      hint: 'Replace {id}. Rank overrides are rejected by the API.'
    },
    {
      label: 'Create developer',
      method: 'POST',
      path: '/admin/catalog/developers',
      roles: ['founder', 'analyst'],
      body: { name: '', slug: '', rera_ids: [], headquarters: '', description: '' },
      hint: 'Create developer profile. Enter official RERA developer IDs.'
    },
    {
      label: 'Update developer',
      method: 'PUT',
      path: '/admin/catalog/developers/{id}',
      roles: ['founder', 'analyst'],
      body: { name: '', slug: '', rera_ids: [], headquarters: '' },
      hint: 'Replace {id} with developer ID.'
    },
    {
      label: 'Add delivery record',
      method: 'POST',
      path: '/admin/catalog/delivery-records',
      roles: ['founder', 'analyst'],
      body: { developer_id: '', status: 'on_time', as_of: 'YYYY-MM-DD', notes: '' },
      hint: 'Delivery status categories: on_time, delayed, stalled.'
    },
    {
      label: 'Create micro-market',
      method: 'POST',
      path: '/admin/catalog/micro-markets',
      roles: ['founder', 'analyst'],
      body: { name: '', slug: '', summary: '', geography: {} },
      hint: 'Add micro-market with summary and geography details.'
    },
    {
      label: 'Update micro-market',
      method: 'PUT',
      path: '/admin/catalog/micro-markets/{id}',
      roles: ['founder', 'analyst'],
      body: { name: '', slug: '', summary: '', geography: {} },
      hint: 'Replace {id} with micro-market ID.'
    }
  ],
  sources: [
    {
      label: 'Create data feed',
      method: 'POST',
      path: '/admin/data-sources',
      roles: ['founder', 'analyst'],
      body: {
        name: '',
        type: 'official_rera',
        url: '',
        refresh_interval: '24h',
        freshness_window_days: 7,
        terms_note: ''
      },
      hint: 'Register a reputable data feed with refresh and freshness parameters.'
    },
    {
      label: 'Update data feed',
      method: 'PUT',
      path: '/admin/data-sources/{id}',
      roles: ['founder', 'analyst'],
      body: { name: '', refresh_interval: '24h', freshness_window_days: 7 },
      hint: 'Replace {id} with data source ID.'
    },
    {
      label: 'Add verified price point',
      method: 'POST',
      path: '/admin/data-sources/price-points',
      roles: ['founder', 'analyst'],
      body: { micro_market_id: '', price_per_sqft: 0, source_id: '', as_of: 'YYYY-MM-DD' },
      hint: 'source_id and as_of are mandatory. Data older than freshness window is marked stale.'
    }
  ],
  content: [
    {
      label: 'Create article',
      method: 'POST',
      path: '/admin/content/articles',
      roles: ['founder', 'editor'],
      body: { type: 'article', title: '', slug: '', excerpt: '', body: '', status: 'draft' },
      hint: 'Create article, market note, or CMS page. Allowed statuses: draft, published, archived.'
    },
    {
      label: 'Update article',
      method: 'PUT',
      path: '/admin/content/articles/{id}',
      roles: ['founder', 'editor'],
      body: { title: '', slug: '', excerpt: '', body: '', status: 'draft' },
      hint: 'Replace {id} with article ID.'
    },
    {
      label: 'Create magazine issue',
      method: 'POST',
      path: '/admin/content/magazine/issues',
      roles: ['founder', 'editor'],
      body: { title: '', slug: '', access_level: 'free', summary: '' },
      hint: 'Create quarterly magazine edition.'
    },
    {
      label: 'Update magazine issue',
      method: 'PUT',
      path: '/admin/content/magazine/issues/{id}',
      roles: ['founder', 'editor'],
      body: { title: '', slug: '', access_level: 'free', is_published: false },
      hint: 'Replace {id} with issue ID.'
    },
    {
      label: 'Answer founder question',
      method: 'POST',
      path: '/admin/content/founder-questions/{id}/answer',
      roles: ['founder', 'editor'],
      body: { answer: '', article_id: '', notify_asker: false },
      hint: 'Moderate and answer user question. Question must have consent to publish.'
    },
    {
      label: 'Reject founder question',
      method: 'POST',
      path: '/admin/content/founder-questions/{id}/reject',
      roles: ['founder', 'editor'],
      body: { reason: '' },
      hint: 'Replace {id} with question ID. Rejects inappropriate or off-topic questions.'
    }
  ],
  enquiries: [
    {
      label: 'Update enquiry',
      method: 'PATCH',
      path: '/admin/enquiries/{id}',
      roles: ['founder', 'support'],
      body: { status: 'in_progress', notes: '' },
      hint: 'Replace {id}. Triage general enquiry.'
    }
  ],
  'developer-audits': [
    {
      label: 'Update developer audit',
      method: 'PATCH',
      path: '/admin/developer-audits/{id}',
      roles: ['founder'], // Strictly Founder only!
      body: { status: 'in_progress', notes: '' },
      hint: 'Founder-only. Developer audit queue is strictly walled off from ratings.'
    }
  ],
  config: [
    {
      label: 'Publish config version',
      method: 'POST',
      path: '/admin/config/{key}/publish',
      roles: ['founder'],
      body: { value: {}, note: '' },
      hint: 'Replace {key} (e.g. score_weights, grade_bands). Validates sum of weights (100) and thresholds.'
    },
    {
      label: 'Recompute all scores',
      method: 'POST',
      path: '/admin/config/recompute-all',
      roles: ['founder'],
      requiresConfirmation: true,
      confirmMessage: 'WARNING: This is a deterministic, platform-wide operation that recalculates all published project and builder scores against active configurations.',
      body: { confirmation: true },
      hint: 'Founder-only. Triggers score recalculations across all active projects and developers.'
    }
  ],
  payments: [
    {
      label: 'Refund payment',
      method: 'POST',
      path: '/admin/payments/{id}/refund',
      roles: ['founder'],
      requiresConfirmation: true,
      confirmMessage: 'WARNING: This will initiate a live financial refund via Razorpay API and update transaction records. Are you sure?',
      body: { reason: '', amount_paise: null },
      hint: 'Replace {id} with payment ID. Trigger gateway refund.'
    }
  ],
  system: [
    {
      label: 'Run maintenance',
      method: 'POST',
      path: '/admin/system/maintenance',
      roles: ['founder'], // Strictly Founder only per API.md 3.14
      requiresConfirmation: true,
      confirmMessage: 'Automated data retention cleanup will purge expired sessions, 2FA challenges, and stale OTPs. Proceed?',
      body: { confirmation: true },
      hint: 'Founder-only. Automated data retention cleanup.'
    }
  ]
}

