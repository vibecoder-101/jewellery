import { cardPhoto } from '../data/catalog';

// Clear velvet around the complete set (left, top, right, bottom), in percent
// of the studio master. Its smaller card rendition has the same composition.
const margins = {
  1: [10.4, 6.3, 11.6, 15.3],
  2: [6.8, 6.8, 7.6, 12.6],
  3: [4.3, 12.3, 4.5, 20.3],
  6: [6.8, 6, 3.1, 5.7],
  8: [14.5, 5.8, 15, 9.7],
  10: [12.5, 3.9, 13.6, 5.3],
  11: [8.6, 9.8, 8.6, 9.7],
  14: [11, 2.6, 12.3, 5.8],
  16: [7.1, 6, 8.3, 10.2],
  17: [12.4, 7.4, 9.9, 8.2],
  20: [4.1, 12.4, 4, 17.1],
  22: [11.1, 4.6, 12.4, 6.3],
  24: [8.9, 6.1, 9, 7.3],
  26: [12.8, 7.6, 13.1, 9.6],
  28: [7.8, 7.1, 8.4, 9.1],
  29: [7.3, 9.8, 7.3, 13.8],
  30: [14.2, 4.5, 14.4, 7.8],
  31: [14.5, 3.9, 17.3, 7.5],
  35: [6.4, 7.8, 10.2, 17.1],
  36: [3.4, 16.9, 5.2, 25],
};

function placement([left, top, right, bottom]) {
  const x = (right - left) / 2;
  const y = (bottom - top) / 2;
  const span = Math.max(100 - left - right, 100 - top - bottom);
  // Aim for 8% breathing room on each side of the longer axis. Keep the
  // entire photograph inside the frame even when the subject is off-centre.
  const scale = Math.min(
    84 / span,
    50 / (50 + Math.max(Math.abs(x), Math.abs(y))),
  );
  return {
    width: 100 * scale + '%',
    height: 100 * scale + '%',
    translate: x + '% ' + y + '%',
    // Stop the edge fade before the first bead, including fine chains.
    '--velvet-x': Math.min(left, right, 10) * 0.85 + '%',
    '--velvet-y': Math.min(top, bottom, 10) * 0.85 + '%',
  };
}

export default function PiecePhoto({
  src,
  alt = '',
  loading = 'lazy',
  sizes = '100px',
}) {
  const card = cardPhoto(src);
  const studio = src.match(/^\/images\/studio-(\d+)\.webp$/);
  const bounds = studio && margins[studio[1]];
  return (
    <span
      className="editorial-photo"
      data-studio={!!studio || undefined}
      data-client={src.startsWith('/images/closet-') || undefined}
    >
      <img
        src={card}
        decoding="async"
        srcSet={studio ? card + ' 630w, ' + src + ' 1122w' : undefined}
        sizes={studio ? sizes : undefined}
        className={bounds ? 'velvet-photo' : undefined}
        style={bounds ? placement(bounds) : undefined}
        loading={loading}
        alt={alt}
      />
    </span>
  );
}
