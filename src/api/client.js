
import { mockRequest } from './mock.js';
import { ApiError } from './errors.js';

export { ApiError };

const USE_MOCK = import.meta.env.VITE_CMS_MOCK === 'true';

const unauthorizedListeners = new Set();
export function onUnauthorized(fn) {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
}

async function realRequest(method, path, body, { isForm = false } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: { message: text.slice(0, 200) } };
    }
  }
  if (!res.ok) {
    const err = data?.error || {};
    let fields = err.fields;
    if (!fields && Array.isArray(err.details)) {
      fields = {};
      for (const issue of err.details) {
        if (issue?.field && issue?.message && !fields[issue.field]) {
          fields[issue.field] = issue.message;
        }
      }
    }
    throw new ApiError(res.status, err.message || defaultMessage(res.status), {
      fields: fields || {},
      details: err,
    });
  }
  return data;
}

function defaultMessage(status) {
  switch (status) {
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have access to do that.';
    case 404:
      return 'That record could not be found.';
    case 409:
      return 'This item was changed by someone else.';
    case 422:
      return 'Some fields need attention.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

async function request(method, path, body, opts) {
  try {
    return USE_MOCK
      ? await mockRequest(method, path, body, opts)
      : await realRequest(method, path, body, opts);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.includes('/auth/')) {
      unauthorizedListeners.forEach((fn) => fn());
    }
    if (!(e instanceof ApiError)) {
      throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
    }
    throw e;
  }
}

const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  isMock: USE_MOCK,

  // Auth
  login: (email, password) => request('POST', '/api/cms/auth/login', { email, password }),
  session: () => request('GET', '/api/cms/auth/session'),
  logout: () => request('POST', '/api/cms/auth/logout'),

  // Dashboard + search
  dashboard: () => request('GET', '/api/cms/dashboard'),
  search: (q) => request('GET', `/api/cms/search${qs({ q })}`),

  // Pages and shared components (sections)
  listSections: () => request('GET', '/api/cms/sections'),
  getSection: (key) => request('GET', `/api/cms/sections/${encodeURIComponent(key)}`),
  saveSectionDraft: (key, expectedRevision, content) =>
    request('PUT', `/api/cms/sections/${encodeURIComponent(key)}/draft`, {
      expectedRevision,
      content,
    }),
  publishSection: (key, expectedRevision) =>
    request('POST', `/api/cms/sections/${encodeURIComponent(key)}/publish`, { expectedRevision }),
  sectionHistory: (key) => request('GET', `/api/cms/sections/${encodeURIComponent(key)}/history`),

  // Collections
  listCollection: (collection, params) =>
    request('GET', `/api/cms/collections/${collection}${qs(params)}`),
  createRecord: (collection, content) =>
    request('POST', `/api/cms/collections/${collection}`, { content }),
  getRecord: (collection, id) => request('GET', `/api/cms/collections/${collection}/${id}`),
  saveRecordDraft: (collection, id, expectedRevision, content) =>
    request('PUT', `/api/cms/collections/${collection}/${id}/draft`, {
      expectedRevision,
      content,
    }),
  publishRecord: (collection, id, expectedRevision) =>
    request('POST', `/api/cms/collections/${collection}/${id}/publish`, { expectedRevision }),
  archiveRecord: (collection, id, expectedRevision, acknowledgedImpact) =>
    request('POST', `/api/cms/collections/${collection}/${id}/archive`, {
      expectedRevision,
      ...(acknowledgedImpact !== undefined ? { acknowledgedImpact } : {}),
    }),
  recordHistory: (collection, id) =>
    request('GET', `/api/cms/collections/${collection}/${id}/history`),
  // Sourced price history has its own action (PRD §3 Markets).
  savePricing: (id, expectedRevision, points) =>
    request('PUT', `/api/cms/collections/markets/${id}/pricing`, { expectedRevision, points }),

  // Authorised lookups for relationship pickers
  lookup: (target, { q, id } = {}) => request('GET', `/api/cms/lookup/${target}${qs({ q, id })}`),

  // Media
  listMedia: (params) => request('GET', `/api/cms/media${qs(params)}`),
  uploadMedia: (file, meta) => {
    const form = new FormData();
    form.append('file', file);
    Object.entries(meta || {}).forEach(([k, v]) => form.append(k, v ?? ''));
    return request('POST', '/api/cms/media', form, { isForm: true });
  },
  updateMedia: (id, meta) => request('PUT', `/api/cms/media/${id}`, meta),
};

// Upload limits mirrored client-side for fast feedback; the server stays authoritative.
export const MEDIA_RULES = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'], maxMB: 8 },
  file: { types: ['application/pdf'], maxMB: 20 },
};
