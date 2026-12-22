import { useEffect } from 'react';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import { initSmoothScroll } from '../utils/smoothScroll.js';

export default function SiteLayout({ children }) {
  useEffect(() => initSmoothScroll(), []);

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      <a
        href="#main-content"
        className="fixed -top-16 left-4 z-[200] rounded-full bg-[var(--color-accent)] px-4 py-2.5 text-xs tracking-[0.08em] text-[var(--color-on-accent)] no-underline transition-[top] duration-200 focus:top-4"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <Footer />
    </div>
  );
}
