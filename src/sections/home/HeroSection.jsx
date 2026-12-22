import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatReelTimecode,
  getStickySectionProgress,
  prefersReducedMotion,
} from '../../utils/scrollProgress.js';

function getArcPoint(progress) {
  // Curved Bezier arc bowing to the right side over the car
  const t = Math.max(0, Math.min(1, progress));
  const p0 = { x: 54, y: 24 };
  const p1 = { x: 76, y: 46 };
  const p2 = { x: 64, y: 80 };
  const oneMinusT = 1 - t;
  const x = oneMinusT * oneMinusT * p0.x + 2 * oneMinusT * t * p1.x + t * t * p2.x;
  const y = oneMinusT * oneMinusT * p0.y + 2 * oneMinusT * t * p1.y + t * t * p2.y;
  return { x, y };
}

export default function HeroSection() {
  const [targetProgress, setTargetProgress] = useState(0);
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [velocityRate, setVelocityRate] = useState(0);
  const [shareState, setShareState] = useState('idle'); // 'idle' | 'shared' | 'copied' | 'ready'

  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startProgress: 0,
    lastProgress: 0,
    lastTime: 0,
  });
  const lastScrollProgressRef = useRef(0);
  const lastScrollTimeRef = useRef(0);
  const targetRef = useRef(0);
  const displayRef = useRef(0);
  const rafRef = useRef(null);
  const autoPlayRef = useRef(null);

  const reducedMotion = prefersReducedMotion();
  const displayProgress = reducedMotion ? targetProgress : animatedProgress;

  const getScrollSpan = useCallback(() => {
    const track = trackRef.current;
    if (!track) return window.innerHeight * 1.5;
    return Math.max(1, track.offsetHeight - window.innerHeight);
  }, []);

  const syncPageScrollToProgress = useCallback(
    (progress) => {
      const track = trackRef.current;
      if (!track) return;
      const trackTop = track.offsetTop || 0;
      const targetTop = trackTop + progress * getScrollSpan();
      window.dispatchEvent(new CustomEvent('marengo:scroll-sync', { detail: { top: targetTop } }));
    },
    [getScrollSpan]
  );

  // Smooth spring-damped interpolation for silky natural cloth motion
  useEffect(() => {
    targetRef.current = targetProgress;
    if (reducedMotion) return undefined;

    const step = () => {
      const diff = targetRef.current - displayRef.current;
      if (Math.abs(diff) < 0.0006) {
        displayRef.current = targetRef.current;
        setAnimatedProgress(targetRef.current);
        rafRef.current = null;
        return;
      }
      displayRef.current += diff * 0.12;
      setAnimatedProgress(displayRef.current);
      rafRef.current = window.requestAnimationFrame(step);
    };

    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(step);
    }

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetProgress, reducedMotion]);

  const stopAutoPlay = useCallback(() => {
    if (autoPlayRef.current) {
      window.cancelAnimationFrame(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }, []);

  // Scroll-driven car unveiling & cover peel (unified with drag scroll position)
  useEffect(() => {
    let settleTimer = null;
    const onScroll = () => {
      if (dragStateRef.current.active || autoPlayRef.current) return;
      const p = getStickySectionProgress(trackRef.current);
      const prev = lastScrollProgressRef.current;
      if (Math.abs(p - prev) < 0.0005) return;

      const now = performance.now();
      const dt = Math.max(16, now - (lastScrollTimeRef.current || now));
      const rate = ((p - prev) / dt) * 1400;

      lastScrollProgressRef.current = p;
      lastScrollTimeRef.current = now;
      setHasInteracted(true);
      setVelocityRate(Math.abs(rate) > 0.05 ? rate : 0);
      setTargetProgress(p);

      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => setVelocityRate(0), 160);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => () => stopAutoPlay(), [stopAutoPlay]);

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const interactiveAncestor = event.target.closest('a, button:not(.hero__drag-handle)');
    if (interactiveAncestor) return;

    stopAutoPlay();
    setHasInteracted(true);
    setIsDragging(true);

    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      startProgress: targetRef.current,
      lastProgress: targetRef.current,
      lastTime: performance.now(),
    };

    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragStateRef.current.active) return;
    const width = stageRef.current?.clientWidth || window.innerWidth || 1200;
    const deltaX = event.clientX - dragStateRef.current.startX;
    const deltaY = event.clientY - dragStateRef.current.startY;
    const distance = deltaX + deltaY * 0.45;
    const travelPx = Math.max(320, width * 0.45);
    const next = Math.max(0, Math.min(1, dragStateRef.current.startProgress + distance / travelPx));

    const now = performance.now();
    const dt = Math.max(16, now - dragStateRef.current.lastTime);
    const dp = next - dragStateRef.current.lastProgress;
    const rate = (dp / dt) * 1400;
    setVelocityRate(Math.abs(rate) > 0.05 ? rate : 0);

    dragStateRef.current.lastProgress = next;
    dragStateRef.current.lastTime = now;
    lastScrollProgressRef.current = next;
    setTargetProgress(next);
    syncPageScrollToProgress(next);
  };

  const endDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    setVelocityRate(0);
  };

  const triggerGuidedUnveil = () => {
    stopAutoPlay();
    setHasInteracted(true);
    const start = targetRef.current;
    const goal = start > 0.85 ? 0 : 1;

    if (prefersReducedMotion()) {
      lastScrollProgressRef.current = goal;
      setTargetProgress(goal);
      syncPageScrollToProgress(goal);
      return;
    }

    const duration = 2000;
    const t0 = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const value = start + (goal - start) * eased;
      setVelocityRate(goal > start ? 1.4 : -1.4);
      lastScrollProgressRef.current = value;
      setTargetProgress(value);
      syncPageScrollToProgress(value);
      if (elapsed < 1) {
        autoPlayRef.current = window.requestAnimationFrame(tick);
      } else {
        setVelocityRate(0);
        autoPlayRef.current = null;
      }
    };
    autoPlayRef.current = window.requestAnimationFrame(tick);
  };

  const handleSliderKeyDown = (event) => {
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      next = Math.min(1, targetRef.current + 0.08);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      next = Math.max(0, targetRef.current - 0.08);
    } else if (event.key === 'Home') {
      event.preventDefault();
      next = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      next = 1;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerGuidedUnveil();
      return;
    }

    if (next !== null) {
      stopAutoPlay();
      setHasInteracted(true);
      lastScrollProgressRef.current = next;
      setTargetProgress(next);
      syncPageScrollToProgress(next);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'MARENGO — Solare GT (1964)',
          text: 'Discover the 1964 Marengo Solare GT coachbuilt grand tourer.',
          url: shareUrl,
        });
        setShareState('shared');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareState('copied');
      } else {
        setShareState('ready');
      }
    } catch {
      setShareState('ready');
    }
    window.setTimeout(() => setShareState('idle'), 2600);
  };

  // Visual state math derived smoothly from displayProgress (0..1)
  const introFade = Math.max(0, 1 - displayProgress / 0.16);
  const introBlur = Math.min(18, displayProgress * 110);

  const actOneOpacity =
    displayProgress > 0.06 && displayProgress < 0.38
      ? Math.min(1, (displayProgress - 0.06) / 0.1, (0.38 - displayProgress) / 0.1)
      : 0;
  const actTwoOpacity =
    displayProgress >= 0.34 && displayProgress < 0.68
      ? Math.min(1, (displayProgress - 0.34) / 0.1, (0.68 - displayProgress) / 0.1)
      : 0;
  const actThreeOpacity =
    displayProgress >= 0.64 && displayProgress < 0.91
      ? Math.min(1, (displayProgress - 0.64) / 0.1, (0.91 - displayProgress) / 0.08)
      : 0;

  const finaleOpacity = Math.max(0, Math.min(1, (displayProgress - 0.87) / 0.11));

  // Five-stage photorealistic multi-angle cover peel with smooth cosine-eased cloth transitions
  const easeWindow = (center, width) => {
    const linear = Math.max(0, Math.min(1, 1 - Math.abs(displayProgress - center) / width));
    return 0.5 - 0.5 * Math.cos(Math.PI * linear);
  };

  const veil1Linear =
    displayProgress < 0.22 ? 1 : Math.max(0, 1 - (displayProgress - 0.22) / 0.16);
  const veil1Opacity = 0.5 - 0.5 * Math.cos(Math.PI * veil1Linear);
  const veil2Opacity = easeWindow(0.32, 0.2);
  const peel2Opacity = easeWindow(0.54, 0.2);
  const peel3Opacity = easeWindow(0.76, 0.2);
  const unveiledLinear = Math.max(0, Math.min(1, (displayProgress - 0.76) / 0.18));
  const unveiledOpacity = 0.5 - 0.5 * Math.cos(Math.PI * unveiledLinear);

  const veil1Scale = 1.07 - displayProgress * 0.04;
  const veil2PanX = (0.32 - displayProgress) * 4.5;
  const peel2PanX = (0.54 - displayProgress) * 4.5;
  const peel3PanX = (0.76 - displayProgress) * 4.5;
  const unveiledPanX = (1 - displayProgress) * 4.2;
  const unveiledScale = 1.05 - displayProgress * 0.05;

  // Natural cloth billow lift & gentle fabric sway while draped/peeling (no change to cloth design)
  const clothBillow = reducedMotion ? 0 : Math.sin(displayProgress * Math.PI);
  const clothLiftY = clothBillow * -1.35;
  const clothFlutter = reducedMotion ? 0 : Math.sin(displayProgress * Math.PI * 3) * 0.85;

  const underGlowOpacity = Math.max(0, 1 - displayProgress / 0.3);

  const arcHandle = getArcPoint(displayProgress);
  const speedDirection = velocityRate >= 0 ? '>>' : '<<';
  const speedValue = Math.abs(velocityRate).toFixed(1);
  const isSlow = Math.abs(velocityRate) > 0.05 && Math.abs(velocityRate) < 0.95;

  return (
    <section
      id="hero"
      ref={trackRef}
      data-page-id="home"
      data-section-id="home-hero"
      className="hero-track"
    >
      <div
        ref={stageRef}
        className={`hero${isDragging ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* 5-stage photorealistic WebP layers for selection-safe scroll & drag scrubbing */}
        <div className="hero__media-stage">
          <img
            data-editable="home-hero-unveiled-image"
            src="/images/hero-unveiled-04.webp"
            alt="Marengo Solare GT 1964 Midnight Sapphire Blue grand tourer unveiled in a limestone gallery"
            className="hero__media-layer hero__media-layer--unveiled"
            style={{
              opacity: 0.15 + unveiledOpacity * 0.85,
              transform: `translate3d(${unveiledPanX.toFixed(2)}%, 0, 0) scale(${unveiledScale.toFixed(4)})`,
            }}
          />

          <img
            data-editable="home-hero-peel-image"
            src="/images/hero-peel-03.webp"
            alt="Linen dust sheet billowing off the front nose of the Marengo Solare GT"
            className="hero__media-layer hero__media-layer--peel"
            style={{
              opacity: peel3Opacity,
              pointerEvents: peel3Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${peel3PanX.toFixed(2)}%, ${(clothLiftY * 1.1).toFixed(2)}%, 0) skewX(${(-clothFlutter * 0.75).toFixed(2)}deg) scale(1.03)`,
            }}
          />

          <img
            data-editable="home-hero-mid-peel-image"
            src="/images/hero-peel-02.webp"
            alt="Linen dust sheet pulled forward off the rear haunches and cabin of the Marengo Solare GT"
            className="hero__media-layer hero__media-layer--mid-peel"
            style={{
              opacity: peel2Opacity,
              pointerEvents: peel2Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${peel2PanX.toFixed(2)}%, ${(clothLiftY * 0.85).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.65).toFixed(2)}deg) scale(1.03)`,
            }}
          />

          <img
            data-editable="home-hero-side-veil-image"
            src="/images/hero-veil-02.webp"
            alt="Side profile of the Marengo Solare GT with the linen cover lifting from the rear hem"
            className="hero__media-layer hero__media-layer--side-veil"
            style={{
              opacity: veil2Opacity,
              pointerEvents: veil2Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${veil2PanX.toFixed(2)}%, ${(clothLiftY * 0.55).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.45).toFixed(2)}deg) scale(1.04)`,
            }}
          />

          <img
            data-editable="home-hero-veil-image"
            src="/images/hero-veil-01.webp"
            alt="Marengo Solare GT draped beneath a cream natural linen dust sheet"
            className="hero__media-layer hero__media-layer--veil hero__media-layer--cloth-breathe"
            style={{
              opacity: veil1Opacity,
              pointerEvents: veil1Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${(-displayProgress * 3.5).toFixed(2)}%, ${(clothLiftY * 0.35).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.3).toFixed(2)}deg) scale(${veil1Scale.toFixed(4)})`,
            }}
          />

          {/* Subtle warm taillight/headlight glow pulsing softly under the veil in Act I */}
          <div
            className="hero__veil-glow"
            aria-hidden="true"
            style={{ opacity: underGlowOpacity }}
          />
        </div>

        <div className="hero__vignette" aria-hidden="true" />

        {/* Right-bowing curved SVG trajectory arc */}
        <svg
          className="hero__arc-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 54 24 Q 76 46 64 80"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.16"
            strokeDasharray="0.4 0.4"
            className="hero__arc-path"
          />
        </svg>

        {/* Foreground interactive overlay shell */}
        <div className="hero__content-shell">
          {/* Initial Hero Headline */}
          <div
            className="hero__intro"
            style={{
              opacity: introFade,
              filter: `blur(${introBlur.toFixed(1)}px)`,
              transform: `translate3d(0, ${(-displayProgress * 36).toFixed(1)}px, 0)`,
              pointerEvents: introFade > 0.2 ? 'auto' : 'none',
            }}
          >
            <h1 className="hero__headline">
              <span data-editable="home-hero-headline-top" className="hero__headline-top">
                REDISCOVER
              </span>
              <span className="hero__headline-bottom">
                <em data-editable="home-hero-headline-prefix" className="hero__headline-serif">
                  the
                </em>{' '}
                <span data-editable="home-hero-headline-main" className="hero__headline-sans">
                  CLASSICS
                </span>
              </span>
            </h1>
            <p data-editable="home-hero-subtitle" className="hero__subtitle">
              A grand tourer that spent sixty years under a dust sheet — and came out exactly as it
              was meant to be.
            </p>
          </div>

          {/* Top-right Reel HUD */}
          <div
            className={`hero__reel-hud${hasInteracted || displayProgress > 0.01 ? ' is-visible' : ''}`}
            aria-live="polite"
          >
            <div className="hero__reel-row">
              <span data-editable="home-hero-reel-label">REEL 01</span>
              <span aria-hidden="true">·</span>
              <span>{formatReelTimecode(displayProgress)}</span>
            </div>
            {Math.abs(velocityRate) > 0.05 && (
              <div className="hero__reel-speed">
                <span>{speedDirection}</span>
                <span>{speedValue}x</span>
                {isSlow && <span>SLOW</span>}
              </div>
            )}
          </div>

          {/* Draggable Arc Handle */}
          <button
            type="button"
            className="hero__drag-handle"
            role="slider"
            aria-label="Drag or scroll to unveil the Marengo Solare GT"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(displayProgress * 100)}
            style={{
              left: `${arcHandle.x.toFixed(2)}%`,
              top: `${arcHandle.y.toFixed(2)}%`,
              opacity: displayProgress > 0.95 ? 0 : 1,
              pointerEvents: displayProgress > 0.95 ? 'none' : 'auto',
            }}
            onClick={triggerGuidedUnveil}
            onKeyDown={handleSliderKeyDown}
          >
            <span className="hero__drag-dot" aria-hidden="true" />
            <span data-editable="home-hero-drag-label" className="hero__drag-text">
              DRAG TO REVEAL
            </span>
          </button>

          {/* Three-Act Captions (bottom-left during scrub) */}
          <div className="hero__acts" aria-live="polite">
            <div className="hero__act" style={{ opacity: actOneOpacity }}>
              <span data-editable="home-hero-act1-eyebrow" className="hero__act-eyebrow">
                ACT I
              </span>
              <span data-editable="home-hero-act1-title" className="hero__act-title">
                The veil
              </span>
            </div>
            <div className="hero__act" style={{ opacity: actTwoOpacity }}>
              <span data-editable="home-hero-act2-eyebrow" className="hero__act-eyebrow">
                ACT II
              </span>
              <span data-editable="home-hero-act2-title" className="hero__act-title">
                The line
              </span>
            </div>
            <div className="hero__act" style={{ opacity: actThreeOpacity }}>
              <span data-editable="home-hero-act3-eyebrow" className="hero__act-eyebrow">
                ACT III
              </span>
              <span data-editable="home-hero-act3-title" className="hero__act-title">
                Unveiled
              </span>
            </div>
          </div>

          {/* Finale Reveal Overlay */}
          <div
            className="hero__finale"
            style={{
              opacity: finaleOpacity,
              transform: `translate3d(0, ${((1 - finaleOpacity) * 22).toFixed(1)}px, 0)`,
              pointerEvents: finaleOpacity > 0.3 ? 'auto' : 'none',
            }}
          >
            <div className="hero__finale-left">
              <span data-editable="home-hero-finale-marque" className="hero__finale-marque">
                MARENGO
              </span>
              <h2 data-editable="home-hero-finale-model" className="hero__finale-model">
                SOLARE GT
              </h2>
            </div>

            <div className="hero__finale-right">
              <span data-editable="home-hero-finale-year" className="hero__finale-year">
                1964
              </span>
              <p className="hero__finale-motto">
                <span data-editable="home-hero-finale-motto-line1-a">LOOKS</span>{' '}
                <em data-editable="home-hero-finale-motto-line1-b">fast</em>
                <br />
                <span data-editable="home-hero-finale-motto-line2-a">STANDING</span>{' '}
                <em data-editable="home-hero-finale-motto-line2-b">still</em>
              </p>
              <p data-editable="home-hero-finale-caption" className="hero__finale-caption">
                Coachbuilt by hand in Turin. Twelve cars, each a year in the making.
              </p>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="hero__bottom-bar">
            <div className="hero__share-group">
              <button type="button" className="hero__share-btn" onClick={handleShare}>
                <span data-editable="home-hero-share-label">Share</span>
              </button>
              <span role="status" className="hero__share-status">
                {shareState === 'shared' && (
                  <span data-editable="home-hero-share-shared">Shared</span>
                )}
                {shareState === 'copied' && (
                  <span data-editable="home-hero-share-copied">Link copied</span>
                )}
                {shareState === 'ready' && (
                  <span data-editable="home-hero-share-ready">Link ready</span>
                )}
              </span>
            </div>

            <a href="#design" className="hero__scroll-cue">
              <span className="hero__scroll-line" aria-hidden="true" />
              <span data-editable="home-hero-scroll-label">SCROLL</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
