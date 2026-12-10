"use strict";
/** Pure helpers for validating and restoring saved window bounds. */
const MIN_WIDTH = 1024;
const MIN_HEIGHT = 650;
const defaultWindowState = Object.freeze({ width: 1440, height: 900 });

function sanitizeWindowState(state) {
  if (!state || typeof state !== 'object') return { ...defaultWindowState };
  const result = {};
  for (const key of ['width', 'height', 'x', 'y']) {
    if (Number.isInteger(state[key]) && Math.abs(state[key]) < 20000) result[key] = state[key];
  }
  result.width = Math.max(MIN_WIDTH, Math.min(3840, result.width || 1440));
  result.height = Math.max(MIN_HEIGHT, Math.min(2160, result.height || 900));
  if (state.isMaximized === true) result.isMaximized = true;
  return result;
}

/** True when the window's top-left corner is inside at least one display. */
function isVisibleOnDisplays(bounds, displays) {
  return displays.some(({ workArea: a }) =>
    bounds.x >= a.x && bounds.y >= a.y &&
    bounds.x < a.x + a.width && bounds.y < a.y + a.height);
}

module.exports = { defaultWindowState, sanitizeWindowState, isVisibleOnDisplays, MIN_WIDTH, MIN_HEIGHT };
