// Resizing the WebGPU renderer lets its screen-sized multisampled colour and depth go at once. The galaxy shrinks its
// renderer while a story battle covers it and draws nothing until it is back, so buffers kept for the next frame
// stayed on the card for the whole battle.
import assert from 'node:assert/strict';

const { GPURenderer } = await import('../public/js/gpu/renderer.js');

function fakeRenderer() {
  const r = Object.create(GPURenderer.prototype),
    trash = [];
  r.ratio = 2;
  r.domElement = { width: 0, height: 0, style: {} };
  r.later = (...xs) => trash.push(...xs);
  return { r, trash };
}
const texture = () => ({
  destroyed: false,
  destroy() {
    this.destroyed = true;
  }
});
const screen = (r, w, h) => (r.canvasState = { w, h, color: texture(), depth: texture() });

{
  const { r, trash } = fakeRenderer();
  r.setSize(1710, 1074);
  const s = screen(r, r.domElement.width, r.domElement.height);
  r.setSize(1710, 1074);
  assert.equal(r.canvasState, s, 'the same size keeps them');
  r.setSize(1, 1, false);
  assert.equal(r.canvasState, null, 'a new size drops them');
  assert.ok(s.color.destroyed && s.depth.destroyed, 'and lets their textures go now');
  assert.equal(trash.length, 0);
  assert.deepEqual([r.domElement.width, r.domElement.height], [2, 2]);
}
{
  // a frame being recorded may still use them: they go after it is submitted
  const { r, trash } = fakeRenderer();
  r.setSize(800, 600);
  const s = screen(r, r.domElement.width, r.domElement.height);
  r.encoder = {};
  r.setSize(1, 1, false);
  assert.equal(r.canvasState, null);
  assert.ok(!s.color.destroyed && !s.depth.destroyed);
  assert.deepEqual(trash, [s.color, s.depth]);
}

console.log('gpu canvas release: screen buffers go when the renderer is resized');
