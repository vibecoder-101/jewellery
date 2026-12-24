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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      {location.pathname === '/admin' ? (
        <Admin />
      ) : (
        <Shop>
          <App />
        </Shop>
      )}
    </MotionConfig>
  </StrictMode>,
);
