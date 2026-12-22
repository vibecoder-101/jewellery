import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Loads an image, crops precisely around the centered lotus medallion circle,
 * and strips the dark studio espresso background to crisp feathered alpha
 * so the 3D gold medallion floats cleanly with ZERO rectangular seam.
 */
function buildCroppedMedallionTexture(
  url,
  cropCenterX,
  cropCenterY,
  cropRadius,
  isFront,
) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 1024;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // Slight padding so outer lotus tips never clip
      const pad = 1.04;
      const srcR = cropRadius * pad;
      const sx = cropCenterX - srcR;
      const sy = cropCenterY - srcR;
      const sw = srcR * 2;
      const sh = srcR * 2;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

      // Process alpha channel smoothly: remove dark espresso background outside/between petals
      const imgData = ctx.getImageData(0, 0, size, size);
      const data = imgData.data;
      const half = size / 2;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const dx = (x - half) / half;
          const dy = (y - half) / half;
          const dist = Math.sqrt(dx * dx + dy * dy);

          // Hard circular outer boundary with soft anti-alias edge
          let radialAlpha = 1;
          if (dist > 0.96) radialAlpha = 0;
          else if (dist > 0.89) radialAlpha = 1 - (dist - 0.89) / 0.07;

          // Keep interior gemstones/enamel opaque; strip dark outer background cleanly
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          let bgAlpha = 1;

          // Aggressive background removal only toward outer rim where dark espresso lives
          if (dist > (isFront ? 0.68 : 0.62)) {
            if (lum < 26 && sat < 20) bgAlpha = 0;
            else if (lum < 48 && sat < 28) bgAlpha = (lum - 26) / 22;
          } else if (dist > 0.52 && lum < 18 && sat < 14) {
            bgAlpha = 0;
          }

          data[i + 3] = Math.round(Math.min(radialAlpha, bgAlpha) * 255);
        }
      }

      ctx.putImageData(imgData, 0, 0);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Generates a warm gold gallery studio environment map procedurally so
 * metallic 22k gold rims and gemstones catch rich museum specular reflections.
 */
function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#18110C');

  // Warm key softbox
  const key = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFF1D0'),
      side: THREE.DoubleSide,
    }),
  );
  key.position.set(6, 7, 8);
  key.lookAt(0, 0, 0);
  envScene.add(key);

  // Antique gold rim strip
  const rim = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E8B968'),
      side: THREE.DoubleSide,
    }),
  );
  rim.position.set(-8, 2, 4);
  rim.lookAt(0, 0, 0);
  envScene.add(rim);

  // Subtle emerald lower bounce (gives real depth to gold shadows)
  const bounce = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#3D2D1E'),
      side: THREE.DoubleSide,
    }),
  );
  bounce.position.set(0, -8, 2);
  bounce.lookAt(0, 0, 0);
  envScene.add(bounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  envScene.traverse((node) => {
    node.geometry?.dispose();
    node.material?.dispose();
  });
  return rt;
}

/**
 * True WebGL Three.js 3D Indian Heirloom Pendant Viewer
 *
 * Props:
 *  - frontSrc / backSrc: high-res medallion artwork
 *  - interactive: enable pointer drag-to-orbit
 *  - targetSide: 'front' | 'back' (when toggled externally)
 *  - zoom: numeric zoom factor (0.8 .. 1.6)
 *  - scrollProgressRef: optional React ref { current: 0..1 } for 60fps scroll choreography
 *  - showPedestal: renders a subtle carved circular sandstone pedestal below
 *  - showChain: renders articulated gold suspension chain rising into the arch
 *  - onSideChange: callback('front' | 'back') when user orbits across 90°
 */
export default function Jewellery3DCanvas({
  frontSrc = '/images/hero-pendant-front.jpg',
  backSrc = '/images/hero-pendant-back.jpg',
  interactive = true,
  targetSide = null,
  zoom = 1,
  scrollProgressRef = null,
  showPedestal = true,
  showChain = true,
  className = '',
  onSideChange,
  accentColor = '#C9A45C',
}) {
  const containerRef = useRef(null);
  const [fallback, setFallback] = useState(false);
  const requested = targetSide?.side || targetSide;
  useEffect(() => {
    if (fallback && requested) onSideChange?.(requested);
  }, [fallback, requested, onSideChange]);
  const stateRef = useRef({
    targetRotY: 0,
    targetRotX: 0,
    currentRotY: 0,
    currentRotX: 0,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    side: 'front',
    velocityY: 0,
  });

  // Sync external zoom prop
  useEffect(() => {
    stateRef.current.zoom = zoom;
  }, [zoom]);

  // Sync external flip trigger
  useEffect(() => {
    if (!requested) return;
    const state = stateRef.current;
    const goal = requested === 'back' ? Math.PI : 0;
    const turns = Math.round((state.currentRotY - goal) / (2 * Math.PI));
    state.targetRotY =
      turns * 2 * Math.PI + goal - (scrollProgressRef?.current || 0) * Math.PI;
    state.velocityY = 0;
  }, [targetSide, requested, scrollProgressRef]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || fallback) return;

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 460;

    const surface = document.createElement('canvas');
    if (!surface.getContext('webgl2', { alpha: true, antialias: true })) {
      const id = requestAnimationFrame(() => setFallback(true));
      return () => cancelAnimationFrame(id);
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    const renderer = new THREE.WebGLRenderer({
      canvas: surface,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = createStudioEnvMap(renderer);
    scene.environment = envMap.texture;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    const baseCamZ = showPedestal ? 8.15 : 7.35;
    camera.position.set(0, showPedestal ? 0.02 : 0.1, baseCamZ);

    // Gallery lighting rig
    const ambient = new THREE.AmbientLight('#F6E5C6', 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#FFF3D8', 2.4);
    keyLight.position.set(3.5, 5, 5);
    scene.add(keyLight);

    const warmRim = new THREE.DirectionalLight('#E0A854', 1.8);
    warmRim.position.set(-4, 1.5, -2.5);
    scene.add(warmRim);

    const fillLight = new THREE.PointLight('#F4D5A1', 1.6, 12);
    fillLight.position.set(-2.5, -1, 4);
    scene.add(fillLight);

    // Shared 22k antique gold PBR material
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D5AF63'),
      metalness: 0.94,
      roughness: 0.2,
      envMapIntensity: 1.35,
    });

    const darkGoldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#A67F38'),
      metalness: 0.9,
      roughness: 0.34,
      envMapIntensity: 1.1,
    });

    // Main swinging/orbiting pendant assembly — positioned gracefully above pedestal
    const assembly = new THREE.Group();
    assembly.position.y = showPedestal ? 0.34 : 0.22;
    scene.add(assembly);

    const dropGroup = new THREE.Group(); // swings subtly with inertia
    let chainGroup = null;

    {
      // Scalloped 12-petal 3D extruded gold medallion core
      const coreShape = new THREE.Shape();
      const petals = 12;
      const steps = 160;
      for (let s = 0; s <= steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        const lobe = Math.pow(Math.abs(Math.cos((a * petals) / 2)), 0.7);
        const r = 1.0 + lobe * 0.14;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (s === 0) coreShape.moveTo(px, py);
        else coreShape.lineTo(px, py);
      }

      const extrudeGeo = new THREE.ExtrudeGeometry(coreShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.045,
        bevelSegments: 5,
        curveSegments: 32,
      });
      extrudeGeo.center();
      const medallionBody = new THREE.Mesh(extrudeGeo, goldMat);
      assembly.add(medallionBody);

      // Outer decorative 22k gold rava granulation beads around edge (crisp real 3D relief!)
      const beadGeo = new THREE.SphereGeometry(0.052, 16, 16);
      const beadCount = 36;
      for (let i = 0; i < beadCount; i++) {
        const angle = (i / beadCount) * Math.PI * 2;
        const br = 1.11 + (i % 3 === 0 ? 0.068 : 0.012);
        const bead = new THREE.Mesh(beadGeo, goldMat);
        bead.position.set(Math.cos(angle) * br, Math.sin(angle) * br, 0);
        assembly.add(bead);
      }

      // Solid inner core discs behind textures so no transparency leaks edge-on
      const backingDiscGeo = new THREE.CircleGeometry(1.06, 64);
      const backingFront = new THREE.Mesh(backingDiscGeo, darkGoldMat);
      backingFront.position.z = 0.112;
      assembly.add(backingFront);

      const backingBack = new THREE.Mesh(backingDiscGeo, darkGoldMat);
      backingBack.position.z = -0.112;
      backingBack.rotation.y = Math.PI;
      assembly.add(backingBack);

      // Front Polki face texture + Back Meenakari peacock face texture
      const faceGeo = new THREE.PlaneGeometry(2.42, 2.42, 96, 96);
      Promise.all([
        buildCroppedMedallionTexture(frontSrc, 432, 656, 188, true),
        buildCroppedMedallionTexture(backSrc, 510, 512, 244, false),
      ]).then(([frontTex, backTex]) => {
        if (disposed) {
          frontTex?.dispose();
          backTex?.dispose();
          return;
        }
        if (!frontTex || !backTex) setFallback(true);
        if (frontTex) {
          const frontMat = new THREE.MeshStandardMaterial({
            map: frontTex,
            displacementMap: frontTex,
            displacementScale: 0.065,
            bumpMap: frontTex,
            bumpScale: 0.016,
            transparent: true,
            alphaTest: 0.12,
            metalness: 0.25,
            roughness: 0.32,
            envMapIntensity: 0.9,
          });
          const frontPlane = new THREE.Mesh(faceGeo, frontMat);
          frontPlane.position.z = 0.132;
          assembly.add(frontPlane);
        }
        if (backTex) {
          const backMat = new THREE.MeshStandardMaterial({
            map: backTex,
            displacementMap: backTex,
            displacementScale: 0.065,
            bumpMap: backTex,
            bumpScale: 0.016,
            transparent: true,
            alphaTest: 0.12,
            metalness: 0.28,
            roughness: 0.26,
            envMapIntensity: 1.0,
          });
          const backPlane = new THREE.Mesh(faceGeo, backMat);
          backPlane.position.z = -0.132;
          backPlane.rotation.y = Math.PI;
          assembly.add(backPlane);
        }
      });

      // Articulated top bail with ruby cabochon accent
      const bailRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.048, 16, 32),
        goldMat,
      );
      bailRing.position.set(0, 1.27, 0);
      bailRing.rotation.y = Math.PI / 2;
      bailRing.scale.set(0.65, 1.35, 1);
      assembly.add(bailRing);

      const bailConnector = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.025, 12, 24),
        goldMat,
      );
      bailConnector.position.set(0, 1.13, 0);
      assembly.add(bailConnector);

      const bailRuby = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 20, 20),
        new THREE.MeshPhysicalMaterial({
          color: '#8E1128',
          metalness: 0.08,
          roughness: 0.08,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
      );
      bailRuby.scale.set(0.95, 1.25, 0.55);
      bailRuby.position.set(0, 1.29, 0.095);
      assembly.add(bailRuby);

      // Hanging pear-shaped Zambian Emerald drop with scalloped gold lotus cap
      dropGroup.position.set(0, -1.14, 0);
      assembly.add(dropGroup);

      const dropLink = new THREE.Mesh(
        new THREE.TorusGeometry(0.058, 0.018, 10, 20),
        goldMat,
      );
      dropLink.position.set(0, -0.04, 0);
      dropLink.rotation.y = Math.PI / 2;
      dropGroup.add(dropLink);

      // Carved gold cap over emerald
      const capGeo = new THREE.ConeGeometry(0.175, 0.19, 12, 1, true);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(0, -0.2, 0);
      dropGroup.add(cap);

      const capRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.175, 0.024, 12, 24),
        goldMat,
      );
      capRing.position.set(0, -0.29, 0);
      capRing.rotation.x = Math.PI / 2;
      dropGroup.add(capRing);

      // Sculpted pear emerald LatheGeometry (compact so it hovers gracefully above pedestal)
      const pearPoints = [
        new THREE.Vector2(0.0, -0.46),
        new THREE.Vector2(0.08, -0.44),
        new THREE.Vector2(0.17, -0.35),
        new THREE.Vector2(0.205, -0.24),
        new THREE.Vector2(0.185, -0.12),
        new THREE.Vector2(0.115, 0.0),
        new THREE.Vector2(0.038, 0.09),
        new THREE.Vector2(0.0, 0.11),
      ];
      const emeraldGeo = new THREE.LatheGeometry(pearPoints, 32);
      const emeraldMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0E7A48'),
        emissive: new THREE.Color('#05351E'),
        emissiveIntensity: 0.55,
        metalness: 0.05,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.96,
        ior: 1.58,
      });
      const emeraldMesh = new THREE.Mesh(emeraldGeo, emeraldMat);
      emeraldMesh.position.set(0, -0.26, 0);
      dropGroup.add(emeraldMesh);

      const tipBead = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 12),
        goldMat,
      );
      tipBead.position.set(0, -0.74, 0);
      dropGroup.add(tipBead);

      // Fine 3D suspension gold chain curving cleanly inside the arch apex
      if (showChain) {
        chainGroup = new THREE.Group();
        const linkGeo = new THREE.TorusGeometry(0.04, 0.014, 8, 16);
        [-1, 1].forEach((side) => {
          for (let i = 0; i < 27; i++) {
            const t = i / 26;
            const link = new THREE.Mesh(linkGeo, goldMat);
            link.position.set(side * (0.04 + t * 0.44), 1.44 + t * 1.45, 0);
            link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
            link.rotation.z = side * -0.28;
            chainGroup.add(link);
          }
        });
        assembly.add(chainGroup);
      }
    }

    // Carved circular 3D sandstone pedestal beneath the medallion
    let pedestal = null;
    if (showPedestal) {
      pedestal = new THREE.Group();
      pedestal.position.y = -1.86;

      const stoneMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#7C5B3F'),
        roughness: 0.82,
        metalness: 0.1,
      });
      const baseCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.18, 1.28, 0.24, 48),
        stoneMat,
      );
      pedestal.add(baseCyl);

      const topRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.16, 0.028, 16, 64),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(accentColor),
          metalness: 0.9,
          roughness: 0.24,
        }),
      );
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 0.12;
      pedestal.add(topRing);

      // Soft warm glow pool on pedestal surface
      const glowPool = new THREE.Mesh(
        new THREE.CircleGeometry(1.12, 48),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#E3BE72'),
          transparent: true,
          opacity: 0.2,
        }),
      );
      glowPool.rotation.x = -Math.PI / 2;
      glowPool.position.y = 0.126;
      pedestal.add(glowPool);

      scene.add(pedestal);
    }

    // Floating warm golden dust motes for living luxury depth
    const moteCount = 46;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 4.8;
      motePositions[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(motePositions, 3),
    );
    const moteMat = new THREE.PointsMaterial({
      color: '#F3D695',
      size: 0.042,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Pointer interaction handlers
    const dom = renderer.domElement;
    dom.style.touchAction = 'pan-y';
    dom.addEventListener('pointercancel', onCancel);
    function onCancel() {
      stateRef.current.dragging = false;
    }
    const onDown = (e) => {
      if (!interactive) return;
      stateRef.current.dragging = true;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      dom.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (!interactive || !stateRef.current.dragging) return;
      const dx = e.clientX - stateRef.current.lastX;
      const dy = e.clientY - stateRef.current.lastY;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.targetRotY += dx * 0.012;
      stateRef.current.targetRotX = Math.max(
        -0.42,
        Math.min(0.42, stateRef.current.targetRotX + dy * 0.006),
      );
      stateRef.current.velocityY = dx * 0.008;
    };
    const onUp = () => {
      stateRef.current.dragging = false;
    };

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointerleave', onUp);

    // Resize observer
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    ro.observe(container);

    // Animation loop (60fps smooth spring + scroll choreography)
    let rafId = 0;
    const start = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = reduced.matches ? 0 : (performance.now() - start) / 1000;
      const s = stateRef.current;

      if (scrollProgressRef) {
        // Scroll-choreographed 360° reveal: smooth continuous rotation driven by scroll
        const p = Math.max(0, Math.min(1, scrollProgressRef.current));
        const scrollAngle = p * Math.PI; // 0° Polki Front -> 90° Gold Rim -> 180° Meenakari Back
        s.currentRotY += (scrollAngle + s.targetRotY - s.currentRotY) * 0.09;
        s.currentRotX +=
          (s.targetRotX + Math.sin(p * Math.PI) * 0.11 - s.currentRotX) * 0.08;

        // Cinematic macro push-in at 90° rim profile while keeping bail + emerald fully unclipped
        const camZ = baseCamZ - Math.sin(p * Math.PI) * 0.54;
        camera.position.z += (camZ / s.zoom - camera.position.z) * 0.08;
        assembly.position.y = 0.24 + Math.sin(t * 1.2) * 0.04;
        dropGroup.rotation.z = Math.sin(t * 1.7 + p * 6) * 0.07;
      } else {
        // Interactive living float mode
        if (!s.dragging) {
          s.targetRotY += s.velocityY * 0.92;
          s.velocityY *= 0.92;
        }
        s.currentRotY += (s.targetRotY - s.currentRotY) * 0.1;
        s.currentRotX += (s.targetRotX - s.currentRotX) * 0.1;

        const targetZ = baseCamZ / Math.max(0.75, Math.min(1.65, s.zoom));
        camera.position.z += (targetZ - camera.position.z) * 0.1;

        assembly.position.y =
          (showPedestal ? 0.34 : 0.2) + Math.sin(t * 1.35) * 0.045;
        dropGroup.rotation.z = Math.sin(t * 1.8) * 0.035 + s.velocityY * 1.6;
      }

      if (reduced.matches) s.currentRotY = s.targetRotY;
      assembly.scale.setScalar(Math.min(1, camera.aspect * 1.5));
      assembly.rotation.y =
        s.currentRotY + (scrollProgressRef ? 0 : Math.sin(t * 0.55) * 0.09);
      assembly.rotation.x = s.currentRotX;

      // Dynamic key light dance for continuous specular jewel sparkle
      keyLight.position.x = 3.2 + Math.sin(t * 0.7) * 1.2;
      keyLight.position.y = 4.6 + Math.cos(t * 0.55) * 0.6;

      // Gently drift gold dust motes
      motes.rotation.y = t * 0.045;
      motes.position.y = Math.sin(t * 0.4) * 0.12;

      if (pedestal) {
        pedestal.rotation.y = t * 0.08;
      }

      // Report front vs back orientation cleanly for HUD badges
      const norm =
        ((assembly.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const nextSide =
        norm > Math.PI * 0.5 && norm < Math.PI * 1.5 ? 'back' : 'front';
      if (nextSide !== s.side) {
        s.side = nextSide;
        onSideChange?.(nextSide);
      }

      renderer.render(scene, camera);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(rafId);
      if (entry.isIntersecting && !disposed) animate();
    });
    observer.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      disposed = true;
      observer.disconnect();
      ro.disconnect();
      dom.removeEventListener('pointercancel', onCancel);
      scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
      dom.remove();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointerleave', onUp);
      envMap.dispose();
      renderer.dispose();
    };
  }, [
    frontSrc,
    backSrc,
    interactive,
    showPedestal,
    showChain,
    accentColor,
    scrollProgressRef,
    onSideChange,
    fallback,
  ]);

  if (fallback)
    return (
      <img
        className="w-full h-full object-contain"
        style={{ transform: 'scale(' + zoom + ')' }}
        alt="Padmavati pendant"
        src={requested === 'back' ? backSrc : frontSrc}
      />
    );
  return (
    <div
      ref={containerRef}
      className={`w-full h-full ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      aria-label="Interactive WebGL 3D Indian jewellery viewer"
    />
  );
}
