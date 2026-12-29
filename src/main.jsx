import Shop from './Shop';
import Admin from './Admin';
import { MotionConfig } from 'framer-motion';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './campaign.css';
import './house.css';
import './shop.css';
import App from './App.jsx';
import Introduction from './components/Introduction';
import './product.css';
import './intro.css';
import './interactions.css';
import './scroll.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      {location.pathname === '/admin' ? (
        <Admin />
      ) : (
        <>
          <Introduction />
          <Shop>
            <App />
          </Shop>
        </>
      )}
    </MotionConfig>
  </StrictMode>,
);
