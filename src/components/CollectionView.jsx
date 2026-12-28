import { lazy, Suspense } from 'react';
const Canvas = lazy(() => import('./CollectionCanvas'));

export default function CollectionView({ piece, ...controls }) {
  const photo = (
    <img
      src={piece.image}
      alt={piece.name}
      className="object-contain w-full h-full"
    />
  );

  return (
    <Suspense fallback={photo}>
      <Canvas
        id={piece.id}
        label={piece.name + ' · 3D study'}

        {...controls}
      />
    </Suspense>
  );
}
