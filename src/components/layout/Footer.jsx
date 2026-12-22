import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/scrollProgress.js';

export default function Footer() {
  const [footerLogoHidden, setFooterLogoHidden] = useState(false);
  const [wordmarkProgress, setWordmarkProgress] = useState(1);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const raw = (vh - rect.top) / Math.max(1, vh * 0.42);
      setWordmarkProgress(Math.max(0, Math.min(1, raw)));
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
  const p = reduced ? 1 : wordmarkProgress;
  const wordmarkShiftY = (1 - p) * 28;
  const wordmarkScale = 0.94 + p * 0.06;

  return (
    <footer data-section-id="shared-footer" className="bg-[var(--color-surface-alt)]">
      <div
        ref={wrapRef}
        className="mx-auto w-[min(100%-2rem,96rem)] overflow-hidden pt-[clamp(2rem,5vw,4rem)] text-center"
      >
        <span
          data-editable="shared-footer-wordmark"
          className="block select-none font-display text-[clamp(3.6rem,15.8vw,15rem)] leading-[0.88] font-light tracking-[0.1em] text-[var(--color-accent)]"
          style={{
            opacity: 0.35 + p * 0.65,
            transform: `translate3d(0, ${wordmarkShiftY.toFixed(1)}%, 0) scale(${wordmarkScale.toFixed(3)})`,
          }}
        >
          MARENGO
        </span>
      </div>

      <div className="border-t border-[var(--color-border)] bg-[var(--color-background)] py-5.5">
        <div className="mx-auto flex w-[min(100%-2.5rem,94rem)] flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="inline-flex items-center gap-2.5">
            {!footerLogoHidden && (
              <img
                data-editable="shared-footer-logo"
                src="/images/marengo-logo.svg"
                alt=""
                className="h-[1.15rem] w-auto max-w-[3.5rem] object-contain"
                onError={() => setFooterLogoHidden(true)}
              />
            )}
            <span
              data-editable="shared-footer-brand-name"
              className="font-mono text-[0.68rem] tracking-[0.16em] text-[var(--color-muted)]"
            >
              MARENGO · A CONCEPT MARQUE
            </span>
          </div>

          <p
            data-editable="shared-footer-legal"
            className="m-0 font-mono text-[0.68rem] tracking-[0.16em] text-[var(--color-muted)]"
          >
            © 2026 · CAR, SPECIFICATIONS AND IMAGERY ARE ILLUSTRATIVE
          </p>

          <a
            href="#hero"
            className="inline-flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.16em] text-[var(--color-text)] no-underline transition-colors duration-200 hover:text-[var(--color-highlight)]"
          >
            <span data-editable="shared-footer-back-top-label">BACK UNDER THE SHEET</span>
            <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
