# Truzo — UI and technology guide

Use this guide to reproduce the Truzo buyer experience in another app. The current project is a **responsive web app** built with Next.js, React, TypeScript and Tailwind CSS. Its visual identity comes from custom components, fonts, colour tokens, SVG illustrations and layout rules. Installing the packages alone will not reproduce the UI.

**Start here:** [UI kit](components/design/design-kit.tsx) at `/design`, [global styles](app/globals.css), [theme](tailwind.config.ts), [fonts](app/layout.tsx) and [deals homepage](components/deals/urgency-home.tsx).

Versions below are the direct dependencies resolved in [package-lock.json](package-lock.json) on 23 December 2026. [package.json](package.json) defines the allowed versions and scripts. Use the lockfile to reproduce this build, including transitive dependencies.

## 1. Web foundation

- **Next.js 16.5.3** (`next`) — App Router, file-based routes, layouts, Server Components, Server Actions and HTTP route handlers. Client Components handle interactive UI. Turbopack processes the build.
- **React 19.3.1 and React DOM 19.3.1** (`react`, `react-dom`) — TSX components, hooks, context, browser rendering and hydration.
- **TypeScript 5.9.3** (`typescript`) — strict mode, React JSX and the `@/*` project-root import alias. See [tsconfig.json](tsconfig.json).
- **Tailwind CSS 4.3.3** (`tailwindcss`) with **`@tailwindcss/turbopack` 4.3.3** — utility classes, responsive breakpoints and theme tokens. This project registers the CSS loader in [next.config.ts](next.config.ts) and imports Tailwind in [app/globals.css](app/globals.css).
- **CSS Modules and browser CSS** — scoped styles, Grid, Flexbox, scroll snapping, CSS variables, gradients, keyframes, container queries and fluid `clamp()` sizing. See [heatmap.module.css](components/deals/heatmap.module.css).
- **Node.js 24.11.1 and npm 11.6.2** — versions used in the local development environment, not minimum requirements.

## 2. Visual specifications to carry into another app

### Typography

The web app loads Google Fonts through `next/font/google` in [app/layout.tsx](app/layout.tsx). For a native app, bundle the corresponding font files and explicitly map the weights and italic faces.

- **Manrope** — 400, 500, 600, 700, 800. Main UI, navigation, prices, counts, labels and buttons. Tailwind: `font-sans`.
- **Cormorant Garamond** — 600 and 700, normal and italic. Wordmark, editorial headings, featured project names and city names. Tailwind: `font-display`.
- **Noto Sans Devanagari** — 400 and 600. Devanagari text. Tailwind: `font-devanagari`.
- **Deal cards** — 14px bold project name, 12px locality, 16px extra-bold price, 11px countdown digits with tabular numbers. The main deals title is 32px on mobile and 40px from 768px.

### Colour tokens

Use the named theme tokens in web code. For another platform, copy the values into a shared theme. The full palette is in [app/globals.css](app/globals.css) and [tailwind.config.ts](tailwind.config.ts).

- **Surfaces:** `page` `#FBFAF7`, `deal-page` `#F6F3EC`, `card` `#FFFFFF`, `deal-card` `#F1EBDC`.
- **Text:** `ink` `#1E1B16`, `muted` `#5C564B`, `muted-2` `#6B6458`. Dark panels and selected pills use `night` `#17140E`.
- **Gold:** `gold` `#C9A227`, `gold-text` `#A9851C`, `gold-label` `#8A6A12`, `gold-soft` `#E3C97E`, `gold-on-dark` `#E5C766`.
- **Status:** `savings` `#9A3F1E` for savings and urgency, `rera` `#2F6B3A` on `rera-bg` `#E8F3EA` for verification. Shared primary buttons use `pine-900` `#0F2A2E`.
- **Borders:** `hairline` `#EDE7DA`, `hairline-2` `#E8E0CC`, `deal-border` `#EFE7D2`.
- **Heat map, light to dark:** `#F6EED6`, `#EED9A0`, `#E3C26A`, `#C98A3A`, `#9A3F1E`. Use dark text on the first four and white on the last. Empty locations use `#EFEBE2`.

### Layout and interactions

- **Buyer shell:** 72px fixed header. Standard site wrapper: maximum 1320px, 24px side padding, increasing to 48px at 768px. Deals board: maximum 1400px, 16px side padding, increasing to 32px at 768px.
- **Deals:** 40px urgency ticker, 14px section gaps, 12px rail gaps and 4:3 card images. Collapsed rails show 2 cards across by default, 3 at 640px, 4 at 1024px and 6 at 1280px.
- **Corners:** 12px deal cards and standard buttons, 16px section panels, 24px showcase panels, fully rounded filter pills. Standard card shadow: `0 18px 40px -32px rgba(23,20,14,0.4)`.
- **Location explorer:** 520px tall below 768px and 440px otherwise. Below 768px, offer a list toggle. At 1024px and above, show city landmark drawings, larger labels and hover/focus details below the tiles.
- **Accessibility:** preserve keyboard focus, accessible labels, arrow-key navigation, Escape/Back behaviour, readable colour contrast and reduced-motion preferences. Do not use colour alone to communicate deal status.

## 3. UI libraries and their actual roles

### Components, icons and feedback

[components/ui/](components/ui/) contains the project's own styled controls. Radix supplies behaviour for several controls; the project supplies the visual styling.

- **Radix UI** — packages use the prefix `@radix-ui/react-`. Imported primitives: `accordion` 1.3.6, `checkbox` 1.4.6, `dialog` 1.3.6 (also used for sheets), `dropdown-menu` 2.3.1, `progress` 1.2.5, `select` 2.5.1, `slider` 1.7.1, `slot` 1.5.4, `tabs` 1.2.6 and `tooltip` 1.5.1.
- **`class-variance-authority` 0.7.1** — size and style variants in [button.tsx](components/ui/button.tsx).
- **`clsx` 2.1.1 and `tailwind-merge` 3.7.3** — conditional classes and conflict resolution through `cn()` in [lib/utils.ts](lib/utils.ts).
- **`lucide-react` 1.94.0** — outline icons for navigation, search, maps, urgency and controls. City landmarks are custom SVG paths, not Lucide icons.
- **`sonner` 2.0.8** — toast infrastructure in [providers.tsx](components/providers.tsx). The deal expiry reminder is a separate [custom component](components/deals/lock-nudge.tsx).

### Motion, data visualisation and media

- **`d3-hierarchy` 3.1.3** — `hierarchy()`, `treemap()` and `treemapSquarify` compute rectangles for the [deals heat map](components/deals/heatmap.tsx). React renders accessible buttons, not a canvas. Tile area represents deal count or total savings; colour represents average savings percentage.
- **`leaflet` 1.9.4 + OpenStreetMap** — geographic map, markers and nearby-place filters in [project/map.tsx](components/project/map.tsx). This is separate from the deals treemap. Retain map attribution and review tile-provider terms before shipping.
- **`recharts` 3.11.3** — responsive line and bar charts in [home/insights.tsx](components/home/insights.tsx).
- **`embla-carousel-react` 8.6.0** — carousels in [home/kit.tsx](components/home/kit.tsx) and [home/home-market.tsx](components/home/home-market.tsx). The deals rails use CSS scroll snapping and browser scrolling instead.
- **`framer-motion` 15.0.3** — viewport reveal component in [motion/reveal.tsx](components/motion/reveal.tsx). The deals map uses the Web Animations API; the ticker and countdown use CSS animations.
- **`next/image`, HTML video and SVG** — [cover component](components/home/cover.tsx), [public media](public/media/) and [custom landmark paths](components/deals/city-landmark.tsx). Remote image hosts include Unsplash and Pexels. Sample media references live in [prisma/seed-data/media.ts](prisma/seed-data/media.ts).

### State, forms and storage

- **React hooks and context** manage filters, drawers, focus, local state and the [shared countdown clock](components/deals/countdown.tsx). `IntersectionObserver` loads more rail cards as they approach the viewport. `ResizeObserver` measures layout changes.
- **Next.js navigation, History API and localStorage** preserve filters, drill-down URLs, recently viewed deals and the preferred city (`truzo.city`). Example: `/?city=delhi&zone=south-delhi&locality=saket`.
- **`@tanstack/react-query` 5.108.9** — `QueryClientProvider` is configured in [providers.tsx](components/providers.tsx). The homepage itself uses server loaders and browser `fetch` for deeper map levels.
- **`zod` 4.6.7** — schema validation for authentication, enquiries, deals and other data. The [login form](components/auth/login-form.tsx) uses React state and Server Actions.
- **Declared but not directly imported in the app source reviewed:** `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.22, `date-fns` 4.4.0, `@radix-ui/react-avatar` 1.3.5, `@radix-ui/react-label` 2.1.21 and `@radix-ui/react-separator` 1.2.4. These are not prerequisites for reproducing the current screens.

## 4. Screen and data reference

- **Deals `/`:** [page loader](app/%28public%29/page.tsx), [urgency homepage](components/deals/urgency-home.tsx), [homepage styles](components/deals/urgency-home.module.css), [rails](components/deals/offer-rail.tsx), [fortune wheel](components/deals/bonus-wheel.tsx), [favourites](components/deals/favourites.tsx), [homepage data](lib/home-offers.ts), [countdown clock](components/deals/countdown.tsx) and [quick-view drawer](components/deals/quick-view.tsx).
- **Favourites and wheel:** [favourites API](app/api/favourites/route.ts), [wheel API](app/api/wheel/spin/route.ts), [wheel rules](lib/wheel.ts) and [additive seed](prisma/seed-urgency.ts).
- **Location explorer:** [heatmap.tsx](components/deals/heatmap.tsx), [desktop CSS](components/deals/heatmap.module.css), [landmarks](components/deals/city-landmark.tsx), [aggregation](lib/heatmap.ts) and [HTTP handler](app/api/deals/heatmap/route.ts). Example: `GET /api/deals/heatmap?level=zone&parent=delhi&sizeBy=deals`.
- **Collections `/collections`:** [home components](components/home/) and [home data](lib/home-data.ts). **Property details `/projects/[slug]`:** [gallery, map, loan panel and detail components](components/project/) and [project data](lib/project-detail.ts).
- **Shared navigation and accounts:** [buyer header](components/layout/buyer-header.tsx), [buyer shell](components/layout/buyer-chrome.tsx), [account shell](components/account/shell.tsx) and [login](components/auth/login-form.tsx).
- **Money and calculations:** [Indian currency and area formatting](lib/format.ts), [deal display rules](lib/deal-display.ts), [EMI calculations](lib/emi.ts) and [price calculations](lib/price-math.ts). Preserve ₹, lakh/crore notation and Indian digit grouping.

## 5. Backend and tooling

- **Prisma ORM** — `prisma` CLI and `@prisma/client` 6.19.3, backed by **SQLite** locally (`prisma/dev.db`). See [schema](prisma/schema.prisma), [database client](lib/db.ts) and [seed script](prisma/seed.ts). Live counts, prices, views, claims and expiry times come from the database.
- **Auth.js** — `next-auth` 5.0.0-beta.32, Credentials provider, phone-based demo OTP, JWT sessions and role checks. See [auth.ts](auth.ts), [auth.config.ts](auth.config.ts) and [proxy.ts](proxy.ts). Demo OTP is not a production SMS service.
- **Server Actions** handle operations such as [claiming or locking a deal](lib/deal-claim-action.ts), [recording a view](lib/deal-recent-action.ts) and [enquiries](lib/enquiry-action.ts). Keep database access and authentication secrets on the server.
- **Development:** `tsx` 4.23.16 runs TypeScript scripts. Type declarations: `@types/node` 24.19.5, `@types/react` 19.3.4, `@types/react-dom` 19.3.0, `@types/d3-hierarchy` 3.1.7 and `@types/leaflet` 1.9.23.
- **Quality checks:** `vitest` 5.1.2, `eslint` 10.17.0, `eslint-config-next` 16.5.3 and `prettier` 3.10.3. Playwright and Lighthouse were used separately for browser and performance checks; they are not direct project dependencies.

## 6. Reusing this UI for a new app

**For another web app:** start with the same Next.js and Tailwind configuration, copy the theme and fonts, then bring over `lib/utils.ts`, `components/ui/` and the feature components with their dependencies. Compare `/design` and `/` at 375px, 1024px and 1440px. Test both keyboard and touch interaction.

**For a native Android/iOS app:** React Native with Expo is one possible target, not part of this project. Reuse the colour and spacing values, fonts, SVG path data, pure TypeScript calculations and D3 layout maths. Rebuild the rendering with native text, views, lists and pressable controls. Replace CSS, Radix DOM components, `next/image`, Leaflet, browser storage and hover-only behaviour with platform equivalents.

The existing backend is not a complete mobile API. The heat map already has an HTTP endpoint, but a native client needs authenticated API endpoints for the remaining reads and mutations. Do not copy Prisma or Next.js Server Actions into a mobile bundle.

**To run the existing reference:** follow [README.md](README.md) for initial environment and database setup. Use `npm ci` with the lockfile, `npm run dev` for local development, `npm test` for unit tests, `npm run lint` for linting and `npm run build` for a production build. **The seed script clears existing rows**; run it only against a disposable demo database.
