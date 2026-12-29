import { Group } from 'three';

// Model bounds and the square camera width used for each 6 × 4 turn sheet.
import bounds from './bounds.json';

export function makeTurn(id, paired = false) {
  const [x, y, width] = bounds[id];
  const image = new Image();
  image.src = '/turns/' + id + '.webp';
  const pivot = new Group();
  let offset = 0,
    angle = 0;
  pivot.userData.isReady = () => image.complete;
  pivot.userData.paint = (ctx) => {
    if (!image.complete || !image.naturalWidth) return;
    const d = image.naturalWidth / 6;
    const size = width * pivot.scale.x;
    const yaw = paired ? angle : pivot.rotation.y;
    const frame = ((((yaw * 12) / Math.PI) % 24) + 24) % 24;
    function stamp(side) {
      const left = pivot.position.x + side * offset * pivot.scale.x - size / 2;
      const top = -pivot.position.y - size / 2;
      const n = Math.round(frame) % 24;
      ctx.drawImage(
        image,
        (n % 6) * d,
        Math.floor(n / 6) * d,
        d,
        d,
        left,
        top,
        size,
        size,
      );
    }
    if (paired) {
      stamp(-1);
      stamp(1);
    } else stamp(0);
  };
  return {
    pivot,
    size: { x, y },
    spread(distance, rotation) {
      offset = distance;
      angle = rotation;
    },
    update() {},
    dispose() {},
  };
}

export function turnRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let ratio = 1;
  return {
    setPixelRatio(value) {
      ratio = value;
    },
    setSize(w, h) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    },
    ready(scene) {
      return scene.children.every(
        (child) => child.userData.isReady?.() ?? true,
      );
    },
    render(scene) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, canvas.width / 2, canvas.height / 2);
      for (const child of scene.children) {
        if (child.visible) child.userData.paint?.(ctx);
      }
    },
    dispose() {},
  };
}
