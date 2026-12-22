import { useEffect, useRef, useState } from 'react';
import { getStickySectionProgress, prefersReducedMotion } from '../../utils/scrollProgress.js';

const STEP_POSES = [
  { origin: '64% 58%', tx: -14, ty: -2, scale: 1.52, dotX: 44, dotY: 57 },
  { origin: '54% 70%', tx: -8, ty: -8, scale: 1.58, dotX: 40, dotY: 66 },
  { origin: '48% 42%', tx: -4, ty: 4, scale: 1.62, dotX: 38, dotY: 43 },
  { origin: '45% 56%', tx: -2, ty: -2, scale: 1.66, dotX: 37, dotY: 55 },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export default function DesignSection() {
  const trackRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualLock, setManualLock] = useState(false);

  const pose = STEP_POSES[activeIndex];
  const [animatedDot, setAnimatedDot] = useState({ x: STEP_POSES[0].dotX, y: STEP_POSES[0].dotY });
  const dotAnimRef = useRef({ x: STEP_POSES[0].dotX, y: STEP_POSES[0].dotY, raf: null });

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const anim = dotAnimRef.current;
    if (reduced) {
      anim.x = pose.dotX;
      anim.y = pose.dotY;
      return undefined;
    }

    const step = () => {
      const dx = pose.dotX - anim.x;
      const dy = pose.dotY - anim.y;
      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
        anim.x = pose.dotX;
        anim.y = pose.dotY;
        setAnimatedDot({ x: pose.dotX, y: pose.dotY });
        anim.raf = null;
        return;
      }
      anim.x += dx * 0.14;
      anim.y += dy * 0.14;
      setAnimatedDot({ x: anim.x, y: anim.y });
      anim.raf = window.requestAnimationFrame(step);
    };

    if (!anim.raf) {
      anim.raf = window.requestAnimationFrame(step);
    }
    return () => {
      if (anim.raf) {
        window.cancelAnimationFrame(anim.raf);
        anim.raf = null;
      }
    };
  }, [pose.dotX, pose.dotY]);

  const shownDot = prefersReducedMotion() ? { x: pose.dotX, y: pose.dotY } : animatedDot;

  useEffect(() => {
    const onScroll = () => {
      const p = getStickySectionProgress(trackRef.current);
      setScrollProgress(p);
      if (manualLock) return;
      const next = Math.min(3, Math.floor(p * 4));
      setActiveIndex(next);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [manualLock]);

  const handleSelectStep = (idx) => {
    setManualLock(true);
    setActiveIndex(idx);
    const track = trackRef.current;
    if (track) {
      const span = Math.max(1, track.offsetHeight - window.innerHeight);
      const stepCenter = (idx + 0.35) / 4;
      window.scrollTo({
        top: track.offsetTop + stepCenter * span,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
    window.setTimeout(() => setManualLock(false), 950);
  };

  // Start in full normal zoomed-in state on arrival (p = 0); gently pull out only at exit tail (p > 0.88)
  const exitZoom = manualLock ? 1 : Math.max(0, Math.min(1, (1 - scrollProgress) / 0.12));

  const currentScale = lerp(1, pose.scale, exitZoom);
  const currentTx = lerp(0, pose.tx, exitZoom);
  const currentTy = lerp(0, pose.ty, exitZoom);

  const detailOpacity = 1;
  const reticleOpacity = manualLock ? 1 : Math.max(0, Math.min(1, (exitZoom - 0.25) / 0.35));

  return (
    <section
      id="design"
      ref={trackRef}
      data-page-id="home"
      data-section-id="home-design"
      className="design-section"
    >
      <div className="design-section__sticky">
        <div className="design-section__backdrop-wrap">
          <img
            data-editable="home-design-backdrop-image"
            src="/images/hero-unveiled-04.webp"
            alt="Marengo Solare GT 1964 front-right three-quarter view beneath gallery skylight"
            className="design-section__backdrop-img"
            style={{
              transformOrigin: pose.origin,
              transform: `translate3d(${currentTx.toFixed(2)}%, ${currentTy.toFixed(2)}%, 0) scale(${currentScale.toFixed(4)})`,
            }}
          />
        </div>

        <div className="design-section__shade" aria-hidden="true" />

        {/* Diagonal callout line & crosshair reticle SVG */}
        <svg
          className="design-section__callout-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: reticleOpacity }}
        >
          <line
            x1={shownDot.x}
            y1={shownDot.y}
            x2="65.5"
            y2="20"
            className="design-section__callout-line"
          />
        </svg>

        <div
          className="design-section__reticle"
          aria-hidden="true"
          style={{
            left: `${shownDot.x.toFixed(2)}%`,
            top: `${shownDot.y.toFixed(2)}%`,
            opacity: reticleOpacity,
          }}
        >
          <span className="design-section__reticle-ring" />
          <span className="design-section__reticle-cross-h" />
          <span className="design-section__reticle-cross-v" />
          <span className="design-section__reticle-core" />
        </div>

        <div className="design-section__content">
          <div className="design-section__header">
            <span data-editable="home-design-eyebrow" className="section-eyebrow">
              DESIGN
            </span>
            <h2 data-editable="home-design-title" className="design-section__title">
              EVERY LINE DRAWN ONCE.
            </h2>
          </div>

          <div className="design-section__detail-column" style={{ opacity: detailOpacity }}>
            <div className="design-section__counter-row">
              <div className="design-section__counter-num" aria-live="polite">
                <span className={activeIndex === 0 ? 'is-active' : 'is-hidden'}>
                  <span data-editable="home-design-step1-num">01</span>
                </span>
                <span className={activeIndex === 1 ? 'is-active' : 'is-hidden'}>
                  <span data-editable="home-design-step2-num">02</span>
                </span>
                <span className={activeIndex === 2 ? 'is-active' : 'is-hidden'}>
                  <span data-editable="home-design-step3-num">03</span>
                </span>
                <span className={activeIndex === 3 ? 'is-active' : 'is-hidden'}>
                  <span data-editable="home-design-step4-num">04</span>
                </span>
              </div>
              <span data-editable="home-design-counter-total" className="design-section__counter-total">
                / 04
              </span>
            </div>

            <div className="design-section__panels">
              <article
                className={`design-section__panel${activeIndex === 0 ? ' is-active' : ''}`}
                aria-hidden={activeIndex !== 0}
              >
                <div className="design-section__inset-frame">
                  <img
                    data-editable="home-design-detail1-image"
                    src="/images/detail-headlamps.webp"
                    alt="Close-up of the Marengo Solare GT hand-blown crystal headlamps"
                    className="design-section__inset-img"
                  />
                </div>
                <h3 data-editable="home-design-detail1-title" className="design-section__panel-title">
                  CRYSTAL HEADLAMPS
                </h3>
                <p data-editable="home-design-detail1-desc" className="design-section__panel-desc">
                  Hand-blown glass over polished reflector bowls. They warm up slowly, like a valve
                  amplifier.
                </p>
              </article>

              <article
                className={`design-section__panel${activeIndex === 1 ? ' is-active' : ''}`}
                aria-hidden={activeIndex !== 1}
              >
                <div className="design-section__inset-frame">
                  <img
                    data-editable="home-design-detail2-image"
                    src="/images/detail-wheels.webp"
                    alt="Close-up of the 72-spoke chrome wire wheel and knock-off spinner hub"
                    className="design-section__inset-img"
                  />
                </div>
                <h3 data-editable="home-design-detail2-title" className="design-section__panel-title">
                  72-SPOKE WIRE WHEELS
                </h3>
                <p data-editable="home-design-detail2-desc" className="design-section__panel-desc">
                  Laced and trued by one craftsman. Centre-lock knock-offs, chromed three times.
                </p>
              </article>

              <article
                className={`design-section__panel${activeIndex === 2 ? ' is-active' : ''}`}
                aria-hidden={activeIndex !== 2}
              >
                <div className="design-section__inset-frame">
                  <img
                    data-editable="home-design-detail3-image"
                    src="/images/detail-cabin.webp"
                    alt="Close-up of the saddle-tan leather cabin and wood-rimmed steering wheel"
                    className="design-section__inset-img"
                  />
                </div>
                <h3 data-editable="home-design-detail3-title" className="design-section__panel-title">
                  QUILTED CABIN
                </h3>
                <p data-editable="home-design-detail3-desc" className="design-section__panel-desc">
                  Saddle Connolly-style hide, walnut and a wood-rim wheel. The clock is wound by
                  hand.
                </p>
              </article>

              <article
                className={`design-section__panel${activeIndex === 3 ? ' is-active' : ''}`}
                aria-hidden={activeIndex !== 3}
              >
                <div className="design-section__inset-frame">
                  <img
                    data-editable="home-design-detail4-image"
                    src="/images/detail-vents.webp"
                    alt="Close-up of the three-strake chrome fender wing vents"
                    className="design-section__inset-img"
                  />
                </div>
                <h3 data-editable="home-design-detail4-title" className="design-section__panel-title">
                  WING VENTS
                </h3>
                <p data-editable="home-design-detail4-desc" className="design-section__panel-desc">
                  Three chrome strakes that let the V12 breathe — and catch every light in the room.
                </p>
              </article>
            </div>
          </div>

          <div className="design-section__tabs" role="tablist" aria-label="Design feature details">
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 0}
              className={`design-section__tab${activeIndex === 0 ? ' is-active' : ''}`}
              onClick={() => handleSelectStep(0)}
            >
              <span data-editable="home-design-tab1-label">01</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 1}
              className={`design-section__tab${activeIndex === 1 ? ' is-active' : ''}`}
              onClick={() => handleSelectStep(1)}
            >
              <span data-editable="home-design-tab2-label">02</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 2}
              className={`design-section__tab${activeIndex === 2 ? ' is-active' : ''}`}
              onClick={() => handleSelectStep(2)}
            >
              <span data-editable="home-design-tab3-label">03</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 3}
              className={`design-section__tab${activeIndex === 3 ? ' is-active' : ''}`}
              onClick={() => handleSelectStep(3)}
            >
              <span data-editable="home-design-tab4-label">04</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
