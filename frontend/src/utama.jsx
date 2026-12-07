import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './Aplikasi.jsx';
import './gaya.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
