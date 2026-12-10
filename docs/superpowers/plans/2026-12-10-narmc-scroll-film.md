# NA RMC scroll-film site: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 9-page site with one page: a scroll-driven film of the 14-chapter RMC process, then the calculator, quote form, contact details, map and footer.

**Architecture:** A static `index.html`, `styles.css` and three small scripts with no build step. `film.js` draws numbered WebP frames on a sticky canvas, driven by scroll position. `calc.js` is the ported calculator. `form.js` posts to Netlify Forms. Pure logic sits at the top of each script and is exported for Node tests.

**Tech Stack:** HTML/CSS/vanilla JS · Python + Pillow for placeholder frames · Node `node:assert` for tests · existing `coverage-map.js` (Leaflet).

**Spec:** `docs/superpowers/specs/2026-12-09-narmc-scroll-film-design.md`

## Global Constraints

- Brand: navy `#0B1B2E`, orange `#E8730F`, warm grey `#F1EEE9`. Fonts are Archivo (headings) and IBM Plex Sans (text) from Google Fonts.
- Netlify form `quote`, honeypot `bot-field`, fields `name* phone* firm email site grade volume date pump message source`. Include the hidden static copy of the form.
- GA4 `G-X9THLQZL46`. Events `call_click`, `whatsapp_click`, `email_click`, `generate_lead`, plus the click-delegation snippet copied from `Contact.dc.html:21-35`.
- Phone +91 92822 90532 · WhatsApp `https://wa.me/919282290532` · email `narmc759@gmail.com`.
- No text or logos inside film frames. Load only the current and next chapter's frames.
- **Do not push or deploy.** The owner wants changes first.
- Git on F: drive: `git -c safe.directory=*`.

## Review Focus

1. Fast scroll or a jump to `#finishing` before frames load → the nearest loaded frame shows, never a blank canvas. (Task 1 test: `nearestLoaded`.)
2. Phone rotated portrait ↔ landscape → the frame set switches and the canvas resizes. (Task 4, browser check.)
3. Calculator: empty, zero or negative inputs and a unit switch → volume stays 0 and typed values convert instead of being reinterpreted. (Task 1 tests.)
4. Form submitted twice quickly, or the Netlify POST fails → no double send; the error message offers WhatsApp and the phone number. (Task 4, browser check with stubbed `fetch`.)
5. `prefers-reduced-motion`, or no JavaScript → all chapter text is readable, with no scrubbing. (Task 3 CSS, Task 4 check.)

---

### Task 1: Pure logic and tests

**Files:** create `film.js` and `calc.js` (logic blocks only for now), and `tests/logic.test.js`.

**Interfaces (produced):**
- `film.js`:
  - `FRAMES_PER_CHAPTER = 30`, `CHAPTERS = 14`
  - `frameAt(progress: number) -> int`: progress is clamped to 0..1, frame is `round(p*(TOTAL-1))`
  - `chapterAt(frame) -> 0..13`
  - `stepsShown(frame, nSteps) -> 1..nSteps`: the first label shows at the chapter's start, the rest at even spacing
  - `chapterFrames(c) -> [start, endExclusive]`
  - `nearestLoaded(target, isLoaded) -> int | -1`: searches outward from target
- `calc.js`:
  - `volumeOf(row, unit) -> m³`. Same maths as `Calculator.dc.html`: shapes slab, beam, column, square, wall; thickness and diameter in mm or inches; qty floored to at least 1.
  - `convertRow(row, toUnit) -> row`
  - `fmt(v) -> string`
  - `enquiryText(rows, unit, waste, grade) -> string`
- Each file ends with `if (typeof module !== 'undefined') module.exports = {...}`. DOM code runs only when `typeof document !== 'undefined'`.

- [ ] Write `tests/logic.test.js` asserting:
  - `frameAt(0)===0`, `frameAt(1)===419`, `frameAt(-1)===0`, `frameAt(2)===419`
  - `chapterAt(29)===0`, `chapterAt(30)===1`, `chapterAt(419)===13`
  - `stepsShown(30,5)===1`, `stepsShown(59,5)===5`
  - `nearestLoaded(100, i=>i===95||i===110)===95`, and `-1` when nothing is loaded
  - slab 10 m × 5 m × 150 mm → `7.5`
  - round column Ø300 mm × 3 m → `0.212` (±0.001)
  - wall 4 m × 3 m × 230 mm × qty 2 → `5.52`
  - empty or negative inputs → `0`
  - `convertRow({length:'10',thickness:'150'},'ft')` → length `'32.81'`, thickness `'5.91'`
  - `fmt(7.5)==='7.50'`, `fmt(12.34)==='12.3'`, `fmt(150)==='150'`
- [ ] Run `node tests/logic.test.js` → it fails.
- [ ] Implement the logic.
- [ ] Run it again → passes.

### Task 2: Placeholder frames

**Files:** create `tools/make_frames.py`; output goes to `film/d/0001.webp…0420.webp` and `film/m/0001.webp…0420.webp`.

- `python tools/make_frames.py <14 image paths>` makes 30 frames per image with a slow zoom from 1.12 to 1.0, centre-cropped:
  - desktop 1280×720, WebP quality 60
  - mobile 608×1080, WebP quality 60
- Asserts 14 inputs and prints the totals.
- Stand-in photos, in chapter order:
  `aggregate-yard silo-tall p07-2 feed-hopper operator-panel-wide conveyor-bins mixer-close curing-vat p05-1 plant-mixer p02-1 loading-bay silo-wide plant-wide`
  These are swapped for the 3D keyframes later.
- [ ] Run the script. Expect 420 files in each folder, about 30 KB on desktop and 20 KB on mobile.

### Task 3: Page markup and styles

**Files:** create the new `index.html` (replacing the redirect stub) and `styles.css`.

- `<head>`: title, description, Open Graph tags and LocalBusiness JSON-LD from `Home.dc.html`, with canonical `https://narmc.in/`. Add the GA snippet, preconnect and fonts. The `no-js` class on `<html>` is swapped to `js` by an inline one-liner.
- Header: logo, a `tel:` Call link, and "Get a quote" pointing to `#quote`.
- `#film` section: height `14 × 150vh`, with `.stage` sticky inside it holding:
  - `<canvas aria-hidden>` and the gradient
  - 14 `<article class="ch" id-anchor>` cards, each with a label, `h2`, `p` and `ol.steps` (copy follows the spec table)
  - the progress line and the scroll hint
  - 14 absolutely positioned anchor targets `<span id="quarry">…` at `i×150vh` in the section
- `#calculator`, `#quote` (form markup from `Contact.dc.html:120-188`, restyled), contact strip, `#coverage` (`<coverage-map>` plus three location cards and district chips from `Contact.dc.html:192-242`), footer.
- Hidden Netlify form from `Contact.dc.html:329-334`.
- CSS: `.js .ch{opacity:0}` and `.js .ch.on{opacity:1}`. Under `.no-js` or `prefers-reduced-motion` the cards are static and stacked.
- [ ] Open the page with JavaScript off and confirm all 14 chapter texts and the form are visible.

### Task 4: Behaviour

**Files:** finish the DOM parts of `film.js` and `calc.js`; create `form.js`.

**Consumes:** the Task 1 interfaces.

- `film.js`:
  - Scroll progress inside `#film` → `frameAt` → draw the image cover-fitted on the canvas at the device pixel ratio, via `requestAnimationFrame`.
  - Uses `film/m/` when the viewport is portrait and `film/d/` otherwise, re-checked on resize.
  - Loads `chapterFrames(c)` and `chapterFrames(c+1)` when the chapter changes.
  - Toggles `.on` on the cards and reveals `stepsShown` list items.
  - Updates the progress line as `05 / 14 · Weighing`.
  - Reduced motion → draws `chapterFrames(c)[0]` only.
- `calc.js`: rows UI, unit toggle, wastage 0/5/10, grade, add and remove rows, and send by WhatsApp or email, as in the old page. "Use this volume" writes `fmt(order)` into `form.volume` and scrolls to `#quote`.
- `form.js`: a straight port of `Contact.dc.html:252-324` (collect, fields, save, submit, WhatsApp), without React.
- [ ] Browser check, desktop at 1440×900:
  - scrolling advances the frames and chapters
  - `/#cube-test` lands on chapter 8
  - the calculator gives 7.50 m³ for the slab case
  - "Use this volume" fills the form
  - submitting with `fetch` stubbed sends `form-name=quote` and shows the thank-you; a rejected `fetch` shows the error
- [ ] Phone check at 390×844: the mobile frames load, the text fits, and the progress line fits.
- [ ] No console errors.

### Task 5: Remove old site, redirects, sitemap

**Files:** delete the 10 `*.dc.html` files and `support.js`. Create `_redirects`; modify `sitemap.xml`.

- `_redirects`: each old URL (`/Home.dc.html` … `/SiteFooter.dc.html`) → `/  301`. Also `/docs/*`, `/tools/*` and `/tests/*` → `/404  404!` so those aren't served publicly.
- `sitemap.xml`: one `<url>` for `https://narmc.in/`.
- [ ] `grep -r "dc.html\|support.js" index.html *.js` → nothing.
- [ ] Commit locally with no push. The owner reviews first.
