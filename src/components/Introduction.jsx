import { useEffect, useRef, useState } from 'react';

const motionPreference = '(prefers-reduced-motion: reduce)';
function shouldPlay() {
  if (
    location.pathname !== '/' ||
    location.hash ||
    matchMedia(motionPreference).matches
  )
    return false;
  try {
    return !sessionStorage.getItem('closet-intro');
  } catch {
    return true;
  }
}

export default function Introduction() {
  const [visible, show] = useState(shouldPlay);
  const stage = useRef(null);
  const seal = useRef(null);
  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem('closet-intro', '1');
    } catch {
      /* Storage is optional. */
    }
    const root = stage.current;
    const image = seal.current;
    const motion = matchMedia(motionPreference);
    const skip = () => show(false);
    const events = ['wheel', 'keydown', 'touchmove', 'resize'];
    events.forEach((name) =>
      window.addEventListener(name, skip, { passive: true }),
    );
    motion.addEventListener('change', skip);
    let active = true;
    const deadline = setTimeout(skip, 3400);
    async function reveal() {
      await image.decode();
      if (!active) return;
      root.classList.add('ready');
      await image.animate(
        [
          { opacity: 0, transform: 'scale(.89)' },
          { opacity: 1, transform: 'scale(1)', offset: 0.48 },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 1530, easing: 'linear' },
      ).finished;
      if (!active) return;
      const target = document.querySelector('.mast .brand-home img');
      if (!target) return skip();
      const end = target.getBoundingClientRect();
      const start = image.getBoundingClientRect();
      const x = end.left + end.width / 2 - start.left - start.width / 2;
      const y = end.top + end.height / 2 - start.top - start.height / 2;
      const timing = {
        duration: 820,
        easing: 'cubic-bezier(.65,0,.18,1)',
        fill: 'forwards',
      };
      root.classList.add('depart');
      await image.animate(
        [
          { transform: 'none' },
          {
            transform:
              'translate(' +
              x +
              'px,' +
              y +
              'px) scale(' +
              end.width / start.width +
              ')',
          },
        ],
        timing,
      ).finished;
      if (active) skip();
    }
    reveal().catch(() => {
      if (active) skip();
    });
    return () => {
      active = false;
      clearTimeout(deadline);
      events.forEach((name) => window.removeEventListener(name, skip));
      motion.removeEventListener('change', skip);
    };
  }, [visible]);
  if (!visible) return null;
  return (
    <button
      className="house-intro"
      ref={stage}
      aria-label="Skip introduction"
      onClick={() => show(false)}
    >
      <span className="intro-signature">
        <img
          ref={seal}
          className="intro-logo"
          alt="Aabharana Closet"
          src="/brand/aabharana-seal.png"
          fetchPriority="high"
          width="1254"
          height="1254"
        />
        <svg
          className="intro-setting"
          viewBox="0 0 400 400"
          fill="none"
          aria-hidden="true"
        >
          {[-1, 1].map((side) => (
            <path
              key={side}
              transform={'translate(200 200) scale(' + side + ' 1)'}
              pathLength="1"
              d="M0 181 A181 181 0 0 1 0 -181"
            />
          ))}
          <circle
            cx="200"
            cy="200"
            r="188"
            strokeDasharray="1 8"
            strokeLinecap="round"
          />
          {[0, 90, 180, 270].map((angle) => (
            <g key={angle} transform={'rotate(' + angle + ' 200 200)'}>
              <path
                d="M200 3 Q202 12 208 19 Q202 26 200 35 Q198 26 192 19 Q198 12 200 3Z"
                fill="#fff"
              />
              <circle cx="200" cy="19" r="3" fill="#752037" stroke="none" />
            </g>
          ))}
        </svg>
      </span>
    </button>
  );
}
