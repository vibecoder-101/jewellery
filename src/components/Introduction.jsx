import { useState, useEffect } from 'react';
import { LotusCrest } from './OrnamentMarks';

function shouldPlay() {
  if (
    location.pathname !== '/' ||
    location.hash ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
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
  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem('closet-intro', '1');
    } catch {
      /* Storage is optional. */
    }
    const skip = () => show(false);
    const timeout = setTimeout(skip, 2100);
    window.addEventListener('keydown', skip);
    window.addEventListener('wheel', skip);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
    };
  }, [visible]);
  if (!visible) return null;
  return (
    <button
      className="house-intro"
      aria-label="Skip introduction"
      onClick={() => show(false)}
    >
      <span className="intro-signature">
        <LotusCrest className="intro-lotus" />
        <span className="intro-name">Aabharana Closet</span>
        <span className="intro-motto">
          Wear the tradition. Return the treasure.
        </span>
      </span>
    </button>
  );
}
