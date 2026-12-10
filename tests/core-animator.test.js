import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagSequence, Animator } from '../src/core/animator.js';

const sprite = {
  id: 'test',
  frames: [100, 100, 100, 100, 50, 50, 50, 200, 200].map((ms) => ({ ms })),
  tags: {
    idle: { from: 0, to: 3, dir: 'pingpong' },
    hop: { from: 4, to: 6, dir: 'forward' },
    back: { from: 4, to: 6, dir: 'reverse' },
    still: { from: 7, to: 7, dir: 'forward' },
    two: { from: 7, to: 8, dir: 'pingpong' },
  },
};

function run(anim, steps, dt) {
  const out = [anim.frame];
  for (let i = 0; i < steps; i++) out.push(anim.update(dt).frame);
  return out;
}

test('tagSequence: forward, reverse from `to`, Aseprite pingpong without repeated ends', () => {
  assert.deepEqual(tagSequence(4, 6, 'forward'), [4, 5, 6]);
  assert.deepEqual(tagSequence(4, 6, 'reverse'), [6, 5, 4]);
  assert.deepEqual(tagSequence(0, 3, 'pingpong', true), [0, 1, 2, 3, 2, 1]);
  assert.deepEqual(tagSequence(0, 3, 'pingpong', false), [0, 1, 2, 3, 2, 1, 0]);
  assert.deepEqual(tagSequence(5, 5, 'pingpong'), [5]);
  assert.deepEqual(tagSequence(7, 8, 'pingpong', true), [7, 8]);
});

test('looping pingpong plays 0,1,2,3,2,1,0,1,...', () => {
  const a = new Animator(sprite).play('idle');
  assert.deepEqual(run(a, 9, 100), [0, 1, 2, 3, 2, 1, 0, 1, 2, 3]);
});

test('per-frame durations come from the sprite frames', () => {
  const a = new Animator(sprite).play('hop');
  a.update(49);
  assert.equal(a.frame, 4);
  a.update(1);
  assert.equal(a.frame, 5);
  a.update(120); // 50 to finish frame 5, 50 for frame 6 → back to 4, 20 into it
  assert.equal(a.frame, 4);
});

test('reverse starts from the last frame', () => {
  const a = new Animator(sprite).play('back');
  assert.deepEqual(run(a, 3, 50), [6, 5, 4, 6]);
});

test('one-shot stops on the last frame and calls onEnd once', () => {
  let ended = 0;
  const a = new Animator(sprite).play('hop', { loop: false, onEnd: () => ended++ });
  run(a, 10, 50);
  assert.equal(a.done, true);
  assert.equal(a.frame, 6);
  assert.equal(ended, 1);
  const b = new Animator(sprite).play('idle', { loop: false });
  assert.deepEqual(run(b, 8, 100), [0, 1, 2, 3, 2, 1, 0, 0, 0]);
  assert.equal(b.done, true);
});

test('speed scales time; large dt skips several frames', () => {
  const a = new Animator(sprite).play('hop', { speed: 2 });
  a.update(25);
  assert.equal(a.frame, 5);
  const b = new Animator(sprite).play('idle');
  b.update(350);
  assert.equal(b.frame, 3);
});

test('missing tag falls back to idle (warns once), or frame 0 without idle', () => {
  const warns = [];
  const orig = console.warn;
  console.warn = (m) => warns.push(m);
  try {
    const a = new Animator(sprite).play('nope');
    assert.equal(a.frame, 0);
    assert.deepEqual(run(a, 3, 100), [0, 1, 2, 3]);
    new Animator(sprite).play('nope');
    const noIdle = { id: 'x', frames: [{ ms: 100 }, { ms: 100 }], tags: { a: { from: 1, to: 1 } } };
    const b = new Animator(noIdle).play('zzz');
    assert.equal(b.frame, 0);
  } finally {
    console.warn = orig;
  }
  assert.equal(warns.length, 2);
});

test('setSprite keeps tag and position (recoloured copy)', () => {
  const a = new Animator(sprite).play('idle');
  a.update(250);
  const copy = { ...sprite, id: 'copy' };
  a.setSprite(copy);
  assert.equal(a.sprite, copy);
  assert.equal(a.frame, 2);
  a.update(50);
  assert.equal(a.frame, 3);
});
