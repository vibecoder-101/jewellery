import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { LotusCrest } from './OrnamentMarks';

const steps = [
  [
    'Choose your dates',
    'Select your celebration date and a rental period of three, five or seven days.',
  ],
  [
    'Find your pieces',
    'Compare the photographs and 3D views. Add matching pieces to your selection.',
  ],
  [
    'Receive your jewellery',
    'Your pieces arrive two days before the event, cleaned and packed in a protective case.',
  ],
  [
    'Arrange the return',
    'Repack the jewellery for insured pickup. Your deposit is returned within 48 hours of collection.',
  ],
];
export default function HeritageAndProcess({
  onFilterRegion,
  onOpenConsultation,
}) {
  function browse(region) {
    onFilterRegion(region);
    requestAnimationFrame(() =>
      document.getElementById('catalog').scrollIntoView(),
    );
  }
  return (
    <>
      <section id="heritage">
        <img
          loading="lazy"
          src="/images/hero-editorial.jpg"
          alt="Gold jhumkas and layered jewellery worn with an ivory silk sari"
        />
        <div>
          <div className="label">The house of Aabharan</div>
          <h2>
            Jewellery with a sense <em>of place.</em>
          </h2>
          <p>
            In the Deccan, uncut polki stones catch the light in broad,
            irregular facets. In Tamil Nadu, goldsmiths work a temple motif into
            each coin of a kasulaperu necklace.
          </p>
          <p>
            Discover both traditions in pieces selected for the way they sit
            against silk, move with you and frame the face.
          </p>
          <button onClick={() => browse('North & Deccan')}>
            North & Deccan jadau <ArrowUpRight size={17} />
          </button>
          <button onClick={() => browse('South Heritage')}>
            South Indian temple jewellery <ArrowUpRight size={17} />
          </button>
        </div>
      </section>
      <section id="process" className="page-block">
        <div className="label">Renting with Aabharan</div>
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
      <footer>
        <div className="footer-grid">
          <a className="wordmark" href="#top">
            <LotusCrest className="crest" />
            Aabharan
          </a>
          <div>
            <h4>Collections</h4>
            <button onClick={() => browse('North & Deccan')}>
              North & Deccan
            </button>
            <button onClick={() => browse('South Heritage')}>
              South Heritage
            </button>
            <button onClick={() => browse('Contemporary')}>Contemporary</button>
          </div>
          <div>
            <h4>Client care</h4>
            <a href="#process">Rentals & returns</a>
            <a href="#craft-flow">Pairings in 3D</a>
            <button onClick={onOpenConsultation}>Private styling</button>
          </div>
          <div>
            <h4>Private viewings</h4>
            <p>
              Jubilee Hills, Hyderabad
              <br />
              Mehrauli, New Delhi
              <br />
              Poes Garden, Chennai
            </p>
            <a href="mailto:concierge@aabharan.in">concierge@aabharan.in</a>
            <a href="tel:+914048219000">+91 40 4821 9000</a>
          </div>
        </div>
        <div className="colophon">
          © 2026 Aabharan Fine Rental House <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </>
  );
}
