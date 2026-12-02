import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../api/client.js';
import { blankFor, deepEqual, validateFields, validateRules } from '../schema/validate.js';

// Draft/publish state machine shared by every editor (sections and collection
// records). It guarantees the PRD's save/publish behaviour on the client:
//  - edits stay local until "Save draft"; drafts are private
//  - publish saves any pending edits first, then publishes the saved revision
//  - a 409 keeps the staff member's unsaved values and offers to reload the
//    server revision, or keep the edits and re-base onto it
//  - a failed publish shows a readable error and the draft is retained
export default function useEditor({ load, save, publish, fields, rules, deps = [] }) {
  const [entity, setEntity] = useState(null);
  const [values, setValues] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { tone, text }
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(null); // 'saving' | 'publishing' | 'loading'
  const alive = useRef(true);
  const reqIdRef = useRef(0);
  // Re-arm on mount: StrictMode mounts, unmounts and remounts effects in dev.
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const baselineOf = useCallback((e) => (e.draft ?? e.published ?? blankFor(fields)), [fields]);

  const reload = useCallback(async ({ keepValues = false } = {}) => {
    const reqId = ++reqIdRef.current;
    setBusy('loading'); setLoadError(null);
    try {
      const e = await load();
      if (!alive.current || reqId !== reqIdRef.current) return null;
      setEntity(e);
      if (!keepValues) setValues(structuredClone(baselineOf(e)));
      setConflict(false); setErrors({});
      return e;
    } catch (err) {
      if (alive.current && reqId === reqIdRef.current) setLoadError(err);
      return null;
    } finally {
      if (alive.current && reqId === reqIdRef.current) setBusy(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, baselineOf, ...deps]);

  useEffect(() => { setEntity(null); setValues(null); setMessage(null); reload(); }, [reload]);

  const dirty = useMemo(() => !!entity && !!values && !deepEqual(values, baselineOf(entity)), [entity, values, baselineOf]);

  // Draft exists on the server that differs from live content.
  const hasPrivateDraft = !!entity?.hasDraft;

  const localErrors = useCallback((partial) => ({
    ...validateFields(fields, values, '', { partial }),
    ...(partial ? {} : validateRules(rules, values)),
  }), [fields, values, rules]);

  const handleError = (e, fallback) => {
    if (e instanceof ApiError && e.status === 409 && !e.details?.impact) { setConflict(true); setMessage({ tone: 'error', text: e.message }); return; }
    if (e instanceof ApiError && e.status === 422) { setErrors(e.fields || {}); setMessage({ tone: 'error', text: e.message }); return; }
    setMessage({ tone: 'error', text: e.message || fallback });
  };

  const change = useCallback((next) => { setValues(next); setMessage(null); }, []);

  const saveDraft = useCallback(async () => {
    const errs = localErrors(true);
    setErrors(errs);
    if (Object.keys(errs).length) { setMessage({ tone: 'error', text: 'Fix the highlighted fields to save.' }); return null; }
    setBusy('saving'); setMessage(null);
    try {
      const e = await save(entity.revision, values);
      if (!alive.current) return e;
      setEntity(e); setErrors({}); setConflict(false);
      return e;
    } catch (err) { handleError(err, 'Could not save the draft.'); return null; } finally { if (alive.current) setBusy(null); }
  }, [entity, values, localErrors, save]);

  const publishNow = useCallback(async () => {
    let current = entity;
    if (dirty) {
      current = await saveDraft();
      if (!current) return null;
    }
    setBusy('publishing'); setMessage(null);
    try {
      const e = await publish(current.revision);
      if (!alive.current) return e;
      setEntity(e); setValues(structuredClone(baselineOf(e))); setErrors({}); setConflict(false);
      return e;
    } catch (err) {
      handleError(err, 'Publishing failed. Your draft is kept.');
      return null;
    } finally { if (alive.current) setBusy(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity, dirty, saveDraft, publish, baselineOf]);

  return {
    entity, setEntity, values, change, setValues, dirty, hasPrivateDraft, errors, setErrors, message, setMessage, conflict, busy, loadError,
    reload, saveDraft, publishNow,
    reloadServer: () => reload({ keepValues: false }),
    keepMine: () => reload({ keepValues: true }),
    loadIntoDraft: (content) => { setValues(structuredClone(content)); setMessage({ tone: 'info', text: 'Earlier revision loaded as an unsaved draft. Save it, then publish to restore.' }); },
    validateAll: () => { const errs = localErrors(false); setErrors(errs); return errs; },
  };
}
