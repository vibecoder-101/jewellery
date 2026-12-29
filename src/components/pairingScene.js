import { suites } from './pairings';
import { pairingLayout } from './pairingLayout';

export function pairingScene(scene, id, makePiece) {
  const suite = suites.find((s) => s.main === id);
  const centre = makePiece(id);
  const ears = makePiece(suite.pair, true);
  scene.add(centre.pivot, ears.pivot);
  let width, height, layout, inspectionTime;

  function resize(w, h) {
    width = w;
    height = h;
    layout = pairingLayout(w, h, centre.size, ears.size, 0);
  }

  function draw(t, state, enter, progress) {
    layout = pairingLayout(width, height, centre.size, ears.size, progress);
    const { necklaceScale, necklaceY, earScale, earY, spread, arc } = layout;
    const { rotation, tilt, earRotation, swing, earrings, inspected } = state;
    if (inspected) inspectionTime ??= t;
    const drift = inspected
      ? Math.exp(-Math.max(0, t - inspectionTime) / 0.18)
      : 1;
    centre.pivot.visible = necklaceScale > 0;
    centre.pivot.scale.setScalar(necklaceScale);
    centre.pivot.position.y = necklaceY - height * 0.02 * enter;
    centre.pivot.rotation.set(
      tilt + Math.sin(t * 0.82) * 0.03 * drift,
      rotation + Math.sin(t * 0.62) * 0.09 * drift - 0.16 * enter - arc * 0.26,
      0,
      'YXZ',
    );
    centre.update(t, 0, earrings ? 0 : swing);
    ears.pivot.scale.setScalar(earScale);
    ears.pivot.position.y = earY - height * 0.012 * enter;
    ears.spread(
      (spread / earScale) * (1 + 0.035 * enter),
      earRotation + 0.1 * Math.sin(t * 0.8) * drift + 0.13 * enter + arc * 0.32,
    );
    ears.update(t, 0, earrings ? swing : 0);
  }

  function dispose() {
    scene.remove(centre.pivot, ears.pivot);
    centre.dispose();
    ears.dispose();
  }
  return {
    draw,
    resize,
    isEar(x, y) {
      const dx = Math.abs(x - width / 2);
      const dy = height / 2 - y;
      const { necklaceY, necklaceScale, earY, spread } = layout;
      if (!necklaceScale) return true;
      if (
        dx <= centre.size.x * necklaceScale * 0.5 &&
        Math.abs(dy - necklaceY) <= centre.size.y * necklaceScale * 0.5
      ) return false;
      return Math.hypot(dx - spread, dy - earY) < Math.hypot(dx, dy - necklaceY);
    },
    dispose,
  };
}
