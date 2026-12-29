const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
const follow = (dt, response) => 1 - Math.exp(-dt / response);

// Angles are in radians, velocity in radians per second.
export function turnMotion(surface, gallery, wake) {
  let drag;
  let earrings = false;
  let yaw = 0,
    pitch = 0,
    earYaw = 0,
    speed = 0;
  let rotation = 0,
    tilt = 0,
    earRotation = 0;
  let swing = 0,
    swingRate = 0;
  let inspected = false;

  function down(e) {
    if (drag || !e.isPrimary || e.button !== 0) return;
    surface.setPointerCapture(e.pointerId);
    earrings = gallery?.isEar(e.offsetX, e.offsetY);
    drag = {
      pending: e.pointerType === 'touch',
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
    };
    speed = 0;
  }

  function move(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (drag.pending) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      // A vertical gesture belongs to the page. Keep the jewellery facing forward.
      if (Math.abs(dy) > Math.abs(dx)) {
        surface.releasePointerCapture(drag.id);
        drag = null;
        return;
      }
      drag.pending = false;
    }
    wake();
    const dt = Math.max(0.004, (e.timeStamp - drag.time) / 1000);
    const angle = (dx * Math.PI) / Math.max(200, surface.clientWidth * 0.56);
    if (earrings) earYaw += angle;
    else {
      yaw += angle;
      pitch = clamp(pitch + dy / Math.max(180, surface.clientHeight), 0.4);
    }
    speed += (clamp(angle / dt, 5) - speed) * follow(dt, 0.035);
    inspected = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.time = e.timeStamp;
  }

  function end(e) {
    if (drag?.id !== e.pointerId) return;
    if (e.type !== 'pointerup' || e.timeStamp - drag.time > 70) speed = 0;
    drag = null;
  }

  function keydown(e) {
    if (!['ArrowRight', 'ArrowLeft', 'Home'].includes(e.key)) return;
    e.preventDefault();
    wake();
    speed = 0;
    inspected = true;
    if (e.key === 'Home') {
      yaw = Math.round(rotation / (2 * Math.PI)) * 2 * Math.PI;
      earYaw = Math.round(earRotation / (2 * Math.PI)) * 2 * Math.PI;
      pitch = 0;
      return;
    }
    const step = ((e.key === 'ArrowRight' ? 1 : -1) * Math.PI) / 12;
    yaw += step;
    earYaw += step;
  }

  function advance(dt, still, turn) {
    if (still) speed = swing = swingRate = 0;
    if (!drag) {
      // Integrate the exponential decay so a flick travels the same distance at any refresh rate.
      const decay = Math.exp(-dt / 0.16);
      const travel = speed * 0.16 * (1 - decay);
      if (earrings) earYaw += travel;
      else yaw += travel;
      speed *= decay;
      if (!still) pitch *= Math.exp(-dt / 0.26);
    }
    const ease = still ? 1 : follow(dt, drag ? 0.032 : 0.085);
    const before = earrings ? earRotation : rotation;
    rotation += (yaw + turn * Math.PI - rotation) * ease;
    earRotation += (earYaw - earRotation) * ease;
    tilt += (pitch - tilt) * ease;
    // The hanging beads lag the piece, then settle under their own damping.
    if (!still) {
      const rate = ((earrings ? earRotation : rotation) - before) / dt;
      const target = clamp(rate * 0.075, 0.38);
      swingRate += ((target - swing) * 135 - swingRate * 15) * dt;
      swing += swingRate * dt;
    }
    return { rotation, earRotation, tilt, swing, earrings, inspected };
  }

  const handlers = {
    pointerdown: down,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
    keydown,
  };
  for (const [name, fn] of Object.entries(handlers))
    surface.addEventListener(name, fn);
  return {
    advance,
    dispose() {
      for (const [name, fn] of Object.entries(handlers))
        surface.removeEventListener(name, fn);
      if (drag && surface.hasPointerCapture(drag.id))
        surface.releasePointerCapture(drag.id);
    },
  };
}
