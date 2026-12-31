import { createPortal } from 'react-dom';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import HouseDialog from './HouseDialog';
import { cardPhoto, photoSources } from '../data/catalog';
import PhotoSwap from './PhotoSwap';
import './gallery.css';

// This accessory belongs only to these specific ear-chain portraits.
const styledWithChain = new Set([
  '/images/worn-004027697.webp',
  '/images/worn-004140043.webp',
  '/images/worn-004230647.webp',
]);

export default function ProductGallery({ piece }) {
  const [selected, select] = useState(0);
  const [expanded, expand] = useState(false);
  const start = useRef(null);
  const swiped = useRef(false);
  const { photos, name } = piece;
  const count = photos.length;
  const index = selected < count ? selected : 0;
  const beltPhoto = photos[index] === '/images/worn-230249527.webp';
  const onModel = photos[index].startsWith('/images/worn-');
  const source = onModel
    ? 'AI model \u00b7 Approximate fit'
    : photos[index].startsWith('/images/studio-')
      ? 'AI studio visualisation'
      : /^\/images\/(detail|closet)-/.test(photos[index])
        ? 'Original product photograph'
        : null;
  function move(delta) {
    select((index + delta + count) % count);
  }
  function gallery(full) {
    return (
      <div
        className="photo-gallery"
        data-category={beltPhoto ? 'belts' : piece.category}
        role="group"
        aria-label={name + ' photos'}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            move(e.key === 'ArrowRight' ? 1 : -1);
          }
        }}
      >
        <div className="photo-frame">
          <button
            className="photo-zoom"
            data-focus=""
            aria-label={full ? 'Return to product' : 'View fullscreen photo'}
            onClick={(e) => {
              if (!swiped.current || !e.detail) expand(!full);
            }}
            onPointerDown={(e) => {
              swiped.current = false;
              start.current = [e.clientX, e.clientY];
            }}
            onPointerCancel={() => {
              start.current = null;
            }}
            onPointerUp={(e) => {
              if (!start.current) return;
              const dx = e.clientX - start.current[0],
                dy = e.clientY - start.current[1];
              start.current = null;
              if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
                swiped.current = true;
                move(dx < 0 ? 1 : -1);
              }
            }}
          >
            <PhotoSwap
              draggable={false}
              srcSet={full ? undefined : photoSources(photos[index])}
              sizes={
                full
                  ? undefined
                  : '(max-width: 820px) min(87vw, 480px), min(45vw, 704px)'
              }
              onLoad={(e) => {
                const img = e.currentTarget;
                img
                  .closest('.piece-portrait')
                  ?.style.setProperty(
                    '--photo-aspect',
                    img.naturalWidth / img.naturalHeight,
                  );
              }}
              src={photos[index]}
              alt={
                beltPhoto
                  ? 'Emerald Lattice vaddanam on a cream sari'
                  : onModel
                    ? 'Model wearing ' + name
                    : name + ' — photo ' + (index + 1)
              }
            />
            {!full && (
              <span>
                <Maximize2 size={17} />
              </span>
            )}
          </button>
          {count > 1 && (
            <>
              <button
                aria-label="Previous photo"
                className="photo-prev"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                aria-label="Next photo"
                className="photo-next"
                onClick={() => move(1)}
              >
                <ChevronRight size={20} />
              </button>
              <span className="photo-count" aria-live="polite">
                {index + 1} / {count}
              </span>
            </>
          )}
        </div>
        {source && (
          <p className="photo-source" aria-live="polite">
            {beltPhoto && 'Vaddanam · '}
            {source}
            {styledWithChain.has(photos[index]) && ' · Neck chain not included'}
          </p>
        )}
        {count > 1 && (
          <div className="photo-strip">
            {photos.map((url, i) => (
              <button
                key={url}
                aria-label={'Show photo ' + (i + 1)}
                title={
                  url.startsWith('/images/worn-') ? 'View on model' : undefined
                }
                aria-pressed={i === index}
                ref={(node) => {
                  if (node && i === index) {
                    const row = node.parentElement;
                    row.scrollLeft =
                      node.offsetLeft -
                      (row.clientWidth - node.offsetWidth) / 2;
                  }
                }}
                onClick={() => select(i)}
              >
                <img src={cardPhoto(url)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      {gallery(false)}
      {expanded &&
        createPortal(
          <HouseDialog
            name="photo preview"
            variant="photo-preview"
            onClose={() => expand(false)}
          >
            {gallery(true)}
          </HouseDialog>,
          document.body,
        )}
    </>
  );
}
