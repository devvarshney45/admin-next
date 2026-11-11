import React, { useEffect, useState } from 'react'
import {
  ClipboardList, CheckCircle2, CreditCard, Database, Clock3,
  RefreshCw, AlertCircle, ShieldCheck, ArrowRight
} from 'lucide-react'
import { api, formatPaise } from '../config/api'
import { StatCard } from './StatCard'
import { JsonView } from './JsonView'

export function Dashboard({ token }) {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setBusy(true)
    setError('')
    try {
      const res = await api('/admin/analytics/dashboard', { token })
      setData(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const metrics = data && typeof data === 'object' ? data : {}
  const funnel = metrics.funnel || {}

  const totalRequests = metrics.total_requests ?? metrics.requests_total ?? metrics.requests?.total ?? funnel.requested ?? 0
  const verifiedRequests = metrics.verified_requests ?? metrics.verified ?? funnel.verified ?? 0
  const paidRequests = metrics.paid_requests ?? metrics.paid ?? funnel.paid ?? 0
  const deliveredReports = metrics.delivered_reports ?? metrics.delivered ?? funnel.delivered ?? 0
  const revenuePaise = metrics.revenue_paise ?? (metrics.revenue ? metrics.revenue * 100 : null)
  const revenueDisplay = metrics.revenue_formatted || (revenuePaise !== null ? formatPaise(revenuePaise) : (metrics.revenue ?? '—'))
  const avgTurnaround = metrics.avg_turnaround_hours ? `${metrics.avg_turnaround_hours}h` : (metrics.avg_turnaround ?? '—')
  const marketCoverage = metrics.market_coverage_pct ? `${metrics.market_coverage_pct}%` : (metrics.market_coverage ?? metrics.coverage ?? '—')

  return (
    <div className="dashboard-view">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow">TODAY AT A GLANCE</div>
          <h1>Executive Operations & Intelligence</h1>
          <p className="muted">Real-time overview of request funnels, revenue, turnaround times, and pricing pulse freshness.</p>
        </div>
        <button className="btn outline" onClick={load} disabled={busy}>
          <RefreshCw size={15} className={busy ? 'spin' : ''} /> Refresh Metrics
        </button>
      </div>

      {error && (
        <div className="alert error">
          <AlertCircle size={16} />
          <div>
            <strong>Unable to load operational analytics:</strong> {error}
            <div className="muted" style={{ marginTop: '4px' }}>
              Verify that your backend server is running and your staff role has permission (Founder, Analyst).
            </div>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Total Requests"
          value={busy ? '…' : totalRequests}
          sub="All customer requests"
          icon={ClipboardList}
        />
        <StatCard
          label="Verified (OTP)"
          value={busy ? '…' : verifiedRequests}
          sub="Verified phone leads"
          icon={CheckCircle2}
        />
        <StatCard
          label="Revenue"
          value={busy ? '…' : revenueDisplay}
          sub="Razorpay collections"
          icon={CreditCard}
        />
        <StatCard
          label="Avg Turnaround"
          value={busy ? '…' : avgTurnaround}
          sub="Request to delivery"
          icon={Clock3}
        />
      </div>

      {/* Conversion Funnel Section */}
      <section className="panel funnel-panel">
        <div className="panel-head">
          <div>
            <span className="eyebrow">CONVERSION FUNNEL</span>
            <h3>Customer Request Lifecycle</h3>
          </div>
          <span className="count-pill">PRD Section 14 Funnel</span>
        </div>
        <div className="funnel-steps">
          <div className="funnel-step">
            <span className="funnel-num">1</span>
            <div className="funnel-info">
              <b>Requested</b>
              <small>{busy ? '…' : totalRequests} submissions</small>
            </div>
          </div>
          <ArrowRight size={18} className="funnel-arrow" />
          <div className="funnel-step">
            <span className="funnel-num">2</span>
            <div className="funnel-info">
              <b>Phone Verified</b>
              <small>{busy ? '…' : verifiedRequests} verified OTP</small>
            </div>
          </div>
          <ArrowRight size={18} className="funnel-arrow" />
          <div className="funnel-step">
            <span className="funnel-num">3</span>
            <div className="funnel-info">
              <b>Paid Orders</b>
              <small>{busy ? '…' : paidRequests} Full Reports</small>
            </div>
          </div>
          <ArrowRight size={18} className="funnel-arrow" />
          <div className="funnel-step">
            <span className="funnel-num">4</span>
            <div className="funnel-info">
              <b>Delivered</b>
              <small>{busy ? '…' : deliveredReports} dispatched</small>
            </div>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">INTELLIGENCE HEALTH</span>
              <h3>Market Freshness & Feeds</h3>
            </div>
            <span className="status-pill">Sourced Pricing</span>
          </div>
          <div className="shortcut-list">
            <div>
              <span className="shortcut-icon"><Database size={18} /></span>
              <div>
                <b>Market Coverage</b>
                <small>Freshness status: {marketCoverage}</small>
              </div>
            </div>
            <div>
              <span className="shortcut-icon"><ShieldCheck size={18} /></span>
              <div>
                <b>Anti-Rank Override Policy</b>
                <small>Manual ranking boosts are blocked by backend model enforcement.</small>
              </div>
            </div>
            <div>
              <span className="shortcut-icon"><Clock3 size={18} /></span>
              <div>
                <b>Pricing Pulse Freshness</b>
                <small>Dated feeds with stale-indicator fallback when feeds expire.</small>
              </div>
            </div>
          </div>
        </section>

        <section className="panel integrity-panel">
          <div className="eyebrow">OPERATING PRINCIPLE</div>
          <h3>Evidence before opinion.</h3>
          <p>
            Every research record must retain its verified source and as-of date. Score publication strictly follows Maker-Checker review, and manual ranking overrides are rejected by API.
          </p>
          <div className="integrity-foot">
            <ShieldCheck size={16} /> Independence & auditability built in
          </div>
        </section>
      </div>

      <section className="panel response-panel">
        <div className="panel-head">
          <div>
            <span className="eyebrow">API RESPONSE</span>
            <h3>Raw Dashboard Response (/admin/analytics/dashboard)</h3>
          </div>
        </div>
        <JsonView value={data} />
      </section>
    </div>
  )
}

