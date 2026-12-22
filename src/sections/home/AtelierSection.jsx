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

  return (
    <section
      id="atelier"
      ref={sectionRef}
      data-page-id="home"
      data-section-id="home-atelier"
      className="atelier-section"
    >
      {/* Top dome arch that morphs immediately into a straight line on arrival */}
      <div className="spec-section__dome-top" aria-hidden="true">
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d={topDomeFillPath} className="spec-section__dome-fill" />
          <path d={topDomeStrokePath} className="spec-section__dome-stroke" />
        </svg>
      </div>
      {/* Kinetic Outlined Marquee (continuous right-to-left glide + scroll boost) */}
      <div className="atelier-marquee" aria-hidden="true">
        <div
          className="atelier-marquee__scroll"
          style={{ transform: `translate3d(${marqueeScrollShift.toFixed(2)}%, 0, 0)` }}
        >
          <div className="atelier-marquee__track">
            <div className="atelier-marquee__group">
              <span className="atelier-marquee__item">COACHBUILT</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">NOT MANUFACTURED</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">COACHBUILT</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">NOT MANUFACTURED</span>
              <span className="atelier-marquee__sep" />
            </div>
            <div className="atelier-marquee__group">
              <span className="atelier-marquee__item">COACHBUILT</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">NOT MANUFACTURED</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">COACHBUILT</span>
              <span className="atelier-marquee__sep" />
              <span className="atelier-marquee__item">NOT MANUFACTURED</span>
              <span className="atelier-marquee__sep" />
            </div>
          </div>
        </div>
      </div>

      <div className="atelier-section__inner">
        <div className="atelier-section__header">
          <span data-editable="home-atelier-eyebrow" className="section-eyebrow">
            THE ATELIER
          </span>
          <h2 className="atelier-section__title">
            <span data-editable="home-atelier-title-main" className="atelier-section__title-main">
              COACHBUILT,
            </span>
            <br />
            <em data-editable="home-atelier-title-accent" className="atelier-section__title-serif">
              not manufactured.
            </em>
          </h2>
        </div>

        {/* Card 1: Aluminium Coachwork with right-sweeping pleated curtain */}
        <article ref={card1Ref} className="atelier-card atelier-card--lead">
          <div className="atelier-card__media">
            <img
              data-editable="home-atelier-card1-image"
              src="/images/atelier-coachwork.webp"
              alt="Hand-beaten aluminium nose of the Marengo Solare GT emerging from beneath a linen dust sheet"
              className="atelier-card__img"
              style={{
                transform: `translate3d(0, ${((0.5 - card1Progress) * 6).toFixed(2)}%, 0) scale(1.06)`,
              }}
            />
          </div>
          <div
            className="atelier-card__pleated-veil atelier-card__pleated-veil--right"
            aria-hidden="true"
            style={{
              transform: `translate3d(${card1CurtainX.toFixed(1)}%, 0, 0) skewX(${card1Sway.toFixed(2)}deg) scaleX(${card1Gather.toFixed(3)})`,
            }}
          />
          <div className="atelier-card__shade" aria-hidden="true" />
          <div className="atelier-card__overlay">
            <strong data-editable="home-atelier-card1-number" className="atelier-card__number">
              1,650
            </strong>
            <span data-editable="home-atelier-card1-label" className="atelier-card__label">
              HOURS OF HAND-BEATEN ALUMINIUM
            </span>
          </div>
        </article>

        {/* Card 2: Hand-Rubbed Lacquer with left-sweeping pleated curtain */}
        <article ref={card2Ref} className="atelier-card atelier-card--lacquer">
          <div className="atelier-card__media">
            <img
              data-editable="home-atelier-card2-image"
              src="/images/atelier-lacquer.webp"
              alt="Rear three-quarter view of the Marengo Solare GT in Blu Notte lacquer"
              className="atelier-card__img"
              style={{
                transform: `translate3d(0, ${((0.5 - card2Progress) * 6).toFixed(2)}%, 0) scale(1.06)`,
              }}
            />
          </div>
          <div
            className="atelier-card__pleated-veil atelier-card__pleated-veil--left"
            aria-hidden="true"
            style={{
              transform: `translate3d(${card2CurtainX.toFixed(1)}%, 0, 0) skewX(${card2Sway.toFixed(2)}deg) scaleX(${card2Gather.toFixed(3)})`,
            }}
          />
          <div className="atelier-card__shade" aria-hidden="true" />
          <div className="atelier-card__overlay atelier-card__overlay--bottom-right">
            <strong data-editable="home-atelier-card2-number" className="atelier-card__number">
              14
            </strong>
            <span data-editable="home-atelier-card2-label" className="atelier-card__label">
              COATS OF BLU NOTTE, RUBBED BACK BY HAND
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}
