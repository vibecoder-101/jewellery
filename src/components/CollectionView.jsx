import { lazy, Suspense, useState, useCallback } from 'react';
const Canvas = lazy(() => import('./CollectionCanvas'));

export default function CollectionView({ piece, onUnavailable, ...controls }) {
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => {
    setFailed(true);
    onUnavailable?.(true);
  }, [onUnavailable]);
  const photo = (
    <img
      src={piece.image}
      alt={piece.name}
      className="object-contain w-full h-full"
    />
  );
  if (failed) return photo;
  return (
    <Suspense fallback={photo}>
      <Canvas
        id={Number(piece.id.slice(3))}
        label={piece.name + ' · 3D study'}
        onFail={onFail}
        {...controls}
      />
    </Suspense>
  );
}
