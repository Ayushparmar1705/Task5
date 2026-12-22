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
    <footer data-section-id="shared-footer" className="site-footer">
      <div ref={wrapRef} className="site-footer__wordmark-wrap">
        <span
          data-editable="shared-footer-wordmark"
          className="site-footer__wordmark"
          style={{
            opacity: 0.35 + p * 0.65,
            transform: `translate3d(0, ${wordmarkShiftY.toFixed(1)}%, 0) scale(${wordmarkScale.toFixed(3)})`,
          }}
        >
          MARENGO
        </span>
      </div>

      <div className="site-footer__bar">
        <div className="site-footer__bar-inner">
          <div className="site-footer__brand">
            {!footerLogoHidden && (
              <img
                data-editable="shared-footer-logo"
                src="/images/marengo-logo.svg"
                alt=""
                className="site-footer__logo"
                onError={() => setFooterLogoHidden(true)}
              />
            )}
            <span data-editable="shared-footer-brand-name" className="site-footer__brand-text">
              MARENGO · A CONCEPT MARQUE
            </span>
          </div>

          <p data-editable="shared-footer-legal" className="site-footer__legal">
            © 2026 · CAR, SPECIFICATIONS AND IMAGERY ARE ILLUSTRATIVE
          </p>

          <a href="#hero" className="site-footer__back-top">
            <span data-editable="shared-footer-back-top-label">BACK UNDER THE SHEET</span>
            <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
