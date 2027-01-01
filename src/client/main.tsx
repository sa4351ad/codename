import '@fontsource/baloo-bhaijaan-2/500.css';
import '@fontsource/baloo-bhaijaan-2/700.css';
import './style.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Backdrop } from './Backdrop';
import { Connect } from './Connect';
import { AppHome, AppHost, Shell, startApp } from './app/App';
import { isApp } from './app/native';
import { Home, useSetup } from './Home';
import { Host } from './Host';
import { Play } from './Play';
import { cleanCode, pageOf } from './paths';
import { Screen } from './Screen';

export const go = (p: string) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); };
const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
function App() {
  const [p, setP] = useState(location.pathname);
  useEffect(() => { const f = () => setP(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const [, first, raw] = p.split('/'), page = pageOf(first), code = cleanCode(decode(raw ?? ''));
  if (code && page === 'host') return <Host key={code} code={code} />;
  if (code && page === 'play') return <Play key={code} code={code} />;
  if (page === 'screen' || page === 'board' || page === 'questions') return code ? <Screen key={code + page} code={code} kind={page} /> : <Connect key={page} kind={page} />;
  if (isApp) return page === 'play' ? <Connect key="play" kind="play" /> : page === 'host' ? <HostStart /> : <AppHome />;
  return <Home />;
}
function HostStart() { const [setup, open] = useSetup(); return setup ?? <AppHost onMode={open} />; }
if (isApp) startApp();
createRoot(document.getElementById('root')!).render(<><Backdrop /><App />{isApp && <Shell />}</>);
