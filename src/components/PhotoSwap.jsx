import { useState } from 'react';
import './photoSwap.css';

// Leave the last loaded photo in place until the browser has its replacement.
export default function PhotoSwap({ src, onLoad, ...props }) {
  const [frame, setFrame] = useState({});
  const waiting = frame.current !== src;
  const previous = waiting ? frame.loaded : frame.previous;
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
          // Reuse the rendition chosen by the browser during the crossfade.
          const loaded = event.currentTarget.currentSrc || src;
          const fade = !matchMedia('(prefers-reduced-motion: reduce)').matches;
          setFrame((last) => ({
            current: src,
            loaded,
            previous: fade && src !== last.current ? last.loaded : undefined,
          }));
        }}
        onAnimationEnd={() =>
          setFrame((last) => ({ ...last, previous: undefined }))
        }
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
