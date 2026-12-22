import { prefersReducedMotion } from './scrollProgress.js';

/**
 * Provides inertial wheel smooth scrolling matching the reference site's
 * exponential ease-out curve without external dependencies.
 */
export function initSmoothScroll() {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let rafId = null;
  let isPointerSyncing = false;

  const getMaxScroll = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const step = () => {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.4) {
      currentY = targetY;
      window.scrollTo(0, targetY);
      rafId = null;
      return;
    }
    currentY += diff * 0.11;
    window.scrollTo(0, currentY);
    rafId = window.requestAnimationFrame(step);
  };

  const onWheel = (event) => {
    if (event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const activeDrawer = document.querySelector('.site-drawer.is-open');
    if (activeDrawer) return;

    event.preventDefault();
    if (!rafId) {
      currentY = window.scrollY;
      targetY = window.scrollY;
    }
    targetY = Math.max(0, Math.min(getMaxScroll(), targetY + event.deltaY));
    if (!rafId) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const onScrollSync = () => {
    if (rafId || isPointerSyncing) return;
    currentY = window.scrollY;
    targetY = window.scrollY;
  };

  const onAnchorClick = (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute('href');
    if (!hash || hash === '#') return;
    const dest = document.querySelector(hash);
    if (!dest) return;

    event.preventDefault();
    currentY = window.scrollY;
    targetY = Math.max(
      0,
      Math.min(getMaxScroll(), dest.getBoundingClientRect().top + window.scrollY)
    );
    if (!rafId) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const onHeroDragSync = (event) => {
    isPointerSyncing = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    const y = event.detail?.top ?? window.scrollY;
    currentY = y;
    targetY = y;
    window.scrollTo(0, y);
    isPointerSyncing = false;
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScrollSync, { passive: true });
  document.addEventListener('click', onAnchorClick);
  window.addEventListener('marengo:scroll-sync', onHeroDragSync);

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScrollSync);
    document.removeEventListener('click', onAnchorClick);
    window.removeEventListener('marengo:scroll-sync', onHeroDragSync);
  };
}

