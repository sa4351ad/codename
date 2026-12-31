import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/reem-kufi/600.css';
import '@fontsource/reem-kufi/700.css';
import './style.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './Home';
import { Host } from './Host';
import { Play } from './Play';
import { Screen } from './Screen';

export const go = (p: string) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); };
function App() {
  const [p, setP] = useState(location.pathname);
  useEffect(() => { const f = () => setP(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const [, page, raw] = p.split('/'), code = (raw ?? '').toUpperCase();
  if (code && page === 'host') return <Host key={code} code={code} />;
  if (code && page === 'play') return <Play key={code} code={code} />;
  if (code && page === 'screen') return <Screen key={code} code={code} />;
  return <Home />;
}
createRoot(document.getElementById('root')!).render(<App />);
