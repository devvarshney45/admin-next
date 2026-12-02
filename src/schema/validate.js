// Client-side validation driven by the field schema. The server stays authoritative;
// this gives instant, field-level feedback and is reused by the mock API.

const URL_RE = /^(https?:\/\/[^\s]+|\/[^\s]*|mailto:[^\s]+|tel:[^\s]+|#[^\s]*)$/i;

export function isEmpty(v) {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.values(v).every(isEmpty);
  return false;
}

// opts.partial: draft saves only reject malformed values; required fields are
// enforced at publish time (drafts may be incomplete).
export function validateFields(fields, values, base = '', opts = {}) {
  const errors = {};
  const data = values || {};
  for (const f of fields) {
    const path = base ? `${base}.${f.name}` : f.name;
    const v = data[f.name];

    if (f.type === 'group') {
      Object.assign(errors, validateFields(f.fields, v, path, opts));
      continue;
    }
    if (f.type === 'list') {
      const rows = Array.isArray(v) ? v : [];
      if (!opts.partial && f.required && rows.length === 0) errors[path] = `Add at least one ${f.itemLabel || 'item'}.`;
      if (f.max && rows.length > f.max) errors[path] = `No more than ${f.max} items.`;
      rows.forEach((row, i) => Object.assign(errors, validateFields(f.fields, row, `${path}.${i}`, opts)));
      continue;
    }

    if (!opts.partial && f.required && isEmpty(v)) {
      errors[path] = `${f.label} is required.`;
      continue;
    }
    if (isEmpty(v)) continue;

    if (f.type === 'url' && !URL_RE.test(String(v).trim())) {
      errors[path] = 'Enter a full link (https://…), a site path (/…), mailto: or tel:.';
    }
    if ((f.type === 'text' || f.type === 'textarea') && f.max && String(v).length > f.max) {
      errors[path] = `${f.label} must be ${f.max} characters or fewer (now ${String(v).length}).`;
    }
    if (f.type === 'number') {
      const n = Number(v);
      if (Number.isNaN(n)) errors[path] = `${f.label} must be a number.`;
      else if (f.min !== undefined && n < f.min) errors[path] = `${f.label} must be at least ${f.min}.`;
      else if (f.maxValue !== undefined && n > f.maxValue)
        errors[path] = `${f.label} must be at most ${f.maxValue}.`;
    }
    if (f.type === 'date' && Number.isNaN(Date.parse(v))) errors[path] = 'Enter a valid date.';
    if (f.type === 'slug' && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v))
      errors[path] = 'Use lowercase letters, numbers and hyphens only.';
  }
  return errors;
}

// Cross-field rules that the PRD calls out (e.g. budget ordering on listings).
export function validateRules(rules = [], values) {
  const errors = {};
  for (const r of rules) {
    const msg = r.check(values || {});
    if (msg) errors[r.path] = msg;
  }
  return errors;
}

export function deepEqual(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

export function getIn(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function setIn(obj, path, value) {
  const keys = path.split('.');
  const clone = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cur = clone;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) {
      cur[k] = value;
    } else {
      const next = cur[k];
      cur[k] = Array.isArray(next) ? [...next] : { ...(next || {}) };
      cur = cur[k];
    }
  });
  return clone;
}

// Build an empty value tree for a field list (used for new list rows / records).
export function blankFor(fields) {
  const out = {};
  for (const f of fields) {
    if (f.type === 'group') out[f.name] = blankFor(f.fields);
    else if (f.type === 'list') out[f.name] = [];
    else out[f.name] = f.defaultValue ?? '';
  }
  return out;
}
