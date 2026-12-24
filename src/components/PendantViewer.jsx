import { lazy, Suspense } from 'react';

const Canvas = lazy(() => import('./Jewellery3DCanvas'));

export default function PendantViewer(props) {
  return (
    <Suspense
      fallback={
        <img
          src={props.frontSrc}
          alt="Padmavati pendant"
          className="w-full h-full object-contain"
        />
      }
    >
      <Canvas {...props} />
    </Suspense>
  );
}
