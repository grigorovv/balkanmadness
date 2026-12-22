# BalkanMadness: landing page handoff

A one-page site for **BalkanMadness**, which organizes Balkan parties and concerts in the Netherlands (Breda & Eindhoven). The site is dark and minimal: black background, white text, red highlights.

## What's in this folder

```
balkanmadness_site/
├── index.html      ← the page (open this in a browser — no build step)
├── styles.css      ← all styling; colors/fonts as CSS variables in :root
├── content/        ← ALL editable content (JSON), edited by the owners in /admin
│   ├── site.json       hero photos, tagline, who-we-are text, contact details
│   ├── artists.json
│   ├── events/         one file per event (events.json is generated from these, not committed)
│   └── venues/         one file per club: address, floor plan, tables, drinks bundles (venues.json is generated too)
├── render.js       ← HTML builders shared by the site AND the admin previews
├── main.js         ← behavior: hero crossfade, modal, form
├── tickets.html    ← Tickets page: upcoming events with BUY TICKETS links (tickets.js fills it)
├── nav.js          ← phone menu in the top bar
├── slider.js       ← the endless artist slider
├── ticker.js       ← the sliding UPCOMING band
├── grow.js         ← grows a clicked artist or event card into its info card, and back
├── gallery.js      ← photo and video slider at the top of the event card
├── event-modal.js  ← event card: 3D/map switch and the reservation form that grows out of a table
├── club3d.js       ← 3D view of a club (three.js), built from its floor plan
├── reservations/google-sheet.gs ← script for the Google Sheet that receives reservations
├── admin/          ← the owners' editor (Decap CMS): config.yml, admin.css (dark skin), preview.js (live previews)
├── scripts/build-content.js ← combines content/events/ and content/venues/ into one file each (Netlify runs it on deploy)
├── netlify.toml    ← build command + publish folder
├── assets/         ← logo, hero photo, Krisko photo, event posters (uploads/ = images added via /admin)
└── reference/
    └── BalkanMadness-design-reference.html  ← the original design, single self-contained file (visual source of truth)
```

The site is plain HTML, CSS and JavaScript with no framework. The only build step is a tiny script that combines the event files (Netlify runs it automatically). `main.js` loads the content from `content/*.json`, so it has to be **served** (any static host, or locally with `npx http-server`): double-clicking `index.html` no longer loads the content. Layout is in `index.html` and styling in `styles.css`. The text already in `index.html` is a fallback; the JSON wins.

The file in `reference/` is a self-contained snapshot of the approved design. Treat it as the visual reference only, not the code to edit.

## Owner admin (/admin)

The owners log in at `https://<site>/admin/` and get a simple editor with these sections:

- **Events**: a grid of poster thumbnails, one entry per event. Click **+ Event** to add one, upload the poster (and, if you like, more photos and videos for the slider in the event card), and the preview on the right shows the card exactly as on the site plus the pop-up visitors get when they click it. Pick the date in a calendar. An event becomes **Upcoming** (big featured card) automatically while its date is today or later, and moves to **Previous events** the day after. Order doesn't matter: upcoming events are sorted soonest first, past events newest first. The Tickets page lists the same upcoming events, each with its own **Ticket link**.
- **Clubs**: address, map position, drinks bundles and floor plan (room size, tables, stage, bar; positions in metres from the top left corner). Pick a club in an event and its card shows the map with Google Maps, Apple Maps and Waze buttons. If the club has a floor plan, the card also shows the room in 3D or as a map. With **Table reservations open** on, tapping a table opens the reservation form.
- **Artists**: name, photo, bio, cut-out flag. Drag to reorder. The preview shows the whole artists section.
- **DJs**: same as Artists (bio optional), shown as a grid. Both can have an Instagram or music link.
- **FAQ**: questions and answers, drag to reorder.
- **Page text & contact**: logo, landing photos and tagline, and for every section its menu name, title and small red text, plus the sliding word, button texts, contact form texts, contact details, Tickets page texts and footer. The preview is the real home page, filled in live. An empty menu name takes that section out of the menu; a section with nothing in it (no DJs, no questions) hides itself. **Who we are** is off by default and has a switch here.

Clicking **Publish** commits the change to the GitHub repo, and the host redeploys the site in about a minute. Every change is versioned in git, so anything can be rolled back.

### Table reservations → Google Sheet (one-time setup)

1. Create a Google Sheet in the account that should own the reservations. Keep it private: it will hold names and phone numbers.
2. In the sheet, open **Extensions → Apps Script**, replace what is there with `reservations/google-sheet.gs` and save.
3. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy, approve access and copy the web app URL (ends in `/exec`).
4. In `/admin`, open **Page text & contact**, paste it into **Reservations sheet link** and publish.

Each request becomes a row with status "New". A table stays taken for that event until its status is set to **Cancelled**. "Anyone" lets visitors send a request and see which table numbers are taken; the sheet itself stays private. Without a link, tapping a table asks people to email or call. On localhost, or with `?test` added to the site address, the form then runs in test mode and sends nothing.

### Contact form → Netlify Forms (one-time setup)

1. In Netlify, open the project, go to **Forms** and turn on **form detection**, then deploy the site again (**Deploys → Trigger deploy**).
2. Under the form notification settings, add an email notification for the form `contact`.

Messages then appear under **Forms** in Netlify. Until form detection is on, the button opens the visitor's own email app with the message filled in, so nothing is silently lost.

### Testing the admin locally

```bash
npx decap-server                          # terminal 1: lets /admin write to the local files (port 8081)
node scripts/build-content.js --watch     # terminal 2: rebuilds content/events.json when events change
npx http-server -p 8080 -c-1              # terminal 3: serves the site
```

Open http://localhost:8080/admin/ and click Login (no password locally).

### Going live (one-time setup)

1. Push this folder to a GitHub repo and set `repo:` (and `site_url:`) in `admin/config.yml`.
2. Host on **Netlify** (free): import the repo, no build command, publish directory `/`.
3. Login: create a GitHub OAuth App (callback `https://api.netlify.com/auth/done`) and add its client ID and secret under Netlify, Site configuration, Access & security, OAuth, GitHub.
4. Give each owner a (free) GitHub account and add them as collaborators on the repo. They log in at `/admin` with "Login with GitHub".

## Page structure (top → bottom)

All texts come from `content/site.json`; elements name their text with `data-text="events.title"` (`fillPage` in `render.js`).

1. **Nav** (`.nav`) is `position: fixed` and stays visible the whole time. It has no hard edge: the background is a gradient from `rgba(10,10,10,.92)` to transparent. It holds the logo on the left and links on the right (CURRENT EVENT, PREVIOUS EVENTS, ARTISTS, DJS, FAQ, CONTACT), which smooth-scroll to their sections. Every section has `scroll-margin-top: 70px` so its heading isn't hidden behind the nav.
   - On phones (up to 760px) it becomes a floating rounded bar with the logo, a red TICKETS button and a menu button. The menu opens over the whole screen, growing out of that button (`nav.js`).
2. **Hero** (`.hero`) fills the full viewport height, with a minimum of 640px.
   - Background photo treatment: `grayscale(.3) brightness(1.15) contrast(1.05)`, a red `soft-light` tint at 40% opacity, and a radial vignette.
   - The bottom fades fully into `#0a0a0a`, so there is no seam with the next section.
   - In the center: the logo, the tagline (white text with a text shadow, on a soft dark radial glow for legibility) and two buttons. **CURRENT EVENT** is a ghost button that scrolls to `#events`. **TICKETS** is red and opens the Tickets page (`tickets.html`).
   - With 2 or more hero photos, the hero crossfades every 6 s (1.2 s fade) and shows indicator dots. With 1 photo it stays static and hides the dots.
   - **Who we are** (`#who`) sits here, hidden unless it is switched on in /admin.
3. **Current event** (`#events`)
   - **Upcoming:** a sliding band repeating the word UPCOMING, then a large featured card (poster plus details, BUY TICKETS and DETAILS buttons). Any event dated today or later appears here, decided automatically.
   - **Clicking any card opens the modal:** full poster (contain-fit, 70vh), tag, title, WHEN / WHERE / LINE-UP / HOSTED BY, description, BUY TICKETS and VIEW ON FACEBOOK (each shown only if its link is set). Close with the × button, a click on the backdrop, or Esc. Page scroll is locked while it's open.
4. **Previous events** (`#previous`, background `#050505`)
   - **Past events:** responsive grid (`minmax(300px, 1fr)`) of cards showing the whole poster (made for 3:4, 1080x1440; other shapes get a blurred copy around them), tag, date, name and venue. Hover lifts the card 4px and turns the border red.
5. **Artists** (`#artists`): an endless slider of portrait cards (4:5), full width, fading out at both edges.
   - Drifts at 40px/s and loops (`slider.js`). Drag, swipe or trackpad-scroll to move it. It pauses on hover, on keyboard focus and while a pop-up is open, and doesn't drift for visitors who have "reduce motion" on.
   - Clicking a card grows it into an info card with the photo and bio; closing shrinks it back into the slider (`grow.js`). With "reduce motion" on, it simply opens and closes.
   - With only a few artists, the same artist can be on screen twice on wide monitors, because the row repeats to fill the width.
   - Dessita and Andrea have no photos yet, so they show a red patterned card. Add photos in /admin, under Artists.
6. **DJs** (`#djs`, background `#050505`): grid of the same cards, two per row on phones. Clicking one grows it into its info card.
7. **FAQ** (`#faq`): questions that open when clicked.
8. **Contact** (`#contact`): email, phone, address, Instagram and Facebook icons, and a form with name, email and message (see Contact form above).
9. **Footer**: two short texts.

## Design tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0a0a0a` | page background |
| `--bg-alt` | `#050505` | Events and Contact sections |
| `--red` | `#e0333f` | accents, buttons, eyebrows, tags |
| `--red-hover` | `#ff4d57` | hover on red |
| `--ink-strong` | `#f7f5f4` | headings |
| `--ink` | `#f2f0ee` | default text |
| `--ink-body` | `#c9c6c4` | paragraphs |
| `--ink-muted` | `#9a9694` | secondary text |
| `--ink-faint` | `#6b6866` | footer, meta labels |
| `--nav-link` | `#cfcccb` | nav links |

**Fonts (Google Fonts)**
- **Bebas Neue** for headings and names. H2 is `clamp(36px,5vw,56px)` with 1px letter-spacing. Artist names are `clamp(36px,3.6vw,52px)`.
- **Inter** (400/500/600/700) for everything else.
  - Body text: 16px with line-height 1.7. The intro paragraph is 18px.
  - Eyebrows: 13px, weight 600, 3px letter-spacing, red.
  - Buttons: 14px, weight 600, 1.5px letter-spacing, 2px radius.

**Grain:** black backgrounds use the repeating tile `assets/grain.png` (`--grain`).

**Spacing and radii:** sections use 40–100px vertical padding. Containers are max 1200px (Events), 960px (Contact) and 720px (Who we are). Card radius is 4px, button radius 2px.

## Real content and links

- Tickets (B.N.R, 11 Dec 2026): https://weeztix.shop/zadm76kb
- Facebook: https://www.facebook.com/profile.php?id=61557188572329
- Instagram: https://www.instagram.com/balkanmadnessparty
- Email: `balkanmadnesspartynetherlnads@gmail.com` (spelled "netherlnads", copied from the Facebook page; **check it is correct**)
- Phone: +31 6 35629553 · Address: Vismarktstraat 20, 4811 WE Breda
- The event data comes from the BalkanMadness Facebook page. The descriptions are short summaries written for the site.

## Open to-dos

- [ ] Turn on form detection in Netlify so the contact form is received there.
- [ ] Add photos and bios for the DJs, and check the FAQ answers.
- [ ] Add photos for Dessita and Andrea, and replace Krisko's photo with a transparent-background cut-out (`cutout: true`).
- [ ] Add 2–3 more hero photos so the crossfade turns on.
- [ ] The B.N.R poster is a 3-tile Facebook image, so it looks small on its card. Replace it with the original single poster if available.
- [ ] SEO and social: add an Open Graph image, a favicon, and update `<title>`/`<meta description>` if needed.
- [ ] The poster and hero files are large; compress or convert them to WebP before going live.
