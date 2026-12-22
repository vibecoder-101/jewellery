import { useEffect, useRef } from 'react';
import * as T from 'three';
import { pairingScene } from './pairingScene';
import { makePiece } from './pieces';

// Long, bright reflection strips with dark gaps define the polished gold edges.
function studio() {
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

export default function CollectionCanvas({
  id,

  zoom = 1,
  turn = 0,
  progress,
  onFail,
  label,
}) {
  const canvas = useRef(null);
  const studioRef = useRef(null);
  const controls = useRef({ zoom, turn });
  useEffect(() => {
    controls.current = { zoom, turn };
  }, [zoom, turn]);
  useEffect(() => {
    const surface = canvas.current;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: surface,
        alpha: true,
        antialias: true,
      });
    } catch {
      onFail(true);
      return;
    }
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000);
    camera.position.z = 3000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;
    scene.environment = studio();
    const key = new T.DirectionalLight(0xfff1dd, 1.54);
    const edge = new T.DirectionalLight(0xffce87, 2.4);
    edge.position.set(-4, 2, -2);
    scene.add(key, edge, new T.HemisphereLight(0xfff5e2, 0x945731, 0.34));
    studioRef.current = { renderer, scene, camera, key };
    return () => {
      studioRef.current = null;
      scene.environment.dispose();
      renderer.dispose();
    };
  }, [onFail]);
  useEffect(() => {
    if (!studioRef.current) return;
    const { renderer, scene, camera, key } = studioRef.current;
    const surface = canvas.current;
    const gallery = progress ? pairingScene(scene, surface, progress) : null;
    const main = gallery ? null : makePiece(id);
    if (main) scene.add(main.pivot);
    let width, height, scale;
    function resize() {
      width = surface.clientWidth;
      height = surface.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      Object.assign(camera, {
        left: -width / 2,
        right: width / 2,
        top: height / 2,
        bottom: -height / 2,
      });
      camera.updateProjectionMatrix();
      if (gallery) gallery.resize(width, height);
      else
        scale = Math.min(
          (width * 0.86) / main.size.x,
          (height * 0.81) / main.size.y,
        );
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let movingPair = false,
      earYaw = 0,
      earRotation = 0;
    let pointer = null,
      x = 0,
      y = 0,
      yaw = 0,
      pitch = 0,
      rot = 0,
      tilt = 0,
      speed = 0,
      mag = 1;
    function down(e) {
      surface.setPointerCapture(e.pointerId);
      movingPair = gallery?.isEar(e.offsetX, e.offsetY);
      pointer = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      speed = 0;
    }
    function move(e) {
      if (pointer !== e.pointerId) return;
      const delta = (e.clientX - x) * 0.011;
      if (movingPair) earYaw += delta;
      else yaw += delta;
      speed = T.MathUtils.clamp(delta, -0.09, 0.09);
      if (!movingPair)
        pitch = T.MathUtils.clamp(pitch + (e.clientY - y) * 0.009, -1.45, 1.45);
      x = e.clientX;
      y = e.clientY;
    }
    function end() {
      pointer = null;
    }
    const handlers = {
      pointerdown: down,
      pointermove: move,
      lostpointercapture: end,
      pointercancel: end,
      webglcontextlost: () => onFail(true),
    };
    for (const [event, fn] of Object.entries(handlers))
      surface.addEventListener(event, fn);
    const inModal = !!surface.closest('[role="dialog"]');
    let raf,
      start,
      last = 0,
      disposed = false;
    function draw(now) {
      raf = requestAnimationFrame(draw);
      start ??= now;
      if (!inModal && document.body.style.overflow === 'hidden') return;
      const dt = Math.min(48, now - last) / 16.67;
      last = now;
      const still = reduced.matches;
      const time = still ? 0 : (now - start) * 0.001;
      const enter = still ? 0 : Math.max(0, 1 - time / 1.7) ** 2;

      if (pointer === null && !still) {
        speed *= 0.86 ** dt;
        if (movingPair) earYaw += speed * dt;
        else yaw += speed * dt;
      }
      const ease = still ? 1 : 1 - 0.83 ** dt;
      rot += (yaw + controls.current.turn * Math.PI - rot) * ease;
      tilt += (pitch - tilt) * ease;
      mag += (controls.current.zoom - mag) * ease;
      if (gallery) {
        earRotation += (earYaw - earRotation) * ease;
        if (gallery.draw(time, rot, tilt, earRotation, speed * 6)) {
          yaw = pitch = rot = tilt = earYaw = earRotation = speed = 0;
        }
      } else {
        const angle = rot + enter * -0.87 + Math.sin(time * 0.62) * 0.135;
        main.pivot.rotation.set(
          tilt + Math.sin(time * 0.82) * 0.058 + enter * 0.25,
          angle,
          enter * -0.12,
          'YXZ',
        );
        main.pivot.scale.setScalar(scale * mag * (1 - 0.19 * enter));
        surface.style.opacity = still ? 1 : Math.min(1, 0.15 + time * 2.35);
        main.pivot.position.y = -enter * height * 0.14;
        main.update(time, enter, speed * 6);
      }
      key.position.set(Math.sin(time * 0.76) * 5 + 1, 3, 4);
      renderer.render(scene, camera);
    }
    const visibility = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (!disposed && entry.isIntersecting && entry.intersectionRatio > 0)
          raf = requestAnimationFrame(draw);
      },
      { threshold: 0.001 },
    );
    visibility.observe(surface);
    return () => {
      disposed = true;
      visibility.disconnect();
      observer.disconnect();
      cancelAnimationFrame(raf);
      for (const [event, fn] of Object.entries(handlers))
        surface.removeEventListener(event, fn);
      if (main) {
        scene.remove(main.pivot);
        main.dispose();
      }
      gallery?.dispose();
    };
  }, [id, progress, onFail]);
  return (
    <canvas ref={canvas} className="collection-canvas" aria-label={label} />
  );
}
