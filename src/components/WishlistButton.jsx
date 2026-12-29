import { useState } from 'react';
import { Heart } from 'lucide-react';

export default function WishlistButton({ name, saved, onToggle }) {
  // Returning to a saved piece should show its state without replaying the save.
  const [interacted, setInteracted] = useState(false);
  const target = name ? ' ' + name : '';
  return (
    <button
      type="button"
      className={name ? 'wishlist-toggle save' : 'wishlist-toggle'}
      aria-pressed={saved}
      aria-label={
        saved
          ? 'Remove' + target + ' from wishlist'
          : 'Save' + target + ' to wishlist'
      }
      data-interacted={interacted}
      onClick={() => {
        setInteracted(true);
        onToggle();
      }}
    >
      <Heart size={name ? 19 : 22} fill="currentColor" />
    </button>
  );
}
