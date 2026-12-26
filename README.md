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

- `#hero` (`HeroSection.jsx` / `HeroCameraStage.jsx`): One unbroken camera move round a parked 3D car, from the nose, along the side to the tail. Drag to orbit, pinch or Ctrl + wheel to zoom. Scroll, drag, keyboard, and click-to-play share a reversible timeline. The sticky track is `720svh` on desktop and `480svh` on mobile.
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
- **Hero (`home-hero`)**: Editable headlines, act captions, brand/model, share labels, and the hero still, which is shown before WebGL starts, without WebGL, and with reduced motion. The moving view is a 3D scene. Portrait layouts widen the lens to keep the car in frame.
- **Design (`home-design`)**: Eyebrow, title, four step numbers/tabs, four detail titles/descriptions, backdrop `.webp`, and four detail inset `.webp` images.
- **Specification (`home-specification`)**: Eyebrow, title, footnote, six specification rows, and six tachometer gauge unit/caption pairs.
- **Atelier (`home-atelier`)**: Eyebrow, two-line heading, and two editorial cards (image, metric number, label).
- **Private Viewing (`home-viewing`)**: Eyebrow, heading, description, field labels and editable input hints, three interest pills, submit/email labels, and inline validation/confirmation messages.
- **Footer (`shared-footer`)**: Giant wordmark, footer `.svg` logo, brand text, legal notice, and back-to-top link.

## Camera animation

Only the camera moves. The car is one parked 3D model, built in code from the project's own photographs, and it stands in a 3D hall. `src/utils/heroMotion.js` works out where the camera is, in metres; `src/utils/heroScene.js` builds the hall and car with Three.js; `src/utils/heroWheels.js` builds the tyres and wire wheels; `src/utils/heroCabin.js` builds the seats, dashboard and steering wheel seen through the glass; `HeroCameraStage.jsx` draws a frame only when the camera has moved.

| Scroll travel | Camera move |
| --- | --- |
| 0-22% | Pushes in towards the nose |
| 22-50% | Travels round to the left side |
| 50-86% | Continues past the rear corner to directly behind the car |
| 86-100% | Passes the tail to the far rear corner and pulls back for the title |

Click-to-play takes 18 seconds.

- **Look around**: drag or swipe sideways on the banner to orbit the car. The round handle scrubs the tour while the page stays where it is; the next scroll carries on from that point.
- **Zoom**: pinch, or Ctrl/Cmd + wheel. A plain wheel scrolls the page. Scrolling returns the camera to its path.

Edit `CAMERA_PATH` to change the move and `ORBIT` to change the limits.

`public/models/solare-gt.bin` holds the body shape and where each photograph lands on it. The photographs are `skin-*.webp` and `bumper.webp` in `public/images/camera/`; they must stay aligned with the model. `details.webp` marks what is not paint on each photograph (lamps, grille, vents, chrome) and the door and bonnet lines; everywhere else the photographed shine is taken out and the hall is reflected live, so it moves with the camera. `glass.webp` marks the window openings on the body, which become see-through glass reflecting the skylight; `src/utils/heroWindowFrames.js` holds the matching outlines for the chrome surrounds, rubber seals and wipers, so keep the two together. `travertine.webp` is the wall stone. `hero-start-wide.webp` and `hero-start-tall.webp` in `public/images/` are stills of the opening view, shown while the 3D scene loads; retake them if the car, the hall or that view changes. The far side of the car mirrors the photographed side.

## Validation

- `npm run lint`
- `npm run build`
- `npm test`: the front-to-tail path, camera continuity, orbit and zoom limits, a car that never moves, and refresh-rate-independent smoothing. Where Node subprocess creation is restricted, use `node --test --test-isolation=none test/*.test.js`.
- `npm run test:browser`: thirteen Playwright checks for loading without a jump, the camera move, reverse scrolling, a failed model, orbiting, zooming, touch, dragging, keyboard input, playback and replay, wheel interruption, mobile/tablet layouts, and reduced motion. Run the dev server on port 5173 first, or set `PLAYWRIGHT_BASE_URL` to an existing dev server; tests use installed Chrome.

Safari and physical-device performance have not been checked.
