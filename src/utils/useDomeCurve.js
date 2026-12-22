import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './scrollProgress.js';

/**
 * Tracks a section's top position and animates a 1 -> 0 dome curve
 * with a fast ~150ms lerp as soon as the section enters view.
 */
export function useDomeCurve(sectionRef, triggerRatio = 0.68, resetRatio = 0.84) {
  const [targetCurve, setTargetCurve] = useState(1);
  const [animatedCurve, setAnimatedCurve] = useState(1);
  const animRef = useRef({ val: 1, raf: null });

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      setTargetCurve((prev) => {
        if (rect.top <= vh * triggerRatio) return 0;
        if (rect.top >= vh * resetRatio) return 1;
        return prev;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionRef, triggerRatio, resetRatio]);

  const reduced = prefersReducedMotion();

  useEffect(() => {
    const anim = animRef.current;
    if (reduced) {
      anim.val = 0;
      return undefined;
    }

    const step = () => {
      const diff = targetCurve - anim.val;
      if (Math.abs(diff) < 0.01) {
        anim.val = targetCurve;
        setAnimatedCurve(targetCurve);
        anim.raf = null;
        return;
      }
      // Fast ~150ms convergence
      anim.val += diff * 0.34;
      setAnimatedCurve(anim.val);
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
  }, [targetCurve, reduced]);

  return reduced ? 0 : animatedCurve;
}
