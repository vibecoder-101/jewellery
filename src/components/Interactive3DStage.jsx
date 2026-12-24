import { useState } from 'react';
import { Plus, Minus, Rotate3D, Camera, Box } from 'lucide-react';
import PendantViewer from './PendantViewer';
import CollectionView from './CollectionView';

export default function Interactive3DStage({ piece, heightClass }) {
  const [unavailable, setUnavailable] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [turn, setTurn] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [side, setSide] = useState('front');
  const [target, setTarget] = useState(null);
  const pendant = piece.id === 'ab-01';
  function flip() {
    setTurn((v) => v + 1);
    setTarget({ side: side === 'front' ? 'back' : 'front' });
  }
  if (!piece.model)
    return (
      <div className={heightClass}>
        <img
          src={piece.image}
          alt={piece.name}
          className="w-full h-full object-contain"
        />
      </div>
    );
  return (
    <div className="study">
      <div className={'study-object ' + heightClass}>
        {photo ? (
          <img
            src={piece.image}
            alt={piece.name}
            className="object-contain w-full h-full"
          />
        ) : pendant ? (
          <PendantViewer
            frontSrc={piece.image}
            backSrc={piece.backImage}
            targetSide={target}
            zoom={zoom}
            showPedestal={false}
            onSideChange={setSide}
          />
        ) : (
          <CollectionView
            piece={piece}
            turn={turn}
            onUnavailable={setUnavailable}
            zoom={zoom}
          />
        )}
      </div>
      {!unavailable && (
        <div className="study-tools">
          <button onClick={() => setPhoto(!photo)}>
            {photo ? <Box /> : <Camera />}
            {photo ? '3D view' : 'Photo'}
          </button>
          {!photo && (
            <>
              <button aria-label="Flip 180 degrees" onClick={flip}>
                <Rotate3D />
              </button>
              <button
                aria-label="Zoom out"
                disabled={zoom <= 0.8}
                onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))}
              >
                <Minus />
              </button>
              <button
                aria-label="Zoom in"
                disabled={zoom >= 1.8}
                onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}
              >
                <Plus />
              </button>
            </>
          )}
        </div>
      )}
      <p>
        {photo || unavailable
          ? 'Product photograph'
          : (pendant
              ? side === 'front'
                ? 'Polki front'
                : 'Meenakari back'
              : '3D illustration') + ' · Drag to turn'}
      </p>
    </div>
  );
}
