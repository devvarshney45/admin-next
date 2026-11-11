import React from 'react'
import { Menu, ChevronRight, ShieldCheck, Lock } from 'lucide-react'
import { ThemeToggle } from './ThemeToggle'
import { titleCase } from '../config/api'

export function Topbar({ currentLabel, role, onMenuClick, theme, onToggleTheme }) {
  const isChineseWall = currentLabel === 'Developer audits'

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-button menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={19} />
        </button>
        <div className="crumb">
          <span>Admin portal</span>
          <ChevronRight size={13} />
          <b>{currentLabel}</b>
        </div>
        {isChineseWall && (
          <span className="chinese-wall-badge" title="Separated from ratings analysts">
            <Lock size={11} /> Chinese Wall Segregated
          </span>
        )}
      </div>

      <div className="topbar-right">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <span className="api-status">
          <i /> Connected session
        </span>
        <span className="role-chip" title="Current staff authorization role">
          {titleCase(role)}
        </span>
        <div className="avatar" title={`Signed in as ${role}`}>
          {role[0]?.toUpperCase()}
        </div>
      </div>
    </header>
  )
}

