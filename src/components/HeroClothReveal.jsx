import { useEffect, useRef, useState } from 'react';
import { createClothRenderer } from '../utils/clothRenderer.js';

const smooth = (start, end, value) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

export default function HeroClothReveal({ progress, reducedMotion }) {
  const sourceRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const liftRef = useRef(0);
  const [meshReady, setMeshReady] = useState(false);

  // Immediate scroll response from 0 -> 0.49; cloth settles onto the floor beside the rear corner
  const lift = smooth(0.0, 0.49, progress);
  const side = reducedMotion ? Number(progress >= 0.53) : smooth(0.47, 0.60, progress);
  const front = reducedMotion ? Number(progress >= 0.81) : smooth(0.75, 0.88, progress);
  const covered = reducedMotion ? progress < 0.25 : side < 1;

  useEffect(() => {
    if (reducedMotion) return undefined;
    const source = sourceRef.current;
    const canvas = canvasRef.current;
    let renderer;
    let setupFrame;

    const setup = () => {
      if (!source.complete || !source.naturalWidth || renderer) return;
      renderer = createClothRenderer(canvas, source);
      rendererRef.current = renderer;
      if (renderer) {
        renderer.draw(liftRef.current, performance.now() / 1000);
        setMeshReady(true);
      }
    };
    const onContextLost = (event) => {
      event.preventDefault();
      renderer?.dispose();
      renderer = null;
      rendererRef.current = null;
      setMeshReady(false);
    };
    source.addEventListener('load', setup);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', setup);
    setupFrame = requestAnimationFrame(setup);
    return () => {
      cancelAnimationFrame(setupFrame);
      source.removeEventListener('load', setup);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', setup);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    liftRef.current = lift;
    rendererRef.current?.draw(lift, performance.now() / 1000);
  }, [lift, meshReady]);

  // Keep subtle continuous linen breath active whenever the cloth is visible in frame
  useEffect(() => {
    if (reducedMotion || !meshReady || !covered) return undefined;
    let frameId = 0;
    const tick = (now) => {
      rendererRef.current?.draw(liftRef.current, now / 1000);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [reducedMotion, meshReady, covered]);

  return (
    <div
      className="hero-gallery absolute inset-0 overflow-hidden"
      data-reveal-state={reducedMotion ? 'still' : meshReady ? 'mesh' : 'fallback'}
      data-camera={front >= 0.5 ? 'front' : side >= 0.5 ? 'side' : 'rear'}
    >
      <div
        className="hero-gallery__shot"
        style={{
          visibility: side === 1 ? 'hidden' : 'visible',
          transform: reducedMotion ? 'none' : `scale(${1.02 + progress * 0.028})`,
        }}
      >
        <img
          data-editable="home-hero-rear-image"
          src="/images/hero-rear-unveiled.webp"
          alt="Midnight blue Marengo Solare GT seen from a low rear three-quarter angle"
          className="hero-gallery__media"
          fetchPriority="high"
          draggable={false}
        />
        <img
          data-editable="home-hero-veil-image"
          src="/images/hero-veil-01.webp"
          alt="The Marengo grand tourer draped in ivory linen"
          className="hero-gallery__media hero-gallery__reflection"
          draggable={false}
          style={{
            opacity: reducedMotion ? Number(covered) : 1 - smooth(0.05, 0.36, progress),
          }}
        />
        <div className="hero-gallery__fabric" style={{ visibility: covered ? 'visible' : 'hidden' }}>
          {/* This editable image is the canonical texture source. Its load event
              refreshes the mesh after replacement; without WebGL it lifts in CSS. */}
          <img
            ref={sourceRef}
            data-editable="home-hero-cloth-image"
            src="/images/hero-linen-cutout.webp"
            alt="An ivory linen cover lifting and rippling above the car"
            className="hero-gallery__media"
            draggable={false}
            style={{
              opacity: meshReady && !reducedMotion ? 0 : 1,
              transform:
                !meshReady && !reducedMotion
                  ? `translate(${lift * 16}%, ${lift * 20}%) scale(${1 - lift * 0.44}, ${1 - lift * 0.62})`
                  : 'none',
            }}
          />
          {!reducedMotion && (
            <canvas
              ref={canvasRef}
              className="hero-gallery__cloth-mesh"
              aria-hidden="true"
              style={{ visibility: meshReady ? 'visible' : 'hidden' }}
            />
          )}
        </div>
      </div>

      <div
        className="hero-gallery__shot"
        style={{
          opacity: side,
          visibility: side > 0 && front < 1 ? 'visible' : 'hidden',
          transform: reducedMotion
            ? 'none'
            : `translateX(${(0.67 - progress) * 2.8}%) scale(${1.045 - side * 0.01})`,
        }}
      >
        <img
          data-editable="home-hero-side-image"
          src="/images/hero-side-unveiled.webp"
          alt="The blue Solare GT in profile, showing its long bonnet, tan cabin, and wire wheels"
          className="hero-gallery__media"
          draggable={false}
        />
      </div>

      <div
        className="hero-gallery__shot"
        style={{
          opacity: front,
          visibility: front > 0 ? 'visible' : 'hidden',
          transform: reducedMotion
            ? 'none'
            : `scale(${1.06 - smooth(0.75, 1, progress) * 0.06})`,
        }}
      >
        <img
          data-editable="home-hero-unveiled-image"
          src="/images/hero-finale-angle.webp"
          alt="Low front hero angle of the unveiled midnight blue Marengo Solare GT with its linen cover resting on the marble floor"
          className="hero-gallery__media"
          draggable={false}
        />
      </div>
    </div>
  );
}
