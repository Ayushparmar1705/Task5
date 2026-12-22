import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/scrollProgress.js';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

function getViewportTravelProgress(el, startRatio = 0.92, endRatio = 0.25) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  const startY = vh * startRatio;
  const endY = vh * endRatio;
  const raw = (startY - rect.top) / Math.max(1, startY - endY);
  return Math.max(0, Math.min(1, raw));
}

export default function AtelierSection() {
  const sectionRef = useRef(null);
  const card1Ref = useRef(null);
  const card2Ref = useRef(null);

  const [sectionTravel, setSectionTravel] = useState(0);
  const [card1Target, setCard1Target] = useState(0);
  const [card2Target, setCard2Target] = useState(0);
  const [card1Progress, setCard1Progress] = useState(0);
  const [card2Progress, setCard2Progress] = useState(0);
  const curtainAnimRef = useRef({ c1: 0, c2: 0, raf: null });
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

      setCard1Target(getViewportTravelProgress(card1Ref.current, 0.9, 0.24));
      setCard2Target(getViewportTravelProgress(card2Ref.current, 0.9, 0.24));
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

  // Smooth spring damping on both pleated linen curtains for natural fabric glide & gather
  useEffect(() => {
    const anim = curtainAnimRef.current;
    if (reduced) {
      anim.c1 = card1Target;
      anim.c2 = card2Target;
      return undefined;
    }

    const step = () => {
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
      anim.c1 += d1 * 0.14;
      anim.c2 += d2 * 0.14;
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

  // Smooth cloth curtain draw with subtle pleat gather & natural trailing sway
  const shownC1 = reduced ? card1Target : card1Progress;
  const shownC2 = reduced ? card2Target : card2Progress;
  const eased1 = reduced ? 1 : 1 - Math.pow(1 - shownC1, 2.2);
  const eased2 = reduced ? 1 : 1 - Math.pow(1 - shownC2, 2.2);
  const card1CurtainX = eased1 * 108;
  const card2CurtainX = -(eased2 * 108);
  const card1Sway = reduced ? 0 : Math.sin(eased1 * Math.PI) * 2.4;
  const card2Sway = reduced ? 0 : -(Math.sin(eased2 * Math.PI) * 2.4);
  const card1Gather = 1 - eased1 * 0.12;
  const card2Gather = 1 - eased2 * 0.12;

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
      className="relative bg-[var(--color-background)] pt-8 pb-[clamp(6rem,11vw,10rem)]"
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
        <div
          style={{ transform: `translate3d(${marqueeScrollShift.toFixed(2)}%, 0, 0)` }}
        >
          <div className="atelier-marquee-track">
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

      <div className="mx-auto w-[min(100%-3rem,86rem)]">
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

        {/* Card 1: Aluminium Coachwork with right-sweeping pleated curtain */}
        <article
          ref={card1Ref}
          className="relative mb-[clamp(2rem,5vw,4rem)] aspect-video w-[min(100%,66rem)] overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <div className="absolute inset-0">
            <img
              data-editable="home-atelier-card1-image"
              src="/images/atelier-coachwork.webp"
              alt="Hand-beaten aluminium nose of the Marengo Solare GT emerging from beneath a linen dust sheet"
              className="h-full w-full object-cover will-change-transform"
              style={{
                transform: `translate3d(0, ${((0.5 - card1Progress) * 6).toFixed(2)}%, 0) scale(1.06)`,
              }}
            />
          </div>
          <div
            className="pleated-linen-bg pointer-events-none absolute inset-0 z-[2] shadow-[-1.5rem_0_3rem_var(--color-shadow-ink)] will-change-transform"
            aria-hidden="true"
            style={{
              transform: `translate3d(${card1CurtainX.toFixed(1)}%, 0, 0) skewX(${card1Sway.toFixed(2)}deg) scaleX(${card1Gather.toFixed(3)})`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(to_top,var(--color-scrim-deep)_0%,transparent_55%)]"
            aria-hidden="true"
          />
          <div className="pointer-pass-shell relative z-[4] flex h-full items-end gap-[1.15rem] p-[clamp(1.5rem,3vw,2.75rem)]">
            <strong
              data-editable="home-atelier-card1-number"
              className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.9] font-light text-[var(--color-text)]"
            >
              1,650
            </strong>
            <span
              data-editable="home-atelier-card1-label"
              className="max-w-[14rem] font-mono text-[0.68rem] leading-[1.45] tracking-[0.16em] text-[var(--color-text)] opacity-90"
            >
              HOURS OF HAND-BEATEN ALUMINIUM
            </span>
          </div>
        </article>

        {/* Card 2: Hand-Rubbed Lacquer with left-sweeping pleated curtain */}
        <article
          ref={card2Ref}
          className="relative mb-0 ml-auto aspect-video w-[min(100%,66rem)] overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <div className="absolute inset-0">
            <img
              data-editable="home-atelier-card2-image"
              src="/images/atelier-lacquer.webp"
              alt="Rear three-quarter view of the Marengo Solare GT in Blu Notte lacquer"
              className="h-full w-full object-cover will-change-transform"
              style={{
                transform: `translate3d(0, ${((0.5 - card2Progress) * 6).toFixed(2)}%, 0) scale(1.06)`,
              }}
            />
          </div>
          <div
            className="pleated-linen-bg pointer-events-none absolute inset-0 z-[2] shadow-[1.5rem_0_3rem_var(--color-shadow-ink)] will-change-transform"
            aria-hidden="true"
            style={{
              transform: `translate3d(${card2CurtainX.toFixed(1)}%, 0, 0) skewX(${card2Sway.toFixed(2)}deg) scaleX(${card2Gather.toFixed(3)})`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(to_top,var(--color-scrim-deep)_0%,transparent_55%)]"
            aria-hidden="true"
          />
          <div className="pointer-pass-shell relative z-[4] flex h-full items-end justify-end gap-[1.15rem] p-[clamp(1.5rem,3vw,2.75rem)]">
            <strong
              data-editable="home-atelier-card2-number"
              className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.9] font-light text-[var(--color-text)]"
            >
              14
            </strong>
            <span
              data-editable="home-atelier-card2-label"
              className="max-w-[14rem] font-mono text-[0.68rem] leading-[1.45] tracking-[0.16em] text-[var(--color-text)] opacity-90"
            >
              COATS OF BLU NOTTE, RUBBED BACK BY HAND
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}
