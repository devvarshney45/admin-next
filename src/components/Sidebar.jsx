import React from 'react'
import {
  LayoutDashboard, ClipboardList, FlaskConical, FileText, Building2,
  Database, Newspaper, Inbox, ShieldCheck, SlidersHorizontal, CreditCard,
  ScrollText, Settings, LogOut, X
} from 'lucide-react'
import { Brand } from './Brand'
import { titleCase } from '../config/api'
import { NAV, isRoleAllowed } from '../config/nav'

const ICON_MAP = {
  LayoutDashboard,
  ClipboardList,
  FlaskConical,
  FileText,
  Building2,
  Database,
  Newspaper,
  Inbox,
  ShieldCheck,
  SlidersHorizontal,
  CreditCard,
  ScrollText,
  Settings
}

export function Sidebar({ active, role, onNavigate, onLogout, open, setOpen }) {
  const allowedItems = NAV.filter(n => isRoleAllowed(n.roles, role))
  const groups = [...new Set(allowedItems.map(n => n.group))]

  return (
    <>
      {open && <div className="mobile-scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Brand />
          <button className="icon-button mobile-close" onClick={() => setOpen(false)} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        {groups.map(group => (
          <div className="nav-group" key={group}>
            <div className="nav-heading">{group}</div>
            {allowedItems
              .filter(n => n.group === group)
              .map(item => {
                const IconComponent = ICON_MAP[item.icon] || Settings
                const isActive = active === item.id
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate(item.id)
                      setOpen(false)
                    }}
                  >
                    <IconComponent size={17} />
                    <span>{item.label}</span>
                    {isActive && <span className="active-dot" />}
                  </button>
                )
              })}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="staff-mini">
            <div className="avatar">{role?.[0]?.toUpperCase() || 'A'}</div>
            <div>
              <strong>{titleCase(role)}</strong>
              <small>Staff account</small>
            </div>
          </div>
          <button className="nav-item logout" onClick={onLogout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}

