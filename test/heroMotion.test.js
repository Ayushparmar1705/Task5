import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { advanceCameraMotion, easeCamera, getHeroCameraPose } from '../src/utils/heroMotion.js';

describe('hero camera movement', () => {
  it('travels the same distance at 30, 60, and 144 Hz', () => {
    const simulate = (fps) => {
      let motion = { position: 0, velocity: 0 };
      for (let frame = 0; frame < fps / 2; frame += 1) {
        motion = advanceCameraMotion(motion.position, motion.velocity, 1, 1 / fps);
      }
      return motion;
    };
    const baseline = simulate(60);
    for (const fps of [30, 144]) {
      const motion = simulate(fps);
      assert.ok(Math.abs(motion.position - baseline.position) < 1e-10);
      assert.ok(Math.abs(motion.velocity - baseline.velocity) < 1e-10);
    }
  });

  it('settles without overshooting and reverses smoothly when the target changes', () => {
    let motion = { position: 0, velocity: 0 };
    for (let frame = 0; frame < 60; frame += 1) {
      const next = advanceCameraMotion(motion.position, motion.velocity, 1, 1 / 60);
      assert.ok(next.position >= motion.position && next.position <= 1);
      motion = next;
    }
    assert.ok(motion.position > 0.9999);

    const reversed = advanceCameraMotion(motion.position, motion.velocity, 0, 1 / 60);
    assert.ok(Math.abs(reversed.position - motion.position) < 0.02, 'No jump on reversal');
    motion = reversed;
    for (let frame = 0; frame < 90; frame += 1) {
      motion = advanceCameraMotion(motion.position, motion.velocity, 0, 1 / 60);
      assert.ok(motion.position >= 0 && motion.position <= 1);
    }
    assert.ok(motion.position < 0.0001);
  });

  it('starts and stops gently and keeps each camera stop unobstructed', () => {
    assert.equal(easeCamera(0), 0);
    assert.equal(easeCamera(1), 1);
    assert.ok(easeCamera(0.01) < 0.00002);
    assert.ok(1 - easeCamera(0.99) < 0.00002);
    const rear = getHeroCameraPose(0.47);
    const side = getHeroCameraPose(0.67);
    const front = getHeroCameraPose(1);
    assert.equal(rear.side, 0);
    assert.equal(side.side, 1);
    assert.equal(side.front, 0);
    assert.equal(front.front, 1);
    assert.deepEqual([rear.activeCamera, side.activeCamera, front.activeCamera], ['rear', 'side', 'front']);
  });

  it('shows static, unblended views when reduced motion is enabled', () => {
    for (let i = 0; i <= 100; i += 1) {
      const pose = getHeroCameraPose(i / 100, true);
      assert.ok([0, 1].includes(pose.side));
      assert.ok([0, 1].includes(pose.front));
      assert.equal(pose.rearTransform, 'none');
      assert.equal(pose.sideTransform, 'none');
      assert.equal(pose.frontTransform, 'none');
    }
  });
});
