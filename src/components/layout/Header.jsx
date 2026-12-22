import { useEffect, useRef, useState } from 'react';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [headerLogoHidden, setHeaderLogoHidden] = useState(false);
  const [drawerLogoHidden, setDrawerLogoHidden] = useState(false);
  const toggleBtnRef = useRef(null);
  const firstDrawerLinkRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => {
        firstDrawerLinkRef.current?.focus();
      }, 30);

      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          setMenuOpen(false);
        }
      };
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = '';
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      toggleBtnRef.current?.focus();
    }
    return undefined;
  }, [menuOpen]);

  const handleNavClick = () => {
    setMenuOpen(false);
  };

  return (
    <header
      data-section-id="shared-header"
      className={`site-header${scrolled ? ' is-scrolled' : ''}`}
    >
      <div className="site-header__inner">
        <div className="site-header__brand-group">
          <a href="#hero" className="site-header__brand-link" aria-label="Marengo home">
            {!headerLogoHidden && (
              <img
                data-editable="shared-header-logo"
                src="/images/marengo-logo.svg"
                alt=""
                className="site-header__logo"
                onError={() => setHeaderLogoHidden(true)}
              />
            )}
            <span data-editable="shared-header-brand-name" className="site-header__brand-name">
              MARENGO
            </span>
          </a>

          <span className="site-header__divider" aria-hidden="true" />

          <p data-editable="shared-header-tagline" className="site-header__tagline">
            A classic grand tourer built as if 1964 never ended
          </p>
        </div>

        <nav className="site-header__nav" aria-label="Primary navigation">
          <a href="#design" className="site-header__nav-link">
            <span data-editable="shared-header-nav-design">DESIGN</span>
          </a>
          <a href="#specification" className="site-header__nav-link">
            <span data-editable="shared-header-nav-specification">SPECIFICATION</span>
          </a>
          <a href="#atelier" className="site-header__nav-link">
            <span data-editable="shared-header-nav-atelier">ATELIER</span>
          </a>
          <a href="#private-viewing" className="site-header__nav-link">
            <span data-editable="shared-header-nav-viewing">PRIVATE VIEWING</span>
          </a>
        </nav>

        <button
          ref={toggleBtnRef}
          type="button"
          className="site-header__menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-drawer-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="site-header__menu-bars" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>

      <div
        id="site-drawer-menu"
        className={`site-drawer${menuOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        hidden={!menuOpen}
      >
        <div className="site-drawer__backdrop" onClick={() => setMenuOpen(false)} />
        <div className="site-drawer__panel">
          <div className="site-drawer__top">
            <div className="site-drawer__brand">
              {!drawerLogoHidden && (
                <img
                  data-editable="shared-header-drawer-logo"
                  src="/images/marengo-logo.svg"
                  alt=""
                  className="site-header__logo"
                  onError={() => setDrawerLogoHidden(true)}
                />
              )}
              <span
                data-editable="shared-header-drawer-brand-name"
                className="site-header__brand-name"
              >
                MARENGO
              </span>
            </div>
            <button
              type="button"
              className="site-drawer__close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <span data-editable="shared-header-drawer-close-label">CLOSE</span>
            </button>
          </div>

          <nav className="site-drawer__links" aria-label="Drawer navigation">
            <a
              ref={firstDrawerLinkRef}
              href="#hero"
              className="site-drawer__link"
              onClick={handleNavClick}
            >
              <span className="site-drawer__num" aria-hidden="true">
                00
              </span>
              <span data-editable="shared-header-drawer-nav-veil">THE UNVEILING</span>
            </a>
            <a href="#design" className="site-drawer__link" onClick={handleNavClick}>
              <span className="site-drawer__num" aria-hidden="true">
                01
              </span>
              <span data-editable="shared-header-drawer-nav-design">DESIGN</span>
            </a>
            <a href="#specification" className="site-drawer__link" onClick={handleNavClick}>
              <span className="site-drawer__num" aria-hidden="true">
                02
              </span>
              <span data-editable="shared-header-drawer-nav-specification">SPECIFICATION</span>
            </a>
            <a href="#atelier" className="site-drawer__link" onClick={handleNavClick}>
              <span className="site-drawer__num" aria-hidden="true">
                03
              </span>
              <span data-editable="shared-header-drawer-nav-atelier">ATELIER</span>
            </a>
            <a href="#private-viewing" className="site-drawer__link" onClick={handleNavClick}>
              <span className="site-drawer__num" aria-hidden="true">
                04
              </span>
              <span data-editable="shared-header-drawer-nav-viewing">PRIVATE VIEWING</span>
            </a>
          </nav>

          <div className="site-drawer__meta">
            <p data-editable="shared-header-drawer-note" className="site-drawer__note">
              Coachbuilt by hand in Turin. Twelve grand tourers, each a year in the making.
            </p>
            <a href="mailto:atelier@marengo.it" className="site-drawer__email">
              <span data-editable="shared-header-drawer-email">atelier@marengo.it</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
