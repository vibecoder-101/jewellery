import { useShop } from '../useShop';
import { formatDKK, whatsapp, productPath } from '../data/catalog';
export function Highlights({ onOpen }) {
  const { products } = useShop();
  return (
    <section className="page-block highlights">
      {[
        ['New Arrivals', 'new-arrivals', products.slice(-3).reverse()],
        ['Bestsellers', 'bestsellers', products.filter((p) => p.bestseller)],
      ].map(([name, id, items]) => (
        <div id={id} key={id}>
          <h2>{name}</h2>
          {items.map((p) => (
            <a
              href={productPath(p)}
              key={p.id}
              className="suggest"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                  onOpen(p);
                }
              }}
            >
              <img loading="lazy" alt={p.name} src={p.image} />
              <span>
                {p.name}
                <small>
                  Rent {formatDKK(p.rates[1])} / day · Buy {formatDKK(p.sale)}
                </small>
              </span>
              ↗
            </a>
          ))}
          {!items.length && <p>Selections coming soon.</p>}
        </div>
      ))}
    </section>
  );
}
export function Terms() {
  const { settings } = useShop();
  return (
    <div className="policy">
      {settings.demo && (
        <p>Draft terms for sample orders. No payment will be taken.</p>
      )}
      {Object.entries({
        rental: 'Rental terms',
        refund: 'Deposit refunds',
        cancellation: 'Cancellations',
        returns: 'Returns',
      }).map(([key, title]) => (
        <details key={key}>
          <summary>{title}</summary>
          <p>{settings[key]}</p>
        </details>
      ))}
    </div>
  );
}
export function StoreInfo() {
  const { settings: s } = useShop();
  return (
    <section className="page-block information">
      <div id="reviews">
        <h2>Customer Reviews</h2>
        {s.reviews.trim() ? (
          s.reviews
            .split('\n')
            .filter(Boolean)
            .map((review, i) => <blockquote key={i}>{review}</blockquote>)
        ) : (
          <p>No customer reviews published yet.</p>
        )}
      </div>
      <div id="contact">
        <h2>Contact Us</h2>
        <p>Aabharana Closet · Denmark</p>
        {s.email && (
          <a className="under" href={'mailto:' + s.email}>
            {s.email}
          </a>
        )}
        {s.whatsapp ? (
          <a
            className="under"
            href={whatsapp(
              s.whatsapp,
              'Hello Aabharana Closet, I have a jewellery enquiry.',
            )}
          >
            WhatsApp +{s.whatsapp}
          </a>
        ) : (
          <p>Business contact details pending.</p>
        )}
      </div>
      <div id="terms">
        <h2>Terms and Conditions</h2>
        <Terms />
      </div>
    </section>
  );
}
