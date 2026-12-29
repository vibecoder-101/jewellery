import { suites } from './pairings';

export function pairingScene(scene, id, makePiece) {
  const suite = suites.find((s) => s.main === id);
  const centre = makePiece(id);
  const ears = makePiece(suite.pair, true);
  scene.add(centre.pivot, ears.pivot);
  let width, height, distance, inspectionTime;

  function resize(w, h) {
    width = w;
    height = h;
    centre.pivot.scale.setScalar(
      Math.min((w * 0.56) / centre.size.x, (h * 0.92) / centre.size.y),
    );
    const scale = Math.min((w * 0.145) / ears.size.x, (h * 0.46) / ears.size.y);
    ears.pivot.scale.setScalar(scale);
    distance = (w * 0.39) / scale;
  }

  function draw(t, state, enter) {
    const { rotation, tilt, earRotation, swing, earrings, inspected } = state;
    if (inspected) inspectionTime ??= t;
    const drift = inspected
      ? Math.exp(-Math.max(0, t - inspectionTime) / 0.18)
      : 1;
    centre.pivot.position.y = -height * 0.02 * enter;
    centre.pivot.rotation.set(
      tilt + Math.sin(t * 0.82) * 0.03 * drift,
      rotation + Math.sin(t * 0.62) * 0.09 * drift - 0.16 * enter,
      0,
      'YXZ',
    );
    centre.update(t, 0, earrings ? 0 : swing);
    ears.pivot.position.y = -height * 0.012 * enter;
    ears.spread(
      distance * (1 + 0.035 * enter),
      earRotation + 0.1 * Math.sin(t * 0.8) * drift + 0.13 * enter,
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
    isEar: (x) => Math.abs(x - width / 2) > width * 0.3,
    dispose,
  };
}
