# NextMillion Realty — Admin Portal

A high-integrity React + Vite administration portal for the NextMillion real estate intelligence platform, built strictly in compliance with the **NextMillion Realty Website Bible (v1.0)** and the **NextMillion Realty API Specification (`docs/API.md`)**.

---

## Capabilities & Architecture

- **Two-Factor Authentication (2FA)**: Two-step authentication flow calling `POST /admin/auth/login` (email + password) followed by `POST /admin/auth/2fa` (6-digit WhatsApp/SMS challenge) and `GET /admin/auth/me`.
- **Role-Based Access Control (RBAC)**: Enforced per staff role (`founder`, `analyst`, `editor`, `support`).
- **Chinese Wall Segregation**: The Developer Marketing Efforts Audit queue (`/admin/developer-audits`) is strictly restricted to **Founder only** and completely walled off from ratings analysts and customer support.
- **Dedicated Research Workspace**:
  - Scoped to `/admin/research/:subjectType/:subjectId`.
  - Author and view draft scores for all six intelligence layers (Builder, Price, RERA, Market, Investment, Digital).
  - Record verifiable facts with mandatory `source_id` and `as_of` date.
  - Deterministic score preview calculated against active weighting configuration.
  - Appreciation projection scenarios with assumptions.
  - **Maker-Checker Publication Gate**: Enforces verification by a distinct reviewer (`reviewed_by !== created_by`) before publishing ratings to the public leaderboard.
- **Multi-Resource Sub-Tabs**:
  - **Catalog**: Projects, Developers, Micro-Markets, and Delivery Records.
  - **Data Feeds & Pricing**: Reputable Sources, Verified Price Points, and Freshness Audits.
  - **Content & Moderation**: Articles, Magazine Editions, and the public Ask the Founder Moderation Queue.
- **Anti-Rank Override Guarantee**: Rejects and sanitizes manual rank override attempts (`rank`, `boost`, `priority`, `weight`) in compliance with PRD Section 6.3 & 12.
- **Financial Ledger & Refunds**: Inspect transaction details with GST Tax breakdowns (CGST/SGST/IGST). Irreversible gateway refunds and platform-wide recomputations are protected behind confirmation modals.
- **Operational Analytics Dashboard**: Executive metrics covering the customer conversion funnel (`Requested -> Verified -> Paid -> Delivered`), revenue, turnaround times, and data freshness.
- **Design System Compliance (PRD Section 13)**: Full Light and Dark theme implementations utilizing the specified Fraunces and Instrument Sans typography and exact brand gold palettes (`#9a7416`, `#c79a2b`, `#d4a62f`). System preference detection with manual toggle.
- **Session Resilience & 401 Interceptor**: Session is preserved in `sessionStorage` across page refreshes; expired or invalidated 12-hour tokens automatically trigger 401 interception, clearing the session and redirecting to login.

---

## Requirements

- Node.js 20+
- NextMillion Backend running on `http://localhost:3000/api` (or configured via environment)

---

## Setup & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Set VITE_API_BASE_URL (defaults to http://localhost:3000/api)

# 3. Start development server
npm run dev

# 4. Production build
npm run build
npm run preview
```

---

## Seeded Staff Test Accounts (`docs/API.md Section 4`)

| Role | Email | Password | Permissions & Chinese Wall Boundary |
|---|---|---|---|
| **Founder** | `founder@nextmillion.test` | `FounderPass123!` | Unrestricted access across all 11 modules, developer audits, system maintenance, and user management. |
| **Analyst** | `analyst@nextmillion.test` | `AnalystPass123!` | Research workspace, Reports, Catalog, and Data Sources. **Strictly blocked** from Developer Audits. |
| **Reviewer** | `reviewer@nextmillion.test` | `ReviewerPass123!` | Analyst role; serves as second reviewer for Maker-Checker score approvals. |
| **Editor** | `editor@nextmillion.test` | `EditorPass123!` | Magazine editions, articles, and Founder Q&A moderation. |
| **Support** | `support@nextmillion.test` | `SupportPass123!` | Requests queue triage, notes, and general customer enquiries queue. |

---

## Project Structure

```text
nextmillion-admin-portal/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── README.md
├── docs/
│   └── API.md                    # Backend API Specification
└── src/
    ├── main.jsx                  # React DOM root entry
    ├── styles.css                # PRD Section 13 Design System (Light & Dark)
    ├── App.jsx                   # Application shell & routing
    ├── config/
    │   ├── api.js                # API client, 401 interceptor & session storage
    │   └── nav.js                # Navigation items, roles & action definitions
    └── components/
        ├── Brand.jsx             # NextMillion gold skyscraper mark
        ├── ThemeToggle.jsx       # Light / Dark theme switcher
        ├── ConfirmModal.jsx      # Confirmation modal for dangerous actions
        ├── StatCard.jsx          # Dashboard KPI metric cards
        ├── JsonView.jsx          # Formatted JSON payload viewer with copy
        ├── Sidebar.jsx           # Role-filtered navigation sidebar
        ├── Topbar.jsx            # Topbar with breadcrumb, theme toggle, and status
        ├── Login.jsx             # Two-step login & 2FA challenge form
        ├── Dashboard.jsx         # Executive operations & conversion funnel
        ├── ResearchWorkspace.jsx # Dedicated evidence & maker-checker score workspace
        └── GenericModule.jsx     # Tabbed CRUD module with dossier view & action runner
```
