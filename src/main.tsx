import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import '@/styles/index.css';
import { App } from '@/app/App';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento raíz');

createRoot(root).render(
  <StrictMode>
    <App />
    {/* Visitas y páginas vistas en Vercel: sin cookies ni datos de entrenamiento; sin conexión, simplemente no envía nada. */}
    <Analytics />
  </StrictMode>,
);
