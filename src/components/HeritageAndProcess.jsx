import Brand from './Brand';
import { useShop } from '../useShop';
import { StoreInfo } from './StoreInfo';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

const steps = [
  [
    'Choose your dates',
    'Select your celebration date and a rental period of one, three, five or seven days.',
  ],
  [
    'Find your pieces',
    'Open the gallery to compare the studio views with the original photographs. Add matching pieces to your selection.',
  ],
  [
    'Receive your jewellery',
    'Confirm collection or delivery with us before your first rental day.',
  ],
  [
    'Arrange the return',
    'Return your jewellery on the agreed date. See our terms for deposit refunds.',
  ],
];
export default function HeritageAndProcess({
  showModels,
  footerOnly,
  onFilterRegion,
  onOpenConsultation,
}) {
  const { settings } = useShop();
  function browse(region) {
    onFilterRegion(region);
  }
  return (
    <>
      {!footerOnly && (
        <>
          <section id="heritage">
            <img
              loading="lazy"
              src={settings.heritage}
              alt="Gold-tone Nakshi necklace and green bead jhumkas"
            />
            <div>
              <div className="label">About us · Aabharana Closet</div>
              <h2>
                Jewellery with a sense <em>of place.</em>
              </h2>
              <p>{settings.about}</p>
              <button onClick={() => browse('jadavu')}>
                Jadavu &amp; Kemp <ArrowUpRight size={17} />
              </button>
              <button onClick={() => browse('pearl')}>
                Pearl Nakshi jewellery <ArrowUpRight size={17} />
              </button>
            </div>
          </section>
          <section id="process" className="page-block">
            <div className="label">Renting with Aabharana Closet</div>
            <h2>How it works</h2>
            <ol>
              {steps.map(([name, desc], i) => (
                <li key={name}>
                  <span>0{i + 1}</span>
                  <h3>{name}</h3>
                  <p>{desc}</p>
                </li>
              ))}
            </ol>
            <div className="styling">
              <div>
                <h3>Planning your wedding from abroad?</h3>
                <p>
                  Bring your outfit ideas to a private video consultation with a
                  bridal stylist.
                </p>
              </div>
              <button className="action" onClick={onOpenConsultation}>
                Book private styling <ArrowRight size={18} />
              </button>
            </div>
          </section>
          <StoreInfo />
        </>
      )}
      <footer>
        <div className="footer-grid">
          <Brand footer />
          <div>
            <h4>Collections</h4>
            <button onClick={() => browse('jadavu')}>Jadavu &amp; Kemp</button>
            <button onClick={() => browse('pearl')}>Pearl Nakshi</button>
            <button onClick={() => browse('victorian')}>
              Victorian Nakshi
            </button>
          </div>
          <div>
            <h4>Client care</h4>
            <a href="#process">Rentals & returns</a>
            {showModels && <a href="#craft-flow">Pairings in 3D</a>}
            <button onClick={onOpenConsultation}>Private styling</button>
          </div>
          <div>
            <h4>Aabharana Closet</h4>
            <a href="#heritage">About us</a>
            <a href="#contact">Contact us</a>
            <a href="#reviews">Customer reviews</a>
            <a href="#terms">Terms & conditions</a>
          </div>
        </div>
        <div className="colophon">
          © 2026 Aabharana Closet{' '}
          <a href={footerOnly ? '/catalogue' : '#top'}>Back to top ↑</a>
        </div>
      </footer>
    </>
  );
}
