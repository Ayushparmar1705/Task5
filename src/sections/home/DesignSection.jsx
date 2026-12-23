import { useEffect, useRef, useState } from 'react';
import { getStickySectionProgress, prefersReducedMotion } from '../../utils/scrollProgress.js';

const STEP_POSES = [
  { origin: '30% 68%', tx: 8, ty: -14, scale: 2.05, dotX: 41.7, dotY: 59.3 },
  { origin: '42% 76%', tx: -4, ty: -18, scale: 2.15, dotX: 39.9, dotY: 61.7 },
  { origin: '54% 46%', tx: -18, ty: 4, scale: 2.18, dotX: 40.4, dotY: 51.1 },
  { origin: '50% 64%', tx: -14, ty: -8, scale: 2.22, dotX: 39.1, dotY: 57.1 },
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
      className="relative min-h-[220vh] bg-[var(--color-surface)] md:min-h-[300vh]"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <img
            data-editable="home-design-backdrop-image"
            src="/images/design-angle.webp"
            alt="Marengo Solare GT 1964 elevated left-side three-quarter view inside the travertine gallery"
            className="h-full w-full object-cover transition-transform duration-[820ms] ease-[var(--ease-luxury)] will-change-transform"
            style={{
              transformOrigin: pose.origin,
              transform: `translate3d(${currentTx.toFixed(2)}%, ${currentTy.toFixed(2)}%, 0) scale(${currentScale.toFixed(4)})`,
            }}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-0 z-[2] bg-[linear-gradient(90deg,var(--color-scrim-deep)_0%,var(--color-scrim-soft)_50%,var(--color-scrim-solid)_100%)]"
          aria-hidden="true"
        />

        {/* Diagonal callout line & crosshair reticle SVG */}
        <svg
          className="pointer-events-none absolute inset-0 z-[3] hidden h-full w-full md:block"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: reticleOpacity }}
        >
          <line
            x1={shownDot.x}
            y1={shownDot.y}
            x2="63.5"
            y2="19.5"
            stroke="var(--color-highlight)"
            strokeWidth="0.14"
          />
        </svg>

        <div
          className="pointer-events-none absolute z-[4] hidden -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 md:block"
          aria-hidden="true"
          style={{
            left: `${shownDot.x.toFixed(2)}%`,
            top: `${shownDot.y.toFixed(2)}%`,
            opacity: reticleOpacity,
          }}
        >
          <span className="block h-9 w-9 rounded-full border border-[var(--color-highlight)] bg-[var(--color-scrim-mid)]" />
          <span className="absolute top-1/2 left-1/2 h-px w-[3.4rem] -translate-x-1/2 -translate-y-1/2 bg-[var(--color-highlight)] opacity-70" />
          <span className="absolute top-1/2 left-1/2 h-[3.4rem] w-px -translate-x-1/2 -translate-y-1/2 bg-[var(--color-highlight)] opacity-70" />
          <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-text)]" />
        </div>

        <div className="pointer-pass-shell relative z-[6] mx-auto grid h-full w-[calc(100%-clamp(2.5rem,8.125vw,10rem))] grid-cols-1 grid-rows-[auto_1fr_auto] items-start gap-x-8 gap-y-6 pt-[calc(var(--header-height)+1.5rem)] pb-[clamp(2.2rem,4.5vh,3.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,min(33rem,31vw))] lg:grid-rows-[1fr_auto]">
          <div className="min-w-0 lg:pt-6">
            <span
              data-editable="home-design-eyebrow"
              className="mb-3 block font-mono text-xs leading-[18px] font-normal tracking-[0.12em] text-[var(--color-highlight)] uppercase"
            >
              DESIGN
            </span>
            <h2
              data-editable="home-design-title"
              className="design-heading"
            >
              <span className="block">EVERY LINE</span>{' '}
              <span className="block">DRAWN ONCE.</span>
            </h2>
          </div>

          <div
            className="w-full max-w-[24rem] justify-self-start self-end lg:max-w-none lg:justify-self-end lg:self-start"
            style={{ opacity: detailOpacity }}
          >
            <div className="mb-3 flex items-baseline gap-2.5">
              <div
                className="text-stroke-counter font-display text-[clamp(2.8rem,4.6vw,4rem)] leading-none font-light"
                aria-live="polite"
              >
                <span className={activeIndex === 0 ? 'block' : 'hidden'}>
                  <span data-editable="home-design-step1-num">01</span>
                </span>
                <span className={activeIndex === 1 ? 'block' : 'hidden'}>
                  <span data-editable="home-design-step2-num">02</span>
                </span>
                <span className={activeIndex === 2 ? 'block' : 'hidden'}>
                  <span data-editable="home-design-step3-num">03</span>
                </span>
                <span className={activeIndex === 3 ? 'block' : 'hidden'}>
                  <span data-editable="home-design-step4-num">04</span>
                </span>
              </div>
              <span
                data-editable="home-design-counter-total"
                className="font-mono text-xs tracking-[0.18em] text-[var(--color-muted)]"
              >
                / 04
              </span>
            </div>

            <div className="relative min-h-[20rem]">
              <article
                className={`transition-[opacity,transform,visibility] duration-[480ms] ease-[var(--ease-luxury)] ${
                  activeIndex === 0
                    ? 'relative visible translate-y-0 opacity-100'
                    : 'invisible absolute inset-0 translate-y-3 opacity-0'
                }`}
                aria-hidden={activeIndex !== 0}
              >
                <div className="design-inset-interactive mb-5 aspect-[3/2] max-h-[42vh] w-full overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-background)] shadow-[var(--shadow-card)]">
                  <img
                    data-editable="home-design-detail1-image"
                    src="/images/detail-headlamps.webp"
                    alt="Close-up of the Marengo Solare GT hand-blown crystal headlamps"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3
                  data-editable="home-design-detail1-title"
                  className="m-0 mb-2.5 max-w-[14rem] font-display text-[clamp(1.45rem,2.1vw,1.9rem)] leading-[1.24] font-normal tracking-[0.04em] text-[var(--color-text)]"
                >
                  CRYSTAL HEADLAMPS
                </h3>
                <p
                  data-editable="home-design-detail1-desc"
                  className="m-0 max-w-[24rem] font-body text-[0.94rem] leading-[1.58] font-normal text-[var(--color-text)] opacity-88"
                >
                  Hand-blown glass over polished reflector bowls. They warm up slowly, like a valve
                  amplifier.
                </p>
              </article>

              <article
                className={`transition-[opacity,transform,visibility] duration-[480ms] ease-[var(--ease-luxury)] ${
                  activeIndex === 1
                    ? 'relative visible translate-y-0 opacity-100'
                    : 'invisible absolute inset-0 translate-y-3 opacity-0'
                }`}
                aria-hidden={activeIndex !== 1}
              >
                <div className="design-inset-interactive mb-5 aspect-[3/2] max-h-[42vh] w-full overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-background)] shadow-[var(--shadow-card)]">
                  <img
                    data-editable="home-design-detail2-image"
                    src="/images/detail-wheels.webp"
                    alt="Close-up of the 72-spoke chrome wire wheel and knock-off spinner hub"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3
                  data-editable="home-design-detail2-title"
                  className="m-0 mb-2.5 max-w-[14rem] font-display text-[clamp(1.45rem,2.1vw,1.9rem)] leading-[1.24] font-normal tracking-[0.04em] text-[var(--color-text)]"
                >
                  72-SPOKE WIRE WHEELS
                </h3>
                <p
                  data-editable="home-design-detail2-desc"
                  className="m-0 max-w-[24rem] font-body text-[0.94rem] leading-[1.58] font-normal text-[var(--color-text)] opacity-88"
                >
                  Laced and trued by one craftsman. Centre-lock knock-offs, chromed three times.
                </p>
              </article>

              <article
                className={`transition-[opacity,transform,visibility] duration-[480ms] ease-[var(--ease-luxury)] ${
                  activeIndex === 2
                    ? 'relative visible translate-y-0 opacity-100'
                    : 'invisible absolute inset-0 translate-y-3 opacity-0'
                }`}
                aria-hidden={activeIndex !== 2}
              >
                <div className="design-inset-interactive mb-5 aspect-[3/2] max-h-[42vh] w-full overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-background)] shadow-[var(--shadow-card)]">
                  <img
                    data-editable="home-design-detail3-image"
                    src="/images/detail-cabin.webp"
                    alt="Close-up of the saddle-tan leather cabin and wood-rimmed steering wheel"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3
                  data-editable="home-design-detail3-title"
                  className="m-0 mb-2.5 max-w-[14rem] font-display text-[clamp(1.45rem,2.1vw,1.9rem)] leading-[1.24] font-normal tracking-[0.04em] text-[var(--color-text)]"
                >
                  QUILTED CABIN
                </h3>
                <p
                  data-editable="home-design-detail3-desc"
                  className="m-0 max-w-[24rem] font-body text-[0.94rem] leading-[1.58] font-normal text-[var(--color-text)] opacity-88"
                >
                  Saddle Connolly-style hide, walnut and a wood-rim wheel. The clock is wound by
                  hand.
                </p>
              </article>

              <article
                className={`transition-[opacity,transform,visibility] duration-[480ms] ease-[var(--ease-luxury)] ${
                  activeIndex === 3
                    ? 'relative visible translate-y-0 opacity-100'
                    : 'invisible absolute inset-0 translate-y-3 opacity-0'
                }`}
                aria-hidden={activeIndex !== 3}
              >
                <div className="design-inset-interactive mb-5 aspect-[3/2] max-h-[42vh] w-full overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-background)] shadow-[var(--shadow-card)]">
                  <img
                    data-editable="home-design-detail4-image"
                    src="/images/detail-vents.webp"
                    alt="Close-up of the three-strake chrome fender wing vents"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3
                  data-editable="home-design-detail4-title"
                  className="m-0 mb-2.5 max-w-[14rem] font-display text-[clamp(1.45rem,2.1vw,1.9rem)] leading-[1.24] font-normal tracking-[0.04em] text-[var(--color-text)]"
                >
                  WING VENTS
                </h3>
                <p
                  data-editable="home-design-detail4-desc"
                  className="m-0 max-w-[24rem] font-body text-[0.94rem] leading-[1.58] font-normal text-[var(--color-text)] opacity-88"
                >
                  Three chrome strakes that let the V12 breathe — and catch every light in the room.
                </p>
              </article>
            </div>
          </div>

          <div
            className="col-span-full flex items-center gap-5.5"
            role="tablist"
            aria-label="Design feature details"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 0}
              className={`design-tab-btn relative min-w-[4.5rem] cursor-pointer border-0 border-t border-[var(--color-border)] bg-transparent px-0 pt-2.5 pb-0 text-left font-mono text-[0.72rem] tracking-[0.16em] transition-colors duration-200 ${
                activeIndex === 0
                  ? 'is-active text-[var(--color-text)]'
                  : 'text-[var(--color-muted)]'
              }`}
              onClick={() => handleSelectStep(0)}
            >
              <span data-editable="home-design-tab1-label">01</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 1}
              className={`design-tab-btn relative min-w-[4.5rem] cursor-pointer border-0 border-t border-[var(--color-border)] bg-transparent px-0 pt-2.5 pb-0 text-left font-mono text-[0.72rem] tracking-[0.16em] transition-colors duration-200 ${
                activeIndex === 1
                  ? 'is-active text-[var(--color-text)]'
                  : 'text-[var(--color-muted)]'
              }`}
              onClick={() => handleSelectStep(1)}
            >
              <span data-editable="home-design-tab2-label">02</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 2}
              className={`design-tab-btn relative min-w-[4.5rem] cursor-pointer border-0 border-t border-[var(--color-border)] bg-transparent px-0 pt-2.5 pb-0 text-left font-mono text-[0.72rem] tracking-[0.16em] transition-colors duration-200 ${
                activeIndex === 2
                  ? 'is-active text-[var(--color-text)]'
                  : 'text-[var(--color-muted)]'
              }`}
              onClick={() => handleSelectStep(2)}
            >
              <span data-editable="home-design-tab3-label">03</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeIndex === 3}
              className={`design-tab-btn relative min-w-[4.5rem] cursor-pointer border-0 border-t border-[var(--color-border)] bg-transparent px-0 pt-2.5 pb-0 text-left font-mono text-[0.72rem] tracking-[0.16em] transition-colors duration-200 ${
                activeIndex === 3
                  ? 'is-active text-[var(--color-text)]'
                  : 'text-[var(--color-muted)]'
              }`}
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
