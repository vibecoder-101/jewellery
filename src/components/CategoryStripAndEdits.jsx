import PiecePhoto from './PiecePhoto';
import { ArrowUpRight } from 'lucide-react';

export default function CategoryStripAndEdits({ groups, onApplyEditFilter }) {
  if (!groups.length) return null;
  return (
    <section id="edits" className="page-block">
      <div className="section-heading">
        <h2>
          Shop by <em>category</em>
        </h2>
        <a className="see-pieces" href="/catalogue">
          View all <ArrowUpRight size={17} />
        </a>
      </div>
      <div className="edit-rail">
        {groups.slice(0, 4).map(({ id, label, items }) => (
          <button key={id} onClick={() => onApplyEditFilter(id)}>
            <PiecePhoto
              src={(items.find((p) => !p.completeSet) ?? items[0]).image}
              sizes="(max-width: 760px) 44vw, min(22vw, 400px)"
            />
            <h3>
              {label}
              <ArrowUpRight size={18} />
            </h3>
          </button>
        ))}
      </div>
      {groups.length > 4 && (
        <div className="collection-index">
          {groups.slice(4).map(({ id, label, items }) => (
            <button key={id} onClick={() => onApplyEditFilter(id)}>
              <PiecePhoto src={items[0].image} sizes="72px" />
              <span>
                <span className="collection-name">{label}</span>
                <small>
                  {items.length} {items.length === 1 ? 'piece' : 'pieces'}
                  {id === 'black-beads' && ' / Buy only'}
                </small>
              </span>
              <ArrowUpRight size={17} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
