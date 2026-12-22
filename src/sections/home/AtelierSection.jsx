import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/scrollProgress.js';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

function getViewportTravelProgress(el, startRatio = 0.8, endRatio = 0.36) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  const startY = vh * startRatio;
  const endY = vh * endRatio;
  const raw = (startY - rect.top) / Math.max(1, startY - endY);
  return Math.max(0, Math.min(1, raw));
}

function getCurtainStyle(progress, direction) {
  const sweep = progress * (100 + progress * 26) * direction;
  const skew = -direction * progress * 22;

  return {
    transform: `translate3d(${sweep.toFixed(3)}%, 0, 0) skewX(${skew.toFixed(3)}deg)`,
    opacity: Math.min(1, (1 - progress) / 0.45),
  };
}

export default function AtelierSection() {
  const sectionRef = useRef(null);
  const card1Ref = useRef(null);
  const card2Ref = useRef(null);

  const [sectionTravel, setSectionTravel] = useState(0);
  const [card1Target, setCard1Target] = useState(0);
  const [card2Target, setCard2Target] = useState(0);
  const [card1Parallax, setCard1Parallax] = useState(0);
  const [card2Parallax, setCard2Parallax] = useState(0);
  const [card1Progress, setCard1Progress] = useState(0);
  const [card2Progress, setCard2Progress] = useState(0);
  const animRef = useRef({ c1: 0, c2: 0, raf: null });
  const activeTopCurve = useDomeCurve(sectionRef, 0.68);

  useEffect(() => {
    const onScroll = () => {
      const vh = window.innerHeight || 900;
      const secEl = sectionRef.current;
      if (secEl) {
        const secRect = secEl.getBoundingClientRect();
        const travel = Math.max(0, Math.min(1, (vh - secRect.top) / (vh + secRect.height)));
        setSectionTravel(travel);
      }

      // Measure stationary containers so the reveal cannot move its own trigger.
      setCard1Target(getViewportTravelProgress(card1Ref.current));
      setCard2Target(getViewportTravelProgress(card2Ref.current));

      // Gentle full-span vertical parallax while scrolling past each card
      setCard1Parallax(getViewportTravelProgress(card1Ref.current, 0.98, 0.05));
      setCard2Parallax(getViewportTravelProgress(card2Ref.current, 0.98, 0.05));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const reduced = prefersReducedMotion();

  // Brief damping follows scroll in either direction without autoplaying the reveal.
  useEffect(() => {
    const anim = animRef.current;
    if (reduced) {
      anim.c1 = card1Target;
      anim.c2 = card2Target;
      return undefined;
    }

    let previousTime = performance.now();
    const step = (time) => {
      const damping = 1 - Math.exp(-Math.min(time - previousTime, 64) / 45);
      previousTime = time;
      const d1 = card1Target - anim.c1;
      const d2 = card2Target - anim.c2;
      if (Math.abs(d1) < 0.001 && Math.abs(d2) < 0.001) {
        anim.c1 = card1Target;
        anim.c2 = card2Target;
        setCard1Progress(card1Target);
        setCard2Progress(card2Target);
        anim.raf = null;
        return;
      }
      anim.c1 += d1 * damping;
      anim.c2 += d2 * damping;
      setCard1Progress(anim.c1);
      setCard2Progress(anim.c2);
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
  }, [card1Target, card2Target, reduced]);

  const marqueeScrollShift = reduced ? 0 : -(sectionTravel * 12);

  // Reference at 20–22s: one full-width sheet sweeps right, then the next sweeps left.
  const shownC1 = reduced ? 1 : card1Progress;
  const shownC2 = reduced ? 1 : card2Progress;
  const img1Scale = reduced ? 1 : 1.07 - shownC1 * 0.03;
  const img2Scale = reduced ? 1 : 1.07 - shownC2 * 0.03;
  const caption1Rise = (1 - shownC1) * 0.6;
  const caption2Rise = (1 - shownC2) * 0.6;
  const caption1Opacity = Math.max(0, Math.min(1, (shownC1 - 0.2) / 0.6));
  const caption2Opacity = Math.max(0, Math.min(1, (shownC2 - 0.2) / 0.6));

  const topArchDip = (109 - activeTopCurve * 101).toFixed(1);
  const topDomeFillPath = `M0,110 C380,${topArchDip} 1060,${topArchDip} 1440,110 L1440,110 L0,110 Z`;
  const topDomeStrokePath = `M0,109 C380,${topArchDip} 1060,${topArchDip} 1440,109`;

  const marqueeGroupClass = 'flex items-center gap-[3.5rem] pr-[3.5rem] whitespace-nowrap';
  const marqueeItemClass =
    "[font-family:'Montserrat',var(--font-display)] text-[clamp(4.2rem,11.2vw,10.2rem)] font-normal leading-[0.96] tracking-[0.06em] marquee-outline-text";
  const marqueeSepClass =
    'inline-block h-[0.65rem] w-[0.65rem] shrink-0 border border-[var(--color-marquee-stroke)]';

  return (
    <section
      id="atelier"
      ref={sectionRef}
      data-page-id="home"
      data-section-id="home-atelier"
      className="relative overflow-x-clip bg-[var(--color-background)] pt-8 pb-[clamp(6rem,11vw,10rem)]"
    >
      {/* Top dome arch that morphs immediately into a straight line on arrival */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[8] h-[clamp(3.2rem,6.2vw,5.8rem)] -translate-y-[99%] overflow-hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="block h-full w-full">
          <path d={topDomeFillPath} className="fill-[var(--color-background)]" />
          <path
            d={topDomeStrokePath}
            fill="none"
            stroke="var(--color-highlight-soft)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* Kinetic Outlined Marquee (continuous right-to-left glide + scroll boost) */}
      <div
        className="pointer-events-none w-full overflow-hidden pt-6 pb-12 will-change-transform"
        aria-hidden="true"
      >
        <div style={{ transform: `translate3d(${marqueeScrollShift.toFixed(2)}%, 0, 0)` }}>
          <div className="atelier-marquee-track flex w-max will-change-transform">
            <div className={marqueeGroupClass}>
              <span className={marqueeItemClass}>COACHBUILT</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>NOT MANUFACTURED</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>COACHBUILT</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>NOT MANUFACTURED</span>
              <span className={marqueeSepClass} />
            </div>
            <div className={marqueeGroupClass}>
              <span className={marqueeItemClass}>COACHBUILT</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>NOT MANUFACTURED</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>COACHBUILT</span>
              <span className={marqueeSepClass} />
              <span className={marqueeItemClass}>NOT MANUFACTURED</span>
              <span className={marqueeSepClass} />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-[min(100%-2.5rem,90rem)]">
        <div className="mb-[clamp(2.5rem,5vw,4rem)] max-w-[36rem]">
          <span
            data-editable="home-atelier-eyebrow"
            className="mb-4 block font-mono text-[0.6875rem] font-medium tracking-[0.24em] text-[var(--color-highlight)] uppercase"
          >
            THE ATELIER
          </span>
          <h2 className="m-0 leading-[1.02] font-light">
            <span
              data-editable="home-atelier-title-main"
              className="font-display text-[clamp(2.1rem,4.4vw,3.6rem)] tracking-[0.05em] text-[var(--color-text)]"
            >
              COACHBUILT,
            </span>
            <br />
            <em
              data-editable="home-atelier-title-accent"
              className="font-serif text-[clamp(2.1rem,4.4vw,3.6rem)] italic text-[var(--color-text)]"
            >
              not manufactured.
            </em>
          </h2>
        </div>

        {/* Aluminium coachwork: the linen sheet pulls off to the right. */}
        <article
          ref={card1Ref}
          className="atelier-card relative isolate mb-[clamp(2rem,5vw,4rem)] aspect-video w-[min(100%,80rem)] overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <div className="absolute inset-0">
            <img
              data-editable="home-atelier-card1-image"
              src="/images/atelier-coachwork.webp"
              alt="Hand-beaten aluminium nose of the Marengo Solare GT emerging from beneath a draped linen dust sheet"
              className="atelier-card__image h-full w-full object-cover will-change-transform"
              style={{
                transform: `translate3d(0, ${reduced ? 0 : ((0.5 - card1Parallax) * 2.5).toFixed(2)}%, 0) scale(${img1Scale.toFixed(4)})`,
              }}
            />
          </div>
          {/* Above the image, scrim and caption; never intercepts image editing. */}
          <div
            className="atelier-curtain atelier-curtain--right"
            aria-hidden="true"
            style={getCurtainStyle(shownC1, 1)}
          />
          <div
            className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(to_top,var(--color-scrim-deep)_0%,transparent_55%)]"
            aria-hidden="true"
          />
          <div
            className="atelier-card__caption pointer-pass-shell relative z-[4] flex h-full items-end gap-6 p-[clamp(2rem,4vw,3.5rem)] will-change-[opacity,transform]"
            style={{
              opacity: caption1Opacity,
              transform: `translate3d(0, ${caption1Rise.toFixed(2)}rem, 0)`,
            }}
          >
            <strong
              data-editable="home-atelier-card1-number"
              className="font-display text-[clamp(3.6rem,7vw,5.8rem)] leading-[0.84] font-light tracking-[-0.015em] text-[var(--color-text)]"
            >
              1,650
            </strong>
            <span
              data-editable="home-atelier-card1-label"
              className="max-w-[15rem] pb-1 font-mono text-[0.7rem] leading-[1.45] tracking-[0.16em] text-[var(--color-text)] opacity-90"
            >
              HOURS OF HAND-BEATEN ALUMINIUM
            </span>
          </div>
        </article>

        {/* Hand-rubbed lacquer: the second sheet pulls off to the left. */}
        <article
          ref={card2Ref}
          className="atelier-card relative isolate mb-0 ml-auto aspect-video w-[min(100%,80rem)] overflow-hidden rounded-[0.35rem] border border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <div className="absolute inset-0">
            <img
              data-editable="home-atelier-card2-image"
              src="/images/atelier-lacquer.webp"
              alt="Rear three-quarter view of the Marengo Solare GT in Blu Notte lacquer with ivory linen billowing overhead"
              className="atelier-card__image h-full w-full object-cover will-change-transform"
              style={{
                transform: `translate3d(0, ${reduced ? 0 : ((0.5 - card2Parallax) * 2.5).toFixed(2)}%, 0) scale(${img2Scale.toFixed(4)})`,
              }}
            />
          </div>
          <div
            className="atelier-curtain atelier-curtain--left"
            aria-hidden="true"
            style={getCurtainStyle(shownC2, -1)}
          />
          <div
            className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(to_top,var(--color-scrim-deep)_0%,transparent_55%)]"
            aria-hidden="true"
          />
          <div
            className="atelier-card__caption pointer-pass-shell relative z-[4] flex h-full items-end justify-end gap-6 p-[clamp(2rem,4vw,3.5rem)] will-change-[opacity,transform]"
            style={{
              opacity: caption2Opacity,
              transform: `translate3d(0, ${caption2Rise.toFixed(2)}rem, 0)`,
            }}
          >
            <strong
              data-editable="home-atelier-card2-number"
              className="font-display text-[clamp(3.6rem,7vw,5.8rem)] leading-[0.84] font-light tracking-[-0.015em] text-[var(--color-text)]"
            >
              14
            </strong>
            <span
              data-editable="home-atelier-card2-label"
              className="max-w-[15rem] pb-1 font-mono text-[0.7rem] leading-[1.45] tracking-[0.16em] text-[var(--color-text)] opacity-90"
            >
              COATS OF BLU NOTTE, RUBBED BACK BY HAND
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}
