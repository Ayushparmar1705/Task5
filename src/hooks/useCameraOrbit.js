import { useEffect, useRef, useState } from 'react';
import { dampTowards, ORBIT } from '../utils/heroMotion.js';

const REST = { turn: 0, lift: 0, zoom: 1 };
const KEYS = Object.keys(REST);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Drag to look around the car, pinch or Ctrl + wheel to move closer. A plain wheel keeps
// scrolling the page, and scrolling returns the camera to its path.
export default function useCameraOrbit(containerRef, progress, enabled) {
  const [orbit, setOrbit] = useState(REST);
  const goal = useRef({ ...REST });
  const motion = useRef(null);
  const wakeRef = useRef(null);
  const progressRef = useRef(progress);

  useEffect(() => {
    const stage = containerRef.current?.parentElement;
    if (!enabled || !stage) return undefined;
    const state = Object.fromEntries(KEYS.map((key) => [key, { position: REST[key], velocity: 0 }]));
    motion.current = state;
    goal.current = { ...REST };
    const pointers = new Map();
    let frame = null;
    let last = 0;
    let pinch = 0;

    const step = (now) => {
      const dt = Math.min(0.064, Math.max(0, (now - last) / 1000));
      last = now;
      let moving = false;
      for (const key of KEYS) {
        const scale = key === 'turn' ? 90 : 1;
        state[key] = dampTowards(state[key].position, state[key].velocity, goal.current[key], dt, 9);
        const settled =
          Math.abs(state[key].position - goal.current[key]) < 0.0003 * scale &&
          Math.abs(state[key].velocity) < 0.002 * scale;
        if (settled) state[key] = { position: goal.current[key], velocity: 0 };
        else moving = true;
      }
      setOrbit(Object.fromEntries(KEYS.map((key) => [key, state[key].position])));
      frame = moving ? window.requestAnimationFrame(step) : null;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = window.requestAnimationFrame(step);
    };
    wakeRef.current = wake;
    const zoomBy = (factor) => {
      goal.current.zoom = clamp(goal.current.zoom * factor, ORBIT.minZoom, ORBIT.maxZoom);
      wake();
    };
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onDown = (event) => {
      if (event.button || event.target.closest('a, button')) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      stage.setPointerCapture(event.pointerId);
      if (pointers.size === 2) pinch = spread();
    };
    const onMove = (event) => {
      const from = pointers.get(event.pointerId);
      if (!from) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const next = spread();
        if (pinch > 0 && next > 0) zoomBy(pinch / next);
        pinch = next;
        return;
      }
      goal.current.turn -= ((event.clientX - from.x) / stage.clientWidth) * 200;
      goal.current.lift = clamp(
        goal.current.lift + ((event.clientY - from.y) / stage.clientHeight) * 2.6,
        ORBIT.minHeight - 1.35,
        ORBIT.maxHeight - 0.8
      );
      wake();
    };
    const onUp = (event) => pointers.delete(event.pointerId);
    const onWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomBy(Math.exp(clamp(event.deltaY, -120, 120) * 0.0016));
    };
    const onTouchMove = (event) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      window.cancelAnimationFrame(frame);
      wakeRef.current = null;
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('touchmove', onTouchMove);
      setOrbit(REST);
    };
  }, [containerRef, enabled]);

  // Scrolling hands the camera back to its path, by the shortest way round.
  useEffect(() => {
    const travelled = Math.abs(progress - progressRef.current);
    progressRef.current = progress;
    if (!travelled || !wakeRef.current) return;
    const current = goal.current;
    if (current.turn === 0 && current.lift === 0 && current.zoom === 1) return;
    const laps = Math.round(current.turn / 360) * 360;
    if (laps) {
      motion.current.turn.position -= laps;
      current.turn -= laps;
    }
    const keep = Math.exp(-travelled * 14);
    current.turn = Math.abs(current.turn) < 0.2 ? 0 : current.turn * keep;
    current.lift = Math.abs(current.lift) < 0.004 ? 0 : current.lift * keep;
    current.zoom = Math.abs(current.zoom - 1) < 0.004 ? 1 : 1 + (current.zoom - 1) * keep;
    wakeRef.current();
  }, [progress]);

  return enabled ? orbit : REST;
}
