import { useShop } from '../useShop';
import { useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { CURATED_EDITS } from '../data/catalog';

export default function CategoryStripAndEdits({ onApplyEditFilter }) {
  const { products } = useShop();
  const track = useRef(null);
  function move(direction) {
    const rail = track.current;
    if (rail.children.length < 2) return;
    const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const end = rail.scrollWidth - rail.clientWidth;
    rail.scrollTo({
      left:
        direction > 0 && rail.scrollLeft >= end - 2
          ? 0
          : direction < 0 && rail.scrollLeft < 2
            ? end
            : rail.scrollLeft + direction * step,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  return (
    <section id="edits" className="page-block">
      <div className="section-heading">
        <div>
          <div className="label">Selected by Aabharana Closet</div>
          <h2>The house edits</h2>
        </div>
        <div className="edit-controls">
          <button aria-label="Previous collection" onClick={() => move(-1)}>
            <ArrowLeft />
          </button>
          <button aria-label="Next collection" onClick={() => move(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="edit-rail" ref={track}>
        {CURATED_EDITS.map((edit, i) => (
          <button
            key={edit.id}
            onClick={() => {
              onApplyEditFilter(edit.filter);
              requestAnimationFrame(() =>
                document.getElementById('catalog').scrollIntoView(),
              );
            }}
          >
            <div className="editorial-photo">
              <img
                loading="lazy"
                src={
                  products.find(
                    (p) =>
                      p.id === ['ab-07', 'ab-04', 'ab-06', 'ab-05', 'ab-08'][i],
                  )?.image || products[0]?.image
                }
                alt=""
              />
            </div>
            <h3>
              {edit.title}
              <ArrowUpRight size={21} />
            </h3>
            <p>{edit.subtitle}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
