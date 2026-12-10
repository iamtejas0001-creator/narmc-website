# NA RMC website: scroll-film redesign

Date: 2026-12-09 · Status: draft for owner approval · Repo: `iamtejas0001-creator/narmc-website` (live at narmc.in via Netlify)

## Intent and why

The owner wants a customer to land on narmc.in and **understand the whole ready-mix process, from quarry to the slab on their building**, by scrolling through one continuous illustrated film. Seeing every step (testing, weighing, cube tests, weighbridge, pumping) is the sales pitch: it shows the care and control behind each truck. After the film, the customer works out their volume and asks for a quote.

## Goals

- One page that tells the full process as a scroll-driven illustrated film, 14 chapters, every mini step labelled.
- Quote enquiries keep arriving exactly as today (same Netlify form, same analytics events).
- Loads fast on phones on mobile data in Assam.
- Volume calculator kept, and feeds the quote form.

## Non-goals

- No separate pages. The old pages' content lives as sections of the one page, after the film (owner, 2026-12-10: the first build dropped it, and the owner asked for it back). Only the empty testimonial slots stay out until real quotes arrive.
- No real photos inside the film. The sections after it use the real plant photos.
- English only.
- No CMS, framework or build step.

## Anti-goals (failure even if it "works")

- Film that looks like a fake version of the real plant: avoided by the anime illustration style.
- Garbled AI text or logos in the film: **no text, signage or logos inside the film**; brand shows only through colours.
- Lost leads: the form breaks or submissions stop reaching Netlify.
- A page so heavy that it stalls on 4G before the first chapter shows.
- Old Google results and shared links hitting 404s.

## Constraints

- **Hosting:** static files on Netlify from the GitHub repo. The repo was created by Netlify, so a push to `main` very likely goes live. Nothing is pushed to `main` until the owner approves.
- **Netlify form:** form name `quote`, honeypot `bot-field`, plus the hidden static copy of the form that Netlify needs in order to detect it. Fields: `name`*, `phone`*, `firm`, `email`, `site`, `grade`, `volume`, `date`, `pump`, `message`, `source`. Keep the names unchanged (see `Contact.dc.html`).
- **Analytics:** GA4 `G-X9THLQZL46`. Events: `call_click`, `whatsapp_click`, `email_click`, `generate_lead`, matching the current pages.
- **Contact:** main number +91 92822 90532, WhatsApp `wa.me/919282290532`. Email, address and both Google Maps links (RMC plant, and N.A. Stone Crusher & Screening Plant) come from the current pages.
- **Brand:** navy `#0B1B2E`, orange `#E8730F`, warm grey `#F1EEE9`. Fonts are Archivo for headings and IBM Plex Sans for text (Google Fonts, as today). Logo: `assets/logo-mark.png`.
- **Facts to keep:** Schwing Stetter M1T plant at Darakahara · 7 transit mixers · 2 concrete pumps · own crushed aggregate · in-house lab · grades M15–M50 · 100 km radius inside Assam.
- **Netlify plan (checked 2026-12-10):** team `narmc759` is on the credit-based **Free** plan: 300 credits a month with a hard limit. Bandwidth costs 20 credits per GB, a production deploy 15 credits, and branch deploys or deploy previews 0. Form submissions are free. **When credits run out, every site on the team is paused** and shows "Site not available", which takes the quote form down too. That works out to roughly 15 GB a month, or about 1,500 full-film views at desktop size, before the site pauses.
- **Machine:** Windows, with Node and Python. No ffmpeg; use `npx ffmpeg-static` or install it. The F: drive records no file owners, so run git as `git -c safe.directory=*`.

## Approaches considered

| Decision | Options | Picked | Why |
|---|---|---|---|
| Site structure | One long page · film homepage with the other pages kept | **One page** (owner) | The owner wants the whole site to be the story |
| Layout | Full-screen film with text over it · film beside the text | **Full-screen** (owner, from mockup) | Most cinematic |
| Film look | Realistic AI · 3D model style · real photos animated | **Anime illustration** (owner, 2026-12-10; replaced the 3D model style) | Friendly and clear, and can't be mistaken for a fake of the real plant |
| Playback | Picture sequence on canvas · scrubbing a video file · per-chapter autoplay | **Picture sequence** (my call, owner did not object) | Smooth on iPhones and cheap Android phones, rewinds when scrolling back, loads progressively |
| Tech | Plain HTML/CSS/JS · React + Vite | **Plain HTML/CSS/JS** (my call) | Netlify serves it as today. Dropping the old React/Babel runtime (`support.js`, unpkg React) makes the page much lighter |

## The design

### Page, top to bottom

1. **Fixed header:** logo · "Call" (`tel:`, `call_click`) · "Get a quote" (jumps to `#quote`).
2. **Film section:** a sticky full-screen `<canvas>` that draws the current frame. A dark gradient at the bottom-left keeps text readable. Each chapter's text card sits bottom-left. A small **progress line** shows where the visitor is, for example `05 / 14 · Weighing`, with a thin bar filling across. It is not a clickable list of 14 names, which wouldn't fit on a phone. "Get a quote" in the header is the skip. "Scroll" hint on first load only.
3. **Content from the old site**, after the film. Each photo appears once on the page, and tapping any photo opens it larger (`gallery.js`, a `<dialog>`; without JS the link opens the photo).
   - `#numbers`: 7 mixers, 2 pumps, 1 m³/min, 100 MT weighbridge, 100+ clients, and the materials and equipment brands.
   - `#about`: who we are, mission, vision, and the aggregate source (NA Stone Crusher, its address and GSTIN).
   - `#plant`: the 8 real plant stages, each with a photo.
   - `#equipment`: fleet, M1T, silo and weighbridge spec cards, the SP1420D / SP1807D pump table, and the operator.
   - `#lab`: 5 lab photos and the 14-item equipment list.
   - `#services`: 5 services, the owner's quote, and the 6 competitive advantages.
   - `#clients`: 100+ since Feb 2026 and the 17 named clients.
   - `#gallery`: 9 more photos, then `#approvals` with the consent board and the CTE/CTO numbers.
   The header gets section links on wide screens, and turns solid navy once the film has scrolled past, so it stays readable over the light sections.
4. **Calculator** (`#calculator`), with the old "three things worth checking" tips under it.
5. **Quote form** (`#quote`).
6. **Contact strip:** call, WhatsApp, email, with their events.
7. **Coverage map:** the existing Leaflet map, `coverage-map.js` plus the Assam geojson.
8. **Footer:** address, the plant and crusher map links, numbers.

### Storyboard: 14 chapters (owner-approved)

Each chapter is one illustrated scene. Mini steps are **text labels** in the chapter's card. They appear in order at evenly spaced points of the chapter's scroll range and stay visible until the chapter ends. The clip only has to show the chapter's scene; it is not expected to visit every mini step, because AI video can't reliably hit 5 camera beats in one short clip.

| # | Anchor | Chapter | Mini steps |
|---|---|---|---|
| 1 | `quarry` | Quarry and crusher | Drilling and blasting at the quarry face · Excavator loads boulders into dumpers · Jaw crusher breaks boulders · Second crusher shapes the stone · Screens grade it into 10 mm and 20 mm |
| 2 | `arrival` | Arrival at the plant | Tippers bring stone and sand · Weighed on the weighbridge on the way in · Each material unloaded into its own bay · Cement bulker blows cement into the silos · Water and admixture tanks filled |
| 3 | `testing` | Material testing | Lab technician samples stone and sand · Sieve test for grading · Silt test on the sand · Moisture test · Mix design set for the grade (M15–M50) |
| 4 | `feeding` | Feeding the plant | JCB loader picks from the stockpile · Tips into the feed hopper and bins |
| 5 | `weighing` | Weighing the batch | Operator enters grade and quantity at the control panel · Stone and sand weighed in the bins · Cement screwed from the silo into its weigh hopper · Water and admixture metered · Moisture correction applied |
| 6 | `mixing` | Mixing | Conveyor carries the aggregate up · Everything drops into the mixer · Mixed for a fixed time |
| 7 | `loading` | Loading the transit mixer | Truck parks under the chute · Concrete pours into the turning drum · Delivery challan printed with grade, quantity and time |
| 8 | `cube-test` | Cube test | Sample taken from the truck · Slump test for workability · Cubes cast in moulds · Cured in the water tank · Crushed on the testing machine at 7 and 28 days |
| 9 | `dispatch` | Weighbridge and dispatch | Loaded truck weighed · Challan goes with the driver |
| 10 | `transit` | On the road | Drum keeps turning so the concrete stays mixed · To sites within 100 km |
| 11 | `site` | Arrival at site | Site engineer checks the challan · Slump checked again · Truck reverses up to the pump |
| 12 | `pump` | Into the pump | Drum reverses · Concrete flows down the chute into the pump hopper |
| 13 | `pumping` | Pumped to the top | Trailer pump (SP1420D / SP1807D) pushes it up the pipeline · It comes out on the top slab (no boom pump: NA RMC runs trailer pumps with pipelines) |
| 14 | `finishing` | Placing and finishing | Labour spread it · Vibrator removes air pockets · Levelled and finished · Water curing over the next days · Building complete |

Text card for each chapter: `01 · QUARRY` label, a headline of 8 words or fewer, one or two sentences on what happens and why it matters to the customer, then the mini-step labels. All text is real HTML in the page source so Google can read it. The builder drafts the copy in the voice of the current site (plain, factual, specific numbers) and the owner reviews it.

### Film style guide (applies to every still and clip)

- Anime-style illustration: cel-shaded machines and people over a soft, painterly hand-drawn background, warm light. Every prompt opens with the same style sentence so the 14 scenes match.
- The light moves through one day: morning at the quarry and plant, midday on the road, afternoon on site, sunset over the finished slab.
- Setting is Assam: green hills, areca nut palms, tea gardens, the Brahmaputra and the Guwahati skyline; Indian RCC buildings with brick infill.
- **People:** all workers are Indian men from Assam (the company has no women on site or in the plant). Prompts ask for brown skin, short black hair, moustaches and South Asian features, because the model otherwise drifts to East Asian faces.
- **The real NA RMC logo** (`assets/logo-mark.png`) appears only where it sits neatly on a big surface: transit mixer drums, a cab door, silos, the feed hopper, the mixer, pumps, the lab oven and compression machine, and the operator's vest back. It is painted on with the surface's light and shade, with no sticker background. Scenes with nowhere neat for it (the quarry, the slab finish) have none: a neat film matters more than logo count (owner, 2026-12-10).
- Palette: concrete greys, stone and sand earth tones, green Assam landscape. Navy and orange on the transit mixer drums; workers in orange vests and white helmets.
- No other readable text, signage or numbers in the frame.
- Composition: generated in 16:9, with the key action kept near the centre, because phones show a narrow crop.

### Film production pipeline

1. **Generate:** one scene per chapter with Figma AI (gpt-image-2.5-flare) at 1536×864. Where a logo belongs, the prompt asks for a large flat pure-magenta (#FF00FF) circle on that big surface and "no magenta anywhere else", because image models can't draw the real logo faithfully. Never ask for small markers (vest chests, distant machines): a logo there is an unreadable blob, and erasing a marker that crosses stripes or folds leaves a visible smudge. Raw scenes are kept in `film/art/raw/01.png`…`14.png`.
2. **Logo:** `python tools/add_logo.py` finds each magenta circle (including ones tinted by sunset light) and paints over it with the surface around it, blending across the gap from whichever side has matching colours, so panels, silo shading and stripe edges carry through. Circles at least 54 px across then get the real logo, sized to the circle (perspective squeeze capped), lit by the surface's brightness and colour. Smaller circles stay erased. A scene with no circle is copied as it is. Output: `film/art/01.png`…`14.png`; it reports any magenta left over.
3. **Export:** `python tools/make_film.py` writes `film/01.webp`…`14.webp` (WebP quality 78). `film/art/` is blocked from public serving in `_redirects`.
4. **Replacing a scene:** regenerate its raw image under the same number, then rerun steps 2–3. If real video clips are ever made, they would need a frame-based player again (the first build had one).

### Scroll playback

- Each chapter gets about 1.5 screens of scroll height, so the whole film is about 20 screens. Scroll position maps to a chapter and how far through it the visitor is (0–1), drawn on the canvas with `requestAnimationFrame`; only the newest scroll position is drawn.
- The page animates each picture itself: a slow pull-back (zoom 1.16→1.04), a gentle sideways drift that alternates direction by chapter, and over the last quarter of each chapter the next picture fades in on top. Landscape and portrait screens crop the same picture, so there is one image set.
- **Loading (bandwidth-capped, see Constraints):** load only the chapter on screen and the next one. Never preload the whole film; the first picture is preloaded and shows immediately. If the visitor scrolls ahead of what has loaded, the nearest loaded picture is shown; no blank canvas.
- URL anchors (`/#cube-test`) jump straight to a chapter.

### After the film

- **Calculator:** port the current one from `Calculator.dc.html`. Shapes: slab, beam/footing/plinth, square column, round column. Units are metric or feet, multiple rows, with a wastage allowance and the batch-time estimate. A "Use this volume" button fills the form's `volume` field and scrolls to the form.
- **Quote form:** the same fields and names as today. Submitting posts to Netlify and fires `generate_lead`. Success and error states work as on the current Contact page. The "Send on WhatsApp" button stays, opening WhatsApp with the details filled in, as it does today. The calculator keeps its WhatsApp and email "send result" links.

### SEO, links and analytics

- One page at `/`. Title, description, Open Graph tags (og:image becomes a film frame) and the LocalBusiness JSON-LD come from `Home.dc.html`. Canonical is `https://narmc.in/`. `sitemap.xml` lists only `/`.
- **Redirects:** a `_redirects` file sends each of the 10 old `*.dc.html` URLs to `/` with a 301. There is no per-page mapping to chapters; old-URL traffic doesn't justify it.
- **Delete** the old `*.dc.html` pages and `support.js`. Netlify only applies a non-forced redirect when no file exists at that path, so the redirects don't work while the files remain. The originals stay in `assets/`. `python tools/make_photos.py` writes the web copies the page uses to `photos/` (NAME-720.webp shown, NAME-1600.webp when tapped), reading which photos from `index.html`, and removes copies the page no longer uses.

### Accessibility and fallbacks

- `prefers-reduced-motion`: no zoom, pan or fade. Each chapter shows its picture as a still with all its steps.
- Without JavaScript, all chapter text is readable and the form still submits (it's a plain HTML form posting to Netlify).
- Text over the film keeps WCAG AA contrast through the gradient. The canvas is `aria-hidden`, because the text carries the content.

### Performance budget

- First chapter visible in 3 s or less on a throttled 4G connection.
- Under 2 MB before the first scroll.
- The real photos in the sections after the film add about 1 MB, lazy-loaded as the visitor reaches them. The enlarged copies load only when a photo is tapped.
- Watching the whole film costs a visitor about 2.7 MB on any screen: 14 WebP pictures at 1536×864, 130–310 KB each. Visitors who stop early load only what they've seen. (The first build pre-rendered 420 frames per screen shape, about 29 MB on desktop; animating in the page replaced it.)

## Left to the builder

File layout (`index.html`, `film.js`, `styles.css`, `film/…`), the zoom, pan and fade values, WebP quality settings, the progress line's look within the brand, the copy draft, and how to test locally (`python tools/serve.py`, then the browser at desktop and phone sizes).

## Open: needs the owner

- **Hosting before go-live:** a visitor who scrolls the whole page now loads about 3.7 MB (film 2.7 MB plus photos 1 MB), so the Free plan's 15 GB covers about 4,000 full-page views a month before the site pauses. Choose one: stay on Free (and watch usage), upgrade Netlify, or host just the `film/` images on a host with no hard cap. Nothing deploys until this is decided.
