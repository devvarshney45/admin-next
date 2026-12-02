# NextMillion CMS

The admin frontend uses React and Vite. Express and PostgreSQL in the sibling backend repository will handle staff sessions and content. The public Next.js frontend will render published content.

## Start the admin frontend

Run these commands from the folder containing this README.

```powershell
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies local requests starting with `/api` to `http://localhost:4000`. If your backend uses a different address, copy `.env.example` to `.env` and set `CMS_API_PROXY_TARGET` there. A deployed CMS needs its own routing for `/api`.

## Build in this order

1. **Staff sign-in.** Add staff sign-in, session lookup, and logout in Express. Provision the first staff account privately. Add a login screen in this app and verify that an unauthenticated request cannot access any CMS editor endpoint.
2. **Homepage hero content.** Add a PostgreSQL migration with a stable section key, draft content, and published content. Start with `home.hero`. Define and validate the headline, description, button label, and button destination. Seed the published value from the current homepage.
3. **First editor and public connection.** Add protected read, save-draft, and publish endpoints and a public read endpoint for published content. Build **Pages → Home → Hero** with a form and preview. Read published content on the public homepage and refresh cached content after publish. Confirm that saving a draft has no effect on the live page.
4. **Shared components and other pages.** Add the footer and Developers page next. Verify that one footer edit appears across routes and a Developers edit appears on its page. Inventory the remaining pages and shared components before building their forms.
5. **Collections and media.** Connect builders, markets, properties, and magazine content to their existing backend records. Add reusable image and PDF uploads. Include editable copy for forms and tools, with submission and calculation behavior handled by the application.
