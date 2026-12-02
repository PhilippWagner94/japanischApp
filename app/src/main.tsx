import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { Store } from './core/store';
import { startAutoSync } from './core/cloud';
import { Voice } from './core/voice';
import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-800.css';
import './styles.css';

/* Caches der alten Version (1.x, ohne Build) aufräumen */
if ('caches' in window) caches.keys().then(ks => ks.filter(k => k.startsWith('jp-app-')).forEach(k => caches.delete(k))).catch(() => { /* egal */ });
registerSW({ immediate: true });

Store.load();
Voice.init();
startAutoSync();
createRoot(document.getElementById('root')!).render(<App />);
