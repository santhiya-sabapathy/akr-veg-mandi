/** The hero basket's outline, shared by the woven model and the physics bake (scripts/bake-hero-drop.mjs). */
export const RX = 3, RZ = 2.45, H = 2.15, FLOOR = 0.7;
/** Width at height y, as a share of the rim: a bowl that opens quickly, then rises almost straight. */
export const flare = (y) => 0.66 + 0.34 * Math.pow(Math.max(0, y) / H, 0.72);
