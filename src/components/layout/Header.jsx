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
      className={`fixed inset-x-0 top-0 z-[100] flex h-[var(--header-height)] items-center border-b transition-colors duration-[480ms] ease-[var(--ease-luxury)] ${
        scrolled
          ? 'border-[var(--color-border)] bg-[var(--color-overlay-strong)] backdrop-blur-md'
          : 'border-transparent bg-gradient-to-b from-[var(--color-overlay)] to-transparent'
      }`}
    >
      <div className="mx-auto flex w-[min(100%-2.5rem,94rem)] items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-4.5">
          <a
            href="#hero"
            className="inline-flex shrink-0 items-center gap-3 no-underline"
            aria-label="Marengo home"
          >
            {!headerLogoHidden && (
              <img
                data-editable="shared-header-logo"
                src="/images/marengo-logo.svg"
                alt=""
                className="h-6 w-auto max-w-[4.5rem] shrink-0 object-contain"
                onError={() => setHeaderLogoHidden(true)}
              />
            )}
            <span
              data-editable="shared-header-brand-name"
              className="whitespace-nowrap font-display text-[0.92rem] font-medium tracking-[0.34em] text-[var(--color-text)] uppercase"
            >
              MARENGO
            </span>
          </a>

          <span
            className="hidden h-6 w-px shrink-0 bg-[var(--color-border)] lg:block"
            aria-hidden="true"
          />

          <p
            data-editable="shared-header-tagline"
            className="m-0 hidden max-w-[11.5rem] text-[0.7rem] leading-[1.32] text-[var(--color-text)] opacity-78 lg:block"
          >
            A classic grand tourer built as if 1964 never ended
          </p>
        </div>

        <nav
          className="ml-auto hidden items-center gap-[clamp(1.35rem,2.6vw,2.5rem)] md:flex"
          aria-label="Primary navigation"
        >
          <a
            href="#design"
            className="whitespace-nowrap font-mono text-[0.66rem] tracking-[0.22em] text-[var(--color-text)] uppercase no-underline opacity-84 transition-[opacity,color] duration-200 hover:text-[var(--color-highlight)] hover:opacity-100 focus-visible:text-[var(--color-highlight)] focus-visible:opacity-100"
          >
            <span data-editable="shared-header-nav-design">DESIGN</span>
          </a>
          <a
            href="#specification"
            className="whitespace-nowrap font-mono text-[0.66rem] tracking-[0.22em] text-[var(--color-text)] uppercase no-underline opacity-84 transition-[opacity,color] duration-200 hover:text-[var(--color-highlight)] hover:opacity-100 focus-visible:text-[var(--color-highlight)] focus-visible:opacity-100"
          >
            <span data-editable="shared-header-nav-specification">SPECIFICATION</span>
          </a>
          <a
            href="#atelier"
            className="whitespace-nowrap font-mono text-[0.66rem] tracking-[0.22em] text-[var(--color-text)] uppercase no-underline opacity-84 transition-[opacity,color] duration-200 hover:text-[var(--color-highlight)] hover:opacity-100 focus-visible:text-[var(--color-highlight)] focus-visible:opacity-100"
          >
            <span data-editable="shared-header-nav-atelier">ATELIER</span>
          </a>
          <a
            href="#private-viewing"
            className="whitespace-nowrap font-mono text-[0.66rem] tracking-[0.22em] text-[var(--color-text)] uppercase no-underline opacity-84 transition-[opacity,color] duration-200 hover:text-[var(--color-highlight)] hover:opacity-100 focus-visible:text-[var(--color-highlight)] focus-visible:opacity-100"
          >
            <span data-editable="shared-header-nav-viewing">PRIVATE VIEWING</span>
          </a>
        </nav>

        <button
          ref={toggleBtnRef}
          type="button"
          className="group inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0"
          aria-expanded={menuOpen}
          aria-controls="site-drawer-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="flex w-[1.35rem] flex-col gap-1.5" aria-hidden="true">
            <span className="block h-[1.5px] w-full bg-[var(--color-text)] transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span className="block h-[1.5px] w-full bg-[var(--color-text)] transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </button>
      </div>

      <div
        id="site-drawer-menu"
        className={`site-drawer fixed inset-0 z-[150] justify-items-end ${menuOpen ? 'is-open grid' : 'hidden'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        hidden={!menuOpen}
      >
        <div
          className="absolute inset-0 bg-[var(--color-overlay-strong)] backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
        <div className="relative z-[2] flex h-full w-[min(100%,34rem)] flex-col justify-between overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface)] p-8 md:px-12">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5">
              {!drawerLogoHidden && (
                <img
                  data-editable="shared-header-drawer-logo"
                  src="/images/marengo-logo.svg"
                  alt=""
                  className="h-6 w-auto max-w-[4.5rem] shrink-0 object-contain"
                  onError={() => setDrawerLogoHidden(true)}
                />
              )}
              <span
                data-editable="shared-header-drawer-brand-name"
                className="whitespace-nowrap font-display text-[0.92rem] font-medium tracking-[0.34em] text-[var(--color-text)] uppercase"
              >
                MARENGO
              </span>
            </div>
            <button
              type="button"
              className="cursor-pointer rounded-full border border-[var(--color-border)] bg-transparent px-4 py-1.5 font-mono text-[0.7rem] tracking-[0.18em] text-[var(--color-text)] transition-colors duration-200 hover:border-[var(--color-highlight)] hover:text-[var(--color-highlight)]"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <span data-editable="shared-header-drawer-close-label">CLOSE</span>
            </button>
          </div>

          <nav className="my-10 flex flex-col gap-5" aria-label="Drawer navigation">
            <a
              ref={firstDrawerLinkRef}
              href="#hero"
              className="flex items-baseline gap-4.5 font-display text-[clamp(1.45rem,3vw,2.1rem)] font-light tracking-[0.08em] text-[var(--color-text)] no-underline transition-[color,transform] duration-200 hover:translate-x-2 hover:text-[var(--color-highlight)] focus-visible:translate-x-2 focus-visible:text-[var(--color-highlight)]"
              onClick={handleNavClick}
            >
              <span className="font-mono text-xs text-[var(--color-muted)]" aria-hidden="true">
                00
              </span>
              <span data-editable="shared-header-drawer-nav-veil">THE UNVEILING</span>
            </a>
            <a
              href="#design"
              className="flex items-baseline gap-4.5 font-display text-[clamp(1.45rem,3vw,2.1rem)] font-light tracking-[0.08em] text-[var(--color-text)] no-underline transition-[color,transform] duration-200 hover:translate-x-2 hover:text-[var(--color-highlight)] focus-visible:translate-x-2 focus-visible:text-[var(--color-highlight)]"
              onClick={handleNavClick}
            >
              <span className="font-mono text-xs text-[var(--color-muted)]" aria-hidden="true">
                01
              </span>
              <span data-editable="shared-header-drawer-nav-design">DESIGN</span>
            </a>
            <a
              href="#specification"
              className="flex items-baseline gap-4.5 font-display text-[clamp(1.45rem,3vw,2.1rem)] font-light tracking-[0.08em] text-[var(--color-text)] no-underline transition-[color,transform] duration-200 hover:translate-x-2 hover:text-[var(--color-highlight)] focus-visible:translate-x-2 focus-visible:text-[var(--color-highlight)]"
              onClick={handleNavClick}
            >
              <span className="font-mono text-xs text-[var(--color-muted)]" aria-hidden="true">
                02
              </span>
              <span data-editable="shared-header-drawer-nav-specification">SPECIFICATION</span>
            </a>
            <a
              href="#atelier"
              className="flex items-baseline gap-4.5 font-display text-[clamp(1.45rem,3vw,2.1rem)] font-light tracking-[0.08em] text-[var(--color-text)] no-underline transition-[color,transform] duration-200 hover:translate-x-2 hover:text-[var(--color-highlight)] focus-visible:translate-x-2 focus-visible:text-[var(--color-highlight)]"
              onClick={handleNavClick}
            >
              <span className="font-mono text-xs text-[var(--color-muted)]" aria-hidden="true">
                03
              </span>
              <span data-editable="shared-header-drawer-nav-atelier">ATELIER</span>
            </a>
            <a
              href="#private-viewing"
              className="flex items-baseline gap-4.5 font-display text-[clamp(1.45rem,3vw,2.1rem)] font-light tracking-[0.08em] text-[var(--color-text)] no-underline transition-[color,transform] duration-200 hover:translate-x-2 hover:text-[var(--color-highlight)] focus-visible:translate-x-2 focus-visible:text-[var(--color-highlight)]"
              onClick={handleNavClick}
            >
              <span className="font-mono text-xs text-[var(--color-muted)]" aria-hidden="true">
                04
              </span>
              <span data-editable="shared-header-drawer-nav-viewing">PRIVATE VIEWING</span>
            </a>
          </nav>

          <div className="border-t border-[var(--color-border)] pt-6">
            <p
              data-editable="shared-header-drawer-note"
              className="m-0 mb-3 text-sm text-[var(--color-muted)]"
            >
              Coachbuilt by hand in Turin. Twelve grand tourers, each a year in the making.
            </p>
            <a
              href="mailto:atelier@marengo.it"
              className="font-mono text-xs tracking-[0.16em] text-[var(--color-highlight)] no-underline"
            >
              <span data-editable="shared-header-drawer-email">atelier@marengo.it</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
