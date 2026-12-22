/**
 * Computes normalized 0..1 scroll progress through a sticky container element.
 * Returns 0 before the element enters its sticky phase and 1 once scrolled past.
 */
export function getStickySectionProgress(element) {
  if (!element) return 0;
  const rect = element.getBoundingClientRect();
  const scrollableDistance = element.offsetHeight - window.innerHeight;
  if (scrollableDistance <= 0) return 0;
  const raw = -rect.top / scrollableDistance;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Formats normalized 0..1 reel progress into timecode HH:MM:SS (or MM:SS:FF style).
 */
export function formatReelTimecode(progress) {
  const totalFrames = Math.round(Math.max(0, Math.min(1, progress)) * 20 * 24);
  const seconds = Math.floor(totalFrames / 24);
  const frames = totalFrames % 24;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `00:${String(mins * 60 + secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

/**
 * Returns true if the user prefers reduced motion.
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
