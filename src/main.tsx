import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { initializeMobileAds } from './game/adsConfig.ts';
import { initializeGooglePlayBilling } from './game/googlePlayBilling.ts';
import './index.css';

registerSW({ immediate: true });
void initializeMobileAds();
void initializeGooglePlayBilling();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
