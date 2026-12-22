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

- `#hero` (`HeroSection.jsx` / `HeroClothReveal.jsx`): A midnight-blue MARENGO SOLARE GT reveal. A textured linen mesh lifts from the rear corner, followed by a rear push-in, lateral side glide, and front pullback. Scroll, drag, keyboard, or the three camera buttons control the same timeline. Click the handle to play or reverse the 8.2-second presentation. Camera buttons ease through the timeline; wheel, touch, and navigation keys interrupt playback. The sticky track is `320svh` on desktop and `240svh` on mobile.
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
- **Hero (`home-hero`)**: Editable headlines, captions, brand/model, share labels, camera labels, and native WebP image sources. The cloth source image remains the canonical editable asset; its load event refreshes the WebGL texture without resetting progress. CSS provides a lift fallback when WebGL is unavailable. Reduced motion presents still views without the mesh.
- **Design (`home-design`)**: Eyebrow, title, four step numbers/tabs, four detail titles/descriptions, backdrop `.webp`, and four detail inset `.webp` images.
- **Specification (`home-specification`)**: Eyebrow, title, footnote, six specification rows, and six tachometer gauge unit/caption pairs.
- **Atelier (`home-atelier`)**: Eyebrow, two-line heading, and two editorial cards (image, metric number, label).
- **Private Viewing (`home-viewing`)**: Eyebrow, heading, description, field labels and editable input hints, three interest pills, submit/email labels, and inline validation/confirmation messages.
- **Footer (`shared-footer`)**: Giant wordmark, footer `.svg` logo, brand text, legal notice, and back-to-top link.

## Validation Results

- **ESLint (`npm run lint`)**: Passed with 0 errors and 0 warnings after final edit.
- **Production Build (`npm run build`)**: Passed cleanly via Vite.
- **Source & Asset Audit**: Ten checks cover editable markers, asset integrity, theme colors, section structure, scroll utilities, camera settling/reversal, consistent timing at 30/60/144 Hz, and static reduced-motion views. Run `npm test` (or `node --test --test-isolation=none test/*.test.js` where subprocess creation is restricted).
- **Browser validation**: Six Playwright checks in installed Chrome cover reversible scrolling, dragging, keyboard controls, all camera selectors, click/replay, 390px mobile and 834px tablet layouts, reduced motion, live cloth-source replacement, WebGL context-loss fallback, gradual camera travel, and interruption by wheel input. Run the dev server on port 5173, then `npm run test:browser`. Screenshots go to ignored `test-results/`. Safari and physical-device performance have not been checked.

## New hero assets and motion

The reveal does not load the WhatsApp recording. Its renderer lives in `src/utils/clothRenderer.js`, with no added runtime library. It uses a subdivided sheet with a travelling release wave and fabric ripples. `src/utils/heroMotion.js` defines the camera path, eased dissolves, and critically damped progress smoothing. A running animation loop preserves velocity across input changes; wheel smoothing also uses elapsed time for consistent pacing across display refresh rates. Cloth rendering draws once per frame while visible. This is an authored mesh animation over photographic views, not a continuous 3D car orbit.

Built-in image generation produced these project assets from the existing blue-car photos:

- `public/images/hero-rear-unveiled.webp`: Uncovered rear three-quarter view.
- `public/images/hero-side-unveiled.webp`: Uncovered side view.
- `public/images/hero-linen-cutout.webp`: Transparent linen texture, registered to the rear view.
- The front view reuses `public/images/hero-unveiled-04.webp`.

The transparent image retains alpha when encoded as WebP. Replace its `src` on the existing image node to refresh the animation texture. Keep a 16:9 canvas and the original fabric placement for registration with the car. The renderer caps pixel density; the visible sheet has a subtle continuous breeze, and its animation loop stops when hidden or reduced motion is enabled.

<details>
<summary>Image generation prompts (built-in tool)</summary>

**Rear view** ? Use case: precise-object-edit. Asset: production website car reveal background. Edit IMAGE 1: remove the linen sheet completely to reveal the midnight sapphire blue 1964 Italian coachbuilt GT shown in IMAGE 2, viewed from the SAME LOW REAR THREE-QUARTER CAMERA of IMAGE 1. Preserve IMAGE 1 gallery architecture, limestone columns, skylight, polished dark stone floor, lighting, perspective, and EXACT placement and size of car beneath the cloth. Car rear is on the LEFT foreground, nose points RIGHT background. Two circular red tail lamps, chrome bumper, wire wheels, tan cabin, dark navy blue glossy body, elegant rounded roof. The car must fit inside the original cloth silhouette. No cloth anywhere, no red glow reflected in a nonexistent sheet, realistic restrained red tail lights on the revealed car. The gallery should match IMAGE 1 pixel registration as closely as possible. Output 16:9 wide photograph, highly photorealistic luxury editorial automotive photography. No typography, no badges or logos, no people, no watermarks. Do not change camera or invent a different room.

**Side view** ? Use case: precise-object-edit. Asset: production website second camera angle. Edit IMAGE 1 to REMOVE ALL LINEN CLOTH from hood, car, and floor, reveal the SAME midnight sapphire blue 1964 Italian coachbuilt grand tourer identified in IMAGE 2. Preserve the side-profile camera of IMAGE 1, entire car visible nose LEFT and rear RIGHT, its exact placement, gallery architecture, pale limestone columns and skylight, reflections on dark polished stone, soft warm uplights. Fully uncovered blue hood, graceful long roof, round headlamps, chrome trim, wire wheels, tan interior. The car remains exactly the same blue model as IMAGE 2. Wide 16:9 photorealistic high-end automotive editorial image, no text, no labels, no people, no logos, no watermarks.

**Cloth** ? Use case: background-extraction. Produce a precisely registered cutout for a website animation. Remove the entire gallery, all stone floor, all reflections, everything except the cream linen fabric covering the car in the supplied image. Keep every visible fold, the exact car-shaped drape outline, original cream color, fabric texture, shadows on fabric, red light softly transmitted through fabric. The car must not be separately visible. No new cloth, no redrawing the cloth shape. Preserve the EXACT full original 16:9 canvas and exact cloth placement: sheet silhouette extends from about x=12% to x=88%, roof top y=37%, lower hem y=87%. Do not center or enlarge the cutout or crop away empty margins. Everything outside fabric must be genuinely transparent alpha, not a checkerboard, not black, not white. This cutout will be laid directly over the same original-sized scene, so maintain framing and alignment exactly.

</details>
