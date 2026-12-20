// Minimal stand-ins for lambda.scene animation helpers. Radiant clips become
// plain descriptions that the three.js viewer maps onto its own animation.
export const track = (path, times, values, kind = 'number') => ({ path, times, values, kind });
export const clip = (name, tracks, options = {}) => ({ name, tracks, ...options });
