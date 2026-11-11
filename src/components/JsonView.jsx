import React, { useState } from 'react'
import { prettyJson } from '../config/api'
import { Copy, Check } from 'lucide-react'

export function JsonView({ value }) {
  const [copied, setCopied] = useState(false)

  if (value === null || value === undefined) {
    return <div className="empty-state compact">No response data loaded yet.</div>
  }

  const text = prettyJson(value)

  function handleCopy() {
    navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="json-container">
      <div className="json-header">
        <span className="json-label">JSON PAYLOAD</span>
        <button type="button" className="json-copy-btn" onClick={handleCopy} title="Copy JSON">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="json-view">{text}</pre>
    </div>
  )
}

