# Decisions

Choices made where the brief allowed more than one reading.

## Truzo urgency homepage

The buyer homepage at `/` is the urgency layout. The previous deals board remains in `components/deals/board.tsx` but is no longer mounted.

The city picker lists All cities and each city. `/` shows every city, and a city slug narrows the same inventory. Rails, hero cards, and panels are drawn from that selected region.

Counts, timers, views, claims, stock, ticker lines, and wheel prizes come from the database. The year-end countdown uses the `promo.yearEnd` setting and shows days when more than 24 hours remain.

Deal cards open the existing quick view through `/api/deals/listing`, so the homepage does not ship every full deal listing.

Rails mount their cards when they approach the viewport. Auto-slide is CSS on a duplicated track and only runs while a fine pointer is over the row.

The additive demo data is applied with `node node_modules/tsx/dist/cli.mjs --env-file=.env prisma/seed-urgency.ts`. It does not reset existing records.

The wheel’s landing segment is chosen on the server. One spin per buyer per IST day.

Favourites use `Favourite` rows and `POST/DELETE /api/favourites`.



## Deals homepage urgency and heat map

The deals homepage stays at `/`. City, zone, and locality filters use slugs (`delhi`, `south-delhi`, `saket`) so a shared link reopens the same map.

One clock updates the countdowns together. The board recalculates inventory at time boundaries rather than rebuilding every card on every tick. Rails initially mount 12 cards, with the rest available through See all and Show more.

The initial city map comes from the page request. Deeper levels fetch the selected parent, cancel obsolete requests, and use browser history for drill-down. Savings sizes use the sum of live savings; the label shows the largest individual saving. The map transition uses browser animation with reduced-motion support.

`City` and `Zone` sit beside the existing `Territory` locality rows. Territory still stores city and zone names so older catalogue pages keep working. Ghaziabad remains in the catalogue and is left off the eight-city heat map.

Heat-map colour follows average savings percent. `#C98A3A` keeps dark text because white on that gold fails 4.5:1. White text is used only on `#9A3F1E`.

Extra catalogue homes for Mumbai, Pune, Bengaluru, Hyderabad, and Chennai are compact sample projects so every city can reach its live-deal target. The original 36 projects keep the full media, FAQ, and amenity set.

The price-lock window is the `promo.priceLockWindow` setting. Claim counts, timers, and “viewed today” figures come from `Deal`, `DealClaim`, and `DealView`. Seeded test rows fill those tables.

A price lock is a `DealClaim` with `lockedUntil` set 48 hours ahead, using the same OTP claim path.

## Truzo Phase 1

This repository already held a later buyer site. Phase 1 keeps that catalogue and aligns the foundation with the Truzo brief.

The Prisma names stay `Territory`, `Broker`, and `Lead`. They are the locality, Truzo expert, and enquiry records. Renaming them would break the pages already reading those models. `Territory.lat`, `Territory.lng`, and `Territory.avgPricePerSqft` were added so a locality carries its own geography and average rate.

Buyer sign-in accepts a mobile number only. `User.role` defaults to `BUYER`. Broker and admin routes from the earlier build are still in the tree; Phase 1 does not add pages for them, and the login form does not offer those accounts.

Seed emails use `@example.com`. Enquiry volume is 120: deal claims plus the remaining buyer enquiries. Demo login is the buyer `+91 90000 01234` with OTP `123456`.

## Database

SQLite is the default because PostgreSQL is not installed on this machine. Switch by setting `provider = "postgresql"` in `prisma/schema.prisma` and pointing `DATABASE_URL` at the server. The same models work on both: list fields that would be scalar arrays are either join tables (`ProjectCollection`, `TerritoryBackup`, `LoanApplicationBank`) or `Json` (`highlights`, `languages`, loan documents).

`npm run seed:reset` pushes the schema and then deletes every row before inserting. It does not use Prisma's destructive reset flag.

The Prisma model is `Faq`, not `FAQ`, because the generated client accessor for `FAQ` is `fAQ`.

`DealClaim.leadId` is the one-to-one link. A second foreign key on `Lead` would be a cycle.

`Deal.giftValue` stores the gift portion of "effective value" so a deal can be priced without joining the bundle on every card.

These project fields exist because the collection filters need them and they were not separate models: `paymentPlan`, `furnishing`, `facing`, `viewType`, `floorBand`, `unitsPerFloor`. `Media.isCover` marks the cover. `ConstructionUpdate.photoUrl` holds the dated site photo. `SiteVisit.slotEnd` is one hour after the start unless set otherwise.

`Broker.isDesk` marks the GAP Desk overflow account. That account is in addition to the 15 field brokers.

A project is in the Luxury collection when its entry price (`priceMin`) is at least ₹3 Cr. A larger plan on a growing project can cross that line without moving the project into Luxury.

`PERCENT` price components store the percent as a number (`5` means 5%), not a fraction.

## Auth and routing

Next.js 16 renamed middleware to `proxy.ts`. `proxy.ts` redirects anonymous or wrong-role visits. Each protected page also calls `requireRole`, because the proxy is not the authorization boundary.

The dev OTP is `123456`. A challenge row must exist and is consumed on success. This stays on while demo mode is true or the app is not in production. A real SMS provider replaces it before any production launch.

Returning buyers stay with their previous broker. Luxury projects go to the luxury-certified broker before the primary. The seed gives each luxury broker a book by letting a few buyers enquire on a luxury home first. Later enquiries from those buyers stay with that broker. The 10-minute acceptance window only counts minutes between 09:00 and 21:00 Asia/Kolkata.

## Money and scoring

`formatINR` uses crores from ₹1 Cr, lakhs from ₹10 L (`₹85 L`, `₹1.25 Cr`), and Indian grouping below that (`₹2,45,000`).

Lead points are set so the published bands fall out of the signals: a deal claim plus a visit and a matching budget is hot; a chat plus two shortlists is warm; a silent enquiry is cold. Closed leads keep a score and are labelled closed.

A deal must have a reference price, a deal price at or below it, and an end after the start. Gift and waiver deals may keep the same headline price. The deal meter compares the deal's price per sq.ft. with the locality average: Great at or under 90%, Good at or under 100%, otherwise Fair.

## Design

There is one light theme. Gold is for rules, icons, and large numerals. Small deal labels use `terracotta-700` (`#8C3F2A`) so ivory text clears WCAG AA. `terracotta-500` stays the accent for large countdown figures.

`/design` shows the component kit, with three featured project cards loaded from the database. Illustrative button and form labels on that page are the kit, not catalogue copy.

The buyer site is branded ApnaGhar. Package name, emails, and the broker and admin bars stay GAP. Those portals keep the slim header so this homepage work does not restyle them.

Buyer pages use the pine header and the ivory homepage. Collection cards count `ProjectCollection` rows. Trust figures (families, projects, experts, sold value, rating) are Settings, not live catalogue counts. City pills treat Greater Noida as the zone “Greater Noida West”. The hero video loads only from 768px up so a phone can keep the poster. Enquire names the locality’s broker and does not write a lead. “Ask ApnaGhar” filters the loaded catalogue. Nav items without their own page scroll to the matching homepage section. Plots have no inventory, so that item opens the collections.

People, developers, banks, and Samsung gifts use original monogram artwork, not photographs of real people or official logo files. Product names and bank names are the catalogue labels.

Festive copy follows the current month. In December that is a year-end muhurat, not a Navratri banner.

`cacheComponents` is off. Auth and the catalogue are request-time data; caching can be added per page later.

Leaflet is installed. The map UI arrives with the property page. Realtime chat is deferred to Phase 4, where a polling fallback is allowed. Playwright covers the enquire and claim journeys once those screens exist. Unit tests for the pure rules are in place now.

Compare selection is component state on the design page until the compare route exists. There is no Compare model in the brief.

## The Truzo Journal

Articles live in `content/blog/*.mdx` and are compiled on the server with `next-mdx-remote/rsc`. `readMinutes` is calculated from the body at 200 words a minute. Stamp-duty figures and other prices in the articles are labelled worked examples.

Category chips are links so `/blog/category/<slug>` is server-rendered. A click updates the listing in place and rewrites the URL with `history.pushState`.

The locality-guides strip shows five locality cards. Only two of the twelve articles are locality guides, so Pitampura, Kharadi and Thanisandra open the articles that discuss those cities.

Deal counts come from the live deals inventory. `/api/deals/live` exposes the same filter. `ready-to-move` matches the project's possession status, and `dwarka-expressway` matches the Dwarka Expressway zone.

Bookmarks use the existing buyer OTP sheet. `SavedArticle`, `PostView`, `ArticleFeedback` and `Subscriber` are additive tables.

The featured listing cover is a precompressed WebP so the largest image is available immediately.

## Property pages

Clicking a deal or property on the deals homepage opens the existing project page at `/projects/<slug>`. The deal's price, countdown and claim controls sit in the project page's price card instead of a side drawer. Older `/?deal=<slug>` links redirect to that project page.

## Truzo Assist
- The exported Truzo Assist design file was not in Downloads. The assistant follows the written layout in the Truzo style.
- A message frame sits under the header on buyer pages. Clicking it opens the chat panel.
- When no model key is configured, Truzo Assist says it is offline and still answers from live database tools so buyers can search, compare and propose visits.
- Match cards open the project page, which holds the deal details, rather than a drawer.

## Partner login and header menu
- The exported design "Partner login page (simple Login menu)" was not in the workspace or Downloads. The page follows the written layout in the Truzo style.
- The header has one Login button. Customer login still opens the existing `/login` OTP page. Partner login is `/partner/login`.
- The benefits heading uses the live broker count from the database. That count is currently 16, so the page does not hardcode 400+.
- Seeded brokers with a real RERA number are marked KYC-complete and land on `/partner/dashboard`. A new partner is created with RERA `PENDING` and finishes PAN, masked Aadhaar and RERA on `/partner/onboarding`.
- A customer number can request a partner code. Verification then returns the customer-account message and does not create a broker session.
- Partner OTP send is limited to 5 codes per number per hour, with a 30-second resend wait. The demo code remains `123456`.
- `/broker` redirects brokers to `/partner/dashboard`. Unauthenticated partner routes go to `/partner/login`. A signed-in buyer is sent there with `notice=customer`.
- Partner quotes live in `Testimonial` with `audience = PARTNER` and `isSample = true`. Buyer pages keep showing only buyer testimonials.
- Small gold labels use `#8A6A12`. The italic heading accent stays `#A9851C`.
- The Truzo Assist search bar is hidden on `/partner/login`. The floating assist button stays available.

## Partner portal
- The exported design "Partner dashboard (all sections)" was not in the workspace or Downloads. The portal follows the written layout in the Truzo style.
- Authenticated partner pages live in `app/(partner)` with their own sidebar layout. `/partner/login` stays on the customer site. `/partners` redirects to partner login and stays indexable. Other `/partner/*` pages send `noindex`.
- The catalogue broker Rohit Malhotra stays on `+91 90000 00201` so locality routing is unchanged. The portal demo login is a separate Rohit Malhotra account on `+91 90000 04242`, partner ID `TRZ-P-0042`.
- A second demo broker, Neelam Arora on `+91 90000 04243`, has KYC in review. She sees the gold banner and is excluded from new lead routing.
- Client phones are masked in partner APIs as `+91 90000 0xx 34`, so the hidden digits stay obvious in Manrope. Document rows expose status enums only. Aadhaar is stored and shown as the last 4 digits. PAN is shown masked.
- Commission on inventory cards is the broker rate times the live deal price. The brief’s “≈ ₹3.84 L” example is illustrative; cards show the calculated earning.
- New enquiries prefer a returning broker, then a referral cookie, then a verified broker whose saved lead area covers the locality. If none match, the existing territory route still applies.
- Working hours are saved on the profile. The 10-minute accept timer still starts when the lead is assigned.
- Sign out of all devices increments `sessionVersion`. Partner pages and APIs reject an older session.
