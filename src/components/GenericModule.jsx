import React, { useEffect, useState } from 'react'
import {
  RefreshCw, Search, ChevronRight, AlertCircle, CircleHelp,
  ArrowUpRight, ShieldCheck, CheckCircle2, User, Phone, Mail,
  Calendar, FileText, CreditCard, Clock, Lock
} from 'lucide-react'
import { api, pickItems, prettyJson, titleCase, formatPaise } from '../config/api'
import { MODULE_INFO, ACTIONS, isRoleAllowed } from '../config/nav'
import { JsonView } from './JsonView'
import { ConfirmModal } from './ConfirmModal'

export function GenericModule({ item, token, role, onUnauthorized }) {
  // Active tab for multi-resource modules (Catalog, Sources, Content)
  const [activeTabId, setActiveTabId] = useState(item.tabs?.[0]?.id || null)

  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  // Detailed selected record state
  const [selectedId, setSelectedId] = useState(null)
  const [detailData, setDetailData] = useState(null)
  const [detailBusy, setDetailBusy] = useState(false)

  // API Execution Form states
  const [action, setAction] = useState(null)
  const [pathOverride, setPathOverride] = useState('')
  const [method, setMethod] = useState('GET')
  const [body, setBody] = useState('{}')
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState(null)

  const info = MODULE_INFO[item.id] || ['Admin Module', '']

  // Determine active list path based on selected tab or module default
  const currentTab = item.tabs?.find((t) => t.id === activeTabId)
  const currentListPath = currentTab ? currentTab.path : item.path

  async function load() {
    setBusy(true)
    setError('')
    setSelectedId(null)
    setDetailData(null)
    try {
      const qParams = new URLSearchParams()
      if (query.trim()) {
        qParams.set('q', query.trim())
      }
      qParams.set('page', '1')
      qParams.set('page_size', '25')

      const res = await api(currentListPath, {
        token,
        query: qParams.toString(),
        onUnauthorized
      })
      setData(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // Load when module or tab changes
  useEffect(() => {
    load()
  }, [item.id, activeTabId])

  // Fetch detailed dossier on selection for detailed endpoints (requests, payments)
  async function selectRow(row, fallbackId) {
    const id = row.id ?? row.reference ?? row.slug ?? fallbackId
    if (selectedId === id) {
      setSelectedId(null)
      setDetailData(null)
      return
    }

    setSelectedId(id)
    setDetailData(null)

    // Prepopulate action path if an action is active with {id}
    if (action?.path && action.path.includes('{id}')) {
      setPathOverride(action.path.replace('{id}', id))
    }

    // Detail fetch for Requests
    if (item.id === 'requests' && (row.id || row.reference)) {
      setDetailBusy(true)
      try {
        const full = await api(`/admin/requests/${row.id || row.reference}`, { token, onUnauthorized })
        setDetailData(full)
      } catch (err) {
        setDetailData(row)
      } finally {
        setDetailBusy(false)
      }
    }
    // Detail fetch for Payments
    else if (item.id === 'payments' && row.id) {
      setDetailBusy(true)
      try {
        const full = await api(`/admin/payments/${row.id}`, { token, onUnauthorized })
        setDetailData(full)
      } catch (err) {
        setDetailData(row)
      } finally {
        setDetailBusy(false)
      }
    } else {
      setDetailData(row)
    }
  }

  function chooseAction(a) {
    setAction(a)
    let p = a.path
    if (selectedId && p.includes('{id}')) {
      p = p.replace('{id}', selectedId)
    }
    setPathOverride(p)
    setMethod(a.method)
    setBody(prettyJson(a.body))
    setResult(null)
  }

  function handleFormSubmit(e) {
    e.preventDefault()
    if (action?.requiresConfirmation) {
      setPendingAction({
        title: `Confirm ${action.label}`,
        message: action.confirmMessage || 'Are you sure you want to proceed with this operation?',
        action
      })
    } else {
      executeRequest()
    }
  }

  async function executeRequest() {
    setSaving(true)
    setError('')
    setResult(null)
    setPendingAction(null)
    try {
      let payload
      if (method !== 'GET' && method !== 'DELETE') {
        try {
          payload = JSON.parse(body || '{}')
        } catch {
          throw new Error('Request body must be valid JSON format.')
        }

        // Anti-Rank Override Client Guard
        if (item.id === 'catalog' && payload) {
          const forbidden = ['rank', 'boost', 'priority', 'weight'].filter((f) => f in payload)
          if (forbidden.length > 0) {
            throw new Error(`Manual rank overrides (${forbidden.join(', ')}) are strictly forbidden by NextMillion policy and will be rejected with 400 RANK_OVERRIDE_FORBIDDEN.`)
          }
        }
      }

      const res = await api(pathOverride, {
        token,
        method,
        body: payload,
        onUnauthorized
      })
      setResult(res)

      if (method === 'GET') {
        setData(res)
      } else {
        // Refresh list after mutation
        load()
      }
    } catch (err) {
      setError(err.message)
      setResult(err.payload || null)
    } finally {
      setSaving(false)
    }
  }

  const items = pickItems(data)
  // Filter actions by role! Non-founders won't see founder-only actions
  const allActions = ACTIONS[item.id] || []
  const allowedActions = allActions.filter((a) => isRoleAllowed(a.roles, role))

  return (
    <div className="generic-module-view">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow">{item.group.toUpperCase()}</div>
          <h1>{info[0]}</h1>
          <p className="muted">{info[1]}</p>
        </div>
        <button className="btn outline" onClick={load} disabled={busy}>
          <RefreshCw size={15} className={busy ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Multi-Resource Sub Tabs (e.g. Catalog, Sources, Content) */}
      {item.tabs && item.tabs.length > 0 && (
        <div className="sub-tab-bar" style={{ marginBottom: '20px' }}>
          {item.tabs.map((tab) => (
            <button
              key={tab.id}
              className={`sub-tab-btn ${activeTabId === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTabId(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Model-Ranked Policy Banner for Catalog */}
      {item.id === 'catalog' && (
        <div className="alert integrity-alert">
          <ShieldCheck size={16} />
          <div>
            <b>Model-Ranked Listing Policy:</b> Listings and Leaderboard rankings are purely mathematical projections derived from verified evidence. Manual rank overrides (<code>rank</code>, <code>boost</code>, <code>priority</code>, <code>weight</code>) are rejected by the API.
          </div>
        </div>
      )}

      {/* Chinese Wall Banner for Developer Audits */}
      {item.id === 'developer-audits' && (
        <div className="alert integrity-alert">
          <Lock size={16} />
          <div>
            <b>Chinese Wall Notice:</b> Developer Marketing Efforts Audits are strictly segregated from Ratings Analysts to guarantee independence.
          </div>
        </div>
      )}

      {error && (
        <div className="alert error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="module-layout">
        {/* Left Side: Records List & Detailed Dossier */}
        <section className="panel list-panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">RECORDS</span>
              <h3>{currentTab ? currentTab.label : item.label}</h3>
            </div>
            <span className="count-pill">
              {items.length} {items.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
                placeholder="Search records…"
              />
            </div>
            <button className="btn small outline" onClick={load} disabled={busy}>
              Search
            </button>
          </div>

          {busy ? (
            <div className="empty-state">Loading records…</div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <CircleHelp size={24} />
              <b>No records found</b>
              <span>This endpoint returned an empty list or requires specific query parameters.</span>
            </div>
          ) : (
            <div className="record-list">
              {items.map((row, i) => {
                const id = row.id ?? row.reference ?? row.slug ?? i
                const primary =
                  row.reference ||
                  row.name ||
                  row.title ||
                  row.project_name ||
                  row.email ||
                  row.id ||
                  `Record ${i + 1}`
                const secondary = [
                  row.status,
                  row.type,
                  row.micro_market || row.market,
                  row.role,
                  row.amount_paise ? formatPaise(row.amount_paise) : null,
                  row.created_at ? new Date(row.created_at).toLocaleDateString() : null
                ]
                  .filter(Boolean)
                  .map(titleCase)
                  .join(' · ')

                const isSelected = selectedId === id

                return (
                  <button
                    key={id}
                    className={`record-row ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectRow(row, id)}
                  >
                    <span className="record-avatar">{String(primary).slice(0, 1).toUpperCase()}</span>
                    <span className="record-main">
                      <b>{primary}</b>
                      <small>{secondary || Object.keys(row).slice(0, 3).join(' · ')}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                )
              })}
            </div>
          )}

          {/* Formatted Dossier for Selected Record */}
          {selectedId !== null && (
            <div className="selected-record-detail">
              <div className="eyebrow">SELECTED RECORD DETAILS</div>
              {detailBusy ? (
                <div className="empty-state compact">Loading full dossier…</div>
              ) : (
                <div className="dossier-card">
                  {/* Requests Dossier View */}
                  {item.id === 'requests' && detailData && (
                    <div className="dossier-grid">
                      <div className="dossier-item">
                        <small>Reference:</small> <b>{detailData.reference || detailData.id}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Status:</small>{' '}
                        <span className={`status-pill status-${detailData.status || 'requested'}`}>
                          {titleCase(detailData.status || 'requested')}
                        </span>
                      </div>
                      <div className="dossier-item">
                        <small>Customer Name:</small> <b>{detailData.name || '—'}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Phone / WhatsApp:</small> <b>{detailData.phone || '—'}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Project:</small> <b>{detailData.project_name || detailData.project_slug || '—'}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Free Report Lite:</small> <b>{detailData.is_free ? 'Yes (Waiver)' : 'Paid / First-Lite'}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Assigned Analyst:</small> <b>{detailData.assigned_to || 'Unassigned'}</b>
                      </div>
                    </div>
                  )}

                  {/* Payments Dossier View with GST Breakdown */}
                  {item.id === 'payments' && detailData && (
                    <div className="dossier-grid">
                      <div className="dossier-item">
                        <small>Payment ID:</small> <b>{detailData.id || detailData.razorpay_payment_id}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Amount:</small> <b>{formatPaise(detailData.amount_paise || (detailData.amount ? detailData.amount * 100 : 0))}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Status:</small> <b>{titleCase(detailData.status)}</b>
                      </div>
                      <div className="dossier-item">
                        <small>Invoice #:</small> <b>{detailData.invoice_number || 'Pending'}</b>
                      </div>
                      {detailData.gst_breakdown && (
                        <div className="dossier-item" style={{ gridColumn: '1 / -1' }}>
                          <small>GST Breakdown (CGST/SGST/IGST):</small>
                          <div className="gst-box">
                            <div>CGST: {formatPaise(detailData.gst_breakdown.cgst_paise)}</div>
                            <div>SGST: {formatPaise(detailData.gst_breakdown.sgst_paise)}</div>
                            <div>IGST: {formatPaise(detailData.gst_breakdown.igst_paise)}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <JsonView value={detailData} />
                </div>
              )}
            </div>
          )}

          <div className="raw-response">
            <details>
              <summary>View Complete List API Response</summary>
              <JsonView value={data} />
            </details>
          </div>
        </section>

        {/* Right Side: Action Console */}
        <section className="panel action-panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">OPERATIONS</span>
              <h3>Staff Actions</h3>
            </div>
            <span className="api-tag">/api/admin</span>
          </div>

          {allowedActions.length > 0 ? (
            <div className="action-chips">
              {allowedActions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className={`action-chip ${action?.label === a.label ? 'chosen' : ''}`}
                  onClick={() => chooseAction(a)}
                >
                  {a.label}
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              No write actions are permitted for your staff role in this module.
            </div>
          )}

          <form className="api-form" onSubmit={handleFormSubmit}>
            <label>HTTP Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>PATCH</option>
              <option>DELETE</option>
            </select>

            <label>Endpoint URL Path</label>
            <input
              value={pathOverride}
              onChange={(e) => setPathOverride(e.target.value)}
              placeholder="/admin/…"
              required
            />

            {action?.hint && <div className="field-hint">{action.hint}</div>}

            {method !== 'GET' && method !== 'DELETE' && (
              <>
                <label>JSON Request Body</label>
                <textarea
                  className="code-input"
                  rows="9"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  spellCheck="false"
                />
              </>
            )}

            <button
              type="submit"
              className="btn primary full"
              disabled={saving || !pathOverride.trim()}
            >
              {saving
                ? 'Processing…'
                : method === 'GET'
                ? 'Send GET Request'
                : action?.requiresConfirmation
                ? `Proceed to Confirm ${action.label}`
                : 'Submit Operation'}
              <ChevronRight size={15} />
            </button>
          </form>

          {result !== null && (
            <div className="result-box">
              <div className="eyebrow">MUTATION RESULT</div>
              <JsonView value={result} />
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Modal for Consequential Operations */}
      <ConfirmModal
        isOpen={!!pendingAction}
        title={pendingAction?.title || 'Confirm Action'}
        message={pendingAction?.message || ''}
        confirmLabel="Confirm & Execute"
        isDestructive={true}
        busy={saving}
        onConfirm={executeRequest}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  )
}

