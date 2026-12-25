import { useCallback, useEffect, useRef, useState } from 'react';
import HeroCameraStage from '../../components/HeroCameraStage.jsx';
import { advanceCameraMotion, easeCamera } from '../../utils/heroMotion.js';
import {
  formatReelTimecode,
  getStickySectionProgress,
  prefersReducedMotion,
} from '../../utils/scrollProgress.js';

function getArcPoint(progress) {
  // Curved Bezier arc bowing to the right side over the car
  const t = Math.max(0, Math.min(1, progress));
  const p0 = { x: 55.4, y: 26.5 };
  const p1 = { x: 82, y: 48 };
  const p2 = { x: 70, y: 87 };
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
  const motionRef = useRef({ velocity: 0, lastTick: 0 });
  const rafRef = useRef(null);
  const autoPlayRef = useRef(null);
  const suppressClickRef = useRef(false);
  const captureRef = useRef(null);
  const shareTimerRef = useRef(null);
  // True while a drag, key or playback has moved the tour on and the page has stayed put.
  const detachedRef = useRef(false);

  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const displayProgress = reducedMotion ? targetProgress : animatedProgress;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', onChange);
    return () => preference.removeEventListener('change', onChange);
  }, []);

  const updateProgress = useCallback((progress) => {
    targetRef.current = progress;
    setTargetProgress(progress);
  }, []);

  const getScrollSpan = useCallback(() => {
    const track = trackRef.current;
    if (!track) return window.innerHeight * 1.5;
    return Math.max(1, track.offsetHeight - window.innerHeight);
  }, []);

  const syncPageScrollToProgress = useCallback(
    (progress) => {
      const track = trackRef.current;
      if (!track) return;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const targetTop = trackTop + progress * getScrollSpan();
      if (prefersReducedMotion()) {
        window.scrollTo({ top: targetTop, behavior: 'auto' });
      } else {
        window.dispatchEvent(new CustomEvent('marengo:scroll-sync', { detail: { top: targetTop } }));
      }
    },
    [getScrollSpan]
  );

  // Moves the tour without moving the page.
  const moveTour = useCallback(
    (progress) => {
      detachedRef.current = true;
      updateProgress(progress);
    },
    [updateProgress]
  );

  // Stops any leftover wheel glide, so the page is still while the tour is dragged or played.
  const holdPage = useCallback(() => {
    window.dispatchEvent(new CustomEvent('marengo:scroll-sync', { detail: { top: window.scrollY } }));
    lastScrollProgressRef.current = getStickySectionProgress(trackRef.current);
  }, []);

  // Just before the page next scrolls, line it up with the tour so scrolling carries on from there.
  // The banner is pinned at that moment, so nothing on screen moves.
  const rejoinPage = useCallback(() => {
    if (!detachedRef.current) return;
    detachedRef.current = false;
    const top = trackRef.current?.getBoundingClientRect().top ?? 1;
    if (top > 1 || -top > getScrollSpan() + 1) return;
    lastScrollProgressRef.current = targetRef.current;
    syncPageScrollToProgress(targetRef.current);
  }, [getScrollSpan, syncPageScrollToProgress]);

  // Cancel only on unmount or a motion preference change, never on each input event.
  useEffect(() => () => {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    motionRef.current.velocity = 0;
  }, [reducedMotion]);

  // A single running loop preserves the camera's velocity as the target changes.
  useEffect(() => {
    targetRef.current = targetProgress;
    if (reducedMotion) {
      displayRef.current = targetProgress;
      return;
    }

    const step = (now) => {
      const motion = motionRef.current;
      const dt = Math.min(0.064, Math.max(0, (now - motion.lastTick) / 1000));
      motion.lastTick = now;
      const diff = targetRef.current - displayRef.current;
      if (Math.abs(diff) < 0.0001 && Math.abs(motion.velocity) < 0.001) {
        displayRef.current = targetRef.current;
        motion.velocity = 0;
        setAnimatedProgress(targetRef.current);
        rafRef.current = null;
        return;
      }
      const next = advanceCameraMotion(displayRef.current, motion.velocity, targetRef.current, dt);
      displayRef.current = next.position;
      motion.velocity = next.velocity;
      setAnimatedProgress(displayRef.current);
      rafRef.current = window.requestAnimationFrame(step);
    };

    if (!rafRef.current) {
      motionRef.current.lastTick = performance.now();
      rafRef.current = window.requestAnimationFrame(step);
    }
  }, [targetProgress, reducedMotion]);

  const stopAutoPlay = useCallback(() => {
    if (autoPlayRef.current) {
      window.cancelAnimationFrame(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }, []);

  // Scroll, drag, keyboard, and guided playback share one camera timeline; only scrolling moves the page.
  useEffect(() => {
    let settleTimer = null;
    const onScroll = (event) => {
      if (dragStateRef.current.active) return;
      const p = getStickySectionProgress(trackRef.current);
      const prev = lastScrollProgressRef.current;
      if (p === prev) return;
      if (detachedRef.current && event?.type === 'resize') {
        lastScrollProgressRef.current = p;
        return;
      }
      stopAutoPlay();
      detachedRef.current = false;

      const now = performance.now();
      const dt = Math.max(16, now - (lastScrollTimeRef.current || now));
      const rate = ((p - prev) / dt) * 1400;

      lastScrollProgressRef.current = p;
      lastScrollTimeRef.current = now;
      setHasInteracted(true);
      setVelocityRate(Math.abs(rate) > 0.05 ? rate : 0);
      updateProgress(p);

      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => setVelocityRate(0), 160);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    const initialFrame = window.requestAnimationFrame(onScroll);
    return () => {
      window.cancelAnimationFrame(initialFrame);
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [updateProgress, stopAutoPlay]);

  useEffect(() => {
    const onHandle = (event) => Boolean(event.target.closest?.('.hero-drag-handle'));
    const takeOver = () => {
      stopAutoPlay();
      rejoinPage();
    };
    const onWheel = (event) => {
      if (dragStateRef.current.active) {
        event.preventDefault();
        return;
      }
      stopAutoPlay();
      if (!event.ctrlKey && !event.metaKey) rejoinPage();
    };
    const onTouchStart = (event) => {
      if (!onHandle(event)) takeOver();
    };
    const onKey = (event) => {
      const pages = ['PageDown', 'PageUp'].includes(event.key);
      const moves = ['ArrowDown', 'ArrowUp', 'Home', 'End', ' '].includes(event.key);
      if (pages || (moves && !onHandle(event))) takeOver();
    };
    const onClick = (event) => {
      if (event.target.closest?.('a[href^="#"]')) takeOver();
    };
    // Capture, so the page is lined up before anything else reacts to the same event.
    const early = { capture: true };
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('keydown', onKey, early);
    window.addEventListener('click', onClick, early);
    return () => {
      stopAutoPlay();
      window.removeEventListener('wheel', onWheel, early);
      window.removeEventListener('touchstart', onTouchStart, early);
      window.removeEventListener('keydown', onKey, early);
      window.removeEventListener('click', onClick, early);
    };
  }, [stopAutoPlay, rejoinPage, reducedMotion]);
  useEffect(() => () => window.clearTimeout(shareTimerRef.current), []);

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest('a, button:not(.hero-drag-handle)')) return;
    // The handle scrubs the tour; dragging anywhere else orbits the camera (useCameraOrbit).
    if (!event.target.closest('.hero-drag-handle')) {
      stopAutoPlay();
      setHasInteracted(true);
      return;
    }

    stopAutoPlay();
    setHasInteracted(true);
    setIsDragging(true);
    suppressClickRef.current = false;
    holdPage();
    moveTour(displayRef.current);

    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      startProgress: displayRef.current,
      lastProgress: displayRef.current,
      lastTime: performance.now(),
    };

    const captureTarget = event.target.closest('.hero-drag-handle') || event.currentTarget;
    captureRef.current = captureTarget;
    captureTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragStateRef.current.active) return;
    const width = stageRef.current?.clientWidth || window.innerWidth || 1200;
    const deltaX = event.clientX - dragStateRef.current.startX;
    const deltaY = event.clientY - dragStateRef.current.startY;
    if (Math.hypot(deltaX, deltaY) > 5) suppressClickRef.current = true;
    const travelPx = Math.max(320, width * 0.45);
    const horizontal = deltaX / travelPx;
    const vertical = deltaY / Math.max(240, (stageRef.current?.clientHeight || window.innerHeight) * 0.56);
    const distance = Math.abs(vertical) > Math.abs(horizontal) ? vertical : horizontal;
    const next = Math.max(0, Math.min(1, dragStateRef.current.startProgress + distance));

    const now = performance.now();
    const dt = Math.max(16, now - dragStateRef.current.lastTime);
    const dp = next - dragStateRef.current.lastProgress;
    const rate = (dp / dt) * 1400;
    setVelocityRate(Math.abs(rate) > 0.05 ? rate : 0);

    dragStateRef.current.lastProgress = next;
    dragStateRef.current.lastTime = now;
    moveTour(next);
  };

  const endDrag = (event) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    if (captureRef.current?.hasPointerCapture(event.pointerId)) {
      captureRef.current.releasePointerCapture(event.pointerId);
    }
    captureRef.current = null;
    setIsDragging(false);
    setVelocityRate(0);
  };

  const playToProgress = (goal, duration) => {
    stopAutoPlay();
    setHasInteracted(true);
    holdPage();
    const start = displayRef.current;

    if (prefersReducedMotion() || Math.abs(goal - start) < 0.0001) {
      moveTour(goal);
      return;
    }

    const t0 = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(1, (now - t0) / duration);
      const value = start + (goal - start) * easeCamera(elapsed);
      const rate = (goal - start) * 30 * elapsed ** 2 * (1 - elapsed) ** 2 * 1400 / duration;
      setVelocityRate(rate);
      moveTour(value);
      if (elapsed < 1) {
        autoPlayRef.current = window.requestAnimationFrame(tick);
      } else {
        setVelocityRate(0);
        autoPlayRef.current = null;
      }
    };
    autoPlayRef.current = window.requestAnimationFrame(tick);
  };

  const triggerGuidedUnveil = () => {
    const start = displayRef.current;
    const goal = start > 0.85 ? 0 : 1;
    playToProgress(goal, Math.max(650, 18000 * Math.abs(goal - start)));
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
      holdPage();
      moveTour(next);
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
    window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => setShareState('idle'), 2600);
  };

  const introFade = Math.max(0, 1 - displayProgress / 0.16);
  const introBlur = Math.min(18, displayProgress * 110);

  const actOneOpacity =
    displayProgress > 0.08 && displayProgress < 0.4
      ? Math.min(1, (displayProgress - 0.08) / 0.08, (0.4 - displayProgress) / 0.08)
      : 0;
  const actTwoOpacity =
    displayProgress >= 0.42 && displayProgress < 0.69
      ? Math.min(1, (displayProgress - 0.42) / 0.08, (0.69 - displayProgress) / 0.08)
      : 0;
  const actThreeOpacity =
    displayProgress >= 0.71 && displayProgress < 0.89
      ? Math.min(1, (displayProgress - 0.71) / 0.06, (0.89 - displayProgress) / 0.06)
      : 0;

  const finaleOpacity = Math.max(0, Math.min(1, (displayProgress - 0.86) / 0.11));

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
      className="hero-track relative min-h-[480svh] bg-[var(--color-background)] md:min-h-[720svh]"
    >
      <div
        ref={stageRef}
        className={`hero-stage sticky top-0 h-[100svh] w-full touch-pan-y select-none overflow-hidden bg-[var(--color-background)] ${isDragging ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
          }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <HeroCameraStage progress={displayProgress} reducedMotion={reducedMotion} />

        <div
          className="pointer-events-none absolute inset-0 z-[2] bg-[image:var(--color-vignette)] opacity-30"
          aria-hidden="true"
        />

        {/* Right-bowing curved SVG trajectory arc */}
        <svg
          className="hero-trajectory pointer-events-none absolute inset-0 z-[3] h-full w-full text-[var(--color-text)] opacity-34"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 55.4 26.5 Q 82 48 70 87"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Foreground interactive overlay shell */}
        <div className="hero-content-shell pointer-pass-shell relative z-[5] mx-auto h-full w-full">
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
            <h1 className="hero-headline">
              <span
                data-editable="home-hero-headline-top"
                className="hero-headline__word block"
              >
                REDISCOVER
              </span>
              <span className="hero-headline__second-line">
                <em
                  data-editable="home-hero-headline-prefix"
                  className="hero-headline__prefix"
                >
                  the
                </em>{' '}
                <span
                  data-editable="home-hero-headline-main"
                  className="hero-headline__word inline-block italic"
                >
                  CLASSICS
                </span>
              </span>
            </h1>
            <p
              data-editable="home-hero-subtitle"
              className="hero-subtitle"
            >
              A grand tourer that spent sixty years under a dust sheet — and came out exactly as it
              was meant to be.
            </p>
          </div>

          {/* Top-right Reel HUD */}
          <div
            className={`hero-reel absolute text-right font-mono text-[var(--color-text)] transition-opacity duration-[480ms] ease-[var(--ease-luxury)] ${hasInteracted || displayProgress > 0.01 ? 'opacity-88' : 'opacity-35'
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
            className="hero-drag-handle group absolute z-20 touch-none inline-flex -translate-x-2.5 -translate-y-1/2 cursor-pointer items-center gap-3 border-0 bg-transparent py-1.5 pr-2.5 pl-1 text-[var(--color-text)] transition-opacity duration-200"
            role="slider"
            aria-label="Drag or scroll to explore the Marengo Solare GT"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(displayProgress * 100)}
            aria-valuetext={`${Math.round(displayProgress * 100)}% of camera tour`}
            aria-orientation="vertical"
            style={{
              left: `${arcHandle.x.toFixed(2)}%`,
              top: `${arcHandle.y.toFixed(2)}%`,
              opacity: 1,
            }}
            onClick={(event) => {
              if (event.detail > 0 && suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              triggerGuidedUnveil();
            }}
            onKeyDown={handleSliderKeyDown}
          >
            <span
              className="hero-drag-handle__dot shrink-0 rounded-full bg-[var(--color-text)] transition-transform duration-200 group-hover:scale-120 group-focus-visible:scale-120"
              aria-hidden="true"
            />
            <span
              data-editable="home-hero-drag-label"
              className="hero-drag-handle__label whitespace-nowrap uppercase [text-shadow:0_0.15rem_0.75rem_var(--color-shadow-ink)]"
            >
              DRAG TO EXPLORE
            </span>
          </button>

          {/* Three-Act Captions (bottom-left during scrub) */}
          <div
            className="hero-act-caption pointer-events-none absolute bottom-[clamp(4.8rem,10vh,7.2rem)]"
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
                The approach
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
                Along the line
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
                Rise & retreat
              </span>
            </div>
          </div>

          {/* Finale Reveal Overlay */}
          <div
            className="hero-finale pointer-events-none absolute top-[calc(var(--header-height)+0.25rem)] bottom-[clamp(4.5rem,9vh,6.5rem)] flex flex-col items-start justify-between md:flex-row"
            style={{
              opacity: finaleOpacity,
              transform: `translate3d(0, ${((1 - finaleOpacity) * 22).toFixed(1)}px, 0)`,
              pointerEvents: 'none',
            }}
          >
            <div className="pt-[clamp(0.4rem,1.6vh,1.25rem)] [text-shadow:0_0.35rem_1.5rem_var(--color-shadow-ink)]">
              <span
                data-editable="home-hero-finale-marque"
                className="mb-[0.35rem] block font-display text-[clamp(1.25rem,2.2vw,2rem)] leading-[1.05] font-light tracking-[0.08em] text-[var(--color-text)]"
              >
                MARENGO
              </span>
              <h2
                data-editable="home-hero-finale-model"
                className="m-0 font-display text-[clamp(3.1rem,6.2vw,5.4rem)] leading-[0.94] font-normal tracking-[0.03em] [word-spacing:0.06em] text-[var(--color-text)]"
              >
                ALBA GT
              </h2>
            </div>

            <div className="hero-finale-details relative mb-6 max-w-[26rem] self-end text-right [text-shadow:0_0.2rem_1rem_var(--color-shadow-ink)] md:mt-0 md:mb-16 md:self-start md:pt-[clamp(0.4rem,2vh,1.5rem)]">
              <span
                data-editable="home-hero-finale-year"
                className="text-stroke-year -mb-2 block font-display text-[clamp(6.4rem,13.5vw,12rem)] leading-[0.82] font-light tracking-[0.06em]"
              >
                1961
              </span>
              <p className="m-0 mb-5 font-display text-[clamp(1.45rem,2.55vw,2.2rem)] leading-[1.08] font-normal tracking-[0.03em] text-[var(--color-text)]">
                <span data-editable="home-hero-finale-motto-line1-a">LOOKS</span>{' '}
                <em
                  data-editable="home-hero-finale-motto-line1-b"
                  className="font-serif text-[1.14em] font-normal italic tracking-normal"
                >
                  fast
                </em>
                <br />
                <span data-editable="home-hero-finale-motto-line2-a">STANDING</span>{' '}
                <em
                  data-editable="home-hero-finale-motto-line2-b"
                  className="font-serif text-[1.14em] font-normal italic tracking-normal"
                >
                  still
                </em>
              </p>
              <p
                data-editable="home-hero-finale-caption"
                className="m-0 ml-auto max-w-[20.5rem] font-body text-[0.82rem] leading-[1.65] font-light tracking-[0.01em] text-[var(--color-text)] opacity-90"
              >
                Coachbuilt by hand in Modena. Twelve cars, each a year in the making.
              </p>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="hero-utility pointer-events-none absolute bottom-5.5 flex items-center justify-between">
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
