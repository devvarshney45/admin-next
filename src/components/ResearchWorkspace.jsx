import React, { useState, useEffect } from 'react'
import {
  FlaskConical, CheckCircle2, AlertCircle, ShieldCheck,
  Send, RefreshCw, Plus, Layers, Calculator, FileCheck
} from 'lucide-react'
import { api } from '../config/api'
import { JsonView } from './JsonView'
import { ConfirmModal } from './ConfirmModal'

const LAYERS = [
  { id: 'builder', name: 'Builder Track Record', desc: 'Execution capability, past delays, delivery quality' },
  { id: 'price', name: 'Price & Valuation', desc: 'Price per sq ft benchmark, entry price justification' },
  { id: 'rera', name: 'RERA Compliance', desc: 'Haryana RERA filings, quarterly updates, complaints' },
  { id: 'market', name: 'Micro-Market Health', desc: 'Infrastructure progress, supply vs demand corridor' },
  { id: 'investment', name: 'Investment Viability', desc: 'Rental yield potential, capital appreciation prospects' },
  { id: 'digital', name: 'Digital & Marketing', desc: 'Developer transparency, disclosure vs sales claims' }
]

export function ResearchWorkspace({ token, role }) {
  const [subjectType, setSubjectType] = useState('project')
  const [subjectId, setSubjectId] = useState('')
  const [activeSubject, setActiveSubject] = useState(null)
  
  // Data states
  const [layerScores, setLayerScores] = useState([])
  const [evidenceList, setEvidenceList] = useState([])
  const [previewScore, setPreviewScore] = useState(null)
  const [projections, setProjections] = useState(null)

  // Sub-tabs in research
  const [subTab, setSubTab] = useState('scores') // 'scores', 'evidence', 'projections', 'publish'
  const [loading, setLoading] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form states
  const [selectedLayer, setSelectedLayer] = useState('builder')
  const [draftScore, setDraftScore] = useState(75)
  const [draftNote, setDraftNote] = useState('')
  
  // Evidence form
  const [evidenceSourceId, setEvidenceSourceId] = useState('')
  const [evidenceAsOf, setEvidenceAsOf] = useState(new Date().toISOString().split('T')[0])
  const [evidenceExcerpt, setEvidenceExcerpt] = useState('')

  // Projections form
  const [projConservative, setProjConservative] = useState(6.5)
  const [projBase, setProjBase] = useState(9.0)
  const [projOptimistic, setProjOptimistic] = useState(12.5)
  const [projAssumptions, setProjAssumptions] = useState('')

  // Maker-checker publish form
  const [reviewerId, setReviewerId] = useState('')
  const [showPublishModal, setShowPublishModal] = useState(false)

  async function loadSubjectData(type, id) {
    if (!id.trim()) return
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const trimmedId = id.trim()
      // 1. Fetch layer scores
      try {
        const scores = await api(`/admin/research/${type}/${trimmedId}/layer-scores`, { token })
        setLayerScores(Array.isArray(scores) ? scores : scores?.data || [])
      } catch (err) {
        setLayerScores([])
      }

      // 2. Fetch evidence items
      try {
        const evidence = await api(`/admin/research/${type}/${trimmedId}/evidence`, { token })
        setEvidenceList(Array.isArray(evidence) ? evidence : evidence?.data || [])
      } catch (err) {
        setEvidenceList([])
      }

      // 3. Fetch score preview
      try {
        const prev = await api(`/admin/research/${type}/${trimmedId}/preview`, { token })
        setPreviewScore(prev)
      } catch (err) {
        setPreviewScore(null)
      }

      // 4. If project, fetch projections
      if (type === 'project') {
        try {
          const proj = await api(`/admin/research/projects/${trimmedId}/projections`, { token })
          setProjections(proj)
          if (proj?.conservative_rate_pct) setProjConservative(proj.conservative_rate_pct)
          if (proj?.base_rate_pct) setProjBase(proj.base_rate_pct)
          if (proj?.optimistic_rate_pct) setProjOptimistic(proj.optimistic_rate_pct)
          if (proj?.assumptions) setProjAssumptions(proj.assumptions)
        } catch {
          setProjections(null)
        }
      }

      setActiveSubject({ type, id: trimmedId })
      setSuccess(`Loaded research dossier for ${type}: "${trimmedId}".`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSubjectSubmit(e) {
    e.preventDefault()
    loadSubjectData(subjectType, subjectId)
  }

  async function handleSaveLayerScore(e) {
    e.preventDefault()
    if (!activeSubject) return
    setActionBusy(true)
    setError('')
    setSuccess('')
    try {
      await api(`/admin/research/${activeSubject.type}/${activeSubject.id}/layer-scores`, {
        token,
        method: 'POST',
        body: {
          layer: selectedLayer,
          score: Number(draftScore),
          note: draftNote
        }
      })
      setSuccess(`Saved draft score (${draftScore}/100) for layer: ${selectedLayer}.`)
      // Refresh preview and scores
      loadSubjectData(activeSubject.type, activeSubject.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setActionBusy(false)
    }
  }

  async function handleAddEvidence(e) {
    e.preventDefault()
    if (!activeSubject) return
    setActionBusy(true)
    setError('')
    setSuccess('')
    try {
      await api(`/admin/research/${activeSubject.type}/${activeSubject.id}/evidence`, {
        token,
        method: 'POST',
        body: {
          source_id: evidenceSourceId,
          as_of: evidenceAsOf,
          excerpt: evidenceExcerpt
        }
      })
      setSuccess('Evidence item recorded with mandatory source and date.')
      setEvidenceExcerpt('')
      loadSubjectData(activeSubject.type, activeSubject.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setActionBusy(false)
    }
  }

  async function handleSaveProjections(e) {
    e.preventDefault()
    if (!activeSubject || activeSubject.type !== 'project') return
    setActionBusy(true)
    setError('')
    setSuccess('')
    try {
      await api(`/admin/research/projects/${activeSubject.id}/projections`, {
        token,
        method: 'POST',
        body: {
          conservative_rate_pct: Number(projConservative),
          base_rate_pct: Number(projBase),
          optimistic_rate_pct: Number(projOptimistic),
          assumptions: projAssumptions
        }
      })
      setSuccess('Appreciation projection scenarios saved with assumptions.')
      loadSubjectData(activeSubject.type, activeSubject.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setActionBusy(false)
    }
  }

  async function handlePublishScores() {
    if (!activeSubject) return
    setActionBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await api(`/admin/research/${activeSubject.type}/${activeSubject.id}/publish`, {
        token,
        method: 'POST',
        body: {
          reviewed_by: reviewerId.trim()
        }
      })
      setSuccess(`Scores successfully published! Maker-checker verification passed (Reviewer: ${reviewerId}).`)
      setShowPublishModal(false)
      loadSubjectData(activeSubject.type, activeSubject.id)
    } catch (err) {
      setError(err.message)
      setShowPublishModal(false)
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <div className="research-workspace">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow">INTELLIGENCE WORKSPACE</div>
          <h1>Research & Score Engineering</h1>
          <p className="muted">
            Maintain verified evidence, author draft 6-layer scores, preview deterministic totals, and publish via Maker-Checker review.
          </p>
        </div>
      </div>

      {/* Subject Selector Bar */}
      <div className="panel subject-selector-panel">
        <form className="subject-form" onSubmit={handleSubjectSubmit}>
          <div className="subject-inputs">
            <div>
              <label>Subject Type</label>
              <select value={subjectType} onChange={(e) => setSubjectType(e.target.value)}>
                <option value="project">Project (Property Development)</option>
                <option value="developer">Developer (Builder Profile)</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label>Subject Slug or ID</label>
              <input
                required
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                placeholder={subjectType === 'project' ? 'e.g. dlf-the-camellias or project-uuid' : 'e.g. dlf-limited or builder-uuid'}
              />
            </div>
            <button type="submit" className="btn primary" disabled={loading || !subjectId.trim()}>
              {loading ? 'Loading…' : 'Load Subject'} <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </form>

        <div className="quick-subject-hints">
          <small className="muted">
            <b>API Contract:</b> Research workspace is scoped to <code>/admin/research/:subjectType/:subjectId</code>.
            Enter a project or developer ID from the catalog to start researching.
          </small>
        </div>
      </div>

      {error && (
        <div className="alert error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert success">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {activeSubject && (
        <div className="active-research-view">
          {/* Active Header & Preview Card */}
          <div className="research-summary-card">
            <div className="summary-left">
              <span className="eyebrow">{activeSubject.type.toUpperCase()} DOSSIER</span>
              <h2>{activeSubject.id}</h2>
              <div className="summary-tags">
                <span className="status-pill">{activeSubject.type}</span>
                <span className="count-pill">{evidenceList.length} evidence facts</span>
                <span className="count-pill">{layerScores.length} layer drafts</span>
              </div>
            </div>

            <div className="preview-score-box">
              <div className="eyebrow">DETERMINISTIC PREVIEW</div>
              <div className="score-display">
                <span className="score-number">{previewScore?.total_score ?? previewScore?.score ?? '—'}</span>
                <span className="score-total">/100</span>
                {previewScore?.grade && (
                  <span className={`grade-badge grade-${previewScore.grade.toLowerCase()}`}>
                    Grade {previewScore.grade}
                  </span>
                )}
              </div>
              <small className="muted">Calculated against active scoring weights</small>
            </div>
          </div>

          {/* Sub Navigation */}
          <div className="sub-tab-bar">
            <button
              className={`sub-tab-btn ${subTab === 'scores' ? 'active' : ''}`}
              onClick={() => setSubTab('scores')}
            >
              <Layers size={14} /> 1. Layer Scores
            </button>
            <button
              className={`sub-tab-btn ${subTab === 'evidence' ? 'active' : ''}`}
              onClick={() => setSubTab('evidence')}
            >
              <FileCheck size={14} /> 2. Evidence Items ({evidenceList.length})
            </button>
            {activeSubject.type === 'project' && (
              <button
                className={`sub-tab-btn ${subTab === 'projections' ? 'active' : ''}`}
                onClick={() => setSubTab('projections')}
              >
                <Calculator size={14} /> 3. Appreciation Projections
              </button>
            )}
            <button
              className={`sub-tab-btn ${subTab === 'publish' ? 'active' : ''}`}
              onClick={() => setSubTab('publish')}
            >
              <ShieldCheck size={14} /> 4. Maker-Checker Gate
            </button>
          </div>

          {/* Tab 1: Layer Scores Editor */}
          {subTab === 'scores' && (
            <div className="research-tab-content">
              <div className="research-grid">
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">DRAFT LAYER SCORES</span>
                      <h3>Enter 0–100 Scores</h3>
                    </div>
                  </div>
                  <form onSubmit={handleSaveLayerScore}>
                    <label>Select Intelligence Layer</label>
                    <select value={selectedLayer} onChange={(e) => setSelectedLayer(e.target.value)}>
                      {LAYERS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>

                    <div className="layer-description-box">
                      <small className="muted">
                        {LAYERS.find((l) => l.id === selectedLayer)?.desc}
                      </small>
                    </div>

                    <label>Layer Score (0 to 100): <b>{draftScore}</b></label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={draftScore}
                      onChange={(e) => setDraftScore(e.target.value)}
                      className="score-slider"
                    />

                    <label>Justification Note / Evidence Summary</label>
                    <textarea
                      rows="3"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      placeholder="Reference specific findings from Haryana RERA, court records, or market checks…"
                    />

                    <button type="submit" className="btn primary full" disabled={actionBusy}>
                      {actionBusy ? 'Saving…' : `Save Draft ${LAYERS.find((l) => l.id === selectedLayer)?.name} Score`}
                    </button>
                  </form>
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">CURRENT DRAFT SCORES</span>
                      <h3>Six Layers Status</h3>
                    </div>
                  </div>
                  <div className="layer-scores-table">
                    {LAYERS.map((layer) => {
                      const match = layerScores.find((s) => s.layer === layer.id || s.name === layer.id)
                      const val = match?.score ?? '—'
                      return (
                        <div key={layer.id} className="layer-row">
                          <div className="layer-info">
                            <b>{layer.name}</b>
                            <small>{layer.desc}</small>
                          </div>
                          <span className="layer-badge">{val} / 100</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Evidence Items */}
          {subTab === 'evidence' && (
            <div className="research-tab-content">
              <div className="research-grid">
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">RECORD EVIDENCE</span>
                      <h3>Add Verifiable Fact</h3>
                    </div>
                  </div>
                  <form onSubmit={handleAddEvidence}>
                    <label>Data Source ID (PRD Section 10)</label>
                    <input
                      required
                      value={evidenceSourceId}
                      onChange={(e) => setEvidenceSourceId(e.target.value)}
                      placeholder="e.g. haryana_rera, court_record, field_check"
                    />

                    <label>As-Of Date (Mandatory for Freshness)</label>
                    <input
                      required
                      type="date"
                      value={evidenceAsOf}
                      onChange={(e) => setEvidenceAsOf(e.target.value)}
                    />

                    <label>Evidence Excerpt / Finding</label>
                    <textarea
                      required
                      rows="4"
                      value={evidenceExcerpt}
                      onChange={(e) => setEvidenceExcerpt(e.target.value)}
                      placeholder="Exact filing excerpt, approval status, possession delay months, or verified price…"
                    />

                    <button type="submit" className="btn primary full" disabled={actionBusy}>
                      {actionBusy ? 'Recording…' : 'Record Verified Evidence Item'}
                    </button>
                  </form>
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <span className="eyebrow">AUDIT TRAIL</span>
                      <h3>Recorded Evidence Items</h3>
                    </div>
                    <span className="count-pill">{evidenceList.length} items</span>
                  </div>
                  {evidenceList.length === 0 ? (
                    <div className="empty-state">
                      No evidence items recorded yet for this subject.
                    </div>
                  ) : (
                    <div className="evidence-list">
                      {evidenceList.map((item, idx) => (
                        <div key={item.id || idx} className="evidence-card">
                          <div className="evidence-meta">
                            <span className="status-pill">{item.source_id || 'source'}</span>
                            <small className="muted">As of: {item.as_of || item.date || '—'}</small>
                          </div>
                          <p>{item.excerpt || item.fact || prettyJson(item)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Projections (Projects Only) */}
          {subTab === 'projections' && activeSubject.type === 'project' && (
            <div className="research-tab-content">
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">APPRECIATION MODEL (PRD 6.10, 9)</span>
                    <h3>Projected Annual Growth Scenarios</h3>
                  </div>
                </div>
                <p className="muted" style={{ maxWidth: '650px', marginBottom: '20px' }}>
                  Per PRD Section 5.4, all appreciation figures must be presented strictly as ranges with stated assumptions. The site never displays a single number as a guarantee.
                </p>
                <form onSubmit={handleSaveProjections}>
                  <div className="projections-inputs-grid">
                    <div>
                      <label>Conservative Rate (% p.a.)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={projConservative}
                        onChange={(e) => setProjConservative(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Base Case Rate (% p.a.)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={projBase}
                        onChange={(e) => setProjBase(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Optimistic Rate (% p.a.)</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={projOptimistic}
                        onChange={(e) => setProjOptimistic(e.target.value)}
                      />
                    </div>
                  </div>

                  <label style={{ marginTop: '15px' }}>Model Assumptions & Infrastructure Catalysts</label>
                  <textarea
                    rows="4"
                    required
                    value={projAssumptions}
                    onChange={(e) => setProjAssumptions(e.target.value)}
                    placeholder="Stipulate assumed metro delivery, corridor occupancy growth, and holding period…"
                  />

                  <button type="submit" className="btn primary" disabled={actionBusy}>
                    {actionBusy ? 'Saving…' : 'Save Projection Scenarios'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Tab 4: Maker-Checker Gate */}
          {subTab === 'publish' && (
            <div className="research-tab-content">
              <div className="panel integrity-panel" style={{ marginBottom: '20px' }}>
                <div className="eyebrow">INDEPENDENCE & MAKER-CHECKER GATE</div>
                <h3>Second Reviewer Verification</h3>
                <p>
                  To prevent conflicts of interest and ensure high-integrity ratings, score publication requires a distinct staff reviewer (<code>reviewed_by !== created_by</code>). Once approved, the NextMillion Score is published publicly and an immutable audit log entry is written.
                </p>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">PUBLICATION GATE</span>
                    <h3>Approve & Publish NextMillion Score</h3>
                  </div>
                </div>
                <div className="publish-form-wrap">
                  <label>Second Reviewer Staff ID / Email</label>
                  <input
                    required
                    value={reviewerId}
                    onChange={(e) => setReviewerId(e.target.value)}
                    placeholder="reviewer@nextmillion.test"
                  />
                  <div className="field-hint">
                    Maker-Checker enforcement: The reviewer must be a different analyst or founder from the creator.
                  </div>

                  <button
                    type="button"
                    className="btn primary"
                    style={{ marginTop: '15px' }}
                    disabled={!reviewerId.trim() || actionBusy}
                    onClick={() => setShowPublishModal(true)}
                  >
                    <ShieldCheck size={16} /> Publish Reviewed Scores
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal for Score Publication */}
      <ConfirmModal
        isOpen={showPublishModal}
        title="Confirm Score Publication"
        message={`Are you sure you want to publish the NextMillion Score for ${activeSubject?.type} "${activeSubject?.id}"? This will update the public leaderboard and listings.`}
        confirmLabel="Approve & Publish"
        isDestructive={false}
        busy={actionBusy}
        onConfirm={handlePublishScores}
        onCancel={() => setShowPublishModal(false)}
      />
    </div>
  )
}

