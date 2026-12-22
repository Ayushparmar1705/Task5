# MARENGO — Solare GT (1964) Showcase

Editorial luxury automotive showcase built with React, Vite, JavaScript, and JSX.

## Setup & Build Commands

```bash
npm install
npm run dev
npm run lint
npm run build
npm run preview
```

## Navigation & Section Structure

- `#hero` (`HomePage` / `HeroSection.jsx`): Scroll- and drag-synchronized `250svh` sticky unveil progressing across five `.webp` stages (`hero-veil-01.webp` → `hero-veil-02.webp` → `hero-peel-02.webp` → `hero-peel-03.webp` → `hero-unveiled-04.webp`) from a low rear-right veiled stance through a rear-to-front peel along an inverse left-curving arc into a front-right three-quarter hero angle.
- `#design` (`DesignSection.jsx`): Scroll-synced and tab-selectable (`01`–`04`) detail inspection with animated background zoom/pan, diagonal SVG callout reticle, and close-up `.webp` feature cards.
- `#specification` (`SpecificationSection.jsx`): Scroll-synced and clickable/hoverable 6-row specification table paired with an SVG analog-digital tachometer, shift-light LEDs, and animated counter/RPM readout.
- `#atelier` (`AtelierSection.jsx`): Kinetic outlined marquee, two coachbuilding editorial cards (`1,650` and `14` with a scroll-driven pleated linen curtain reveal across the second card), and curved arch transition.
- `#private-viewing` (`ViewingSection.jsx`): Accessible appointment request form (`name`, `email`, `interest` pills, `requirement` notes) with inline validation and status feedback.
- Shared Chrome (`Header.jsx`, `Footer.jsx`): Fixed top header with `.svg` brand mark, keyboard-accessible navigation drawer (`Escape` closes and restores focus), giant footer wordmark, and return-to-top anchor.

## Theme Variables & Assets

- **Central Theme Palette**: Defined in [src/styles/index.css](file:///c:/My%20Work/task4/task4/src/styles/index.css) under `:root` (`--color-background`, `--color-surface`, `--color-surface-alt`, `--color-text`, `--color-muted`, `--color-accent`, `--color-highlight`, `--color-border`, etc.). All component colors, overlays, borders, and SVG strokes consume these variables.
- **Assets**:
  - Photography in `public/images/*.webp` (`hero-veil-01.webp`, `hero-veil-02.webp`, `hero-peel-02.webp`, `hero-peel-03.webp`, `hero-unveiled-04.webp`, `design-showcase.webp`, `detail-headlamps.webp`, `detail-wheels.webp`, `detail-cabin.webp`, `detail-vents.webp`, `atelier-coachwork.webp`, `atelier-lacquer.webp`).
  - Vector logos in `public/images/marengo-logo.svg` and `public/favicon.svg`.

## Content Coverage & Shared Targets

- **Header (`shared-header`)**: Desktop and drawer logo (`shared-header-logo`, `shared-header-drawer-logo`), brand name (`shared-header-brand-name`, `shared-header-drawer-brand-name`), tagline, desktop nav links, and drawer nav links each use distinct `data-editable` IDs. Desktop/drawer brand names and logos are intended to stay synchronized when branding changes.
- **Hero (`home-hero`)**: Initial headline, subtitle, reel label, drag label, three act captions, finale marque/model/year/motto, share action & status messages, scroll cue, and three `.webp` layers.
- **Design (`home-design`)**: Eyebrow, title, four step numbers/tabs, four detail titles/descriptions, backdrop `.webp`, and four detail inset `.webp` images.
- **Specification (`home-specification`)**: Eyebrow, title, footnote, six specification rows, and six tachometer gauge unit/caption pairs.
- **Atelier (`home-atelier`)**: Eyebrow, two-line heading, and two editorial cards (image, metric number, label).
- **Private Viewing (`home-viewing`)**: Eyebrow, heading, description, field labels and editable input hints, three interest pills, submit/email labels, and inline validation/confirmation messages.
- **Footer (`shared-footer`)**: Giant wordmark, footer `.svg` logo, brand text, legal notice, and back-to-top link.

## Validation Results

- **ESLint (`npm run lint`)**: Passed with 0 errors and 0 warnings after final edit.
- **Production Build (`npm run build`)**: Passed cleanly via Vite.
- **Source & Asset Audit**: Verified 144 unique `data-editable` markers (0 duplicates), 0 hardcoded hex/rgb values in component CSS/JSX, and all 15 `.webp`/`.svg` asset paths resolving in `public/images/`.
- **Not Verified Live**: Interactive live browser verification via Chrome DevTools MCP (`chrome_devtools`), live mounted DOM replacement checks, and visual viewport screenshots at desktop/tablet/mobile could not run because Chrome remote debugging was not active in this environment.
