import React from 'react'
import { AlertTriangle, X } from 'lucide-react'

export function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, confirmLabel = 'Confirm Action', isDestructive = true, busy = false }) {
  if (!isOpen) return null

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <span className={`modal-icon ${isDestructive ? 'danger' : 'warn'}`}>
              <AlertTriangle size={20} />
            </span>
            <h3>{title}</h3>
          </div>
          <button className="icon-button modal-close" onClick={onCancel} disabled={busy}>
            <X size={17} />
          </button>
        </div>
        <div className="modal-body">
          <p>{message}</p>
        </div>
        <div className="modal-actions">
          <button className="btn outline" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            className={`btn ${isDestructive ? 'danger-btn' : 'primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

