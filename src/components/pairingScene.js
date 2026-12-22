import { MathUtils } from 'three';
import { makePiece } from './pieces';
import { suites } from './pairings';

const { lerp, smoothstep } = MathUtils;

export function pairingScene(scene, surface, progress) {
  const groups = suites.map(({ main, pair }) => {
    const centre = makePiece(main),
      ears = makePiece(pair, true);
    scene.add(centre.pivot, ears.pivot);
    return { centre, ears };
  });
  const parent = surface.parentElement;
  const slots = [...parent.querySelectorAll('.suite-rail button')];
  let width,
    height,
    compact,
    upper,
    stage,
    spacing,
    slotY,
    active = -1;
  function resize(w, h) {
    width = w;
    height = h;
    upper = Math.round(Math.min(144, h * 0.28));
    stage = h - upper;
    compact = w / stage < 1.48;
    spacing = Math.min(w * 0.305, 330);
    slotY = height / 2 - (upper + 24) / 2;
    parent.style.setProperty('--rail-height', upper + 'px');
    parent.style.setProperty('--slot-width', spacing + 'px');
    parent.style.setProperty(
      '--level',
      upper + stage * (compact ? 0.78 : 0.5) + 'px',
    );
    for (const { centre, ears } of groups) {
      centre.large = Math.min(
        (w * (compact ? 0.8 : 0.485)) / centre.size.x,
        (stage * (compact ? 0.52 : 0.86)) / centre.size.y,
      );
      centre.mini = Math.min(
        (spacing * 0.42) / centre.size.x,
        ((upper - 36) * 0.86) / centre.size.y,
      );
      ears.large = Math.min(
        (stage * (compact ? 0.276 : 0.49)) / ears.size.y,
        (w * (compact ? 0.5 : 0.22)) / ears.size.x,
      );
      ears.mini = Math.min(
        ((upper - 36) * 0.67) / ears.size.y,
        (spacing * 0.26) / ears.size.x,
      );
      ears.distance = compact
        ? w * 0.232
        : Math.min(
            w * 0.371,
            centre.large * centre.size.x * 0.54 + stage * 0.445,
          );
    }
  }
  function isEar(x, y) {
    const current = groups[active];
    return compact
      ? y > upper + stage * 0.59
      : Math.abs(x - width / 2) > current?.ears.distance * 0.73;
  }
  function draw(t, rotation, tilt, earRotation, velocity) {
    const position = progress.get();
    const next = MathUtils.clamp(Math.round(position), 0, 2);
    const changed = active !== next;
    active = next;
    let strength = 0,
      radius = 0,
      niche = 0;
    groups.forEach(({ centre, ears }, i) => {
      // Each journey runs in both directions. The curved horizontal path keeps
      // the centre slot clear while adjacent sets pass each other.
      const distance = Math.abs(position - i);
      const f =
        1 -
        smoothstep(distance, position < 0 ? 0 : 0.2, position < 0 ? 1 : 0.8);
      const lane = Math.min(width * 0.235, spacing * 1.03);
      const slot = (i - 1) * spacing;
      const pass = i === 1 ? Math.sign(1 - position) : i - 1;
      const split = smoothstep(
        f,
        compact ? 0.05 : 0.19,
        compact ? 0.372 : 0.49,
      );
      const merge = smoothstep(f, 0.54, 0.99);
      const x = lerp(slot, pass * lane, split) * (1 - merge);
      const drop = f + 0.13 * Math.sin(Math.PI * f) * smoothstep(f, 0.18, 0.57);
      const control = smoothstep(f, 0.55, 1);
      const y = height / 2 - upper - stage * (compact ? 0.314 : 0.5);
      const scale = lerp(centre.mini, centre.large, f ** 2.1);
      centre.pivot.position.set(x, lerp(slotY, y, drop), 0);
      centre.pivot.scale.setScalar(scale);
      centre.pivot.rotation.set(
        tilt * control + Math.sin(t * 0.82) * 0.04,
        rotation * control +
          Math.sin(t * 0.62) * 0.105 +
          (i - position) * f * 0.64,
        0,
        'YXZ',
      );
      // On phones the earrings start beside the necklace and trail it down.
      const compactDrop = smoothstep(f, 0.24, 0.77);
      const spread = compact
        ? lerp(spacing * 0.306, width * 0.232, f ** 1.35)
        : lerp(spacing * 0.306, ears.distance, f ** 1.91);
      const earScale = lerp(ears.mini, ears.large, f ** 2.35);
      ears.pivot.position.set(
        x,
        lerp(
          slotY,
          height / 2 -
            upper -
            stage * (compact ? lerp(0.314, 0.78, compactDrop) : 0.5),
          drop,
        ),
        0,
      );
      ears.pivot.scale.setScalar(earScale);
      if (f > 0 || !centre.resting) {
        centre.update(t, 0, velocity * f);
        ears.spread(
          spread / earScale,
          earRotation * control + 0.12 * Math.sin(t * 0.8),
        );
        ears.update(t, 0, velocity * f);
      }
      centre.resting = f === 0;
      slots[i].style.setProperty('--mark', smoothstep(f, 0.24, 0.73));
      if (i === active) {
        radius = ears.distance;
        niche = ears.large * ears.size.y * (i === 1 ? 1.35 : 1.12);
        strength = smoothstep(f, 0.77, 1);
      }
    });
    parent.style.setProperty('--radius', radius + 'px');
    parent.style.setProperty('--niche', Math.min(niche, radius * 1.55) + 'px');
    parent.style.setProperty('--arch', strength * 0.48);
    return changed;
  }
  function dispose() {
    for (const { centre, ears } of groups) {
      scene.remove(centre.pivot, ears.pivot);
      centre.dispose();
      ears.dispose();
    }
  }
  return { draw, resize, isEar, dispose };
}
