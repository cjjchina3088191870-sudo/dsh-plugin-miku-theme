import test from 'node:test';
import assert from 'node:assert/strict';
import {acquireHost} from '../integrated/src/host-entry.mjs';
import {apply as applyBuiltHost} from '../lib/index.js';

function fakeRoot() {
  const state = {plugins: 0, disposed: 0};
  state.root = {
    plugin(plugin) {
      state.plugins++;
      assert.equal(plugin.name, 'ekko-skins-shared-host-v2');
      return {dispose() { state.disposed++; }};
    },
  };
  return state;
}

test('shared host resolves the Cordis 4.2 root symbol without reading ctx.root', () => {
  const state = fakeRoot();
  let cleanup;
  const ctx = {
    [Symbol.for('cordis.root')]: state.root,
    get root() { throw new Error('cannot get property "root" without inject'); },
    effect(fn) { cleanup = fn(); },
  };
  const lease = acquireHost(ctx, {defaultSkin: 'miku'});
  assert.equal(typeof lease.dispose, 'function');
  assert.equal(state.plugins, 1);
  cleanup();
  assert.equal(state.disposed, 1);
});

test('shared host keeps the legacy ctx.root fallback for older DSH releases', () => {
  const state = fakeRoot();
  let cleanup;
  const ctx = {
    root: state.root,
    effect(fn) { cleanup = fn(); },
  };
  assert.equal(typeof acquireHost(ctx, {defaultSkin: 'miku'}).dispose, 'function');
  assert.equal(state.plugins, 1);
  cleanup();
  assert.equal(state.disposed, 1);
});

test('the publishable host bundle mounts with the Cordis 4.2 root symbol', () => {
  const state = fakeRoot();
  let cleanup;
  const ctx = {
    [Symbol.for('cordis.root')]: state.root,
    get root() { throw new Error('cannot get property "root" without inject'); },
    effect(fn) { cleanup = fn(); },
    inject() {},
  };
  applyBuiltHost(ctx);
  assert.equal(state.plugins, 1);
  cleanup();
  assert.equal(state.disposed, 1);
});
