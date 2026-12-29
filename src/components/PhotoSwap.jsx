import { useState } from 'react';
import './photoSwap.css';

// Leave the last loaded photo in place until the browser has its replacement.
export default function PhotoSwap({ src, onLoad, ...props }) {
  const [frame, setFrame] = useState({});
  const waiting = frame.current !== src;
  const previous = waiting ? frame.current : frame.previous;
  return (
    <>
      <img
        {...props}
        key={src}
        src={src}
        className={
          previous ? (waiting ? 'photo-waiting' : 'photo-entering') : undefined
        }
        onLoad={(event) => {
          onLoad?.(event);
          const fade = !matchMedia('(prefers-reduced-motion: reduce)').matches;
          setFrame((last) => ({
            current: src,
            previous: fade && src !== last.current ? last.current : undefined,
          }));
        }}
        onAnimationEnd={() => setFrame({ current: src })}
        onError={() => setFrame({})}
      />
      {previous && (
        <i
          key={previous}
          aria-hidden="true"
          className={waiting ? 'photo-outgoing' : 'photo-outgoing leaving'}
          style={{ backgroundImage: 'url(' + JSON.stringify(previous) + ')' }}
        />
      )}
    </>
  );
}
