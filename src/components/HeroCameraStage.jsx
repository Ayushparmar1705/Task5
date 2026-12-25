import { useEffect, useRef, useState } from 'react';
import useCameraOrbit from '../hooks/useCameraOrbit.js';
import { getHeroCameraPose, HERO_STILL } from '../utils/heroMotion.js';

export default function HeroCameraStage({ progress, reducedMotion }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth || 1344,
    height: window.innerHeight || 756,
  }));
  const [engine, setEngine] = useState('css');
  const [failed, setFailed] = useState(false);
  const live = !reducedMotion && engine === 'webgl';
  const orbit = useCameraOrbit(containerRef, progress, live);
  const pose = getHeroCameraPose(progress, orbit, viewport.width / viewport.height);

  useEffect(() => {
    const element = containerRef.current;
    const observer = new ResizeObserver(() => {
      const width = Math.max(1, element.clientWidth);
      const height = Math.max(1, element.clientHeight);
      setViewport((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;
    // A fresh canvas per scene: a disposed WebGL context cannot be reused.
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-gallery__canvas block h-full w-full';
    canvasRef.current.append(canvas);
    let disposed = false;

    const onContextLost = () => {
      sceneRef.current = null;
      setEngine('css');
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    import('../utils/heroScene.js')
      .then(({ createHeroScene }) => (disposed ? null : createHeroScene(canvas)))
      .then((scene) => {
        if (!scene) return;
        if (disposed) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        setEngine('webgl');
      })
      .catch(() => {
        if (!disposed) setFailed(true); // the still stays in place
      });

    return () => {
      disposed = true;
      canvas.removeEventListener('webglcontextlost', onContextLost);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      canvas.remove();
      setEngine('css');
    };
  }, [reducedMotion]);

  // A page reloaded part-way down must not flash the opening angle before its own.
  const showStill = live || reducedMotion || failed || progress < 0.01;

  // Nothing runs between frames: the scene is drawn only when the camera has moved.
  useEffect(() => {
    if (live) sceneRef.current?.render(pose, viewport.width, viewport.height);
  }, [pose, viewport, live]);

  return (
    <div
      ref={containerRef}
      className="hero-gallery absolute inset-0 overflow-hidden bg-[var(--color-background)]"
      data-reveal-state={reducedMotion ? 'still' : 'camera'}
      data-camera={pose.phase}
      data-camera-angle={Math.round(pose.angle)}
      data-camera-distance={pose.distance.toFixed(2)}
      data-camera-engine={reducedMotion ? 'still' : engine}
    >
      {/* The opening view for first paint, reduced motion, accessibility and browsers without WebGL */}
      <div className="hero-gallery__shot absolute inset-0 z-[1]" style={{ opacity: showStill ? 1 : 0 }}>
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={HERO_STILL.tall} />
          <img
            data-editable="home-hero-unveiled-image"
            src={HERO_STILL.wide}
            alt="Midnight blue Marengo Solare GT in a stone gallery"
            className="hero-gallery__media absolute inset-0 block h-full w-full object-cover object-center"
            fetchPriority="high"
            decoding="async"
            draggable={false}
          />
        </picture>
      </div>

      {!reducedMotion && (
        <div
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] transition-opacity duration-500"
          style={{ opacity: live ? 1 : 0 }}
        />
      )}

      {/* Soft lens vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-[4] opacity-20"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 78% 70% at 50% 50%, transparent 50%, var(--color-background) 100%)',
        }}
      />
    </div>
  );
}
