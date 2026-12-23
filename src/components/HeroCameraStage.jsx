import { getHeroCameraPose } from '../utils/heroMotion.js';

export default function HeroCameraStage({ progress, reducedMotion }) {
  const camera = getHeroCameraPose(progress, reducedMotion);

  return (
    <div
      className="hero-gallery absolute inset-0 overflow-hidden bg-[var(--color-background)]"
      data-reveal-state={reducedMotion ? 'still' : 'camera'}
      data-camera={camera.phase}
    >
      <div
        className="hero-gallery__shot"
        style={{
          transform: camera.transform,
          filter: camera.filter,
        }}
      >
        <img
          data-editable="home-hero-unveiled-image"
          src="/images/hero-side-unveiled.webp"
          alt="Midnight blue Marengo Solare GT grand tourer in a sunlit travertine marble hall"
          className="hero-gallery__media"
          fetchPriority="high"
          draggable={false}
        />
      </div>

      <div
        className="hero-camera-spotlight pointer-events-none absolute inset-0 z-[1]"
        aria-hidden="true"
        style={{
          opacity: camera.spotOpacity,
          background: `radial-gradient(ellipse 46% 38% at ${camera.spotX.toFixed(1)}% ${camera.spotY.toFixed(1)}%, var(--color-highlight-soft) 0%, transparent 72%)`,
        }}
      />
    </div>
  );
}
