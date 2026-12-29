function ease(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

// One path for the lightweight preview, the live models and the turn sheets.
// Coordinates are relative to the centre of the stage, with positive Y up.
export function pairingLayout(width, height, necklace, ear, progress) {
  const lift = ease((progress - 0.04) / 0.77);
  const gather = ease((progress - 0.1) / 0.8);
  const arc = Math.sin(Math.PI * gather);
  const initial = Math.min((width * 0.145) / ear.x, (height * 0.46) / ear.y);
  const focus = Math.min((width * 0.305) / ear.x, (height * 0.82) / ear.y);
  const scale = Math.min(
    (width * 0.56) / necklace.x,
    (height * 0.92) / necklace.y,
  );
  return {
    necklaceScale: scale * (1 - lift),
    necklaceY: height * 0.4 * lift,
    earScale: initial + (focus - initial) * gather,
    earY: -height * 0.085 * arc,
    spread: width * 0.39 * (1 - gather) + focus * ear.x * 0.76 * gather,
    arc,
  };
}
