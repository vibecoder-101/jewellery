import { use, useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { turnMotion } from './turnMotion';
import { pairingScene } from './pairingScene';
import { makePiece, ready } from './pieces';

import { studio } from './studio';
import { makeTurn, turnRenderer } from './modelTurns';

// If a second switch interrupts the fade, keep the blend already on screen.
function captureView(outgoing, surface) {
  const ctx = outgoing.getContext('2d');
  if (outgoing.width === surface.width && outgoing.height === surface.height) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = Number(outgoing.style.opacity);
    ctx.fillRect(0, 0, outgoing.width, outgoing.height);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.globalAlpha = Number(surface.style.opacity);
    ctx.drawImage(surface, 0, 0);
    ctx.restore();
  } else {
    outgoing.width = surface.width;
    outgoing.height = surface.height;
    ctx.drawImage(surface, 0, 0);
  }
  outgoing.style.opacity = '1';
}

export default function CollectionCanvas(props) {
  const loaded = use(ready);
  const [turns, setTurns] = useState(!loaded);
  return (
    <Stage key={String(turns)} {...props} turns={turns} onFail={setTurns} />
  );
}
function Stage({
  turns,
  id,
  zoom = 1,
  turn = 0,
  paired,
  onFail,
  label,
  onReady,
}) {
  const canvas = useRef(null);
  const snapshot = useRef(null);
  const studioRef = useRef(null);
  const controls = useRef({ zoom, turn });
  useEffect(() => {
    controls.current = { zoom, turn };
  }, [zoom, turn]);
  useEffect(() => {
    const surface = canvas.current;
    let renderer;
    try {
      renderer = turns
        ? turnRenderer(surface)
        : new T.WebGLRenderer({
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
    renderer.setPixelRatio(
      Math.min(Math.max(window.devicePixelRatio, 1.2), 1.75),
    );
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;
    if (!turns) scene.environment = studio();
    const key = new T.DirectionalLight(0xfff1dd, 1.54);
    const edge = new T.DirectionalLight(0xffce87, 2.4);
    edge.position.set(-4, 2, -2);
    scene.add(key, edge, new T.HemisphereLight(0xfff5e2, 0x945731, 0.34));
    studioRef.current = { renderer, scene, camera, key };
    return () => {
      studioRef.current = null;
      scene.environment?.dispose();
      renderer.dispose();
    };
  }, [onFail, turns]);
  useEffect(() => {
    if (!studioRef.current) return;
    const { renderer, scene, camera, key } = studioRef.current;
    const surface = canvas.current;
    const create = turns ? makeTurn : makePiece;
    const gallery = paired ? pairingScene(scene, id, create) : null;
    const main = gallery ? null : create(id);
    if (main) scene.add(main.pivot);
    let width, height, scale, staticFrame;
    function resize() {
      width = surface.clientWidth;
      height = surface.clientHeight;
      if (!width || !height) return;
      staticFrame = null;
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
          (width * 0.94) / main.size.x,
          (height * 0.94) / main.size.y,
        );
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = turnMotion(surface, gallery);
    const outgoing = snapshot.current;
    const fail = () => onFail(true);
    surface.addEventListener('webglcontextlost', fail);
    const inModal = !!surface.closest('[role="dialog"]');
    let raf,
      resumeTimer,
      last,
      start,
      time = 0,
      mag = 1,
      disposed = false,
      visible = false;
    function resume() {
      last = null;
      if (!disposed && visible) raf = requestAnimationFrame(draw);
    }
    function pauseDuringScroll() {
      if (!visible) return;
      cancelAnimationFrame(raf);
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(resume, 110);
    }
    if (paired)
      window.addEventListener('scroll', pauseDuringScroll, { passive: true });
    const fromPreview = !!onReady && outgoing?.width === 1;
    if (fromPreview) onReady(false);
    function draw(now) {
      raf = requestAnimationFrame(draw);
      if (!inModal && document.body.style.overflow === 'hidden') return;
      if (turns && !renderer.ready(scene)) return;
      const dt =
        last == null
          ? 1 / 60
          : Math.max(0.001, Math.min(0.048, (now - last) / 1000));
      last = now;
      const still = reduced.matches;
      const initial = start == null;
      start ??= now;
      const enter =
        still || fromPreview ? 0 : Math.max(0, 1 - (now - start) / 240) ** 3;
      const state = motion.advance(dt, still, controls.current.turn);
      if (
        still &&
        staticFrame &&
        state.rotation === staticFrame.rotation &&
        state.earRotation === staticFrame.earRotation &&
        state.tilt === staticFrame.tilt &&
        mag === controls.current.zoom
      )
        return;
      staticFrame = still ? state : null;
      time = still ? 0 : time + dt;
      if (gallery) {
        gallery.draw(time, state, enter);
      } else {
        mag +=
          (controls.current.zoom - mag) *
          (still ? 1 : 1 - Math.exp(-dt / 0.085));
        main.pivot.rotation.set(
          state.tilt,
          state.rotation - enter * 0.16,
          0,
          'YXZ',
        );
        main.pivot.scale.setScalar(scale * mag);
        main.update(time, enter, state.swing);
      }
      key.position.set(
        1.6 +
          Math.sin(time * 0.56) * 1.4 +
          Math.sin(state.rotation) * 1.6 -
          enter * 2.4,
        3 + state.tilt,
        4,
      );
      renderer.render(scene, camera);
      if (initial) onReady?.(true);
      if (enter || surface.style.opacity !== '1') {
        surface.style.opacity = String(1 - enter);
        if (outgoing && outgoing.width > 1) {
          outgoing.style.opacity = String(enter);
          if (!enter) outgoing.width = outgoing.height = 1;
        }
      }
    }
    const visibility = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        clearTimeout(resumeTimer);
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (paired && visible && (fromPreview || start != null))
          pauseDuringScroll();
        else resume();
      },
      { threshold: 0.001 },
    );
    visibility.observe(surface);
    return () => {
      disposed = true;
      visibility.disconnect();
      observer.disconnect();
      clearTimeout(resumeTimer);
      window.removeEventListener('scroll', pauseDuringScroll);
      cancelAnimationFrame(raf);
      motion.dispose();
      surface.removeEventListener('webglcontextlost', fail);
      // Keep only the outgoing pixels while the next set takes over the same renderer.
      if (
        outgoing &&
        studioRef.current &&
        visible &&
        start != null &&
        !reduced.matches &&
        surface.isConnected
      ) {
        renderer.render(scene, camera);
        captureView(outgoing, surface);
      }
      surface.style.opacity = '0';
      if (main) {
        scene.remove(main.pivot);
        main.dispose();
      }
      gallery?.dispose();
    };
  }, [id, paired, onFail, turns, onReady]);
  return (
    <>
      <canvas
        data-renderer={turns ? 'turns' : 'webgl'}
        ref={canvas}
        className="collection-canvas"
        tabIndex={0}
        aria-label={
          label +
          '. Drag or use the left and right arrow keys to turn. Press Home to face forward.'
        }
      />
      {paired && (
        <canvas
          className="outgoing-view"
          ref={snapshot}
          width="1"
          height="1"
          aria-hidden="true"
        />
      )}
    </>
  );
}
