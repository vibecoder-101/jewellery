import * as T from 'three';
// Long, bright reflection strips with dark gaps define the polished gold edges.
export function studio() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const panel = (cx, cy, width, height) =>
        Math.exp(-(((u - cx) / width) ** 8 + ((v - cy) / height) ** 8));
      const light =
        0.023 +
        panel(0.18, 0.61, 0.048, 0.235) * 5 +
        panel(0.79, 0.51, 0.019, 0.32) * 9 +
        panel(0.5, 0.75, 0.22, 0.082) * 3 +
        panel(0.34, 0.28, 0.095, 0.029) * 3 +
        panel(0.96, 0.45, 0.048, 0.17) * 3;
      data.set([light, light * 0.963, light * 0.91, 1], 4 * (y * w + x));
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

