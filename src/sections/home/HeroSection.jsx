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
      if (prefersReducedMotion()) {
        window.scrollTo({ top: targetTop, behavior: 'auto' });
      } else {
        window.dispatchEvent(new CustomEvent('marengo:scroll-sync', { detail: { top: targetTop } }));
      }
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
    const interactiveAncestor = event.target.closest('a, button:not(.hero-drag-handle)');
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

  // Immediate cloth-removal progression starting right from scroll 0.02 -> 0.90
  const smoothStep = (edge0, edge1, x) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  const veil1Opacity = 1 - smoothStep(0.02, 0.2, displayProgress);
  const veil2Opacity =
    smoothStep(0.02, 0.16, displayProgress) * (1 - smoothStep(0.28, 0.46, displayProgress));
  const peel2Opacity =
    smoothStep(0.22, 0.4, displayProgress) * (1 - smoothStep(0.52, 0.7, displayProgress));
  const peel3Opacity =
    smoothStep(0.46, 0.64, displayProgress) * (1 - smoothStep(0.76, 0.92, displayProgress));
  const unveiledOpacity = smoothStep(0.68, 0.88, displayProgress);

  const veil2PeelPct = smoothStep(0.16, 0.44, displayProgress) * 115;
  const peel3LiftMaskPct = smoothStep(0.72, 0.92, displayProgress) * 115;

  const veil1Scale = 1.07 - displayProgress * 0.05;
  const veil2PanX = (0.24 - displayProgress) * 4.5;
  const peel2PanX = (0.46 - displayProgress) * 4.5;
  const peel3PanX = (0.68 - displayProgress) * 4.5;
  const unveiledPanX = (1 - displayProgress) * 4.2;
  const unveiledScale = 1.05 - displayProgress * 0.05;

  const clothBillow = reducedMotion ? 0 : Math.sin(displayProgress * Math.PI);
  const clothLiftY = clothBillow * -1.8;
  const clothFlutter = reducedMotion ? 0 : Math.sin(displayProgress * Math.PI * 3) * 0.9;

  const underGlowOpacity = Math.max(0, 1 - displayProgress / 0.24);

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
      className="relative min-h-[185svh] bg-[var(--color-background)] md:min-h-[220svh]"
    >
      <div
        ref={stageRef}
        className={`sticky top-0 h-[100svh] w-full touch-pan-y select-none overflow-hidden bg-[var(--color-background)] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* 5-stage photorealistic WebP layers for selection-safe scroll & drag scrubbing */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            data-editable="home-hero-unveiled-image"
            src="/images/hero-unveiled-04.webp"
            alt="Marengo Solare GT 1964 Midnight Sapphire Blue grand tourer unveiled in a limestone gallery"
            className="absolute inset-0 h-full w-full object-cover object-center will-change-[transform,opacity]"
            style={{
              opacity: 0.15 + unveiledOpacity * 0.85,
              transform: `translate3d(${unveiledPanX.toFixed(2)}%, 0, 0) scale(${unveiledScale.toFixed(4)})`,
            }}
          />

          <img
            data-editable="home-hero-peel-image"
            src="/images/hero-peel-03.webp"
            alt="Linen dust sheet billowing off the front nose of the Marengo Solare GT"
            className="absolute inset-0 h-full w-full object-cover object-center will-change-[transform,opacity]"
            style={{
              opacity: peel3Opacity,
              pointerEvents: peel3Opacity > 0.05 ? 'auto' : 'none',
              maskImage:
                peel3LiftMaskPct > 2
                  ? `linear-gradient(to bottom, var(--color-background) 0%, var(--color-background) ${Math.max(0, 100 - peel3LiftMaskPct).toFixed(1)}%, transparent ${Math.min(100, 118 - peel3LiftMaskPct).toFixed(1)}%)`
                  : 'none',
              WebkitMaskImage:
                peel3LiftMaskPct > 2
                  ? `linear-gradient(to bottom, var(--color-background) 0%, var(--color-background) ${Math.max(0, 100 - peel3LiftMaskPct).toFixed(1)}%, transparent ${Math.min(100, 118 - peel3LiftMaskPct).toFixed(1)}%)`
                  : 'none',
              transform: `translate3d(${peel3PanX.toFixed(2)}%, ${(clothLiftY * 1.4 - peel3LiftMaskPct * 0.08).toFixed(2)}%, 0) skewX(${(-clothFlutter * 0.75).toFixed(2)}deg) scale(1.03)`,
            }}
          />

          <img
            data-editable="home-hero-mid-peel-image"
            src="/images/hero-peel-02.webp"
            alt="Linen dust sheet pulled forward off the rear haunches and cabin of the Marengo Solare GT"
            className="absolute inset-0 h-full w-full object-cover object-center will-change-[transform,opacity]"
            style={{
              opacity: peel2Opacity,
              pointerEvents: peel2Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${peel2PanX.toFixed(2)}%, ${(clothLiftY * 0.9).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.65).toFixed(2)}deg) scale(1.03)`,
            }}
          />

          <img
            data-editable="home-hero-side-veil-image"
            src="/images/hero-veil-02.webp"
            alt="Side profile of the Marengo Solare GT with the linen cover lifting from the rear hem"
            className="absolute inset-0 h-full w-full object-cover object-center will-change-[transform,opacity]"
            style={{
              opacity: veil2Opacity,
              pointerEvents: veil2Opacity > 0.05 ? 'auto' : 'none',
              maskImage:
                veil2PeelPct > 2
                  ? `linear-gradient(to left, var(--color-background) 0%, var(--color-background) ${Math.max(0, 100 - veil2PeelPct).toFixed(1)}%, transparent ${Math.min(100, 116 - veil2PeelPct).toFixed(1)}%)`
                  : 'none',
              WebkitMaskImage:
                veil2PeelPct > 2
                  ? `linear-gradient(to left, var(--color-background) 0%, var(--color-background) ${Math.max(0, 100 - veil2PeelPct).toFixed(1)}%, transparent ${Math.min(100, 116 - veil2PeelPct).toFixed(1)}%)`
                  : 'none',
              transform: `translate3d(${veil2PanX.toFixed(2)}%, ${(clothLiftY * 0.6).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.45).toFixed(2)}deg) scale(1.04)`,
            }}
          />

          <img
            data-editable="home-hero-veil-image"
            src="/images/hero-veil-01.webp"
            alt="Marengo Solare GT draped beneath a cream natural linen dust sheet"
            className="hero-cloth-breathe absolute inset-0 h-full w-full object-cover object-center will-change-[transform,opacity]"
            style={{
              opacity: veil1Opacity,
              pointerEvents: veil1Opacity > 0.05 ? 'auto' : 'none',
              transform: `translate3d(${(-displayProgress * 3.5).toFixed(2)}%, ${(clothLiftY * 0.35).toFixed(2)}%, 0) skewX(${(clothFlutter * 0.3).toFixed(2)}deg) scale(${veil1Scale.toFixed(4)})`,
            }}
          />

          {/* Subtle warm taillight/headlight glow pulsing softly under the veil in Act I */}
          <div
            className="hero-veil-glow pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{ opacity: underGlowOpacity }}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-0 z-[2] bg-[image:var(--color-vignette)]"
          aria-hidden="true"
        />

        {/* Right-bowing curved SVG trajectory arc */}
        <svg
          className="pointer-events-none absolute inset-0 z-[3] h-full w-full text-[var(--color-text)] opacity-34"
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
          />
        </svg>

        {/* Foreground interactive overlay shell */}
        <div className="pointer-pass-shell relative z-[5] mx-auto h-full w-[min(100%-3rem,94rem)]">
          {/* Initial Hero Headline */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: introFade,
              filter: `blur(${introBlur.toFixed(1)}px)`,
              transform: `translate3d(0, ${(-displayProgress * 36).toFixed(1)}px, 0)`,
              pointerEvents: introFade > 0.2 ? 'auto' : 'none',
            }}
          >
            <h1 className="absolute top-[clamp(5.5rem,15.5vh,9.6rem)] left-0 m-0 leading-[0.9] font-light tracking-[0.03em] [text-shadow:0_0.5rem_2rem_var(--color-shadow-ink)]">
              <span
                data-editable="home-hero-headline-top"
                className="block font-display text-[clamp(3rem,6.8vw,6.1rem)] font-light tracking-[0.04em] text-[var(--color-text)]"
              >
                REDISCOVER
              </span>
              <span className="mt-[0.08em] block">
                <em
                  data-editable="home-hero-headline-prefix"
                  className="mr-[0.2em] font-serif text-[clamp(2.6rem,5.4vw,4.9rem)] font-normal italic text-[var(--color-text)]"
                >
                  the
                </em>{' '}
                <span
                  data-editable="home-hero-headline-main"
                  className="inline-block font-display text-[clamp(3rem,6.8vw,6.1rem)] font-light italic tracking-[0.04em] text-[var(--color-text)]"
                >
                  CLASSICS
                </span>
              </span>
            </h1>
            <p
              data-editable="home-hero-subtitle"
              className="absolute bottom-[6.2rem] left-0 m-0 max-w-[19rem] text-[0.88rem] leading-[1.48] text-[var(--color-text)] opacity-92 [text-shadow:0_0.25rem_1rem_var(--color-shadow-ink)] md:bottom-[clamp(4.1rem,9.2vh,6.6rem)] md:left-[clamp(0rem,42vw,36rem)] md:max-w-[24.5rem]"
            >
              A grand tourer that spent sixty years under a dust sheet — and came out exactly as it
              was meant to be.
            </p>
          </div>

          {/* Top-right Reel HUD */}
          <div
            className={`absolute top-[calc(var(--header-height)+1rem)] right-0 text-right font-mono text-[0.72rem] tracking-[0.18em] text-[var(--color-text)] transition-opacity duration-[480ms] ease-[var(--ease-luxury)] ${
              hasInteracted || displayProgress > 0.01 ? 'opacity-88' : 'opacity-0'
            }`}
            aria-live="polite"
          >
            <div className="inline-flex items-center gap-2">
              <span data-editable="home-hero-reel-label">REEL 01</span>
              <span aria-hidden="true">·</span>
              <span>{formatReelTimecode(displayProgress)}</span>
            </div>
            {Math.abs(velocityRate) > 0.05 && (
              <div className="mt-1.5 flex justify-end gap-2 text-[0.65rem] text-[var(--color-highlight)]">
                <span>{speedDirection}</span>
                <span>{speedValue}x</span>
                {isSlow && <span>SLOW</span>}
              </div>
            )}
          </div>

          {/* Draggable Arc Handle */}
          <button
            type="button"
            className="hero-drag-handle group absolute inline-flex -translate-x-2.5 -translate-y-1/2 cursor-pointer items-center gap-3 border-0 bg-transparent py-1.5 pr-2.5 pl-1 text-[var(--color-text)] transition-opacity duration-200"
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
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full bg-[var(--color-text)] shadow-[0_0_0_0.3rem_var(--color-text-glow),0_0_1.25rem_var(--color-text-glow-strong)] transition-transform duration-200 group-hover:scale-120 group-focus-visible:scale-120"
              aria-hidden="true"
            />
            <span
              data-editable="home-hero-drag-label"
              className="whitespace-nowrap font-mono text-[0.68rem] tracking-[0.22em] uppercase [text-shadow:0_0.15rem_0.75rem_var(--color-shadow-ink)]"
            >
              DRAG TO REVEAL
            </span>
          </button>

          {/* Three-Act Captions (bottom-left during scrub) */}
          <div
            className="pointer-events-none absolute bottom-[clamp(4.8rem,10vh,7.2rem)] left-0"
            aria-live="polite"
          >
            <div
              className="absolute bottom-0 left-0 flex flex-col gap-1 whitespace-nowrap"
              style={{ opacity: actOneOpacity }}
            >
              <span
                data-editable="home-hero-act1-eyebrow"
                className="font-mono text-[0.62rem] tracking-[0.24em] text-[var(--color-text)] opacity-68"
              >
                ACT I
              </span>
              <span
                data-editable="home-hero-act1-title"
                className="font-serif text-[clamp(1.65rem,2.8vw,2.35rem)] italic text-[var(--color-text)]"
              >
                The veil
              </span>
            </div>
            <div
              className="absolute bottom-0 left-0 flex flex-col gap-1 whitespace-nowrap"
              style={{ opacity: actTwoOpacity }}
            >
              <span
                data-editable="home-hero-act2-eyebrow"
                className="font-mono text-[0.62rem] tracking-[0.24em] text-[var(--color-text)] opacity-68"
              >
                ACT II
              </span>
              <span
                data-editable="home-hero-act2-title"
                className="font-serif text-[clamp(1.65rem,2.8vw,2.35rem)] italic text-[var(--color-text)]"
              >
                The line
              </span>
            </div>
            <div
              className="absolute bottom-0 left-0 flex flex-col gap-1 whitespace-nowrap"
              style={{ opacity: actThreeOpacity }}
            >
              <span
                data-editable="home-hero-act3-eyebrow"
                className="font-mono text-[0.62rem] tracking-[0.24em] text-[var(--color-text)] opacity-68"
              >
                ACT III
              </span>
              <span
                data-editable="home-hero-act3-title"
                className="font-serif text-[clamp(1.65rem,2.8vw,2.35rem)] italic text-[var(--color-text)]"
              >
                Unveiled
              </span>
            </div>
          </div>

          {/* Finale Reveal Overlay */}
          <div
            className="pointer-events-none absolute inset-x-0 top-[calc(var(--header-height)+1.5rem)] bottom-[clamp(4.5rem,9vh,6.5rem)] flex flex-col items-start justify-between md:flex-row"
            style={{
              opacity: finaleOpacity,
              transform: `translate3d(0, ${((1 - finaleOpacity) * 22).toFixed(1)}px, 0)`,
              pointerEvents: finaleOpacity > 0.3 ? 'auto' : 'none',
            }}
          >
            <div className="pt-[clamp(0.8rem,2.5vh,2.2rem)]">
              <span
                data-editable="home-hero-finale-marque"
                className="mb-1.5 block font-display text-[0.95rem] font-light tracking-[0.34em] text-[var(--color-text)]"
              >
                MARENGO
              </span>
              <h2
                data-editable="home-hero-finale-model"
                className="m-0 font-display text-[clamp(2.9rem,6vw,5.2rem)] leading-[0.96] font-light tracking-[0.04em] text-[var(--color-text)]"
              >
                SOLARE GT
              </h2>
            </div>

            <div className="relative mb-6 max-w-[23rem] self-end text-right md:mt-10 md:mb-0 md:self-center">
              <span
                data-editable="home-hero-finale-year"
                className="text-stroke-year -mb-8 block font-display text-[clamp(5.2rem,10.5vw,9.2rem)] leading-[0.84] font-light"
              >
                1964
              </span>
              <p className="m-0 mb-3.5 font-display text-[clamp(1.4rem,2.5vw,2.15rem)] leading-[1.12] font-light tracking-[0.04em] text-[var(--color-text)]">
                <span data-editable="home-hero-finale-motto-line1-a">LOOKS</span>{' '}
                <em
                  data-editable="home-hero-finale-motto-line1-b"
                  className="font-serif font-normal italic"
                >
                  fast
                </em>
                <br />
                <span data-editable="home-hero-finale-motto-line2-a">STANDING</span>{' '}
                <em
                  data-editable="home-hero-finale-motto-line2-b"
                  className="font-serif font-normal italic"
                >
                  still
                </em>
              </p>
              <p
                data-editable="home-hero-finale-caption"
                className="m-0 ml-auto max-w-[19rem] text-[0.8rem] leading-[1.5] text-[var(--color-text)] opacity-86"
              >
                Coachbuilt by hand in Turin. Twelve cars, each a year in the making.
              </p>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5.5 flex items-center justify-between">
            <div className="inline-flex items-center gap-3">
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent py-1 font-serif text-[0.92rem] italic tracking-[0.04em] text-[var(--color-text)] opacity-82 hover:text-[var(--color-highlight)] hover:opacity-100"
                onClick={handleShare}
              >
                <span data-editable="home-hero-share-label">Share</span>
              </button>
              <span
                role="status"
                className="font-mono text-[0.68rem] tracking-[0.12em] text-[var(--color-highlight)]"
              >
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

            <a
              href="#design"
              className="inline-flex items-center gap-2.5 font-mono text-[0.68rem] tracking-[0.22em] text-[var(--color-text)] no-underline opacity-80"
            >
              <span className="h-4 w-px bg-[var(--color-highlight)]" aria-hidden="true" />
              <span data-editable="home-hero-scroll-label">SCROLL</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
